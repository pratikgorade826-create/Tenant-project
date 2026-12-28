const { verifyTenantToken } = require('../utils/jwtHelper');
const { logAuditEvent } = require('../utils/auditLogger');

const requireTenantAuth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Authorization token missing or malformed'
            });
        }

        const token = authHeader.slice(7).trim();
        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authorization token missing or malformed'
            });
        }

        const decoded = verifyTenantToken(token);

        if (!req.tenant || !req.tenant.tenantId || !req.tenant.subdomain) {
            return res.status(500).json({
                success: false,
                message: 'Tenant context is missing on request'
            });
        }

        const tokenTenantId = String(decoded.tenantId);
        const reqTenantId = String(req.tenant.tenantId);
        const tokenSubdomain = String(decoded.subdomain).trim().toLowerCase();
        const reqSubdomain = String(req.tenant.subdomain).trim().toLowerCase();

        if (tokenTenantId !== reqTenantId || tokenSubdomain !== reqSubdomain) {
            console.warn(
                `[TenantAuth] Blocked cross-tenant token (${tokenSubdomain}) on (${reqSubdomain})`
            );

            void logAuditEvent(req, {
                action: 'auth.cross_tenant_denied',
                resourceType: 'auth',
                status: 'denied',
                actor: {
                    userId: decoded.userId,
                    email: decoded.email,
                    role: decoded.role
                },
                metadata: {
                    tokenTenantId,
                    tokenSubdomain,
                    targetTenantId: reqTenantId,
                    targetSubdomain: reqSubdomain,
                    method: req.method,
                    path: req.originalUrl
                }
            });

            return res.status(403).json({
                success: false,
                message: 'Cross-tenant access denied: token does not belong to this workspace'
            });
        }

        req.user = {
            userId: decoded.userId,
            email: decoded.email,
            role: decoded.role,
            tenantId: decoded.tenantId,
            subdomain: decoded.subdomain
        };

        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            void logAuditEvent(req, {
                action: 'auth.token_expired',
                resourceType: 'auth',
                status: 'denied',
                metadata: { method: req.method, path: req.originalUrl }
            });

            return res.status(401).json({
                success: false,
                message: 'Token expired, please sign in again'
            });
        }

        if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
            void logAuditEvent(req, {
                action: 'auth.token_invalid',
                resourceType: 'auth',
                status: 'denied',
                metadata: {
                    method: req.method,
                    path: req.originalUrl,
                    errorName: error.name
                }
            });

            return res.status(401).json({
                success: false,
                message: 'Invalid authentication token'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Authentication verification failed',
            error: error.message
        });
    }
};

module.exports = requireTenantAuth;