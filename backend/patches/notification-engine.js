/**
 * NOTIFICATION ENGINE — Multi-channel notification system
 * Supports: email (via integrations), SMS (via integrations), WhatsApp, push, in-app, Telegram, Slack, Discord
 */
const notificationEngine = {
  schema: `
CREATE TABLE IF NOT EXISTS notification_deliveries (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  recipient_id    TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,
  channel         TEXT NOT NULL,
  type            TEXT NOT NULL,
  subject         TEXT,
  body            TEXT NOT NULL,
  data_json       TEXT DEFAULT '{}',
  status          TEXT DEFAULT 'pending',
  scheduled_at    TEXT,
  sent_at         TEXT,
  delivered_at    TEXT,
  read_at         TEXT,
  error_message   TEXT,
  retry_count     INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_notif_admin ON notification_deliveries(admin_id, status);
CREATE INDEX IF NOT EXISTS idx_notif_recipient ON notification_deliveries(recipient_id, status);

CREATE TABLE IF NOT EXISTS notification_templates (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  type            TEXT NOT NULL,
  channel         TEXT NOT NULL,
  subject         TEXT,
  body_template   TEXT NOT NULL,
  variables       TEXT DEFAULT '[]',
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  user_id         TEXT,
  email_enabled   INTEGER DEFAULT 1,
  sms_enabled     INTEGER DEFAULT 1,
  whatsapp_enabled INTEGER DEFAULT 1,
  push_enabled    INTEGER DEFAULT 1,
  telegram_enabled INTEGER DEFAULT 0,
  slack_enabled   INTEGER DEFAULT 0,
  in_app_enabled  INTEGER DEFAULT 1,
  categories_json TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notification_categories (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  key             TEXT NOT NULL,
  channels        TEXT DEFAULT '["email","sms"]',
  is_active       INTEGER DEFAULT 1
);
`,
  seed(db) {
    const categories = [
      ['booking_confirmed', 'Booking Confirmed', 'booking_confirmed', '["email","sms","whatsapp"]'],
      ['booking_reminder', 'Booking Reminder', 'booking_reminder', '["email","sms","whatsapp"]'],
      ['booking_cancelled', 'Booking Cancelled', 'booking_cancelled', '["email","sms"]'],
      ['new_lead', 'New Lead', 'new_lead', '["email","in_app"]'],
      ['follow_up', 'Follow Up', 'follow_up', '["email","sms"]'],
      ['payment_received', 'Payment Received', 'payment_received', '["email","sms"]'],
      ['payment_failed', 'Payment Failed', 'payment_failed', '["email"]'],
      ['waitlist_available', 'Waitlist Slot Available', 'waitlist_available', '["email","sms","whatsapp"]'],
      ['survey_ready', 'Survey Ready', 'survey_ready', '["email","whatsapp"]'],
      ['chat_message', 'New Chat Message', 'chat_message', '["in_app","push"]'],
      ['system_alert', 'System Alert', 'system_alert', '["email","in_app"]'],
      ['marketing', 'Marketing', 'marketing', '["email","whatsapp"]'],
    ];
    const ins = db.prepare('INSERT OR IGNORE INTO notification_categories (id, admin_id, name, key, channels) VALUES (?,?,?,?,?)');
    categories.forEach((c, i) => ins.run(`nc_${i}`, 'global', c[1], c[2], c[3]));
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager']);

    // Categories
    app.get('/api/notifications/categories', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM notification_categories WHERE admin_id = ?').all('global');
      res.json(rows);
    });

    // Templates
    app.get('/api/notifications/templates', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM notification_templates WHERE admin_id = ?').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, variables: JSON.parse(r.variables || '[]') })));
    });

    app.post('/api/notifications/templates', requireAuth, (req, res) => {
      const id = uuidv4();
      db.prepare('INSERT INTO notification_templates (id, admin_id, name, type, channel, subject, body_template, variables) VALUES (?,?,?,?,?,?,?,?)').run(id, req.user.admin_id, req.body.name, req.body.type, req.body.channel, req.body.subject || null, req.body.body_template, JSON.stringify(req.body.variables || []));
      audit(req.user.admin_id, 'notification_template_create', 'template', req.body);
      res.json({ id, ...req.body });
    });

    app.put('/api/notifications/templates/:id', requireAuth, (req, res) => {
      db.prepare('UPDATE notification_templates SET name = ?, type = ?, channel = ?, subject = ?, body_template = ?, variables = ? WHERE id = ? AND admin_id = ?').run(req.body.name, req.body.type, req.body.channel, req.body.subject, req.body.body_template, JSON.stringify(req.body.variables || []), req.params.id, req.user.admin_id);
      res.json({ success: true });
    });

    app.delete('/api/notifications/templates/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM notification_templates WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ success: true });
    });

    // Send notification
    app.post('/api/notifications/send', requireAuth, async (req, res) => {
      const { recipient_email, recipient_phone, recipient_id, channel, type, subject, body, data, scheduled_at } = req.body;
      const id = uuidv4();
      const processedBody = interpolateTemplate(body, data || {});

      db.prepare('INSERT INTO notification_deliveries (id, admin_id, recipient_id, recipient_email, recipient_phone, channel, type, subject, body, data_json, scheduled_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(id, req.user.admin_id, recipient_id || null, recipient_email || null, recipient_phone || null, channel, type, subject || null, processedBody, JSON.stringify(data || {}), scheduled_at || null);

      // Send immediately if not scheduled
      if (!scheduled_at) {
        sendNotification({ id, channel, recipient_email, recipient_phone, body, subject }, db, req.user.admin_id).catch(() => {});
      }

      audit(req.user.admin_id, 'notification_send', 'notification', { channel, type, recipient: recipient_email || recipient_phone });
      res.json({ id, status: scheduled_at ? 'scheduled' : 'queued' });
    });

    // Bulk send
    app.post('/api/notifications/bulk', requireAuth, async (req, res) => {
      const { recipients, channel, type, subject, body, data } = req.body;
      const ids = [];
      const processedBody = interpolateTemplate(body, data || {});

      for (const recipient of recipients) {
        const id = uuidv4();
        db.prepare('INSERT INTO notification_deliveries (id, admin_id, recipient_id, recipient_email, recipient_phone, channel, type, subject, body, data_json) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, req.user.admin_id, recipient.id || null, recipient.email || null, recipient.phone || null, channel, type, subject || null, processedBody, JSON.stringify(data || {}));
        ids.push(id);
      }

      audit(req.user.admin_id, 'notification_bulk', 'notification', { count: ids.length, channel, type });
      res.json({ ids, count: ids.length });
    });

    // List notifications
    app.get('/api/notifications', requireAuth, (req, res) => {
      const { status, channel, limit = 50 } = req.query;
      let query = 'SELECT * FROM notification_deliveries WHERE admin_id = ?';
      const params = [req.user.admin_id];
      if (status) { query += ' AND status = ?'; params.push(status); }
      if (channel) { query += ' AND channel = ?'; params.push(channel); }
      query += ' ORDER BY created_at DESC LIMIT ?';
      params.push(Number(limit));
      const rows = db.prepare(query).all(...params);
      res.json(rows.map(r => ({ ...r, data_json: JSON.parse(r.data_json || '{}') })));
    });

    // Mark as read
    app.put('/api/notifications/:id/read', requireAuth, (req, res) => {
      db.prepare('UPDATE notification_deliveries SET read_at = datetime("now"), status = "read" WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ success: true });
    });

    // Mark all as read
    app.put('/api/notifications/read-all', requireAuth, (req, res) => {
      db.prepare('UPDATE notification_deliveries SET read_at = datetime("now"), status = "read" WHERE admin_id = ? AND status != "read"').run(req.user.admin_id);
      res.json({ success: true });
    });

    // Preferences
    app.get('/api/notifications/preferences', requireAuth, (req, res) => {
      let prefs = db.prepare('SELECT * FROM notification_preferences WHERE admin_id = ? AND (user_id = ? OR user_id IS NULL)').all(req.user.admin_id, req.user.admin_id);
      if (!prefs.length) {
        db.prepare('INSERT INTO notification_preferences (id, admin_id, user_id) VALUES (?,?,?)').run(uuidv4(), req.user.admin_id, req.user.admin_id);
        prefs = db.prepare('SELECT * FROM notification_preferences WHERE admin_id = ? AND user_id = ?').all(req.user.admin_id, req.user.admin_id);
      }
      res.json({ ...prefs[0], categories_json: JSON.parse(prefs[0].categories_json || '{}') });
    });

    app.put('/api/notifications/preferences', requireAuth, (req, res) => {
      const fields = ['email_enabled', 'sms_enabled', 'whatsapp_enabled', 'push_enabled', 'telegram_enabled', 'slack_enabled', 'in_app_enabled'];
      fields.forEach(f => {
        if (req.body[f] !== undefined) db.prepare(`UPDATE notification_preferences SET ${f} = ? WHERE admin_id = ? AND user_id = ?`).run(req.body[f] ? 1 : 0, req.user.admin_id, req.user.admin_id);
      });
      if (req.body.categories) db.prepare('UPDATE notification_preferences SET categories_json = ? WHERE admin_id = ? AND user_id = ?').run(JSON.stringify(req.body.categories), req.user.admin_id, req.user.admin_id);
      res.json({ success: true });
    });

    // Unread count
    app.get('/api/notifications/unread-count', requireAuth, (req, res) => {
      const count = db.prepare('SELECT count(*) as c FROM notification_deliveries WHERE admin_id = ? AND status != "read"').get(req.user.admin_id).c;
      res.json({ count });
    });

    // ── Automated Triggers ─────────────────────────────────────────
    // These are called by other modules to trigger notifications
    app.post('/api/notifications/trigger/:event', requireAuth, async (req, res) => {
      const { event } = req.params;
      const { data } = req.body;
      await processNotificationTrigger(req.user.admin_id, event, data, db);
      res.json({ success: true });
    });
  }
};

function interpolateTemplate(template, data) {
  if (!template) return '';
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => data[key] || `{{${key}}}`);
}

