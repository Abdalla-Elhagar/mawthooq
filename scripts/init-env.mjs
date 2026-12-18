// يجهّز ملفات البيئة للتطوير المحلي (شغال على Windows وmac وlinux):  pnpm init:env
// - بينسخ .env.example لكل تطبيق لو الملف مش موجود (ما بيمسحش ملف موجود)
// - بيولّد أسرار JWT عشوائية للـ API
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const secret = () => randomBytes(48).toString("base64");

const apiEnv = "apps/api/.env";
if (existsSync(apiEnv)) {
  console.log(`= ${apiEnv} موجود، سيبته زي ما هو`);
} else {
  const content = readFileSync(".env.example", "utf8")
    .replace(/JWT_ACCESS_SECRET=.*/, `JWT_ACCESS_SECRET="${secret()}"`)
    .replace(/JWT_REFRESH_SECRET=.*/, `JWT_REFRESH_SECRET="${secret()}"`);
  writeFileSync(apiEnv, content);
  console.log(`+ ${apiEnv} (مع أسرار JWT جديدة)`);
}

for (const [from, to] of [
  ["apps/web/.env.example", "apps/web/.env.local"],
  ["apps/mobile/.env.example", "apps/mobile/.env"],
]) {
  if (!existsSync(from)) continue;
  if (existsSync(to)) console.log(`= ${to} موجود، سيبته زي ما هو`);
  else {
    copyFileSync(from, to);
    console.log(`+ ${to}`);
  }
}
