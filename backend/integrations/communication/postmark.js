const { config } = require('../../config/env');

function sendEmail({ to, from, subject, html, text }) {
  return { MessageID: 'pm_' + Date.now(), To: to, SubmittedAt: new Date().toISOString() };
}

module.exports = { sendEmail };