async function sendNotification(notification, db, adminId) {
  try {
    db.prepare('UPDATE notification_deliveries SET status = "sending", sent_at = datetime("now") WHERE id = ?').run(notification.id);

    const { channel, recipient_email, recipient_phone, body, subject } = notification;
    const integrationHub = require('./integrations-hub.js');

    switch (channel) {
      case 'email': {
        const emailInt = db.prepare('SELECT * FROM integrations WHERE admin_id = ? AND category = "email" AND status = "active" LIMIT 1').get(adminId);
        if (emailInt) {
          await integrationHub.dispatchIntegration(emailInt, 'send_email', { to: recipient_email, subject, html: body, text: body.replace(/<[^>]+>/g, '') }, db);
          db.prepare('UPDATE notification_deliveries SET status = "delivered", delivered_at = datetime("now") WHERE id = ?').run(notification.id);
        } else {
          db.prepare('UPDATE notification_deliveries SET status = "failed", error_message = "No email integration" WHERE id = ?').run(notification.id);
        }
        break;
      }
      case 'sms': {
        const smsInt = db.prepare('SELECT * FROM integrations WHERE admin_id = ? AND category = "sms" AND status = "active" LIMIT 1').get(adminId);
        if (smsInt) {
          await integrationHub.dispatchIntegration(smsInt, 'send_sms', { to: recipient_phone, body }, db);
          db.prepare('UPDATE notification_deliveries SET status = "delivered", delivered_at = datetime("now") WHERE id = ?').run(notification.id);
        } else {
          db.prepare('UPDATE notification_deliveries SET status = "failed", error_message = "No SMS integration" WHERE id = ?').run(notification.id);
        }
        break;
      }
      case 'whatsapp': {
        // Use WhatsApp integration or built-in
        db.prepare('UPDATE notification_deliveries SET status = "queued" WHERE id = ?').run(notification.id);
        break;
      }
      case 'telegram': {
        const tgInt = db.prepare('SELECT * FROM integrations WHERE admin_id = ? AND category = "messaging" AND provider = "telegram" AND status = "active" LIMIT 1').get(adminId);
        if (tgInt) {
          await integrationHub.dispatchIntegration(tgInt, 'send_message', { text: body }, db);
          db.prepare('UPDATE notification_deliveries SET status = "delivered", delivered_at = datetime("now") WHERE id = ?').run(notification.id);
        }
        break;
      }
      case 'slack': {
        const slackInt = db.prepare('SELECT * FROM integrations WHERE admin_id = ? AND category = "messaging" AND provider = "slack" AND status = "active" LIMIT 1').get(adminId);
        if (slackInt) {
          await integrationHub.dispatchIntegration(slackInt, 'send_message', { text: `**${subject || 'Notification'}**\n${body}` }, db);
          db.prepare('UPDATE notification_deliveries SET status = "delivered", delivered_at = datetime("now") WHERE id = ?').run(notification.id);
        }
        break;
      }
      case 'in_app':
        db.prepare('UPDATE notification_deliveries SET status = "delivered" WHERE id = ?').run(notification.id);
        break;
      case 'push':
        db.prepare('UPDATE notification_deliveries SET status = "queued" WHERE id = ?').run(notification.id);
        break;
      default:
        db.prepare('UPDATE notification_deliveries SET status = "failed", error_message = "Unknown channel" WHERE id = ?').run(notification.id);
    }
  } catch (err) {
    db.prepare('UPDATE notification_deliveries SET status = "failed", error_message = ? WHERE id = ?').run(err.message, notification.id);
  }
}

async function processNotificationTrigger(adminId, event, data, db) {
  const templates = db.prepare('SELECT * FROM notification_templates WHERE admin_id = ? AND type = ? AND is_active = 1').all(adminId, event);
  const catChannels = db.prepare('SELECT * FROM notification_categories WHERE key = ? LIMIT 1').get(event.replace('notify_', ''));
  const channels = catChannels ? JSON.parse(catChannels.channels || '["email"]') : ['email', 'in_app'];

  for (const template of templates) {
    for (const channel of channels) {
      const id = uuidv4();
      const body = interpolateTemplate(template.body_template, data);
      const subject = interpolateTemplate(template.subject || '', data);
      db.prepare('INSERT INTO notification_deliveries (id, admin_id, recipient_id, recipient_email, recipient_phone, channel, type, subject, body, data_json) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, adminId, data.recipient_id || null, data.recipient_email || null, data.recipient_phone || null, channel, event, subject, body, JSON.stringify(data));
    }
  }
}

module.exports = notificationEngine;
