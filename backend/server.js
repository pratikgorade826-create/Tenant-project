require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const tenantContextRoutes = require('./routes/tenantContextRoutes');
const tenantDashboardRoutes = require('./routes/tenantDashboardRoutes');
const tenantRecordRoutes = require('./routes/tenantRecordRoutes');
const adminTenantRoutes = require('./routes/adminTenantRoutes');
const projectRoutes = require('./routes/projectRoutes');
const authRoutes = require('./routes/authRoutes');
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');

const app = express();
connectDB();

const ALLOWED_LOCAL_ORIGIN = /^http:\/\/([a-z0-9-]+\.)?(localhost|127\.0\.0\.1):5173$/i;
const configuredOrigin = process.env.FRONTEND_ORIGIN?.trim();

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || ALLOWED_LOCAL_ORIGIN.test(origin) || (configuredOrigin && origin === configuredOrigin)) {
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
app.use('/api/admin/tenants', adminTenantRoutes);
app.use('/api/projects', projectRoutes);

app.use(notFoundHandler);
app.use(globalErrorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`TenantOS Server running on port ${PORT}`);
});
