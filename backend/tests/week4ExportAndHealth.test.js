const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const assert = require('assert');
const http = require('http');
const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');
const { signTenantToken } = require('../utils/jwtHelper');
const { getAuditLogModel } = require('../utils/auditLogger');
const { escapeCsvCell, serializeCsvRow, buildCsvDocument } = require('../utils/csvHelper');

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/tenantos_master';

const request = ({ method = 'GET', reqPath, hostHeader, token }) => {
    return new Promise((resolve, reject) => {
        const headers = { Host: hostHeader };
        if (token) headers.Authorization = `Bearer ${token}`;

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
                        // Keep raw text (e.g., CSV payload)
                    }
                    resolve({ status: res.statusCode, headers: res.headers, body, rawBody: data });
                });
            }
        );

        req.setTimeout(5000, () => {
            req.destroy(new Error(`Request timed out: ${method} ${reqPath}`));
        });
        req.on('error', reject);
        req.end();
    });
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const waitForExportLog = async (AuditModel, actorEmail, timeoutMs = 2000) => {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
        const doc = await AuditModel.findOne({
            action: 'audit.exported',
            'metadata.filters.actorEmail': actorEmail
        }).lean();
        if (doc) return doc;
        await sleep(150);
    }
    return null;
};

const runOfflineCsvUnitTests = () => {
    assert.strictEqual(escapeCsvCell(null), '');
    assert.strictEqual(escapeCsvCell(undefined), '');
    assert.strictEqual(escapeCsvCell('normal-text'), 'normal-text');
    assert.strictEqual(escapeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
    assert.strictEqual(escapeCsvCell('+123'), "'+123");
    assert.strictEqual(escapeCsvCell('-cmd'), "'-cmd");
    assert.strictEqual(escapeCsvCell('@evil'), "'@evil");
    assert.strictEqual(escapeCsvCell('\t=1+1'), '"\'\t=1+1"');
    assert.strictEqual(escapeCsvCell('  =1+1'), "'  =1+1");
    assert.strictEqual(escapeCsvCell('a,"b"\nc'), '"a,""b""\nc"');
    assert.strictEqual(serializeCsvRow(['a', '=1,2', 'c']), 'a,"\'=1,2",c');

    const doc = buildCsvDocument(['h1', 'h2'], [['v1', 'v2']]);
    assert.strictEqual(doc, 'h1,h2\r\nv1,v2\r\n');
    console.log('[PASS] Offline csvHelper formula-injection and RFC 4180 unit tests');
};

const run = async () => {
    runOfflineCsvUnitTests();

    const runId = Date.now().toString(36);
    const probeEmail = `w4-export-${runId}@company-a.local`;
    const hostA = `company-a.localhost:${PORT}`;
    const hostB = `company-b.localhost:${PORT}`;
    const formulaAction = `=SUM(1,2)-${runId}`;

    let companyA = null;
    let companyB = null;
    let AuditA = null;
    let AuditB = null;

    try {
        await mongoose.connect(MONGO_URI);

        companyA = await Tenant.findOne({ subdomain: 'company-a' });
        companyB = await Tenant.findOne({ subdomain: 'company-b' });
        if (!companyA) {
            throw new Error('company-a is not seeded in tenantos_master. Seed it first.');
        }

        AuditA = getAuditLogModel(mongoose.connection.useDb(companyA.dbName, { useCache: true }));
        if (companyB) {
            AuditB = getAuditLogModel(mongoose.connection.useDb(companyB.dbName, { useCache: true }));
        }

        // 1. Liveness & readiness probes
        const health = await request({ reqPath: '/health', hostHeader: `localhost:${PORT}` });
        assert.strictEqual(health.status, 200);
        assert.strictEqual(health.body.status, 'ok');
        assert.strictEqual(typeof health.body.uptimeSeconds, 'number');
        console.log('[PASS] GET /health -> 200 (with uptimeSeconds)');

        const ready = await request({ reqPath: '/health/ready', hostHeader: `localhost:${PORT}` });
        assert.strictEqual(ready.status, 200);
        assert.strictEqual(ready.body.status, 'ready');
        assert.strictEqual(ready.body.database, 'connected');
        console.log('[PASS] GET /health/ready -> 200 (database connected)');

        // 2. Auth, RBAC & query validation for CSV export
        const adminAToken = signTenantToken({
            userId: `w4-admin-${runId}`,
            email: `w4-admin-${runId}@company-a.local`,
            role: 'admin',
            tenantId: companyA.tenantId,
            subdomain: companyA.subdomain
        });
        const memberAToken = signTenantToken({
            userId: `w4-member-${runId}`,
            email: `w4-member-${runId}@company-a.local`,
            role: 'member',
            tenantId: companyA.tenantId,
            subdomain: companyA.subdomain
        });

        const noToken = await request({ reqPath: '/api/tenant/audit-logs/export', hostHeader: hostA });
        assert.strictEqual(noToken.status, 401);
        console.log('[PASS] GET /api/tenant/audit-logs/export (no token) -> 401');

        const memberDenied = await request({
            reqPath: '/api/tenant/audit-logs/export',
            hostHeader: hostA,
            token: memberAToken
        });
        assert.strictEqual(memberDenied.status, 403);
        console.log('[PASS] GET /api/tenant/audit-logs/export (member role) -> 403');

        const badLimit = await request({
            reqPath: '/api/tenant/audit-logs/export?limit=5000',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(badLimit.status, 400);

        const badDays = await request({
            reqPath: '/api/tenant/audit-logs/export?days=0',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(badDays.status, 400);

        const badStatus = await request({
            reqPath: '/api/tenant/audit-logs/export?status=bogus',
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(badStatus.status, 400);
        console.log('[PASS] GET /api/tenant/audit-logs/export query validation -> 400');

        // 3. Seed one synthetic audit record containing a formula payload and export CSV
        await AuditA.create({
            tenantId: String(companyA.tenantId),
            subdomain: companyA.subdomain,
            actorId: `w4-probe-${runId}`,
            actorEmail: probeEmail,
            actorRole: 'member',
            action: formulaAction,
            resourceType: 'audit_probe',
            resourceId: runId,
            status: 'denied',
            metadata: { runId, note: 'safe-json' }
        });

        const exportRes = await request({
            reqPath: `/api/tenant/audit-logs/export?actorEmail=${encodeURIComponent(probeEmail)}&days=7`,
            hostHeader: hostA,
            token: adminAToken
        });
        assert.strictEqual(exportRes.status, 200);
        assert.ok(String(exportRes.headers['content-type'] || '').includes('text/csv'));
        assert.ok(
            String(exportRes.headers['content-disposition'] || '').includes(
                'attachment; filename="audit-logs-company-a-'
            )
        );
        assert.ok(String(exportRes.headers['cache-control'] || '').includes('no-store'));
        assert.strictEqual(exportRes.headers['x-export-row-count'], '1');
        assert.ok(exportRes.rawBody.startsWith('timestamp,action,status,actorId,actorEmail,actorRole'));
        assert.ok(
            exportRes.rawBody.includes(`"'=SUM(1,2)-${runId}"`),
            'Expected formula action to be neutralized with leading apostrophe in CSV'
        );
        console.log('[PASS] GET /api/tenant/audit-logs/export -> 200 (formula neutralized & headers set)');

        const exportAuditLog = await waitForExportLog(AuditA, probeEmail);
        assert.ok(exportAuditLog, 'Expected audit.exported entry in tenant A DB');
        assert.strictEqual(exportAuditLog.metadata.rowCount, 1);
        console.log('[PASS] audit.exported event recorded in tenant A DB');

        // 4. Cross-tenant export blocking & isolation
        if (companyB && AuditB) {
            const crossBlocked = await request({
                reqPath: `/api/tenant/audit-logs/export?runId=${runId}`,
                hostHeader: hostB,
                token: adminAToken
            });
            assert.strictEqual(crossBlocked.status, 403);
            console.log('[PASS] Cross-tenant CSV export (A token on B) -> 403');

            const adminBToken = signTenantToken({
                userId: `w4-admin-${runId}`,
                email: `w4-admin-${runId}@company-b.local`,
                role: 'admin',
                tenantId: companyB.tenantId,
                subdomain: companyB.subdomain
            });
            const exportB = await request({
                reqPath: `/api/tenant/audit-logs/export?actorEmail=${encodeURIComponent(probeEmail)}&days=7`,
                hostHeader: hostB,
                token: adminBToken
            });
            assert.strictEqual(exportB.status, 200);
            assert.strictEqual(exportB.headers['x-export-row-count'], '0');
            assert.ok(!exportB.rawBody.includes(runId));
            console.log('[PASS] Cross-tenant CSV isolation verified (0 rows leaked to company-b)');
        } else {
            console.log('[SKIP] company-b not seeded locally — cross-tenant CSV checks skipped');
        }

        console.log('\nAll Day 18-19 CSV export & readiness checks passed!');
    } finally {
        if (AuditA) {
            await AuditA.deleteMany({
                $or: [
                    { actorEmail: probeEmail },
                    { 'metadata.filters.actorEmail': probeEmail },
                    { resourceId: runId }
                ]
            }).catch(() => { });
        }
        if (AuditB) {
            await AuditB.deleteMany({
                $or: [
                    { 'metadata.path': { $regex: runId } },
                    { 'metadata.filters.actorEmail': probeEmail }
                ]
            }).catch(() => { });
        }
        await mongoose.disconnect().catch(() => { });
    }
};

run().catch((err) => {
    console.error('\n[FAIL] Week 4 export & health test failed:', err.message);
    if (err.code === 'ECONNREFUSED') {
        console.error(`Make sure 'node server.js' is running inside backend/ on port ${PORT}.`);
    }
    process.exit(1);
});