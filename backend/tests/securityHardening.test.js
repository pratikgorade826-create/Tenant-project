process.env.NODE_ENV = 'test';

const assert = require('assert');
const EventEmitter = require('events');
const { securityHeaders, requestContext } = require('../middleware/securityHeaders');
const { createRateLimiter } = require('../middleware/rateLimiter');

const createMockRes = () => {
    const res = new EventEmitter();
    res.headers = new Map();
    res.removedHeaders = [];
    res.statusCode = 200;
    res.body = null;

    res.setHeader = (name, value) => {
        res.headers.set(String(name).toLowerCase(), String(value));
    };
    res.getHeader = (name) => res.headers.get(String(name).toLowerCase());
    res.removeHeader = (name) => {
        res.removedHeaders.push(String(name).toLowerCase());
        res.headers.delete(String(name).toLowerCase());
    };
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (payload) => {
        res.body = payload;
        return res;
    };

    return res;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const run = async () => {
    // 1. securityHeaders in non-production
    {
        const res = createMockRes();
        let nextCalled = false;
        securityHeaders({}, res, () => {
            nextCalled = true;
        });

        assert.strictEqual(nextCalled, true);
        assert.ok(res.removedHeaders.includes('x-powered-by'));
        assert.strictEqual(res.getHeader('x-content-type-options'), 'nosniff');
        assert.strictEqual(res.getHeader('x-frame-options'), 'DENY');
        assert.strictEqual(res.getHeader('referrer-policy'), 'strict-origin-when-cross-origin');
        assert.strictEqual(res.getHeader('x-xss-protection'), '0');
        assert.strictEqual(res.getHeader('strict-transport-security'), undefined);
        console.log('[PASS] securityHeaders (non-production)');
    }

    // 2. securityHeaders enables HSTS in production
    {
        const prevEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = 'production';
        const res = createMockRes();
        securityHeaders({}, res, () => { });
        process.env.NODE_ENV = prevEnv;

        assert.ok(res.getHeader('strict-transport-security').includes('max-age='));
        console.log('[PASS] securityHeaders (production HSTS)');
    }

    // 3. requestContext preserves valid ID and replaces invalid/missing IDs
    {
        const reqValid = { headers: { 'x-request-id': 'req-valid-123456' }, method: 'GET', url: '/health' };
        const resValid = createMockRes();
        let nextValid = false;
        requestContext(reqValid, resValid, () => {
            nextValid = true;
        });
        assert.strictEqual(nextValid, true);
        assert.strictEqual(reqValid.requestId, 'req-valid-123456');
        assert.strictEqual(resValid.getHeader('x-request-id'), 'req-valid-123456');
        resValid.emit('finish');

        const reqUnsafe = { headers: { 'x-request-id': 'bad id\r\ninjected:1' }, method: 'GET', url: '/x' };
        const resUnsafe = createMockRes();
        requestContext(reqUnsafe, resUnsafe, () => { });
        assert.notStrictEqual(reqUnsafe.requestId, 'bad id\r\ninjected:1');
        assert.ok(reqUnsafe.requestId.length >= 16);
        assert.strictEqual(resUnsafe.getHeader('x-request-id'), reqUnsafe.requestId);

        const reqMissing = { headers: {}, method: 'GET', url: '/y' };
        const resMissing = createMockRes();
        requestContext(reqMissing, resMissing, () => { });
        assert.ok(reqMissing.requestId.length >= 16);
        assert.strictEqual(resMissing.getHeader('x-request-id'), reqMissing.requestId);
        console.log('[PASS] requestContext (valid, unsafe, missing X-Request-Id)');
    }

    // 4. rateLimiter allows up to max, blocks with 429, isolates tenant hosts, resets after window
    const limiter = createRateLimiter({
        windowMs: 120,
        max: 2,
        keyPrefix: 'unit',
        skip: (req) => req.path === '/health'
    });

    try {
        const reqA = { ip: '127.0.0.1', path: '/api/tenant/me', headers: { host: 'company-a.localhost:5000' } };
        const reqAPort2 = { ip: '127.0.0.1', path: '/api/tenant/me', headers: { host: 'company-a.localhost:8080' } };
        const reqB = { ip: '127.0.0.1', path: '/api/tenant/me', headers: { host: 'company-b.localhost:5000' } };
        const reqHealth = { ip: '127.0.0.1', path: '/health', headers: { host: 'company-a.localhost:5000' } };

        // Request 1 on company-a -> allowed (remaining 1)
        let passed = 0;
        const r1 = createMockRes();
        limiter(reqA, r1, () => {
            passed += 1;
        });
        assert.strictEqual(passed, 1);
        assert.strictEqual(r1.getHeader('x-ratelimit-limit'), '2');
        assert.strictEqual(r1.getHeader('x-ratelimit-remaining'), '1');

        // Request 2 on company-a (different port, same normalized host) -> allowed (remaining 0)
        const r2 = createMockRes();
        limiter(reqAPort2, r2, () => {
            passed += 1;
        });
        assert.strictEqual(passed, 2);
        assert.strictEqual(r2.getHeader('x-ratelimit-remaining'), '0');

        // Request 3 on company-a -> blocked 429
        const r3 = createMockRes();
        limiter(reqA, r3, () => {
            passed += 1;
        });
        assert.strictEqual(passed, 2);
        assert.strictEqual(r3.statusCode, 429);
        assert.strictEqual(r3.body.success, false);
        assert.ok(r3.body.retryAfterSeconds >= 1);
        assert.ok(Number(r3.getHeader('retry-after')) >= 1);

        // Same IP on company-b -> independent bucket, allowed
        const rB = createMockRes();
        limiter(reqB, rB, () => {
            passed += 1;
        });
        assert.strictEqual(passed, 3);
        assert.strictEqual(rB.getHeader('x-ratelimit-remaining'), '1');

        // Skip predicate bypasses limit
        const rSkip = createMockRes();
        limiter(reqHealth, rSkip, () => {
            passed += 1;
        });
        assert.strictEqual(passed, 4);

        // After window expires, company-a is allowed again
        await sleep(160);
        const rReset = createMockRes();
        limiter(reqA, rReset, () => {
            passed += 1;
        });
        assert.strictEqual(passed, 5);
        assert.strictEqual(rReset.getHeader('x-ratelimit-remaining'), '1');

        console.log('[PASS] rateLimiter (allow, 429, port normalization, tenant isolation, skip, reset)');
    } finally {
        limiter.stopCleanup();
    }

    console.log('\nAll Day 16-17 security hardening unit tests passed!');
};

run().catch((err) => {
    console.error('\n[FAIL] Security hardening test failed:', err.message);
    process.exit(1);
});