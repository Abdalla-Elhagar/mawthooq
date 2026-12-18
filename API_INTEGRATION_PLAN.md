# MAWTHOOQ API Integration Plan

## 1. OpenAPI 3.1 Contract — Source of Truth

- **Single source:** `packages/contracts/openapi/mawthooq-openapi.yaml`
- **Generated artifacts:**
  - TypeScript types (`packages/shared-types/api-types.ts`)
  - API client (`packages/contracts/api-client/`) via Orval or Hey API
  - Swagger UI at `/api/docs` (Next.js route)
- **Versioning scheme:** `v1` — backward-compatible changes only; breaking changes get `v2`
- **Change workflow:**
  1. Modify spec in `openapi/`
  2. Run `pnpm generate:types` or `pnpm generate:client`
  3. Verify diff against current implementation
  4. PR with spec + type changes

## 2. API Client Generation

| Tool | Config | Output |
|------|--------|--------|
| **Orval** | `orval.config.ts` with `input: './packages/contracts/openapi/mawthooq-openapi.yaml'` | `packages/contracts/api-client/{axios,tanstack-query}.ts` |
| **Hey API** *(alternative)* | `hey-api.config.ts` | Same shape |

Orval config skeleton:
```ts
import { orval } from '@orval/client';

export default orval({
  // tslint:disable-next-line: no-var-requires
  openapi: './packages/contracts/openapi/mawthooq-openapi.yaml',
  // tslint:disable-next-line: no-var-requires
  // @ts-ignore
  clients: {
    tanstack: {
      // tslint:disable-next-line: no-var-requires
      // @ts-ignore
      package: 'packages/contracts/api-client',
      tsClient: {
        // tslint:disable-next-line: no-var-requires
        // @ts-ignore
        path: 'api-client.ts',
        genClient: true,
        // tslint:disable-next-line: no-var-requires
        // @ts-ignore
        override: {
          // tslint:disable-next-line: no-var-requires
          // @ts-ignore
          axiosInstance: (baseURL) => {
            // tslint:disable-next-line: no-var-requires
            // @ts-ignore
            return require('axios').create({ baseURL });
          },
        },
        // tslint:disable-next-line: no-var-requires
        // @ts-ignore
        mutators: {
          // tslint:disable-next-line: no-var-requires
          // @ts-ignore
          headers: (headers) => {
            // tslint:disable-next-line: no-var-requires
            // @ts-ignore
            return { 'x-api-version': 'v1' };
          },
        },
        disabled: ['queryFilter'], // or keep all
      },
      api: {
        config: {
          // tslint:disable-next-line: no-var-requires
          // @ts-ignore
          queryKeyTransformer: (key) => ['api', ...key],
        },
      },
    },
    axios: {
      package: 'packages/contracts/api-client',
      tsClient: {
        path: 'api-axios.ts',
        genClient: true,
      },
    },
  },
});
```

## 3. Endpoint Catalogue (Generated from Spec)

### 3.1 Auth (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/auth/signup` | Register new user | None |
| `POST` | `/api/v1/auth/signin` | Login, set cookies | None |
| `POST` | `/api/v1/auth/refresh` | Refresh access token | Refresh token (cookie) |
| `POST` | `/api/v1/auth/signout` | Logout, clear cookies | Access token |
| `POST` | `/api/v1/auth/password-reset/request` | Send reset email | None |
| `POST` | `/api/v1/auth/password-reset/confirm` | Reset password with token | Token |

### 3.2 Geography (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/geography/governorates` | List all governorates | None |
| `GET` | `/api/v1/geography/governorates/{id}` | Get governorate details | None |
| `GET` | `/api/v1/geography/cities/{govId}` | Cities by governorate | None |
| `GET` | `/api/v1/geography/areas/{cityId}` | Areas by city | None |

### 3.3 Categories (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/categories` | List active categories | None |
| `GET` | `/api/v1/categories/{id}` | Category details with children | None |
| `GET` | `/api/v1/categories/tree` | Full hierarchy tree | None |

