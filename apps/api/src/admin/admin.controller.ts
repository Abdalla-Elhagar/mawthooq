import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaginationSchema } from '../validation/index.js';
import { AdminService } from './admin.service.js';

const names = (max: number) => ({
  nameAr: z.string().trim().min(2).max(max),
  nameEn: z.string().trim().min(2).max(max),
});

export const CreateCategorySchema = z.object({
  ...names(150),
  slug: z.string().max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  parentId: z.string().uuid().optional(),
  icon: z.string().max(100).optional(),
  sortOrder: z.number().int().optional(),
  isActive: z.boolean().optional(),
});
export const CreateGovernorateSchema = z.object({ ...names(100), code: z.string().trim().min(1).max(10) });
export const CreateCitySchema = z.object({
  ...names(100),
  code: z.string().trim().min(1).max(20),
  governorateId: z.string().uuid(),
});
export const CreateAreaSchema = z.object({
  ...names(100),
  code: z.string().trim().min(1).max(20),
  cityId: z.string().uuid(),
});
export const SetRoleSchema = z.object({
  role: z.enum(['admin', 'reviewer', 'inspector']).nullable(),
});

type Page = z.infer<typeof PaginationSchema>;

@Roles('admin')
@Controller('api/v1/admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('stats')
  stats() {
    return this.admin.stats();
  }

  @Get('users')
  users(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.admin.users(page.limit, page.offset);
  }

  @Get('inspection-requests')
  inspectionRequests() {
    return this.admin.inspectionRequests();
  }

  @Get('audit-logs')
  auditLogs(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.admin.auditLogs(page.limit, page.offset);
  }

  @Patch('users/:id/role')
  setRole(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(SetRoleSchema)) body: z.infer<typeof SetRoleSchema>,
  ) {
    return this.admin.setRole(id, body.role);
  }

  @Post('categories')
  category(@Body(new ZodValidationPipe(CreateCategorySchema)) body: z.infer<typeof CreateCategorySchema>) {
    return this.admin.createCategory(body);
  }

  @Post('governorates')
  governorate(@Body(new ZodValidationPipe(CreateGovernorateSchema)) body: z.infer<typeof CreateGovernorateSchema>) {
    return this.admin.createGovernorate(body);
  }

  @Post('cities')
  city(@Body(new ZodValidationPipe(CreateCitySchema)) body: z.infer<typeof CreateCitySchema>) {
    return this.admin.createCity(body);
  }

  @Post('areas')
  area(@Body(new ZodValidationPipe(CreateAreaSchema)) body: z.infer<typeof CreateAreaSchema>) {
    return this.admin.createArea(body);
  }
}

export const ModerateReviewSchema = z.object({ status: z.enum(['published', 'hidden', 'deleted']) });
export const ResolveReportSchema = z.object({
  status: z.enum(['under_review', 'resolved', 'dismissed']),
  resolution: z.string().trim().max(5000).optional(),
});

@Controller('api/v1/moderation')
export class ModerationController {
  constructor(private readonly admin: AdminService) {}

  @Roles('admin', 'reviewer')
  @Get('reports')
  reports(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.admin.reports(page.limit, page.offset);
  }

  @Roles('admin', 'reviewer')
  @Patch('reports/:id')
  resolve(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(ResolveReportSchema)) body: z.infer<typeof ResolveReportSchema>,
  ) {
    return this.admin.resolveReport(id, body);
  }

  @Roles('admin', 'reviewer')
  @Patch('reviews/:id')
  moderate(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(ModerateReviewSchema)) body: z.infer<typeof ModerateReviewSchema>,
  ) {
    return this.admin.moderateReview(id, body.status, user.role === 'admin');
  }
}
