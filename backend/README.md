# TenantOS Backend

## Admin Tenant API

### Create Tenant

POST /api/admin/tenants

Used to register a new tenant.

### Get All Tenants

GET /api/admin/tenants

Returns the list of registered tenants.

### Duplicate Tenant Protection

The tenant creation API checks for duplicate tenant IDs
and subdomains.

- 201 Created: Tenant created successfully.
- 409 Conflict: Tenant ID or subdomain already exists.
- 500 Internal Server Error: Unexpected server error.

### Tenant Admin API – Filtering and Search

GET /api/admin/tenants

#### Query Parameters

| Parameter | Description | Example |
|---|---|---|
| status | Filter by tenant status (`active` or `suspended`) | ?status=active |
| search | Search company name or subdomain (case-insensitive) | ?search=ABC |

#### Examples

GET /api/admin/tenants?status=active

GET /api/admin/tenants?search=company-a

GET /api/admin/tenants?status=active&search=ABC

Invalid status values return HTTP 400.

## MongoDB Connection

TenantOS uses MongoDB with Mongoose.

Configure the MongoDB connection using
the MONGO_URI variable in the .env file.

Example:

MONGO_URI=mongodb://127.0.0.1:27017/tenantos_master

## Database Seeding

To insert the initial tenant records:

1. Navigate to the backend folder.
2. Install dependencies using npm install.
3. Configure the .env file.
4. Run:

node seed.js

This executes the tenant seed script.

## Multi-Tenant Database Architecture

TenantOS uses a separate MongoDB database for each tenant to provide physical database isolation.

### Architecture

1. The master database (`tenantos_master`) stores tenant registration details.
2. Each tenant has a separate database.
3. `tenant_a_db` stores Company A data.
4. `tenant_b_db` stores Company B data.
5. `tenantDbManager.js` manages tenant database connections.
6. Tenant-specific models are created using the tenant connection.

### Database Connection Management

The `getTenantDb()` function:
- Accepts a tenant database name.
- Creates a MongoDB connection.
- Caches connections using a Map.
- Uses `MONGO_BASE_URI` from the environment.
- Configures `maxPoolSize: 10`.

### Seed Commands

Run the seed script from the project root:

```bash
node backend/seed.js
```

The seed script provisions sample tenant data, admin users, and project items.

### Database Isolation Test

Run:

```bash
node backend/tests/tenantDbIsolation.test.js
```

The test creates a project item in Company A's database and verifies that the same record cannot be accessed from Company B's database.

### Sample Tenant Databases

| Company | Database |
|---|---|
| ABC Ltd. | tenant_a_db |
| XYZ Pvt. Ltd. | tenant_b_db |