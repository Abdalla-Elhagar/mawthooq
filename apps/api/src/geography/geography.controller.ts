import { Controller, Get, NotFoundException, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { Public } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { SearchSchema } from '../validation/index.js';
import { z } from 'zod';
import { GeographyService } from './geography.service.js';

const CitySearchSchema = SearchSchema.extend({ governorateId: z.string().uuid().optional() });
type SearchQuery = z.infer<typeof SearchSchema>;
type CitySearchQuery = z.infer<typeof CitySearchSchema>;

@Public()
@Controller('api/v1/geography')
export class GeographyController {
  constructor(private readonly geographyService: GeographyService) {}

  @Get('governorates')
  getGovernorates() {
    return this.geographyService.findAllGovernorates();
  }

  @Get('governorates/:id')
  async getGovernorateById(@Param('id', ParseUUIDPipe) id: string) {
    const governorate = await this.geographyService.findGovernorateById(id);
    if (!governorate) throw new NotFoundException('Governorate not found');
    return governorate;
  }

  @Get('governorates/:governorateId/cities')
  getCitiesByGovernorate(@Param('governorateId', ParseUUIDPipe) governorateId: string) {
    return this.geographyService.findCitiesByGovernorate(governorateId);
  }

  @Get('cities/:id/areas')
  getAreasByCity(@Param('id', ParseUUIDPipe) cityId: string) {
    return this.geographyService.findAreasByCity(cityId);
  }

  @Get('search/governorates')
  searchGovernorates(@Query(new ZodValidationPipe(SearchSchema)) query: SearchQuery) {
    return this.geographyService.searchGovernorates(query.q);
  }

  @Get('search/cities')
  searchCities(@Query(new ZodValidationPipe(CitySearchSchema)) query: CitySearchQuery) {
    return this.geographyService.searchCities(query.q, query.governorateId);
  }
}
