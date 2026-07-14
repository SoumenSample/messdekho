const Razorpay = require('razorpay');
const crypto = require('crypto');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const { AppError } = require('../middleware/errorHandler');

const isRazorpayConfigured = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
const razorpay = isRazorpayConfigured
  ? new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET })
  : null;

// Helper to generate invoice number
const generateInvoice = () => {
  const date = new Date();
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const rand = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  return `INV-${y}${m}-${rand}`;
};

// Helper to calculate months between two dates
const monthsBetween = (d1, d2) => {
  const start = new Date(d1);
  const end = new Date(d2);
  let months = (end.getFullYear() - start.getFullYear()) * 12;
  months += end.getMonth() - start.getMonth();
  return Math.max(0, months);
};

// ============================================
// CREATE RAZORPAY ORDER
// ============================================
exports.createOrder = async (req, res, next) => {
  try {
    if (!isRazorpayConfigured) {
      return res.status(503).json({
        status: 'error',
        message: 'Online payment is currently under maintenance. Please use the demo payment option.',
      });
    }

    const { bookingId, paymentType } = req.body;

    if (!bookingId || !paymentType) {
      return next(new AppError('bookingId and paymentType are required', 400));
    }

    if (!['full', 'monthly'].includes(paymentType)) {
      return next(new AppError('paymentType must be full or monthly', 400));
    }

    const booking = await Booking.findById(bookingId).populate('pg', 'title price');
    if (!booking) {
      return next(new AppError('Booking not found', 404));
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized', 403));
    }

    if (booking.status !== 'approved') {
      return next(new AppError('Payment can only be initiated after owner approval', 400));
    }

    const monthlyRent = booking.monthlyRent || booking.dailyRent * 30 || booking.stayPrice || 0;
    const deposit = booking.rentalDeposit || 1000;
    const totalMonths = booking.totalMonths || Math.max(1, monthsBetween(booking.checkInDate, booking.checkOutDate));

    let amountInPaise;
    let description;
    let monthNumber = null;

    if (paymentType === 'full') {
      amountInPaise = Math.round((monthlyRent * totalMonths + deposit) * 100);
      description = `Full payment for ${totalMonths} month(s) + deposit`;
    } else {
      // Monthly: first payment = rent + deposit, subsequent = rent only
      if (booking.paidMonths >= totalMonths) {
        return next(new AppError('All months already paid', 400));
      }
      const isFirstPayment = !booking.depositPaid;
      monthNumber = (booking.paidMonths || 0) + 1;
      const monthAmount = isFirstPayment ? monthlyRent + deposit : monthlyRent;
      amountInPaise = Math.round(monthAmount * 100);
      description = `Month ${monthNumber} of ${totalMonths}${isFirstPayment ? ' + deposit' : ''}`;
    }

    if (amountInPaise <= 0) {
      return next(new AppError('Invalid payment amount', 400));
    }

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `bk_${bookingId.slice(-8)}_${paymentType}_${Date.now()}`,
      notes: {
        bookingId: booking._id.toString(),
        paymentType,
        monthNumber: monthNumber ? monthNumber.toString() : undefined,
      },
    });

    await Payment.create({
      booking: booking._id,
      user: req.user._id,
      pg: booking.pg._id,
      owner: booking.owner,
      amount: amountInPaise / 100,
      type: paymentType === 'full' ? 'full' : (monthNumber === 1 ? 'deposit' : 'monthly'),
      status: 'created',
      razorpayOrderId: order.id,
      invoiceNumber: generateInvoice(),
      description,
      monthNumber,
    });

    res.status(201).json({
      status: 'success',
      data: {
        orderId: order.id,
        amount: amountInPaise,
        currency: 'INR',
        keyId: process.env.RAZORPAY_KEY_ID,
        bookingId: booking._id,
        description,
        monthlyRent,
        deposit,
        totalMonths,
        paymentType,
      },
    });
  } catch (error) {
    console.error('Create order error:', error);
    next(error);
  }
};

