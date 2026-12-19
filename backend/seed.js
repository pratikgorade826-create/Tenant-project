require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Tenant = require("./models/Tenant");
const bcrypt = require('bcryptjs');
const { getTenantDb } = require('./config/tenantDbManager');
const getTenantUserModel = require('./models/TenantUser');
const getProjectItemModel = require('./models/ProjectItem');

const seedCompanyA = async () => {
    try {
        await connectDB();

        const companyA = {
            tenantId: "T001",
            companyName: "ABC Ltd.",
            subdomain: "company-a",
            dbName: "tenant_a_db",
            status: "active",
            branding: {
                primaryColor: "#2563eb",
                logo: ""
            }
        };

        const companyB = {
            tenantId: 'T002',
            companyName: 'XYZ Pvt. Ltd.',
            subdomain: 'company-b',
            dbName: 'tenant_b_db',
            status: 'active',
            branding: {
                primaryColor: '#16a34a',
                logo: ''
            }
        };

        await Tenant.updateOne(
            { tenantId: companyA.tenantId },
            { $set: companyA },
            { upsert: true, runValidators: true }
        );

        console.log("Seeded Company A");

        await Tenant.updateOne(
            { tenantId: companyB.tenantId },
            { $set: companyB },
            { upsert: true, runValidators: true }
        );

        console.log('Seeded Company B');

        const hash = await bcrypt.hash('password123', 10);

        // Company A
        const tenantAConnection = getTenantDb('tenant_a_db');
        await tenantAConnection.asPromise();

        const UserA = getTenantUserModel(tenantAConnection);

        await UserA.deleteMany({});

        await UserA.create({
            name: 'Alice Admin',
            email: 'admin@companya.com',
            passwordHash: hash,
            role: 'admin'
        });

        // Company B
        const tenantBConnection = getTenantDb('tenant_b_db');
        await tenantBConnection.asPromise();

        const UserB = getTenantUserModel(tenantBConnection);

        await UserB.deleteMany({});

        await UserB.create({
            name: 'Bob Admin',
            email: 'admin@companyb.com',
            passwordHash: hash,
            role: 'admin'
        });

        console.log('Tenant admin users seeded successfully');
    } catch (error) {
        console.error("Company A seeding failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedCompanyA();