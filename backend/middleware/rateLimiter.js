const getClientIp = (req) => {
    if (process.env.TRUST_PROXY === 'true') {
        const forwarded = req.headers?.['x-forwarded-for'];
        if (typeof forwarded === 'string' && forwarded.trim()) {
            return forwarded.split(',')[0].trim();
        }
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
};

const getNormalizedHost = (req) => {
    const rawHost = req.headers?.host;
    if (typeof rawHost !== 'string' || !rawHost.trim()) {
        return 'unknown';
    }
    return rawHost.split(':')[0].trim().toLowerCase() || 'unknown';
};

const defaultKeyGenerator = (req, keyPrefix) => {
    return `${keyPrefix}:${getClientIp(req)}:${getNormalizedHost(req)}`;
};

/**
 * Dependency-free in-memory fixed-window rate limiter scoped by IP and tenant host.
 */
const createRateLimiter = (options = {}) => {
    const windowMs = Number.isInteger(options.windowMs) && options.windowMs > 0
        ? options.windowMs
        : 15 * 60 * 1000;
    const max = Number.isInteger(options.max) && options.max > 0 ? options.max : 300;
    const keyPrefix = typeof options.keyPrefix === 'string' && options.keyPrefix.trim()
        ? options.keyPrefix.trim()
        : 'api';
    const message = typeof options.message === 'string' && options.message.trim()
        ? options.message.trim()
        : 'Too many requests, please try again later';
    const skip = typeof options.skip === 'function' ? options.skip : null;
    const maxBuckets = Number.isInteger(options.maxBuckets) && options.maxBuckets > 0
        ? options.maxBuckets
        : 10000;
    const keyGenerator = typeof options.keyGenerator === 'function'
        ? options.keyGenerator
        : (req) => defaultKeyGenerator(req, keyPrefix);

    const buckets = new Map();

    const pruneExpired = (now) => {
        for (const [key, entry] of buckets.entries()) {
            if (entry.resetAt <= now) {
                buckets.delete(key);
            }
        }
    };

    const cleanupTimer = setInterval(() => {
        pruneExpired(Date.now());
    }, Math.max(windowMs, 60000));

    if (typeof cleanupTimer.unref === 'function') {
        cleanupTimer.unref();
    }

    const limiter = (req, res, next) => {
        if (skip && skip(req)) {
            return next();
        }

        const now = Date.now();
        const key = keyGenerator(req);

        if (buckets.size >= maxBuckets && !buckets.has(key)) {
            pruneExpired(now);
        }

        let entry = buckets.get(key);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            buckets.set(key, entry);
        }

        entry.count += 1;

        const remaining = Math.max(0, max - entry.count);
        const resetEpochSec = Math.ceil(entry.resetAt / 1000);

        if (typeof res.setHeader === 'function') {
            res.setHeader('X-RateLimit-Limit', String(max));
            res.setHeader('X-RateLimit-Remaining', String(remaining));
            res.setHeader('X-RateLimit-Reset', String(resetEpochSec));
        }

        if (entry.count > max) {
            const retryAfterSeconds = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
            if (typeof res.setHeader === 'function') {
                res.setHeader('Retry-After', String(retryAfterSeconds));
            }
            if (process.env.NODE_ENV !== 'test') {
                console.warn(`[RateLimit] Blocked ${key} (${entry.count}/${max})`);
            }
            return res.status(429).json({
                success: false,
                message,
                retryAfterSeconds
            });
        }

        return next();
    };

    limiter.resetStore = () => buckets.clear();
    limiter.stopCleanup = () => clearInterval(cleanupTimer);

    return limiter;
};

module.exports = {
    createRateLimiter
};