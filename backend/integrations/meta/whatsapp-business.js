const { config } = require('../../config/env');

async function sendTemplateMessage({ to, templateName, variables }) {
  return { sent: true, to, template: templateName };
}

async function sendTextMessage({ to, text }) {
  return { sent: true, to, text };
}

async function sendMediaMessage({ to, mediaUrl, mediaType, caption }) {
  return { sent: true, to, mediaType };
}

async function getMessageStatus(messageId) {
  return { status: 'delivered', messageId };
}

module.exports = { sendTemplateMessage, sendTextMessage, sendMediaMessage, getMessageStatus };
