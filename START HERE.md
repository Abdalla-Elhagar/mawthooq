# تشغيل موثوق

المتطلبات: Node 22+، Docker، pnpm 12 (`npm i -g pnpm@12.29.0`).

> الكود الجديد ما اتشغلش قبل التسليم. اعمل خطوة 3 قبل أي حاجة تانية.

## 1. الإعدادات
```bash
cp .env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env
```
(على PowerShell نفس الأوامر شغالة.)

## 2. تثبيت
```bash
pnpm install
pnpm db:generate
```

## 3. فحص
```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm --filter api test:e2e
pnpm build
pnpm --filter web typecheck
pnpm --filter web lint
pnpm --filter web build
pnpm --filter mobile typecheck
```

## 4. قاعدة البيانات
```bash
docker compose up -d postgres
pnpm db:migrate:deploy
```

## 5. تشغيل (كل واحد في terminal)
```bash
pnpm dev          # API     http://localhost:3000
pnpm dev:web      # الويب   http://localhost:3001
pnpm dev:mobile   # الموبايل (Expo)
```

## 6. أول أدمن
سجل حساب من http://localhost:3001/login وبعدين:
```bash
docker compose exec postgres psql -U mawthooq -d mawthooq -c "UPDATE users SET role_id = (SELECT id FROM roles WHERE code = 'admin') WHERE email = 'your@email';"
```
اعمل تسجيل خروج ودخول، وافتح http://localhost:3001/admin
ضيف فئة ومحافظة ومدينة الأول، وبعدها صفحة "أضف نشاطك" هتشتغل.

## 7. لو هترفع على GitHub
`apps/web` و`apps/mobile` متسجلين عندك كـ submodules بالغلط. قبل الـ commit:
```bash
git rm --cached apps/web apps/mobile
git add apps/web apps/mobile
```
ولو جوه أي واحد منهم فولدر `.git` عندك، امسحه الأول.
