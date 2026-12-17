const mongoose = require('mongoose');

const getTenantDb = (dbName) => {
    if (!dbName) {
        throw new Error('Tenant dbName is required');
    }

    const tenantConn = mongoose.createConnection(
        `mongodb://127.0.0.1:27017/${dbName}`
    );

    return tenantConn;
};

module.exports = { getTenantDb };