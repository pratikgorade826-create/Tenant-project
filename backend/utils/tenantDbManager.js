const mongoose = require('mongoose');

const getTenantDb = (dbName) => {
    if (!dbName || typeof dbName !== 'string' || !dbName.trim()) {
        throw new Error('Invalid or missing tenant database name');
    }

    if (mongoose.connection.readyState !== 1) {
        throw new Error('Master MongoDB connection is not ready');
    }

    return mongoose.connection.useDb(dbName.trim(), { useCache: true });
};

module.exports = { getTenantDb };