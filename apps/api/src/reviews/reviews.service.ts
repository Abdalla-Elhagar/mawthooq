import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from '../auth/auth.types.js';

type CreateReviewInput = {
  branchId: string;
  rating: number;
  titleAr: string;
  titleEn: string;
  contentAr?: string;
  contentEn?: string;
};

type UpdateReviewInput = { rating?: number; contentAr?: string; contentEn?: string };

type ReportReason = 'spam' | 'fake' | 'inappropriate' | 'conflict_of_interest';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  findReviewsByBranch(branchId: string, limit: number, offset: number) {
    return this.prisma.review.findMany({
      where: { branchId, status: 'published' },
      include: {
        customer: { select: { id: true, nameAr: true, nameEn: true } },
        replies: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  async createReview(customerId: string, input: CreateReviewInput) {
    const branch = await this.prisma.branch.findFirst({
      where: { id: input.branchId, status: 'active' },
      select: { id: true },
    });
    if (!branch) throw new NotFoundException('Branch not found');

    const existing = await this.prisma.review.findFirst({
      where: { branchId: input.branchId, customerId },
      select: { id: true },
    });
    if (existing) throw new ConflictException('You already reviewed this branch');

    return this.prisma.review.create({
      data: { ...input, customerId },
    });
  }

  async updateReview(reviewId: string, user: AuthUser, input: UpdateReviewInput) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new NotFoundException('Review not found');

    if (review.customerId !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('You can only edit your own review');
    }

    if (review.status === 'deleted') throw new NotFoundException('Review not found');

    // النسخة القديمة والتعديل في transaction واحدة (FR-035).
    const [, updated] = await this.prisma.$transaction([
      this.prisma.reviewHistory.create({
        data: {
          reviewId,
          editedById: user.id,
          oldRating: review.rating,
          oldContentAr: review.contentAr,
          oldContentEn: review.contentEn,
        },
      }),
      this.prisma.review.update({ where: { id: reviewId }, data: input }),
    ]);
    return updated;
  }

  async deleteOwnReview(reviewId: string, userId: string) {
    const { count } = await this.prisma.review.updateMany({
      where: { id: reviewId, customerId: userId, status: { not: 'deleted' } },
      data: { status: 'deleted' },
    });
    if (!count) throw new NotFoundException('Review not found');
    return { id: reviewId, status: 'deleted' as const };
  }

  async reportReview(reviewId: string, reporterId: string, reason: ReportReason) {
    const review = await this.prisma.review.findUnique({ where: { id: reviewId }, select: { id: true } });
    if (!review) throw new NotFoundException('Review not found');

    return this.prisma.reviewReport.create({
      data: { reviewId, reporterId, reason },
    });
  }

  /** الرد مسموح لمديري النشاط التجاري المرتبط بفرع التقييم فقط. */
  async replyReview(reviewId: string, userId: string, contentAr: string, contentEn?: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true, branch: { select: { businessId: true } } },
    });
    if (!review) throw new NotFoundException('Review not found');

    const manager = await this.prisma.businessManager.findUnique({
      where: { userId_businessId: { userId, businessId: review.branch.businessId } },
      select: { id: true, permissionLevel: true },
    });
    if (!manager || manager.permissionLevel === 'viewer') throw new ForbiddenException('Only managers of this business can reply');

    const replied = await this.prisma.reviewReply.findFirst({ where: { reviewId }, select: { id: true } });
    if (replied) throw new ConflictException('This review already has a reply');

    return this.prisma.reviewReply.create({
      data: { reviewId, businessManagerId: manager.id, contentAr, contentEn },
    });
  }
}
