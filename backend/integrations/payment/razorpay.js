// These legacy fixtures do not contact a payment processor.
function requireSimulation() {
  if (process.env.NODE_ENV !== 'test' || process.env.BOOKME_SIMULATE_PAYMENTS !== '1') {
    throw new Error('Payment simulation disabled. Use the configured payment integration.');
  }
}

function createOrder({ amount, currency, receipt, notes }) {
  requireSimulation();
  return {
    id: 'rzp_order_' + Date.now(),
    amount,
    currency: currency || 'INR',
    receipt,
    status: 'created',
  };
}

function verifyPayment({ orderId, paymentId, signature }) {
  const { createHmac, timingSafeEqual } = require('node:crypto');
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || typeof signature !== 'string' || !/^[0-9a-f]{64}$/i.test(signature)) {
    return { valid: false };
  }
  const expected = createHmac('sha256', secret).update(orderId + '|' + paymentId).digest();
  return { valid: timingSafeEqual(expected, Buffer.from(signature, 'hex')), orderId, paymentId };
}

function createRefund({ paymentId, amount }) {
  requireSimulation();
  return { id: 'rzp_refund_' + Date.now(), paymentId, amount, status: 'processed' };
}

function getPaymentDetails(paymentId) {
  requireSimulation();
  return { id: paymentId, status: 'captured', amount: 0, currency: 'INR' };
}

module.exports = { createOrder, verifyPayment, createRefund, getPaymentDetails };
