require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const tenantContextRoutes = require('./routes/tenantContextRoutes');
// const adminTenantRoutes = require('./routes/adminTenantRoutes'); // Uncomment once Member 1 merges admin routes

const app = express();
connectDB();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'TenantOS API' });
});

app.use('/api/tenant', tenantContextRoutes);
// app.use('/api/admin/tenants', adminTenantRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`TenantOS Server running on port ${PORT}`);
});