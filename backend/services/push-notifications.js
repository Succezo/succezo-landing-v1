// ============================================================
//  PUSH NOTIFICATION SERVICE (Web Push)
//  FCM/OneSignal alternative using W3C Push API
// ============================================================

const webpush = require('web-push');

// Configure with VAPID keys (generate with: npx web-push generate-vapid-keys)
if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
  webpush.setVapidDetails(
    'mailto:' + (process.env.EMAIL_FROM || 'admin@bookme.local'),
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );
}

module.exports = {

  // ── Save push subscription ────────────────────────────────
  saveSubscription(app, db, auth) {
    app.post('/api/notifications/push/subscribe', auth, (req, res) => {
      try {
        const { endpoint, keys } = req.body;
        if (!endpoint || !keys?.p256dh || !keys?.auth) {
          return res.status(400).json({ error: 'Invalid subscription data' });
        }

        const id = require('uuid').v4();
        db.prepare(
          'INSERT INTO push_subscriptions (id, admin_id, endpoint, p256dh, auth, user_agent, created_at) VALUES (?,?,?,?,?,?,?)'
        ).run(id, req.user.id, endpoint, keys.p256dh, keys.auth, req.headers['user-agent'] || '', new Date().toISOString());

        res.json({ message: 'Subscribed successfully' });
      } catch (e) {
        res.status(500).json({ error: 'Failed to subscribe' });
      }
    });

    app.delete('/api/notifications/push/unsubscribe', auth, (req, res) => {
      try {
        const { endpoint } = req.body;
        db.prepare('DELETE FROM push_subscriptions WHERE admin_id = ? AND endpoint = ?').run(req.user.id, endpoint);
        res.json({ message: 'Unsubscribed' });
      } catch (e) {
        res.status(500).json({ error: 'Failed to unsubscribe' });
      }
    });
  },

  // ── Send push notification ────────────────────────────────
  async sendToUser(userId, title, body, data = {}) {
    try {
      const subscriptions = db.prepare('SELECT * FROM push_subscriptions WHERE admin_id = ?').all(userId);
      if (!subscriptions.length) return;

      const payload = JSON.stringify({ title, body, icon: '/icon-192.png', badge: '/badge-72.png', data, tag: 'bookme-' + Date.now() });

      await Promise.allSettled(
        subscriptions.map(sub =>
          webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload)
            .catch(err => {
              if (err.statusCode === 404 || err.statusCode === 410) {
                db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(sub.id);
              }
            })
        )
      );
    } catch (e) {
      console.error('[Push] Send error:', e.message);
    }
  },

  // ── Broadcast to all subscribers ──────────────────────────
  async broadcast(title, body, data = {}) {
    try {
      const all = db.prepare('SELECT * FROM push_subscriptions').all();
      const payload = JSON.stringify({ title, body, icon: '/icon-192.png', data, tag: 'bookme-broadcast-' + Date.now() });
      await Promise.allSettled(
        all.map(sub =>
          webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload)
            .catch(err => {
              if (err.statusCode === 404 || err.statusCode === 410) {
                db.prepare('DELETE FROM push_subscriptions WHERE id = ?').run(sub.id);
              }
            })
        )
      );
    } catch (e) {
      console.error('[Push] Broadcast error:', e.message);
    }
  },
};
