import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service.js';

const config = new ConfigService({
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  JWT_ACCESS_EXPIRES_IN: '15m',
  JWT_REFRESH_EXPIRES_IN: '30d',
});

function makeService() {
  // نحاكي جدول users في الذاكرة.
  const users = new Map<string, any>();
  const prisma = {
    user: {
      findUnique: async ({ where }: any) =>
        [...users.values()].find((u) => (where.email ? u.email === where.email : u.id === where.id)) ?? null,
      create: async ({ data }: any) => {
        const u = { id: `id-${users.size + 1}`, deletedAt: null, refreshTokenHash: null, role: null, ...data };
        users.set(u.id, u);
        return u;
      },
      update: async ({ where, data }: any) => Object.assign(users.get(where.id), data),
      updateMany: async ({ where, data }: any) => Object.assign(users.get(where.id), data),
    },
  };
  return { service: new AuthService(prisma as any, new JwtService({}), config), users };
}

describe('AuthService', () => {
  it('registers, hashes the password and rejects duplicates (case-insensitive)', async () => {
    const { service, users } = makeService();
    const tokens = await service.register('A@x.com', 'password123', 'اسم', 'Name');
    expect(tokens.accessToken).toBeTruthy();
    const stored = [...users.values()][0];
    expect(stored.email).toBe('a@x.com');
    expect(stored.passwordHash).not.toContain('password123');
    await expect(service.register('a@X.com', 'password123', 'اسم', 'Name')).rejects.toBeInstanceOf(ConflictException);
  });

  it('logs in with right password only', async () => {
    const { service } = makeService();
    await service.register('a@x.com', 'password123', 'اسم', 'Name');
    expect((await service.login('a@x.com', 'password123')).refreshToken).toBeTruthy();
    await expect(service.login('a@x.com', 'wrong-pass')).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.login('nobody@x.com', 'password123')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rotates refresh tokens and revokes the session on reuse', async () => {
    const { service, users } = makeService();
    const first = await service.register('a@x.com', 'password123', 'اسم', 'Name');
    const second = await service.refresh(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);

    // إعادة استخدام التوكن القديم مرفوضة وبتلغي الجلسة كلها
    await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
    expect([...users.values()][0].refreshTokenHash).toBeNull();
    await expect(service.refresh(second.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects an access token used as a refresh token and garbage', async () => {
    const { service } = makeService();
    const t = await service.register('a@x.com', 'password123', 'اسم', 'Name');
    await expect(service.refresh(t.accessToken)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service.refresh('garbage')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('signout invalidates the refresh token', async () => {
    const { service, users } = makeService();
    const t = await service.register('a@x.com', 'password123', 'اسم', 'Name');
    await service.signout([...users.values()][0].id);
    await expect(service.refresh(t.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('bcrypt hash verifies (sanity)', async () => {
    expect(await bcrypt.compare('x', await bcrypt.hash('x', 4))).toBe(true);
  });
});
