const mongoose = require('mongoose');
const { loadBackendEnv, buildTenantMongoUri } = require('./env');

const connectionCache = new Map();

const getTenantDb = (dbName) => {
    loadBackendEnv();

    if (!dbName || typeof dbName !== 'string' || !dbName.trim()) {
        throw new Error('Tenant dbName is required');
    }

    const cleanDbName = dbName.trim();
    if (connectionCache.has(cleanDbName)) {
        return connectionCache.get(cleanDbName);
    }

    const tenantConn = mongoose.createConnection(
        buildTenantMongoUri(cleanDbName),
        {
            maxPoolSize: 10
        }
    );

    connectionCache.set(cleanDbName, tenantConn);

    return tenantConn;
};

module.exports = { getTenantDb };