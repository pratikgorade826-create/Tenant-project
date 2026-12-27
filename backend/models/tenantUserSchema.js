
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
  {
    timestamps: true
  }
);

// Enforce unique email inside each tenant database
tenantUserSchema.index(
  { email: 1 },
  { unique: true }
);

// Create or reuse the User model for the tenant connection
const getTenantUserModel = (tenantDb) => {
  return (
    tenantDb.models.User ||
    tenantDb.model('User', tenantUserSchema)
  );
};

// Export schema and model factory
module.exports = {
  tenantUserSchema,
  getTenantUserModel
};
