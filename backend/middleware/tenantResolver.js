const Tenant = require('../models/Tenant');
const resolveSubdomain = require('../utils/resolveSubdomain');

const tenantResolver = async (req, res, next) => {
    try {
        const rawHost = req.headers.host;
        const subdomain = resolveSubdomain(rawHost);

        console.log(`[TenantResolver] Host: ${rawHost || 'none'} -> Subdomain: ${subdomain || 'null'}`);

        if (!subdomain) {
            return res.status(400).json({
                success: false,
                message: 'No tenant subdomain provided in host header'
            });
        }

        const tenant = await Tenant.findOne({ subdomain });

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: `Tenant '${subdomain}' not found`
            });
        }

        if (tenant.status === 'suspended') {
            return res.status(403).json({
                success: false,
                message: 'Tenant account is suspended'
            });
        }

        req.tenant = tenant;
        next();
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: 'Server error during tenant resolution',
            error: error.message
        });
    }
};

module.exports = tenantResolver;