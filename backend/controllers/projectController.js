const mongoose = require('mongoose');
const { getTenantDb } = require('../config/tenantDbManager');
const getProjectItemModel = require('../models/ProjectItem');

const getProjectModel = (req, res) => {
    if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return null;
    }
    if (req.tenant?.status === 'suspended') {
        res.status(403).json({ success: false, message: 'Tenant account is suspended' });
        return null;
    }
    const tenantDb = req.tenantDb || (req.tenant?.dbName ? getTenantDb(req.tenant.dbName) : null);
    if (!tenantDb) {
        res.status(500).json({ success: false, message: 'Tenant database connection unavailable' });
        return null;
    }
    return getProjectItemModel(tenantDb);
};

const handleError = (res, error) => {
    const status = error.name === 'ValidationError' || error.name === 'CastError' ? 400 : 500;
    return res.status(status).json({ success: false, message: error.message });
};

exports.createProject = async (req, res) => {
    try {
        const ProjectItem = getProjectModel(req, res);
        if (!ProjectItem) return;

        const { title, description, status, priority } = req.body || {};
        if (typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({ success: false, message: 'Project title is required' });
        }

        const project = await ProjectItem.create({
            title: title.trim(),
            ...(typeof description === 'string' && { description: description.trim() }),
            ...(status !== undefined && { status }),
            ...(priority !== undefined && { priority })
        });
        return res.status(201).json({ success: true, project });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.getProjects = async (req, res) => {
    try {
        const ProjectItem = getProjectModel(req, res);
        if (!ProjectItem) return;

        const projects = await ProjectItem.find().sort({ createdAt: -1 });
        return res.status(200).json({ success: true, projects });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.getProjectById = async (req, res) => {
    try {
        const ProjectItem = getProjectModel(req, res);
        if (!ProjectItem) return;
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid project ID' });
        }

        const project = await ProjectItem.findById(req.params.id);
        if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
        return res.status(200).json({ success: true, project });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.updateProject = async (req, res) => {
    try {
        const ProjectItem = getProjectModel(req, res);
        if (!ProjectItem) return;
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid project ID' });
        }

        const { title, description, status, priority } = req.body || {};
        const updates = {};
        if (title !== undefined) {
            if (typeof title !== 'string' || !title.trim()) {
                return res.status(400).json({ success: false, message: 'Project title cannot be empty' });
            }
            updates.title = title.trim();
        }
        if (description !== undefined) {
            if (typeof description !== 'string') {
                return res.status(400).json({ success: false, message: 'Description must be a string' });
            }
            updates.description = description.trim();
        }
        if (status !== undefined) {
            if (!VALID_STATUSES.includes(status)) {
                return res.status(400).json({ success: false, message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}` });
            }
            updates.status = status;
        }
        if (priority !== undefined) {
            if (!VALID_PRIORITIES.includes(priority)) {
                return res.status(400).json({ success: false, message: `Invalid priority. Allowed values: ${VALID_PRIORITIES.join(', ')}` });
            }
            updates.priority = priority;
        }
        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ success: false, message: 'Provide title, description, status, or priority to update' });
        }

        const project = await ProjectItem.findByIdAndUpdate(
            req.params.id,
            { $set: updates },
            { new: true, runValidators: true }
        );
        if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
        return res.status(200).json({ success: true, project });
    } catch (error) {
        return handleError(res, error);
    }
};

exports.deleteProject = async (req, res) => {
    try {
        const ProjectItem = getProjectModel(req, res);
        if (!ProjectItem) return;
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: 'Invalid project ID' });
        }

        const project = await ProjectItem.findByIdAndDelete(req.params.id);
        if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
        return res.status(200).json({ success: true, message: 'Project deleted successfully' });
    } catch (error) {
        return handleError(res, error);
    }
};
