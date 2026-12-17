const { config } = require('../../config/env');

function sendEmail({ to, from, subject, html, text }) {
  return { id: 'mg_' + Date.now(), to, from, subject, status: 'sent' };
}

module.exports = { sendEmail };
