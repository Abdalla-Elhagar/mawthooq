import { PrismaClient } from '@prisma/client';
import { DEV_ADMIN, runSeed } from './index.js';

async function main() {
  const production = process.env.NODE_ENV === 'production';
  const demo = process.env.SEED_DEMO === 'true' || process.argv.includes('--demo');
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (production && (!email || !password)) {
    throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required when NODE_ENV=production');
  }
  if (password && password.length < 10) {
    throw new Error('SEED_ADMIN_PASSWORD must be at least 10 characters');
  }
  if (production && demo && process.env.SEED_ALLOW_DEMO_IN_PRODUCTION !== 'true') {
    throw new Error('Refusing to seed demo data in production (set SEED_ALLOW_DEMO_IN_PRODUCTION=true to override)');
  }

  const prisma = new PrismaClient();
  try {
    await runSeed(prisma, {
      production,
      demo,
      admin: email && password ? { email, password } : undefined,
      log: (m) => console.log(`[seed] ${m}`),
    });
    if (!email) {
      console.log(`[seed] dev admin: ${DEV_ADMIN.email} / ${DEV_ADMIN.password}  (غيّرهم بـ SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD)`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
