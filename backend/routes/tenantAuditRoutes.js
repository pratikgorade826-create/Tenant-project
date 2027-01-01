const express = require('express');
const router = express.Router();
const { tenantAuthChain, requireRole } = require('../middleware/tenantGuard');
const { ALLOWED_STATUSES, getAuditLogModel, logAuditEvent } = require('../utils/auditLogger');
const { buildCsvDocument } = require('../utils/csvHelper');

const parseWindowDays = (rawValue, defaultDays = 30) => {
    if (rawValue === undefined) {
        return { valid: true, windowDays: defaultDays };
    }

    const normalized = String(rawValue).trim().toLowerCase();
    if (normalized === 'all') {
        return { valid: true, windowDays: null };
    }

    if (/^\d+$/.test(normalized)) {
        const parsed = Number.parseInt(normalized, 10);
        if (parsed >= 1 && parsed <= 365) {
            return { valid: true, windowDays: parsed };
        }
    }

    return {
        valid: false,
        message: 'Query parameter "days" must be an integer between 1 and 365, or "all"'
    };
};

const buildAuditFilter = (req, { includeWindow = false } = {}) => {
    const filter = { tenantId: String(req.tenant.tenantId) };
    const applied = {};
    let windowDays = null;

    if (includeWindow) {
        const parsedWindow = parseWindowDays(req.query.days, 30);
        if (!parsedWindow.valid) {
            return { valid: false, message: parsedWindow.message };
        }
        windowDays = parsedWindow.windowDays;
        if (windowDays !== null) {
            filter.createdAt = { $gte: new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000) };
        }
    }

    if (typeof req.query.action === 'string' && req.query.action.trim()) {
        filter.action = req.query.action.trim();
        applied.action = filter.action;
    }

    if (typeof req.query.status === 'string' && req.query.status.trim()) {
        const normalizedStatus = req.query.status.trim().toLowerCase();
        if (!ALLOWED_STATUSES.includes(normalizedStatus)) {
            return {
                valid: false,
                message: `Invalid status filter. Allowed values: ${ALLOWED_STATUSES.join(', ')}`
            };
        }
        filter.status = normalizedStatus;
        applied.status = normalizedStatus;
    }

    if (typeof req.query.actorEmail === 'string' && req.query.actorEmail.trim()) {
        filter.actorEmail = req.query.actorEmail.trim().toLowerCase();
        applied.actorEmail = filter.actorEmail;
    }

    return { valid: true, filter, applied, windowDays };
};

// GET /api/tenant/audit-logs/summary - Admin-only aggregated audit stats for dashboard
router.get('/summary', tenantAuthChain, requireRole('admin'), async (req, res) => {
    try {
        const parsedWindow = parseWindowDays(req.query.days, 30);
        if (!parsedWindow.valid) {
            return res.status(400).json({
                success: false,
                message: parsedWindow.message
            });
        }

        const { windowDays } = parsedWindow;
        const match = { tenantId: String(req.tenant.tenantId) };

        if (windowDays !== null) {
            match.createdAt = { $gte: new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000) };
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

// GET /api/tenant/audit-logs/export - Admin-only formula-safe CSV audit export
router.get('/export', tenantAuthChain, requireRole('admin'), async (req, res) => {
    try {
        const built = buildAuditFilter(req, { includeWindow: true });
        if (!built.valid) {
            return res.status(400).json({
                success: false,
                message: built.message
            });
        }

        let exportLimit = 500;
        if (req.query.limit !== undefined) {
            const rawLimit = String(req.query.limit).trim();
            if (!/^\d+$/.test(rawLimit)) {
                return res.status(400).json({
                    success: false,
                    message: 'Query parameter "limit" must be an integer between 1 and 1000'
                });
            }
            const parsedLimit = Number.parseInt(rawLimit, 10);
            if (parsedLimit < 1 || parsedLimit > 1000) {
                return res.status(400).json({
                    success: false,
                    message: 'Query parameter "limit" must be an integer between 1 and 1000'
                });
            }
            exportLimit = parsedLimit;
        }

        const AuditLog = getAuditLogModel(req.tenantDb);
        const logs = await AuditLog.find(built.filter)
            .sort({ createdAt: -1 })
            .limit(exportLimit)
            .lean();

        const headers = [
            'timestamp',
            'action',
            'status',
            'actorId',
            'actorEmail',
            'actorRole',
            'resourceType',
            'resourceId',
            'ipAddress',
            'metadata'
        ];

        const rows = logs.map((log) => [
            log.createdAt ? new Date(log.createdAt).toISOString() : '',
            log.action || '',
            log.status || '',
            log.actorId || '',
            log.actorEmail || '',
            log.actorRole || '',
            log.resourceType || '',
            log.resourceId || '',
            log.ipAddress || '',
            JSON.stringify(log.metadata || {})
        ]);

        const csv = buildCsvDocument(headers, rows);
        const safeSubdomain = String(req.tenant.subdomain || 'tenant')
            .replace(/[^a-z0-9-]/gi, '')
            .toLowerCase() || 'tenant';
        const dateStamp = new Date().toISOString().slice(0, 10);
        const filename = `audit-logs-${safeSubdomain}-${dateStamp}.csv`;

        await logAuditEvent(req, {
            action: 'audit.exported',
            resourceType: 'audit_log',
            status: 'success',
            metadata: {
                rowCount: logs.length,
                windowDays: built.windowDays,
                limit: exportLimit,
                filters: built.applied
            }
        });

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Export-Row-Count', String(logs.length));

        return res.status(200).send(csv);
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to export tenant audit logs',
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

        const built = buildAuditFilter(req, { includeWindow: false });
        if (!built.valid) {
            return res.status(400).json({
                success: false,
                message: built.message
            });
        }

        const AuditLog = getAuditLogModel(req.tenantDb);
        const [logs, total] = await Promise.all([
            AuditLog.find(built.filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            AuditLog.countDocuments(built.filter)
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