const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { tenantAuthChain } = require('../middleware/tenantGuard');
const { logAuditEvent } = require('../utils/auditLogger');

const workspaceRecordSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 120 },
        description: { type: String, default: '', trim: true, maxlength: 500 },
        category: { type: String, default: 'general', trim: true },
        tenantId: { type: String, required: true },
        createdBy: { type: String, required: true },
        createdByEmail: { type: String, default: '' }
    },
    { timestamps: true }
);

// Bind schema lazily to the active tenant's cached Mongoose DB connection
const getRecordModel = (tenantDb) => {
    return tenantDb.models.WorkspaceRecord || tenantDb.model('WorkspaceRecord', workspaceRecordSchema);
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/tenant/records - Lists records from active tenant DB (optional ?category=&search=)
router.get('/', tenantAuthChain, async (req, res) => {
    try {
        const filter = { tenantId: req.tenant.tenantId };

        if (typeof req.query.category === 'string' && req.query.category.trim()) {
            filter.category = req.query.category.trim();
        }

        if (typeof req.query.search === 'string' && req.query.search.trim()) {
            const safeSearch = escapeRegex(req.query.search.trim());
            filter.$or = [
                { title: { $regex: safeSearch, $options: 'i' } },
                { description: { $regex: safeSearch, $options: 'i' } }
            ];
        }

        const Record = getRecordModel(req.tenantDb);
        const records = await Record.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            activeDatabase: req.tenant.dbName,
            count: records.length,
            records
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch workspace records',
            error: error.message
        });
    }
});

// GET /api/tenant/records/:id - Fetches a single record from active tenant DB
router.get('/:id', tenantAuthChain, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid record ID format'
            });
        }

        const Record = getRecordModel(req.tenantDb);
        const record = await Record.findOne({ _id: id, tenantId: req.tenant.tenantId });

        if (!record) {
            return res.status(404).json({
                success: false,
                message: 'Record not found in this workspace'
            });
        }

        return res.status(200).json({
            success: true,
            activeDatabase: req.tenant.dbName,
            record
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to fetch workspace record',
            error: error.message
        });
    }
});

// POST /api/tenant/records - Creates a record and writes an audit event
router.post('/', tenantAuthChain, async (req, res) => {
    try {
        const { title, description, category } = req.body || {};

        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Record title is required'
            });
        }

        if (title.trim().length > 120) {
            return res.status(400).json({
                success: false,
                message: 'Record title cannot exceed 120 characters'
            });
        }

        if (description !== undefined && (typeof description !== 'string' || description.trim().length > 500)) {
            return res.status(400).json({
                success: false,
                message: 'Record description must be a string up to 500 characters'
            });
        }

        const Record = getRecordModel(req.tenantDb);
        const record = await Record.create({
            title: title.trim(),
            description: typeof description === 'string' ? description.trim() : '',
            category: typeof category === 'string' && category.trim() ? category.trim() : 'general',
            tenantId: req.tenant.tenantId,
            createdBy: req.user.userId,
            createdByEmail: req.user.email
        });

        await logAuditEvent(req, {
            action: 'record.created',
            resourceType: 'workspace_record',
            resourceId: record._id,
            status: 'success',
            metadata: {
                title: record.title,
                category: record.category
            }
        });

        return res.status(201).json({
            success: true,
            activeDatabase: req.tenant.dbName,
            record
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to create workspace record',
            error: error.message
        });
    }
});

// PATCH /api/tenant/records/:id - Updates a record if requester is owner or admin
router.patch('/:id', tenantAuthChain, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid record ID format'
            });
        }

        const Record = getRecordModel(req.tenantDb);
        const existing = await Record.findOne({ _id: id, tenantId: req.tenant.tenantId });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Record not found in this workspace'
            });
        }

        if (req.user.role !== 'admin' && existing.createdBy !== req.user.userId) {
            await logAuditEvent(req, {
                action: 'record.update_denied',
                resourceType: 'workspace_record',
                resourceId: id,
                status: 'denied',
                metadata: { reason: 'not_owner_or_admin' }
            });

            return res.status(403).json({
                success: false,
                message: 'Only an admin or the record creator can update this record'
            });
        }

        const body = req.body && typeof req.body === 'object' ? req.body : {};
        const updatedFields = [];

        if (Object.prototype.hasOwnProperty.call(body, 'title')) {
            if (typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 120) {
                return res.status(400).json({
                    success: false,
                    message: 'Record title must be a non-empty string up to 120 characters'
                });
            }
            existing.title = body.title.trim();
            updatedFields.push('title');
        }

        if (Object.prototype.hasOwnProperty.call(body, 'description')) {
            if (typeof body.description !== 'string' || body.description.trim().length > 500) {
                return res.status(400).json({
                    success: false,
                    message: 'Record description must be a string up to 500 characters'
                });
            }
            existing.description = body.description.trim();
            updatedFields.push('description');
        }

        if (Object.prototype.hasOwnProperty.call(body, 'category')) {
            if (typeof body.category !== 'string' || !body.category.trim()) {
                return res.status(400).json({
                    success: false,
                    message: 'Record category must be a non-empty string'
                });
            }
            existing.category = body.category.trim();
            updatedFields.push('category');
        }

        if (updatedFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Provide at least one updatable field: title, description, or category'
            });
        }

        await existing.save();

        await logAuditEvent(req, {
            action: 'record.updated',
            resourceType: 'workspace_record',
            resourceId: existing._id,
            status: 'success',
            metadata: { updatedFields }
        });

        return res.status(200).json({
            success: true,
            activeDatabase: req.tenant.dbName,
            record: existing
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to update workspace record',
            error: error.message
        });
    }
});

// DELETE /api/tenant/records/:id - Deletes a record if requester is owner or admin
router.delete('/:id', tenantAuthChain, async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid record ID format'
            });
        }

        const Record = getRecordModel(req.tenantDb);
        const existing = await Record.findOne({ _id: id, tenantId: req.tenant.tenantId });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Record not found in this workspace'
            });
        }

        if (req.user.role !== 'admin' && existing.createdBy !== req.user.userId) {
            await logAuditEvent(req, {
                action: 'record.delete_denied',
                resourceType: 'workspace_record',
                resourceId: id,
                status: 'denied',
                metadata: { reason: 'not_owner_or_admin' }
            });

            return res.status(403).json({
                success: false,
                message: 'Only an admin or the record creator can delete this record'
            });
        }

        const deletedSnapshot = {
            title: existing.title,
            category: existing.category
        };

        await existing.deleteOne();

        await logAuditEvent(req, {
            action: 'record.deleted',
            resourceType: 'workspace_record',
            resourceId: id,
            status: 'success',
            metadata: deletedSnapshot
        });

        return res.status(200).json({
            success: true,
            message: 'Record deleted',
            deletedId: id,
            activeDatabase: req.tenant.dbName
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to delete workspace record',
            error: error.message
        });
    }
});

module.exports = router;