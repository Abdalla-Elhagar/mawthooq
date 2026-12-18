import { Module } from '@nestjs/common';
import { AdminController, ModerationController } from './admin.controller.js';
import { AdminService } from './admin.service.js';

@Module({ controllers: [AdminController, ModerationController], providers: [AdminService] })
export class AdminModule {}
