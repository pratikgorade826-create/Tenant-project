require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("./config/db");
const Tenant = require("./models/Tenant");

const seedCompanyA = async () => {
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

    console.log("Company A data prepared:", companyA);
};

seedCompanyA();