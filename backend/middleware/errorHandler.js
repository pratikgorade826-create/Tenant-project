/**
 * Handles requests that do not match any mounted route.
 */
const notFoundHandler = (req, res, _next) => {
    return res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

/**
 * Centralized Express error-handling middleware (must keep 4 parameters).
 */
const globalErrorHandler = (err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    // Malformed JSON sent in request body (from express.json())
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            success: false,
            message: 'Invalid JSON payload in request body'
        });
    }

    // MongoDB duplicate key error (e.g., unique subdomain collision)
    if (err.code === 11000) {
        const duplicateFields = Object.keys(err.keyValue || {});
        return res.status(409).json({
            success: false,
            message: duplicateFields.length
                ? `Duplicate value for field(s): ${duplicateFields.join(', ')}`
                : 'Duplicate record already exists'
        });
    }

    // Mongoose schema validation error
    if (err.name === 'ValidationError') {
        const details = Object.values(err.errors || {}).map((e) => e.message);
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: details
        });
    }

    // Invalid MongoDB ObjectId or type cast
    if (err.name === 'CastError') {
        return res.status(400).json({
            success: false,
            message: `Invalid value for field '${err.path}'`
        });
    }

    // JWT-related errors forwarded via next(err)
    if (
        err.name === 'TokenExpiredError' ||
        err.name === 'JsonWebTokenError' ||
        err.name === 'NotBeforeError'
    ) {
        return res.status(401).json({
            success: false,
            message:
                err.name === 'TokenExpiredError'
                    ? 'Token expired, please sign in again'
                    : 'Invalid authentication token'
        });
    }

    const statusCode = err.statusCode || err.status || 500;
    console.error(`[ServerError] ${req.method} ${req.originalUrl} -> ${statusCode}:`, err.message);

    const response = {
        success: false,
        message:
            statusCode === 500 && process.env.NODE_ENV === 'production'
                ? 'Internal server error'
                : err.message || 'Internal server error'
    };

    if (process.env.NODE_ENV === 'development' && err.stack) {
        response.stack = err.stack;
    }

    return res.status(statusCode).json(response);
};

module.exports = {
    notFoundHandler,
    globalErrorHandler
};