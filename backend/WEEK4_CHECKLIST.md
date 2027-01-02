# TenantOS — Week 4 & v1.0.0 Final Sign-Off Checklist (Days 19–24)

## Week 4 Backend Deliverables (`avnish` branch)
- **Day 19:** `/health/ready`, `TRUST_PROXY`, `1mb` body limit, CSV CORS `exposedHeaders`, graceful `SIGINT`/`SIGTERM` shutdown (`backend/server.js`), `backend/tests/week4ExportAndHealth.test.js`
- **Day 20:** `backend/Dockerfile`, `backend/.dockerignore`, `backend/.env.production.example`
- **Day 21:** `backend/docker-compose.yml`, `backend/DEPLOYMENT.md`
- **Day 22:** `backend/tests/runAllTests.js`, `backend/tests/launchReadinessAudit.test.js`
- **Day 23:** Finalized `backend/API_DOCS.md`, `backend/RELEASE_NOTES.md`
- **Day 24:** `backend/WEEK4_CHECKLIST.md`, `backend/tests/smokeDeployCheck.js`

## 24-Day Backend Summary (`avnish`)
- **Week 1 (Days 1–6):** Server foundation, wildcard subdomain parser, Master DB tenant resolver, `/api/tenant/me`, unit tests, initial docs.
- **Week 2 (Days 7–12):** Cached `useDb` multi-DB isolation, tenant-scoped JWTs, cross-tenant `403` guard, `/session`, `/dashboard`, `/records` CRUD, global error handler, E2E test suite.
- **Week 3 (Days 13–18):** Per-tenant append-only audit logs + `$facet` summary + formula-safe CSV export, full record `GET/:id`/`PATCH/:id`/filtering, security headers + `X-Request-Id`, rate limiter, Week 3 test suites.
- **Week 4 (Days 19–24):** Readiness probe, graceful shutdown, container packaging, deployment runbook, unified test runner, static launch audit, deploy smoke checker, `v1.0.0` docs.

## Final Verification Suite
1. **Offline unit tests + static audit (no DB/server needed):**
   ```powershell
   node backend/tests/runAllTests.js
   node backend/tests/launchReadinessAudit.test.js
   ```
2. **Full live E2E suite (with MongoDB running and `node server.js` inside `backend/`):**
   ```powershell
   node backend/tests/runAllTests.js --e2e
   ```
3. **Live deployment smoke check (local or deployed URL):**
   ```powershell
   node backend/tests/smokeDeployCheck.js --url [http://127.0.0.1:5000](http://127.0.0.1:5000) --host company-a.localhost:5000
   ```
   For production HTTPS endpoints (omit `--host` if subdomain is already in `--url`):
   ```powershell
   node backend/tests/smokeDeployCheck.js --url [https://company-a.yourdomain.com](https://company-a.yourdomain.com) --prod
   ```

## Pre-Production Team Sign-Off
- [ ] All 4 personal branches merged cleanly into `main`
- [ ] `node backend/tests/runAllTests.js --e2e` passes against seeded `company-a` and `company-b`
- [ ] `launchReadinessAudit.test.js` reports `0 failure(s)` and any `[WARN]` lines are reviewed
- [ ] No demo seed scripts with weak passwords run against production MongoDB Atlas
- [ ] Production `JWT_SECRET`, `NODE_ENV=production`, `TRUST_PROXY=true`, and CORS origins configured on host
- [ ] Frontend login -> dashboard -> records CRUD -> admin audit export tested side-by-side on `company-a` and `company-b`
- [ ] `v1.0.0` annotated Git tag pushed on `main`