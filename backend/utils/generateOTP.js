// ============================================
// OTP GENERATOR UTILITY
// ============================================

const crypto = require('crypto');

const generateOTP = () => {
  const buffer = crypto.randomBytes(3);
  const otp = parseInt(buffer.toString('hex'), 16) % 1000000;
  return otp.toString().padStart(6, '0');
};

module.exports = { generateOTP };