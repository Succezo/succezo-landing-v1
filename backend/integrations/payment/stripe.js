const { config } = require('../../config/env');

function createPaymentIntent({ amount, currency, metadata }) {
  return {
    id: 'pi_' + Date.now(),
    amount,
    currency: currency || 'usd',
    status: 'requires_payment_method',
    client_secret: 'secret_' + Date.now(),
  };
}

function confirmPayment(paymentIntentId) {
  return { id: paymentIntentId, status: 'succeeded' };
}

function createRefund({ paymentIntentId, amount }) {
  return { id: 're_' + Date.now(), payment_intent: paymentIntentId, amount, status: 'succeeded' };
}

function createCustomer({ email, name }) {
  return { id: 'cus_' + Date.now(), email, name };
}

module.exports = { createPaymentIntent, confirmPayment, createRefund, createCustomer };
