# موثوق (Mawthooq)

منصة لاكتشاف الأماكن والأنشطة الموثوقة: المطاعم، الكافيهات، محلات الملابس، الصيدليات وغيرها. صاحب النشاط بيضيف نشاطه وفروعه، والعميل بيبحث ويقارن ويقرأ التقييمات، والمفتشين بيتحققوا من الأنشطة ميدانياً.

| الجزء | المسار | التقنية |
|---|---|---|
| API | `apps/api` | NestJS + Prisma + PostgreSQL |
| الويب | `apps/web` | Next.js 16 + Tailwind 4 (RTL عربي) |
| الموبايل | `apps/mobile` | Expo / React Native (قيد التطوير) |

## تشغيل سريع (أول مرة)

المتطلبات: Node 22+، pnpm 12 (`npm i -g pnpm@12.29.0`)، Docker Desktop **شغّال**.

```bash
docker compose up -d      # قاعدة البيانات (PostgreSQL)
pnpm setup                # تثبيت + ملفات البيئة + migrations + بيانات تجريبية
pnpm dev:all              # API على :3000 والويب على :3001
```

افتح http://localhost:3001

> `pnpm setup` بيشتغل على Windows وmac وlinux، وبيولّد أسرار JWT تلقائياً.

## حسابات التطوير

| الدور | البريد | كلمة السر |
|---|---|---|
| مدير النظام | `admin@mawthooq.local` | `Admin#12345` |
| صاحب نشاط | `owner@demo.mawthooq.local` | `Demo#12345` |
| عميل | `sara@demo.mawthooq.local` | `Demo#12345` |
| مفتش | `inspector@demo.mawthooq.local` | `Demo#12345` |
| مراجع | `reviewer@demo.mawthooq.local` | `Demo#12345` |

الحسابات دي للتطوير المحلي فقط. في الإنتاج حدّد `SEED_ADMIN_EMAIL` و`SEED_ADMIN_PASSWORD` (والـ seed بيرفض يضيف بيانات تجريبية في الإنتاج).

## أوامر مفيدة

```bash
pnpm db:seed            # بيانات مرجعية فقط (محافظات، مدن، فئات، أدمن) - آمن للإنتاج
pnpm db:seed:demo       # + أنشطة وفروع وتقييمات تجريبية (تقدر تشغّله أكتر من مرة)
pnpm db:migrate:dev     # بعد تعديل schema.prisma: ينشئ migration جديد
pnpm test               # اختبارات الـ API
pnpm typecheck          # فحص الأنواع
pnpm --filter web build # بناء الويب
```

## حل المشاكل الشائعة

- **`failed to connect to the docker API`**: Docker Desktop مش شغّال. افتحه واستنى "Engine running".
- **الخريطة بيضاء**: لازم إنترنت (صور الخريطة من OpenStreetMap).
- **`Invalid environment configuration`**: شغّل `pnpm init:env` أو راجع `apps/api/.env` (الأسرار 32 حرف على الأقل).
- **CORS error في المتصفح**: دومين الويب لازم يكون ضمن `CORS_ORIGINS` في `apps/api/.env`.

## توثيق إضافي

`START HERE.md` (تشغيل تفصيلي) · `PROGRESS.md` (حالة الشغل) · `docs/DEPLOYMENT.md` (النشر) · `DATABASE_DESIGN.md` · `TECHNICAL_ARCHITECTURE.md`
