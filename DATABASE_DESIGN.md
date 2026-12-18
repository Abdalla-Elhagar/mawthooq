# MAWTHOOQ Database Design

## 1. Overview

- **Engine:** PostgreSQL 15+
- **ORM:** Prisma 5.x with schema at `packages/schema/prisma/schema.prisma`
- **UUIDs:** All primary keys use `uuid` (postgres-uuid extension), default via `gen_random_uuid()`
- **Soft Delete:** `deletedAt` on all audit-critical tables; global filter `where: { deletedAt: null }`
- **Audit:** `audit_logs` table captures every change; immutable, append-only.
- **Partitioning:** `audit_logs`, `notifications` partitioned by month (range on `createdAt`)
- **Row-Level Security:** Enabled on sensitive tables; policies per module

## 2. Extension Setup

```sql
-- In migration or init
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "btree_gin";
```

## 3. Schema Structure

### 3.1 Core Lookup Tables (Small, Static)

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `governorates` | `id uuid PK`, `name_ar text`, `name_en text`, `code char(3)`, `createdAt`, `updatedAt` | `name_ar, name_en UNIQUE` | B-tree on `code`, GIN on `name_ar + name_en` |
| `categories` | `id uuid PK`, `name_ar text`, `name_en text`, `parent_id uuid FK`, `slug`, `level int`, `createdAt` | `slug UNIQUE`, `parent_id FK self` | GIN on `path` (materialized path), B-tree on `parent_id`, `level` |
| `roles` | `id uuid PK`, `name_ar text`, `name_en text`, `code text`, `createdAt` | `code UNIQUE` | B-tree on `code` |
| `permissions` | `id uuid PK`, `name_ar text`, `name_en text`, `resource text`, `action text`, `createdAt` | `resource+action UNIQUE` | B-tree on `resource`, `action` |
| `user_roles` | `user_id uuid FK`, `role_id uuid PK`, `assigned_at`, `assigned_by uuid FK` | PK(user+role) | B-tree on each FK |
| `role_permissions` | `role_id uuid PK`, `permission_id uuid PK` | PK(role+permission) | — |
| `areas` | `id uuid PK`, `name_ar text`, `name_en text`, `city_id uuid FK`, `code`, `createdAt` | `code UNIQUE per city` | B-tree on `city_id`, `code` |

### 3.2 Users & Authentication

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `users` | `id uuid PK`, `email text`, `password_hash text`, `name_ar text`, `name_en text`, `phone text`, `role_id uuid FK`, `is_email_verified bool`, `email_verification_token uuid`, `refresh_token_hash text`, `last_login_at timestamptz`, `deletedAt`, `createdAt`, `updatedAt` | `email UNIQUE`, `phone UNIQUE`, FK → roles | B-tree on `email`, `phone`, `role_id`; GIN on `email+phone` for lookups |
| `refresh_tokens` | `id uuid PK`, `user_id uuid FK`, `hash text`, `expires_at`, `revoked bool`, `createdAt`, `updatedAt` | FK → users, `hash+revoked UNIQUE` | B-tree on `user_id`, `expires_at` |

### 3.3 Geography (Hierarchy)

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `cities` | `id uuid PK`, `name_ar text`, `name_en text`, `governorate_id uuid FK`, `code`, `createdAt` | `code UNIQUE per governorate` | B-tree on `governorate_id`, `code` |
| `areas` | `id uuid PK`, `name_ar text`, `name_en text`, `city_id uuid FK`, `code`, `createdAt` | `code UNIQUE per city` | B-tree on `city_id`, `code` |

**Hierarchy Query Example:**
```sql
-- All descendants of a governorate
WITH RECURSIVE gov_tree AS (
  SELECT id FROM governorates WHERE id = $1
  UNION ALL
  SELECT a.id FROM areas a JOIN gov_tree g ON a.city_id = g.id
  UNION ALL
  SELECT c.id FROM cities c JOIN gov_tree g ON c.governorate_id = g.id
)
SELECT * FROM governorates WHERE id IN (SELECT id FROM gov_tree);
```

