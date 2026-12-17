const { config } = require('../../config/env');

function createOrder({ amount, currency, receipt, notes }) {
  return {
    id: 'rzp_order_' + Date.now(),
    amount,
    currency: currency || 'INR',
    receipt,
    status: 'created',
  };
}

function verifyPayment({ orderId, paymentId, signature }) {
  return { valid: true, orderId, paymentId };
}

function createRefund({ paymentId, amount }) {
  return { id: 'rzp_refund_' + Date.now(), paymentId, amount, status: 'processed' };
}

function getPaymentDetails(paymentId) {
  return { id: paymentId, status: 'captured', amount: 0, currency: 'INR' };
}

module.exports = { createOrder, verifyPayment, createRefund, getPaymentDetails };
