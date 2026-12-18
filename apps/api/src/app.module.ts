import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AuditInterceptor } from './audit/audit.interceptor.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { validateEnv } from './config/env.js';
import { AuthModule } from './auth/auth.module.js';
import { BusinessesModule } from './businesses/businesses.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { GeographyModule } from './geography/geography.module.js';
import { AdminModule } from './admin/admin.module.js';
import { BranchesModule } from './branches/branches.module.js';
import { ClaimsModule } from './claims/claims.module.js';
import { ComplaintsModule } from './complaints/complaints.module.js';
import { InspectionsModule } from './inspections/inspections.module.js';
import { SubmissionsModule } from './submissions/submissions.module.js';
import { UsersModule } from './users/users.module.js';
import { MeModule } from './me/me.module.js';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // حد عام: 120 طلب في الدقيقة لكل IP. endpoints الدخول ليها حد أشد (انظر AuthController).
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    GeographyModule,
    CategoriesModule,
    BusinessesModule,
    ReviewsModule,
    AdminModule,
    BranchesModule,
    ClaimsModule,
    ComplaintsModule,
    InspectionsModule,
    SubmissionsModule,
    UsersModule,
    MeModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
})
export class AppModule {}
