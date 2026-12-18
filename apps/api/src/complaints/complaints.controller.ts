import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaginationSchema } from '../validation/index.js';
import { ComplaintsService } from './complaints.service.js';

export const CreateComplaintSchema = z.object({
  branchId: z.string().uuid(),
  titleAr: z.string().trim().min(1).max(200),
  titleEn: z.string().trim().min(1).max(200),
  contentAr: z.string().trim().max(5000).optional(),
  contentEn: z.string().trim().max(5000).optional(),
});

export const UpdateComplaintSchema = z
  .object({
    status: z.enum(['open', 'investigating', 'resolved', 'closed']),
    resolution: z.string().trim().max(5000),
    assignedInspectorId: z.string().uuid(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

type Page = z.infer<typeof PaginationSchema>;

@Controller('api/v1/complaints')
export class ComplaintsController {
  constructor(private readonly complaints: ComplaintsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateComplaintSchema)) body: z.infer<typeof CreateComplaintSchema>,
  ) {
    return this.complaints.create(user.id, body);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.complaints.list({ customerId: user.id }, page.limit, page.offset);
  }

  @Roles('admin')
  @Get()
  all(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.complaints.list({}, page.limit, page.offset);
  }

  @Roles('admin')
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateComplaintSchema)) body: z.infer<typeof UpdateComplaintSchema>,
  ) {
    return this.complaints.update(id, body);
  }
}
