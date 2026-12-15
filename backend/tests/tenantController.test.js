const test = require('node:test');
const assert = require('node:assert/strict');
const Tenant = require('../models/Tenant');
const { createTenant } = require('../controllers/tenantController');

function createMockResponse() {
    return {
        statusCode: null,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        }
    };
}

test('createTenant returns 201 and created tenant on success', async () => {
    const originalCreate = Tenant.create;
    const req = {
        body: {
            tenantId: 'T001',
            companyName: 'ABC Ltd.',
            subdomain: 'company-a',
            dbName: 'tenant_a_db'
        }
    };
    const mockTenant = {
        _id: '650000000000000000000001',
        ...req.body,
        status: 'active'
    };

    Tenant.create = async (data) => {
        assert.deepEqual(data, req.body);
        return mockTenant;
    };

    try {
        const res = createMockResponse();
        await createTenant(req, res);

        assert.equal(res.statusCode, 201);
        assert.deepEqual(res.body, {
            success: true,
            message: 'Tenant created successfully',
            tenant: mockTenant
        });
    } finally {
        Tenant.create = originalCreate;
    }
});

test('createTenant returns 409 with field on duplicate-key error', async () => {
    const originalCreate = Tenant.create;
    const req = {
        body: {
            tenantId: 'T001',
            companyName: 'ABC Ltd.',
            subdomain: 'company-a',
            dbName: 'tenant_a_db'
        }
    };

    Tenant.create = async () => {
        const duplicateError = new Error('E11000 duplicate key error');
        duplicateError.code = 11000;
        duplicateError.keyPattern = { subdomain: 1 };
        throw duplicateError;
    };

    try {
        const res = createMockResponse();
        await createTenant(req, res);

        assert.equal(res.statusCode, 409);
        assert.deepEqual(res.body, {
            success: false,
            message: 'A tenant with this subdomain already exists',
            field: 'subdomain'
        });
    } finally {
        Tenant.create = originalCreate;
    }
});

test('createTenant returns 500 on unexpected server error', async () => {
    const originalCreate = Tenant.create;
    const req = {
        body: {
            tenantId: 'T001',
            companyName: 'ABC Ltd.',
            subdomain: 'company-a',
            dbName: 'tenant_a_db'
        }
    };

    Tenant.create = async () => {
        throw new Error('Database failure');
    };

    try {
        const res = createMockResponse();
        await createTenant(req, res);

        assert.equal(res.statusCode, 500);
        assert.deepEqual(res.body, {
            success: false,
            message: 'Database failure'
        });
    } finally {
        Tenant.create = originalCreate;
    }
});
