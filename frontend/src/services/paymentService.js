import api from './api';

export const paymentService = {
  // Demo payment (QR-based)
  async demoProcessPayment(bookingId, paymentType) {
    return api.post('/payments/demo', { bookingId, paymentType });
  },

  // Payment summary
  async getPaymentSummary(bookingId) {
    return api.get(`/payments/summary/${bookingId}`);
  },

  // Payment history
  async getBookingPayments(bookingId) {
    return api.get(`/payments/history/${bookingId}`);
  },

  // Future: Razorpay methods (kept for easy swap)
  // async getKey() { return api.get('/payments/key'); },
  // async createOrder(bookingId, paymentType) { return api.post('/payments/create-order', { bookingId, paymentType }); },
  // async verifyPayment(data) { return api.post('/payments/verify', data); },
};

export default paymentService;
