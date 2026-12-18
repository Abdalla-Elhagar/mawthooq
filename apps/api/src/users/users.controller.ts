import { Body, Controller, Get, NotFoundException, Patch } from '@nestjs/common';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { PrismaService } from '../prisma/prisma.service.js';

const UpdateProfileSchema = z
  .object({
    nameAr: z.string().trim().min(2).max(100),
    nameEn: z.string().trim().min(2).max(100),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'At least one field is required' });

const select = { id: true, email: true, nameAr: true, nameEn: true, phone: true, createdAt: true } as const;

@Controller('api/v1/users')
export class UsersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('profile')
  async get(@CurrentUser() user: AuthUser) {
    const profile = await this.prisma.user.findFirst({ where: { id: user.id, deletedAt: null }, select });
    if (!profile) throw new NotFoundException('User not found');
    return profile;
  }

  @Patch('profile')
  async update(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(UpdateProfileSchema)) body: z.infer<typeof UpdateProfileSchema>,
  ) {
    await this.prisma.user.updateMany({ where: { id: user.id, deletedAt: null }, data: body });
    return this.get(user);
  }
}
