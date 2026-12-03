const mongoose = require('mongoose');
const { MODULES } = require('../utils/constants');

const permissionSchema = new mongoose.Schema(
  {
    module: {
      type: String,
      enum: MODULES,
      required: true,
    },
    view: { type: Boolean, default: false },
    create: { type: Boolean, default: false },
    edit: { type: Boolean, default: false },
    delete: { type: Boolean, default: false },
  },
  { _id: false }
);

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Role name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Role name must be at least 2 characters'],
      maxlength: [50, 'Role name cannot exceed 50 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [250, 'Description cannot exceed 250 characters'],
      default: '',
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    permissions: {
      type: [permissionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

roleSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Role', roleSchema);
