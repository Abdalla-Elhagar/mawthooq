import { ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AccessTokenPayload, RefreshTokenPayload } from './auth.types.js';

export type TokenPair = { accessToken: string; refreshToken: string };

const BCRYPT_ROUNDS = 12;
// hash وهمي بيستخدم لتثبيت زمن الاستجابة لما الإيميل مش موجود (يمنع user enumeration بالتوقيت).
const DUMMY_HASH = '$2b$12$C6UzMDM.H6dfI/f/IKcEeO5yBwJ8bYh0nYV0S5QJ3lN1o3Xo4kz8e';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async register(email: string, password: string, nameAr: string, nameEn: string): Promise<TokenPair> {
    const normalized = email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email: normalized } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const user = await this.prisma.user.create({
      data: {
        email: normalized,
        passwordHash: await bcrypt.hash(password, BCRYPT_ROUNDS),
        nameAr,
        nameEn,
      },
      include: { role: true },
    });

    return this.issueTokens(user.id, user.role?.code ?? null);
  }

  async login(email: string, password: string): Promise<TokenPair> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      include: { role: true },
    });

    const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || user.deletedAt || !valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    return this.issueTokens(user.id, user.role?.code ?? null);
  }

  /** تدوير الـ refresh token: القديم بيتبطل والجديد بيتسجّل. أي إعادة استخدام للقديم بتلغي الجلسة. */
  async refresh(token: string): Promise<TokenPair> {
    let payload: RefreshTokenPayload;
    try {
      payload = this.jwt.verify<RefreshTokenPayload>(token, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });
    if (!user || user.deletedAt || !user.refreshTokenHash) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (user.refreshTokenHash !== this.hashToken(token)) {
      // توكن قديم أو مسروق اتعاد استخدامه: نلغي الجلسة بالكامل.
      await this.prisma.user.update({ where: { id: user.id }, data: { refreshTokenHash: null } });
      throw new UnauthorizedException('Invalid refresh token');
    }

    return this.issueTokens(user.id, user.role?.code ?? null);
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    if (!user || user.deletedAt) throw new NotFoundException('User not found');
    return {
      id: user.id,
      email: user.email,
      nameAr: user.nameAr,
      nameEn: user.nameEn,
      role: user.role?.code ?? null,
    };
  }

  async signout(userId: string): Promise<{ message: string }> {
    await this.prisma.user.updateMany({ where: { id: userId }, data: { refreshTokenHash: null } });
    return { message: 'Successfully signed out' };
  }

  private async issueTokens(userId: string, role: string | null): Promise<TokenPair> {
    const accessPayload: AccessTokenPayload = { sub: userId, role, type: 'access' };
    const refreshPayload: RefreshTokenPayload = { sub: userId, jti: randomUUID(), type: 'refresh' };

    const accessToken = this.jwt.sign(accessPayload, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.config.getOrThrow<string>('JWT_ACCESS_EXPIRES_IN') as never,
    });
    const refreshToken = this.jwt.sign(refreshPayload, {
      secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.config.getOrThrow<string>('JWT_REFRESH_EXPIRES_IN') as never,
    });

    await this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash: this.hashToken(refreshToken) },
    });

    return { accessToken, refreshToken };
  }

  /**
   * SHA-256 وليس bcrypt: bcrypt بيقطع المدخل عند 72 بايت، وكل الـ JWTs بتبدأ بنفس الـ header،
   * فأي توكن كان هيتطابق مع أي توكن تاني لنفس المستخدم.
   */
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
