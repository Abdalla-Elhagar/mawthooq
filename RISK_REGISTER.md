# MAWTHOOQ Risk Register

## 1. Risk Overview

| Risk ID | Category | Title | Description | Likelihood | Impact | Score | Mitigation | Owner | Status |
|---------|----------|-------|-------------|------------|--------|-------|------------|-------|--------|
| R-001 | Technical | Map tile cost at scale | Self-hosted Planetiler requires significant storage/bandwidth; Mapbox free tier limits may be exceeded | Medium | High | 6 | Budget for Mapbox/MapTiler as fallback; implement tile caching; negotiate bulk rates | CTO | Open |
| R-002 | Technical | Inspector offline draft sync | Conflict resolution between local drafts and server on reconnect may lose data | Medium | High | 6 | Implement last-write-wins with server authority; mandatory conflict screen; audit log of sync | Mobile Lead | Open |
| R-003 | Business | Arabic-first UX complexity | RTL support affects layout, alignment, text direction across all components; more design tokens needed | High | Medium | 6 | Design system built RTL-first from Day 1; use CSS logical properties (`margin-inline-start`, etc.); test on every PR | UI/UX Designer | Open |
| R-004 | Technical | OpenAPI spec drift | Team diverges from spec; manual API changes without updating contract → client generation stale | Medium | High | 6 | CI gate: `openapi-diff`; spec ownership per module; PR template requires spec update | Tech Lead | Open |
| R-005 | Security | Data leakage between tenants | RBAC not enforced at DB level; RLS policies missing or incorrect → users access others' data | High | Critical | 9 | Enable RLS on all sensitive tables; unit tests for permission bypass; quarterly pen test | Security Engineer | Open |
| R-006 | Business | Verification expiry ambiguity | No clear policy on when verification expires per category; inconsistent application | Medium | Medium | 4 | Define category-specific validity periods in system config; admin can override; document in SRS | Product Owner | Open |
| R-007 | Technical | Inspection score calculation bugs | Weighted score formula errors produce incorrect verification status; edge cases (all NA, empty) | Low | High | 5 | Formula validated against business rules; 100% test coverage on score calc; code review for math changes | Backend Lead | Open |
| R-008 | Technical | Media upload failures | Presigned URL expires; network issues; virus scan false positives; images not displayed | Medium | Medium | 4 | Short presign TTL (15 min); retry logic; quarantine bucket for failed uploads; virus scan API integration | DevOps | Open |
| R-009 | Business | Inspector workload imbalance | Manual assignment leads to some inspectors overloaded, others idle; geography-based auto-assignment not accurate | Medium | Medium | 4 | Auto-assign by area + workload metric; admin can reassign; dashboard shows workload | Operations Lead | Open |
| R-010 | Technical | Arabic search relevance | PostgreSQL FTS + pg_trgm may not rank Arabic properly; diacritics, morphology issues | Medium | Medium | 4 | Test Arabic search relevance; consider Meilisearch Phase 2; add synonym lists; validate with native speakers | Search Engineer | Open |
| R-011 | Business | Multi-city expansion delay | Launch in Basion City only; adding new cities requires geography data, category mapping, law compliance | Low | Medium | 3 | Build geography module with parameterized seed data; abstract city-specific rules; document expansion checklist | CTO | Open |
| R-012 | Technical | Dependency vulnerabilities | npm audit finds critical CVEs in production deps; update breaks compatibility | Medium | High | 6 | Schedule monthly dependency review; use dependabot; pin compatible ranges; have rollback plan | DevOps | Open |
| R-013 | Business | Business submission spam | Fake businesses submitted to game the system; no captcha or verification on submission | Medium | Medium | 4 | reCAPTCHA v3 on business submission; admin approval queue; rate limiting per IP; honeypot fields | Security Engineer | Open |
| R-014 | Technical | Real-time notification delay | WebSocket disconnects; push notifications delayed; in-app notifications not received | Low | Medium | 3 | Fallback polling every 30s; prioritize critical notifications; monitor WS health; retry queue | Backend Lead | Open |
| R-015 | Technical | Prisma schema drift | Team modifies Prisma schema manually or skips migrations → production DB out of sync | Medium | High | 6 | Enforce `prisma migrate resolve --rolled-back`; CI checks schema vs migration state; snapshot in repo | DB Architect | Open |
| R-016 | Business | Claim approval bottleneck | Claims queue backlog; admins overwhelmed; businesses wait weeks for ownership | Low | Medium | 3 | Set SLA (48h) for claim review; auto-escalate after 24h; assign dedicated claims admin; batch processing | Operations Lead | Open |
| R-017 | Technical | Audit log growth | `audit_logs` table grows unbounded; impacts DB performance; backup costs | High | High | 8 | Partition by month, retain 365 days, archive to MinIO, compress; index only essential columns | DBA | Open |
| R-018 | Business | Category hierarchy complexity | Deep nesting (5+ levels) makes selection UI complex; users confused on category selection | Medium | Low | 3 | Max depth 3 for MVP; UI shows path breadcrumb; allow search within category; document if needed >3 | Product Owner | Open |
| R-019 | Technical | Geo-fence validation | Branch coordinates may be inaccurate; verification photos may not match location; location spoofing | Medium | Medium | 4 | Validate coordinates against governorate/city boundaries; require photo geo-tag; flag suspicious submissions | Geo Engineer | Open |
| R-020 | Business | Inspector turnover | Inspectors leave; assignments reassign; knowledge of templates/processes lost | Low | Low | 2 | Document all templates; onboarding checklist; video walkthroughs; mentor system | Operations Lead | Open |

