# MAWTHOOQ Implementation Roadmap

## Development Phases Overview

| Phase | Duration | Focus | Key Deliverables |
|-------|----------|-------|------------------|
| **Phase 1** | 2-3 weeks | Planning & Foundation | Repo structure, Docker, CI, Environment Config |
| **Phase 2** | 4-5 weeks | Core Backend | Auth, Users, Roles, Geography, Categories, Businesses, Branches, Media |
| **Phase 3** | 3-4 weeks | Core Frontend | Design System, Public Pages, Search, Auth, Customer Features |
| **Phase 4** | 4-5 weeks | Business & Verification | Business Dashboard, Claims, Inspections, Reviewer, Verification, Moderation |
| **Phase 5** | 2-3 weeks | Admin | Admin Dashboard, Management Modules, Audit Logs |
| **Phase 6** | 4-5 weeks | Mobile | Customer App, Inspector App, Offline Sync |
| **Phase 7** | 2-3 weeks | Quality & Deployment | Testing, Security Review, Performance, Production Build |

---

## Phase 1 — Planning & Foundation

### 1.1 Repository Structure
```
mawthooq/
├── packages/
│   ├── shared-types/
│   ├── contracts/
│   ├── validation/
│   └── config/
├── apps/
│   ├── api/           ← NestJS monorepo
│   ├── web/           ← Next.js app
│   └── mobile/        ← Expo React Native
├── docs/
├── infrastructure/
├── scripts/
├── .github/
│   └── workflows/
├── docker-compose.yml
├── package.json
└── README.md
```

### 1.2 Core Setup
- [ ] Init monorepo with `pnpm workspaces`
- [ ] Configure TypeScript config per app/package
- [ ] Set up ESLint + Prettier across workspace
- [ ] Configure Vitest/Jest for unit tests
- [ ] Scaffold NestJS project (CLI, modules)
- [ ] Scaffold Next.js project (app router, Tailwind)
- [ ] Scaffold Expo project (Router, Expo Modules)
- [ ] Create `.env.example` files for each app
- [ ] Configure Docker Compose: PostgreSQL, Redis, MinIO
- [ ] Set up GitHub Actions: lint → typecheck → test → build → deploy
- [ ] Write initial CLAUDE.md

### 1.3 Basic Infrastructure
- [ ] PostgreSQL with schema (minimal: users, roles)
- [ ] Redis (cache + rate limiting)
- [ ] MinIO S3 bucket config
- [ ] Docker networking for inter-app communication

### 1.4 Success Criteria (Phase 1)
- [ ] Full repo clones & runs with `pnpm dev`
- [ ] Lint and type-check pass
- [ ] GitHub Actions pipeline green on PR
- [ ] `.env` files with proper defaults
- [ ] Database migration system ready (Prisma installed)

### Exit Checklist
- [] `pnpm lint:all` passes
- [] `pnpm typecheck` passes
- [] Tests execute and produce results
- [] Docker compose up works for api+web+mobile dev servers
- [] GitHub Actions passes on push to main

---

## Phase 2 — Core Backend (4-5 weeks)

### 2.1 Auth Module
- [ ] JWT Strategy (access 15min, refresh 30 days, RS256)
- [ ] Refresh Token Rotation + Revocation
- [ ] Local password hash (Argon2id)
- [ ] Password reset flow
- [ ] Cookie-based session (BFF pattern)
- [ ] CSRF protection for cookie auth
- [ ] Rate limiting middleware (per IP + per user)
- [ ] OpenAPI: `/auth/*` endpoints

### 2.2 Users Module
- [ ] User profile CRUD
- [ ] Preferences storage
- [ ] Role assignment
- [ ] Profile completion validation

### 2.3 Roles & Permissions Module
- [ ] Role definition & hierarchy
- [ ] Permission matrix (resource-level)
- [ ] ACL middleware per-module
- [ ] Permission enforcement in services

### 2.4 Geography Module
- [ ] Governorate table (seed: Egypt governorates)
- [ ] City table with FK to governorate
- [ ] Area table with FK to city
- [ ] Hierarchy queries (parent, children, descendants)
- [ ] API: `/geography/*`

### 2.5 Categories Module
- [ ] Category hierarchy (self-referencing)
- [ ] Active/inactive status
- [ ] SEO slug generation
- [ ] API: `/categories/*`

