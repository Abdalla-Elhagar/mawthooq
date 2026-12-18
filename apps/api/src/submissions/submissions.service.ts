import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateSubmissionSchema, DecideSubmissionSchema } from './submissions.controller.js';

@Injectable()
export class SubmissionsService {
  constructor(private readonly prisma: PrismaService) {}

  /** النشاط وفرعه الأساسي بيتسجلوا pending ومش بيظهروا للعامة قبل موافقة الأدمن. */
  async create(input: z.infer<typeof CreateSubmissionSchema>) {
    const { branch, nameAr, nameEn, categoryId, ...manager } = input;
    const [category, city, area] = await Promise.all([
      this.prisma.category.findFirst({ where: { id: categoryId, isActive: true } }),
      this.prisma.city.findFirst({ where: { id: branch.cityId, governorateId: branch.governorateId } }),
      branch.areaId
        ? this.prisma.area.findFirst({ where: { id: branch.areaId, cityId: branch.cityId } })
        : Promise.resolve(true),
    ]);
    if (!category || !city || !area) throw new BadRequestException('Invalid category or location');

    return this.prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: { nameAr, nameEn, categoryId, branches: { create: { ...branch, status: 'pending' } } },
      });
      return tx.businessSubmission.create({
        data: { ...manager, businessId: business.id },
        select: { id: true, status: true, createdAt: true },
      });
    });
  }

  list(limit: number, offset: number) {
    return this.prisma.businessSubmission.findMany({
      where: { status: { in: ['pending', 'requested_changes'] } },
      include: { business: { include: { branches: true } } },
      orderBy: { createdAt: 'asc' },
      take: limit,
      skip: offset,
    });
  }

  decide(id: string, input: z.infer<typeof DecideSubmissionSchema>) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      const { count } = await tx.businessSubmission.updateMany({
        where: { id, status: { in: ['pending', 'requested_changes'] } },
        data: {
          ...input,
          ...(input.status === 'approved' ? { approvedAt: now } : {}),
          ...(input.status === 'rejected' ? { rejectedAt: now } : {}),
        },
      });
      if (!count) throw new ConflictException('Submission not found or already decided');
      const submission = await tx.businessSubmission.findUniqueOrThrow({ where: { id } });
      if (input.status === 'approved' && submission.businessId) {
        await tx.business.update({ where: { id: submission.businessId }, data: { status: 'active' } });
        await tx.branch.updateMany({
          where: { businessId: submission.businessId, status: 'pending' },
          data: { status: 'active' },
        });
      }
      return submission;
    });
  }
}
