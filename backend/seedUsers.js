
require('dotenv').config();

const mongoose = require('mongoose');
const Tenant = require('./models/Tenant');

(async () => {
    try {
        await mongoose.connect(
            process.env.MONGO_URI ||
            'mongodb://127.0.0.1:27017/tenantos_master'
        );

        console.log('[SEED] Connected to master database');

        const tenants = await Tenant.find({ status: 'active' });

        console.log(`[SEED] Found ${tenants.length} active tenants`);
    } catch (err) {
        console.error('[SEED] Error:', err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
