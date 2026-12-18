import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type * as S from './inspections.schemas.js';
import { calculateScore, hasCriticalFailure, type Criterion } from './scoring.js';

const PASS_THRESHOLD = 70;
const VALIDITY_DAYS = 365;
const APPEAL_WINDOW_DAYS = 14;
const DAY_MS = 86_400_000;
const EDITABLE = ['draft' as const, 'request_changes' as const];

@Injectable()
export class InspectionsService {
  constructor(private readonly prisma: PrismaService) {}

  createTemplate(input: z.infer<typeof S.CreateTemplateSchema>) {
    const { criteria, ...data } = input;
    return this.prisma.inspectionTemplate.create({
      data: { ...data, versions: { create: { version: 1, criteria } } },
      include: { versions: true },
    });
  }

  addVersion(templateId: string, criteria: Criterion[]) {
    return this.prisma.$transaction(async (tx) => {
      const last = await tx.inspectionTemplateVersion.findFirst({
        where: { templateId },
        orderBy: { version: 'desc' },
      });
      if (!last) throw new NotFoundException('Template not found');
      const now = new Date();
      await tx.inspectionTemplateVersion.updateMany({
        where: { templateId, isActive: true },
        data: { isActive: false, effectiveTo: now },
      });
      return tx.inspectionTemplateVersion.create({
        data: { templateId, version: last.version + 1, criteria, effectiveFrom: now },
      });
    });
  }

  listTemplates() {
    return this.prisma.inspectionTemplate.findMany({
      include: { versions: { orderBy: { version: 'desc' } } },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async assign(input: z.infer<typeof S.AssignSchema>) {
    const [branch, version, inspector] = await Promise.all([
      this.prisma.branch.findUnique({ where: { id: input.branchId }, select: { id: true } }),
      this.prisma.inspectionTemplateVersion.findFirst({
        where: { id: input.templateVersionId, isActive: true },
        select: { id: true },
      }),
      this.prisma.user.findFirst({
        where: { id: input.inspectorId, deletedAt: null, role: { code: 'inspector' } },
        select: { id: true },
      }),
    ]);
    if (!branch || !version || !inspector) throw new BadRequestException('Invalid branch, template version or inspector');
    const [inspection] = await this.prisma.$transaction([
      this.prisma.inspection.create({ data: input }),
      this.prisma.branch.update({
        where: { id: input.branchId },
        data: { reinspectionRequestedAt: null, reinspectionReason: null },
      }),
    ]);
    return inspection;
  }

  mine(inspectorId: string, limit: number, offset: number) {
    return this.prisma.inspection.findMany({
      where: { inspectorId },
      include: { templateVersion: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  reviewQueue(limit: number, offset: number) {
    return this.prisma.inspection.findMany({
      where: { status: { in: ['submitted', 'reviewing'] } },
      orderBy: { updatedAt: 'asc' },
      take: limit,
      skip: offset,
    });
  }

  async findOne(id: string, user: AuthUser) {
    // بدون include للمستخدمين: سجل User فيه passwordHash.
    const inspection = await this.prisma.inspection.findUnique({
      where: { id },
      include: { templateVersion: true, answers: true, evidence: true, verificationDecision: true },
    });
    if (!inspection) throw new NotFoundException('Inspection not found');
    if (inspection.inspectorId !== user.id && user.role !== 'admin' && user.role !== 'reviewer') {
      throw new ForbiddenException('Insufficient permissions');
    }
    return inspection;
  }

  saveDraft(id: string, inspectorId: string, input: z.infer<typeof S.DraftSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.inspection.updateMany({
        where: { id, inspectorId, status: { in: EDITABLE } },
        data: { notesAr: input.notesAr, notesEn: input.notesEn },
      });
      if (!count) throw new ConflictException('Inspection is not editable by you');

      const { templateVersion } = await tx.inspection.findUniqueOrThrow({
        where: { id },
        include: { templateVersion: true },
      });
      const criteria = new Map((templateVersion.criteria as unknown as Criterion[]).map((c) => [c.id, c]));
      // النص والوزن بييجوا من الـ template على السيرفر، مش من العميل.
      const rows = input.answers.map((a) => {
        const c = criteria.get(a.criterionId);
        if (!c) throw new BadRequestException(`Unknown criterion: ${a.criterionId}`);
        return {
          inspectionId: id,
          criterionAr: c.textAr,
          criterionEn: c.textEn,
          response: a.response,
          weight: c.weight,
          scoreContribution: a.response === 'pass' ? c.weight : 0,
        };
      });
      await tx.inspectionAnswer.deleteMany({ where: { inspectionId: id } });
      await tx.inspectionAnswer.createMany({ data: rows });
      return tx.inspection.findUniqueOrThrow({ where: { id }, include: { answers: true } });
    });
  }

  async addEvidence(id: string, inspectorId: string, input: z.infer<typeof S.EvidenceSchema>) {
    const inspection = await this.prisma.inspection.findFirst({
      where: { id, inspectorId, status: { in: EDITABLE } },
      select: { id: true },
    });
    if (!inspection) throw new ConflictException('Inspection is not editable by you');
    return this.prisma.inspectionEvidence.create({
      data: { ...input, inspectionId: id, uploaderId: inspectorId },
    });
  }

  submit(id: string, inspectorId: string) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.inspection.updateMany({
        where: { id, inspectorId, status: { in: EDITABLE } },
        data: { status: 'submitted' },
      });
      if (!count) throw new ConflictException('Inspection is not editable by you');

      const inspection = await tx.inspection.findUniqueOrThrow({
        where: { id },
        include: { templateVersion: true, answers: true, evidence: true },
      });
      const criteria = inspection.templateVersion.criteria as unknown as Criterion[];
      if (inspection.answers.length !== criteria.length) throw new BadRequestException('All criteria must be answered');
      const hasFail = inspection.answers.some((a) => a.response === 'fail');
      if (hasFail && inspection.evidenceRequired && !inspection.evidence.some((e) => e.type === 'photo')) {
        throw new BadRequestException('Photo evidence is required for failed criteria');
      }
      const score = calculateScore(inspection.answers.map((a) => ({ weight: Number(a.weight), response: a.response })));
      if (score === null) throw new BadRequestException('At least one criterion must be applicable');
      return tx.inspection.update({ where: { id }, data: { score, maxScore: 100 } });
    });
  }

  decide(id: string, user: AuthUser, input: z.infer<typeof S.DecisionSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const inspection = await tx.inspection.findUnique({
        where: { id },
        include: { templateVersion: true, answers: true },
      });
      if (!inspection) throw new NotFoundException('Inspection not found');
      if (
        input.outcome === 'approve' &&
        hasCriticalFailure(inspection.templateVersion.criteria as unknown as Criterion[], inspection.answers)
      ) {
        throw new BadRequestException('A critical criterion failed; this inspection cannot be approved');
      }
      if (inspection.inspectorId === user.id) throw new ForbiddenException('You cannot review your own inspection');

      const status =
        input.outcome === 'approve' ? ('approved' as const)
        : input.outcome === 'request_changes' ? ('request_changes' as const)
        : ('rejected' as const);
      const { count } = await tx.inspection.updateMany({
        where: { id, status: { in: ['submitted', 'reviewing'] } },
        data: { status },
      });
      if (!count) throw new ConflictException('Inspection is not awaiting review');
      if (input.outcome === 'request_changes') return { status };

      const score = Number(inspection.score ?? 0);
      if (input.outcome === 'approve' && score < PASS_THRESHOLD) {
        throw new BadRequestException(`Score ${score} is below the pass threshold (${PASS_THRESHOLD})`);
      }
      const outcome = ({ approve: 'approved', suspend: 'suspended', revoke: 'revoked' } as const)[input.outcome];
      const branchStatus = outcome === 'approved' ? ('verified' as const) : outcome;
      const expiresAt = new Date(Date.now() + VALIDITY_DAYS * DAY_MS);

      await tx.inspection.update({
        where: { id },
        data: { decision: outcome, verifiedById: user.id, verifiedAt: new Date(), expiresAt },
      });
      await tx.branch.update({
        where: { id: inspection.branchId },
        data: {
          verificationStatus: branchStatus,
          verificationScore: score,
          verificationExpires: outcome === 'approved' ? expiresAt : null,
        },
      });
      return tx.verificationDecision.create({
        data: {
          inspectionId: id,
          decision: outcome,
          scoreThresholdMet: score >= PASS_THRESHOLD,
          reasonAr: input.reasonAr,
          reasonEn: input.reasonEn,
          expiresAt,
          decidedById: user.id,
        },
      });
    });
  }

  async createAppeal(userId: string, input: z.infer<typeof S.CreateAppealSchema>) {
    const decision = await this.prisma.verificationDecision.findUnique({
      where: { id: input.decisionId },
      include: { inspection: { select: { branch: { select: { businessId: true } } } } },
    });
    if (!decision) throw new NotFoundException('Decision not found');
    const manager = await this.prisma.businessManager.findFirst({
      where: { userId, businessId: decision.inspection.branch.businessId, permissionLevel: { in: ['owner', 'manager'] } },
      select: { id: true },
    });
    if (!manager) throw new ForbiddenException('You do not manage this business');
    if (Date.now() > decision.decidedAt.getTime() + APPEAL_WINDOW_DAYS * DAY_MS) {
      throw new BadRequestException('The 14-day appeal window has closed');
    }
    const open = await this.prisma.verificationAppeal.findFirst({
      where: { decisionId: input.decisionId, status: { in: ['pending', 'under_review'] } },
      select: { id: true },
    });
    if (open) throw new ConflictException('This decision already has an open appeal');
    return this.prisma.verificationAppeal.create({ data: { ...input, claimantId: userId } });
  }

  listAppeals(limit: number, offset: number) {
    return this.prisma.verificationAppeal.findMany({
      where: { status: { in: ['pending', 'under_review'] } },
      orderBy: { createdAt: 'asc' },
      take: limit,
      skip: offset,
    });
  }

  decideAppeal(id: string, userId: string, input: z.infer<typeof S.DecideAppealSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.verificationAppeal.updateMany({
        where: { id, status: { in: ['pending', 'under_review'] } },
        data: { ...input, decidedById: userId, decidedAt: new Date() },
      });
      if (!count) throw new ConflictException('Appeal not found or already decided');
      const appeal = await tx.verificationAppeal.findUniqueOrThrow({
        where: { id },
        include: { verificationDecision: { include: { inspection: { select: { branchId: true } } } } },
      });
      // قبول الاستئناف ما بيوثقش الفرع تلقائياً؛ بيرجعه للمراجعة لحد تفتيش جديد.
      if (input.status === 'approved') {
        await tx.branch.update({
          where: { id: appeal.verificationDecision.inspection.branchId },
          data: { verificationStatus: 'under_review', verificationExpires: null },
        });
      }
      return { id: appeal.id, status: appeal.status };
    });
  }
}
