import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SearchSchema } from '../validation/index.js';
import type { z } from 'zod';
import { CategoriesService } from './categories.service.js';

type SearchQuery = z.infer<typeof SearchSchema>;

type CategoryRow = {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  isActive: boolean;
  sortOrder: number;
  parentId: string | null;
};

const toSummary = (c: CategoryRow) => ({
  id: c.id,
  nameAr: c.nameAr,
  nameEn: c.nameEn,
  slug: c.slug,
  isActive: c.isActive,
  sortOrder: c.sortOrder,
  parentId: c.parentId,
});

// ملاحظة: المسارات الثابتة (root / search / parent/:id) لازم تتعرّف قبل ':id' وإلا ':id' هياخدها.
@Public()
@Controller('api/v1/categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  async getAllCategories() {
    return (await this.categoriesService.findAllCategories()).map(toSummary);
  }

  @Get('root')
  async getRootCategories() {
    return (await this.categoriesService.findRootCategories()).map(toSummary);
  }

  @Get('search')
  async searchCategories(@Query(new ZodValidationPipe(SearchSchema)) query: SearchQuery) {
    return (await this.categoriesService.searchCategories(query.q)).map(toSummary);
  }

  @Get('parent/:parentId')
  async getChildrenByParent(@Param('parentId', ParseUUIDPipe) parentId: string) {
    return (await this.categoriesService.findChildrenByParent(parentId)).map(toSummary);
  }

  @Get(':id')
  async getCategoryById(@Param('id', ParseUUIDPipe) id: string) {
    const category = await this.categoriesService.findCategoryById(id);
    if (!category) throw new NotFoundException('Category not found');

    return {
      ...toSummary(category),
      parent: category.parent ? toSummary(category.parent) : null,
      childrenCount: category.children.length,
    };
  }
}
