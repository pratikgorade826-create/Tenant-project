
require('dotenv').config();

const mongoose = require('mongoose');
const crypto = require('crypto');
const Tenant = require('./models/Tenant');
const { getTenantUserModel } = require('./models/tenantUserSchema');

const hash = (pw) => {
    const salt = crypto.randomBytes(16).toString('hex');
    return `${salt}:${crypto.scryptSync(pw, salt, 64).toString('hex')}`;
};

(async () => {
    try {
        await mongoose.connect(
            process.env.MONGO_URI ||
            'mongodb://127.0.0.1:27017/tenantos_master'
        );

        const tenants = await Tenant.find({ status: 'active' });

        for (const t of tenants) {
            const tDb = mongoose.connection.useDb(
                t.dbName,
                { useCache: true }
            );

            const User = getTenantUserModel(tDb);
            const adminEmail = `admin@${t.subdomain}.local`;

            await User.updateOne(
                { email: adminEmail },
                {
                    $setOnInsert: {
                        name: `${t.companyName} Admin`,
                        email: adminEmail,
                        passwordHash: hash('Admin@123'),
                        role: 'admin',
                        tenantId: t.tenantId
                    }
                },
                { upsert: true }
            );

            const seededUser = await User.findOne({ email: adminEmail });

            if (!seededUser) {
                throw new Error(`Admin verification failed: ${adminEmail}`);
            }

            console.log(
                `[VERIFY] ${t.dbName} | ${User.collection.name} | ${seededUser.email} | ${seededUser.role}`
            );

            console.log(
                `[SEED] Ready: ${adminEmail} / Admin@123 (${t.dbName})`
            );
        }
    } catch (err) {
        console.error('[SEED] Error:', err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
})();
