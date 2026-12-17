const { db } = require('../config/database');

function sendNotification({ userId, title, message, type = 'info', data = {} }) {
  return db.run(
    'INSERT INTO notifications (user_id, title, message, type, data, is_read) VALUES (?, ?, ?, ?, ?, 0)',
    [userId, title, message, type, JSON.stringify(data)]
  );
}

function getNotifications(userId, { unreadOnly = false } = {}) {
  const query = unreadOnly
    ? 'SELECT * FROM notifications WHERE user_id = ? AND is_read = 0 ORDER BY created_at DESC'
    : 'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC';
  return db.all(query, [userId]);
}

function markAsRead(notificationId, userId) {
  return db.run('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [notificationId, userId]);
}

function markAllAsRead(userId) {
  return db.run('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [userId]);
}

function getUnreadCount(userId) {
  const result = db.get('SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0', [userId]);
  return result ? result.count : 0;
}

module.exports = { sendNotification, getNotifications, markAsRead, markAllAsRead, getUnreadCount };
