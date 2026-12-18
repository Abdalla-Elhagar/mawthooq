import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import type { z } from 'zod';
import { CurrentUser, Public } from '../auth/decorators.js';
import type { AuthUser } from '../auth/auth.types.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  CreateReviewSchema,
  PaginationSchema,
  ReplyReviewSchema,
  ReportReviewSchema,
  UpdateReviewSchema,
} from '../validation/index.js';
import { ReviewsService } from './reviews.service.js';

type CreateBody = z.infer<typeof CreateReviewSchema>;
type UpdateBody = z.infer<typeof UpdateReviewSchema>;
type ReportBody = z.infer<typeof ReportReviewSchema>;
type ReplyBody = z.infer<typeof ReplyReviewSchema>;
type PageQuery = z.infer<typeof PaginationSchema>;

@Controller('api/v1/reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get('branch/:branchId')
  getReviewsByBranch(
    @Param('branchId', ParseUUIDPipe) branchId: string,
    @Query(new ZodValidationPipe(PaginationSchema)) page: PageQuery,
  ) {
    return this.reviewsService.findReviewsByBranch(branchId, page.limit, page.offset);
  }

  @Post()
  createReview(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateReviewSchema)) body: CreateBody,
  ) {
    return this.reviewsService.createReview(user.id, body);
  }

  @Patch(':id')
  updateReview(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(UpdateReviewSchema)) body: UpdateBody,
  ) {
    return this.reviewsService.updateReview(id, user, body);
  }

  @Delete(':id')
  deleteReview(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.reviewsService.deleteOwnReview(id, user.id);
  }

  @Post(':id/report')
  reportReview(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ReportReviewSchema)) body: ReportBody,
  ) {
    return this.reviewsService.reportReview(id, user.id, body.reason);
  }

  @Post(':id/reply')
  replyReview(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ReplyReviewSchema)) body: ReplyBody,
  ) {
    return this.reviewsService.replyReview(id, user.id, body.contentAr, body.contentEn);
  }
}
