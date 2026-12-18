// These legacy fixtures do not contact a payment processor.
function requireSimulation() {
  if (process.env.NODE_ENV !== 'test' || process.env.BOOKME_SIMULATE_PAYMENTS !== '1') {
    throw new Error('Payment simulation disabled. Use the configured payment integration.');
  }
}

function createOrder({ orderId, amount, customer }) {
  requireSimulation();
  return {
    cf_order_id: 'cf_' + Date.now(),
    order_id: orderId,
    amount,
    status: 'ACTIVE',
  };
}

function getPaymentStatus(orderId) {
  requireSimulation();
  return { order_id: orderId, order_status: 'PAID', payment_status: 'SUCCESS' };
}

module.exports = { createOrder, getPaymentStatus };
