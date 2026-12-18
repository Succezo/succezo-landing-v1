// These legacy fixtures do not contact a payment processor.
function requireSimulation() {
  if (process.env.NODE_ENV !== 'test' || process.env.BOOKME_SIMULATE_PAYMENTS !== '1') {
    throw new Error('Payment simulation disabled. Use the configured payment integration.');
  }
}

function createOrder({ amount, currency, description }) {
  requireSimulation();
  return { id: 'PAYPAL_' + Date.now(), amount, currency: currency || 'USD', status: 'CREATED' };
}

function captureOrder(orderId) {
  requireSimulation();
  return { id: orderId, status: 'COMPLETED' };
}

function refund({ captureId, amount }) {
  requireSimulation();
  return { id: 'REFUND_' + Date.now(), capture_id: captureId, amount, status: 'COMPLETED' };
}

module.exports = { createOrder, captureOrder, refund };
