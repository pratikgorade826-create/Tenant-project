# TenantOS — Week 3 Backend Verification & Demo Checklist (Days 13–18)

## Week 3 Backend Deliverables (`avnish` branch)
- **Day 13:** `backend/utils/auditLogger.js` (per-tenant `AuditLog` factory + fail-safe `logAuditEvent`), `backend/routes/tenantAuditRoutes.js` (admin-only `GET /api/tenant/audit-logs`), mounted in `backend/server.js`
- **Day 14:** `backend/routes/tenantRecordRoutes.js` (`GET /:id`, `PATCH /:id`, `?category=&search=` filters, record audit events), `backend/middleware/requireTenantAuth.js` (fire-and-forget audit logging for cross-tenant, expired, and invalid JWTs)
- **Day 15:** `GET /api/tenant/audit-logs/summary` (`$facet` aggregation with `?days=1..365|all`), `backend/tests/week3Audit.test.js`
- **Day 16:** `backend/middleware/securityHeaders.js` (defensive headers + `X-Request-Id` tracing), `backend/middleware/rateLimiter.js` (per-IP/per-normalized-host fixed window limits), wired into `backend/server.js`
- **Day 17:** `backend/tests/securityHardening.test.js`, updated `backend/API_DOCS.md` (Weeks 1–3 complete contract)
- **Day 18:** `backend/utils/csvHelper.js` (formula-injection-safe RFC 4180 CSV serializer), `GET /api/tenant/audit-logs/export` (`text/csv`, max `1000` rows, `audit.exported` logging), `backend/WEEK3_CHECKLIST.md`

## Audit Events Verified
- `record.created` (`success`), `record.updated` (`success`), `record.deleted` (`success`)
- `record.update_denied` (`denied`), `record.delete_denied` (`denied`)
- `auth.cross_tenant_denied` (`denied` — stored inside target tenant's DB)
- `auth.token_expired` (`denied`), `auth.token_invalid` (`denied`)
- `audit.exported` (`success`)

## Security Headers & Rate Limits
- Headers: `X-Request-Id`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `X-XSS-Protection: 0`, `Permissions-Policy`, HSTS in `NODE_ENV=production`, `X-Powered-By` removed
- Limits: `/api/*` (`RATE_LIMIT_API_MAX`, default `300` / 15 min) and `/api/auth/*` (`RATE_LIMIT_AUTH_MAX`, default `60` / 15 min); `/health` exempt

## How to Run All Backend Checks
1. **Offline unit tests:**
   ```powershell
   node backend/tests/tenantResolver.test.js
   node backend/tests/tenantSecurity.test.js
   node backend/tests/securityHardening.test.js
   ```
2. **Live E2E tests (with MongoDB running and `node server.js` started inside `backend/`):**
   ```powershell
   node backend/tests/week2E2E.test.js
   node backend/tests/week3Audit.test.js
   node backend/tests/week4ExportAndHealth.test.js
   ```