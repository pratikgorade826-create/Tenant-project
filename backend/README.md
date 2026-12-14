# TenantOS Backend

## Admin Tenant API

### Create Tenant

POST /api/admin/tenants

Used to register a new tenant.

### Get All Tenants

GET /api/admin/tenants

Returns the list of registered tenants.

## MongoDB Connection

TenantOS uses MongoDB with Mongoose.

Configure the MongoDB connection using
the MONGO_URI variable in the .env file.

Example:

MONGO_URI=mongodb://127.0.0.1:27017/tenantos_master