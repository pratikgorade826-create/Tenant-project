# TenantOS Backend API Documentation (Week 1)

## Base URL Format
Local multi-tenant requests resolve the active tenant from the `Host` header:
- **Tenant A:** `http://company-a.localhost:5000`
- **Tenant B:** `http://company-b.localhost:5000`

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