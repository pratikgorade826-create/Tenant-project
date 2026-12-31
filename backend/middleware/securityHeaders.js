const crypto = require('crypto');

const SAFE_REQUEST_ID = /^[A-Za-z0-9._-]{8,64}$/;

/**
 * Sets lightweight defensive HTTP security headers without external dependencies.
 */
const securityHeaders = (req, res, next) => {
    res.removeHeader('X-Powered-By');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

    if (process.env.NODE_ENV === 'production') {
        res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    }

    next();
};

const generateRequestId = () => {
    return typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : crypto.randomBytes(16).toString('hex');
};

/**
 * Attaches a validated or newly generated X-Request-Id and logs request completion.
 */
const requestContext = (req, res, next) => {
    const incoming = req.headers?.['x-request-id'];
    const trimmed = typeof incoming === 'string' ? incoming.trim() : '';
    const requestId = SAFE_REQUEST_ID.test(trimmed) ? trimmed : generateRequestId();

    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    const startNs = process.hrtime.bigint();

    if (typeof res.on === 'function') {
        res.on('finish', () => {
            if (process.env.NODE_ENV === 'test') return;

            const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
            const tenantLabel = req.tenant?.subdomain || '-';
            const url = req.originalUrl || req.url || '/';

            console.log(
                `[HTTP] ${req.method} ${url} -> ${res.statusCode} (${durationMs.toFixed(1)}ms) [req:${requestId}] [tenant:${tenantLabel}]`
            );
        });
    }

    next();
};

module.exports = {
    securityHeaders,
    requestContext
};