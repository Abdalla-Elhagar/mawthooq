# MAWTHOOQ — Deployment Guide

## Overview
This guide covers deployment configurations for the MAWTHOOQ platform across different environments and hosting providers.

## Supported Deployment Targets

### 1. NestJS API — Render or Railway
The NestJS API can be deployed to:
- **Render**: Free tier available, automatic deploys from GitHub
- **Railway**: Easy deployment, good developer experience

#### Render Deployment
الطريقة الأسهل: Blueprint جاهز في `render.yaml` (New > Blueprint). بيعمل خدمة Docker + PostgreSQL ويولّد أسرار JWT تلقائياً.
1. اربط الـ repo على Render واختار الـ Blueprint
2. حدّد `CORS_ORIGINS` (دومين الواجهة) يدوياً — التطبيق مش هيشتغل في production من غيره
3. الـ container بيطبّق `prisma migrate deploy` تلقائياً عند كل تشغيل
4. Health check: `GET /health` (liveness) و`GET /health/ready` (يفحص قاعدة البيانات)

> **مطلوب مرة واحدة قبل أول نشر:** مفيش migrations في الـ repo. شغّل محلياً
> `cd apps/api && npx prisma migrate dev --name init` واعمل commit لفولدر `apps/api/prisma/migrations`.

#### Railway Deployment
1. Link your GitHub repository to Railway
2. New Project → Deploy from GitHub
3. Railway will automatically detect NestJS and run build/start

### 2. Next.js Web App — Vercel
1. Connect your repository to Vercel
2. Framework Preset: Next.js (auto-detected)
3. Build and Output Settings: Auto-detected
4. Environment variables: Add from `.env.production`

### 3. Mobile — Expo EAS
1. Install Expo CLI: `pnpm expo install`
2. Configure EAS: `eas init`
3. Build: `eas build -p android -p ios`
4. Submit: `eas submit -p android -p ios`

### 4. PostgreSQL — Managed Database
Recommended providers:
- **Supabase** (free tier available)
- **PlanetScale** (MySQL-compatible, HTTP branching)
- **AWS RDS** (PostgreSQL)
- **Render PostgreSQL** (simple, integrated)

### 5. Media Storage — Cloudinary or S3
- **Cloudinary**: Free tier, easy integration, URL transformations
- **AWS S3**: Scalable, pay-as-you-go, S3-compatible
- **MinIO**: Self-hosted (development only)

### 6. Redis — When Required
- **Upstash Redis**: Serverless, easy setup, pay-as-you-go
- **Redis Labs**: Managed Redis service
- **Upstash**: Free tier available

## Environment Configuration

### Development (`.env.local`)
```env
DATABASE_URL="postgresql://mawthooq:mawthooq_pass@localhost:5432/mawthooq?schema=public"
JWT_ACCESS_SECRET="dev-access-secret-change-me-min-32-chars"
JWT_REFRESH_SECRET="dev-refresh-secret-change-min-32-chars"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="30d"
PORT=3000
S3_ENDPOINT="http://localhost:9000"
S3_REGION="us-east-1"
S3_BUCKET="mawthooq"
S3_ACCESS_KEY="minioadmin"
S3_SECRET_KEY="minioadmin"
S3_FORCE_PATH_STYLE="true"
```

### Production (`.env.production`)
```env
DATABASE_URL="postgresql://user:password@hostname:5432/database?schema=public"
JWT_ACCESS_SECRET="change-this-to-a-secure-32-char-secret"
JWT_REFRESH_SECRET="change-this-to-a-secure-32-char-secret"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="30d"
PORT=3000
NEXT_PUBLIC_APP_URL="https://your-domain.com"
NEXT_PUBLIC_API_URL="https://api.your-domain.com"
# Media (choose one)
# Cloudinary
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="your-cloud-name"
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET="your-upload-preset"
# Or S3
S3_ENDPOINT="https://s3.amazonaws.com"
S3_REGION="us-east-1"
S3_BUCKET="your-bucket-name"
S3_ACCESS_KEY_ID="your-access-key"
S3_SECRET_ACCESS_KEY="your-secret-key"
S3_FORCE_PATH_STYLE="false"
# Redis (optional)
REDIS_URL="rediss://username:password@hostname:port"
```

## Production Checklist

### Pre-Deployment
- [ ] All environment variables configured (no placeholder values)
- [ ] Database migrations tested on staging
- [ ] API contract validated against production
- [ ] Media upload workflow tested
- [ ] Authentication flows tested (register, login, refresh, logout)
- [ ] CORS configuration verified for production domain
- [ ] CSRF tokens configured for cookie-based auth
- [ ] Domain and SSL certificate configured
- [ ] Backup and recovery procedures tested

### Post-Deployment
- [ ] Health checks passing: `GET /health`
- [ ] Monitoring/alerting configured
- [ ] Log aggregation set up
- [ ] Rollback procedure documented and tested
- [ ] Production secrets not exposed in client code
- [ ] Rate limiting active
- [ ] CORS restricted to production domains only

## Rollback Procedure

1. Identify the last known-good deployment
2. Redeploy the previous Docker image or previous framework version
3. Restore database from latest backup if needed
4. Verify all services are healthy
5. Notify stakeholders of the rollback

## HTTPS Configuration

### Using Certbot (Let's Encrypt)
```bash
# Install Certbot
sudo apt-get install certbot

# Obtain certificate
sudo certbot --nginx -d your-domain.com -d api.your-domain.com

# Set up auto-renewal
sudo crontab -e
# Add: 0 * * * * /usr/bin/certbot renew >> /var/log/letencrypt-renew.log 2>&1
```

### Using Cloudflare DNS + Origin Certificates
1. Proxy your domain through Cloudflare
2. Generate origin certificate in Cloudflare
3. Configure your web server to use the origin certificate

## Health Checks

### NestJS API
```
GET /health
```
Returns: `{"status":"ok"}`

### Next.js Web
```
GET /api/health
```
(Add a health endpoint in your Next.js API routes)

### Docker
```bash
docker ps
# Check all containers are running
docker compose ps
```

## Database Backup & Recovery

### Automated Backups (pg_cron)
```sql
-- Create the pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Schedule daily backup at 2 AM
SELECT cron.schedule('0 2 * * *', $$
  COPY (
    SELECT *
    FROM pg_dump -Fc -U mawthooq -d mawthooq
  ) TO '/backups/mawthooq_$(date +%Y%m%d).sql'
$$);
```

### Manual Backup
```bash
docker exec -it mawthooq-postgres-1 pg_dump -U mawthooq mawthooq > backup_$(date +%Y%m%d).sql
```

### Recovery
```bash
# Create a new database
createdb mawthooq_recovery

# Restore from backup
psql -U mawthooq -d mawthooq_recovery < backup_20240115.sql
```

## CI/CD Pipeline

The GitHub Actions workflow (`.github/workflows/ci.yml`) handles:
1. **lint**: Run ESLint with type-aware checking
2. **typecheck**: Run TypeScript type check
3. **test**: Run Vitest unit tests
4. **build**: Build all apps (API, Web, Mobile)
5. **docker**: Build and push Docker images
6. **security**: Run npm audit for vulnerabilities

### Manual Approval for Production
Production deployment requires explicit approval. To deploy:
1. Ensure all CI checks pass
2. Go to the GitHub Actions tab
3. Click "Run workflow"
4. Select the production environment
5. Confirm the deployment

### Staging Workflow
1. Create a staging branch from main
2. Deploy to staging environment
3. Run integration tests
4. After approval, merge to main for production deployment

---
*Last updated: 2026-12-12*
*This document matches the actual implementation and will be updated as the project evolves.*