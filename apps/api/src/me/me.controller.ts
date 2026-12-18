import { Controller, Delete, Get, NotFoundException, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Controller('api/v1/me')
export class MeController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('businesses')
  businesses(@CurrentUser() user: AuthUser) {
    return this.prisma.businessManager.findMany({
      where: { userId: user.id },
      select: {
        permissionLevel: true,
        business: {
          select: {
            id: true,
            nameAr: true,
            nameEn: true,
            status: true,
            branches: {
              orderBy: { createdAt: 'asc' },
              select: {
                id: true,
                nameAr: true,
                nameEn: true,
                address: true,
                description: true,
                phone: true,
                whatsapp: true,
                openingHours: true,
                status: true,
                verificationStatus: true,
                verificationExpires: true,
                // القرار فقط: إجابات المفتش والأدلة لا تظهر لصاحب النشاط.
                inspections: {
                  where: { verificationDecision: { isNot: null } },
                  orderBy: { createdAt: 'desc' },
                  select: {
                    verificationDecision: {
                      select: { id: true, decision: true, decidedAt: true, reasonAr: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  @Get('reviews')
  reviews(@CurrentUser() user: AuthUser) {
    return this.prisma.review.findMany({
      where: { customerId: user.id, status: { not: 'deleted' } },
      include: {
        branch: { select: { id: true, nameAr: true } },
        history: {
          orderBy: { changedAt: 'desc' },
          select: { id: true, oldRating: true, oldContentAr: true, changedAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get('favorites')
  favorites(@CurrentUser() user: AuthUser) {
    return this.prisma.branch.findMany({
      where: { favorites: { some: { userId: user.id } }, status: 'active', business: { status: 'active' } },
      omit: { reinspectionReason: true, reinspectionRequestedAt: true },
      orderBy: { nameAr: 'asc' },
    });
  }

  @Put('favorites/:branchId')
  async add(@CurrentUser() user: AuthUser, @Param('branchId', ParseUUIDPipe) branchId: string) {
    const branch = await this.prisma.branch.findFirst({
      where: { id: branchId, status: 'active', business: { status: 'active' } },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    await this.prisma.favorite.upsert({
      where: { userId_branchId: { userId: user.id, branchId } },
      create: { userId: user.id, branchId },
      update: {},
    });
    return { favorite: true };
  }

  @Delete('favorites/:branchId')
  async remove(@CurrentUser() user: AuthUser, @Param('branchId', ParseUUIDPipe) branchId: string) {
    await this.prisma.favorite.deleteMany({ where: { userId: user.id, branchId } });
    return { favorite: false };
  }
}
