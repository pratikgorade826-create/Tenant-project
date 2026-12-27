const mongoose = require('mongoose');

const ALLOWED_STATUSES = ['success', 'denied', 'failure'];

const auditLogSchema = new mongoose.Schema(
    {
        tenantId: { type: String, required: true, trim: true },
        subdomain: { type: String, default: '', trim: true, lowercase: true },
        actorId: { type: String, default: 'system', trim: true },
        actorEmail: { type: String, default: '', trim: true, lowercase: true },
        actorRole: { type: String, default: 'anonymous', trim: true },
        action: { type: String, required: true, trim: true, maxlength: 100 },
        resourceType: { type: String, default: 'workspace', trim: true, maxlength: 60 },
        resourceId: { type: String, default: '', trim: true },
        status: { type: String, enum: ALLOWED_STATUSES, default: 'success' },
        ipAddress: { type: String, default: '', trim: true },
        metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
    },
    { timestamps: true }
);

auditLogSchema.index({ tenantId: 1, createdAt: -1 });
auditLogSchema.index({ tenantId: 1, action: 1, status: 1 });

/**
 * Returns the AuditLog model bound to the active tenant's cached DB connection.
 */
const getAuditLogModel = (tenantDb) => {
    if (!tenantDb) {
        throw new Error('Tenant database connection is required for AuditLog model');
    }
    return tenantDb.models.AuditLog || tenantDb.model('AuditLog', auditLogSchema);
};

const extractClientIp = (req) => {
    const forwarded = req?.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
        return forwarded.split(',')[0].trim();
    }
    return req?.ip || req?.socket?.remoteAddress || '';
};

/**
 * Appends a tenant-scoped audit log entry without failing the primary request.
 */
const logAuditEvent = async (req, details = {}) => {
    try {
        if (!req || !req.tenantDb || !req.tenant || !req.tenant.tenantId) {
            return null;
        }

        const {
            action,
            resourceType = 'workspace',
            resourceId = '',
            status = 'success',
            metadata = {},
            actor
        } = details;

        if (!action || typeof action !== 'string' || !action.trim()) {
            return null;
        }

        const safeStatus = ALLOWED_STATUSES.includes(status) ? status : 'success';
        const user = actor || req.user || {};
        const AuditLog = getAuditLogModel(req.tenantDb);

        return await AuditLog.create({
            tenantId: String(req.tenant.tenantId),
            subdomain: String(req.tenant.subdomain || '').trim().toLowerCase(),
            actorId: user.userId ? String(user.userId) : 'system',
            actorEmail: user.email ? String(user.email).trim().toLowerCase() : '',
            actorRole: user.role ? String(user.role) : 'anonymous',
            action: action.trim(),
            resourceType: String(resourceType).trim(),
            resourceId: resourceId ? String(resourceId) : '',
            status: safeStatus,
            ipAddress: extractClientIp(req),
            metadata: metadata && typeof metadata === 'object' ? metadata : {}
        });
    } catch (error) {
        console.warn('[AuditLog] Failed to record audit event:', error.message);
        return null;
    }
};

module.exports = {
    ALLOWED_STATUSES,
    getAuditLogModel,
    logAuditEvent
};