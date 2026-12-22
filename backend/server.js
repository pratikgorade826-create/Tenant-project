require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const tenantContextRoutes = require('./routes/tenantContextRoutes');
const tenantDashboardRoutes = require('./routes/tenantDashboardRoutes');
const tenantRecordRoutes = require('./routes/tenantRecordRoutes');
const adminTenantRoutes = require('./routes/adminTenantRoutes');
const projectRoutes = require('./routes/projectRoutes');
// const authRoutes = require('./routes/authRoutes'); // Uncomment once Member 1 merges auth routes
const { notFoundHandler, globalErrorHandler } = require('./middleware/errorHandler');

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'TenantOS API' });
});

app.use('/api/tenant', tenantContextRoutes);
app.use('/api/tenant', tenantDashboardRoutes);
app.use('/api/tenant/records', tenantRecordRoutes);
app.use('/api/admin/tenants', adminTenantRoutes);
app.use('/api/projects', projectRoutes);
// app.use('/api/auth', authRoutes);

// Catch-all 404 and global error handlers (keep below all routes)
app.use(notFoundHandler);
app.use(globalErrorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`TenantOS Server running on port ${PORT}`);
});