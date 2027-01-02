const fs = require('fs');
const path = require('path');

const backendDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(backendDir, '..');

const failures = [];
const warnings = [];
let passed = 0;

const pass = (label) => {
    passed += 1;
    console.log(`[PASS] ${label}`);
};

const fail = (label) => {
    failures.push(label);
    console.error(`[FAIL] ${label}`);
};

const warn = (label) => {
    warnings.push(label);
    console.warn(`[WARN] ${label}`);
};

const checkFile = (relPath) => {
    const full = path.join(backendDir, relPath);
    if (fs.existsSync(full)) {
        return fs.readFileSync(full, 'utf8');
    }
    fail(`Missing required file: backend/${relPath}`);
    return null;
};

const assertContains = (content, needle, label) => {
    if (content && content.includes(needle)) {
        pass(label);
    } else {
        fail(label);
    }
};

// 1. Required backend deliverables
const requiredFiles = [
    'server.js',
    'Dockerfile',
    '.dockerignore',
    '.env.production.example',
    'docker-compose.yml',
    'DEPLOYMENT.md',
    'API_DOCS.md',
    'WEEK2_CHECKLIST.md',
    'WEEK3_CHECKLIST.md',
    'middleware/securityHeaders.js',
    'middleware/rateLimiter.js',
    'middleware/errorHandler.js',
    'middleware/requireTenantAuth.js',
    'middleware/attachTenantDb.js',
    'middleware/tenantGuard.js',
    'routes/tenantContextRoutes.js',
    'routes/tenantDashboardRoutes.js',
    'routes/tenantRecordRoutes.js',
    'routes/tenantAuditRoutes.js',
    'utils/auditLogger.js',
    'utils/csvHelper.js',
    'utils/jwtHelper.js',
    'utils/tenantDbManager.js'
];

const contents = {};
for (const file of requiredFiles) {
    contents[file] = checkFile(file);
}

// 2. server.js security & lifecycle hardening
const serverJs = contents['server.js'];
if (serverJs) {
    assertContains(serverJs, "disable('x-powered-by')", 'server.js disables x-powered-by');
    assertContains(serverJs, 'securityHeaders', 'server.js mounts securityHeaders');
    assertContains(serverJs, 'requestContext', 'server.js mounts requestContext');
    assertContains(serverJs, 'apiLimiter', 'server.js mounts apiLimiter');
    assertContains(serverJs, 'authLimiter', 'server.js mounts authLimiter');
    assertContains(serverJs, "express.json({ limit: '1mb' })", 'server.js limits JSON payload to 1mb');
    assertContains(serverJs, '/health/ready', 'server.js exposes /health/ready');
    assertContains(serverJs, 'TRUST_PROXY', 'server.js supports TRUST_PROXY');
    assertContains(serverJs, 'SIGINT', 'server.js handles SIGINT shutdown');
    assertContains(serverJs, 'SIGTERM', 'server.js handles SIGTERM shutdown');
    assertContains(serverJs, 'Content-Disposition', 'server.js exposes Content-Disposition header');
    assertContains(serverJs, 'X-Export-Row-Count', 'server.js exposes X-Export-Row-Count header');
    assertContains(serverJs, 'notFoundHandler', 'server.js mounts notFoundHandler');
    assertContains(serverJs, 'globalErrorHandler', 'server.js mounts globalErrorHandler');
}

// 3. Audit route guards & export safety
const auditRoutes = contents['routes/tenantAuditRoutes.js'];
if (auditRoutes) {
    assertContains(auditRoutes, "'/summary'", 'tenantAuditRoutes defines /summary');
    assertContains(auditRoutes, "'/export'", 'tenantAuditRoutes defines /export');
    assertContains(auditRoutes, "requireRole('admin')", 'tenantAuditRoutes enforces admin role');
    assertContains(auditRoutes, 'no-store', 'tenantAuditRoutes sets Cache-Control: no-store on export');
}

// 4. Containerization & production template checks
const dockerfile = contents['Dockerfile'];
if (dockerfile) {
    assertContains(dockerfile, 'USER node', 'Dockerfile runs as non-root user node');
    assertContains(dockerfile, 'HEALTHCHECK', 'Dockerfile defines HEALTHCHECK');
    assertContains(dockerfile, '/health/ready', 'Dockerfile healthcheck pings /health/ready');
    assertContains(dockerfile, 'CMD ["node", "server.js"]', 'Dockerfile uses exec-form CMD');
}

