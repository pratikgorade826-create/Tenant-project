# TenantOS Backend API Documentation — v1.0.0 (Weeks 1–4)

## Base URL Format
Local multi-tenant requests resolve the active tenant from the `Host` header:
- **Tenant A:** `http://company-a.localhost:5000`
- **Tenant B:** `http://company-b.localhost:5000`
- **Production:** `https://<tenant-subdomain>.<your-domain>`

## Security Middleware & Request Limits
- **Global (all requests):** `securityHeaders` -> `requestContext` (`X-Request-Id`) -> CORS (`credentials: true`) -> `express.json({ limit: '1mb' })`
- **Reverse Proxy:** Set `TRUST_PROXY=true` behind Nginx, Cloudflare, Render, or Railway so rate limiting uses the real client IP (`app.set('trust proxy', 1)`).
- **Rate Limits (per `IP + normalized host`, 15-minute fixed window):**
  - `/api/*`: `300` requests (`RATE_LIMIT_API_MAX` env override)
  - `/api/auth/*`: `60` requests (`RATE_LIMIT_AUTH_MAX` env override)
  - `/health` and `/health/ready`: exempt from rate limiting
- **Middleware Chains:**
  - Public tenant branding: `tenantResolver`
  - Public tenant-scoped DB routes: `tenantDbChain` = `tenantResolver` -> `attachTenantDb`
  - Protected tenant routes: `tenantAuthChain` = `tenantResolver` -> `attachTenantDb` -> `requireTenantAuth`
  - Admin-only routes: `tenantAuthChain` -> `requireRole('admin')`

Protected endpoints require:
```text
Authorization: Bearer <tenant-scoped-jwt>
```
Using a token issued for one tenant against another tenant's subdomain returns `403 Forbidden` and logs `auth.cross_tenant_denied` inside the target tenant's isolated database.