### 3.4 Business & Branches

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `businesses` | `id uuid PK`, `name_ar text`, `name_en text`, `category_id uuid FK`, `status int` (enum: active/suspended/pending), `owner_contact text`, `trust_score decimal(5,2) default 0`, `verification_status enum`, `verification_expires timestamptz`, `audit_id uuid FK`, `createdAt`, `updatedAt` | FK → categories, FK → audit_logs (nullable) | B-tree on `category_id`, `status`, `verification_status` |
| `business_submissions` | `id uuid PK`, `business_id uuid FK (nullable)`, `manager_name text`, `manager_email text`, `manager_phone text`, `status enum (pending/approved/rejected/requested_changes)`, `admin_notes text`, `approved_at`, `rejected_at`, `createdAt`, `updatedAt` | FK → businesses (nullable) | B-tree on `status`, `createdAt` |
| `business_managers` | `id uuid PK`, `user_id uuid FK`, `business_id uuid FK`, `permission_level int` (enum: owner/mgr/viewer), `is_primary bool default false`, `createdAt`, `updatedAt` | FK → users, FK → businesses, UNIQUE(user+business) | B-tree on `business_id`, `permission_level`, `is_primary` |
| `branches` | `id uuid PK`, `business_id uuid FK`, `name_ar text`, `name_en text`, `address text`, `governorate_id uuid FK`, `city_id uuid FK`, `area_id uuid FK`, `latitude decimal(10,7)`, `longitude decimal(10,7)`, `status int` (enum: active/inactive/pending), `verification_status enum, default 'pending'`, `verification_score decimal(5,2) default null`, `verification_expires timestamptz, null`, `cover_media_id uuid FK`, `audit_id uuid FK`, `createdAt`, `updatedAt` | FK → geography, FK → media, FK → audit_logs | B-tree on `business_id`, `status`, `verification_status`, `governorate_id`, `city_id` |
| `branch_media` | `id uuid PK`, `branch_id uuid FK`, `url text`, `key text`, `type enum (cover/gallery/evidence)`, `uploaded_at`, `createdAt`, `updatedAt` | FK → branches, `key UNIQUE` | B-tree on `branch_id`, `type` |
| `branch_requests` | `id uuid PK`, `business_id uuid FK`, `requested_by uuid FK`, `reason text`, `status enum (pending/approved/rejected)`, `admin_notes text`, `approved_at`, `rejected_at`, `createdAt`, `updatedAt` | FK → businesses, FK → users | B-tree on `business_id`, `status`, `createdAt` |

### 3.5 Reviews & Complaints

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `reviews` | `id uuid PK`, `branch_id uuid FK`, `customer_id uuid FK`, `rating int` (1-5), `title_ar text`, `title_en text`, `content_ar text`, `content_en text`, `status enum (published/edited/edited_by_admin)`, `is_verified bool default false`, `helpful_count int default 0`, `not_helpful_count int default 0`, `createdAt`, `updatedAt` | FK → branches (on delete restrict), FK → users (customer) | B-tree on `branch_id`, `customer_id`, `rating`, `status`; Partial index: `where status = 'published'` |
| `review_reports` | `id uuid PK`, `review_id uuid FK`, `reporter_id uuid FK`, `reason enum (spam/fake/inappropriate/conflict)`, `status enum (open/under_review/resolved)`, `resolution text`, `resolved_at`, `createdAt` | FK → reviews, FK → users | B-tree on `review_id`, `status`, `createdAt` |
| `review_replies` | `id uuid PK`, `review_id uuid FK`, `business_manager_id uuid FK`, `content_ar text`, `content_en text`, `createdAt`, `updatedAt` | FK → reviews, FK → business_managers | B-tree on `review_id` |
| `complaints` | `id uuid PK`, `branch_id uuid FK`, `customer_id uuid FK`, `title_ar text`, `title_en text`, `content_ar text`, `content_en text`, `status enum (open/investigating/resolved/closed)`, `resolution text`, `assigned_investigator_id uuid FK`, `resolved_at`, `createdAt`, `updatedAt` | FK → branches, FK → users (customer), FK → users (investigator) | B-tree on `branch_id`, `customer_id`, `status`, `createdAt` |

