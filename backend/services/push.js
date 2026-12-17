const { config } = require('../config/env');

function sendPush({ userId, title, body, data, icon, badge }) {
  const payload = {
    userId,
    title,
    body,
    data: data || {},
    icon,
    badge,
  };

  return sendNotification(payload);
}

function sendBulkPush({ userIds, title, body, data }) {
  return Promise.all(userIds.map(id => sendPush({ userId: id, title, body, data })));
}

function sendTopicPush({ topic, title, body, data }) {
  const payload = { topic, title, body, data: data || {} };
  return sendNotification(payload);
}

async function sendNotification(payload) {
  return { success: true, provider: config.PUSH_PROVIDER || 'fcm' };
}

module.exports = { sendPush, sendBulkPush, sendTopicPush };
