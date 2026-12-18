const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (!secret || !secret.trim()) {
        throw new Error('JWT_SECRET is not configured in environment variables');
    }
    return secret;
};

const signTenantToken = ({ userId, email, role, tenantId, subdomain }) => {
    if (!userId || !tenantId || !subdomain) {
        throw new Error('userId, tenantId, and subdomain are required to sign a tenant token');
    }

    return jwt.sign(
        {
            userId: String(userId),
            email: email || '',
            role: role || 'user',
            tenantId: String(tenantId),
            subdomain: String(subdomain).trim().toLowerCase()
        },
        getJwtSecret(),
        { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
};


const verifyTenantToken = (token) => {
    return jwt.verify(token, getJwtSecret());
};

module.exports = { signTenantToken, verifyTenantToken };