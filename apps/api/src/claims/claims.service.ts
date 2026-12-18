import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateClaimSchema, DecideClaimSchema } from './claims.controller.js';

@Injectable()
export class ClaimsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, input: z.infer<typeof CreateClaimSchema>) {
    const business = await this.prisma.business.findFirst({
      where: { id: input.businessId, status: 'active' },
      select: { id: true },
    });
    if (!business) throw new NotFoundException('Business not found');
    const open = await this.prisma.claim.findFirst({
      where: { claimantId: userId, businessId: input.businessId, status: 'pending' },
      select: { id: true },
    });
    if (open) throw new ConflictException('You already have a pending claim for this business');
    return this.prisma.claim.create({ data: { ...input, claimantId: userId } });
  }

  mine(userId: string, limit: number, offset: number) {
    return this.prisma.claim.findMany({
      where: { claimantId: userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  pending(limit: number, offset: number) {
    return this.prisma.claim.findMany({
      where: { status: 'pending' },
      orderBy: { createdAt: 'asc' },
      take: limit,
      skip: offset,
    });
  }

  decide(id: string, adminId: string, input: z.infer<typeof DecideClaimSchema>) {
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.claim.updateMany({
        where: { id, status: 'pending' },
        data: { status: input.status, adminNotes: input.adminNotes, decidedById: adminId, decidedAt: new Date() },
      });
      if (!count) throw new ConflictException('Claim not found or already decided');
      const claim = await tx.claim.findUniqueOrThrow({ where: { id } });
      if (input.status !== 'approved' || !claim.claimantId || !claim.businessId) return claim;

      const userId = claim.claimantId;
      const businessId = claim.businessId;
      const manager = await tx.businessManager.upsert({
        where: { userId_businessId: { userId, businessId } },
        create: { userId, businessId, permissionLevel: input.permissionLevel },
        update: { permissionLevel: input.permissionLevel },
      });
      return tx.claim.update({ where: { id }, data: { businessManagerId: manager.id } });
    });
  }
}