---

## 2. Risk Scoring

- **Likelihood:** Low (1-2), Medium (3-4), High (5-6)
- **Impact:** Low (1-2), Medium (3-4), High (5-6), Critical (7-9)
- **Score = Likelihood × Impact** (range 1-9; ≥6 = monitor/act)

---

## 3. Risk Treatment Strategies

| Strategy | Code | When Applied |
|----------|------|--------------|
| **Avoid** | 🚫 | Risk cannot be reduced to acceptable level; change project scope |
| **Reduce** | 🔧 | Implement mitigations; accept residual risk |
| **Transfer** | 🔄 | Insurance, third-party service, outsource |
| **Accept** | ✅ | Risk low impact; document; monitor periodically |
| **Postpone** | ⏳ | Not critical for MVP; address in Post-MVP |

---

## 4. Top 5 Risks Requiring Immediate Attention

### R-005: Data Leakage Between Tenants
- **Why critical:** Legal liability, user trust
- **Mitigation:** Enable RLS on all sensitive tables; write integration tests that cross-user data access; security review before beta

### R-001: Map Tile Cost at Scale
- **Why important:** Could exceed budget post-launch
- **Mitigation:** Self-hosted tiles initially; Mapbox free tier monitoring; switch to Meilisearch geo if needed

### R-004: OpenAPI Spec Drift
- **Why important:** Client generation stale → broken FE/BE contracts
- **Mitigation:** CI gate with `openapi-diff`; module owners must update spec with any change; PR template requires spec diff

### R-012: Dependency Vulnerabilities
- **Why important:** Security exploits in production
- **Mitigation:** Dependabot enabled; monthly review; `npm audit --production` in CI; pin ranges carefully

### R-017: Audit Log Growth
- **Why important:** DB performance, backup costs
- **Mitigation:** Partition by month; retention policy 365 days; archive compressed to MinIO; only essential columns indexed

---

## 5. Decision Log (Open Risks)

| Date | Decision | Options Considered | Chosen | Rationale |
|------|----------|-------------------|--------|-----------|
| 2026-12-12 | Map strategy | Self-hosted Planetiler vs Mapbox vs MapTiler | Self-hosted + Mapbox fallback | Full control, avoid vendor lock-in; cost manageable at MVP scale |
| 2026-12-12 | Search engine | PostgreSQL FTS vs Meilisearch from start | PostgreSQL FTS Phase 1, Meilisearch Phase 2 | Immediate availability, no extra infra; upgrade when scale requires |
| 2026-12-12 | Inspector app | Separate app vs unified with customer roles | Unified app, role-based UI | Reduces code duplication; shared navigation; inspector gets dedicated view |
| 2026-12-12 | Verification expiry | Fixed period vs category-specific | Category-specific (config per category) | Better fits business rules; some categories expire faster (food service vs retail) |
| 2026-12-12 | Authentication | Cookie-based (BFF) vs Bearer token only | Hybrid: cookie for web, SecureStore for mobile | Best UX for both platforms; CSRF protection where needed |

---

## 6. Risk Review Cadence

- **Weekly:** Risk owner updates status in sprint retro
- **Bi-weekly:** Tech lead reviews top-5 risks
- **Monthly:** Full risk register review in steering committee
- **Post-milestone:** After each phase, add new risks, close resolved ones

---

*Register Version: 1.0 – DRAFT. Created 2026-12-12. To be reviewed and approved by Steering Committee before Phase 1 start.*