# MAWTHOOQ Technical Architecture

## 1. Overview

- **Monorepo layout** – apps (api, web, mobile), packages (contracts, shared-types, config, validation), infrastructure, docs, and scripts.
- **Backend** – NestJS 10, TypeScript, Prisma, PostgreSQL 15, Redis, S3-compatible storage.
- **Web** – Next.js 14 (app router), React 19, TypeScript, Tailwind + shadcn/ui, Zustand (when needed), react‑intl for i18n.
- **Mobile** – Expo 49 (React Native 0.74), TypeScript, Expo Router, TanStack Query, Expo SecureStore.
- **DevOps** – Docker for local dev, Docker Compose, GitHub Actions CI/CD, Helm charts for Kubernetes production.
- **Testing** – Jest + Supertest on backend, Vitest + React Testing Library on web, Expo Web/Android/iOS unit tests, Playwright for web E2E, Ms-Playwright for mobile.
- **Observability** – OpenTelemetry traces, Sentry (self‑hosted), Grafana dashboards, Prometheus metrics.

## 2. Layered View

```
+---------------------------------------------+      Web/UI
|   Frontend (React/Next)`: User Interaction |
+------------------------------+--------------+
|  Next.js API routes + BFF     |  Server side auth
+------------------------------+--------------+
|  Backend (NestJS) : Business logic
+------------------------------+--------------+
|  Domain modules (Auth, Users,
|  Roles, Businesses, Branches,
|  Inspections, Verification
|  ... )                         |
+------------------------------+--------------+
|  Data Access Layer : Prisma
+------------------------------+--------------+
|  PostgreSQL + Redis + S3
+------------------------------+--------------+
|  Operating System (Linux)    |
+---------------------------------------------+
```

## 3. Key Modules & Boundaries

| Module | Core Entities | Key Services |
|--------|---------------|--------------|
| **auth** | `User`, `RefreshToken`, `PasswordReset` | `AuthService`, `JwtService` |
| **users** | `UserProfile`, `UserPreferences` | `UserService` |
| **roles-permissions** | `Role`, `Permission`, `RolePermission` | `PermissionService` |
| **geography** | `Governorate`, `City`, `Area` | `GeographyService` |
| **categories** | `Category` | `CategoryService` |
| **businesses** | `Business`, `BusinessSubmission`, `BusinessManager` | `BusinessService` |
| **branches** | `Branch`, `BranchImage`, `BranchRequest` | `BranchService` |
| **reviews** | `Review`, `ReviewReport`, `ReviewReply` | `ReviewService` |
| **complaints** | `Complaint`, `ComplaintResolution` | `ComplaintService` |
| **inspections** | `InspectionTemplate`, `Inspection`, `InspectionAnswer`, `InspectionEvidence` | `InspectionService` |
| **verification** | `VerificationDecision`, `VerificationAppeal` | `VerificationService` |
| **search** | `SearchIndex` | `SearchService` |
| **media** | `Media` | `MediaService` |
| **notifications** | `Notification`, `NotificationPreference` | `NotificationService` |
| **audit-logs** | `AuditLog` | `AuditLogService` |
| **admin** | `SystemConfig` | `AdminService` |

## 4. Data Flow Diagram

```
+------------+          +-----------+          +-----------+
|  Client    |  -->     |  BFF/Next |  -->     |  NestJSC  |
|  (Web/MO)  |          |  (API)    |          |  Modules |
+------------+          +-----------+          +-----------+
        |                     |                    |
        v                     v                    v
  Redis (cache)           Auth Tokens            DB (PostgreSQL)
        |                     |                    |
  S3 (Media)      - Refresh Tokens      - Prisma
```

## 5. Authentication & Authorization

- **JWT Access Tokens** signed with RSA‑SHA256, 15 min expiry.
- **Refresh Tokens** stored hashed in DB, 30 days, rotated per use.
- **Roles & Permissions** stored in `roles`, `permissions`, joined via `role_permissions`. 
- **Resources** have row‑level privacy: `business_id`, `branch_id`, `inspection_id` check in service layer.
- **Web**: Cookie‑based session (`access_token` stored in HttpOnly Secure cookie, refreshed via API). CSRFs via double‑submit cookie.
- **Mobile**: Tokens stored in Expo SecureStore.  Refresh on token expiry.

## 6. API Architecture

- **OpenAPI 3.1** contract (core endpoints). Generated TypeScript types with **OpenAPI TS Codegen**.
- **REST** endpoints on `/api/v1/*`. 
- **Error**: RFC 7807 Problem Details. Status code mapping:
  - `400` – Validation
  - `401` – Unauthorized
  - `403` – Forbidden
  - `404` – Not found
  - `422` – Business logic error (insufficient role, duplicate, etc.)
- **Pagination**: cursor, `pageSize` (max 100), `after` token.
- **Idempotency**: `X‑Idempotency‑Key` header for POST/PUT/DELETE.
- **File Upload**: Pre‑signed URLs. Inspector can upload evidence directly.

## 7. Database Design (PostgreSQL 15)

- **Schema** in `packages/schema/prisma/schema.prisma`.
- **UUID** primary keys; deterministic timestamps.
- **Soft Delete**: `deletedAt` column; active query filter global.
- **Audit**: `audit_logs` table capturing actor, operation, entity, changes.
- **Indexes**: GIN on text fields for FTS, trigram indexes for autocomplete, B-tree for foreign keys, composite indexes for search filters.
- **Partitioning**: `audit_logs` & `notifications` partitioned by month.

## 8. Search Engine

- **Phase 1**: PostgreSQL `tsvector` + `pg_trgm` for immediate MVP.
- **Future**: Meilisearch with real‑time sync via Kafka.

## 9. Notification & Real‑Time

- **WebSocket** via `socket.io` for real‑time updates.
- **Email** with Resend/SendGrid.
- **Push**: Expo‑Push for mobile, Web Push via VAPID.
- **Preference**: Stored per-user in `notification_preferences`.

## 10. Observability

- **Logging**: Winston + OpenTelemetry exporter to Loki. Structured logs.
- **Metrics**: Prometheus exporters for app, database, cache.
- **Tracing**: OpenTelemetry spans across HTTP/DB. Export to Grafana Tempo.
- **Sentry**: Error alerts per environment.

## 11. Deployment

- **Docker Compose** for dev.
- **Kubernetes** for prod. Helm charts for each module.
- **CI/CD** GitHub Actions: pipeline stages – lint, type‑check, test, build, image push, Kubernetes deploy.
- **Secrets**: Managed via Vault or GitHub Secrets.

## 12. Security Controls

| Control | Implementation |
|---------|----------------|
| **Transport** | HTTPS only, HSTS, CSP
| **Secrets** | No hard‑coded, use env files for dev, Vault/Secrets Manager for prod
| **Rate‑Limiting** | Redis‑backed per IP/user
| **Password Hash** | Argon2id 32 kB memory
| **CSRF** | Double‑Submit cookie
| **Content‑Security** | CSP strict, script-src host
| **Data Leakage** | RBAC enforced at service layer
| **Audit** | Immutable audit logs
| **Pen Testing** | Quarterly scheduled

---

*Document Version: 1.0 – DRAFT. Requires review by Product Owner & Security Team.*