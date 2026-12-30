const bcrypt = require('bcryptjs');
const getTenantUserModel = require('../models/TenantUser');
const { signTenantToken } = require('../utils/jwtHelper');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const MAX_NAME_LENGTH = 80;

const buildAuthResponse = (user, tenant) => {
    const token = signTenantToken({
        userId: user._id,
        email: user.email,
        role: user.role,
        tenantId: tenant.tenantId,
        subdomain: tenant.subdomain
    });

    return {
        success: true,
        token,
        user: {
            userId: String(user._id),
            name: user.name,
            email: user.email,
            role: user.role,
            tenantId: tenant.tenantId,
            subdomain: tenant.subdomain
        },
        tenant: {
            tenantId: tenant.tenantId,
            companyName: tenant.companyName,
            subdomain: tenant.subdomain,
            branding: {
                primaryColor: tenant.branding?.primaryColor || '#2563eb',
                logo: tenant.branding?.logo || ''
            }
        }
    };
};

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== 'string' ||
            !email.trim() ||
            typeof password !== 'string' ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Email and password required'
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

        return res.status(200).json(buildAuthResponse(user, req.tenant));
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

exports.register = async (req, res, next) => {
    try {
        const { name, email, password } = req.body || {};

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            typeof email !== 'string' ||
            !email.trim() ||
            !password ||
            typeof password !== 'string' ||
            password.length < MIN_PASSWORD_LENGTH
        ) {
            return res.status(400).json({
                success: false,
                message: 'Name, email, and password (min 6 chars) required'
            });
        }

        const cleanName = name.trim();
        if (cleanName.length > MAX_NAME_LENGTH) {
            return res.status(400).json({
                success: false,
                message: `Full name must be at most ${MAX_NAME_LENGTH} characters`
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        if (!EMAIL_REGEX.test(normalizedEmail)) {
            return res.status(400).json({
                success: false,
                message: 'Please enter a valid email address'
            });
        }

        const User = getTenantUserModel(req.tenantDb);

        if (await User.findOne({ email: normalizedEmail })) {
            return res.status(409).json({
                success: false,
                message: 'User already exists in this workspace'
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({
            name: cleanName,
            email: normalizedEmail,
            passwordHash,
            role: 'member'
        });

        return res.status(201).json(buildAuthResponse(user, req.tenant));
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({
                success: false,
                message: 'User already exists in this workspace'
            });
        }

        if (typeof next === 'function') {
            return next(err);
        }

        return res.status(500).json({
            success: false,
            message: err.message
        });
    }
};
