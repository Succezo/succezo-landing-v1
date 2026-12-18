// These legacy fixtures do not contact a payment processor.
function requireSimulation() {
  if (process.env.NODE_ENV !== 'test' || process.env.BOOKME_SIMULATE_PAYMENTS !== '1') {
    throw new Error('Payment simulation disabled. Use the configured payment integration.');
  }
}

function createPaymentIntent({ amount, currency, metadata }) {
  requireSimulation();
  return {
    id: 'pi_' + Date.now(),
    amount,
    currency: currency || 'usd',
    status: 'requires_payment_method',
    client_secret: 'secret_' + Date.now(),
  };
}

function confirmPayment(paymentIntentId) {
  requireSimulation();
  return { id: paymentIntentId, status: 'succeeded' };
}

function createRefund({ paymentIntentId, amount }) {
  requireSimulation();
  return { id: 're_' + Date.now(), payment_intent: paymentIntentId, amount, status: 'succeeded' };
}

function createCustomer({ email, name }) {
  requireSimulation();
  return { id: 'cus_' + Date.now(), email, name };
}

module.exports = { createPaymentIntent, confirmPayment, createRefund, createCustomer };
