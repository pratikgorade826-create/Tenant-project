
const { loadBackendEnv } = require('../config/env');

loadBackendEnv();

const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');

(async () => {
    try {
        await mongoose.connect(
            process.env.MONGO_URI ||
            'mongodb://127.0.0.1:27017/tenantos_master'
        );

        await Tenant.syncIndexes();

        console.log(
            '[INDEX] Tenant master indexes synced:',
            await Tenant.collection.indexes()
        );
    } catch (error) {
        console.error('[INDEX] Verification failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
