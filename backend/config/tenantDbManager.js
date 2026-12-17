const mongoose = require('mongoose');

const connectionCache = new Map();

const getTenantDb = (dbName) => {
    if (!dbName) {
        throw new Error('Tenant dbName is required');
    }

    if (connectionCache.has(dbName)) {
        return connectionCache.get(dbName);
    }

    const baseUri = process.env.MONGO_BASE_URI ||
        'mongodb://127.0.0.1:27017';

    const tenantConn = mongoose.createConnection(
        `${baseUri}/${dbName}`,
        {
            maxPoolSize: 10
        }
    );

    connectionCache.set(dbName, tenantConn);

    return tenantConn;
};

module.exports = { getTenantDb };