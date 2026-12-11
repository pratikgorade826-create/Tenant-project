const mongoose = require("mongoose");

const tenantSchema = new mongoose.Schema({
    tenantId: {
        type: String,
        required: true,
        unique: true
    },

    companyName: {
        type: String,
        required: true
    },

    subdomain: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        match: /^[a-z0-9-]+$/
    },

    dbName: {
        type: String,
        required: true
    },

    status: {
        type: String,
        enum: ["active", "suspended"],
        default: "active"
    },

    branding: {
        primaryColor: {
            type: String,
            default: "#2563eb"
        },
        logo: {
            type: String,
            default: ""
        }
    }

}, { timestamps: true });

module.exports = mongoose.model("Tenant", tenantSchema);
