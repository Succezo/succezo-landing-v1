/**
 * CLIENT PORTAL — Public-facing portal for customers
 * View/manage bookings, download invoices, join meetings, update profile
 */
const clientPortal = {
  schema: `
CREATE TABLE IF NOT EXISTS portal_links (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  contact_id      TEXT,
  booking_id      TEXT,
  token           TEXT UNIQUE NOT NULL,
  link_type       TEXT DEFAULT 'booking',       -- booking | invoice | general
  expires_at      TEXT,
  max_uses        INTEGER DEFAULT 1,
  uses_count      INTEGER DEFAULT 0,
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS portal_views (
  id              TEXT PRIMARY KEY,
  portal_link_id  TEXT NOT NULL,
  ip_address      TEXT,
  user_agent      TEXT,
  viewed_at       TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS portal_sessions (
  id              TEXT PRIMARY KEY,
  contact_id      TEXT NOT NULL,
  token           TEXT UNIQUE NOT NULL,
  expires_at      TEXT NOT NULL,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_portal_links_token ON portal_links(token);
CREATE INDEX IF NOT EXISTS idx_portal_sessions_token ON portal_sessions(token);
`,

  seed(db) {},

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager', 'agent']);

    // ── Portal Links ───────────────────────────────────────
    app.get('/api/portal-links', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM portal_links WHERE admin_id = ? ORDER BY created_at DESC').all(req.user.admin_id);
      res.json(rows);
    });

    app.post('/api/portal-links', requireAuth, (req, res) => {
      const id = uuidv4();
      const { contact_id, booking_id, link_type, expires_at, max_uses } = req.body;
      const token = uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');
      db.prepare('INSERT INTO portal_links (id, admin_id, contact_id, booking_id, token, link_type, expires_at, max_uses) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, contact_id || '', booking_id || '', token, link_type || 'general', expires_at || '', max_uses || 1);
      audit(req, 'portal_link_created', { linkId: id, linkType: link_type });
      res.json({ id, token, link: `/portal/${token}` });
    });

    app.delete('/api/portal-links/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM portal_links WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Portal Sessions ────────────────────────────────────
    app.post('/api/portal/login', (req, res) => {
      const { token, email, phone } = req.body;
      const link = db.prepare('SELECT * FROM portal_links WHERE token = ? AND is_active = 1').get(token);
      if (!link) return res.status(404).json({ error: 'Invalid or expired link' });
      if (link.expires_at && new Date(link.expires_at) < new Date()) return res.status(410).json({ error: 'Link expired' });
      if (link.max_uses > 0 && link.uses_count >= link.max_uses) return res.status(410).json({ error: 'Link usage limit reached' });

      // Create session
      const sessionToken = uuidv4().replace(/-/g, '');
      db.prepare('INSERT INTO portal_sessions (id, contact_id, token, expires_at) VALUES (?, ?, ?, datetime("now", "+30 days"))').run(uuidv4(), link.contact_id || '', sessionToken);
      db.prepare('UPDATE portal_links SET uses_count = uses_count + 1 WHERE id = ?').run(link.id);

      res.json({ token: sessionToken, contactId: link.contact_id });
    });

    // ── Public: Get bookings for portal ────────────────────
    app.get('/api/portal/bookings', (req, res) => {
      const token = req.query.token || req.headers['x-portal-token'];
      if (!token) return res.status(401).json({ error: 'Unauthorized' });

      const session = db.prepare('SELECT * FROM portal_sessions WHERE token = ? AND expires_at > datetime("now")').get(token);
      if (!session) return res.status(401).json({ error: 'Invalid or expired session' });

      const bookings = db.prepare('SELECT * FROM bookings WHERE customer_email = (SELECT email FROM contacts WHERE id = ?) OR customer_phone = (SELECT phone FROM contacts WHERE id = ?) OR contact_id = ? ORDER BY start_time DESC').all(session.contact_id, session.contact_id, session.contact_id);
      res.json(bookings);
    });

    // ── Public: Get invoices for portal ────────────────────
    app.get('/api/portal/invoices', (req, res) => {
      const token = req.query.token || req.headers['x-portal-token'];
      if (!token) return res.status(401).json({ error: 'Unauthorized' });
      const session = db.prepare('SELECT * FROM portal_sessions WHERE token = ? AND expires_at > datetime("now")').get(token);
      if (!session) return res.status(401).json({ error: 'Invalid or expired session' });

      const invoices = db.prepare('SELECT * FROM invoices WHERE client_id = ? ORDER BY created_at DESC').all(session.contact_id);
      res.json(invoices.map(i => ({ ...i, items_json: JSON.parse(i.items_json || '[]') })));
    });

    // ── Public: Track link view ────────────────────────────
    app.post('/api/portal/links/:token/view', (req, res) => {
      const link = db.prepare('SELECT * FROM portal_links WHERE token = ?').get(req.params.token);
      if (link) {
        db.prepare('INSERT INTO portal_views (portal_link_id, ip_address, user_agent) VALUES (?, ?, ?)').run(link.id, req.ip, req.get('user-agent') || '');
      }
      res.json({ viewed: true });
    });
  }
};

module.exports = clientPortal;