const dockerignore = contents['.dockerignore'];
if (dockerignore) {
    assertContains(dockerignore, '.env', '.dockerignore excludes .env files');
    assertContains(dockerignore, 'node_modules', '.dockerignore excludes node_modules');
    assertContains(dockerignore, 'tests', '.dockerignore excludes tests');
}

const compose = contents['docker-compose.yml'];
if (compose) {
    assertContains(compose, 'mongo:7', 'docker-compose.yml pins mongo:7');
    assertContains(compose, '127.0.0.1:27017:27017', 'docker-compose.yml binds MongoDB to loopback');
    assertContains(compose, 'stop_grace_period: 15s', 'docker-compose.yml defines stop_grace_period');
    assertContains(compose, 'healthcheck:', 'docker-compose.yml defines mongo healthcheck');
}

const envExample = contents['.env.production.example'];
if (envExample) {
    assertContains(envExample, 'NODE_ENV=production', '.env.production.example sets NODE_ENV=production');
    assertContains(envExample, 'TRUST_PROXY=true', '.env.production.example sets TRUST_PROXY=true');
    assertContains(envExample, 'JWT_SECRET=<replace-', '.env.production.example keeps JWT_SECRET as placeholder');
    if (/^MONGO_URI=mongodb(\+srv)?:\/\/[^<\s]+:[^<\s]+@/m.test(envExample)) {
        fail('.env.production.example appears to contain real MongoDB credentials');
    } else {
        pass('.env.production.example contains no real MongoDB credentials');
    }
}

// 5. Root .gitignore check (advisory if repo root lacks one)
const gitignorePath = path.join(repoRoot, '.gitignore');
if (fs.existsSync(gitignorePath)) {
    const gi = fs.readFileSync(gitignorePath, 'utf8');
    if (gi.includes('.env')) {
        pass('.gitignore excludes .env files');
    } else {
        fail('.gitignore exists but does not exclude .env');
    }
    if (gi.includes('node_modules')) {
        pass('.gitignore excludes node_modules');
    } else {
        warn('.gitignore exists but does not explicitly mention node_modules');
    }
} else {
    warn('Root .gitignore not found — verify .env and node_modules are ignored by Git');
}

// 6. Advisory scan for hardcoded dev secrets in backend source directories
const SECRET_PATTERNS = [
    { name: 'dev fallback secret string', regex: /tenantos_dev_secret/i },
    { name: 'placeholder secret string', regex: /replace_with_a_long_random_dev_secret/i },
    { name: 'hardcoded JWT_SECRET fallback', regex: /process\.env\.JWT_SECRET\s*\|\|\s*['"`]/ }
];

const walkJsFiles = (dirPath, collected = []) => {
    if (!fs.existsSync(dirPath)) return collected;
    for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === 'tests') continue;
        const full = path.join(dirPath, entry.name);
        if (entry.isDirectory()) {
            walkJsFiles(full, collected);
        } else if (entry.name.endsWith('.js')) {
            collected.push(full);
        }
    }
    return collected;
};

const scanDirs = ['config', 'controllers', 'middleware', 'models', 'routes', 'utils'].map((d) =>
    path.join(backendDir, d)
);
const jsFiles = [path.join(backendDir, 'server.js'), ...scanDirs.flatMap((d) => walkJsFiles(d))];

let secretHits = 0;
for (const filePath of jsFiles) {
    if (!fs.existsSync(filePath)) continue;
    const text = fs.readFileSync(filePath, 'utf8');
    const rel = path.relative(repoRoot, filePath).replace(/\\/g, '/');
    for (const rule of SECRET_PATTERNS) {
        if (rule.regex.test(text)) {
            secretHits += 1;
            warn(`Review ${rel}: matched ${rule.name} (remove before production launch)`);
        }
    }
}
if (secretHits === 0) {
    pass('No hardcoded dev JWT secret fallbacks found in scanned backend source files');
}

console.log(
    `\nLaunch Readiness Audit: ${passed} passed, ${warnings.length} warning(s), ${failures.length} failure(s)`
);

if (failures.length > 0) {
    process.exit(1);
}