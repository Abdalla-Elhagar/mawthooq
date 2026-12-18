import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class GeographyService {
  constructor(private readonly prisma: PrismaService) {}

  findAllGovernorates() {
    return this.prisma.governorate.findMany({ orderBy: { nameAr: 'asc' } });
  }

  findGovernorateById(id: string) {
    return this.prisma.governorate.findUnique({
      where: { id },
      include: {
        cities: {
          orderBy: { nameAr: 'asc' },
          include: { areas: { orderBy: { nameAr: 'asc' } } },
        },
      },
    });
  }

  findCitiesByGovernorate(governorateId: string) {
    return this.prisma.city.findMany({
      where: { governorateId },
      orderBy: { nameAr: 'asc' },
    });
  }

  findAreasByCity(cityId: string) {
    return this.prisma.area.findMany({
      where: { cityId },
      orderBy: { nameAr: 'asc' },
    });
  }

  // بحث عبر Prisma (parameterized) بدل SQL خام.
  searchGovernorates(query: string) {
    return this.prisma.governorate.findMany({
      where: {
        OR: [
          { nameAr: { contains: query, mode: 'insensitive' } },
          { nameEn: { contains: query, mode: 'insensitive' } },
          { code: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { nameAr: 'asc' },
      take: 50,
    });
  }

  searchCities(query: string, governorateId?: string) {
    return this.prisma.city.findMany({
      where: {
        ...(governorateId ? { governorateId } : {}),
        OR: [
          { nameAr: { contains: query, mode: 'insensitive' } },
          { nameEn: { contains: query, mode: 'insensitive' } },
          { code: { contains: query, mode: 'insensitive' } },
        ],
      },
      orderBy: { nameAr: 'asc' },
      take: 50,
    });
  }
}
