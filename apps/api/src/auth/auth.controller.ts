import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { RefreshTokenSchema, SigninSchema, SignupSchema } from '../validation/index.js';
import type { z } from 'zod';
import { AuthService } from './auth.service.js';
import { CurrentUser, Public } from './decorators.js';
import type { AuthUser } from './auth.types.js';

type SignupBody = z.infer<typeof SignupSchema>;
type SigninBody = z.infer<typeof SigninSchema>;
type RefreshBody = z.infer<typeof RefreshTokenSchema>;

// حد أشد على endpoints الدخول لمنع brute force: 10 طلبات في الدقيقة لكل IP.
const AUTH_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('signup')
  signup(@Body(new ZodValidationPipe(SignupSchema)) body: SignupBody) {
    return this.authService.register(body.email, body.password, body.nameAr, body.nameEn);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('signin')
  signin(@Body(new ZodValidationPipe(SigninSchema)) body: SigninBody) {
    return this.authService.login(body.email, body.password);
  }

  @Public()
  @Throttle(AUTH_THROTTLE)
  @HttpCode(200)
  @Post('refresh')
  refresh(@Body(new ZodValidationPipe(RefreshTokenSchema)) body: RefreshBody) {
    return this.authService.refresh(body.refreshToken);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user.id);
  }

  @HttpCode(200)
  @Post('signout')
  signout(@CurrentUser() user: AuthUser) {
    return this.authService.signout(user.id);
  }
}
