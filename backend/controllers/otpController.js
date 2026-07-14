// ============================================
// OTP CONTROLLER
// ============================================

const bcryptjs = require('bcryptjs');
const Otp = require('../models/Otp');
const { User } = require('../models');
const { generateOTP } = require('../utils/generateOTP');
const { sendOTP } = require('../services/smsService');
const { generateToken } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const MAX_RESEND = 3;
const MAX_ATTEMPTS = 5;
const OTP_EXPIRY_SECONDS = 60;
const RATE_LIMIT_MINUTES = 5;

// ============================================
// SEND OTP
// ============================================
exports.sendOtp = async (req, res, next) => {
  try {
    const { phone, name, email, password, role } = req.body;

    // Validate required fields
    if (!phone || !name || !email || !password || !role) {
      return next(new AppError('All fields are required', 400));
    }

    // Validate phone format
    if (!/^[0-9]{10}$/.test(phone)) {
      return next(new AppError('Please provide a valid 10-digit phone number', 400));
    }

    // Validate email format
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return next(new AppError('Please provide a valid email', 400));
    }

    // Validate password length
    if (typeof password !== 'string' || password.length < 6) {
      return next(new AppError('Password must be at least 6 characters', 400));
    }

    // Only user and owner roles allowed via OTP
    if (!['user', 'owner'].includes(role)) {
      return next(new AppError('Invalid role for signup', 400));
    }

    // Check if user already exists
    const emailExists = await User.findOne({ email: email.toLowerCase() });
    if (emailExists) {
      return next(new AppError('Email already exists', 400));
    }

    const phoneExists = await User.findOne({ phone });
    if (phoneExists) {
      return next(new AppError('Phone number already exists', 400));
    }

    // Rate limiting: max 3 OTP sends per phone in 5 minutes
    const fiveMinAgo = new Date(Date.now() - RATE_LIMIT_MINUTES * 60 * 1000);
    const recentOtps = await Otp.countDocuments({
      phone,
      createdAt: { $gte: fiveMinAgo }
    });

    if (recentOtps >= MAX_RESEND) {
      return next(new AppError(`Too many requests. Please try again after ${RATE_LIMIT_MINUTES} minutes`, 429));
    }

    // Generate OTP
    const otp = generateOTP();

    // Hash OTP before storing
    const salt = await bcryptjs.genSalt(10);
    const hashedOtp = await bcryptjs.hash(otp, salt);

    // Hash password (same as register flow)
    const hashedPassword = await bcryptjs.hash(password, salt);

    // Save OTP record with signup data
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_SECONDS * 1000);

    await Otp.create({
      phone,
      otp: hashedOtp,
      signupData: {
        name: name.trim(),
        email: email.toLowerCase().trim(),
        password: hashedPassword,
        role,
        phone
      },
      expiresAt,
      attempts: 0,
      verified: false
    });

    // Send OTP via SMS service
    await sendOTP(phone, otp);

    // Mask phone for response
    const maskedPhone = phone.slice(0, 5).replace(/[0-9]/g, 'X') + phone.slice(5);

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully',
      data: {
        phone: maskedPhone,
        expiresIn: OTP_EXPIRY_SECONDS
      }
    });

  } catch (error) {
    console.error('Send OTP error:', error);
    next(error);
  }
};

// ============================================
// VERIFY OTP
// ============================================
exports.verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp } = req.body;

    // Validate input
    if (!phone || !otp) {
      return next(new AppError('Phone and OTP are required', 400));
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      return next(new AppError('Please provide a valid phone number', 400));
    }

    if (!/^[0-9]{6}$/.test(otp)) {
      return next(new AppError('Please provide a valid 6-digit OTP', 400));
    }

    // Find latest non-expired, non-verified OTP for this phone
    const otpRecord = await Otp.findOne({
      phone,
      verified: false,
      expiresAt: { $gt: new Date() }
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return next(new AppError('OTP has expired. Please request a new one', 400));
    }

    // Check max attempts
    if (otpRecord.attempts >= MAX_ATTEMPTS) {
      await Otp.deleteOne({ _id: otpRecord._id });
      return next(new AppError('Too many failed attempts. Please request a new OTP', 400));
    }

    // Verify OTP
    const isOtpValid = await bcryptjs.compare(otp, otpRecord.otp);

    if (!isOtpValid) {
      // Increment attempts
      otpRecord.attempts += 1;
      await otpRecord.save();

      const remaining = MAX_ATTEMPTS - otpRecord.attempts;
      return next(new AppError(`Invalid OTP. ${remaining} attempt(s) remaining`, 400));
    }

    // OTP verified — create user
    const { name, email, password, role, phone: signupPhone } = otpRecord.signupData;

    const user = await User.create({
      name,
      email,
      password,
      role,
      phone: signupPhone
    });

    // Mark OTP as verified
    otpRecord.verified = true;
    await otpRecord.save();

    // Generate JWT token
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        token
      }
    });

  } catch (error) {
    console.error('Verify OTP error:', error);
    next(error);
  }
};