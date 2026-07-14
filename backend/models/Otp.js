// ============================================
// OTP MODEL SCHEMA
// ============================================

const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number'],
      index: true
    },

    otp: {
      type: String,
      required: [true, 'OTP is required']
    },

    signupData: {
      name: { type: String, required: true },
      email: { type: String, required: true },
      password: { type: String, required: true },
      role: { type: String, enum: ['user', 'owner'], required: true },
      phone: { type: String, required: true }
    },

    expiresAt: {
      type: Date,
      required: true
    },

    attempts: {
      type: Number,
      default: 0,
      max: 5
    },

    verified: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// TTL Index - auto-delete expired OTPs
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Compound index for fast phone lookups
otpSchema.index({ phone: 1, createdAt: -1 });

module.exports = mongoose.model('Otp', otpSchema);