### 3.4 Businesses (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/businesses/request` | Submit new business (guest) | None |
| `GET` | `/api/v1/businesses` | List businesses (paginated, filtered) | None / read |
| `GET` | `/api/v1/businesses/{id}` | Business details | None |
| `GET` | `/api/v1/businesses/{id}/branches` | Branches of business | None |

### 3.5 Branches (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/branches/request` | Request new branch (manager) | Access token |
| `GET` | `/api/v1/branches` | List branches (filtered) | None / read |
| `GET` | `/api/v1/branches/{id}` | Branch details | None |
| `PATCH` | `/api/v1/branches/{id}` | Update branch (owner/mgr) | Access token |
| `POST` | `/api/v1/branches/{id}/media` | Upload branch media | Access token |
| `POST` | `/api/v1/branches/{id}/request-new` | Request new branch location | Access token |

### 3.6 Reviews (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/reviews` | Create review | Access token |
| `GET` | `/api/v1/reviews/branch/{branchId}` | List reviews for branch | None |
| `GET` | `/api/v1/reviews/{id}` | Review detail | None |
| `PATCH` | `/api/v1/reviews/{id}` | Edit own review | Access token |
| `POST` | `/api/v1/reviews/{id}/report` | Report review | Access token |
| `POST` | `/api/v1/reviews/{id}/reply` | Business reply | Access token |

### 3.7 Inspections (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/inspections` | Start new inspection | Access token (inspector) |
| `GET` | `/api/v1/inspections/branch/{branchId}` | List inspections | None |
| `GET` | `/api/v1/inspections/{id}` | Inspection detail | None |
| `PATCH` | `/api/v1/inspections/{id}` | Update inspection (draft) | Access token |
| `POST` | `/api/v1/inspections/{id}/evidence` | Upload evidence | Access token |
| `PATCH` | `/api/v1/inspections/{id}/submit` | Submit for review | Access token |
| `GET` | `/api/v1/inspections/{id}/template` | Get template | None |

### 3.8 Verification (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/verification/decisions` | Create decision | Access token (reviewer) |
| `GET` | `/api/v1/verification/decisions/{id}` | Decision detail | None |
| `POST` | `/api/v1/verification/appeals` | File appeal | Access token |
| `GET` | `/api/v1/verification/appeals/{id}` | Appeal detail | None |
| `PATCH` | `/api/v1/verification/appeals/{id}` | Process appeal | Access token (admin) |

### 3.9 Claims (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/claims` | Submit ownership claim | Access token |
| `GET` | `/api/v1/claims/{id}` | Claim detail | None |
| `PATCH` | `/api/v1/claims/{id}` | Admin process claim | Access token (admin) |

### 3.10 Complaints (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/v1/complaints` | File complaint | Access token |
| `GET` | `/api/v1/complaints/branch/{branchId}` | List complaints | None |
| `PATCH` | `/api/v1/complaints/{id}` | Update complaint status | Access token (admin) |

### 3.11 Users (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/users/profile` | Current user profile | Access token |
| `PATCH` | `/api/v1/users/profile` | Update profile | Access token |

### 3.12 Notifications (v1)

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `GET` | `/api/v1/notifications` | List notifications | Access token |
| `PATCH` | `/api/v1/notifications/{id}` | Mark as read | Access token |

## 4. Request/Response Patterns

### 4.1 Standard Error Response (RFC 7807)

```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "The request was malformed",
  "instance": "/api/v1/branches"
}
```

All errors follow this shape. NestJS global exception filter maps:

- `400` → `BAD_REQUEST`
- `401` → `UNAUTHORIZED`
- `403` → `FORBIDDEN`
- `404` → `NOT_FOUND`
- `422` → `UNPROCESSABLE_ENTITY` (validation/business logic)
- `500` → `INTERNAL_SERVER_ERROR`

### 4.2 Pagination (Cursor-Based)

- **Query params:** `after` (cursor token), `limit` (default 50, max 100)
- **Response shape:**
```json
{
  "items": [...],
  "nextCursor": "eyJ...", // opaque, pass back as `after`
  "hasMore": true,
  "totalCount": 1234
}
```
- Used on: `/branches`, `/reviews`, `/inspections`, `/notifications`, etc.

