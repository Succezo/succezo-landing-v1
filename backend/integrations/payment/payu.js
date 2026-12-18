// These legacy fixtures do not contact a payment processor.
function requireSimulation() {
  if (process.env.NODE_ENV !== 'test' || process.env.BOOKME_SIMULATE_PAYMENTS !== '1') {
    throw new Error('Payment simulation disabled. Use the configured payment integration.');
  }
}

function createPayment({ txnid, amount, productinfo, email, firstname, phone }) {
  requireSimulation();
  return { txnid, amount, status: 'initiated', paymentUrl: '/payu/process' };
}

function verifyPayment({ txnid, status, hash }) {
  requireSimulation();
  return { valid: true, txnid, status };
}

module.exports = { createPayment, verifyPayment };