### 3.6 Inspections & Verification

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `inspection_templates` | `id uuid PK`, `name_ar text`, `name_en text`, `category_id uuid FK`, `is_active bool default true`, `sort_order int`, `createdAt`, `updatedAt` | FK → categories | B-tree on `category_id`, `is_active` |
| `inspection_template_versions` | `id uuid PK`, `template_id uuid FK`, `version int`, `is_active bool default true`, `criteria jsonb` (mandatory/optional, weights, NA options), `description`, `effective_from`, `effective_to`, `createdAt` | FK → templates, UNIQUE(template+version) | B-tree on `template_id`, `is_active`, `effective_from` |
| `inspections` | `id uuid PK`, `branch_id uuid FK`, `template_version_id uuid FK`, `inspector_id uuid FK`, `status enum (draft/submitted/reviewing/approved/rejected/request_changes)`, `score decimal(5,2)`, `max_score decimal(5,2)`, `evidence_required bool default true`, `notes_ar text`, `notes_en text`, `decision text`, `verified_at`, `verified_by_id uuid FK`, `expires_at`, `createdAt`, `updatedAt` | FK → branches, FK → template_versions, FK → users (inspector), FK → users (verified_by) | B-tree on `branch_id`, `template_version_id`, `status`, `inspector_id`, `createdAt` |
| `inspection_answers` | `id uuid PK`, `inspection_id uuid FK`, `criterion_id uuid` (or index into criteria jsonb), `criterion_text_ar text`, `criterion_text_en text`, `response enum (pass/fail/na)`, `weight decimal(5,2)`, `score_contribution decimal(5,2)`, `evidence_id uuid FK (nullable)`, `createdAt`, `updatedAt` | FK → inspections, FK → media (evidence optional) | B-tree on `inspection_id`, `criterion_id` if indexed separately |
| `inspection_evidence` | `id uuid PK`, `inspection_id uuid FK`, `url text`, `key text`, `type enum (photo/video/note)`, `captured_at timestamptz`, `uploader_id uuid FK`, `createdAt` | FK → inspections, FK → users | B-tree on `inspection_id`, `type` |
| `verification_decisions` | `id uuid PK`, `inspection_id uuid FK (unique)`, `decision enum (approved/suspended/revoked/expired/under_review)`, `score_threshold_met bool`, `reason_ar text`, `reason_en text`, `expires_at`, `decided_at`, `decided_by_id uuid FK`, `createdAt`, `updatedAt` | FK → inspections (unique), FK → users | B-tree on `decision`, `expires_at`, `decided_at` |
| `verification_appeals` | `id uuid PK`, `verification_decision_id uuid FK`, `claimant_id uuid FK`, `title_ar text`, `title_en text`, `content_ar text`, `content_en text`, `status enum (pending/under_review/approved/rejected)`, `grounds_ar text`, `grounds_en text`, `decision text`, `decided_at`, `decided_by_id uuid FK`, `createdAt`, `updatedAt` | FK → verification_decisions, FK → users | B-tree on `decision_id`, `status`, `createdAt` |

### 3.7 Complaints → Investigation

| Table | Columns | Constraints | Indexes |
|-------|---------|-------------|---------|
| `claims` | `id uuid PK`, `business_manager_id uuid FK`, `type enum (commercial_register/tax_card/utility_bill/domain)`, `status enum (pending/admin_review/approved/rejected)`, `proof_urls jsonb`, `admin_notes text`, `decided_at`, `decided_by_id uuid FK`, `createdAt`, `updatedAt` | FK → business_managers, FK → users | B-tree on `business_manager_id`, `status`, `type` |
| `audit_logs` | `id uuid PK`, `entity_type text`, `entity_id uuid`, `action text`, `change jsonb`, `actor_id uuid FK`, `ip inet`, `user_agent text`, `createdAt` | `actor_id FK → users`, non-clustered index on `entity_type+entity_id+createdAt` | GIN on `change` for JSON queries, B-tree on `entity_type`, `createdAt` |

