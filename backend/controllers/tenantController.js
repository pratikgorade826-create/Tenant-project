const Tenant = require('../models/Tenant');

// Create a new tenant
exports.createTenant = async (req, res) => {
    try {
        const tenant = await Tenant.create(req.body);

        res.status(201).json({
            success: true,
            message: 'Tenant created successfully',
            tenant
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'Tenant with this subdomain or tenant ID already exists'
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
        const tenants = await Tenant.find();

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
