const express = require('express');
const router = express.Router();
const { tenantAuthChain, requireRole } = require('../middleware/tenantGuard');
const { ALLOWED_STATUSES, getAuditLogModel } = require('../utils/auditLogger');

// GET /api/tenant/audit-logs/summary - Admin-only aggregated audit stats for dashboard
router.get('/summary', tenantAuthChain, requireRole('admin'), async (req, res) => {
    try {
        let windowDays = 30;
        const match = { tenantId: String(req.tenant.tenantId) };

        if (req.query.days !== undefined) {
            const rawDays = String(req.query.days).trim().toLowerCase();
            if (rawDays === 'all') {
                windowDays = null;
            } else if (/^\d+$/.test(rawDays)) {
                const parsed = Number.parseInt(rawDays, 10);
                if (parsed < 1 || parsed > 365) {
                    return res.status(400).json({
                        success: false,
                        message: 'Query parameter "days" must be an integer between 1 and 365, or "all"'
                    });
                }
                windowDays = parsed;
            } else {
                return res.status(400).json({
                    success: false,
                    message: 'Query parameter "days" must be an integer between 1 and 365, or "all"'
                });
            }
        }

        if (windowDays !== null) {
            const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
            match.createdAt = { $gte: since };
        }

        const AuditLog = getAuditLogModel(req.tenantDb);
        const [result] = await AuditLog.aggregate([
            { $match: match },
            {
                $facet: {
                    total: [{ $count: 'count' }],
                    byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
                    topActions: [
                        { $group: { _id: '$action', count: { $sum: 1 } } },
                        { $sort: { count: -1, _id: 1 } },
                        { $limit: 10 },
                        { $project: { _id: 0, action: '$_id', count: 1 } }
                    ],
                    recentDenied: [
                        { $match: { status: 'denied' } },
                        { $sort: { createdAt: -1 } },
                        { $limit: 5 },
                        {
                            $project: {
                                _id: 1,
                                action: 1,
                                actorId: 1,
                                actorEmail: 1,
                                actorRole: 1,
                                resourceType: 1,
                                resourceId: 1,
                                createdAt: 1,
                                metadata: 1
                            }
                        }
                    ]
                }
            }
        ]);

        const byStatus = { success: 0, denied: 0, failure: 0 };
        for (const row of result?.byStatus || []) {
            if (Object.prototype.hasOwnProperty.call(byStatus, row._id)) {
                byStatus[row._id] = row.count;
            }
        }

        const totalEvents = result?.total?.[0]?.count || 0;

        return res.status(200).json({
            success: true,
            activeDatabase: req.tenant.dbName,
            windowDays,
            summary: {
                totalEvents,
                byStatus,
                topActions: result?.topActions || [],
                recentDenied: result?.recentDenied || []
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to generate tenant audit summary',
            error: error.message
        });
    }
});

// GET /api/tenant/audit-logs - Admin-only paginated query of active tenant audit logs
router.get('/', tenantAuthChain, requireRole('admin'), async (req, res) => {
    try {
        const rawPage = Number.parseInt(req.query.page, 10);
        const rawLimit = Number.parseInt(req.query.limit, 10);
        const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
        const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
        const skip = (page - 1) * limit;

        const filter = { tenantId: String(req.tenant.tenantId) };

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