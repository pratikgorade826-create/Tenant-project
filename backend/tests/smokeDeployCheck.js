const assert = require('assert');
const http = require('http');
const https = require('https');

const args = process.argv.slice(2);
const getArg = (flag, fallback = null) => {
    for (let i = 0; i < args.length; i += 1) {
        if (args[i] === flag && args[i + 1]) return args[i + 1];
        if (args[i].startsWith(`${flag}=`)) return args[i].slice(flag.length + 1);
    }
    return fallback;
};

const baseUrl = (getArg('--url', 'http://127.0.0.1:5000') || '').replace(/\/+$/, '');
const hostOverride = getArg('--host', null);
const isProd = args.includes('--prod');
const timeoutMs = Number.parseInt(getArg('--timeout', '7000'), 10) || 7000;

let parsedBase;
try {
    parsedBase = new URL(baseUrl);
    if (!['http:', 'https:'].includes(parsedBase.protocol)) {
        throw new Error('URL must start with http:// or https://');
    }
} catch (err) {
    console.error(`[FAIL] Invalid --url "${baseUrl}": ${err.message}`);
    process.exit(1);
}

const requestPath = (reqPath) => {
    return new Promise((resolve, reject) => {
        const target = new URL(reqPath, `${parsedBase.origin}/`);
        const transport = target.protocol === 'https:' ? https : http;
        const headers = {};
        if (hostOverride) {
            headers.Host = hostOverride;
        }

        const req = transport.request(
            {
                protocol: target.protocol,
                hostname: target.hostname,
                port: target.port || (target.protocol === 'https:' ? 443 : 80),
                path: `${target.pathname}${target.search}`,
                method: 'GET',
                headers
            },
            (res) => {
                let data = '';
                res.on('data', (chunk) => {
                    data += chunk;
                });
                res.on('end', () => {
                    let body = data;
                    try {
                        body = data ? JSON.parse(data) : null;
                    } catch {
                        // Keep raw text when response is not JSON
                    }
                    resolve({ status: res.statusCode, headers: res.headers, body });
                });
            }
        );

        req.setTimeout(timeoutMs, () => {
            req.destroy(new Error(`Timed out after ${timeoutMs}ms: GET ${reqPath}`));
        });
        req.on('error', reject);
        req.end();
    });
};

const hasSubdomainHost = (rawHost) => {
    if (!rawHost) return false;
    const clean = rawHost.split(':')[0].trim().toLowerCase();
    if (!clean || clean === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(clean)) {
        return false;
    }
    const parts = clean.split('.');
    if (parts.length < 2 || parts[0] === 'www') return false;
    if (parts.length === 2 && parts[1] !== 'localhost') return false;
    return true;
};

const run = async () => {
    const effectiveHost = hostOverride || parsedBase.host;
    const tenantScoped = hasSubdomainHost(effectiveHost);

    console.log(`TenantOS Deploy Smoke Check -> ${parsedBase.origin} (Host: ${effectiveHost})`);

    // 1. Liveness probe & defensive headers
    const health = await requestPath('/health');
    assert.strictEqual(health.status, 200, `Expected /health 200, got ${health.status}`);
    assert.strictEqual(health.body?.status, 'ok');
    assert.strictEqual(health.headers['x-powered-by'], undefined, 'X-Powered-By header must be absent');
    assert.ok(health.headers['x-request-id'], 'Missing X-Request-Id header');
    assert.strictEqual(health.headers['x-content-type-options'], 'nosniff');
    assert.strictEqual(health.headers['x-frame-options'], 'DENY');
    if (isProd) {
        assert.ok(
            health.headers['strict-transport-security'],
            'Missing Strict-Transport-Security header in --prod mode'
        );
    }
    console.log('[PASS] GET /health -> 200 + defensive security headers verified');

    // 2. Readiness probe (MongoDB ping)
    const ready = await requestPath('/health/ready');
    assert.strictEqual(ready.status, 200, `Expected /health/ready 200, got ${ready.status}`);
    assert.strictEqual(ready.body?.status, 'ready');
    assert.strictEqual(ready.body?.database, 'connected');
    console.log('[PASS] GET /health/ready -> 200 (database connected)');

    // 3. Global 404 JSON format
    const notFound = await requestPath('/api/smoke-does-not-exist');
    assert.strictEqual(notFound.status, 404, `Expected 404, got ${notFound.status}`);
    assert.strictEqual(notFound.body?.success, false);
    console.log('[PASS] Unknown API route -> 404 JSON error');

    // 4. Tenant-scoped branding, rate-limit headers & protected export check
    if (tenantScoped) {
        const me = await requestPath('/api/tenant/me');
        assert.strictEqual(me.status, 200, `Expected /api/tenant/me 200, got ${me.status}`);
        assert.strictEqual(me.body?.success, true);
        assert.ok(me.headers['x-ratelimit-limit'], 'Missing X-RateLimit-Limit header');
        assert.ok(me.headers['x-ratelimit-remaining'] !== undefined, 'Missing X-RateLimit-Remaining header');
        console.log(`[PASS] GET /api/tenant/me (${effectiveHost}) -> 200 + rate-limit headers`);

        const unauthExport = await requestPath('/api/tenant/audit-logs/export');
        assert.strictEqual(
            unauthExport.status,
            401,
            `Expected /api/tenant/audit-logs/export without token to return 401, got ${unauthExport.status}`
        );
        console.log('[PASS] GET /api/tenant/audit-logs/export (no token) -> 401');
    } else {
        console.log(
            '[SKIP] No tenant subdomain supplied (use --host company-a.localhost:5000 to verify /api/tenant/* routes)'
        );
    }

    console.log('\nSmoke check passed!');
};

run().catch((err) => {
    console.error('\n[FAIL] Smoke check failed:', err.message);
    process.exit(1);
});