### 4.3 File Upload (Presigned URL)

1. **Client:** `POST /api/v1/media/presign` → `{url, fields, key}`
2. **Client:** Upload file directly to `url` with `fields` (S3/MinIO)
3. **Client:** On success, call `POST /api/v1/media/register` → `{url, key, type}`
4. **Alternative:** Inspector uploads evidence directly via presigned URL to S3, then inspection record references the key.

### 4.4 Idempotency

- **Header:** `X-Idempotency-Key: <uuid>`
- **Behavior:** Duplicate requests with same key return cached first response (2xx or 4xx).
- **Applied to:** `POST /api/v1/businesses/request`, `POST /api/v1/branches/request`, `POST /api/v1/claims`, `POST /api/v1/verification/appeals`.

### 4.5 State Transition Tokens

Some endpoints require a `X-State-Token` header for optimistic updates:
- Inspection: reflects current `status` version
- Verification decision: reflects current `decision` version
- Review: reflects current `moderationStatus`

Client must refresh on 409 Conflict and retry.

## 5. Authentication Flow (Detailed)

### 5.1 Web (Next.js BFF)

```
Client Browser
    │
    ▼
GET /api/auth/signin → 302 to OAuth or show login form
    │
    ▼
POST /api/auth/signin (email+pwd)
    │
    ▼
NestJS sets:
  - access_token httpOnlySecure cookie (15min)
  - refresh_token httpOnlySecure cookie (30min)  ← rotated on use
    │
    ▼
Client makes API calls with every request
    │
    ▼
NestJS validates access_token from cookie
    │
    ▼
If 401 → try refresh via GET /api/auth/refresh
    │
    ▼
If refresh succeeds → new tokens set, retry original request
    │
    ▼
If refresh fails → clear cookies, redirect to /auth/signin
```

### 5.2 Mobile (Expo)

```
Expo managed app
    │
    ▼
AsyncStorage → not used for tokens (SecureStore)
    │
    ▼
Login API → store accessToken + refreshToken in SecureStore
    │
    ▼
API calls: Authorization header: Bearer <accessToken>
    │
    ▼
On 401 → SecureStore get refreshToken → POST /api/auth/refresh
    │
    ▼
On success → update SecureStore, retry original call
    │
    ▼
On failure → logout, navigate to login screen
```

### 5.3 Token Revocation

- Refresh token hash stored in DB (`refresh_tokens` table).
- On logout / device change → POST `/api/auth/revoke` → server marks `revoked = true`.
- Next refresh attempt → 403 (revoked).
- Periodic cleanup job removes revoked tokens older than 90 days.

## 6. API Versioning Strategy

| Version | Status | Migration Path |
|---------|--------|----------------|
| `v1` | Initial launch (MVP) | All new code targets v1 |
| `v2` | Planned after 6 months | Breaking changes only; dual-run period 30 days |

**No partial versioning per endpoint.** Either the whole spec is v1 or v2. Backward compatibility within v1 is maintained via:

- Optional fields in responses
- Default values for new params
- Deprecation warnings (headers: `x-deprecated: true`, `x-replacement`)

## 7. Testing the API Contract

- **Unit:** Mock Orval client, assert expected types compile
- **Integration:** Supertest against NestJS, validate response shape matches OpenAPI
- **Contract:** `npm run test:contract` — generates a test server from OpenAPI, runs requests, validates JSON schema
- **CI gate:** Fails if spec drift > 5% (openapi-diff tool)

## 8. Deprecation Policy

- **90-day notice:** If endpoint changes, mark deprecated in spec, keep working alongside new version.
- **Sunset:** After 90 days, remove from spec, announce via changelog, remove client generation.
- **Communication:** Update `CHANGELOG.md`, post in `#api-updates` (internal comms), update docs.

---

*Document Version: 1.0 – DRAFT. OpenAPI spec to be created in parallel with Phase 1 development.*