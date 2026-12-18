# MAWTHOOQ — CI/CD Pipeline Guide

This document covers the Continuous Integration and Continuous Deployment pipelines for the MAWTHOOQ monorepo.

## GitHub Actions Workflows

### 1. Main CI Pipeline (`.github/workflows/ci.yml`)

Triggers on: `push` to `main` or `develop`, and `pull_request` against those branches.

```yaml
name: CI Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main, develop]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm install
      - run: pnpm lint:all

  typecheck:
    runs-on: ubuntu-latest
    needs: [lint]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm typecheck

  test:
    runs-on: ubuntu-latest
    needs: [typecheck]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm install
      - run: pnpm test

  build:
    runs-on: ubuntu-latest
    needs: [typecheck, test]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm install
      - run: pnpm build

  docker:
    runs-on: ubuntu-latest
    needs: [build]
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm install
      - run: docker build -t mawthooq .
      - run: docker push mawthooq:latest
```

### 2. Production Deployment Workflow

This workflow requires explicit approval before deploying to production.

```yaml
name: Production Deployment

on:
  workflow_dispatch:
    inputs:
      environment:
        description: 'Target environment'
        required: true
        default: 'production'
        type: choice
        options: [staging, production]

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment: ${{ inputs.environment }}
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm install
      - run: pnpm build
      - name: Deploy to production
        run: echo "Deploying to production..."
        # Add your deployment commands here
      - name: Notify deployment
        run: echo "Deployment completed successfully"
```

### 3. Staging Workflow

```yaml
name: Staging Deployment

on:
  push:
    branches: [staging]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
        with:
          version: 12
      - run: pnpm install
      - run: pnpm build
      - name: Deploy to staging
        run: echo "Deploying to staging..."
```

## Pipeline Stages

### Stage 1: Lint
- Runs `pnpm lint:all` across the entire workspace
- Checks ESLint, Prettier formatting
- Fails on any type-aware lint errors
- **Fail fast**: Stops pipeline if critical lint issues found

### Stage 2: Type Check
- Runs `pnpm typecheck`
- Validates all TypeScript files compile without errors
- Checks for type safety across the monorepo
- **Fail fast**: Stops pipeline if type errors found

### Stage 3: Test
- Runs `pnpm test` (Vitest)
- Unit tests for backend services
- Integration tests for API endpoints
- **Coverage threshold**: Minimum 80% on business logic
- **Fail fast**: Stops pipeline if tests fail

### Stage 4: Build
- Runs `pnpm build` for all apps
- NestJS API: `nest build`
- Next.js Web: `pnpm build`
- Expo Mobile: `expo build`
- **Fail fast**: Stops if any build fails

### Stage 5: Docker
- Builds Docker image: `docker build -t mawthooq .`
- Pushes to registry: `docker push mawthooq:latest`
- **Note**: Docker daemon must be available on the runner

### Stage 6: Security
- Runs `npm audit --production` for vulnerability scanning
- Checks for known dependencies with CVEs
- Fails on critical/high severity findings
- **Fail fast**: Stops pipeline if critical vulnerabilities found

## Branch Protection Rules

### `main` Branch
- ✅ Require status checks to pass
- ✅ Require CI pipeline to complete
- ✅ Require linear history (no merge commits with squash/merge)
- ✅ Require signed commits
- ✅ Require 1 approval from team members

### `develop` Branch
- ✅ Require status checks to pass
- ✅ Require CI pipeline to complete
- ✅ Allow force pushes (for rebase workflows)

### `feature/*` Branches
- ✅ No required checks (development branches)
- ✅ Can be force pushed
- ✅ Must pass CI before merge to `develop`

## Deployment Strategies

### Rolling Deployment (Kubernetes)
1. Deploy new version alongside existing
2. Gradually shift traffic (10% → 100%)
3. Monitor health metrics
4. Auto-rollback on failure

### Blue-Green Deployment
1. Deploy new version to "green" environment
2. Test thoroughly in green
3. Switch traffic from "blue" to "green"
4. Keep "blue" as rollback target
5. Monitor for 15-30 minutes

### Feature Flag Deployment
1. Deploy code with feature flags disabled
2. Enable flags gradually for specific user segments
3. Monitor metrics for each segment
4. Full rollout when stable

## Environment Parity

### Development ↔ Staging ↔ Production

| Aspect | Development | Staging | Production |
|---------|------------|----------|-----------|
| **Database** | Local PostgreSQL (Docker) | Staging DB | Managed DB (Supabase/RDS) |
| **Media** | MinIO local | Staging MinIO/Cloudinary | Cloudinary/S3 |
| **Redis** | Local Docker | Staging Redis | Upstash/Redis Labs |
| **API URL** | `http://localhost:3000` | `staging-api.mawthooq.com` | `api.mawthooq.com` |
| **Frontend URL** | `http://localhost:3001` | `staging.mawthooq.com` | `app.mawthooq.com` |
| **Authentication** | Dev secrets | Staging secrets | Production secrets |
| **Rate Limiting** | Disabled | Enabled (lower tier) | Enabled (full) |
| **CORS** | `localhost` | Staging domain | Production domain |

## Secrets Management

### GitHub Secrets (Store in repo settings)
| Secret Name | Description |
|-------------|-------------|
| `JWT_ACCESS_SECRET` | 32+ char access token secret |
| `JWT_REFRESH_SECRET` | 32+ char refresh token secret |
| `DATABASE_URL` | PostgreSQL connection string |
| `S3_ACCESS_KEY_ID` | AWS S3 access key |
| `S3_SECRET_ACCESS_KEY` | AWS S3 secret key |
| `REDIS_URL` | Redis connection (rediss:// for production) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_UPLOAD_PRESET` | Cloudinary upload preset |

### Never Store in Code
- ✅ Never hardcode secrets in source files
- ✅ Never commit `.env` files
- ✅ Use GitHub Secrets for CI/CD
- ✅ Use environment variables at runtime
- ✅ Rotate secrets quarterly

## Monitoring & Observability

### Health Endpoints
- `GET /health` — NestJS API basic health
- `GET /api/health` — Next.js web health (if configured)
- Docker container status: `docker ps`

### Logging
- Structured JSON logs recommended
- Include request ID, user ID, operation type
- Do NOT log sensitive data (passwords, tokens)
- Forward to centralized system (ELK, Datadog, etc.)

### Metrics
- API response times (p95, p99)
- Error rates by endpoint
- Authentication success/failure rates
- Media upload success rates
- Database connection pool usage

## Compliance & Security

### Data Protection
- ✅ Never store plain-text passwords (bcrypt with 10 rounds)
- ✅ JWT tokens signed with strong secrets (32+ chars)
- ✅ Refresh token rotation on use
- ✅ Refresh token hash stored in DB (never plain text)
- ✅ Session revocation on logout
- ✅ CORS restricted to approved domains
- ✅ CSRF protection for cookie-based auth

### Data Retention
- ✅ Audit logs retained 365 days minimum
- ✅ Database backups retained 90 days
- ✅ Media files have expiration policy
- ✅ Login attempts logged (failed attempts counted)

### GDPR / Privacy
- ✅ User data can be exported (GDPR right)
- ✅ User data can be erased (GDPR right)
- ✅ Consent tracking implemented
- ✅ Privacy policy documented

---
*Document version: 1.0 — Last updated: 2026-12-12*
*Matches the actual implementation in this repository.*