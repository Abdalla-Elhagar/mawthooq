import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type * as S from './branches.schemas.js';
import { isBranchOpenNow } from './hours.js';
import { distanceKm, sortIds } from './sorting.js';

// سبب طلب إعادة الفحص بين صاحب النشاط والإدارة، ما يظهرش في الردود العامة.
const omit = { reinspectionReason: true, reinspectionRequestedAt: true } as const;

const publicInclude = {
  business: {
    select: {
      id: true,
      nameAr: true,
      nameEn: true,
      trustScore: true,
      category: { select: { id: true, nameAr: true, nameEn: true, slug: true, icon: true } },
    },
  },
  governorate: { select: { id: true, nameAr: true, nameEn: true } },
  city: { select: { id: true, nameAr: true, nameEn: true } },
  area: { select: { id: true, nameAr: true, nameEn: true } },
  branchMedia: {
    where: { type: { in: ['cover', 'gallery'] as const } },
    orderBy: { uploadedAt: 'asc' as const },
    select: { id: true, url: true, type: true },
  },
  reviews: {
    where: { status: 'published' as const },
    select: { rating: true },
  },
} satisfies Prisma.BranchInclude;

type EnrichedRow = Prisma.BranchGetPayload<{ omit: typeof omit; include: typeof publicInclude }>;

