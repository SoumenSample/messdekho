// ============================================
// OTP ROUTES
// ============================================

const express = require('express');
const router = express.Router();

const otpController = require('../controllers/otpController');

// POST /api/otp/send - Send OTP to phone number
router.post('/send', otpController.sendOtp);

// POST /api/otp/verify - Verify OTP and create user
router.post('/verify', otpController.verifyOtp);

module.exports = router;