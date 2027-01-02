# TenantOS Backend — Release Notes (`v1.0.0`)

**Release Tier:** Multi-Tenant SaaS MVP / Capstone & Private Beta Ready  
**Branch Strategy:** Parallel feature branches merged nightly into `main` (24-day build cycle)

## Highlights (Weeks 1–4)

### Week 1 — Tenant Resolution Foundation
- Wildcard subdomain parser (`resolveSubdomain.js`) with port stripping and root/`www` rejection.
- Master DB lookup middleware (`tenantResolver.js`) with `400` / `403` (suspended) / `404` responses.
- Public tenant branding route (`GET /api/tenant/me`) and initial unit tests (`tenantResolver.test.js`).

### Week 2 — Physical Database Isolation & JWT Security
- Cached per-tenant Mongoose `useDb` connection manager (`tenantDbManager.js`) and `attachTenantDb.js`.
- Tenant-scoped JWT helper (`jwtHelper.js`), `requireTenantAuth.js` (`401`/`403` cross-tenant block), and `tenantGuard.js` (`tenantDbChain`, `tenantAuthChain`, `requireRole`).
- Protected `/api/tenant/session`, `/api/tenant/dashboard`, and isolated `/api/tenant/records` (`GET`, `POST`, `DELETE`).
- Centralized `404` and error handling (`errorHandler.js`), `tenantSecurity.test.js`, `week2E2E.test.js`, and `WEEK2_CHECKLIST.md`.

### Week 3 — Audit Logging, Full CRUD & Security Hardening
- Tenant-isolated append-only `AuditLog` model factory and fail-safe writer (`auditLogger.js`).
- Admin-only `GET /api/tenant/audit-logs` (paginated + filtered) and `GET /api/tenant/audit-logs/summary` (`$facet` aggregation).
- Expanded `/api/tenant/records` with `GET /:id`, `PATCH /:id`, regex-escaped `?category=&search=` filters, and audit hooks.
- Fire-and-forget auth audit logging in `requireTenantAuth.js` and `week3Audit.test.js`.
- Defensive headers + `X-Request-Id` tracing (`securityHeaders.js`), per-IP/per-normalized-host fixed-window rate limiting (`rateLimiter.js`), and `securityHardening.test.js`.
- Formula-injection-safe CSV utility (`csvHelper.js`), admin-only `GET /api/tenant/audit-logs/export`, and `WEEK3_CHECKLIST.md`.

### Week 4 — Production Ops, Packaging & Launch Tooling
- `GET /health/ready` MongoDB readiness probe, `uptimeSeconds` on `/health`, `TRUST_PROXY`, `1mb` JSON limit, CSV exposed CORS headers, `EADDRINUSE` handling, and graceful `SIGINT`/`SIGTERM` shutdown in `server.js`.
- `week4ExportAndHealth.test.js`, `Dockerfile` (non-root `node` user + healthcheck), `.dockerignore`, `.env.production.example`, `docker-compose.yml` (loopback-bound MongoDB 7 + graceful stop), and `DEPLOYMENT.md`.
- Unified test runner (`runAllTests.js`), static audit (`launchReadinessAudit.test.js`), live HTTP smoke checker (`smokeDeployCheck.js`), finalized `API_DOCS.md`, and `WEEK4_CHECKLIST.md`.

### Integrated Team Routes
- `backend/server.js` mounts teammate-owned `/api/auth` (`authRoutes.js`), `/api/admin/tenants` (`adminTenantRoutes.js`), and `/api/projects` (`projectRoutes.js`) alongside centralized `config/env.js` validation and multi-origin CORS.

## Known Limitations Before Public Commercial Launch
These items are intentionally out of scope for the `v1.0.0` MVP and are tracked as post-beta work:
- **Distributed rate limiting:** `rateLimiter.js` uses an in-memory `Map` (single instance only); replace with Redis before scaling horizontally.
- **Session hardening & account lifecycle:** Upgrade client-stored JWTs to `HttpOnly; Secure; SameSite` cookies with refresh tokens, plus password-reset, email-verification, and invite flows.
- **Infrastructure & ops:** Provision MongoDB Atlas with automated backups, wildcard DNS + TLS (`*.yourdomain.com`), production CORS origins, uptime/error monitoring, and CI pipelines.
- **Commercial SaaS:** Add self-serve workspace signup with reserved-subdomain blocking, subscription billing, data deletion workflows, and legal terms/privacy pages.

## Rollback
Redeploy the previous Docker image tag or check out the prior release tag in Git, then confirm `GET /health/ready` returns `200` (`database: "connected"`).