# MAWTHOOQ — Environment Variables Reference

This document lists all environment variables used across the MAWTHOOQ monorepo, organized by application.

## Root Level (.env, .env.local, .env.production)

| Variable | Required | Description | Default |
|----------|----------|-------------|---------|
| `DATABASE_URL` | ✅ Yes | PostgreSQL connection string | — |
| `JWT_ACCESS_SECRET` | ✅ Yes | Secret for signing access tokens | Must be 32+ chars |
| `JWT_REFRESH_SECRET` | ✅ Yes | Secret for signing refresh tokens | Must be 32+ chars |
| `JWT_ACCESS_EXPIRES_IN` | ✅ Yes | Access token expiry | `15m` |
| `JWT_REFRESH_EXPIRES_IN` | ✅ Yes | Refresh token expiry | `30d` |
| `PORT` | ❌ No | API port | `3000` |
| `S3_ENDPOINT` | ❌ No | MinIO/S3 endpoint URL | `http://localhost:9000` |
| `S3_REGION` | ❌ No | S3 region | `us-east-1` |
| `S3_BUCKET` | ❌ No | Bucket/container name | `mawthooq` |
| `S3_ACCESS_KEY` | ❌ No | Access key for MinIO | `minioadmin` |
| `S3_SECRET_KEY` | ❌ No | Secret key for MinIO | `minioadmin` |
| `S3_FORCE_PATH_STYLE` | ❌ No | Force path-style URLs | `true` (local) / `false` (production) |
| `NEXT_PUBLIC_APP_URL` | ❌ No | Frontend app URL (Next.js) | — |
| `NEXT_PUBLIC_API_URL` | ❌ No | API URL for frontend calls | — |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | ❌ No | Cloudinary cloud name | — |
| `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | ❌ No | Cloudinary upload preset | — |
| `REDIS_URL` | ❌ No | Redis connection URL (redis:// or rediss://) | — |

### Per-Application Variables

#### API (`apps/api/.env`)
| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ Yes | PostgreSQL connection |
| `JWT_ACCESS_SECRET` | ✅ Yes | 32+ char secret |
| `JWT_REFRESH_SECRET` | ✅ Yes | 32+ char secret |
| `JWT_ACCESS_EXPIRES_IN` | ✅ Yes | Token expiry |
| `JWT_REFRESH_EXPIRES_IN` | ✅ Yes | Refresh token expiry |
| `PORT` | ✅ Yes | Server port |
| `S3_ENDPOINT` | ⚠️ Conditional | MinIO local or Cloudinary/S3 prod |
| `S3_REGION` | ⚠️ Conditional | — |
| `S3_BUCKET` | ⚠️ Conditional | Bucket name |
| `S3_ACCESS_KEY` | ⚠️ Conditional | — |
| `S3_SECRET_KEY` | ⚠️ Conditional | — |
| `S3_FORCE_PATH_STYLE` | ⚠️ Conditional | `true` for local MinIO |

#### Web (`apps/web/.env.local`)
| Variable | Required | Description |
|----------|----------|-------------|
| `NEXT_PUBLIC_API_URL` | ✅ Yes | Backend API base URL |
| `NEXT_PUBLIC_APP_URL` | ✅ Yes | Frontend app URL |
| `DATABASE_URL` | ❌ No | May be needed for API routes |
| `JWT_SECRET` | ⚠️ Conditional | If using backend auth |

#### Mobile (`apps/mobile/.env`)
| Variable | Required | Description |
|----------|----------|-------------|
| `EXPO_PUBLIC_API_URL` | ✅ Yes | Backend API base URL |
| `EXPO_PUBLIC_APP_URL` | ✅ Yes | Frontend app URL |
| `EXPO_PUBLIC_ENABLE_LOCAL_GATEWAY` | ⚠️ Conditional | `true` for development tunneling |

## Security Rules

### Never Commit
- ✅ Never commit `.env` files with real credentials to version control
- ✅ Always use `.env.example` with placeholder values
- ✅ Use `.gitignore` to exclude `.env*` files
- ✅ Use secret management in production (Vault, AWS Secrets Manager, etc.)

### Required Length
- ✅ `JWT_ACCESS_SECRET` must be at least 32 characters
- ✅ `JWT_REFRESH_SECRET` must be at least 32 characters
- ✅ Never use the default `"secret"` in production

### HTTPS Required
- ✅ Never expose JWT secrets in client-side code
- ✅ Use `rediss://` (SSL) for Redis in production
- ✅ Rotate secrets regularly (quarterly recommended)

## Variable Substitution

The following variables are automatically substituted by the framework:

| Variable | Substituted By | Purpose |
|----------|---------------|---------|
| `DATABASE_URL` | Prisma / TypeORM | Database connection |
| `JWT_ACCESS_SECRET` | NestJS `JwtModule` | Access token signing |
| `JWT_REFRESH_SECRET` | NestJS `JwtModule` | Refresh token signing |
| `NEXT_PUBLIC_*` | Next.js `process.env` | Accessible from browser |
| `EXPO_PUBLIC_*` | Expo `expo-variables` | Accessible from Expo go |

## Verification

To verify your environment configuration is correct:

```bash
# From the project root
pnpm check:env

# Or manually check:
cat .env | grep -E "DATABASE_URL|JWT_ACCESS_SECRET|JWT_REFRESH_SECRET"
# Should not contain placeholder values like "change-me" or "secret"
```

## Migration Between Providers

### From MinIO to Cloudinary
1. Update `.env` to use Cloudinary variables
2. Update media upload service to use Cloudinary SDK
3. Migrate existing MinIO images to Cloudinary (one-time operation)
4. Update any image URL references in the database

### From S3 to Cloudinary
1. Follow same steps as MinIO → Cloudinary
2. Update `S3_FORCE_PATH_STYLE` to `false`
3. Cloudinary URLs have different format — update any custom processing

### From Self-Hosted Redis to Upstash
1. Get Upstash Redis URL
2. Update `REDIS_URL` in production `.env`
3. Update connection configuration in your code
4. Test all Redis-dependent features

---
*Document version: 1.0 — Last updated: 2026-12-12*
*Matches the actual implementation in this repository.*