### 3.8 Search & Indexing

- **Postgres GIN:** `reviews` (`title_ar + title_en`, `content_ar + content_en`) via `pg_trgm`
- **Computed column for FTS:** `reviews` (`to_tsvector('arabic', title_en || ' ' || title_ar || ' ' || content_en || ' ' || content_ar)`)
- **Geography index:** `branches` using GIST on `(latitude, longitude)` for distance queries
- **Materialized path for categories:** `ancestors text[]` column for efficient hierarchy queries

### 3.9 Enums (Database-Level)

```sql
CREATE TYPE rating_enum AS INTEGER CHECK (value >= 1 AND value <= 5);
CREATE TYPE verification_status_enum AS TEXT CHECK (value IN ('pending','verified','suspended','revoked','expired','under_review'));
CREATE TYPE inspection_status_enum AS TEXT CHECK (value IN ('draft','submitted','reviewing','approved','rejected','request_changes'));
CREATE TYPE complaint_status_enum AS TEXT CHECK (value IN ('open','investigating','resolved','closed'));
CREATE TYPE claim_type_enum AS TEXT CHECK (value IN ('commercial_register','tax_card','utility_bill','domain'));
CREATE TYPE claim_status_enum AS TEXT CHECK (value IN ('pending','admin_review','approved','rejected'));
CREATE TYPE branch_status_enum AS TEXT CHECK (value IN ('active','inactive','pending'));
CREATE TYPE business_status_enum AS TEXT CHECK (value IN ('active','suspended','pending'));
CREATE TYPE review_status_enum AS TEXT CHECK (value IN ('published','edited','edited_by_admin'));
CREATE TYPE notification_preference_enum AS TEXT CHECK (value IN ('in_app','email','push','sms'));
```

### 3.10 Index Strategy Summary

| Table | Critical Indexes |
|-------|------------------|
| `users` | `email`, `phone`, `role_id`, `idx_refresh_tokens_user_id` |
| `branches` | `business_id`, `status`, `verification_status`, `governorate_id`, `city_id`, `idx_branches_geo` (GIST) |
| `reviews` | `branch_id`, `customer_id`, `rating`, `status_published_partial` |
| `inspections` | `branch_id`, `template_version_id`, `status`, `inspector_id` |
| `verification_decisions` | `inspection_id (unique)`, `decision`, `expires_at` |
| `audit_logs` | `entity_type+entity_id`, `createdAt` (partitioned) |
| `categories` | `parent_id`, `level`, `ancestors` (GIN) |
| `branches` | `branch_media_branch_id_type` (composite) |

### 3.11 Prisma Schema (Preview)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Governorate {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  name_ar     String    @db.VarChar(100)
  name_en     String    @db.VarChar(100)
  code        String    @db.Char(3) @unique
  createdAt   DateTime  @defaultNow
  updatedAt   DateTime  @updatedAt
  cities      City[]
}

model City {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  name_ar     String    @db.VarChar(100)
  name_en     String    @db.VarChar(100)
  code        String    @db.VarChar(10) @unique
  governorateId UUID    @db.UUID @map("governorate_id")
  governorate   Governorate @relation(fields: [governorateId], references: [id], onDelete: Cascade)
  areas       Area[]
  createdAt   DateTime  @defaultNow
  updatedAt   DateTime  @updatedAt
}

model Area {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  name_ar     String    @db.VarChar(100)
  name_en     String    @db.VarChar(100)
  code        String    @db.VarChar(20) @unique
  cityId      UUID    @db.UUID @map("city_id")
  city        City      @relation(fields: [cityId], references: [id], onDelete: Cascade)
  createdAt   DateTime  @defaultNow
  updatedAt   DateTime  @updatedAt
}

