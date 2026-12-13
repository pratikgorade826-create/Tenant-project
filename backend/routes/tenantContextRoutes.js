const express = require('express');
const router = express.Router();
const tenantResolver = require('../middleware/tenantResolver');

router.get('/me', tenantResolver, (req, res) => {
    const { tenantId, companyName, subdomain, branding } = req.tenant;

    res.status(200).json({
        success: true,
        tenant: {
            tenantId,
            companyName,
            subdomain,
            branding: {
                primaryColor: branding?.primaryColor || '#2563eb',
                logo: branding?.logo || ''
            }
        }
    });
});

module.exports = router;