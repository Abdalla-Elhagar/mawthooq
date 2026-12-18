# MAWTHOOQ — Project Plan

## Product Overview

**Project Name:** MAWTHOOQ (موثوق)
**Type:** Trusted Places Discovery & Verification Platform
**Initial Launch:** Basion City, Gharbia Governorate, Egypt
**Expansion:** Designed for multi-city/multi-governorate scaling

### Core Value Proposition

A trust layer for discovering commercial and service businesses through:
- Accurate business information
- Customer reviews & experiences
- Field inspections with clear criteria
- Transparent verification status (not a permanent guarantee)
- Complaint & appeal workflows

### User Types

| Type | Description | Key Capabilities |
|------|-------------|------------------|
| **Guest** | Unauthenticated visitor | Browse, search, view details |
| **Customer** | Registered user | Reviews, favorites, complaints, claims, submissions |
| **Business Owner** | Owns business entity | Full business/branch management, verification appeals |
| **Business Manager** | Linked to business (permission-based) | Delegated management per permission level |
| **Inspector** | Field inspector | Assigned inspections, form completion, evidence upload |
| **Reviewer** | Review officer | Inspection review, evidence verification, decisions |
| **Admin** | Platform administrator | Full system management |
| **Super Admin** | Platform owner | System config, admin management, audit logs |

> **Note:** Business Manager is not an independent role — it's a User with BusinessManager relation + PermissionLevel

---

## Product Structure

### User Journeys

#### 1. Guest → Customer Journey
```
Landing → Explore/Search → Business/Branch Details → Register → Customer Dashboard
```

#### 2. Business Onboarding Journey
```
Customer/Guest → Submit Business → Admin Review → Approve/Reject/Request Changes → Business Created → Owner Claims → Manager Assignment
```

#### 3. Inspection & Verification Journey
```
Admin Assigns Inspector → Inspector Visits → Completes Form + Evidence → Submits → Reviewer Reviews → Decision (Approved/Suspended/Rejected) → Verification Status Published → Appeal Window
```

#### 4. Review & Complaint Journey
```
Customer Visits → Writes Review → Published → Business Replies / Customer Reports → Moderation → Action
```

#### 5. Search & Discovery Journey
```
Search/Map → Filter (Category, Location, Rating, Verification, Distance) → List/Map View → Details → Actions (Review, Favorite, Complaint, Claim)
```

---

### Core Features (MVP Scope)

| Feature | Description | Priority |
|---------|-------------|----------|
| **Authentication** | JWT + Refresh Token Rotation, Roles/Permissions | P0 |
| **Geography** | Governorates → Cities → Areas hierarchy | P0 |
| **Categories** | Hierarchical business categories | P0 |
| **Business & Branches** | Business (brand) + Branch (physical location) model | P0 |
| **Business Submission** | Public submission → Admin review workflow | P0 |
| **Branch Management** | CRUD, media, request new branch | P0 |
| **Search & Discovery** | Text, category, location, filters, sorting, map/list | P0 |
| **Reviews** | Create, edit, view, report, moderate, reply | P0 |
| **Complaints** | Customer complaints against branches | P1 |
| **Claims** | Ownership verification workflow | P1 |
| **Inspections** | Templates, assignments, field execution, evidence | P0 |
| **Verification** | Decision workflow, status, expiry, appeals | P0 |
| **Notifications** | In-app, email, push (mobile) | P1 |
| **Admin Dashboard** | Full management across all domains | P0 |

---

### Post-MVP Scope

| Feature | Description |
|---------|-------------|
| **Advanced Analytics** | Business insights, inspector performance, verification trends |
| **Loyalty Program** | Customer rewards for reviews, referrals |
| **Booking/Reservations** | Integration with branch availability |
| **Multi-language Content** | Business descriptions in multiple languages |
| **API Marketplace** | Third-party integrations |
| **White-label** | Branded instances for other cities |
| **AI-Assisted Review Moderation** | Automated spam/fake detection |
| **Predictive Inspection Scheduling** | Risk-based scheduling |
| **Offline-First Mobile** | Full offline inspection drafts with sync |
| **Advanced Map Features** | Clustering, heatmaps, routing |

---

### Business Rules

#### Business & Branches
- Business = Brand/Entity (e.g., "مطعم الموثوق")
- Branch = Physical location (e.g., "فرع بسيون - شارع الجمهورية")
- Each branch has independent verification status
- Business submission requires: name, category, primary branch address, owner contact
- Admin can approve, reject, or request modifications
- Branch media: cover photo + gallery (max 20 images)

