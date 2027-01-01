const { loadBackendEnv, validateBackendEnv, getAllowedOrigins } = require('./config/env');

loadBackendEnv();
const express = require('express');
const cors = require('cors');
<<<<<<< HEAD
const mongoose = require('mongoose');
const connectDB = require('./config/db');
=======
const { connectDB } = require('./config/db');
>>>>>>> 4faa4814f4db8994677a308c0082f01824c6856b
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

if (process.env.TRUST_PROXY === 'true') {
    app.set('trust proxy', 1);
}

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
        'X-RateLimit-Reset',
        'Content-Disposition',
        'X-Export-Row-Count'
    ]
}));
app.use(express.json({ limit: '1mb' }));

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

// Liveness probe (fast check that the Node process is accepting requests)
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'ok',
        service: 'TenantOS API',
        uptimeSeconds: Math.floor(process.uptime())
    });
});

// Readiness probe (confirms Master MongoDB connection responds to ping)
app.get('/health/ready', async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
            return res.status(503).json({
                status: 'not_ready',
                service: 'TenantOS API',
                database: 'disconnected'
            });
        }

        await mongoose.connection.db.admin().ping();
        return res.status(200).json({
            status: 'ready',
            service: 'TenantOS API',
            database: 'connected'
        });
    } catch (error) {
        return res.status(503).json({
            status: 'not_ready',
            service: 'TenantOS API',
            database: 'unreachable'
        });
    }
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

let isShuttingDown = false;

const setupGracefulShutdown = (server) => {
    const shutdown = (signal) => {
        if (isShuttingDown) return;
        isShuttingDown = true;
        console.log(`[Shutdown] Received ${signal}. Closing HTTP server and DB connection...`);

        apiLimiter.stopCleanup();
        authLimiter.stopCleanup();

        const forceTimer = setTimeout(() => {
            console.error('[Shutdown] Forced exit after 10s timeout.');
            process.exit(1);
        }, 10000);
        if (typeof forceTimer.unref === 'function') {
            forceTimer.unref();
        }

        server.close(async () => {
            try {
                if (mongoose.connection.readyState !== 0) {
                    await mongoose.connection.close(false);
                }
                clearTimeout(forceTimer);
                console.log('[Shutdown] Clean shutdown complete.');
                process.exit(0);
            } catch (error) {
                console.error('[Shutdown] Error closing MongoDB connection:', error.message);
                clearTimeout(forceTimer);
                process.exit(1);
            }
        });
    };

    process.once('SIGINT', () => shutdown('SIGINT'));
    process.once('SIGTERM', () => shutdown('SIGTERM'));
};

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
    const server = app.listen(PORT, () => {
        console.log(`TenantOS Server running on port ${PORT}`);
    });

    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`[Startup Error] Port ${PORT} is already in use.`);
            process.exit(1);
        }
        console.error('[Server Error]', error.message);
        process.exit(1);
    });

    if (require.main === module) {
        setupGracefulShutdown(server);
    }

    return server;
};

if (require.main === module) {
    startServer();
}

module.exports = { app, startServer };