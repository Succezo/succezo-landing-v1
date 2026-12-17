const { config } = require('../../config/env');

function createOrder({ orderId, amount, customer }) {
  return {
    cf_order_id: 'cf_' + Date.now(),
    order_id: orderId,
    amount,
    status: 'ACTIVE',
  };
}

function getPaymentStatus(orderId) {
  return { order_id: orderId, order_status: 'PAID', payment_status: 'SUCCESS' };
}

module.exports = { createOrder, getPaymentStatus };
