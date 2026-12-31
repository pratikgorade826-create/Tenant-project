const { loadBackendEnv, validateBackendEnv, getAllowedOrigins } = require('./config/env');

loadBackendEnv();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./config/db');
const tenantContextRoutes = require('./routes/tenantContextRoutes');
const tenantDashboardRoutes = require('./routes/tenantDashboardRoutes');
const tenantRecordRoutes = require('./routes/tenantRecordRoutes');
const tenantAuditRoutes = require('./routes/tenantAuditRoutes');
const adminTenantRoutes = require('./routes/adminTenantRoutes');
const projectRoutes = require('./routes/projectRoutes');
const authRoutes = require('./routes/authRoutes');
const { securityHeaders, requestContext } = require('./middleware/securityHeaders');
const { createRateLimiter } = require('./middleware/rateLimiter');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(requestContext);

const ALLOWED_LOCAL_ORIGIN = /^http:\/\/([a-z0-9-]+\.)?(localhost|127\.0\.0\.1):(5173|4173)$/i;
const allowedOrigins = getAllowedOrigins();

app.use(cors({
    origin: (origin, callback) => {
        const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (!origin || ALLOWED_LOCAL_ORIGIN.test(origin) || allowedOrigins.has(normalizedOrigin)) {
            return callback(null, true);
        }
        return callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
    exposedHeaders: [
        'X-Request-Id',
        'Retry-After',
        'X-RateLimit-Limit',
        'X-RateLimit-Remaining',
        'X-RateLimit-Reset'
    ]
}));
app.use(express.json());

const parsePositiveInt = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

const apiLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parsePositiveInt(process.env.RATE_LIMIT_API_MAX, 300),
    keyPrefix: 'api',
    message: 'Too many API requests. Please try again later.'
});

const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: parsePositiveInt(process.env.RATE_LIMIT_AUTH_MAX, 60),
    keyPrefix: 'auth',
    message: 'Too many authentication attempts. Please try again later.'
});

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'TenantOS API' });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/tenant', tenantContextRoutes);
app.use('/api/tenant', tenantDashboardRoutes);
app.use('/api/tenant/records', tenantRecordRoutes);
app.use('/api/tenant/audit-logs', tenantAuditRoutes);
app.use('/api/admin/tenants', adminTenantRoutes);
app.use('/api/projects', projectRoutes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

const startServer = async () => {
    let config;
    try {
        config = validateBackendEnv({ requireJwtSecret: true });
    } catch (error) {
        console.error(`[Startup Config Error] ${error.message}`);
        process.exit(1);
    }

    try {
        await connectDB();
    } catch (error) {
        console.error(
            '[Startup DB Error] Ensure MongoDB is running or update MONGO_URI in backend/.env.'
        );
        process.exit(1);
    }

    const PORT = config.port;
    return app.listen(PORT, () => {
        console.log(`TenantOS Server running on port ${PORT}`);
    });
};

if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };