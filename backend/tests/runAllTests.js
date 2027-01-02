const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const testsDir = __dirname;
const repoRoot = path.resolve(testsDir, '../..');
const includeE2E = process.argv.includes('--e2e');

const OFFLINE_TESTS = [
    'tenantResolver.test.js',
    'tenantSecurity.test.js',
    'securityHardening.test.js'
];

const E2E_TESTS = [
    'week2E2E.test.js',
    'week3Audit.test.js',
    'week4ExportAndHealth.test.js'
];

const suites = includeE2E ? [...OFFLINE_TESTS, ...E2E_TESTS] : OFFLINE_TESTS;
const results = [];

console.log(
    `TenantOS Backend Test Runner (${includeE2E ? 'Offline + Live E2E' : 'Offline Unit Only'})`
);

for (const fileName of suites) {
    const fullPath = path.join(testsDir, fileName);

    if (!fs.existsSync(fullPath)) {
        console.error(`\n[FAIL] Missing test script: backend/tests/${fileName}`);
        results.push({ fileName, status: 'MISSING', ms: 0 });
        continue;
    }

    console.log(`\n=== Running backend/tests/${fileName} ===`);
    const start = Date.now();
    const proc = spawnSync(process.execPath, [fullPath], {
        cwd: repoRoot,
        stdio: 'inherit',
        env: process.env
    });
    const ms = Date.now() - start;

    if (proc.error) {
        console.error(`[FAIL] Could not launch ${fileName}: ${proc.error.message}`);
        results.push({ fileName, status: 'ERROR', ms });
    } else if (proc.status === 0) {
        results.push({ fileName, status: 'PASS', ms });
    } else {
        results.push({ fileName, status: `FAIL (exit ${proc.status})`, ms });
    }
}

console.log('\n=== Test Summary ===');
let failed = 0;
for (const r of results) {
    if (r.status !== 'PASS') failed += 1;
    console.log(`- ${r.fileName.padEnd(32)} ${r.status} (${r.ms}ms)`);
}

if (!includeE2E) {
    console.log('\nTip: start the server inside backend/ and run with --e2e to include live DB/API checks.');
}

if (failed > 0) {
    console.error(`\n${failed} test suite(s) failed.`);
    process.exit(1);
}

console.log(`\nAll ${results.length} test suite(s) passed!`);