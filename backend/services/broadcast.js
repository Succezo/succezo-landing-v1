const { sendEmail } = require('./email');
const { sendSMS } = require('./sms');
const { sendWhatsApp } = require('./whatsapp');
const { sendPush } = require('./push');
const { db } = require('../config/database');

function broadcast({ channels, recipients, message, template, data, options = {} }) {
  const promises = [];

  if (channels.includes('email')) {
    const emails = recipients.filter(r => r.email).map(r => ({ to: r.email, subject: message.subject }));
    promises.push(sendEmail.sendBulk({ emails, template, data }));
  }

  if (channels.includes('sms')) {
    promises.push(sendSMS.sendBulkSMS({ recipients, message, template, variables: data }));
  }

  if (channels.includes('whatsapp')) {
    promises.push(sendWhatsApp.sendTemplate(recipients[0] || {}, template, data));
  }

  if (channels.includes('push')) {
    const userIds = recipients.filter(r => r.userId).map(r => r.userId);
    promises.push(sendPush.sendBulkPush({ userIds, title: message.subject, body: message.body }));
  }

  return Promise.all(promises).then(results => {
    return { sent: results.length, results };
  });
}

function broadcastToSegment({ channels, segmentId, message, template }) {
  const contacts = db.all('SELECT email, phone FROM contacts WHERE id IN (SELECT contact_id FROM segments WHERE id = ?)', [segmentId]);
  return broadcast({ channels, recipients: contacts, message, template });
}

module.exports = { broadcast, broadcastToSegment };