function formatPublicBranch(row: EnrichedRow, coords?: { lat?: number; lng?: number }) {
  const { reviews, ...rest } = row;
  const reviewsCount = reviews.length;
  const averageRating = reviewsCount
    ? Number((reviews.reduce((sum, r) => sum + r.rating, 0) / reviewsCount).toFixed(1))
    : null;
  const distance =
    coords?.lat !== undefined && coords?.lng !== undefined
      ? Number(distanceKm(coords.lat, coords.lng, Number(row.latitude), Number(row.longitude)).toFixed(2))
      : null;

  return {
    ...rest,
    averageRating,
    reviewsCount,
    isOpenNow: isBranchOpenNow(row.openingHours),
    ...(distance !== null ? { distanceKm: distance } : {}),
  };
}

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: z.infer<typeof S.BranchSearchSchema>) {
    const { q, categoryId, limit, offset, sort, lat, lng, openNow, ...filters } = query;
    if (sort === 'distance' && (lat === undefined || lng === undefined)) {
      throw new BadRequestException('Distance sort requires lat and lng');
    }
    const contains = q ? { contains: q, mode: 'insensitive' as const } : undefined;
    const where: Prisma.BranchWhereInput = {
      ...filters,
      status: 'active',
      business: { status: 'active', ...(categoryId ? { categoryId } : {}) },
      ...(contains
        ? {
            OR: [
              { nameAr: contains },
              { nameEn: contains },
              { address: contains },
              { business: { nameAr: contains } },
              { business: { nameEn: contains } },
            ],
          }
        : {}),
    };
    const newest: Prisma.BranchOrderByWithRelationInput[] = [{ createdAt: 'desc' }, { id: 'asc' }];
    const coords = lat !== undefined && lng !== undefined ? { lat, lng } : undefined;

    if (!openNow && (sort === 'newest' || (sort === 'relevance' && !q))) {
      const rows = await this.prisma.branch.findMany({
        where,
        omit,
        include: publicInclude,
        orderBy: newest,
        take: limit,
        skip: offset,
      });
      return rows.map((row) => formatPublicBranch(row, coords));
    }
    if (!openNow && sort === 'inspection_score') {
      const rows = await this.prisma.branch.findMany({
        where,
        omit,
        include: publicInclude,
        orderBy: [{ verificationScore: { sort: 'desc', nulls: 'last' } }, ...newest],
        take: limit,
        skip: offset,
      });
      return rows.map((row) => formatPublicBranch(row, coords));
    }

    // باقي الترتيبات (أو فلتر مفتوح الآن) في الذاكرة، بحد أقصى 1000 فرع.
    const candidates = await this.prisma.branch.findMany({
      where,
      orderBy:
        sort === 'inspection_score'
          ? [{ verificationScore: { sort: 'desc', nulls: 'last' } }, ...newest]
          : newest,
      take: 1000,
      select: {
        id: true,
        nameAr: true,
        nameEn: true,
        latitude: true,
        longitude: true,
        openingHours: true,
        reviews: { where: { status: 'published' }, select: { rating: true } },
      },
    });

    const filtered = openNow ? candidates.filter((b) => isBranchOpenNow(b.openingHours) === true) : candidates;

    const ids =
      sort === 'newest' || sort === 'inspection_score' || (sort === 'relevance' && !q)
        ? filtered.map((b) => b.id).slice(offset, offset + limit)
        : sortIds(
            filtered.map((b) => ({
              ...b,
              latitude: Number(b.latitude),
              longitude: Number(b.longitude),
              ratings: b.reviews.map((r) => r.rating),
            })),
            sort,
            { q, lat, lng },
          ).slice(offset, offset + limit);

    if (ids.length === 0) return [];
    const rows = await this.prisma.branch.findMany({ where: { id: { in: ids } }, omit, include: publicInclude });
    const byId = new Map(rows.map((b) => [b.id, b]));
    return ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [formatPublicBranch(row, coords)] : [];
    });
  }

  async findPublic(id: string) {
    const branch = await this.prisma.branch.findFirst({
      where: { id, status: 'active', business: { status: 'active' } },
      omit: { reinspectionReason: true, reinspectionRequestedAt: true },
      include: publicInclude,
    });
    if (!branch) throw new NotFoundException('Branch not found');

    const inspection = await this.prisma.inspection.findFirst({
      where: { branchId: id, status: 'approved' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        score: true,
        verifiedAt: true,
        createdAt: true,
        templateVersion: { select: { template: { select: { nameAr: true, nameEn: true } } } },
      },
    });
    // نفس الشكل اللي الويب متوقعه (overallScore / submittedAt / template).
    const latestInspection = inspection && {
      id: inspection.id,
      overallScore: inspection.score,
      submittedAt: inspection.verifiedAt ?? inspection.createdAt,
      template: inspection.templateVersion.template,
    };

    return {
      ...formatPublicBranch(branch),
      latestInspection,
    };
  }

  async create(user: AuthUser, input: z.infer<typeof S.CreateBranchSchema>) {
    if (user.role !== 'admin') throw new ForbiddenException('Only admins can create branches');
    const business = await this.prisma.business.findUnique({ where: { id: input.businessId } });
    if (!business) throw new NotFoundException('Business not found');
    await this.assertLocation(input.governorateId, input.cityId, input.areaId);
    return this.prisma.branch.create({ data: input });
  }

  async update(id: string, user: AuthUser, input: z.infer<typeof S.UpdateBranchSchema>) {
    const branch = await this.prisma.branch.findUnique({ where: { id } });
    if (!branch) throw new NotFoundException('Branch not found');
    if (user.role !== 'admin') {
      await this.assertManager(user.id, branch.businessId);
      // تغيير الحالة أو الموقع ممكن ينقل التوثيق لمكان ما اتفتشش، فده للأدمن فقط.
      const adminOnly = ['status', 'address', 'governorateId', 'cityId', 'areaId', 'latitude', 'longitude'];
      if (adminOnly.some((k) => k in input)) {
        throw new ForbiddenException('Only admins can change branch status or location');
      }
    }
    if (input.governorateId || input.cityId || input.areaId) {
      await this.assertLocation(
        input.governorateId ?? branch.governorateId,
        input.cityId ?? branch.cityId,
        input.areaId ?? branch.areaId ?? undefined,
      );
    }
    return this.prisma.branch.update({ where: { id }, data: input });
  }

  async requestBranch(userId: string, input: z.infer<typeof S.CreateBranchRequestSchema>) {
    await this.assertManager(userId, input.businessId);
    return this.prisma.branchRequest.create({ data: { ...input, requestedById: userId } });
  }

  async requestReinspection(branchId: string, userId: string, reason: string) {
    const branch = await this.prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch) throw new NotFoundException('Branch not found');
    await this.assertManager(userId, branch.businessId);
    const now = new Date();
    const { count } = await this.prisma.branch.updateMany({
      where: { id: branchId, reinspectionRequestedAt: null },
      data: { reinspectionRequestedAt: now, reinspectionReason: reason },
    });
    if (!count) throw new ConflictException('A reinspection request is already pending');
    return { id: branchId, requestedAt: now };
  }

  listRequests(limit: number, offset: number) {
    return this.prisma.branchRequest.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      take: limit,
      skip: offset,
    });
  }

  async decideRequest(id: string, input: z.infer<typeof S.DecideBranchRequestSchema>) {
    const now = new Date();
    const { count } = await this.prisma.branchRequest.updateMany({
      where: { id, status: 'pending' },
      data: { ...input, ...(input.status === 'approved' ? { approvedAt: now } : { rejectedAt: now }) },
    });
    if (!count) throw new ConflictException('Request not found or already decided');
    return this.prisma.branchRequest.findUniqueOrThrow({ where: { id } });
  }

  private async assertManager(userId: string, businessId: string) {
    const manager = await this.prisma.businessManager.findFirst({
      where: { userId, businessId, permissionLevel: { in: ['owner', 'manager'] } },
      select: { id: true },
    });
    if (!manager) throw new ForbiddenException('You do not manage this business');
  }

  private async assertLocation(governorateId: string, cityId: string, areaId?: string) {
    const city = await this.prisma.city.findFirst({ where: { id: cityId, governorateId } });
    if (!city) throw new BadRequestException('City does not belong to the governorate');
    if (areaId && !(await this.prisma.area.findFirst({ where: { id: areaId, cityId } }))) {
      throw new BadRequestException('Area does not belong to the city');
    }
  }
}