### 2.6 Businesses Module
- [ ] Business entity: name, description, category FK, status
- [ ] Business submission workflow
- [ ] Admin review queue
- [ ] Business → Branch (1:N) relationship
- [ ] OpenAPI: `/businesses/*`

### 2.7 Branches Module
- [ ] Branch entity: address, geo coordinates, status
- [ ] Branch media (cover + gallery)
- [ ] Branch requests (manager can request new branch)
- [ ] Branch activation/deactivation
- [ ] Business + Branch API responses

### 2.8 Media Module
- [ ] Presigned URL generation
- [ ] Upload to MinIO/S3
- [ ] Image metadata (size, format, dimensions)
- [ ] Virus scan (optional)
- [ ] CDN serving with signed URLs

### 2.9 OpenAPI & Type Generation
- [ ] OpenAPI 3.1 specification complete
- [ ] `openapi-generator` config for TypeScript clients
- [ ] Orval or Hey API setup for auto client generation
- [ ] Generated types shared across workspace

### 2.10 Phase 2 Testing & Quality
- [ ] Auth flow tests (login, refresh, logout, CSRF)
- [ ] Geography/Category seeding tests
- [ ] Business/Branch CRUD tests
- [ ] API contract testing against OpenAPI
- [ ] GitHub Actions quality gate

### Exit Criteria (Phase 2)
- [ ] Auth module fully functional with cookie+BFF
- [ ] Geography seeded correctly
- [ ] Categories hierarchical API works
- [ ] Business submission workflow end-to-end (guest → admin review → create)
- [ ] Branch CRUD with media upload
- [ ] All routes guarded by permission middleware
- [ ] OpenAPI spec validated, types generated

### Success Metrics
- [ ] P0 API latency < 200ms p95
- [ ] 100% of auth endpoints covered by tests
- [ ] No critical security findings in code review

---

## Phase 3 — Core Frontend (3-4 weeks)

### 3.1 Design System
- [ ] Color palette (trustworthy, Arabic-first)
- [ ] Typography (Arabic + Latin, RTL-aware)
- [ ] Spacing scale, border radius, shadows
- [ ] Components: buttons, inputs, forms, tables, cards, dialogs, status badges, loading/empty/error states
- [ ] Design tokens in Tailwind config
- [ ] shadcn/ui component library extracted to `packages/ui`

### 3.2 Public Website
- [ ] Home (hero, featured businesses, search)
- [ ] Explore (category browse, filter panel)
- [ ] Search Results (text, category, location)
- [ ] Map (MapLibre GL JS)
- [ ] Business Details (tabs: overview, branches, reviews, verification)
- [ ] Branch Details (map, inspection status, actions)
- [ ] Categories page
- [ ] About, Contact pages

### 3.3 Customer Features
- [ ] Login/Register (form, OAuth fallback)
- [ ] Profile (edit, preferences, logout)
- [ ] My Reviews (create, edit, view)
- [ ] My Favorites (toggle)
- [ ] My Submissions (business submission status)
- [ ] My Claims (track ownership claim)

### 3.4 Authentication (Frontend)
- [ ] BFF login flow (redirect to `/api/auth/signin`)
- [ ] Token refresh (auto via interceptor)
- [ ] Cookie consent / SameSite settings
- [ ] Logout (clear cookies)

### 3.5 Search & Discovery
- [ ] Live search as you type
- [ ] Filters panel (category, location, verification, rating)
- [ ] Sort options
- [ ] Map + List view toggle
- [ ] Pagination (cursor-based)

### 3.6 OpenAPI Types + API Client
- [ ] Orval configured with OpenAPI spec
- [ ] API client generated and working
- [ ] Types shared between web and mobile

### 3.7 Phase 3 Testing & Quality
- [ ] UI component tests (RTL)
- [ ] Page integration tests
- [ ] API client smoke tests
- [ ] Accessibility audit (WCAG 2.2 AA basics)
- [ ] Responsive breakpoints tested

### Exit Criteria (Phase 3)
- [ ] Design system tokens configured, components rendered
- [ ] Home + Explore + Search pages functional
- [ ] Customer can log in, view profile, write review
- [ ] Search returns results filtered by category/location
- [ ] Map loads with business markers
- [ ] API client types auto-update on spec change

### Success Metrics
- [ ] LCP < 2.5s on home page
- [ ] Mobile viewport works (375px)
- [ ] Dark mode support via Tailwind

---

## Phase 4 — Business & Verification (4-5 weeks)