#### Reviews
- One review per customer per branch
- Rating: 1-5 stars + optional text
- Reviews are community content — separate from official verification
- Business can reply once per review
- Reports: spam, fake, inappropriate, conflict of interest
- Moderation: hide, restore, delete (admin only)

#### Inspections
- Template versioning: each inspection uses a specific template version
- Criteria: Pass/Fail/NA with weight
- Score calculation: Σ(weight × pass) / Σ(weight of applicable criteria)
- Evidence: photos (required for fail), notes, geo-location
- Inspector can save drafts, submit when complete
- Reviewer verifies evidence, can request re-inspection

#### Verification
- Statuses: `pending`, `verified`, `suspended`, `revoked`, `expired`, `under_review`
- Verified: passed inspection, reviewer approved, decision published
- Suspended: complaint/appeal pending, or conditions not met
- Revoked: failed re-inspection, serious violation
- Expired: validity period ended (configurable per category)
- Appeal window: 14 days from decision publication

#### Claims
- Customer/Business Owner can claim ownership
- Proof: commercial register, tax card, utility bill, domain ownership
- Admin reviews, approves/rejects
- On approval: BusinessManager record created with permission level

#### Search
- Text search: business name, branch name, category, address
- Filters: category, governorate, city, area, verification status, rating range, distance
- Sorting: relevance, rating, distance, newest, most reviewed
- Map view: clustering at zoom levels, click for details
- Pagination: cursor-based for performance

---

### System Workflows

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        BUSINESS ONBOARDING                              │
├─────────────────────────────────────────────────────────────────────────┤
│  Guest/Customer                                                         │
│     │                                                                   │
│     ▼                                                                   │
│  Submit Business Request (draft)                                        │
│     │                                                                   │
│     ▼                                                                   │
│  Admin Review Queue                                                     │
│     │                                                                   │
│     ├─► Approve ──► Create Business + Primary Branch ──► Notify Owner  │
│     │                                                                   │
│     ├─► Reject ──► Notify with Reason                                   │
│     │                                                                   │
│     └─► Request Changes ──► Notify with Required Changes               │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                        INSPECTION & VERIFICATION                        │
├─────────────────────────────────────────────────────────────────────────┤
│  Admin / Scheduler                                                      │
│     │                                                                   │
│     ▼                                                                   │
│  Assign Inspector to Branch (with Template Version)                     │
│     │                                                                   │
│     ▼                                                                   │
│  Inspector: View Assignment → Start Inspection → Fill Form             │
│     │              │              │                                     │
│     │              │              ├─► Save Draft (offline capable)      │
│     │              │              │                                     │
│     │              │              └─► Submit (with evidence)            │
│     │              │                                                     │
│     │              ▼                                                     │
│     │         Reviewer Queue                                            │
│     │              │                                                     │
│     │              ├─► Approve ──► Verified (set expiry)               │
│     │              │                                                     │
│     │              ├─► Request Changes ──► Return to Inspector         │
│     │              │                                                     │
│     │              └─► Reject ──► Suspended/Revoked                    │
│     │                                                                   │
│     ▼                                                                   │
│  Verification Status Published → Notification → Appeal Window (14d)    │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                        REVIEW & COMPLAINT                               │
├─────────────────────────────────────────────────────────────────────────┤
│  Customer writes Review → Published → Business can Reply               │
│       │                                                                   │
│       ├─► Customer Reports Review → Moderation Queue                   │
│       │         │                                                        │
│       │         ├─► Hide (spam/fake/inappropriate)                       │
│       │         └─► Dismiss Report                                       │
│       │                                                                   │
│       └─► Customer files Complaint → Complaint Queue                   │
│                 │                                                        │
│                 ├─► Assign Investigator                                  │
│                 ├─► Resolution (refund, apology, correction, none)       │
│                 └─► Close with Outcome                                   │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Technical Planning Summary

### System Architecture
- **Pattern:** Modular Monolith (NestJS modules)
- **API:** REST + OpenAPI 3.1
- **Auth:** JWT (short-lived) + Refresh Token Rotation
- **AuthZ:** RBAC + Resource-level permissions
- **Database:** PostgreSQL + Prisma ORM
- **Cache/Queue:** Redis
- **Storage:** S3-compatible (MinIO local, Cloudflare R2/AWS S3 prod)
- **Maps:** MapLibre GL JS + self-hosted tiles (or Mapbox)

