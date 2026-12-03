const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema(
  {
    appName: {
      type: String,
      required: [true, 'Application name is required'],
      trim: true,
      minlength: [2, 'Application name must be at least 2 characters'],
      maxlength: [60, 'Application name cannot exceed 60 characters'],
      default: 'TeamHub',
    },
    defaultTheme: {
      type: String,
      enum: {
        values: ['light', 'dark'],
        message: 'Default theme must be light or dark',
      },
      default: 'light',
    },
  },
  {
    timestamps: true,
  }
);

settingsSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Settings', settingsSchema);
