import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaginationSchema } from '../validation/index.js';
import { ClaimsService } from './claims.service.js';

export const CreateClaimSchema = z.object({
  businessId: z.string().uuid(),
  type: z.enum(['commercial_register', 'tax_card', 'utility_bill', 'domain']),
  proofUrls: z.array(z.url({ protocol: /^https$/ }).max(2000)).min(1).max(10),
});

export const DecideClaimSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  permissionLevel: z.enum(['owner', 'manager', 'viewer']).default('owner'),
  adminNotes: z.string().trim().max(2000).optional(),
});

type Page = z.infer<typeof PaginationSchema>;

@Controller('api/v1/claims')
export class ClaimsController {
  constructor(private readonly claims: ClaimsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateClaimSchema)) body: z.infer<typeof CreateClaimSchema>,
  ) {
    return this.claims.create(user.id, body);
  }

  @Get('mine')
  mine(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.claims.mine(user.id, page.limit, page.offset);
  }

  @Roles('admin')
  @Get()
  pending(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.claims.pending(page.limit, page.offset);
  }

  @Roles('admin')
  @Patch(':id')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(DecideClaimSchema)) body: z.infer<typeof DecideClaimSchema>,
  ) {
    return this.claims.decide(id, user.id, body);
  }
}