model Category {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  name_ar     String    @db.VarChar(100)
  name_en     String    @db.VarChar(100)
  parentId    UUID?   @db.UUID @map("parent_id") @selfReferential(onDelete: SetNull)
  slug        String  @unique
  level       Int     @default(1)
  createdAt   DateTime @defaultNow
  updatedAt   DateTime @updatedAt
  parent      Category? @relation("self", fields: [parentId], references: [id], onDelete: SetNull)
  children   Category[]
}

model User {
  id              UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  email           String  @db.VarChar(254) @unique
  passwordHash    String  @db.VarChar(255)
  nameAr          String? @db.VarChar(100)
  nameEn          String? @db.VarChar(100)
  phone           String? @db.VarChar(50) @unique
  emailVerified   Boolean @default(false)
  emailVerificationToken UUID?
  refreshTokenHash String? @db.VarChar(255)
  lastLoginAt     DateTime? @defaultNow
  role            Role    @relation(fields: [roleId], references: [id])
  roleId          UUID?   @db.UUID @map("role_id")
  isAdmin         Boolean @default(false)
  notificationPreferences NotificationPreference[]
  createdAt       DateTime @defaultNow
  updatedAt       DateTime @updatedAt
  deletedAt       DateTime? @default(null)
}

model Role {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  nameAr      String    @db.VarChar(50)
  nameEn      String    @db.VarChar(50)
  code        String    @unique
  createdAt   DateTime @defaultNow
  permissions Permission[]
}

model Permission {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  nameAr      String    @db.VarChar(50)
  nameEn      String    @db.VarChar(50)
  resource    String    // e.g. "businesses", "branches", "inspections"
  action      String    // e.g. "create", "read", "update", "delete"
  createdAt   DateTime @defaultNow
  roles       Role[]
}

model Business {
  id              UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  nameAr          String    @db.VarChar(200)
  nameEn          String    @db.VarChar(200)
  category        Category? @relation(fields: [categoryId], references: [id])
  categoryId      UUID?   @db.UUID @map("category_id")
  status          String  @default("pending") @map("business_status")
  trustScore      Decimal @default(0) @precision(5) @scale(2)
  verificationStatus String  @default("pending") @map("verification_status")
  verificationExpires DateTime?
  ownerContact    String?
  auditLog        AuditLog? @relation(fields: [auditLogId], references: [id], onDelete: SetNull)
  auditLogId      UUID?   @db.UUID @map("audit_log_id")
  businessManagers BusinessManager[]
  submissions     BusinessSubmission[]
  branches        Branch[]
  createdAt       DateTime @defaultNow
  updatedAt       DateTime @updatedAt
}

