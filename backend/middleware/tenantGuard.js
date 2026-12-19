const tenantResolver = require('./tenantResolver');
const attachTenantDb = require('./attachTenantDb');
const requireTenantAuth = require('./requireTenantAuth');

// For public tenant-scoped routes (e.g., login, register) that need DB access without a JWT
const tenantDbChain = [tenantResolver, attachTenantDb];

// For protected tenant-scoped routes (e.g., dashboard, session, workspace records)
const tenantAuthChain = [tenantResolver, attachTenantDb, requireTenantAuth];

// Optional role-based guard to place after tenantAuthChain
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({
                success: false,
                message: 'User authentication context missing'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: `Access denied: requires role [${allowedRoles.join(', ')}]`
            });
        }

        next();
    };
};

module.exports = {
    tenantDbChain,
    tenantAuthChain,
    requireRole
};