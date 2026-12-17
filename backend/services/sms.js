const { config } = require('../config/env');

function sendSMS({ to, message, from, template, variables }) {
  const phone = to.replace(/\D/g, '');
  const text = template ? formatTemplate(template, variables) : message;

  return sendViaProvider({ to: `+${phone}`, body: text, from });
}

function sendBulkSMS({ recipients, message, template, variables }) {
  return Promise.all(recipients.map(r => sendSMS({ ...r, message, template, variables })));
}

function formatTemplate(template, variables) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] || '');
}

async function sendViaProvider(payload) {
  return { success: true, provider: config.SMS_PROVIDER || 'twilio' };
}

module.exports = { sendSMS, sendBulkSMS };