## Response, Tracing & CORS Exposed Headers
All responses include:
- `X-Request-Id` (reuses safe incoming 8–64 char IDs or generates a UUID)
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-XSS-Protection: 0`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- `Strict-Transport-Security` (sent when `NODE_ENV=production`)
- `X-Powered-By` is disabled/removed

CORS `exposedHeaders` includes:
- `X-Request-Id`
- `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`, `Retry-After`
- `Content-Disposition`, `X-Export-Row-Count`

---

## Endpoints

### 1. Health & Readiness Probes
- **`GET /health`** — Liveness probe (`200 OK`):
  ```json
  { "status": "ok", "service": "TenantOS API", "uptimeSeconds": 124 }
  ```
- **`GET /health/ready`** — Readiness probe pinging Master MongoDB (`admin().ping()`):
  - `200 OK`: `{ "status": "ready", "service": "TenantOS API", "database": "connected" }`
  - `503 Service Unavailable`: `{ "status": "not_ready", "service": "TenantOS API", "database": "disconnected" | "unreachable" }`

---

### 2. Tenant Context & Branding (Public)
`GET /api/tenant/me`

Returns `tenantId`, `companyName`, `subdomain`, and `branding` (`primaryColor`, `logo`).  
**Errors:** `400` missing subdomain, `403` suspended tenant, `404` unknown subdomain.

---

### 3. Authenticated Session (Protected)
`GET /api/tenant/session`

Returns the verified `user` payload and active `tenant` context including `dbName` and `branding`.  
**Errors:** `401` missing/malformed/expired/invalid JWT, `403` cross-tenant token mismatch.

---

### 4. Tenant Dashboard Summary (Protected)
`GET /api/tenant/dashboard`

Confirms the isolated MongoDB handle attached to `req.tenantDb` and returns `activeDatabase`, `collectionCount`, `collections`, `user`, and `timestamp`.

---

### 5. Isolated Workspace Records CRUD (Protected)
All records live inside the active tenant's physical MongoDB database (`tenant_a_db`, `tenant_b_db`, etc.).

- **`GET /api/tenant/records`** — Optional `?category=&search=` (regex-escaped case-insensitive match on `title`/`description`). Returns `{ success, activeDatabase, count, records }`.
- **`GET /api/tenant/records/:id`** — Returns single record (`400` invalid ObjectId, `404` not found).
- **`POST /api/tenant/records`** — Body: `{ title (1–120 chars, required), description (<=500 chars), category }`. Returns `201 Created` and logs `record.created`.
- **`PATCH /api/tenant/records/:id`** — Admin or creator only. Updates at least one of `title`, `description`, `category`. Returns `200 OK` (`record.updated`) or `403 Forbidden` (`record.update_denied`).
- **`DELETE /api/tenant/records/:id`** — Admin or creator only. Returns `200 OK` (`record.deleted`) or `403 Forbidden` (`record.delete_denied`).

---

### 6. Tenant Audit Logs (Admin-Only, Read-Only)
Stored inside the active tenant's isolated `auditlogs` collection (append-only; no public `POST`/`DELETE`).

#### List Logs — `GET /api/tenant/audit-logs`
Optional query params: `page` (default `1`), `limit` (default `20`, max `100`), `action`, `status` (`success` | `denied` | `failure`), `actorEmail`.  
Returns `{ success, activeDatabase, pagination: { page, limit, total, totalPages }, logs }`.

#### Summary Stats — `GET /api/tenant/audit-logs/summary`
Optional query param: `days` (`1`–`365`, default `30`, or `all`).  
Returns `{ success, activeDatabase, windowDays, summary: { totalEvents, byStatus, topActions, recentDenied } }`.

#### CSV Export — `GET /api/tenant/audit-logs/export`
Optional query params: `days` (`1`–`365`, default `30`, or `all`), `limit` (`1`–`1000`, default `500`), `action`, `status`, `actorEmail`.  
- Response: `text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="audit-logs-<subdomain>-<YYYY-MM-DD>.csv"`, `Cache-Control: no-store`, `X-Export-Row-Count`.
- Spreadsheet formula injection (`=`, `+`, `-`, `@`, tab, CR, whitespace-padded triggers) is neutralized with a leading apostrophe before RFC 4180 quoting.
- Logs `audit.exported` (`success`) inside the active tenant's DB.

#### Recorded Audit Actions
| Action | Status | Trigger |
| ------ | ------ | ------- |
| `record.created` | `success` | `POST /api/tenant/records` succeeds |
| `record.updated` | `success` | `PATCH /api/tenant/records/:id` succeeds |
| `record.deleted` | `success` | `DELETE /api/tenant/records/:id` succeeds |
| `record.update_denied` | `denied` | Non-owner `member` attempts `PATCH` |
| `record.delete_denied` | `denied` | Non-owner `member` attempts `DELETE` |
| `auth.cross_tenant_denied` | `denied` | Cross-tenant token blocked (stored in target tenant DB) |
| `auth.token_expired` | `denied` | Expired Bearer JWT presented |
| `auth.token_invalid` | `denied` | Malformed or tampered Bearer JWT presented |
| `audit.exported` | `success` | Admin downloads CSV via `/audit-logs/export` |

---

### 7. Other Mounted Routes in `backend/server.js`
- **`/api/auth`** — Mounted from `routes/authRoutes.js` (rate-limited with `authLimiter`).
- **`/api/admin/tenants`** — Mounted from `routes/adminTenantRoutes.js`.
- **`/api/projects`** — Mounted from `routes/projectRoutes.js`.

---

## Global Error Format
- `400 Bad Request` — Malformed JSON payload, failed validation, or invalid ObjectId/query param.
- `401 Unauthorized` — Missing, expired, or invalid JWT.
- `403 Forbidden` — Cross-tenant token mismatch, suspended tenant, or insufficient role/ownership.
- `404 Not Found` — Unknown route or missing record.
- `409 Conflict` — MongoDB duplicate key (`code: 11000`).
- `429 Too Many Requests` — `{ "success": false, "message": "...", "retryAfterSeconds": 900 }`.
- `500 Internal Server Error` — Generic message in production; stack trace only when `NODE_ENV=development`.
- `503 Service Unavailable` — Returned by `/health/ready` when MongoDB is disconnected/unreachable.

---

## Verification & Deployment References
- Run offline unit tests: `node backend/tests/runAllTests.js`
- Run unit + live E2E tests: `node backend/tests/runAllTests.js --e2e`
- Run static launch audit: `node backend/tests/launchReadinessAudit.test.js`
- Run live deploy smoke check: `node backend/tests/smokeDeployCheck.js --url http://127.0.0.1:5000 --host company-a.localhost:5000`
- See `backend/DEPLOYMENT.md` for Docker Compose / Atlas deployment and `backend/RELEASE_NOTES.md` for `v1.0.0` notes.