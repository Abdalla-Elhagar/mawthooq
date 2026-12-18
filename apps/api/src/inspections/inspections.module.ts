import { Module } from '@nestjs/common';
import { AppealsController, InspectionsController } from './inspections.controller.js';
import { InspectionsService } from './inspections.service.js';

@Module({
  controllers: [InspectionsController, AppealsController],
  providers: [InspectionsService],
})
export class InspectionsModule {}
