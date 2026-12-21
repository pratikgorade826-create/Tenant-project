const assert = require('assert');
const jwt = require('jsonwebtoken');
const { signTenantToken, verifyTenantToken } = require('../utils/jwtHelper');
const requireTenantAuth = require('../middleware/requireTenantAuth');
const attachTenantDb = require('../middleware/attachTenantDb');
const { getTenantDb } = require('../utils/tenantDbManager');
const { tenantDbChain, tenantAuthChain, requireRole } = require('../middleware/tenantGuard');

process.env.JWT_SECRET = 'unit-test-secret-key-tenantos';
process.env.JWT_EXPIRES_IN = '1h';

// Helper to capture status code and JSON body from middleware
const createMockRes = () => {
    const res = {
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
    return res;
};

// 1. Guard chain composition checks
assert.strictEqual(tenantDbChain.length, 2, 'tenantDbChain should have 2 middlewares');
assert.strictEqual(tenantAuthChain.length, 3, 'tenantAuthChain should have 3 middlewares');

// 2. JWT sign & verify checks
const companyAToken = signTenantToken({
    userId: 'user-101',
    email: 'admin@company-a.local',
    role: 'admin',
    tenantId: 'T001',
    subdomain: 'COMPANY-A'
});
const decoded = verifyTenantToken(companyAToken);
assert.strictEqual(decoded.tenantId, 'T001');
assert.strictEqual(decoded.subdomain, 'company-a', 'subdomain should be normalized to lowercase');
assert.throws(
    () => signTenantToken({ userId: 'user-101', tenantId: 'T001' }),
    /required/i,
    'signTenantToken should fail when subdomain is missing'
);

// 3. requireTenantAuth: valid same-tenant token passes
{
    const req = {
        headers: { authorization: `Bearer ${companyAToken}` },
        tenant: { tenantId: 'T001', subdomain: 'company-a' }
    };
    const res = createMockRes();
    let nextCalled = false;
    requireTenantAuth(req, res, () => {
        nextCalled = true;
    });
    assert.strictEqual(nextCalled, true, 'Same-tenant valid token should call next()');
    assert.strictEqual(req.user.userId, 'user-101');
    assert.strictEqual(req.user.role, 'admin');
}

// 4. requireTenantAuth: cross-tenant token blocked with 403
{
    const req = {
        headers: { authorization: `Bearer ${companyAToken}` },
        tenant: { tenantId: 'T002', subdomain: 'company-b' }
    };
    const res = createMockRes();
    let nextCalled = false;
    requireTenantAuth(req, res, () => {
        nextCalled = true;
    });
    assert.strictEqual(nextCalled, false);
    assert.strictEqual(res.statusCode, 403);
}

// 5. requireTenantAuth: missing & malformed headers rejected with 401
{
    const resMissing = createMockRes();
    requireTenantAuth({ headers: {}, tenant: { tenantId: 'T001', subdomain: 'company-a' } }, resMissing, () => { });
    assert.strictEqual(resMissing.statusCode, 401);

    const resMalformed = createMockRes();
    requireTenantAuth(
        { headers: { authorization: 'Basic abc123' }, tenant: { tenantId: 'T001', subdomain: 'company-a' } },
        resMalformed,
        () => { }
    );
    assert.strictEqual(resMalformed.statusCode, 401);
}

// 6. requireTenantAuth: expired & invalid tokens rejected with 401
{
    const expiredToken = jwt.sign(
        { userId: 'u1', tenantId: 'T001', subdomain: 'company-a', role: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: -10 }
    );
    const resExpired = createMockRes();
    requireTenantAuth(
        { headers: { authorization: `Bearer ${expiredToken}` }, tenant: { tenantId: 'T001', subdomain: 'company-a' } },
        resExpired,
        () => { }
    );
    assert.strictEqual(resExpired.statusCode, 401);

    const resInvalid = createMockRes();
    requireTenantAuth(
        { headers: { authorization: 'Bearer not.a.real.jwt' }, tenant: { tenantId: 'T001', subdomain: 'company-a' } },
        resInvalid,
        () => { }
    );
    assert.strictEqual(resInvalid.statusCode, 401);
}

// 7. requireRole checks
{
    const adminOnly = requireRole('admin');

    const resNoUser = createMockRes();
    adminOnly({}, resNoUser, () => { });
    assert.strictEqual(resNoUser.statusCode, 401);

    const resWrongRole = createMockRes();
    adminOnly({ user: { role: 'member' } }, resWrongRole, () => { });
    assert.strictEqual(resWrongRole.statusCode, 403);

    let nextCalled = false;
    adminOnly({ user: { role: 'admin' } }, createMockRes(), () => {
        nextCalled = true;
    });
    assert.strictEqual(nextCalled, true);
}

// 8. tenantDbManager & attachTenantDb guards
assert.throws(() => getTenantDb(''), /Invalid or missing/i);
assert.throws(() => getTenantDb('   '), /Invalid or missing/i);
assert.throws(() => getTenantDb('tenant_a_db'), /not ready/i);

{
    const resMissingTenant = createMockRes();
    attachTenantDb({}, resMissingTenant, () => { });
    assert.strictEqual(resMissingTenant.statusCode, 500);
}

console.log('All tenant security & isolation unit tests passed!');