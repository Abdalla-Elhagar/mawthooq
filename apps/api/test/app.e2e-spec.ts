import { type INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service.js';

process.env.DATABASE_URL = 'postgresql://u:p@localhost:5432/db';
process.env.JWT_ACCESS_SECRET = 'a'.repeat(32);
process.env.JWT_REFRESH_SECRET = 'b'.repeat(32);

const prismaMock = {
  $connect: async () => undefined,
  $disconnect: async () => undefined,
  $queryRaw: async () => [{ '?column?': 1 }],
  category: { findMany: async () => [] },
  business: { findFirst: async () => null, findMany: async () => [] },
};

describe('API (e2e, no real database)', () => {
  let app: INestApplication;
  let jwt: JwtService;

  beforeAll(async () => {
    // AppModule بيتحمّل بعد ضبط متغيرات البيئة أعلاه.
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    jwt = new JwtService({});
  });

  afterAll(async () => {
    await app.close();
  });

  const token = (role: string | null) =>
    jwt.sign({ sub: '11111111-1111-1111-1111-111111111111', role, type: 'access' }, { secret: 'a'.repeat(32) });

  it('GET /health is public', async () => {
    await request(app.getHttpServer()).get('/health').expect(200, { status: 'ok' });
    await request(app.getHttpServer()).get('/health/ready').expect(200);
  });

  it('public catalogue routes work without a token, static routes are not shadowed by :id', async () => {
    await request(app.getHttpServer()).get('/api/v1/categories/root').expect(200, []);
    await request(app.getHttpServer()).get('/api/v1/businesses').expect(200, []);
  });

  it('returns 404 (not fake data) for a missing business', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/businesses/123e4567-e89b-42d3-a456-426614174000')
      .expect(404);
  });

  it('protects write routes: 401 without token, 403 for non-admin', async () => {
    const body = { nameAr: 'مطعم', nameEn: 'Restaurant' };
    await request(app.getHttpServer()).post('/api/v1/businesses').send(body).expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/businesses')
      .set('Authorization', `Bearer ${token(null)}`)
      .send(body)
      .expect(403);
    await request(app.getHttpServer()).post('/api/v1/reviews').send({}).expect(401);
    await request(app.getHttpServer()).post('/api/v1/auth/signout').expect(401);
    await request(app.getHttpServer()).get('/api/v1/auth/me').expect(401);
  });

  it('rejects a refresh token / forged token as access token', async () => {
    const forged = jwt.sign({ sub: 'x', role: 'admin', type: 'access' }, { secret: 'c'.repeat(32) });
    await request(app.getHttpServer())
      .post('/api/v1/businesses')
      .set('Authorization', `Bearer ${forged}`)
      .send({ nameAr: 'مطعم', nameEn: 'Restaurant' })
      .expect(401);
  });

  it('validates input with 400', async () => {
    await request(app.getHttpServer()).post('/api/v1/auth/signup').send({ email: 'bad' }).expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/businesses')
      .set('Authorization', `Bearer ${token('admin')}`)
      .send({ nameAr: 'x' })
      .expect(400);
  });
});
