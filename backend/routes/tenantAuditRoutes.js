const express = require('express');
const router = express.Router();
const { tenantAuthChain, requireRole } = require('../middleware/tenantGuard');
const { ALLOWED_STATUSES, getAuditLogModel } = require('../utils/auditLogger');

// GET /api/tenant/audit-logs - Admin-only paginated query of active tenant audit logs
router.get('/', tenantAuthChain, requireRole('admin'), async (req, res) => {
    try {
        const rawPage = Number.parseInt(req.query.page, 10);
        const rawLimit = Number.parseInt(req.query.limit, 10);
        const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
        const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
        const skip = (page - 1) * limit;

        const filter = { tenantId: req.tenant.tenantId };

        if (typeof req.query.action === 'string' && req.query.action.trim()) {
            filter.action = req.query.action.trim();
        }

        if (typeof req.query.status === 'string' && req.query.status.trim()) {
            const normalizedStatus = req.query.status.trim().toLowerCase();
            if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
                return res.status(400).json({
                    success: false,
                    message: `Invalid status filter. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
                });
            }
            filter.status = normalizedStatus;
        }

        if (typeof req.query.actorEmail === 'string' && req.query.actorEmail.trim()) {
            filter.actorEmail = req.query.actorEmail.trim().toLowerCase();
        }

        const AuditLog = getAuditLogModel(req.tenantDb);
        const [logs, total] = await Promise.all([
            AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            AuditLog.countDocuments(filter)
        ]);

        return res.status(200).json({
            success: true,
            activeDatabase: req.tenant.dbName,
            pagination: {
                page,
                limit,
                total,
                totalPages: total === 0 ? 0 : Math.ceil(total / limit)
            },
            logs
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch tenant audit logs',
            error: error.message
        });
    }
});

module.exports = router;