const { getTenantDb } = require('../utils/tenantDbManager');

const attachTenantDb = (req, res, next) => {
    try {
        if (!req.tenant || !req.tenant.dbName) {
            return res.status(500).json({
                success: false,
                message: 'Tenant context or database name is missing on request'
            });
        }

        req.tenantDb = getTenantDb(req.tenant.dbName);
        console.log(`[TenantDB] Attached database '${req.tenant.dbName}' for tenant '${req.tenant.subdomain}'`);
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to attach tenant database connection',
            error: error.message
        });
    }
};

module.exports = attachTenantDb;