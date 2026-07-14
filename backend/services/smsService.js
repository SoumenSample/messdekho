// ============================================
// SMS SERVICE - Provider Abstraction Layer
// ============================================
//
// Current: logs OTP to console for development.
// To integrate MSG91: replace sendOTP body with MSG91 API call.
// To integrate Twilio: replace sendOTP body with Twilio SDK call.
//
// ============================================

const sendOTP = async (phone, otp) => {
  try {
    console.log('============================================');
    console.log(`  OTP for +91${phone} is ${otp}`);
    console.log('============================================');

    return { success: true, message: 'OTP sent successfully' };
  } catch (error) {
    console.error('SMS send error:', error.message);
    return { success: false, message: 'Failed to send OTP' };
  }
};

module.exports = { sendOTP };