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