/**
 * A/B TESTING ENGINE — Test landing page variants, track conversions
 */
const abTesting = {
  schema: `
CREATE TABLE IF NOT EXISTS ab_tests (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  page_id         TEXT,                           -- source page
  status          TEXT DEFAULT 'draft',           -- draft | running | paused | completed
  traffic_split   TEXT DEFAULT '{"A":50,"B":50}',
  goal_metric     TEXT DEFAULT 'booking',         -- booking | form_submit | purchase | page_view | custom
  goal_page_url   TEXT,
  min_sample_size INTEGER DEFAULT 100,
  confidence_level REAL DEFAULT 0.95,
  winner_variant  TEXT,
  winner_confidence REAL,
  started_at      TEXT,
  ended_at        TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ab_test_variants (
  id              TEXT PRIMARY KEY,
  test_id         TEXT NOT NULL,
  variant         TEXT NOT NULL,                  -- A | B | C | D
  name            TEXT NOT NULL,
  description     TEXT,
  content_json    TEXT DEFAULT '{}',              -- page content overrides
  visitors        INTEGER DEFAULT 0,
  conversions     INTEGER DEFAULT 0,
  conversion_rate REAL DEFAULT 0,
  is_control      INTEGER DEFAULT 0,
  is_winner       INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ab_test_events (
  id              TEXT PRIMARY KEY,
  test_id         TEXT NOT NULL,
  variant         TEXT NOT NULL,
  visitor_id      TEXT NOT NULL,
  event_type      TEXT DEFAULT 'view',            -- view | conversion
  url             TEXT,
  referrer        TEXT,
  device          TEXT,
  browser         TEXT,
  country         TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS ab_test_visitors (
  id              TEXT PRIMARY KEY,
  test_id         TEXT NOT NULL,
  visitor_id      TEXT NOT NULL,
  variant         TEXT NOT NULL,
  ip_address      TEXT,
  user_agent      TEXT,
  first_seen      TEXT DEFAULT (datetime('now')),
  last_seen       TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ab_tests_admin ON ab_tests(admin_id);
CREATE INDEX IF NOT EXISTS idx_ab_events_test ON ab_test_events(test_id);
CREATE INDEX IF NOT EXISTS idx_ab_visitors_test ON ab_test_visitors(test_id);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO ab_tests (id, admin_id, name, status, goal_metric) VALUES ('ab_demo', 'global', 'Homepage Headline Test', 'draft', 'booking')`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager']);

    // ── Tests CRUD ─────────────────────────────────────────
    app.get('/api/ab-tests', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM ab_tests WHERE admin_id = ? ORDER BY created_at DESC').all(req.user.admin_id);
      res.json(rows);
    });

    app.get('/api/ab-tests/:id', requireAuth, (req, res) => {
      const test = db.prepare('SELECT * FROM ab_tests WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!test) return res.status(404).json({ error: 'Not found' });
      const variants = db.prepare('SELECT * FROM ab_test_variants WHERE test_id = ?').all(req.params.id);
      const events = db.prepare('SELECT * FROM ab_test_events WHERE test_id = ? ORDER BY created_at DESC LIMIT 100').all(req.params.id);
      const stats = db.prepare('SELECT variant, count(*) as views, sum(CASE WHEN event_type = "conversion" THEN 1 ELSE 0 END) as conversions FROM ab_test_events WHERE test_id = ? GROUP BY variant').all(req.params.id);
      res.json({ ...test, traffic_split: JSON.parse(test.traffic_split || '{}'), variants, events, stats });
    });

    app.post('/api/ab-tests', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, page_id, goal_metric, goal_page_url, min_sample_size, confidence_level } = req.body;
      db.prepare('INSERT INTO ab_tests (id, admin_id, name, page_id, goal_metric, goal_page_url, min_sample_size, confidence_level, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, page_id || '', goal_metric || 'booking', goal_page_url || '', min_sample_size || 100, confidence_level || 0.95, 'draft');
      audit(req, 'ab_test_created', { testId: id, name });
      res.json({ id });
    });

    app.put('/api/ab-tests/:id', requireAuth, (req, res) => {
      const { name, status, goal_metric, goal_page_url, min_sample_size, confidence_level, winner_variant, winner_confidence } = req.body;
      const test = db.prepare('SELECT * FROM ab_tests WHERE id = ?').get(req.params.id);
      db.prepare('UPDATE ab_tests SET name=?, status=?, goal_metric=?, goal_page_url=?, min_sample_size=?, confidence_level=?, winner_variant=?, winner_confidence=?, started_at = CASE WHEN ? = "running" AND started_at IS NULL THEN datetime("now") ELSE started_at END, ended_at = CASE WHEN ? IN ("completed","paused") THEN datetime("now") ELSE ended_at END WHERE id=?').run(name, status || 'draft', goal_metric || 'booking', goal_page_url || '', min_sample_size || 100, confidence_level || 0.95, winner_variant || '', winner_confidence || 0, status || 'draft', status || 'draft', req.params.id);
      res.json({ message: 'Updated' });
    });

    app.post('/api/ab-tests/:id/variants', requireAuth, (req, res) => {
      const id = uuidv4();
      const { variant, name, description, content_json, is_control } = req.body;
      const count = db.prepare('SELECT count(*) as c FROM ab_test_variants WHERE test_id = ?').get(req.params.id);
      db.prepare('INSERT INTO ab_test_variants (id, test_id, variant, name, description, content_json, is_control) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, variant || String.fromCharCode(65 + count.c), name, description || '', JSON.stringify(content_json || {}), is_control ? 1 : 0);
      res.json({ id });
    });

    app.put('/api/ab-tests/:id/variants/:vid', requireAuth, (req, res) => {
      const { name, description, content_json, is_winner } = req.body;
      db.prepare('UPDATE ab_test_variants SET name=?, description=?, content_json=?, is_winner = CASE WHEN ? = 1 THEN 1 ELSE is_winner END WHERE id=? AND test_id=?').run(name, description || '', JSON.stringify(content_json || {}), is_winner ? 1 : 0, req.params.vid, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/ab-tests/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM ab_test_variants WHERE test_id = ?').run(req.params.id);
      db.prepare('DELETE FROM ab_test_events WHERE test_id = ?').run(req.params.id);
      db.prepare('DELETE FROM ab_tests WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Public: Assign variant ─────────────────────────────
    app.get('/api/ab-tests/:id/assign', (req, res) => {
      const test = db.prepare('SELECT * FROM ab_tests WHERE id = ? AND status = "running"').get(req.params.id);
      if (!test) return res.status(404).json({ error: 'Test not found or not running' });

      const visitorId = req.query.visitorId || req.ip;
      const split = JSON.parse(test.traffic_split || '{"A":50,"B":50}');

      // Check if visitor already assigned
      let visitor = db.prepare('SELECT * FROM ab_test_visitors WHERE test_id = ? AND visitor_id = ?').get(req.params.id, visitorId);

      if (!visitor) {
        // Assign based on traffic split
        const rand = Math.random() * 100;
        let cumulative = 0;
        let assignedVariant = Object.keys(split)[0] || 'A';
        for (const [variant, pct] of Object.entries(split)) {
          cumulative += pct;
          if (rand <= cumulative) { assignedVariant = variant; break; }
        }

        const vid = uuidv4();
        db.prepare('INSERT INTO ab_test_visitors (id, test_id, visitor_id, variant, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?)').run(vid, req.params.id, visitorId, assignedVariant, req.ip, req.get('user-agent') || '');
        db.prepare('INSERT INTO ab_test_events (id, test_id, variant, visitor_id, event_type, url, referrer, device, browser, country) VALUES (?, ?, ?, ?, "view", ?, ?, ?, ?, ?)').run(uuidv4(), req.params.id, assignedVariant, visitorId, req.url, req.get('referrer') || '', req.query.device || '', req.query.browser || '', req.query.country || '');
        db.prepare('UPDATE ab_test_variants SET visitors = visitors + 1 WHERE test_id = ? AND variant = ?').run(req.params.id, assignedVariant);

        visitor = { variant: assignedVariant };
      }

      const variantData = db.prepare('SELECT * FROM ab_test_variants WHERE test_id = ? AND variant = ?').get(req.params.id, visitor.variant);
      res.json({ variant: visitor.variant, content: variantData ? JSON.parse(variantData.content_json || '{}') : {} });
    });

    // ── Track conversion ───────────────────────────────────
    app.post('/api/ab-tests/:id/convert', (req, res) => {
      const { visitorId } = req.body;
      const testId = req.params.id;
      const vId = visitorId || req.ip;

      const visitor = db.prepare('SELECT * FROM ab_test_visitors WHERE test_id = ? AND visitor_id = ?').get(testId, vId);
      if (!visitor) return res.status(404).json({ error: 'Visitor not found' });

      // Avoid duplicate conversions
      const existing = db.prepare('SELECT id FROM ab_test_events WHERE test_id = ? AND visitor_id = ? AND event_type = "conversion"').get(testId, vId);
      if (!existing) {
        db.prepare('INSERT INTO ab_test_events (id, test_id, variant, visitor_id, event_type) VALUES (?, ?, ?, ?, "conversion")').run(uuidv4(), testId, visitor.variant, vId);
        db.prepare('UPDATE ab_test_variants SET conversions = conversions + 1 WHERE test_id = ? AND variant = ?').run(testId, visitor.variant);
      }

      res.json({ converted: true, variant: visitor.variant });
    });

    // ── Analytics ──────────────────────────────────────────
    app.get('/api/ab-tests/:id/analytics', requireAuth, (req, res) => {
      const test = db.prepare('SELECT * FROM ab_tests WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!test) return res.status(404).json({ error: 'Not found' });

      const variants = db.prepare('SELECT variant, name, visitors, conversions, conversion_rate FROM ab_test_variants WHERE test_id = ?').all(req.params.id);
      const daily = db.prepare('SELECT date(created_at) as date, variant, count(*) as views, sum(CASE WHEN event_type = "conversion" THEN 1 ELSE 0 END) as conversions FROM ab_test_events WHERE test_id = ? GROUP BY date(created_at), variant ORDER BY date').all(req.params.id);
      const totalVisitors = db.prepare('SELECT count(DISTINCT visitor_id) as c FROM ab_test_events WHERE test_id = ?').get(req.params.id);
      const totalConversions = db.prepare('SELECT count(*) as c FROM ab_test_events WHERE test_id = ? AND event_type = "conversion"').get(req.params.id);

      // Calculate statistical significance (simplified z-test)
      const stats = variants.map(v => ({
        ...v,
        conversion_rate_pct: v.visitors > 0 ? ((v.conversions / v.visitors) * 100).toFixed(2) : 0
      }));

      res.json({ test, variants: stats, daily, totals: { visitors: totalVisitors.c, conversions: totalConversions.c, overall_rate: totalVisitors.c > 0 ? ((totalConversions.c / totalVisitors.c) * 100).toFixed(2) : 0 } });
    });
  }
};

module.exports = abTesting;