### Module Boundaries (Backend)

| Module | Responsibility | Key Entities |
|--------|---------------|--------------|
| `auth` | Login, register, tokens, password reset | User, RefreshToken |
| `users` | Profile, preferences, roles | User, UserRole |
| `roles-permissions` | Role definitions, permission matrix | Role, Permission, RolePermission |
| `geography` | Governorates, cities, areas | Governorate, City, Area |
| `categories` | Business categories (hierarchical) | Category |
| `businesses` | Business entity, submissions, claims | Business, BusinessSubmission, BusinessManager, Claim |
| `branches` | Physical locations, media, requests | Branch, BranchMedia, BranchRequest |
| `reviews` | Reviews, reports, moderation, replies | Review, ReviewReport, ReviewReply |
| `complaints` | Customer complaints | Complaint, ComplaintResolution |
| `inspections` | Templates, assignments, execution | InspectionTemplate, InspectionTemplateVersion, Inspection, InspectionAnswer, InspectionEvidence |
| `verification` | Decisions, status, appeals | VerificationDecision, VerificationAppeal |
| `search` | Search index, autocomplete, geo-search | (Elasticsearch/Meilisearch or Postgres FTS) |
| `media` | Upload, processing, CDN, signed URLs | Media |
| `notifications` | In-app, email, push | Notification, NotificationPreference |
| `audit-logs` | Immutable audit trail | AuditLog |
| `admin` | Dashboard aggregates, system config | SystemConfig |

### Database Design Principles
- UUID primary keys (except lookup tables)
- Soft delete (`deletedAt`) for audit-critical entities
- Full audit history via `audit_logs` table
- Proper FK constraints, indexes, unique constraints
- Row-level security for multi-tenancy preparation
- Partitioning strategy for high-volume tables (audit_logs, notifications)

### API Architecture
- OpenAPI 3.1 as single source of truth
- Generated TypeScript types + API client (Orval/Hey API)
- Standardized error responses (RFC 7807 Problem Details)
- Cursor pagination for lists
- Idempotency keys for mutations
- File upload: presigned URLs → direct to S3

### Authentication Architecture
- Access Token: 15 min, JWT, RS256
- Refresh Token: 30 days, rotated on use, stored hashed
- Web: HttpOnly Secure cookies via BFF (Next.js)
- Mobile: Expo SecureStore
- CSRF: Double-submit cookie pattern for cookie auth
- Rate limiting: per-IP + per-user

### Search Architecture
- Phase 1: PostgreSQL Full Text Search + trigram (pg_trgm)
- Phase 2: Meilisearch for advanced features (typo tolerance, faceting, geo)
- Sync: Database triggers → message queue → search index

### Maps Integration
- MapLibre GL JS (open source)
- Tiles: Self-hosted (Planetiler + PMTiles) or Mapbox/MapTiler
- Geocoding: Nominatim (self-hosted) or Pelias
- Mobile: react-native-maplibre-gl or Mapbox SDK

### Offline Capabilities (Mobile)
- Inspection drafts: local SQLite (WatermelonDB/Expo SQLite)
- Queue mutations offline → sync on reconnect
- Conflict resolution: last-write-wins with server authority
- Background sync via Expo BackgroundFetch

### Notification Strategy
- In-app: WebSocket (Socket.io) + REST fallback
- Email: Transactional (Resend/SendGrid) + templates
- Push: Expo Push Service (mobile) / Web Push API (web)
- Preferences: Granular per-user per-channel

---

## Required Documents (To Be Created/Updated)

| Document | Status | Description |
|----------|--------|-------------|
| `PROJECT_PLAN.md` | ✅ This file | Product structure, features, workflows |
| `TECHNICAL_ARCHITECTURE.md` | ⏳ Pending | Detailed system architecture |
| `IMPLEMENTATION_ROADMAP.md` | ⏳ Pending | Phase-by-phase implementation plan |
| `DATABASE_DESIGN.md` | ⏳ Pending | Complete ERD, schema, indexes, migrations |
| `SECURITY_PLAN.md` | ⏳ Pending | Threat model, controls, compliance |
| `TESTING_STRATEGY.md` | ⏳ Pending | Unit, integration, E2E, contract, load |
| `DEPLOYMENT_PLAN.md` | ⏳ Pending | Environments, CI/CD, rollout, runbooks |
| `API_INTEGRATION_PLAN.md` | ⏳ Pending | OpenAPI strategy, type generation, versioning |
| `RISK_REGISTER.md` | ⏳ Pending | Technical & product risks, mitigations |

