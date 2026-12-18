import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

type UpdateBusinessInput = {
  nameAr?: string;
  nameEn?: string;
  categoryId?: string;
  status?: 'pending' | 'active' | 'suspended';
};

@Injectable()
export class BusinessesService {
  constructor(private readonly prisma: PrismaService) {}

  // الـ endpoints العامة مش بترجع بيانات المديرين (إيميلات) أبداً.
  private readonly publicInclude = {
    category: true,
    branches: { where: { status: 'active' as const } },
  };

  findAllBusinesses(limit: number, offset: number) {
    return this.prisma.business.findMany({
      where: { status: 'active' },
      include: this.publicInclude,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  findBusinessById(id: string) {
    return this.prisma.business.findFirst({
      where: { id, status: 'active' },
      include: this.publicInclude,
    });
  }

  findBusinessesByCategory(categoryId: string, limit: number, offset: number) {
    return this.prisma.business.findMany({
      where: { categoryId, status: 'active' },
      include: this.publicInclude,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  createBusiness(nameAr: string, nameEn: string, categoryId?: string, ownerContact?: string) {
    return this.prisma.business.create({
      data: { nameAr, nameEn, categoryId, ownerContact },
    });
  }

  updateBusiness(id: string, data: UpdateBusinessInput) {
    return this.prisma.business.update({ where: { id }, data });
  }
}
