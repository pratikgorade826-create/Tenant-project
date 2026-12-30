# TenantOS Backend API Documentation (Weeks 1–3)

## Base URL Format
Local multi-tenant requests resolve the active tenant from the `Host` header:
- **Tenant A:** `http://company-a.localhost:5000`
- **Tenant B:** `http://company-b.localhost:5000`

## Security Middleware Chain
- **Global (all requests):** `securityHeaders` -> `requestContext` (`X-Request-Id`) -> CORS
- **Rate Limits:**
  - `/api/*`: `300` requests per `15 minutes` per `IP + normalized host` (`RATE_LIMIT_API_MAX` env override)
  - `/api/auth/*`: `60` requests per `15 minutes` per `IP + normalized host` (`RATE_LIMIT_AUTH_MAX` env override)
  - `/health`: exempt from rate limiting
- **Public tenant branding:** `tenantResolver`
- **Public tenant-scoped DB routes:** `tenantDbChain` = `tenantResolver` -> `attachTenantDb`
- **Protected tenant routes:** `tenantAuthChain` = `tenantResolver` -> `attachTenantDb` -> `requireTenantAuth`
- **Admin-only routes:** `tenantAuthChain` -> `requireRole('admin')`

Protected endpoints require:
```text
Authorization: Bearer <tenant-scoped-jwt>
```
Using a token issued for one tenant against another tenant's subdomain returns `403 Forbidden` and records an `auth.cross_tenant_denied` audit entry inside the target tenant's database.

## Response & Tracing Headers
All responses include:
- `X-Request-Id` (reuses safe incoming 8–64 char IDs or generates a UUID)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-XSS-Protection: 0`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security` (sent only when `NODE_ENV=production`)

