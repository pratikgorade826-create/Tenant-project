const test = require('node:test');
const assert = require('node:assert/strict');
const Tenant = require('../models/Tenant');
<<<<<<< HEAD
const { createTenant } = require('../controllers/tenantController');
=======
const { getAllTenants } = require('../controllers/tenantController');

const SAMPLE_TENANTS = [
    {
        tenantId: 'T001',
        companyName: 'ABC Ltd.',
        subdomain: 'company-a',
        dbName: 'tenant_a_db',
        status: 'active'
    },
    {
        tenantId: 'T002',
        companyName: 'XYZ Pvt. Ltd.',
        subdomain: 'company-b',
        dbName: 'tenant_b_db',
        status: 'suspended'
    }
];
>>>>>>> origin/pratik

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

<<<<<<< HEAD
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
=======
function filterSampleTenants(filter) {
    return SAMPLE_TENANTS.filter((tenant) => {
        if (filter.status && tenant.status !== filter.status) {
            return false;
        }
        if (Array.isArray(filter.$or)) {
            return filter.$or.some((clause) =>
                Object.entries(clause).some(([key, regex]) => regex.test(tenant[key]))
            );
        }
        return true;
    });
}

async function withMockedFind(mockFind, fn) {
    const originalFind = Tenant.find;
    Tenant.find = mockFind;
    try {
        await fn();
    } finally {
        Tenant.find = originalFind;
    }
}

test('GET all tenants without filters', async () => {
    let capturedFilter;
    await withMockedFind(
        async (filter) => {
            capturedFilter = filter;
            return filterSampleTenants(filter);
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: {} }, res);

            assert.deepEqual(capturedFilter, {});
            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.body, {
                success: true,
                message: 'Tenants fetched successfully',
                tenants: SAMPLE_TENANTS
            });
        }
    );
});

test('GET tenants with status=active', async () => {
    let capturedFilter;
    await withMockedFind(
        async (filter) => {
            capturedFilter = filter;
            return filterSampleTenants(filter);
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: { status: 'active' } }, res);

            assert.deepEqual(capturedFilter, { status: 'active' });
            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.body.tenants, [SAMPLE_TENANTS[0]]);
        }
    );
});

test('GET tenants with status=suspended', async () => {
    let capturedFilter;
    await withMockedFind(
        async (filter) => {
            capturedFilter = filter;
            return filterSampleTenants(filter);
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: { status: 'suspended' } }, res);

            assert.deepEqual(capturedFilter, { status: 'suspended' });
            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.body.tenants, [SAMPLE_TENANTS[1]]);
        }
    );
});

test('Invalid status returns HTTP 400', async () => {
    let findCalled = false;
    await withMockedFind(
        async () => {
            findCalled = true;
            return [];
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: { status: 'pending' } }, res);

            assert.equal(findCalled, false);
            assert.equal(res.statusCode, 400);
            assert.deepEqual(res.body, {
                success: false,
                message: 'Invalid status filter. Allowed values are active and suspended'
            });
        }
    );
});

test('Search by company name', async () => {
    let capturedFilter;
    await withMockedFind(
        async (filter) => {
            capturedFilter = filter;
            return filterSampleTenants(filter);
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: { search: 'abc' } }, res);

            assert.equal(res.statusCode, 200);
            assert.equal(Array.isArray(capturedFilter.$or), true);
            assert.deepEqual(res.body.tenants, [SAMPLE_TENANTS[0]]);

            // Verify special regex characters in search are escaped safely
            const specialRes = createMockResponse();
            await getAllTenants({ query: { search: 'ABC.' } }, specialRes);
            assert.equal(specialRes.statusCode, 200);
            assert.deepEqual(specialRes.body.tenants, []);
        }
    );
});

test('Search by subdomain', async () => {
    await withMockedFind(
        async (filter) => filterSampleTenants(filter),
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: { search: 'company-b' } }, res);

            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.body.tenants, [SAMPLE_TENANTS[1]]);
        }
    );
});

test('Search combined with status', async () => {
    let capturedFilter;
    await withMockedFind(
        async (filter) => {
            capturedFilter = filter;
            return filterSampleTenants(filter);
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants(
                { query: { status: 'active', search: 'ABC' } },
                res
            );

            assert.equal(capturedFilter.status, 'active');
            assert.equal(Array.isArray(capturedFilter.$or), true);
            assert.equal(res.statusCode, 200);
            assert.deepEqual(res.body.tenants, [SAMPLE_TENANTS[0]]);
        }
    );
});

test('Database error returns HTTP 500', async () => {
    await withMockedFind(
        async () => {
            throw new Error('Database failure');
        },
        async () => {
            const res = createMockResponse();
            await getAllTenants({ query: {} }, res);

            assert.equal(res.statusCode, 500);
            assert.deepEqual(res.body, {
                success: false,
                message: 'Database failure'
            });
        }
    );
>>>>>>> origin/pratik
});
