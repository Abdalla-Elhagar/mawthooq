import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import type { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PaginationSchema } from '../validation/index.js';
import * as S from './inspections.schemas.js';
import { InspectionsService } from './inspections.service.js';

type Page = z.infer<typeof PaginationSchema>;

@Controller('api/v1/inspections')
export class InspectionsController {
  constructor(private readonly inspections: InspectionsService) {}

  @Roles('admin')
  @Get('templates')
  templates() {
    return this.inspections.listTemplates();
  }

  @Roles('admin')
  @Post('templates')
  createTemplate(@Body(new ZodValidationPipe(S.CreateTemplateSchema)) body: z.infer<typeof S.CreateTemplateSchema>) {
    return this.inspections.createTemplate(body);
  }

  @Roles('admin')
  @Post('templates/:id/versions')
  addVersion(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(S.NewVersionSchema)) body: z.infer<typeof S.NewVersionSchema>,
  ) {
    return this.inspections.addVersion(id, body.criteria);
  }

  @Roles('admin')
  @Post()
  assign(@Body(new ZodValidationPipe(S.AssignSchema)) body: z.infer<typeof S.AssignSchema>) {
    return this.inspections.assign(body);
  }

  @Roles('inspector')
  @Get('mine')
  mine(@CurrentUser() user: AuthUser, @Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.inspections.mine(user.id, page.limit, page.offset);
  }

  @Roles('admin', 'reviewer')
  @Get('queue')
  queue(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.inspections.reviewQueue(page.limit, page.offset);
  }

  @Roles('admin', 'reviewer', 'inspector')
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.inspections.findOne(id, user);
  }

  @Roles('inspector')
  @Patch(':id')
  saveDraft(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.DraftSchema)) body: z.infer<typeof S.DraftSchema>,
  ) {
    return this.inspections.saveDraft(id, user.id, body);
  }

  @Roles('inspector')
  @Post(':id/evidence')
  evidence(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.EvidenceSchema)) body: z.infer<typeof S.EvidenceSchema>,
  ) {
    return this.inspections.addEvidence(id, user.id, body);
  }

  @Roles('inspector')
  @Post(':id/submit')
  submit(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.inspections.submit(id, user.id);
  }

  @Roles('admin', 'reviewer')
  @Post(':id/decision')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.DecisionSchema)) body: z.infer<typeof S.DecisionSchema>,
  ) {
    return this.inspections.decide(id, user, body);
  }
}

@Controller('api/v1/verification/appeals')
export class AppealsController {
  constructor(private readonly inspections: InspectionsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.CreateAppealSchema)) body: z.infer<typeof S.CreateAppealSchema>,
  ) {
    return this.inspections.createAppeal(user.id, body);
  }

  @Roles('admin', 'reviewer')
  @Get()
  list(@Query(new ZodValidationPipe(PaginationSchema)) page: Page) {
    return this.inspections.listAppeals(page.limit, page.offset);
  }

  @Roles('admin', 'reviewer')
  @Patch(':id')
  decide(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(S.DecideAppealSchema)) body: z.infer<typeof S.DecideAppealSchema>,
  ) {
    return this.inspections.decideAppeal(id, user.id, body);
  }
}
