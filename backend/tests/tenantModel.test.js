const test = require("node:test");
const assert = require("node:assert/strict");
const Tenant = require("../models/Tenant");

test("Tenant should accept valid data", () => {
    const tenant = new Tenant({
        tenantId: "T001",
        companyName: "ABC Ltd.",
        subdomain: "company-a",
        dbName: "tenant_a_db"
    });

    assert.equal(tenant.validateSync(), undefined);
});

test("Tenant should reject missing tenantId", () => {
    const tenant = new Tenant({
        companyName: "ABC Ltd.",
        subdomain: "company-a",
        dbName: "tenant_a_db"
    });

    assert.ok(tenant.validateSync());
});

test("Tenant should reject invalid subdomain", () => {
    const tenant = new Tenant({
        tenantId: "T001",
        companyName: "ABC Ltd.",
        subdomain: "company@a",
        dbName: "tenant_a_db"
    });

    assert.ok(tenant.validateSync());
});

test("Tenant should use active as default status", () => {
    const tenant = new Tenant({
        tenantId: "T001",
        companyName: "ABC Ltd.",
        subdomain: "company-a",
        dbName: "tenant_a_db"
    });

    assert.equal(tenant.status, "active");
});
