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

        const indexes = await Tenant.collection.indexes();

        console.log('\n========== MONGODB INDEX AUDIT ==========');
        console.log('Database:', mongoose.connection.name);
        console.log('Collection:', Tenant.collection.name);
        console.log('Audit date:', new Date().toISOString());
        console.log('Total indexes:', indexes.length);

        indexes.forEach((index, position) => {
            console.log(`\nIndex ${position + 1}`);
            console.log('Name:', index.name);
            console.log('Keys:', JSON.stringify(index.key));
            console.log('Unique:', index.unique || false);
            console.log('Sparse:', index.sparse || false);
        });

        console.log('\n[INDEX] Launch audit completed successfully.');
        console.log('=========================================\n');
    } catch (error) {
        console.error('[INDEX] Audit failed:', error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
