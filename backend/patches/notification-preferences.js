/**
 * NOTIFICATION PREFERENCES — Per-user channel preferences, quiet hours, prior notifications
 */
const notificationPreferences = {
  schema: `
CREATE TABLE IF NOT EXISTS user_notification_preferences (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  contact_id      TEXT,
  user_type       TEXT DEFAULT 'admin',          -- admin | contact | staff
  user_id         TEXT NOT NULL,                 -- email or user ID
  email_enabled   INTEGER DEFAULT 1,
  sms_enabled     INTEGER DEFAULT 0,
  whatsapp_enabled INTEGER DEFAULT 0,
  push_enabled    INTEGER DEFAULT 0,
  in_app_enabled  INTEGER DEFAULT 1,
  channels_json   TEXT DEFAULT '{"email":true,"sms":false,"whatsapp":false,"push":false,"in_app":true}',
  prior_notify_minutes INTEGER DEFAULT 60,       -- how many minutes before event
  prior_notify_channel TEXT DEFAULT 'email',
  digest_mode     TEXT DEFAULT 'immediate',      -- immediate | hourly | daily | weekly
  quiet_hours_enabled INTEGER DEFAULT 0,
  quiet_hours_start TEXT DEFAULT '22:00',
  quiet_hours_end   TEXT DEFAULT '08:00',
  quiet_hours_timezone TEXT DEFAULT 'UTC',
  categories_json TEXT DEFAULT '{}',             -- per-category preferences
  unsubscribed    INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS user_notification_templates (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  category        TEXT DEFAULT 'general',        -- booking | payment | reminder | marketing | system | custom
  subject         TEXT NOT NULL,
  body_html       TEXT DEFAULT '',
  body_text       TEXT DEFAULT '',
  channels_json   TEXT DEFAULT '["email"]',
  variables_json  TEXT DEFAULT '[]',             -- available template variables
  is_active       INTEGER DEFAULT 1,
  is_default      INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notification_log (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  template_id     TEXT,
  channel         TEXT NOT NULL,
  recipient       TEXT NOT NULL,
  subject         TEXT,
  body            TEXT,
  status          TEXT DEFAULT 'pending',
  error_message   TEXT,
  sent_at         TEXT,
  delivered_at    TEXT,
  read_at         TEXT,
  opened_at       TEXT,
  clicked_at      TEXT,
  metadata_json   TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS notification_digests (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  recipient       TEXT NOT NULL,
  channel         TEXT NOT NULL,
  period          TEXT NOT NULL,                 -- hourly | daily | weekly
  notifications_json TEXT DEFAULT '[]',
  sent_at         TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  contact_id      TEXT,
  endpoint        TEXT NOT NULL,
  p256dh          TEXT,
  auth            TEXT,
  user_agent      TEXT,
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notif_prefs_user ON user_notification_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_notif_log_admin ON notification_log(admin_id);
CREATE INDEX IF NOT EXISTS idx_notif_templates_admin ON user_notification_templates(admin_id);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO user_notification_templates (id, admin_id, name, category, subject, body_text, is_default) VALUES ('nt_demo_booking', 'global', 'Booking Confirmed', 'booking', 'Your appointment is confirmed!', 'Hi {{name}},\n\nYour appointment for {{service}} on {{date}} at {{time}} has been confirmed.\n\nMeeting link: {{meeting_link}}\n\nSee you soon!', 1)`);
    db.exec(`INSERT OR IGNORE INTO user_notification_templates (id, admin_id, name, category, subject, body_text, is_default) VALUES ('nt_demo_reminder', 'global', 'Appointment Reminder', 'reminder', 'Reminder: Your appointment in 1 hour', 'Hi {{name}},\n\nJust a reminder that your appointment for {{service}} starts in 1 hour.\n\nJoin here: {{meeting_link}}\n\nSee you soon!', 1)`);
    db.exec(`INSERT OR IGNORE INTO user_notification_templates (id, admin_id, name, category, subject, body_text, is_default) VALUES ('nt_demo_followup', 'global', 'Follow Up', 'general', 'How was your experience?', 'Hi {{name}},\n\nThank you for your appointment! We hope you had a great experience.\n\nWe would love to hear your feedback: {{feedback_link}}\n\nBest regards!', 1)`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager', 'agent']);

    // ── Preferences CRUD ───────────────────────────────────
    app.get('/api/notification-preferences', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM user_notification_preferences WHERE admin_id = ?').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, channels_json: JSON.parse(r.channels_json || '{"email":true,"sms":false,"whatsapp":false,"push":false,"in_app":true}'), categories_json: JSON.parse(r.categories_json || '{}') })));
    });

    app.put('/api/notification-preferences/:id', requireAuth, (req, res) => {
      const { email_enabled, sms_enabled, whatsapp_enabled, push_enabled, in_app_enabled, channels_json, prior_notify_minutes, prior_notify_channel, digest_mode, quiet_hours_enabled, quiet_hours_start, quiet_hours_end, quiet_hours_timezone, categories_json, unsubscribed } = req.body;
      db.prepare('UPDATE user_notification_preferences SET email_enabled=?, sms_enabled=?, whatsapp_enabled=?, push_enabled=?, in_app_enabled=?, channels_json=?, prior_notify_minutes=?, prior_notify_channel=?, digest_mode=?, quiet_hours_enabled=?, quiet_hours_start=?, quiet_hours_end=?, quiet_hours_timezone=?, categories_json=?, unsubscribed=?, updated_at=datetime("now") WHERE id=? AND admin_id=?').run(email_enabled ? 1 : 0, sms_enabled ? 1 : 0, whatsapp_enabled ? 1 : 0, push_enabled ? 1 : 0, in_app_enabled ? 1 : 0, JSON.stringify(channels_json || {}), prior_notify_minutes || 60, prior_notify_channel || 'email', digest_mode || 'immediate', quiet_hours_enabled ? 1 : 0, quiet_hours_start || '22:00', quiet_hours_end || '08:00', quiet_hours_timezone || 'UTC', JSON.stringify(categories_json || {}), unsubscribed ? 1 : 0, req.params.id, req.user.admin_id);
      res.json({ message: 'Preferences updated' });
    });

    // ── Notification Templates CRUD ────────────────────────
    app.get('/api/notification-templates', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM user_notification_templates WHERE admin_id = ? ORDER BY category, name').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, channels_json: JSON.parse(r.channels_json || '["email"]'), variables_json: JSON.parse(r.variables_json || '[]') })));
    });

    app.post('/api/notification-templates', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, category, subject, body_html, body_text, channels_json, variables_json, is_default } = req.body;
      if (is_default) db.prepare('UPDATE user_notification_templates SET is_default = 0 WHERE admin_id = ?').run(req.user.admin_id);
      db.prepare('INSERT INTO user_notification_templates (id, admin_id, name, category, subject, body_html, body_text, channels_json, variables_json, is_default) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, category || 'general', subject, body_html || '', body_text || '', JSON.stringify(channels_json || ['email']), JSON.stringify(variables_json || []), is_default ? 1 : 0);
      audit(req, 'notification_template_created', { templateId: id, name });
      res.json({ id });
    });

    app.put('/api/notification-templates/:id', requireAuth, (req, res) => {
      const { name, category, subject, body_html, body_text, channels_json, variables_json, is_active, is_default } = req.body;
      if (is_default) db.prepare('UPDATE user_notification_templates SET is_default = 0 WHERE admin_id = ?').run(req.user.admin_id);
      db.prepare('UPDATE user_notification_templates SET name=?, category=?, subject=?, body_html=?, body_text=?, channels_json=?, variables_json=?, is_active=?, is_default=? WHERE id=? AND admin_id=?').run(name, category || 'general', subject, body_html || '', body_text || '', JSON.stringify(channels_json || ['email']), JSON.stringify(variables_json || []), is_active ? 1 : 0, is_default ? 1 : 0, req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/notification-templates/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM user_notification_templates WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Notification Log ───────────────────────────────────
    app.get('/api/notification-log', requireAuth, (req, res) => {
      const { channel, status, page = 1, limit = 50 } = req.query;
      let where = 'admin_id = ?', params = [req.user.admin_id];
      if (channel) { where += ' AND channel = ?'; params.push(channel); }
      if (status) { where += ' AND status = ?'; params.push(status); }
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const rows = db.prepare(`SELECT * FROM notification_log WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(limit), offset);
      const total = db.prepare(`SELECT count(*) as c FROM notification_log WHERE ${where}`).get(...params);
      res.json({ logs: rows, total: total.c, page: parseInt(page) });
    });

    // ── Send Notification (for triggers/workflows) ─────────
    app.post('/api/notifications/send', requireAuth, (req, res) => {
      const { template_id, recipient, channel, data, subject, body } = req.body;

      let finalSubject = subject;
      let finalBody = body;

      // Use template if provided
      if (template_id) {
        const template = db.prepare('SELECT * FROM user_notification_templates WHERE id = ? AND admin_id = ?').get(template_id, req.user.admin_id);
        if (template) {
          finalSubject = this._interpolate(template.subject, data || {});
          finalBody = this._interpolate(template.body_text || template.body_html, data || {});
        }
      }

      if (!finalSubject || !finalBody) return res.status(400).json({ error: 'Subject and body required' });

      const logId = uuidv4();
      db.prepare('INSERT INTO notification_log (id, admin_id, template_id, channel, recipient, subject, body, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(logId, req.user.admin_id, template_id || '', channel || 'email', recipient, finalSubject, finalBody, 'pending');

      // Queue for delivery (would be picked up by notification engine)
      const notifEngine = require('../shared-notifications.js').get();
      if (notifEngine && notifEngine.sendNotification) {
        notifEngine.sendNotification({ id: logId, channel: channel || 'email', recipient_phone: recipient, recipient_email: recipient, subject: finalSubject, body: finalBody }, db, req.user.admin_id);
      }

      audit(req, 'notification_sent', { logId, channel, recipient });
      res.json({ id: logId, message: 'Notification queued' });
    });

    // ── Push Subscription ──────────────────────────────────
    app.post('/api/push/subscribe', requireAuth, (req, res) => {
      const id = uuidv4();
      const { endpoint, p256dh, auth, user_agent } = req.body;
      db.prepare('INSERT INTO push_subscriptions (id, admin_id, contact_id, endpoint, p256dh, auth, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, '', endpoint, p256dh || '', auth || '', user_agent || req.get('user-agent') || '');
      res.json({ id, message: 'Subscribed to push notifications' });
    });

    app.delete('/api/push/unsubscribe/:id', requireAuth, (req, res) => {
      db.prepare('UPDATE push_subscriptions SET is_active = 0 WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Unsubscribed' });
    });

    // ── Notification Stats ─────────────────────────────────
    app.get('/api/notifications/stats', requireAuth, (req, res) => {
      const days = parseInt(req.query.days) || 30;
      const sent = db.prepare('SELECT count(*) as c FROM notification_log WHERE admin_id = ? AND created_at >= date("now", ?)').get(req.user.admin_id, `-${days} days`);
      const delivered = db.prepare('SELECT count(*) as c FROM notification_log WHERE admin_id = ? AND status IN ("sent","delivered","read") AND created_at >= date("now", ?)').get(req.user.admin_id, `-${days} days`);
      const failed = db.prepare('SELECT count(*) as c FROM notification_log WHERE admin_id = ? AND status = "failed" AND created_at >= date("now", ?)').get(req.user.admin_id, `-${days} days`);
      const byChannel = db.prepare('SELECT channel, count(*) as count FROM notification_log WHERE admin_id = ? AND created_at >= date("now", ?) GROUP BY channel').all(req.user.admin_id, `-${days} days`);
      res.json({ sent: sent.c, delivered: delivered.c, failed: failed.c, byChannel, delivery_rate: sent.c > 0 ? Math.round((delivered.c / sent.c) * 100) : 0 });
    });
  },

  _interpolate(template, data) {
    if (!template) return '';
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => data[key] || match);
  },

  // Called by notification engine to check preferences before sending
  shouldSend(preferences, channel, category) {
    if (!preferences) return true; // default: send
    const prefs = JSON.parse(preferences.channels_json || '{}');
    if (prefs[channel] === false) return false;

    // Check category-specific preferences
    const cats = JSON.parse(preferences.categories_json || '{}');
    if (cats[category] && cats[category].enabled === false) return false;
    if (cats[category] && cats[category].channels && cats[category].channels[channel] === false) return false;

    return true;
  }
};

module.exports = notificationPreferences;
