const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const { tenantAuthChain } = require('../middleware/tenantGuard');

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

// GET /api/tenant/records - Lists records only from the active tenant's isolated DB
router.get('/', tenantAuthChain, async (req, res) => {
    try {
        const Record = getRecordModel(req.tenantDb);
        const records = await Record.find({ tenantId: req.tenant.tenantId }).sort({ createdAt: -1 });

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

// POST /api/tenant/records - Creates a record inside the active tenant's isolated DB
router.post('/', tenantAuthChain, async (req, res) => {
    try {
        const { title, description, category } = req.body;

        if (!title || typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Record title is required'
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
            return res.status(403).json({
                success: false,
                message: 'Only an admin or the record creator can delete this record'
            });
        }

        await existing.deleteOne();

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