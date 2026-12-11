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
        trim: true
    },

    dbName: {
        type: String,
        required: true
    }
});

module.exports = mongoose.model("Tenant", tenantSchema);
