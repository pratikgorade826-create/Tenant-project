# TenantOS Backend API Documentation (Weeks 1–2)

## Base URL Format
Local multi-tenant requests resolve the active tenant from the `Host` header:
- **Tenant A:** `http://company-a.localhost:5000`
- **Tenant B:** `http://company-b.localhost:5000`

## Security Middleware Chain
- **Public tenant branding:** `tenantResolver`
- **Public tenant-scoped DB routes (e.g., login/register):** `tenantDbChain` = `tenantResolver` -> `attachTenantDb`
- **Protected tenant routes:** `tenantAuthChain` = `tenantResolver` -> `attachTenantDb` -> `requireTenantAuth`

Protected endpoints require the header:
```text
Authorization: Bearer <tenant-scoped-jwt>
```
Each JWT embeds `userId`, `email`, `role`, `tenantId`, and `subdomain`. Using a token minted for one tenant against another tenant's subdomain returns `403 Forbidden`.

---

## Endpoints

### 1. Health Check
`GET /health`

**Response (`200 OK`):**
```json
{
  "status": "ok",
  "service": "TenantOS API"
}
```

---

### 2. Get Active Tenant Context & Branding (Public)
`GET /api/tenant/me`

Extracts the subdomain from `req.headers.host`, verifies the tenant in `tenantos_master`, and returns metadata and branding for the login screen.

**Success (`200 OK`) — `http://company-a.localhost:5000/api/tenant/me`:**
```json
{
  "success": true,
  "tenant": {
    "tenantId": "T001",
    "companyName": "ABC Ltd.",
    "subdomain": "company-a",
    "branding": {
      "primaryColor": "#2563eb",
      "logo": ""
    }
  }
}
```
*(Exact `tenantId` reflects the seeded record in `tenantos_master`.)*

**Errors:**
- `400 Bad Request` — Missing subdomain (`http://localhost:5000/api/tenant/me`)
- `403 Forbidden` — Tenant account is suspended
- `404 Not Found` — Unknown subdomain (`http://unknown.localhost:5000/api/tenant/me`)

---

### 3. Get Authenticated Session (Protected)
`GET /api/tenant/session`

Requires `Authorization: Bearer <jwt>`. Returns the verified user payload and active workspace context.

**Success (`200 OK`):**
```json
{
  "success": true,
  "user": {
    "userId": "dev-company-a",
    "email": "dev@company-a.local",
    "role": "admin",
    "tenantId": "T001",
    "subdomain": "company-a"
  },
  "tenant": {
    "tenantId": "T001",
    "companyName": "ABC Ltd.",
    "subdomain": "company-a",
    "dbName": "tenant_a_db",
    "branding": {
      "primaryColor": "#2563eb",
      "logo": ""
    }
  }
}
```

**Errors:**
- `401 Unauthorized` — Missing, malformed, expired, or invalid Bearer token
- `403 Forbidden` — Cross-tenant token mismatch

---

### 4. Get Tenant Dashboard Summary (Protected)
`GET /api/tenant/dashboard`

Requires `Authorization: Bearer <jwt>`. Confirms the isolated MongoDB database attached to `req.tenantDb` and lists its collections.

**Success (`200 OK`):**
```json
{
  "success": true,
  "workspace": {
    "tenantId": "T001",
    "companyName": "ABC Ltd.",
    "subdomain": "company-a",
    "activeDatabase": "tenant_a_db",
    "collectionCount": 1,
    "collections": ["workspacerecords"]
  },
  "user": {
    "userId": "dev-company-a",
    "email": "dev@company-a.local",
    "role": "admin"
  },
  "timestamp": "2026-12-21T14:30:00.000Z"
}
```

---

### 5. Isolated Workspace Records CRUD (Protected)
All records are stored strictly inside the active tenant's physical MongoDB database (`tenant_a_db`, `tenant_b_db`, etc.) via `req.tenantDb`.

#### List Records — `GET /api/tenant/records`
**Success (`200 OK`):**
```json
{
  "success": true,
  "activeDatabase": "tenant_a_db",
  "count": 1,
  "records": [
    {
      "_id": "676000000000000000000001",
      "title": "Q4 Onboarding Checklist",
      "description": "Stored in tenant_a_db only",
      "category": "ops",
      "tenantId": "T001",
      "createdBy": "dev-company-a",
      "createdByEmail": "dev@company-a.local"
    }
  ]
}
```

#### Create Record — `POST /api/tenant/records`
**Request Body:**
```json
{
  "title": "Q4 Onboarding Checklist",
  "description": "Stored in tenant_a_db only",
  "category": "ops"
}
```
**Success (`201 Created`):** Returns `{ success: true, activeDatabase, record }`.  
**Error (`400 Bad Request`):** Returned if `title` is missing or blank.

#### Delete Record — `DELETE /api/tenant/records/:id`
Only an `admin` user or the record's original `createdBy` user can delete a record.

**Success (`200 OK`):**
```json
{
  "success": true,
  "message": "Record deleted",
  "deletedId": "676000000000000000000001",
  "activeDatabase": "tenant_a_db"
}
```
**Errors:**
- `400 Bad Request` — Invalid MongoDB ObjectId format
- `403 Forbidden` — Requester is neither `admin` nor the creator (or cross-tenant token)
- `404 Not Found` — Record not found in the active workspace DB

---

### 6. Other Mounted / Pending Routes
- **`/api/admin/tenants`** — Mounted from `routes/adminTenantRoutes.js` (tenant registration/listing in `tenantos_master`).
- **`/api/auth`** — Reserved in `server.js` (commented out until `routes/authRoutes.js` is merged).

---

## Global Error Format
Unhandled routes and server errors return JSON from `middleware/errorHandler.js`:
- **Unknown Route (`404 Not Found`):**
  ```json
  { "success": false, "message": "Route not found: GET /api/unknown" }
  ```
- **Malformed JSON Body (`400 Bad Request`):**
  ```json
  { "success": false, "message": "Invalid JSON payload in request body" }
  ```
- **Duplicate Key (`409 Conflict`):** Returned for MongoDB error code `11000`.
- **Unexpected Error (`500 Internal Server Error`):** Includes stack trace only when `NODE_ENV=development`.