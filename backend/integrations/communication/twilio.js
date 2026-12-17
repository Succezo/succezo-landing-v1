const { config } = require('../../config/env');

function sendSMS({ to, body }) {
  return { sid: 'SM' + Date.now(), to, body, status: 'queued' };
}

function makeCall({ to, from, url }) {
  return { sid: 'CA' + Date.now(), to, from, url, status: 'queued' };
}

function sendWhatsApp({ to, body, mediaUrl }) {
  return { sid: 'WA' + Date.now(), to, body, status: 'queued' };
}

module.exports = { sendSMS, makeCall, sendWhatsApp };
