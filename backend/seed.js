require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Tenant = require("./models/Tenant");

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
    } catch (error) {
        console.error("Company A seeding failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

seedCompanyA();