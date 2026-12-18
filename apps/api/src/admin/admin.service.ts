import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service.js';
import type * as C from './admin.controller.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [users, businesses, branches, pendingSubmissions, pendingClaims, openComplaints, openReports] =
      await Promise.all([
        this.prisma.user.count({ where: { deletedAt: null } }),
        this.prisma.business.count({ where: { status: 'active' } }),
        this.prisma.branch.count({ where: { status: 'active' } }),
        this.prisma.businessSubmission.count({ where: { status: 'pending' } }),
        this.prisma.claim.count({ where: { status: 'pending' } }),
        this.prisma.complaint.count({ where: { status: { in: ['open', 'investigating'] } } }),
        this.prisma.reviewReport.count({ where: { status: { in: ['open', 'under_review'] } } }),
      ]);
    return { users, businesses, branches, pendingSubmissions, pendingClaims, openComplaints, openReports };
  }

  inspectionRequests() {
    return this.prisma.branch.findMany({
      where: { reinspectionRequestedAt: { not: null } },
      select: { id: true, nameAr: true, reinspectionReason: true, reinspectionRequestedAt: true },
      orderBy: { reinspectionRequestedAt: 'asc' },
      take: 100,
    });
  }

  auditLogs(limit: number, offset: number) {
    return this.prisma.auditLog.findMany({
      include: { actor: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  users(limit: number, offset: number) {
    return this.prisma.user.findMany({
      where: { deletedAt: null },
      select: { id: true, email: true, nameAr: true, nameEn: true, createdAt: true, role: { select: { code: true } } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  async setRole(userId: string, code: 'admin' | 'reviewer' | 'inspector' | null) {
    const role = code ? await this.prisma.role.findUnique({ where: { code } }) : null;
    if (code && !role) throw new NotFoundException('Role not found; run the database migrations');
    // إلغاء الـ refresh token عشان الدور القديم ما يتجددش.
    const { count } = await this.prisma.user.updateMany({
      where: { id: userId, deletedAt: null },
      data: { roleId: role?.id ?? null, refreshTokenHash: null },
    });
    if (!count) throw new NotFoundException('User not found');
    return { id: userId, role: code };
  }

  createCategory(data: z.infer<typeof C.CreateCategorySchema>) {
    return this.guard(() => this.prisma.category.create({ data }));
  }

  createGovernorate(data: z.infer<typeof C.CreateGovernorateSchema>) {
    return this.guard(() => this.prisma.governorate.create({ data }));
  }

  createCity(data: z.infer<typeof C.CreateCitySchema>) {
    return this.guard(() => this.prisma.city.create({ data }));
  }

  createArea(data: z.infer<typeof C.CreateAreaSchema>) {
    return this.guard(() => this.prisma.area.create({ data }));
  }

  reports(limit: number, offset: number) {
    return this.prisma.reviewReport.findMany({
      where: { status: { in: ['open', 'under_review'] } },
      include: { review: true },
      orderBy: { createdAt: 'asc' },
      take: limit,
      skip: offset,
    });
  }

  resolveReport(id: string, input: z.infer<typeof C.ResolveReportSchema>) {
    return this.guard(() =>
      this.prisma.reviewReport.update({
        where: { id },
        data: { ...input, resolvedAt: input.status === 'under_review' ? null : new Date() },
      }),
    );
  }

  /** الحذف، وإرجاع تقييم محذوف، للأدمن فقط. */
  async moderateReview(id: string, status: 'published' | 'hidden' | 'deleted', isAdmin: boolean) {
    if (status === 'deleted' && !isAdmin) throw new ForbiddenException('Only admins can delete reviews');
    const { count } = await this.prisma.review.updateMany({
      where: { id, ...(isAdmin ? {} : { status: { not: 'deleted' as const } }) },
      data: { status },
    });
    if (!count) throw new NotFoundException('Review not found');
    return { id, status };
  }

  private async guard<T>(fn: () => Promise<T>): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        if (e.code === 'P2002') throw new ConflictException('Already exists');
        if (e.code === 'P2003' || e.code === 'P2025') throw new NotFoundException('Record or related record not found');
      }
      throw e;
    }
  }
}
