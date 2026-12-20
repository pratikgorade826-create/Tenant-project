const express = require('express');
const router = express.Router();
const { tenantAuthChain } = require('../middleware/tenantGuard');

// GET /api/tenant/session - Returns authenticated user + resolved workspace info
router.get('/session', tenantAuthChain, (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user,
        tenant: {
            tenantId: req.tenant.tenantId,
            companyName: req.tenant.companyName,
            subdomain: req.tenant.subdomain,
            dbName: req.tenant.dbName,
            branding: {
                primaryColor: req.tenant.branding?.primaryColor || '#2563eb',
                logo: req.tenant.branding?.logo || ''
            }
        }
    });
});

// GET /api/tenant/dashboard - Confirms isolated tenant DB handle & lists its collections
router.get('/dashboard', tenantAuthChain, async (req, res) => {
    try {
        const dbHandle = req.tenantDb?.db;
        let collections = [];

        if (dbHandle) {
            const found = await dbHandle.listCollections().toArray();
            collections = found.map((col) => col.name);
        }

        return res.status(200).json({
            success: true,
            workspace: {
                tenantId: req.tenant.tenantId,
                companyName: req.tenant.companyName,
                subdomain: req.tenant.subdomain,
                activeDatabase: req.tenant.dbName,
                collectionCount: collections.length,
                collections
            },
            user: {
                userId: req.user.userId,
                email: req.user.email,
                role: req.user.role
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Failed to load tenant dashboard data',
            error: error.message
        });
    }
});

module.exports = router;