---

## Development Phases

| Phase | Focus | Duration | Key Deliverables |
|-------|-------|----------|------------------|
| **Phase 1** | Planning & Foundation | 2-3 weeks | All planning docs, repo setup, Docker, CI |
| **Phase 2** | Core Backend | 4-5 weeks | Auth, Users, Roles, Geography, Categories, Businesses, Branches, Media |
| **Phase 3** | Core Frontend | 3-4 weeks | Design System, Public Pages, Search, Auth, Customer Features |
| **Phase 4** | Business & Verification | 4-5 weeks | Business Dashboard, Claims, Inspections, Reviewer, Verification, Moderation |
| **Phase 5** | Admin | 2-3 weeks | Admin Dashboard, Management, Audit Logs, Config |
| **Phase 6** | Mobile | 4-5 weeks | Customer App, Inspector App, Offline Sync |
| **Phase 7** | Quality & Deploy | 2-3 weeks | Testing, Security Review, Performance, Production Deploy |

---

## Success Criteria

### MVP Launch (Basion City)
- [ ] All P0 features working end-to-end
- [ ] 99.9% API uptime (excluding deployments)
- [ ] < 200ms p95 API latency
- [ ] < 3s web page load (LCP)
- [ ] Zero critical security findings
- [ ] 80%+ test coverage on business logic
- [ ] Successful inspection → verification flow
- [ ] Search returns relevant results < 500ms
- [ ] Mobile app installs and runs on Android/iOS

### Post-Launch (3 months)
- [ ] Expand to 5+ cities
- [ ] 1000+ businesses listed
- [ ] 5000+ customer reviews
- [ ] 100+ completed inspections
- [ ] < 1% verification appeal rate
- [ ] Customer satisfaction > 4.0/5

---

## Assumptions & Open Questions

### Assumptions
1. Initial launch is Arabic-first, English as secondary
2. Self-hosted infrastructure (VPS/Kubernetes) not serverless
3. Team has NestJS, Next.js, React Native expertise
4. Budget allows for managed PostgreSQL + Redis + S3
5. Map tiles can be self-hosted (Planetiler) or Mapbox free tier
6. Email via Resend/SendGrid, SMS via Twilio/Unifonic
7. No payment integration in MVP

### Open Questions (Need Decisions)
1. **Search Engine:** PostgreSQL FTS vs Meilisearch from start?
2. **Maps:** Self-hosted tiles (more control, dev effort) vs Mapbox (easy, cost at scale)?
3. **Mobile Inspector App:** Separate app or unified with customer app (role-based UI)?
4. **Verification Expiry:** Fixed period (e.g., 1 year) or category-specific?
5. **Inspector Assignment:** Manual by admin or auto-based on workload/location?
6. **Multi-tenancy:** Design for future white-label from day 1?
7. **Image Processing:** Sharp (local) vs Cloudinary (managed) vs imgproxy (self-hosted)?
8. **Real-time:** Socket.io (custom) vs Pusher/Ably (managed)?
9. **Analytics:** PostHog (self-hosted) vs Mixpanel/Amplitude?
10. **Error Tracking:** Sentry (self-hosted/cloud) vs custom?

---

## Decision Log

| Date | Decision | Rationale | Author |
|------|----------|-----------|--------|
| 2026-12-12 | Modular Monolith over Microservices | Team size, operational simplicity, clear module boundaries suffice | Architect |
| 2026-12-12 | Prisma ORM over raw SQL/Kysely | Type safety, migrations, team familiarity, good PostgreSQL support | Backend Lead |
| 2026-12-12 | Next.js App Router + BFF pattern | Secure auth, SEO, server components, team expertise | Frontend Lead |
| 2026-12-12 | Expo + React Native (not bare) | Faster iteration, OTA updates, managed workflow | Mobile Lead |
| 2026-12-12 | MapLibre GL JS over Mapbox GL | Open source, no vendor lock-in, self-hostable tiles | Frontend Lead |
| 2026-12-12 | JWT RS256 + Refresh Rotation | Standard, stateless, secure, scalable | Security Engineer |
| 2026-12-12 | Soft delete + Audit Logs | Compliance, debugging, data recovery | Database Architect |

---

*Document Version: 1.0*
*Last Updated: 2026-12-12*
*Status: DRAFT — Pending Review & Approval*