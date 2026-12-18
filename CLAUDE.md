# MAWTHOOQ — Project Documentation

## Overview
Trusted Places Discovery & Verification Platform — Arabic-first, multi-tenant, modular monolith.

## Quick Start

```bash
# Install dependencies
pnpm install

# Start all services (PostgreSQL, Redis, MinIO)
docker compose up -d

# Run migrations
pnpm db:migrate:deploy

# Start development servers
pnpm dev
  # starts the API on http://localhost:3000 (web: `pnpm dev:web` on http://localhost:3001, mobile: `pnpm dev:mobile`)
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm install` | Install all workspace dependencies |
| `pnpm lint:all` | Run ESLint on entire workspace |
| `pnpm typecheck` | Run TypeScript type check |
| `pnpm test` | Run all tests |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm dev` | Start all dev servers |
| `pnpm build` | Build all apps |

## Architecture

- **Monorepo** with pnpm workspaces
- **Packages**: `shared-types`, `contracts`, `validation`, `config`
- **Apps**: `api` (NestJS), `web` (Next.js), `mobile` (Expo)
- **API Contract**: OpenAPI 3.1 at `packages/contracts/openapi/mawthooq-openapi.yaml`
- **Database**: PostgreSQL with Prisma ORM
- **Auth**: JWT + Refresh Token Rotation, cookie-based BFF for web, SecureStore for mobile

## Module Structure (Backend)

Each NestJS module lives in `apps/api/modules/{module-name}/`:
- `auth` — Authentication, authorization
- `users` — User profile management
- `geography` — Governorates, cities, areas
- `categories` — Business categories
- `businesses` — Business entities and submissions
- `branches` — Physical branch locations
- `reviews` — Customer reviews
- `inspections` — Field inspections
- `verification` — Verification decisions
- `admin` — Administrative functions

## Environment Variables

Copy `.env.example` from each app/package and fill in values. Required vars:

### API (.env)
```
DATABASE_URL="postgresql://mawthooq:mawthooq_pass@localhost:5432/mawthooq"
REDIS_URL="redis://localhost:6379"
MINIO_ENDPOINT="http://localhost:9000"
MINIO_ROOT_USER="minioadmin"
MINIO_ROOT_PASSWORD="minioadmin"
MINIO_BUCKET="mawthooq"
JWT_ACCESS_SECRET="your-256-bit-secret"
JWT_REFRESH_SECRET="your-256-bit-secret"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="30d"
```

## Development Rules

1. Write real, runnable code — no fake data in production
2. Never store sensitive data in source code
3. Backend is the source of truth for data and permissions
4. Use reusable components
5. Follow SOLID principles where appropriate
6. Write tests for business logic and critical operations
7. No TODOs in core functions without documentation
8. Lint, typecheck, and test before advancing
9. Update documentation after each phase
10. Never delete files or data without review

## Code Style

- Prettier for formatting
- ESLint with `@typescript-eslint` rules
- TypeScript strict mode
- Naming: camelCase for variables/functions, PascalCase for components/classes, SCREAMING_SNAKE_CASE for constants
- Arabic-first UI with RTL support
- Arabic comments and documentation

## Frequently Used Commands

```bash
# Check API health
curl http://localhost:3000/health

# Run only lint
pnpm lint

# Run only typecheck
pnpm typecheck

# Run only tests
pnpm test

# Generate Prisma client
pnpm db:generate

# Run migrations
pnpm db:migrate deploy

# Start API only
pnpm start:api

# Start Web only
pnpm start:web

# Start Mobile only
pnpm start:mobile
```

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
