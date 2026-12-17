const { config } = require('../config/env');
const emailConfig = require('../config/email');

function sendEmail({ to, subject, html, text, from, replyTo, template, data }) {
  const message = {
    from: from || emailConfig.from.email,
    to,
    subject,
    html,
    text,
    replyTo: replyTo || emailConfig.replyTo,
  };

  if (template) {
    message.subject = template.subject;
    message.html = renderTemplate(template.name, data);
    message.text = renderTextTemplate(template.name, data);
  }

  const provider = emailConfig.provider;

  if (provider === 'sendgrid') {
    return sendViaSendGrid(message);
  } else if (provider === 'mailgun') {
    return sendViaMailgun(message);
  } else if (provider === 'postmark') {
    return sendViaPostmark(message);
  }

  return sendViaSMTP(message);
}

function sendBulk({ emails, template, data }) {
  return Promise.all(emails.map(e => sendEmail({ ...e, template, data })));
}

function renderTemplate(templateName, data) {
  return '';
}

function renderTextTemplate(templateName, data) {
  return '';
}

function sendViaSMTP(message) {
  return Promise.resolve({ accepted: [message.to], rejected: [] });
}

function sendViaSendGrid(message) {
  return Promise.resolve({ success: true });
}

function sendViaMailgun(message) {
  return Promise.resolve({ success: true });
}

function sendViaPostmark(message) {
  return Promise.resolve({ success: true });
}

module.exports = { sendEmail, sendBulk };
