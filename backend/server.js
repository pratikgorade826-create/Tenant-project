const { loadBackendEnv, validateBackendEnv, getAllowedOrigins } = require('./config/env');

loadBackendEnv();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const tenantContextRoutes = require('./routes/tenantContextRoutes');
const tenantDashboardRoutes = require('./routes/tenantDashboardRoutes');
const tenantRecordRoutes = require('./routes/tenantRecordRoutes');
const tenantAuditRoutes = require('./routes/tenantAuditRoutes');
const adminTenantRoutes = require('./routes/adminTenantRoutes');
const projectRoutes = require('./routes/projectRoutes');
const authRoutes = require('./routes/authRoutes');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');

const app = express();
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
    credentials: true
}));
app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'TenantOS API' });
});

app.use('/api/auth', authRoutes);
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