const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  createOrder,
  verifyPayment,
  paymentFailed,
  getBookingPayments,
  getPaymentSummary,
  getKey,
  demoProcessPayment,
} = require('../controllers/paymentController');

// Get Razorpay key (public for frontend checkout)
router.get('/key', getKey);

// Create order
router.post('/create-order', protect, createOrder);

// Verify payment
router.post('/verify', protect, verifyPayment);

// Payment failed
router.post('/failed', protect, paymentFailed);

// Demo payment - process directly (no Razorpay)
router.post('/demo', protect, demoProcessPayment);

// Get payment history for booking
router.get('/history/:bookingId', protect, getBookingPayments);

// Get payment summary for booking
router.get('/summary/:bookingId', protect, getPaymentSummary);

module.exports = router;
