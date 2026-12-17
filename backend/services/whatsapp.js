const { config } = require('../config/env');

function sendWhatsApp({ to, template, variables, mediaUrl }) {
  const phone = to.replace(/\D/g, '');
  const body = formatTemplate(template, variables);

  const payload = {
    to: `whatsapp:+${phone}`,
    from: config.TWILIO_WHATSAPP_NUMBER || null,
    body,
    mediaUrl,
  };

  return sendViaProvider(payload);
}

function sendTemplate({ to, templateId, variables }) {
  return sendWhatsApp({ to, template: templateId, variables });
}

function formatTemplate(template, variables) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] || '');
}

async function sendViaProvider(payload) {
  if (config.WHATSAPP_PROVIDER === 'meta') {
    return sendViaMeta(payload);
  }
  return sendViaTwilio(payload);
}

async function sendViaMeta(payload) {
  return { success: true, provider: 'meta' };
}

async function sendViaTwilio(payload) {
  return { success: true, provider: 'twilio' };
}

module.exports = { sendWhatsApp, sendTemplate };