model BusinessManager {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  user             User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  userId           UUID          @db.UUID @map("user_id")
  business         Business      @relation(fields: [businessId], references: [id], onDelete: Cascade)
  businessId       UUID          @db.UUID @map("business_id")
  permissionLevel  String        @enum(["owner", "manager", "viewer"]) @map("permission_level")
  isPrimary        Boolean       @default(false)
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model BusinessSubmission {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  business         Business?     @relation(fields: [businessId], references: [id], onDelete: SetNull)
  businessId       UUID?        @db.UUID @map("business_id")
  managerName      String
  managerEmail     String
  managerPhone     String
  status           String        @enum(["pending", "approved", "rejected", "requested_changes"]) @default("pending") @map("submission_status")
  adminNotes       String?
  approvedAt       DateTime?
  rejectedAt       DateTime?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model Branch {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  business         Business      @relation(fields: [businessId], references: [id], onDelete: Cascade)
  businessId       UUID          @db.UUID @map("business_id")
  nameAr           String        @db.VarChar(200)
  nameEn           String        @db.VarChar(200)
  address          String
  governorate      Governorate   @relation(fields: [governorateId], references: [id])
  governorateId    UUID          @db.UUID @map("governorate_id")
  city             City          @relation(fields: [cityId], references: [id])
  cityId           UUID          @db.UUID @map("city_id")
  area             Area?         @relation(fields: [areaId], references: [id])
  areaId           UUID?        @db.UUID @map("area_id")
  latitude         Decimal       @precision(10) @scale(7)
  longitude        Decimal       @precision(10) @scale(7)
  status           String        @default("active") @map("branch_status")
  verificationStatus String      @default("pending") @map("verification_status")
  verificationScore  Decimal?     @precision(5) @scale(2)
  verificationExpires DateTime?
  coverMedia       Media?       @relation(fields: [coverMediaId], references: [id], onDelete: SetNull)
  coverMediaId     UUID?        @db.UUID @map("cover_media_id")
  branchMedia      BranchMedia[]
  branchRequests   BranchRequest[]
  auditLog         AuditLog?    @relation(fields: [auditLogId], references: [id], onDelete: SetNull)
  auditLogId       UUID?        @db.UUID @map("audit_log_id")
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model BranchMedia {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  branch      Branch   @relation(fields: [branchId], references: [id], onDelete: Cascade)
  branchId    UUID     @db.UUID @map("branch_id")
  url         String   // CDN/signed URL
  key         String   // storage key
  type        String   @enum(["cover", "gallery", "evidence"])
  uploadedAt  DateTime @defaultNow
}

model BranchRequest {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  business         Business      @relation(fields: [businessId], references: [id], onDelete: Cascade)
  businessId       UUID          @db.UUID @map("business_id")
  requestedBy      User          @relation(fields: [requestedById], references: [id], onDelete: SetNull)
  requestedById    UUID          @db.UUID @map("requested_by_id")
  reason           String
  status           String        @enum(["pending", "approved", "rejected"]) @default("pending") @map("request_status")
  adminNotes       String?
  approvedAt       DateTime?
  rejectedAt       DateTime?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model Review {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  branch           Branch        @relation(fields: [branchId], references: [id], onDelete: Cascade)
  branchId         UUID          @db.UUID @map("branch_id")
  customer         User          @relation(fields: [customerId], references: [id], onDelete: SetNull)
  customerId       UUID          @db.UUID @map("customer_id")
  rating           Int           @default(3) @map("rating") // 1-5
  titleAr          String        @db.VarChar(200)
  titleEn          String        @db.VarChar(200)
  contentAr        String?       @db.Text
  contentEn        String?
  status           String        @default("published") @map("review_status") @map("review_status")
  isVerified       Boolean       @default(false)
  helpfulCount     Int           @default(0)
  notHelpfulCount  Int           @default(0)
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model ReviewReport {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  review           Review        @relation(fields: [reviewId], references: [id], onDelete: Cascade)
  reviewId         UUID          @db.UUID @map("review_id")
  reporter         User          @relation(fields: [reporterId], references: [id], onDelete: SetNull)
  reporterId       UUID          @db.UUID @map("reporter_id")
  reason           String        @enum(["spam", "fake", "inappropriate", "conflict_of_interest"])
  status           String        @enum(["open", "under_review", "resolved"]) @default("open") @map("report_status")
  resolution       String?
  resolvedAt       DateTime?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model ReviewReply {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  review           Review        @relation(fields: [reviewId], references: [id], onDelete: Cascade)
  reviewId         UUID          @db.UUID @map("review_id")
  businessManager  BusinessManager @relation(fields: [businessManagerId], references: [id], onDelete: SetNull)
  businessManagerId UUID        @db.UUID @map("business_manager_id")
  contentAr        String        @db.Text
  contentEn        String?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model Complaint {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  branch           Branch        @relation(fields: [branchId], references: [id], onDelete: Cascade)
  branchId         UUID          @db.UUID @map("branch_id")
  customer         User          @relation(fields: [customerId], references: [id], onDelete: SetNull)
  customerId       UUID          @db.UUID @map("customer_id")
  titleAr          String        @db.VarChar(200)
  titleEn          String        @db.VarChar(200)
  contentAr        String?       @db.Text
  contentEn        String?
  status           String        @enum(["open", "investigating", "resolved", "closed"]) @default("open") @map("complaint_status")
  resolution       String?
  resolvedAt       DateTime?
  assignedInspector User?        @relation(fields: [assignedInspectorId], references: [id], onDelete: SetNull)
  assignedInspectorId UUID?      @db.UUID @map("assigned_inspector_id")
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model InspectionTemplate {
  id          UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  nameAr      String    @db.VarChar(200)
  nameEn      String    @db.VarChar(200)
  category    Category? @relation(fields: [categoryId], references: [id])
  categoryId  UUID?     @db.UUID @map("category_id")
  isActive    Boolean   @default(true)
  sortOrder   Int       @default(0)
  versions    InspectionTemplateVersion[]
  createdAt   DateTime @defaultNow
  updatedAt   DateTime @updatedAt
}

model InspectionTemplateVersion {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  template         InspectionTemplate @relation(fields: [templateId], references: [id], onDelete: Cascade)
  templateId       UUID               @db.UUID @map("template_id")
  version          Int
  isActive         Boolean           @default(true)
  criteria         Jsonb             // [{criterion, response, weight, isMandatory}]
  effectiveFrom    DateTime?
  effectiveTo      DateTime?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model Inspection {
  id                UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  branch            Branch          @relation(fields: [branchId], references: [id], onDelete: Cascade)
  branchId          UUID            @db.UUID @map("branch_id")
  templateVersion   InspectionTemplateVersion @relation(fields: [templateVersionId], references: [id], onDelete: SetNull)
  templateVersionId UUID           @db.UUID @map("template_version_id")
  inspector         User            @relation(fields: [inspectorId], references: [id])
  inspectorId       UUID            @db.UUID @map("inspector_id")
  status            String          @enum(["draft", "submitted", "reviewing", "approved", "rejected", "request_changes"]) @default("draft") @map("inspection_status")
  score             Decimal         @precision(5) @scale(2)
  maxScore          Decimal         @precision(5) @scale(2)
  evidenceRequired  Boolean         @default(true)
  notesAr           String?         @db.Text
  notesEn           String?
  decision          String?         @enum(["approved", "suspended", "revoked", "expired", "under_review"])
  verifiedAt        DateTime?
  verifiedBy        User?          @relation(fields: [verifiedById], references: [id], onDelete: SetNull)
  verifiedById      UUID?          @db.UUID @map("verified_by_id")
  expiresAt         DateTime?
  createdAt         DateTime @defaultNow
  updatedAt         DateTime @updatedAt
}

model InspectionAnswer {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  inspection       Inspection     @relation(fields: [inspectionId], references: [id], onDelete: Cascade)
  inspectionId     UUID            @db.UUID @map("inspection_id")
  criterion        String         // free text or reference
  criterionAr      String?        @db.VarChar(200)
  criterionEn      String?
  response         String         @enum(["pass", "fail", "na"])
  weight           Decimal        @precision(5) @scale(2)
  scoreContribution Decimal      @precision(5) @scale(2) // computed: weight * responseValue
  evidence         Media?         @relation(fields: [evidenceId], references: [id], onDelete: SetNull)
  evidenceId       UUID?          @db.UUID @map("evidence_id")
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model InspectionEvidence {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  inspection       Inspection    @relation(fields: [inspectionId], references: [id], onDelete: Cascade)
  inspectionId     UUID           @db.UUID @map("inspection_id")
  url              String         // CDN/signed URL
  key              String         // storage key
  type             String         @enum(["photo", "video", "note"])
  capturedAt       DateTime @defaultNow
  uploader         User?         @relation(fields: [uploaderId], references: [id], onDelete: SetNull)
  uploaderId       UUID?
  createdAt        DateTime @defaultNow
}

model VerificationDecision {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  inspection       Inspection     @relation(fields: [inspectionId], references: [id], onDelete: Cascade) @unique
  inspectionId     UUID           @db.UUID @map("inspection_id")
  decision         String         @enum(["approved", "suspended", "revoked", "expired", "under_review"])
  scoreThresholdMet Boolean       @default(false)
  reasonAr         String?        @db.Text
  reasonEn         String?
  expiresAt        DateTime
  decidedAt        DateTime @defaultNow
  decidedBy        User          @relation(fields: [decidedById], references: [id], onDelete: SetNull)
  decidedById      UUID          @db.UUID @map("decided_by_id")
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model VerificationAppeal {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  decision         VerificationDecision @relation(fields: [decisionId], references: [id], onDelete: Cascade)
  decisionId       UUID               @db.UUID @map("decision_id")
  claimant         User              @relation(fields: [claimantId], references: [id], onDelete: SetNull)
  claimantId       UUID               @db.UUID @map("claimant_id")
  titleAr          String             @db.VarChar(200)
  titleEn          String
  contentAr        String?            @db.Text
  contentEn        String?
  status           String           @enum(["pending", "under_review", "approved", "rejected"]) @default("pending") @map("appeal_status")
  groundsAr        String?
  groundsEn        String?
  decision         String?
  decidedAt        DateTime?
  decidedBy        User             @relation(fields: [decidedById2], references: [id], onDelete: SetNull)
  decidedById2     UUID?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model Claim {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  businessManager  BusinessManager @relation(fields: [businessManagerId], references: [id], onDelete: Cascade)
  businessManagerId UUID            @db.UUID @map("business_manager_id")
  type             String           @enum(["commercial_register", "tax_card", "utility_bill", "domain"])
  status           String           @enum(["pending", "admin_review", "approved", "rejected"]) @default("pending") @map("claim_status")
  proofUrls        Jsonb
  adminNotes       String?
  decidedAt        DateTime?
  decidedBy        User             @relation(fields: [decidedById3], references: [id], onDelete: SetNull)
  decidedById      UUID?
  createdAt        DateTime @defaultNow
  updatedAt        DateTime @updatedAt
}

model AuditLog {
  id               UUID @default(uuid()) @map("_id") @db.Uuid @primaryKey
  entityType       String           // e.g. "business", "branch", "review", "inspection"
  entityId         UUID
  action           String           // e.g. "create", "update", "delete", "status_change"
  change           Jsonb            // before/after snapshot
  actor            User?           @relation(fields: [actorId], references: [id], onDelete: SetNull)
  actorId          UUID?           @db.UUID @map("actor_id")
  ip               Inet?
  userAgent        String?
  createdAt        DateTime @defaultNow
}
```

### 3.12 Migration Strategy

- **Initial migration:** All lookup tables + auth + geography
- **Phase 2:** Businesses, Branches, Categories
- **Phase 3:** Reviews, Complaints, Inspections
- **Phase 4:** Verification, Appeals, Claims
- **Phase 5:** Audit Logs partitioning
- **Each migration:** Squashed where possible, named descriptively (`20261212_init`, `20261215_businesses`, etc.)

### 3.13 Query Performance Guidelines

- **Avoid N+1:** Use Prisma `include` selectively; batch with `findMany` + `map`.
- **Geography queries:** Use `&&` bounding box + Haversine filter for distance.
- **Category hierarchy:** Use materialized path (`ancestors`) or recursive CTE (limited depth).
- **Review listings:** Partial index `where status = 'published'` + `rating` filter.
- **Inspection status:** Always filter by `branch_id + template_version_id` composite.
- **Audit log scans:** Only via partitioned table queries with date range.

### 3.14 Backup & Recovery

- **Daily pg_dump** with compression, stored in MinIO bucket.
- **Point-in-time recovery** enabled on hosted PostgreSQL.
- **Audit logs** retained 365 days minimum, archived to cheaper storage.

### 3.15 Security

- **Row Level Security** (RLS) on: `businesses`, `branches`, `reviews`, `inspections`, `verification_decisions`, `claims`.
- **FK enforcement:** `ON DELETE Restrict` for critical relationships; `Cascade` for audit_log references.
- **No plain-text passwords:** `passwordHash` only, never expose.
- **Soft delete:** Always `where deletedAt is null` in service layer; audit log preserved.

---

*Document Version: 1.0 – DRAFT. Requires DBA review before migration execution.*