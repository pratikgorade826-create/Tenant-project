
const mongoose = require('mongoose');

const tenantUserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    email: {
      type: String,
      required: true,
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
    },
    tenantId: {
      type: String,
      required: true
    }
  },
  { timestamps: true }
);

tenantUserSchema.index({ email: 1 }, { unique: true });

module.exports = { tenantUserSchema };

