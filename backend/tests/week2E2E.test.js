const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');
const { signTenantToken } = require('../utils/jwtHelper');

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tenantos_master';

const request = ({ method = 'GET', reqPath, hostHeader, token, rawBody }) => {
    return new Promise((resolve, reject) => {
        const headers = { Host: hostHeader };
        if (token) headers.Authorization = `Bearer ${token}`;
        if (rawBody !== undefined) {
            headers['Content-Type'] = 'application/json';
            headers['Content-Length'] = Buffer.byteLength(rawBody);
        }

        const req = http.request(
            { hostname: '127.0.0.1', port: PORT, path: reqPath, method, headers },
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
                        // Leave raw string if response is not JSON
                    }
                    resolve({ status: res.statusCode, body });
                });
            }
        );

        req.setTimeout(5000, () => {
            req.destroy(new Error(`Request timed out: ${method} ${reqPath}`));
        });
        req.on('error', reject);

        if (rawBody !== undefined) req.write(rawBody);
        req.end();
    });
};

const run = async () => {
    let createdId = null;
    let companyAToken = null;

    try {
        await mongoose.connect(MONGO_URI);

        const companyA = await Tenant.findOne({ subdomain: 'company-a' });
        const companyB = await Tenant.findOne({ subdomain: 'company-b' });

        if (!companyA) {
            throw new Error('company-a is not seeded in tenantos_master. Seed it first.');
        }

        companyAToken = signTenantToken({
            userId: 'e2e-company-a',
            email: 'e2e@company-a.local',
            role: 'admin',
            tenantId: companyA.tenantId,
            subdomain: companyA.subdomain
        });

        const hostA = `company-a.localhost:${PORT}`;
        const hostB = `company-b.localhost:${PORT}`;

        // 1. Health & public tenant resolution (Week 1)
        const health = await request({ reqPath: '/health', hostHeader: `localhost:${PORT}` });
        assert.strictEqual(health.status, 200);
        assert.strictEqual(health.body.status, 'ok');
        console.log('[PASS] GET /health -> 200');

        const meA = await request({ reqPath: '/api/tenant/me', hostHeader: hostA });
        assert.strictEqual(meA.status, 200);
        assert.strictEqual(meA.body.tenant.subdomain, 'company-a');
        console.log('[PASS] GET /api/tenant/me (company-a) -> 200');

        const meUnknown = await request({
            reqPath: '/api/tenant/me',
            hostHeader: `unknown.localhost:${PORT}`
        });
        assert.strictEqual(meUnknown.status, 404);
        console.log('[PASS] GET /api/tenant/me (unknown) -> 404');

        const meRoot = await request({ reqPath: '/api/tenant/me', hostHeader: `localhost:${PORT}` });
        assert.strictEqual(meRoot.status, 400);
        console.log('[PASS] GET /api/tenant/me (root localhost) -> 400');

        // 2. Auth guards, session & dashboard (Week 2)
        const dashNoToken = await request({ reqPath: '/api/tenant/dashboard', hostHeader: hostA });
        assert.strictEqual(dashNoToken.status, 401);
        console.log('[PASS] GET /api/tenant/dashboard (no token) -> 401');

        const dashA = await request({
            reqPath: '/api/tenant/dashboard',
            hostHeader: hostA,
            token: companyAToken
        });
        assert.strictEqual(dashA.status, 200);
        assert.strictEqual(dashA.body.workspace.activeDatabase, companyA.dbName);
        console.log(`[PASS] GET /api/tenant/dashboard (company-a) -> 200 (${companyA.dbName})`);

        const sessionA = await request({
            reqPath: '/api/tenant/session',
            hostHeader: hostA,
            token: companyAToken
        });
        assert.strictEqual(sessionA.status, 200);
        assert.strictEqual(sessionA.body.user.subdomain, 'company-a');
        console.log('[PASS] GET /api/tenant/session (company-a) -> 200');

        // 3. Isolated records CRUD (POST -> GET -> cross-tenant -> DELETE)
        const createRes = await request({
            method: 'POST',
            reqPath: '/api/tenant/records',
            hostHeader: hostA,
            token: companyAToken,
            rawBody: JSON.stringify({
                title: 'Week 2 E2E Smoke Record',
                description: 'Auto-created and cleaned up by week2E2E.test.js',
                category: 'e2e'
            })
        });
        assert.strictEqual(createRes.status, 201);
        assert.strictEqual(createRes.body.activeDatabase, companyA.dbName);
        createdId = createRes.body.record._id;
        console.log(`[PASS] POST /api/tenant/records (company-a) -> 201 (${createdId})`);

        const listA = await request({
            reqPath: '/api/tenant/records',
            hostHeader: hostA,
            token: companyAToken
        });
        assert.strictEqual(listA.status, 200);
        assert.ok(listA.body.records.some((r) => String(r._id) === String(createdId)));
        console.log('[PASS] GET /api/tenant/records (company-a contains record) -> 200');

        if (companyB) {
            const crossTenant = await request({
                reqPath: '/api/tenant/records',
                hostHeader: hostB,
                token: companyAToken
            });
            assert.strictEqual(crossTenant.status, 403);
            console.log('[PASS] Cross-tenant GET /api/tenant/records (A token on B) -> 403');

            const companyBToken = signTenantToken({
                userId: 'e2e-company-b',
                email: 'e2e@company-b.local',
                role: 'admin',
                tenantId: companyB.tenantId,
                subdomain: companyB.subdomain
            });
            const listB = await request({
                reqPath: '/api/tenant/records',
                hostHeader: hostB,
                token: companyBToken
            });
            assert.strictEqual(listB.status, 200);
            assert.strictEqual(listB.body.activeDatabase, companyB.dbName);
            assert.ok(!listB.body.records.some((r) => String(r._id) === String(createdId)));
            console.log(`[PASS] DB isolation GET /api/tenant/records (company-b clean) -> 200 (${companyB.dbName})`);
        } else {
            console.log('[SKIP] company-b not seeded locally — cross-tenant & isolation checks skipped');
        }

        const delRes = await request({
            method: 'DELETE',
            reqPath: `/api/tenant/records/${createdId}`,
            hostHeader: hostA,
            token: companyAToken
        });
        assert.strictEqual(delRes.status, 200);
        assert.strictEqual(String(delRes.body.deletedId), String(createdId));
        createdId = null;
        console.log('[PASS] DELETE /api/tenant/records/:id (company-a cleanup) -> 200');

        // 4. Global 404 & errorHandler checks (Day 11)
        const unknownRoute = await request({ reqPath: '/api/does-not-exist', hostHeader: hostA });
        assert.strictEqual(unknownRoute.status, 404);
        assert.strictEqual(unknownRoute.body.success, false);
        console.log('[PASS] Unknown route -> 404 JSON');

        const badJson = await request({
            method: 'POST',
            reqPath: '/api/tenant/records',
            hostHeader: hostA,
            rawBody: '{ "title": '
        });
        assert.strictEqual(badJson.status, 400);
        assert.strictEqual(badJson.body.success, false);
        console.log('[PASS] Malformed JSON body -> 400 JSON');

        console.log('\nAll Week 2 E2E checks passed!');
    } finally {
        if (createdId && companyAToken) {
            await request({
                method: 'DELETE',
                reqPath: `/api/tenant/records/${createdId}`,
                hostHeader: `company-a.localhost:${PORT}`,
                token: companyAToken
            }).catch(() => { });
        }
        await mongoose.disconnect().catch(() => { });
    }
};

run().catch((err) => {
    console.error('\n[FAIL] Week 2 E2E failed:', err.message);
    if (err.code === 'ECONNREFUSED') {
        console.error(`Make sure 'node server.js' is running inside backend/ on port ${PORT}.`);
    }
    process.exit(1);
});