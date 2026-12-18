import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import type { z } from 'zod';
import { Public, Roles } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import {
  CreateBusinessSchema,
  PaginationSchema,
  UpdateBusinessSchema,
} from '../validation/index.js';
import { BusinessesService } from './businesses.service.js';

type CreateBody = z.infer<typeof CreateBusinessSchema>;
type UpdateBody = z.infer<typeof UpdateBusinessSchema>;
type PageQuery = z.infer<typeof PaginationSchema>;

type BusinessRow = {
  id: string;
  nameAr: string;
  nameEn: string;
  categoryId: string | null;
  status: string;
  trustScore: { toString(): string };
  verificationStatus: string;
  ownerContact: string | null;
  createdAt: Date;
  updatedAt: Date;
  branches?: unknown[];
};

const toResponse = (b: BusinessRow) => ({
  id: b.id,
  nameAr: b.nameAr,
  nameEn: b.nameEn,
  categoryId: b.categoryId,
  status: b.status,
  trustScore: Number(b.trustScore.toString()),
  verificationStatus: b.verificationStatus,
  createdAt: b.createdAt.toISOString(),
  updatedAt: b.updatedAt.toISOString(),
  branchesCount: b.branches?.length ?? 0,
});

@Controller('api/v1/businesses')
export class BusinessesController {
  constructor(private readonly businessesService: BusinessesService) {}

  @Public()
  @Get()
  async getAllBusinesses(@Query(new ZodValidationPipe(PaginationSchema)) page: PageQuery) {
    const rows = await this.businessesService.findAllBusinesses(page.limit, page.offset);
    return rows.map(toResponse);
  }

  @Public()
  @Get('category/:categoryId')
  async getBusinessesByCategory(
    @Param('categoryId', ParseUUIDPipe) categoryId: string,
    @Query(new ZodValidationPipe(PaginationSchema)) page: PageQuery,
  ) {
    const rows = await this.businessesService.findBusinessesByCategory(categoryId, page.limit, page.offset);
    return rows.map(toResponse);
  }

  @Public()
  @Get(':id')
  async getBusinessById(@Param('id', ParseUUIDPipe) id: string) {
    const business = await this.businessesService.findBusinessById(id);
    if (!business) throw new NotFoundException('Business not found');
    return toResponse(business);
  }

  @Roles('admin')
  @Post()
  async createBusiness(@Body(new ZodValidationPipe(CreateBusinessSchema)) body: CreateBody) {
    const created = await this.businessesService.createBusiness(
      body.nameAr,
      body.nameEn,
      body.categoryId,
      body.ownerContact,
    );
    return toResponse(created);
  }

  @Roles('admin')
  @Patch(':id')
  async updateBusiness(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateBusinessSchema)) body: UpdateBody,
  ) {
    const updated = await this.businessesService.updateBusiness(id, body);
    return toResponse(updated);
  }
}
