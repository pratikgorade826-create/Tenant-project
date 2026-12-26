# Tenant-project

## Run TenantOS on Any Windows PC

TenantOS is a multi-tenant SaaS application built with React + Vite (`frontend/`), Node.js + Express (`backend/`), and MongoDB (one master database `tenantos_master` plus an isolated database per tenant).

### 1. Prerequisites

- **Node.js (LTS)** and **npm** (`node -v` and `npm -v`)
- **MongoDB**: either a local MongoDB Community Server running on `127.0.0.1:27017` or a shared MongoDB / Atlas connection string

### 2. Fresh Repository Setup

```powershell
git clone <your-repo-url>
cd Tenant-project
```

Install dependencies (the launcher `./s.bat` also installs missing `node_modules` automatically):

```powershell
npm --prefix backend install
npm --prefix frontend install
```

### 3. Environment Configuration

Environment `.env` files are ignored by Git, so each PC needs its own configuration created from the templates.

```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Edit `backend\.env` and replace `JWT_SECRET` with a strong secret (the server and launcher reject the placeholder value):

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/tenantos_master
MONGO_BASE_URI=mongodb://127.0.0.1:27017
JWT_SECRET=your_strong_random_secret_here
JWT_EXPIRES_IN=1d
FRONTEND_ORIGIN=http://localhost:5173
CORS_ORIGINS=http://localhost:5173
```

- **Local MongoDB on each PC:** Keep the default `127.0.0.1:27017` URIs and run the database seed script (Step 4) on that PC.
- **Shared MongoDB across PCs:** Set `MONGO_URI` (and optionally `MONGO_BASE_URI`) on both PCs to the same MongoDB host/cluster. If `MONGO_BASE_URI` is omitted, TenantOS derives tenant database URIs from `MONGO_URI`.

Verify `frontend\.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 4. Database Initialization (Safe & Non-Destructive)

Before first login on a new local MongoDB instance, run the idempotent seed script from the project root:

```powershell
node backend/seed.js
```

This safely ensures the following records exist without deleting existing users or projects:
- Master database (`tenantos_master` -> `tenants` collection): `company-a` (`T001`, `tenant_a_db`) and `company-b` (`T002`, `tenant_b_db`)
- Tenant A database (`tenant_a_db`): initial admin user (`admin@companya.com`) and sample projects
- Tenant B database (`tenant_b_db`): initial admin user (`admin@companyb.com`) and sample projects

### 5. Provisioning Additional Tenants & Admins

Registering a new tenant via `POST /api/admin/tenants` creates the tenant entry in `tenantos_master` and automatically provisions an initial admin account (`admin@<subdomain>.com` / `password123`, stored as a `bcryptjs` hash) inside that tenant's isolated database.

### 6. Start the Application

From PowerShell or Git Bash in the repository root:

```powershell
.\s.bat
```

The launcher checks Node/npm, installs missing dependencies, validates `backend/.env` and `frontend/.env`, verifies MongoDB connectivity, starts backend (`5000`) and frontend (`5173`) silently with logs in `logs/`, and opens `http://localhost:5173/` in your default browser.

### 7. Default Development Login Credentials

| Company | Subdomain | Email | Password | Tenant Database |
|---|---|---|---|---|
| ABC Ltd. | `company-a` | `admin@companya.com` | `password123` | `tenant_a_db` |
| XYZ Pvt. Ltd. | `company-b` | `admin@companyb.com` | `password123` | `tenant_b_db` |

### 8. Troubleshooting Login on Another PC

1. **"Tenant 'company-a' not found" (404) or "Invalid email or password" (401):**
   The new PC's MongoDB has not been initialized yet. Start MongoDB and run `node backend/seed.js`.
2. **Backend fails on startup with JWT or MongoDB error:**
   Ensure `backend/.env` exists, `JWT_SECRET` is not left as `replace_with_a_strong_random_secret`, and MongoDB is running (`net start MongoDB` in an elevated Administrator terminal) or `MONGO_URI` points to a reachable server.
3. **CORS or network error on login:**
   Confirm `VITE_API_URL` in `frontend/.env` matches the backend URL (default `http://localhost:5000/api`) and any custom frontend origin is listed in `FRONTEND_ORIGIN` / `CORS_ORIGINS` in `backend/.env`.
4. **Inspect startup logs:**
   Check `logs/backend.log` and `logs/frontend.log` in the repository root.
