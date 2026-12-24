const bcrypt = require('bcryptjs');
const getTenantUserModel = require('../models/TenantUser');
const { signTenantToken } = require('../utils/jwtHelper');

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
            return res.status(400).json({
                success: false,
                message: 'Email and password are required'
            });
        }

        const TenantUser = getTenantUserModel(req.tenantDb);
        const user = await TenantUser.findOne({ email: email.trim().toLowerCase() });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid email or password'
            });
        }

        const token = signTenantToken({
            userId: user._id,
            email: user.email,
            role: user.role,
            tenantId: req.tenant.tenantId,
            subdomain: req.tenant.subdomain
        });

        return res.status(200).json({
            success: true,
            token,
            user: {
                userId: String(user._id),
                name: user.name,
                email: user.email,
                role: user.role,
                tenantId: req.tenant.tenantId,
                subdomain: req.tenant.subdomain
            },
            tenant: {
                tenantId: req.tenant.tenantId,
                companyName: req.tenant.companyName,
                subdomain: req.tenant.subdomain,
                branding: {
                    primaryColor: req.tenant.branding?.primaryColor || '#2563eb',
                    logo: req.tenant.branding?.logo || ''
                }
            }
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