// ============================================
// VERIFY PAYMENT
// ============================================
exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId, paymentType } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return next(new AppError('Missing payment verification parameters', 400));
    }

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return next(new AppError('Payment verification failed', 400));
    }

    // Update payment record
    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (!payment) {
      return next(new AppError('Payment record not found', 404));
    }

    payment.razorpayPaymentId = razorpay_payment_id;
    payment.razorpaySignature = razorpay_signature;
    payment.status = 'captured';
    await payment.save();

    // Update booking
    const booking = await Booking.findById(bookingId || payment.booking);
    if (!booking) {
      return next(new AppError('Booking not found', 404));
    }

    const monthlyRent = booking.monthlyRent || booking.dailyRent * 30 || booking.stayPrice || 0;
    const deposit = booking.rentalDeposit || 1000;
    const totalMonths = booking.totalMonths || Math.max(1, monthsBetween(booking.checkInDate, booking.checkOutDate));

    booking.paidAmount = (booking.paidAmount || 0) + payment.amount;
    booking.remainingAmount = Math.max(0, (monthlyRent * totalMonths + deposit) - booking.paidAmount);

    if (paymentType === 'full') {
      booking.paymentMode = 'full';
      booking.depositPaid = true;
      booking.paidMonths = totalMonths;
      booking.nextDueDate = null;
      booking.status = 'confirmed';
      booking.paymentStatus = 'completed';
      booking.remainingAmount = 0;
    } else {
      booking.paymentMode = 'monthly';
      if (!booking.depositPaid && payment.monthNumber === 1) {
        booking.depositPaid = true;
      }
      booking.paidMonths = (booking.paidMonths || 0) + 1;

      if (booking.paidMonths >= totalMonths) {
        booking.nextDueDate = null;
        booking.status = 'confirmed';
        booking.paymentStatus = 'completed';
        booking.remainingAmount = 0;
      } else {
        const nextDate = new Date(booking.checkInDate);
        nextDate.setMonth(nextDate.getMonth() + booking.paidMonths);
        booking.nextDueDate = nextDate;
        booking.status = 'active';
        booking.paymentStatus = 'partial';
      }
    }

    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Payment verified successfully',
      data: {
        booking,
        payment,
      },
    });
  } catch (error) {
    console.error('Verify payment error:', error);
    next(error);
  }
};

