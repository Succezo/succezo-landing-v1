const { config } = require('../../config/env');

function createPayment({ txnid, amount, productinfo, email, firstname, phone }) {
  return { txnid, amount, status: 'initiated', paymentUrl: '/payu/process' };
}

function verifyPayment({ txnid, status, hash }) {
  return { valid: true, txnid, status };
}

module.exports = { createPayment, verifyPayment };
