import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { z } from 'zod';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateComplaintSchema, UpdateComplaintSchema } from './complaints.controller.js';

@Injectable()
export class ComplaintsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(customerId: string, input: z.infer<typeof CreateComplaintSchema>) {
    const branch = await this.prisma.branch.findFirst({
      where: { id: input.branchId, status: 'active', business: { status: 'active' } },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');
    return this.prisma.complaint.create({ data: { ...input, customerId } });
  }

  list(where: { customerId?: string }, limit: number, offset: number) {
    return this.prisma.complaint.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  async update(id: string, input: z.infer<typeof UpdateComplaintSchema>) {
    if (!(await this.prisma.complaint.findUnique({ where: { id }, select: { id: true } }))) {
      throw new NotFoundException('Complaint not found');
    }
    if (input.assignedInspectorId) {
      const inspector = await this.prisma.user.findFirst({
        where: { id: input.assignedInspectorId, deletedAt: null, role: { code: { in: ['inspector', 'admin'] } } },
        select: { id: true },
      });
      if (!inspector) throw new BadRequestException('Assignee must be an inspector or admin');
    }
    const done = input.status === 'resolved' || input.status === 'closed';
    return this.prisma.complaint.update({
      where: { id },
      data: { ...input, ...(input.status ? { resolvedAt: done ? new Date() : null } : {}) },
    });
  }
}
