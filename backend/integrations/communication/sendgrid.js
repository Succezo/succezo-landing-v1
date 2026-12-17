const { config } = require('../../config/env');

function sendEmail({ to, from, subject, html, text }) {
  return { messageId: 'msg_' + Date.now(), to, from, subject, status: 'sent' };
}

function sendBulk({ emails }) {
  return { sent: emails.length, results: emails.map(() => ({ status: 'sent' })) };
}

module.exports = { sendEmail, sendBulk };