### 4.1 Business Dashboard
- [ ] Business overview (stats: branches, reviews, verification status)
- [ ] List & manage branches
- [ ] Branch details page
- [ ] Reviews tab with replies
- [ ] Claims tab
- [ ] Branch requests tab (approve/reject)

### 4.2 Claims Workflow
- [ ] Customer/BusinessOwner claim request
- [ ] Proof upload (documents, commercial register, etc.)
- [ ] Admin review queue for claims
- [ ] Approve/reject with notification
- [ ] On approval: create BusinessManager record

### 4.3 Inspections Module
- [ ] Inspection Template CRUD (Admin)
- [ ] Template versioning (active/inactive, version history)
- [ ] Template → Answers (mandatory/optional, weights)
- [ ] Inspector assignment (manual + auto by location)
- [ ] Inspector form: fill answers, upload evidence
- [ ] Draft save (offline capable)
- [ ] Submission with auto score calculation
- [ ] Reviewer review queue
- [ ] Decision: Approve / Request Changes / Reject
- [ ] Verification status published, notification sent

### 4.4 Verification Module
- [ ] VerificationDecision creation
- [ ] Status lifecycle: pending → verified/suspended/revoked/expired/under_review
- [ ] Expiry date calculation
- [ ] Appeal window (14 days)
- [ ] Appeal form & review

### 4.5 Review & Moderation
- [ ] Review creation (customer, per branch)
- [ ] Review report (spam, fake, inappropriate)
- [ ] Moderation queue (admin/reviewer)
- [ ] Hide/Restore reviews
- [ ] Business reply to review
- [ ] Report resolution tracking

### 4.5 Complaints Module
- [ ] Complaint filing against branch
- [ ] Resolution tracking
- [ ] Admin investigation workflow

### 4.6 Notifications
- [ ] In-app notifications (WebSocket)
- [ ] Email templates (signup, claim approved, inspection submitted, etc.)
- [ ] Push notification config (Expo)
- [ ] Per-user preference storage

### 4.7 OpenAPI Updates
- [ ] New endpoints for inspections, verification, claims, reviews
- [ ] TypeScript client regenerated
- [ ] API contract versioned if needed

### Phase 4 Testing & Quality
- [ ] Inspection form fill + submit tests
- [ ] Score calculation verification
- [ ] Review moderation scenarios
- [ ] Claim workflow end-to-end
- [ ] Notification delivery (mock test)
- [ ] GitHub Actions all pass

### Exit Criteria (Phase 4)
- [ ] Business dashboard CRUD operations
- [ ] Claims workflow: submit → admin review → approve → BusinessManager created
- [ ] Inspector can start, fill draft, submit inspection
- [ ] Score calculated correctly from template weights
- [ ] Reviewer can approve/reject inspections
- [ ] Verification status published and visible
- [ ] Reviews can be reported, hidden, restored
- [ ] Business can reply to reviews
- [ ] Notifications fire for key events

### Success Metrics
- [ ] Inspection form mobile responsive
- [ ] Auto score calculates in < 500ms
- [ ] 95% of inspection fields validated on client

---

## Phase 5 — Admin (2-3 weeks)

### 5.1 Admin Dashboard
- [ ] System overview (active users, businesses, branches, pending items)
- [ ] Users management (list, search, suspend/activate, role assign)
- [ ] Roles & Permissions management
- [ ] Businesses management (list, search, approve/reject submissions)
- [ ] Branches management
- [ ] Inspection Templates management
- [ ] Categories & Geography management

### 5.2 System Configuration
- [ ] System settings (inspection validity periods, appeal windows, score thresholds)
- [ ] Notification configuration
- [ ] Default category/region assignments
- [ ] Admin audit log viewer

### 5.3 Audit Logs
- [ ] Immutable audit log storage
- [ ] Filter by entity, date, actor, operation
- [ ] Export functionality

### 5.4 OpenAPI Updates
- [ ] All admin endpoints documented
- [ ] Types generated

### Phase 5 Testing & Quality
- [ ] User CRUD + role assignment tests
- [ ] Permission enforcement edge cases
- [ ] Admin UI accessibility
- [ ] Audit log integrity verification

### Exit Criteria (Phase 5)
- [ ] Admin can manage users, roles, businesses
- [ ] System config can be updated
- [ ] Audit logs capture key events
- [ ] Permission checks prevent unauthorized access

