const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');
const { signTenantToken } = require('../utils/jwtHelper');
const { getAuditLogModel } = require('../utils/auditLogger');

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
                        // Keep raw string when response is not JSON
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

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForAuditEntry = async (fetchFn, predicate, timeoutMs = 2500) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        const res = await fetchFn();
        if (res.status === 200 && Array.isArray(res.body?.logs)) {
            const match = res.body.logs.find(predicate);
            if (match) return match;
        }
        await sleep(150);
    }
    return null;
};

const run = async () => {
    const runId = Date.now().toString(36);
    const hostA = `company-a.localhost:${PORT}`;
    const hostB = `company-b.localhost:${PORT}`;

    let companyA = null;
    let companyB = null;
    let adminAToken = null;
    let createdId = null;
    let trackedRecordId = null;

    try {
        await mongoose.connect(MONGO_URI);

        companyA = await Tenant.findOne({ subdomain: 'company-a' });
        companyB = await Tenant.findOne({ subdomain: 'company-b' });

        if (!companyA) {
            throw new Error('company-a is not seeded in tenantos_master. Seed it first.');
        }

        adminAToken = signTenantToken({
            userId: `w3-admin-${runId}`,
            email: `w3-admin-${runId}@company-a.local`,
            role: 'admin',
            tenantId: companyA.tenantId,
            subdomain: companyA.subdomain
        });
        const ownerAToken = signTenantToken({
            userId: `w3-owner-${runId}`,
            email: `w3-owner-${runId}@company-a.local`,
            role: 'member',
            tenantId: companyA.tenantId,
            subdomain: companyA.subdomain
        });
        const otherAToken = signTenantToken({
            userId: `w3-other-${runId}`,
            email: `w3-other-${runId}@company-a.local`,
            role: 'member',
            tenantId: companyA.tenantId,
            subdomain: companyA.subdomain
        });

        // 1. Audit endpoint auth, RBAC & query validation
        const auditNoToken = await request({ reqPath: '/api/tenant/audit-logs', hostHeader: hostA });
        assert.strictEqual(auditNoToken.status, 401);
        console.log('[PASS] GET /api/tenant/audit-logs (no token) -> 401');

        const auditMember = await request({
            reqPath: '/api/tenant/audit-logs',
            hostHeader: hostA,
            token: ownerAToken
        });
        assert.strictEqual(auditMember.status, 403);
        console.log('[PASS] GET /api/tenant/audit-logs (member role) -> 403');

        const summaryMember = await request({
            reqPath: '/api/tenant/audit-logs/summary',
            hostHeader: hostA,
            token: ownerAToken
        });
        assert.strictEqual(summaryMember.status, 403);
        console.log('[PASS] GET /api/tenant/audit-logs/summary (member role) -> 403');

        const badStatus = await request({
            reqPath: '/api/tenant/audit-logs?status=invalid',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(badStatus.status, 400);
        console.log('[PASS] GET /api/tenant/audit-logs?status=invalid -> 400');

        const badDays = await request({
            reqPath: '/api/tenant/audit-logs/summary?days=0',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(badDays.status, 400);
        console.log('[PASS] GET /api/tenant/audit-logs/summary?days=0 -> 400');

        const allWindow = await request({
            reqPath: '/api/tenant/audit-logs/summary?days=all',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(allWindow.status, 200);
        assert.strictEqual(allWindow.body.windowDays, null);
        console.log('[PASS] GET /api/tenant/audit-logs/summary?days=all -> 200');

        // 2. Record CRUD, filtering & owner/admin RBAC
        const initialTitle = `Week3 Audit ${runId}`;
        const updatedTitle = `Week3 Updated ${runId}`;

        const createRes = await request({
            method: 'POST',
            reqPath: '/api/tenant/records',
            hostHeader: hostA,
            token: ownerAToken,
            rawBody: JSON.stringify({
                title: initialTitle,
                description: 'Automated Day 15 audit verification',
                category: 'audit-test'
            })
        });
        assert.strictEqual(createRes.status, 201);
        createdId = createRes.body.record._id;
        trackedRecordId = String(createdId);
        console.log(`[PASS] POST /api/tenant/records (member owner) -> 201 (${trackedRecordId})`);

        const getOne = await request({
            reqPath: `/api/tenant/records/${trackedRecordId}`,
            hostHeader: hostA,
            token: ownerAToken
        });
        assert.strictEqual(getOne.status, 200);
        assert.strictEqual(getOne.body.record.title, initialTitle);
        console.log('[PASS] GET /api/tenant/records/:id -> 200');

        const searchRes = await request({
            reqPath: `/api/tenant/records?category=audit-test&search=${encodeURIComponent(runId)}`,
            hostHeader: hostA,
            token: ownerAToken
        });
        assert.strictEqual(searchRes.status, 200);
        assert.ok(searchRes.body.records.some((r) => String(r._id) === trackedRecordId));
        console.log('[PASS] GET /api/tenant/records?category=&search= -> 200');

        const patchDenied = await request({
            method: 'PATCH',
            reqPath: `/api/tenant/records/${trackedRecordId}`,
            hostHeader: hostA,
            token: otherAToken,
            rawBody: JSON.stringify({ title: 'Should Fail' })
        });
        assert.strictEqual(patchDenied.status, 403);
        console.log('[PASS] PATCH /api/tenant/records/:id (non-owner member) -> 403');

        const deleteDenied = await request({
            method: 'DELETE',
            reqPath: `/api/tenant/records/${trackedRecordId}`,
            hostHeader: hostA,
            token: otherAToken
        });
        assert.strictEqual(deleteDenied.status, 403);
        console.log('[PASS] DELETE /api/tenant/records/:id (non-owner member) -> 403');

        const emptyPatch = await request({
            method: 'PATCH',
            reqPath: `/api/tenant/records/${trackedRecordId}`,
            hostHeader: hostA,
            token: ownerAToken,
            rawBody: JSON.stringify({})
        });
        assert.strictEqual(emptyPatch.status, 400);
        console.log('[PASS] PATCH /api/tenant/records/:id (empty body) -> 400');

        const patchOk = await request({
            method: 'PATCH',
            reqPath: `/api/tenant/records/${trackedRecordId}`,
            hostHeader: hostA,
            token: ownerAToken,
            rawBody: JSON.stringify({ title: updatedTitle, category: 'audit-updated' })
        });
        assert.strictEqual(patchOk.status, 200);
        assert.strictEqual(patchOk.body.record.title, updatedTitle);
        console.log('[PASS] PATCH /api/tenant/records/:id (owner) -> 200');

        const delOk = await request({
            method: 'DELETE',
            reqPath: `/api/tenant/records/${trackedRecordId}`,
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(delOk.status, 200);
        createdId = null;
        console.log('[PASS] DELETE /api/tenant/records/:id (admin cleanup) -> 200');

        // 3. Verify all 5 record audit events landed in tenant A's DB
        const auditList = await request({
            reqPath: '/api/tenant/audit-logs?page=1&limit=100',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(auditList.status, 200);
        const recordLogs = auditList.body.logs.filter((l) => String(l.resourceId) === trackedRecordId);

        const expected = [
            ['record.created', 'success'],
            ['record.update_denied', 'denied'],
            ['record.delete_denied', 'denied'],
            ['record.updated', 'success'],
            ['record.deleted', 'success']
        ];
        for (const [action, status] of expected) {
            assert.ok(
                recordLogs.some((l) => l.action === action && l.status === status),
                `Missing audit event ${action} (${status}) for record ${trackedRecordId}`
            );
        }
        console.log('[PASS] All 5 record audit events verified in tenant A DB');

        // 4. Verify invalid JWT logging (fire-and-forget write via requireTenantAuth)
        const invalidRes = await request({
            reqPath: `/api/tenant/dashboard?auditTest=${runId}`,
            hostHeader: hostA,
            token: 'not.a.real.jwt'
        });
        assert.strictEqual(invalidRes.status, 401);

        const invalidLog = await waitForAuditEntry(
            () =>
                request({
                    reqPath: '/api/tenant/audit-logs?action=auth.token_invalid&limit=50',
                    hostHeader: hostA,
                    token: adminAToken
                }),
            (l) => typeof l.metadata?.path === 'string' && l.metadata.path.includes(runId)
        );
        assert.ok(invalidLog, 'Expected auth.token_invalid audit log for invalid token probe');
        console.log('[PASS] auth.token_invalid audit event captured');

        // 5. Verify aggregated summary reflects our test events
        const summaryRes = await request({
            reqPath: '/api/tenant/audit-logs/summary?days=7',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(summaryRes.status, 200);
        assert.strictEqual(summaryRes.body.activeDatabase, companyA.dbName);
        assert.ok(summaryRes.body.summary.totalEvents >= 6);
        assert.ok(summaryRes.body.summary.byStatus.success >= 3);
        assert.ok(summaryRes.body.summary.byStatus.denied >= 3);
        assert.ok(Array.isArray(summaryRes.body.summary.topActions));
        assert.ok(Array.isArray(summaryRes.body.summary.recentDenied));
        console.log(
            `[PASS] GET /api/tenant/audit-logs/summary?days=7 -> 200 (totalEvents=${summaryRes.body.summary.totalEvents})`
        );

        // 6. Cross-tenant audit isolation & cross-tenant denied event in company-b DB
        if (companyB) {
            const crossRes = await request({
                reqPath: `/api/tenant/records?auditTest=${runId}`,
                hostHeader: hostB,
                token: ownerAToken
            });
            assert.strictEqual(crossRes.status, 403);

            const adminBToken = signTenantToken({
                userId: `w3-admin-${runId}`,
                email: `w3-admin-${runId}@company-b.local`,
                role: 'admin',
                tenantId: companyB.tenantId,
                subdomain: companyB.subdomain
            });

            const crossLog = await waitForAuditEntry(
                () =>
                    request({
                        reqPath: '/api/tenant/audit-logs?action=auth.cross_tenant_denied&limit=50',
                        hostHeader: hostB,
                        token: adminBToken
                    }),
                (l) => typeof l.metadata?.path === 'string' && l.metadata.path.includes(runId)
            );
            assert.ok(crossLog, 'Expected auth.cross_tenant_denied event in tenant B DB');
            console.log('[PASS] auth.cross_tenant_denied event logged in tenant B DB');

            const tenantBLogs = await request({
                reqPath: '/api/tenant/audit-logs?limit=100',
                hostHeader: hostB,
                token: adminBToken
            });
            assert.strictEqual(tenantBLogs.status, 200);
            assert.ok(
                !tenantBLogs.body.logs.some((l) => String(l.resourceId) === trackedRecordId),
                'CRITICAL: Tenant A record audit event leaked into Tenant B DB'
            );

            const summaryB = await request({
                reqPath: '/api/tenant/audit-logs/summary?days=7',
                hostHeader: hostB,
                token: adminBToken
            });
            assert.strictEqual(summaryB.status, 200);
            assert.strictEqual(summaryB.body.activeDatabase, companyB.dbName);
            console.log(`[PASS] Cross-tenant audit isolation verified (${companyB.dbName})`);
        } else {
            console.log('[SKIP] company-b not seeded locally — cross-tenant audit checks skipped');
        }

        console.log('\nAll Week 3 audit & RBAC checks passed!');
    } finally {
        if (createdId && adminAToken) {
            await request({
                method: 'DELETE',
                reqPath: `/api/tenant/records/${createdId}`,
                hostHeader: hostA,
                token: adminAToken
            }).catch(() => { });
        }

        if (companyA && mongoose.connection.readyState === 1) {
            const AuditA = getAuditLogModel(
                mongoose.connection.useDb(companyA.dbName, { useCache: true })
            );
            await AuditA.deleteMany({
                $or: [
                    ...(trackedRecordId ? [{ resourceId: trackedRecordId }] : []),
                    { 'metadata.path': { $regex: runId } }
                ]
            }).catch(() => { });
        }

        if (companyB && mongoose.connection.readyState === 1) {
            const AuditB = getAuditLogModel(
                mongoose.connection.useDb(companyB.dbName, { useCache: true })
            );
            await AuditB.deleteMany({
                $or: [{ 'metadata.path': { $regex: runId } }, { actorId: `w3-owner-${runId}` }]
            }).catch(() => { });
        }

        await mongoose.disconnect().catch(() => { });
    }
};

run().catch((err) => {
    console.error('\n[FAIL] Week 3 audit test failed:', err.message);
    if (err.code === 'ECONNREFUSED') {
        console.error(`Make sure 'node server.js' is running inside backend/ on port ${PORT}.`);
    }
    process.exit(1);
});