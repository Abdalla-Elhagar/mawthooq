/**
 * Seed idempotent: تقدر تشغّله أكتر من مرة من غير تكرار بيانات.
 *
 *   pnpm --filter api db:seed                  # بيانات مرجعية + حساب admin
 *   pnpm --filter api db:seed:demo             # + بيانات تجريبية للتطوير (أنشطة، فروع، تقييمات، مستخدمين)
 *
 * المتغيرات:
 *   SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD  حساب الأدمن (في production لازم يتحددوا صراحةً)
 *   SEED_DEMO=true                          يضيف بيانات تجريبية (ممنوع في production إلا مع SEED_ALLOW_DEMO_IN_PRODUCTION=true)
 */
import type { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';
import { CATEGORIES } from './categories.js';
import { DEMO_BUSINESSES, DEMO_REVIEWS } from './demo.js';
import { GOVERNORATES, slugCode } from './geography.js';

const ROUNDS = 12;
export const DEMO_PASSWORD = 'Demo#12345';
export const DEV_ADMIN = { email: 'admin@mawthooq.local', password: 'Admin#12345' };

/** UUID ثابت من نص، عشان بيانات الديمو تتعمل upsert بدل ما تتكرر. */
export function stableId(key: string): string {
  const h = createHash('sha1').update(`mawthooq-demo:${key}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export type SeedOptions = {
  production: boolean;
  demo: boolean;
  admin?: { email: string; password: string };
  log?: (msg: string) => void;
};

export async function runSeed(prisma: PrismaClient, opts: SeedOptions) {
  const log = opts.log ?? (() => undefined);

  // 1) الأدوار (موجودة من الـ migrations، بنتأكد بس)
  const roles = await Promise.all(
    [
      { code: 'admin', name: 'Admin', nameAr: 'مدير النظام' },
      { code: 'reviewer', name: 'Reviewer', nameAr: 'مراجع' },
      { code: 'inspector', name: 'Inspector', nameAr: 'مفتش' },
    ].map((r) =>
      prisma.role.upsert({ where: { code: r.code }, update: {}, create: r }),
    ),
  );
  const roleId = Object.fromEntries(roles.map((r) => [r.code, r.id]));

  // 2) المحافظات والمدن والمناطق
  let cityCount = 0;
  const govId: Record<string, string> = {};
  const cityId: Record<string, string> = {}; // `${govCode}:${cityEn}`
  const areaId: Record<string, string> = {}; // `${govCode}:${cityEn}:${areaEn}`
  for (const g of GOVERNORATES) {
    const gov = await prisma.governorate.upsert({
      where: { code: g.code },
      update: { nameAr: g.ar, nameEn: g.en },
      create: { code: g.code, nameAr: g.ar, nameEn: g.en },
    });
    govId[g.code] = gov.id;
    for (const c of g.cities) {
      const code = slugCode(c.en);
      const city = await prisma.city.upsert({
        where: { governorateId_code: { governorateId: gov.id, code } },
        update: { nameAr: c.ar, nameEn: c.en },
        create: { governorateId: gov.id, code, nameAr: c.ar, nameEn: c.en },
      });
      cityId[`${g.code}:${c.en}`] = city.id;
      cityCount++;
      for (const [aAr, aEn] of c.areas ?? []) {
        const area = await prisma.area.upsert({
          where: { cityId_code: { cityId: city.id, code: slugCode(aEn) } },
          update: { nameAr: aAr, nameEn: aEn },
          create: { cityId: city.id, code: slugCode(aEn), nameAr: aAr, nameEn: aEn },
        });
        areaId[`${g.code}:${c.en}:${aEn}`] = area.id;
      }
    }
  }
  log(`geography: ${GOVERNORATES.length} governorates, ${cityCount} cities, ${Object.keys(areaId).length} areas`);

  // 3) الفئات
  const categoryId: Record<string, string> = {};
  let order = 0;
  for (const c of CATEGORIES) {
    const root = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { nameAr: c.ar, nameEn: c.en, icon: c.icon, sortOrder: order, isActive: true },
      create: { slug: c.slug, nameAr: c.ar, nameEn: c.en, icon: c.icon, sortOrder: order },
    });
    categoryId[c.slug] = root.id;
    order += 10;
    let childOrder = 0;
    for (const ch of c.children ?? []) {
      const child = await prisma.category.upsert({
        where: { slug: ch.slug },
        update: { nameAr: ch.ar, nameEn: ch.en, parentId: root.id, sortOrder: childOrder, isActive: true },
        create: { slug: ch.slug, nameAr: ch.ar, nameEn: ch.en, parentId: root.id, sortOrder: childOrder },
      });
      categoryId[ch.slug] = child.id;
      childOrder += 10;
    }
  }
  log(`categories: ${Object.keys(categoryId).length}`);

  // 4) حساب الأدمن (الباسورد بيتحدد وقت الإنشاء فقط، إعادة التشغيل ما بتغيّرهوش)
  const admin = opts.admin ?? DEV_ADMIN;
  const existing = await prisma.user.findUnique({ where: { email: admin.email.toLowerCase() } });
  if (existing) {
    await prisma.user.update({ where: { id: existing.id }, data: { roleId: roleId.admin, deletedAt: null } });
    log(`admin: ${admin.email} (already existed, role ensured)`);
  } else {
    await prisma.user.create({
      data: {
        email: admin.email.toLowerCase(),
        passwordHash: await bcrypt.hash(admin.password, ROUNDS),
        nameAr: 'مدير النظام',
        nameEn: 'Administrator',
        roleId: roleId.admin,
        isEmailVerified: true,
      },
    });
    log(`admin: ${admin.email} created`);
  }

  if (!opts.demo) return;

  // 5) بيانات تجريبية
  const hash = await bcrypt.hash(DEMO_PASSWORD, ROUNDS);
  const mkUser = (email: string, nameAr: string, nameEn: string, role?: string) =>
    prisma.user.upsert({
      where: { email },
      update: role ? { roleId: roleId[role] } : {},
      create: { email, passwordHash: hash, nameAr, nameEn, roleId: role ? roleId[role] : null, isEmailVerified: true },
    });
  const owner = await mkUser('owner@demo.mawthooq.local', 'صاحب نشاط تجريبي', 'Demo Owner');
  const customers = await Promise.all([
    mkUser('sara@demo.mawthooq.local', 'سارة محمد', 'Sara Mohamed'),
    mkUser('omar@demo.mawthooq.local', 'عمر أحمد', 'Omar Ahmed'),
    mkUser('mona@demo.mawthooq.local', 'منى علي', 'Mona Ali'),
    mkUser('youssef@demo.mawthooq.local', 'يوسف حسن', 'Youssef Hassan'),
  ]);
  await mkUser('inspector@demo.mawthooq.local', 'مفتش تجريبي', 'Demo Inspector', 'inspector');
  await mkUser('reviewer@demo.mawthooq.local', 'مراجع تجريبي', 'Demo Reviewer', 'reviewer');

  let branches = 0;
  let reviews = 0;
  let i = 0;
  const inOneYear = new Date(Date.now() + 365 * 24 * 3600 * 1000);
  for (const b of DEMO_BUSINESSES) {
    const business = await prisma.business.upsert({
      where: { id: stableId(b.key) },
      update: {},
      create: {
        id: stableId(b.key),
        nameAr: b.ar,
        nameEn: b.en,
        categoryId: categoryId[b.category],
        status: 'active',
        trustScore: b.trust,
        verificationStatus: b.verified ? 'verified' : 'pending',
        verificationExpires: b.verified ? inOneYear : null,
      },
    });
    await prisma.businessManager.upsert({
      where: { userId_businessId: { userId: owner.id, businessId: business.id } },
      update: {},
      create: { userId: owner.id, businessId: business.id, permissionLevel: 'owner', isPrimary: true },
    });

    for (const br of b.branches) {
      const branch = await prisma.branch.upsert({
        where: { id: stableId(br.key) },
        update: {},
        create: {
          id: stableId(br.key),
          businessId: business.id,
          nameAr: br.ar,
          nameEn: br.en,
          address: br.address,
          description: br.description,
          phone: br.phone,
          whatsapp: br.whatsapp,
          openingHours: br.hours,
          governorateId: govId[br.governorate],
          cityId: cityId[`${br.governorate}:${br.city}`],
          areaId: br.area ? areaId[`${br.governorate}:${br.city}:${br.area}`] : null,
          latitude: br.lat,
          longitude: br.lng,
          status: 'active',
          verificationStatus: br.verified ? 'verified' : 'pending',
          verificationScore: br.verified ? 80 + (i % 15) : null,
          verificationExpires: br.verified ? inOneYear : null,
        },
      });
      branches++;
      // 3 تقييمات لكل فرع من عملاء مختلفين
      for (let k = 0; k < 3; k++) {
        const tpl = DEMO_REVIEWS[(i + k) % DEMO_REVIEWS.length];
        const customer = customers[(i + k) % customers.length];
        await prisma.review.upsert({
          where: { id: stableId(`${br.key}:review:${k}`) },
          update: {},
          create: {
            id: stableId(`${br.key}:review:${k}`),
            branchId: branch.id,
            customerId: customer.id,
            rating: tpl.rating,
            titleAr: tpl.title,
            titleEn: tpl.titleEn,
            contentAr: tpl.content,
            status: 'published',
          },
        });
        reviews++;
      }
      i++;
    }
  }
  log(`demo: ${DEMO_BUSINESSES.length} businesses, ${branches} branches, ${reviews} reviews, 7 users (password: ${DEMO_PASSWORD})`);
}