### Success Metrics
- [ ] Admin page load < 3s
- [ ] Pagination works for large lists
- [ ] Search across admin tables works

---

## Phase 6 — Mobile (4-5 weeks)

### 6.1 Customer Mobile App
- [ ] Onboarding flow
- [ ] Home + Explore (nearby businesses, filters)
- [ ] Search
- [ ] Branch Details (map, info, reviews, verification)
- [ ] My Profile
- [ ] My Reviews
- [ ] Favorites
- [ ] Claims

### 6.2 Inspector Mobile App
- [ ] Login + Assignment view (assigned inspections)
- [ ] Inspection form (fill answers, upload evidence photos)
- [ ] Draft save (local SQLite, queue for sync)
- [ ] Background sync on reconnect
- [ ] Submission with score calculation
- [ ] Inspection history

### 6.3 Shared Mobile Features
- [ ] Expo SecureStore for tokens
- [ ] Push notifications (Expo Push)
- [ ] Offline-first data model
- [ ] React Navigation with deep linking
- [ ] MapLibre GL for React Native

### 6.4 Mobile Testing
- [ ] Maestro or Appium for E2E
- [ ] Expo unit tests
- [ ] Screens match design system

### Phase 6 Testing & Quality
- [ ] Mobile build works (Android + iOS)
- [ ] Onboarding complete end-to-end
- [ ] Inspection form works with camera permissions
- [ ] Drafts save and sync
- [ ] Push notifications functional

### Exit Criteria (Phase 6)
- [ ] Customer app: explore, search, branch details, reviews, claims all functional
- [ ] Inspector app: receive assignment, fill form, upload evidence, submit draft
- [ ] Offline drafts save locally and sync on reconnect
- [ ] Mobile builds succeed on both platforms

### Success Metrics
- [ ] App launch < 3s on mid-range device
- [ ] Camera permissions work on first launch
- [ ] Draft save time < 1s

---

## Phase 7 — Quality & Deployment (2-3 weeks)

### 7.1 Testing Strategy
- [ ] Unit test coverage report (target 80% business logic)
- [ ] Integration test suite
- [ ] E2E: Playwright (web), Maestro (mobile)
- [ ] Contract tests (Pact or OpenAPI validation)
- [ ] Load test key endpoints

### 7.2 Security Review
- [ ] Dependency vulnerability scan (npm audit)
- [ ] Secrets scan in repo
- [ ] OAuth/token flow review
- [ ] IDOR test cases
- [ ] CSRF test
- [ ] Penetration test scope

### 7.3 Performance
- [ ] Bundle size analysis (Next.js, Expo)
- [ ] API response time monitoring
- [ ] Database query optimization
- [ ] Image optimization pipeline

### 7.4 Production Build & Deploy
- [ ] Docker images multi-stage build
- [ ] Kubernetes Helm charts
- [ ] Environment configs (dev/staging/prod)
- [ ] Domain + SSL setup
- [ ] CI/CD pipeline finalized

### 7.5 Documentation
- [ ] README updated with setup + deploy
- [ ] API docs hosted (Swagger UI)
- [ ] Architecture diagrams
- [ ] Runbooks for common ops tasks

### Exit Criteria (Phase 7)
- [ ] All test suites pass
- [ ] Security scan: zero critical findings
- [ ] Production build deploys successfully
- [ ] API docs accessible at `/api/docs`
- [ ] Deployment runbooks documented

### Success Metrics
- [ ] 80%+ test coverage on business logic
- [ ] Zero critical/vulnerability findings
- [ ] Production deploy completes in < 10 minutes

---

## Phase 8 — Polish & Launch (Ongoing)

- [ ] Bug fixing from testing
- [ ] User feedback incorporation
- [ ] Performance tuning
- [ ] Feature flagging for gradual rollout
- [ ] Multi-city expansion prep
- [ ] Analytics setup (event tracking)
- [ ] Customer support docs

---

## Cross-Phase Deliverables (Every Phase)

| Artifact | When |
|----------|------|
| Updated OpenAPI spec | After any endpoint change |
| TypeScript type regeneration | After OpenAPI regen |
| CI/CD pipeline run | On every PR |
| Changelog entry | On feature merge |
| Documentation update | At phase end |
| Dependency audit | Monthly |

---

*Roadmap Version: 1.0*
*Last Updated: 2026-12-12*
*Status: DRAFT — Requires Product Owner approval to begin Phase 1*