All `/api/*` responses also expose:
- `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- `Retry-After` (included on `429 Too Many Requests`)

---

## Endpoints

### 1. Health Check
`GET /health`

**Success (`200 OK`):**
```json
{ "status": "ok", "service": "TenantOS API" }
```

---

### 2. Tenant Context & Branding (Public)
`GET /api/tenant/me`

**Success (`200 OK`):** Returns `tenantId`, `companyName`, `subdomain`, and `branding` (`primaryColor`, `logo`).  
**Errors:** `400` missing subdomain, `403` suspended tenant, `404` unknown subdomain.

---

### 3. Authenticated Session (Protected)
`GET /api/tenant/session`

Returns the decoded `user` payload and active `tenant` context including `dbName` and `branding`.  
**Errors:** `401` missing/malformed/expired/invalid JWT, `403` cross-tenant token mismatch.

---

### 4. Tenant Dashboard Summary (Protected)
`GET /api/tenant/dashboard`

Confirms the isolated MongoDB database attached to `req.tenantDb` and returns `activeDatabase`, `collectionCount`, `collections`, `user`, and `timestamp`.

---

### 5. Isolated Workspace Records CRUD (Protected)
All records are stored strictly inside the active tenant's physical MongoDB database (`tenant_a_db`, `tenant_b_db`, etc.) via `req.tenantDb`.

#### List Records — `GET /api/tenant/records`
Optional query parameters:
- `category` — exact category match (e.g., `?category=ops`)
- `search` — case-insensitive substring match against `title` or `description` (regex-escaped)

**Success (`200 OK`):** `{ success: true, activeDatabase, count, records }`

#### Get Single Record — `GET /api/tenant/records/:id`
**Success (`200 OK`):** `{ success: true, activeDatabase, record }`  
**Errors:** `400` invalid ObjectId, `404` not found in active workspace.

#### Create Record — `POST /api/tenant/records`
**Request Body:**
```json
{
  "title": "Q4 Onboarding Checklist",
  "description": "Stored in tenant_a_db only",
  "category": "ops"
}
```
Validation: `title` required (1–120 chars), `description` optional string (max 500 chars), `category` defaults to `"general"`.  
**Success (`201 Created`):** `{ success: true, activeDatabase, record }` (logs `record.created`).

#### Update Record — `PATCH /api/tenant/records/:id`
Allowed for `admin` or the record's original `createdBy` user. Accepts at least one of: `title`, `description`, `category`.  
**Success (`200 OK`):** `{ success: true, activeDatabase, record }` (logs `record.updated`).  
**Errors:** `400` invalid ID / invalid fields / empty body, `403` not owner or admin (logs `record.update_denied`), `404` not found.

#### Delete Record — `DELETE /api/tenant/records/:id`
Allowed for `admin` or the record's original `createdBy` user.  
**Success (`200 OK`):** `{ success: true, message: "Record deleted", deletedId, activeDatabase }` (logs `record.deleted`).  
**Errors:** `400` invalid ID, `403` not owner or admin (logs `record.delete_denied`), `404` not found.

---

### 6. Tenant Audit Logs (Admin-Only, Read-Only)
Stored inside the active tenant's isolated MongoDB database (`auditlogs` collection). There are intentionally no public `POST` or `DELETE` routes so the trail stays append-only.

#### List Audit Logs — `GET /api/tenant/audit-logs`
Optional query parameters:
- `page` (default `1`)
- `limit` (default `20`, max `100`)
- `action` (exact match, e.g., `record.created`)
- `status` (`success`, `denied`, or `failure`)
- `actorEmail` (case-insensitive normalized exact match)

**Success (`200 OK`):**
```json
{
  "success": true,
  "activeDatabase": "tenant_a_db",
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 4,
    "totalPages": 1
  },
  "logs": []
}
```
**Errors:** `400` invalid `status` filter, `401` unauthenticated, `403` non-admin role or cross-tenant token.

#### Audit Summary Stats — `GET /api/tenant/audit-logs/summary`
Optional query parameter:
- `days` — integer `1`–`365` (default `30`), or `all`

**Success (`200 OK`):**
```json
{
  "success": true,
  "activeDatabase": "tenant_a_db",
  "windowDays": 30,
  "summary": {
    "totalEvents": 6,
    "byStatus": { "success": 3, "denied": 3, "failure": 0 },
    "topActions": [{ "action": "record.created", "count": 1 }],
    "recentDenied": []
  }
}
```
**Errors:** `400` invalid `days` value, `401` unauthenticated, `403` non-admin role or cross-tenant token.

#### Recorded Audit Events
| Action | Status | Trigger |
| ------ | ------ | ------- |
| `record.created` | `success` | `POST /api/tenant/records` succeeds |
| `record.updated` | `success` | `PATCH /api/tenant/records/:id` succeeds |
| `record.deleted` | `success` | `DELETE /api/tenant/records/:id` succeeds |
| `record.update_denied` | `denied` | Non-owner `member` attempts `PATCH` |
| `record.delete_denied` | `denied` | Non-owner `member` attempts `DELETE` |
| `auth.cross_tenant_denied` | `denied` | Token minted for Tenant A used on Tenant B (stored in Tenant B DB) |
| `auth.token_expired` | `denied` | Expired Bearer JWT presented |
| `auth.token_invalid` | `denied` | Malformed or tampered Bearer JWT presented |

---

### 7. Other Mounted Routes in `backend/server.js`
- **`/api/auth`** — Mounted from `routes/authRoutes.js` (rate-limited with `authLimiter`).
- **`/api/admin/tenants`** — Mounted from `routes/adminTenantRoutes.js`.
- **`/api/projects`** — Mounted from `routes/projectRoutes.js`.

Refer to each route file directly for teammate-owned request/response payloads.

---

## Global Error Format
- **`400 Bad Request`:** Malformed JSON payload or failed validation.
- **`401 Unauthorized`:** Missing, expired, or invalid JWT.
- **`403 Forbidden`:** Cross-tenant token mismatch, suspended tenant, or insufficient role/ownership.
- **`404 Not Found`:** Unknown route (`Route not found: GET /api/...`) or missing resource.
- **`409 Conflict`:** MongoDB duplicate key (`code: 11000`).
- **`429 Too Many Requests`:** `{ "success": false, "message": "...", "retryAfterSeconds": 900 }`.
- **`500 Internal Server Error`:** Generic message in production; stack trace included only when `NODE_ENV=development`.