// ============================================
// PAYMENT FAILED
// ============================================
exports.paymentFailed = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, bookingId } = req.body;

    const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
    if (payment) {
      payment.razorpayPaymentId = razorpay_payment_id || null;
      payment.status = 'failed';
      await payment.save();
    }

    const booking = await Booking.findById(bookingId || payment?.booking);
    if (booking) {
      booking.paymentStatus = 'failed';
      await booking.save();
    }

    res.status(200).json({
      status: 'success',
      message: 'Payment failure recorded',
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET PAYMENT HISTORY FOR BOOKING
// ============================================
exports.getBookingPayments = async (req, res, next) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return next(new AppError('Booking not found', 404));
    }

    const bookingUserId = booking.user?._id || booking.user;
    if (bookingUserId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized', 403));
    }

    const payments = await Payment.find({ booking: bookingId, status: 'captured' })
      .sort({ createdAt: 1 });

    res.status(200).json({
      status: 'success',
      data: { payments },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET PAYMENT SUMMARY FOR BOOKING
// ============================================
exports.getPaymentSummary = async (req, res, next) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findById(bookingId)
      .populate('pg', 'title price')
      .populate('user', 'name email');
    if (!booking) {
      return next(new AppError('Booking not found', 404));
    }

    const bookingUserId = booking.user?._id || booking.user;
    if (bookingUserId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return next(new AppError('Not authorized', 403));
    }

    const monthlyRent = booking.monthlyRent || booking.dailyRent * 30 || booking.stayPrice || 0;
    const deposit = booking.rentalDeposit || 1000;
    const totalMonths = booking.totalMonths || Math.max(1, monthsBetween(booking.checkInDate, booking.checkOutDate));

    const payments = await Payment.find({ booking: bookingId, status: 'captured' })
      .sort({ createdAt: 1 });

    res.status(200).json({
      status: 'success',
      data: {
        booking: {
          _id: booking._id,
          status: booking.status,
          paymentMode: booking.paymentMode,
          paymentStatus: booking.paymentStatus,
          depositPaid: booking.depositPaid,
          paidMonths: booking.paidMonths || 0,
          totalMonths,
          nextDueDate: booking.nextDueDate,
          paidAmount: booking.paidAmount || 0,
          remainingAmount: booking.remainingAmount || 0,
          monthlyRent,
          rentalDeposit: deposit,
          checkInDate: booking.checkInDate,
          checkOutDate: booking.checkOutDate,
        },
        payments,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// GET RAZORPAY KEY
// ============================================
exports.getKey = async (req, res) => {
  if (!isRazorpayConfigured) {
    return res.status(503).json({
      status: 'error',
      message: 'Online payment is currently under maintenance. Please use the demo payment option.',
    });
  }
  res.status(200).json({
    status: 'success',
    data: { keyId: process.env.RAZORPAY_KEY_ID },
  });
};

// ============================================
// DEMO PAYMENT - PROCESS (simulates QR scan)
// ============================================
exports.demoProcessPayment = async (req, res, next) => {
  try {
    const { bookingId, paymentType } = req.body;

    if (!bookingId || !paymentType) {
      return next(new AppError('bookingId and paymentType are required', 400));
    }

    if (!['full', 'monthly'].includes(paymentType)) {
      return next(new AppError('paymentType must be full or monthly', 400));
    }

    const booking = await Booking.findById(bookingId).populate('pg', 'title price');
    if (!booking) {
      return next(new AppError('Booking not found', 404));
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return next(new AppError('Not authorized', 403));
    }

    if (booking.status !== 'approved') {
      return next(new AppError('Payment can only be initiated after owner approval', 400));
    }

    const monthlyRent = booking.monthlyRent || booking.dailyRent * 30 || booking.stayPrice || 0;
    const deposit = booking.rentalDeposit || 1000;
    const totalMonths = booking.totalMonths || Math.max(1, monthsBetween(booking.checkInDate, booking.checkOutDate));

    let amount;
    let description;
    let monthNumber = null;

    if (paymentType === 'full') {
      amount = monthlyRent * totalMonths + deposit;
      description = `Full payment for ${totalMonths} month(s) + deposit`;
    } else {
      if (booking.paidMonths >= totalMonths) {
        return next(new AppError('All months already paid', 400));
      }
      const isFirstPayment = !booking.depositPaid;
      monthNumber = (booking.paidMonths || 0) + 1;
      amount = isFirstPayment ? monthlyRent + deposit : monthlyRent;
      description = `Month ${monthNumber} of ${totalMonths}${isFirstPayment ? ' + deposit' : ''}`;
    }

    const txnId = `TXN${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}${String(new Date().getDate()).padStart(2, '0')}${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
    const receiptNo = `RCP-${Date.now().toString().slice(-6)}${Math.floor(Math.random() * 100)}`;

    const payment = await Payment.create({
      booking: booking._id,
      user: req.user._id,
      pg: booking.pg._id,
      owner: booking.owner,
      amount,
      type: paymentType === 'full' ? 'full' : (monthNumber === 1 ? 'deposit' : 'monthly'),
      status: 'captured',
      razorpayOrderId: `demo_${txnId}`,
      razorpayPaymentId: txnId,
      invoiceNumber: receiptNo,
      description,
      monthNumber,
    });

    // Update booking
    booking.paidAmount = (booking.paidAmount || 0) + amount;
    booking.remainingAmount = Math.max(0, (monthlyRent * totalMonths + deposit) - booking.paidAmount);

    if (paymentType === 'full') {
      booking.paymentMode = 'full';
      booking.depositPaid = true;
      booking.paidMonths = totalMonths;
      booking.nextDueDate = null;
      booking.status = 'confirmed';
      booking.paymentStatus = 'completed';
      booking.remainingAmount = 0;
    } else {
      booking.paymentMode = 'monthly';
      if (!booking.depositPaid && monthNumber === 1) {
        booking.depositPaid = true;
      }
      booking.paidMonths = (booking.paidMonths || 0) + 1;

      if (booking.paidMonths >= totalMonths) {
        booking.nextDueDate = null;
        booking.status = 'confirmed';
        booking.paymentStatus = 'completed';
        booking.remainingAmount = 0;
      } else {
        const nextDate = new Date(booking.checkInDate);
        nextDate.setMonth(nextDate.getMonth() + booking.paidMonths);
        booking.nextDueDate = nextDate;
        booking.status = 'active';
        booking.paymentStatus = 'partial';
      }
    }

    await booking.save();

    res.status(200).json({
      status: 'success',
      message: 'Demo payment processed successfully',
      data: {
        transactionId: txnId,
        receiptNumber: receiptNo,
        amount,
        paymentType,
        monthNumber,
        totalMonths,
        paymentDate: new Date().toISOString().split('T')[0],
        paymentTime: new Date().toLocaleTimeString('en-IN'),
        booking,
        payment,
      },
    });
  } catch (error) {
    console.error('Demo payment error:', error);
    next(error);
  }
};
