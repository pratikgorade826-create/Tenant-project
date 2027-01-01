# TenantOS Backend Deployment Guide

## 1. Required Environment Variables
Copy `backend/.env.production.example` to your host's environment panel (or a local untracked `.env.production` file):

- `NODE_ENV=production` — enables HSTS in `securityHeaders.js` and hides stack traces in `errorHandler.js`
- `PORT=5000`
- `MONGO_URI` — MongoDB Atlas SRV string (or managed replica set) pointing to `tenantos_master`
- `JWT_SECRET` — strong random secret; generate one with:
  ```powershell
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `JWT_EXPIRES_IN=1d`
- `BASE_DOMAIN` — root domain serving wildcard subdomains (e.g., `yourdomain.com`)
- `TRUST_PROXY=true` — enable behind Nginx, Cloudflare, Render, or Railway so `rateLimiter.js` tracks real client IPs
- `RATE_LIMIT_API_MAX` (default `300`) and `RATE_LIMIT_AUTH_MAX` (default `60`)
- **Allowed CORS Origins:** Check `backend/config/env.js` (`getAllowedOrigins()`) for the exact variable name and add every production frontend origin (localhost regexes only match dev ports `5173`/`4173`).

> Never commit `.env`, `.env.production`, or live credentials. Never run demo seed scripts with weak passwords against production databases.

## 2. Option A — Local / VPS via Docker Compose
From the repo root (`D:\tenant-project\Tenant-project>` or your server repo directory):

```powershell
docker compose -f backend/docker-compose.yml --env-file backend/.env config
docker compose -f backend/docker-compose.yml --env-file backend/.env up --build -d
docker compose -f backend/docker-compose.yml ps
docker compose -f backend/docker-compose.yml logs -f api
```

- When connecting the containerized API to MongoDB Atlas instead of the bundled `mongo` service, pass `MONGO_DOCKER_URI="mongodb+srv://..."`.
- Stop cleanly (triggers `SIGTERM` graceful shutdown inside `server.js`):
  ```powershell
  docker compose -f backend/docker-compose.yml down
  ```

## 3. Option B — Managed Host (Render / Railway + MongoDB Atlas)
1. **MongoDB Atlas:** Create a cluster, restrict IP access (or configure VPC peering), create a least-privilege database user, and enable automated backups.
2. **Service Build:** Set Root Directory to `backend`, build using `backend/Dockerfile` (or `npm ci --omit=dev` + `node server.js`).
3. **Health Checks:**
   - Liveness: `GET /health` -> `200` (`status: "ok"`)
   - Readiness: `GET /health/ready` -> `200` (`status: "ready"`, `database: "connected"`) or `503` when DB is unreachable
4. **Wildcard Subdomains & TLS:** Configure wildcard DNS (`*.yourdomain.com`) and wildcard HTTPS/TLS before pointing live traffic at tenant subdomains.
5. **CSV Audit Export:** `GET /api/tenant/audit-logs/export` returns `text/csv` with `Cache-Control: no-store` and requires `admin` role + matching tenant JWT.

## 4. Post-Deploy Smoke Checks
Replace `<api-url>` and `<tenant-host>` with your deployed values:

```powershell
curl.exe -I https://<api-url>/health
curl.exe -i https://<api-url>/health/ready
curl.exe -i -H "Host: <tenant-host>" https://<api-url>/api/tenant/me
```

Confirm:
- `X-Powered-By` is absent.
- `X-Request-Id`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Strict-Transport-Security` appear in production responses.
- `X-RateLimit-Limit` and `X-RateLimit-Remaining` appear on `/api/*` routes.

## 5. Pre-Commercial Launch Notes
- `rateLimiter.js` uses an in-memory `Map` (single-instance only); swap in Redis before scaling horizontally across multiple backend replicas.
- If migrating beyond MVP auth, consider `HttpOnly; Secure; SameSite` cookies with refresh tokens and password-reset / email-verification flows.
- Roll back failed deploys by redeploying the previous container image tag or git release tag (e.g., `v1.0.0`).