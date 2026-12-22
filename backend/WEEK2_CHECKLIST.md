# TenantOS — Week 2 Backend Verification & Demo Checklist (Days 7–12)

## Middleware Security Chain
```text
Public Branding Route:   tenantResolver
Tenant-Scoped DB Routes: tenantResolver -> attachTenantDb
Protected API Routes:    tenantResolver -> attachTenantDb -> requireTenantAuth
```

## Week 2 Backend Deliverables (`avnish` branch)
- **Day 7:** `backend/utils/tenantDbManager.js` (cached `useDb`), `backend/middleware/attachTenantDb.js`
- **Day 8:** `backend/utils/jwtHelper.js` (tenant-scoped JWT sign/verify), `backend/middleware/requireTenantAuth.js` (`401`/`403` guards), enabled `adminTenantRoutes` in `server.js`
- **Day 9:** `backend/middleware/tenantGuard.js` (`tenantDbChain`, `tenantAuthChain`, `requireRole`), `backend/routes/tenantDashboardRoutes.js` (`/session`, `/dashboard`)
- **Day 10:** `backend/tests/tenantSecurity.test.js`, `backend/routes/tenantRecordRoutes.js` (`/api/tenant/records` GET/POST/DELETE with owner/admin RBAC)
- **Day 11:** `backend/middleware/errorHandler.js` (`notFoundHandler`, `globalErrorHandler`), updated `backend/API_DOCS.md`
- **Day 12:** `backend/tests/week2E2E.test.js` (automated end-to-end verification), `backend/WEEK2_CHECKLIST.md`

## How to Run All Backend Checks
1. **Unit tests (no running server or DB required):**
   ```powershell
   node backend/tests/tenantResolver.test.js
   node backend/tests/tenantSecurity.test.js
   ```
2. **End-to-end verification (with MongoDB running and `backend/.env` configured):**
   - Terminal 1: `cd backend && node server.js`
   - Terminal 2: `node backend/tests/week2E2E.test.js`

## MongoDB Compass Isolation Check
- `tenantos_master` — `tenants` collection (tenant registry & branding)
- `tenant_a_db` — `workspacerecords` collection (Company A data only)
- `tenant_b_db` — `workspacerecords` collection (Company B data only)

## Pending Integration Note
- `routes/authRoutes.js` remains commented out in `backend/server.js` until merged into `main`. Once merged, uncomment the two `authRoutes` lines and re-run `week2E2E.test.js`.