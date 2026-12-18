# syntax=docker/dockerfile:1
# صورة الإنتاج للـ API. الـ build context = جذر المشروع:  docker build -t mawthooq .

FROM node:22-slim AS base
# openssl مطلوب لـ Prisma query engine
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/* \
 && npm install -g pnpm@12.29.0
WORKDIR /repo

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile --filter api...
RUN pnpm --filter api build
# يطلّع نسخة production فقط (من غير devDependencies) في /out
RUN pnpm --filter api --prod deploy /out \
 && cp -r apps/api/dist /out/dist \
 && cp -r apps/api/prisma /out/prisma
RUN cd /out && ./node_modules/.bin/prisma generate

FROM node:22-slim AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node:node /out ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# بيطبّق migrations المعلّقة ثم يشغّل السيرفر
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && node dist/main"]
