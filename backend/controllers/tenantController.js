const bcrypt = require('bcryptjs');
const Tenant = require('../models/Tenant');
const { getTenantDb } = require('../config/tenantDbManager');
const getTenantUserModel = require('../models/TenantUser');

// Create a new tenant
exports.createTenant = async (req, res) => {
    try {
        const tenant = await Tenant.create(req.body);

        try {
            const tenantConnection = getTenantDb(tenant.dbName);
            await tenantConnection.asPromise();

            const TenantUser = getTenantUserModel(tenantConnection);
            const hashedPassword = await bcrypt.hash('password123', 10);

            await TenantUser.create({
                name: 'Admin',
                email: `admin@${tenant.subdomain}.com`,
                passwordHash: hashedPassword,
                role: 'admin'
            });
        } catch (provisioningError) {
            await Tenant.deleteOne({ _id: tenant._id }).catch(() => {});
            throw new Error(
                `Tenant admin provisioning failed: ${provisioningError.message}`
            );
        }

        res.status(201).json({
            success: true,
            message: 'Tenant created successfully',
            tenant
        });

    } catch (error) {
        if (error.code === 11000) {
            const duplicateField = Object.keys(error.keyPattern || {})[0];

            return res.status(409).json({
                success: false,
                message: `A tenant with this ${duplicateField || 'unique field'} already exists`,
                field: duplicateField || null
            });
        }

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get all tenants
exports.getAllTenants = async (req, res) => {
    try {
        const { status, search } = req.query || {};
        const filter = {};

        if (status !== undefined) {
            if (!['active', 'suspended'].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid status filter. Allowed values are active and suspended'
                });
            }

            filter.status = status;
        }

        if (typeof search === 'string' && search.trim()) {
            const escapedSearch = search
                .trim()
                .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const searchRegex = new RegExp(escapedSearch, 'i');

            filter.$or = [
                { companyName: searchRegex },
                { subdomain: searchRegex }
            ];
        }

        const tenants = await Tenant.find(filter);

        res.status(200).json({
            success: true,
            message: 'Tenants fetched successfully',
            tenants
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update tenant status (active / suspended)
exports.updateTenantStatus = async (req, res) => {
    try {
        const { status } = req.body || {};

        if (!['active', 'suspended'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid tenant status'
            });
        }

        const tenant = await Tenant.findByIdAndUpdate(
            req.params.id,
            { status },
            {
                new: true,
                runValidators: true
            }
        );

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found'
            });
        }

        res.status(200).json({
            success: true,
            tenant
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
