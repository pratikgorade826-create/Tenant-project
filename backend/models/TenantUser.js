
const mongoose = require('mongoose');

const tenantUserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    passwordHash: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'member'],
        default: 'member'
    }
}, { timestamps: true });

module.exports = (tenantConn) =>
    tenantConn.models.TenantUser ||
    tenantConn.model('TenantUser', tenantUserSchema);
