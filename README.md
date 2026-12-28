# Tenant-project

## Run TenantOS on Any Windows PC

TenantOS is a multi-tenant SaaS application built with React + Vite (`frontend/`), Node.js + Express (`backend/`), and MongoDB (one master database `tenantos_master` plus an isolated database per tenant).

### 1. Prerequisites

- **OS:** Windows (for `.\s.bat`, which uses `cmd.exe` and PowerShell). On macOS/Linux, start the servers manually (see Step 6).
- **Node.js (LTS)** and **npm** (`node -v` and `npm -v`)
- **MongoDB**: either a local MongoDB Community Server running on `127.0.0.1:27017` or a shared MongoDB / Atlas connection string
- **Google Chrome** *(optional)*: `.\s.bat` launches Chrome by default and falls back to the system default browser if Chrome is not installed.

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

Environment `.env` files are ignored by Git, so each PC needs its own configuration created from the templates (`.\s.bat` stops if either `.env` file is missing).

```powershell
copy backend\.env.example backend\.env
copy frontend\.env.example frontend\.env
```

Once `backend\.env` exists, `.\s.bat` automatically replaces the placeholder `JWT_SECRET=replace_with_a_strong_random_secret` (or a blank value) with a random 32-byte hex secret on startup. You can also set your own strong secret manually:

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

Before first login on a new local MongoDB instance, run the idempotent seed script from the project root (`.\s.bat` checks MongoDB reachability, but does **not** run the seed script automatically):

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

On **Windows**, run the launcher from PowerShell or CMD in the repository root:

```powershell
.\s.bat
```

What `.\s.bat` handles automatically:
- Verifies `node` and `npm` are available in `PATH`
- Installs missing `backend/node_modules` and `frontend/node_modules`
- Validates `backend\.env` and `frontend\.env` (and replaces the default placeholder `JWT_SECRET` with a random secret)
- Verifies MongoDB reachability using `MONGO_URI` (supports local `mongodb://` and remote `mongodb+srv://`)
- Starts backend (`5000`) and frontend (`5173`) silently with logs in `logs/` (skips launching duplicates if already running)
- Opens `http://localhost:5173/` in **Google Chrome** (checks standard install paths and Windows App Paths; falls back to the system default browser if Chrome is not installed)

On **macOS / Linux** (or to run manually without `.\s.bat`), start both servers in separate terminals:

```bash
npm --prefix backend start
npm --prefix frontend run dev
```

### 7. Default Demo Login Credentials & Sign Up

The login page includes one-click **Demo workspaces** cards for both accounts below, as well as a **Sign up** toggle (`POST /api/auth/register`) to create new `member` accounts inside an existing workspace (e.g. `company-a` or `company-b`).

| Company | Subdomain | Email | Password | Tenant Database |
|---|---|---|---|---|
| ABC Ltd. | `company-a` | `admin@companya.com` | `password123` | `tenant_a_db` |
| XYZ Pvt. Ltd. | `company-b` | `admin@companyb.com` | `password123` | `tenant_b_db` |

### 8. Running on Other Devices & Network Limitations

- **Another Windows PC (running locally):** Ensure the latest changes are pulled, copy `backend\.env.example` and `frontend\.env.example` to `.env`, start MongoDB (or set a shared `MONGO_URI`), run `node backend/seed.js` once for a fresh local DB, and run `.\s.bat`.
- **Accessing over Wi-Fi / LAN:** Multi-tenant login relies on `company-a.localhost` and `company-b.localhost`, which resolve locally on each machine. Another device on your network cannot sign in via `http://<your-lan-ip>:5173` without configuring CORS (`CORS_ORIGINS` / `FRONTEND_ORIGIN`) and a resolvable wildcard domain (or `hosts` entries).

### 9. Troubleshooting Login on Another PC

1. **"Tenant 'company-a' not found" (404) or "Invalid email or password" (401):**
   The new PC's MongoDB has not been initialized yet. Start MongoDB and run `node backend/seed.js`.
2. **Backend fails on startup with JWT or MongoDB error:**
   Ensure `backend\.env` exists, `JWT_SECRET` is not left as `replace_with_a_strong_random_secret`, and MongoDB is running (`net start MongoDB` in an elevated Administrator terminal) or `MONGO_URI` points to a reachable server.
3. **CORS or network error on login:**
   Confirm `VITE_API_URL` in `frontend\.env` matches the backend URL (default `http://localhost:5000/api`) and any custom frontend origin is listed in `FRONTEND_ORIGIN` / `CORS_ORIGINS` in `backend\.env`.
4. **Inspect startup logs:**
   Check `logs/backend.log` and `logs/frontend.log` in the repository root.
