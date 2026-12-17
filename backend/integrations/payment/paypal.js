const { config } = require('../../config/env');

function createOrder({ amount, currency, description }) {
  return { id: 'PAYPAL_' + Date.now(), amount, currency: currency || 'USD', status: 'CREATED' };
}

function captureOrder(orderId) {
  return { id: orderId, status: 'COMPLETED' };
}

function refund({ captureId, amount }) {
  return { id: 'REFUND_' + Date.now(), capture_id: captureId, amount, status: 'COMPLETED' };
}

module.exports = { createOrder, captureOrder, refund };
