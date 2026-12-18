import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import type { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Public, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaginationSchema } from '../validation/index.js';
import * as S from './branches.schemas.js';
import { BranchesService } from './branches.service.js';

@Controller('api/v1/branches')
export class BranchesController {
  constructor(private readonly branches: BranchesService) {}

  @Public()
  @Get()
  search(@Query(new ZodValidationPipe(S.BranchSearchSchema)) query: z.infer<typeof S.BranchSearchSchema>) {
    return this.branches.search(query);
  }

  @Roles('admin')
  @Get('requests')
  listRequests(@Query(new ZodValidationPipe(PaginationSchema)) page: z.infer<typeof PaginationSchema>) {
    return this.branches.listRequests(page.limit, page.offset);
  }

  @Post('requests')
  request(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.CreateBranchRequestSchema)) body: z.infer<typeof S.CreateBranchRequestSchema>,
  ) {
    return this.branches.requestBranch(user.id, body);
  }

  @Roles('admin')
  @Patch('requests/:id')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(S.DecideBranchRequestSchema)) body: z.infer<typeof S.DecideBranchRequestSchema>,
  ) {
    return this.branches.decideRequest(id, body);
  }

  @Post(':id/inspection-request')
  requestReinspection(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.ReinspectionRequestSchema)) body: z.infer<typeof S.ReinspectionRequestSchema>,
  ) {
    return this.branches.requestReinspection(id, user.id, body.reason);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.branches.findPublic(id);
  }

  @Roles('admin')
  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.CreateBranchSchema)) body: z.infer<typeof S.CreateBranchSchema>,
  ) {
    return this.branches.create(user, body);
  }

  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.UpdateBranchSchema)) body: z.infer<typeof S.UpdateBranchSchema>,
  ) {
    return this.branches.update(id, user, body);
  }
}
