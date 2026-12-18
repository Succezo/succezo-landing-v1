/**
 * STAFF & RESOURCE MANAGEMENT — Team members, roles, availability, performance
 */
const staffManagement = {
  schema: `
CREATE TABLE IF NOT EXISTS managed_staff_members (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  email           TEXT,
  phone           TEXT,
  role            TEXT DEFAULT 'agent',        -- admin | manager | agent | specialist
  avatar_url      TEXT,
  color           TEXT DEFAULT '#3B82F6',      -- calendar color
  bio             TEXT,
  skills_json      TEXT DEFAULT '[]',
  services_json   TEXT DEFAULT '[]',           -- assigned service IDs
  max_bookings_per_day INTEGER DEFAULT 10,
  is_active       INTEGER DEFAULT 1,
  commission_pct  REAL DEFAULT 0,             -- commission percentage
  settings_json   TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_availability (
  id              TEXT PRIMARY KEY,
  staff_id        TEXT NOT NULL,
  day_of_week     INTEGER,                     -- 0=Sun, 6=Sat (null = all)
  start_time      TEXT NOT NULL,
  end_time        TEXT NOT NULL,
  timezone        TEXT DEFAULT 'UTC',
  is_break        INTEGER DEFAULT 0,           -- if true, this is a break period
  break_label     TEXT,
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_time_off (
  id              TEXT PRIMARY KEY,
  staff_id        TEXT NOT NULL,
  start_date      TEXT NOT NULL,
  end_date        TEXT NOT NULL,
  start_time      TEXT DEFAULT '00:00',
  end_time        TEXT DEFAULT '23:59',
  reason          TEXT,
  is_approved     INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_commissions (
  id              TEXT PRIMARY KEY,
  staff_id        TEXT NOT NULL,
  booking_id      TEXT,
  amount          REAL NOT NULL,
  currency        TEXT DEFAULT 'USD',
  pct             REAL,
  status          TEXT DEFAULT 'pending',     -- pending | paid | cancelled
  paid_at         TEXT,
  notes           TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS staff_performance (
  id              TEXT PRIMARY KEY,
  staff_id        TEXT NOT NULL,
  period_start    TEXT NOT NULL,
  period_end      TEXT NOT NULL,
  total_bookings  INTEGER DEFAULT 0,
  completed_bookings INTEGER DEFAULT 0,
  cancelled_bookings INTEGER DEFAULT 0,
  total_revenue   REAL DEFAULT 0,
  avg_rating      REAL DEFAULT 0,
  response_time_avg REAL DEFAULT 0,           -- seconds
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS resources (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  type            TEXT DEFAULT 'room',         -- room | equipment | vehicle
  description     TEXT,
  location        TEXT,
  capacity        INTEGER DEFAULT 1,
  price_per_hour  REAL DEFAULT 0,
  image_url       TEXT,
  is_active       INTEGER DEFAULT 1,
  settings_json   TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS resource_bookings (
  id              TEXT PRIMARY KEY,
  resource_id     TEXT NOT NULL,
  booking_id      TEXT,
  title           TEXT NOT NULL,
  start_time      TEXT NOT NULL,
  end_time        TEXT NOT NULL,
  booked_by       TEXT,
  notes           TEXT,
  status          TEXT DEFAULT 'confirmed',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_staff_admin ON managed_staff_members(admin_id);
CREATE INDEX IF NOT EXISTS idx_staff_avail_staff ON staff_availability(staff_id);
CREATE INDEX IF NOT EXISTS idx_resources_admin ON resources(admin_id);
CREATE INDEX IF NOT EXISTS idx_resource_bookings_resource ON resource_bookings(resource_id);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO managed_staff_members (id, admin_id, name, email, role, skills_json, services_json) VALUES ('staff_demo', 'global', 'John Doe', 'john@bookme.dev', 'agent', '["consultation"]', '["svc_demo"]')`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager']);

    // ── Staff CRUD ─────────────────────────────────────────
    app.get('/api/staff', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM managed_staff_members WHERE admin_id = ? ORDER BY name').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, skills_json: JSON.parse(r.skills_json || '[]'), services_json: JSON.parse(r.services_json || '[]'), settings_json: JSON.parse(r.settings_json || '{}') })));
    });

    app.get('/api/staff/:id', requireAuth, (req, res) => {
      const staff = db.prepare('SELECT * FROM managed_staff_members WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!staff) return res.status(404).json({ error: 'Not found' });
      const availability = db.prepare('SELECT * FROM staff_availability WHERE staff_id = ? ORDER BY day_of_week, start_time').all(req.params.id);
      const timeOff = db.prepare('SELECT * FROM staff_time_off WHERE staff_id = ? ORDER BY start_date').all(req.params.id);
      const performance = db.prepare('SELECT * FROM staff_performance WHERE staff_id = ? ORDER BY period_start DESC LIMIT 12').all(req.params.id);
      res.json({ ...staff, skills_json: JSON.parse(staff.skills_json || '[]'), services_json: JSON.parse(staff.services_json || '[]'), availability, timeOff, performance });
    });

    app.post('/api/staff', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, email, phone, role, avatar_url, color, bio, skills_json, services_json, max_bookings_per_day, commission_pct, settings_json } = req.body;
      db.prepare('INSERT INTO managed_staff_members (id, admin_id, name, email, phone, role, avatar_url, color, bio, skills_json, services_json, max_bookings_per_day, commission_pct, settings_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, email || '', phone || '', role || 'agent', avatar_url || '', color || '#3B82F6', bio || '', JSON.stringify(skills_json || []), JSON.stringify(services_json || []), max_bookings_per_day || 10, commission_pct || 0, JSON.stringify(settings_json || {}));
      audit(req, 'staff_created', { staffId: id, name });
      res.json({ id });
    });

    app.put('/api/staff/:id', requireAuth, (req, res) => {
      const { name, email, phone, role, avatar_url, color, bio, skills_json, services_json, is_active, max_bookings_per_day, commission_pct, settings_json } = req.body;
      db.prepare('UPDATE managed_staff_members SET name=?, email=?, phone=?, role=?, avatar_url=?, color=?, bio=?, skills_json=?, services_json=?, is_active=?, max_bookings_per_day=?, commission_pct=?, settings_json=? WHERE id=? AND admin_id=?').run(name, email || '', phone || '', role || 'agent', avatar_url || '', color || '#3B82F6', bio || '', JSON.stringify(skills_json || []), JSON.stringify(services_json || []), is_active ? 1 : 0, max_bookings_per_day || 10, commission_pct || 0, JSON.stringify(settings_json || {}), req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/staff/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM managed_staff_members WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Staff Availability ─────────────────────────────────
    app.get('/api/staff/:id/availability', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM staff_availability WHERE staff_id = ? ORDER BY day_of_week, start_time').all(req.params.id);
      res.json(rows);
    });

    app.post('/api/staff/:id/availability', requireAuth, (req, res) => {
      const id = uuidv4();
      const { day_of_week, start_time, end_time, timezone, is_break, break_label } = req.body;
      db.prepare('INSERT INTO staff_availability (id, staff_id, day_of_week, start_time, end_time, timezone, is_break, break_label) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, day_of_week ?? null, start_time, end_time, timezone || 'UTC', is_break ? 1 : 0, break_label || '');
      res.json({ id });
    });

    app.delete('/api/staff/availability/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM staff_availability WHERE id = ?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Time Off ───────────────────────────────────────────
    app.get('/api/staff/:id/time-off', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM staff_time_off WHERE staff_id = ? ORDER BY start_date').all(req.params.id);
      res.json(rows);
    });

    app.post('/api/staff/:id/time-off', requireAuth, (req, res) => {
      const id = uuidv4();
      const { start_date, end_date, start_time, end_time, reason, is_approved } = req.body;
      db.prepare('INSERT INTO staff_time_off (id, staff_id, start_date, end_date, start_time, end_time, reason, is_approved) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, start_date, end_date, start_time || '00:00', end_time || '23:59', reason || '', is_approved ? 1 : 0);
      res.json({ id });
    });

    app.delete('/api/staff/time-off/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM staff_time_off WHERE id = ?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Commissions ────────────────────────────────────────
    app.get('/api/staff/:id/commissions', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM staff_commissions WHERE staff_id = ? ORDER BY created_at DESC').all(req.params.id);
      const total = db.prepare('SELECT SUM(amount) as total FROM staff_commissions WHERE staff_id = ? AND status = "paid"').get(req.params.id);
      res.json({ commissions: rows, total_paid: total.total || 0 });
    });

    app.post('/api/staff/:id/commissions', requireAuth, (req, res) => {
      const id = uuidv4();
      const { booking_id, amount, currency, pct, status, notes } = req.body;
      db.prepare('INSERT INTO staff_commissions (id, staff_id, booking_id, amount, currency, pct, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, booking_id || '', amount, currency || 'USD', pct || 0, status || 'pending', notes || '');
      res.json({ id });
    });

    app.put('/api/staff/commissions/:id/pay', requireAuth, (req, res) => {
      db.prepare('UPDATE staff_commissions SET status = "paid", paid_at = datetime("now") WHERE id = ?').run(req.params.id);
      res.json({ message: 'Commission marked as paid' });
    });

    // ── Performance ────────────────────────────────────────
    app.get('/api/staff/:id/performance', requireAuth, (req, res) => {
      const { period = 'monthly' } = req.query;
      const rows = db.prepare('SELECT * FROM staff_performance WHERE staff_id = ? ORDER BY period_start DESC LIMIT 12').all(req.params.id);
      res.json(rows);
    });

    app.post('/api/staff/:id/performance/recalculate', requireAuth, (req, res) => {
      const now = new Date();
      const periodStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const periodEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString();

      const bookings = db.prepare('SELECT * FROM bookings WHERE staff_id = ? AND start_time >= ? AND start_time <= ?').all(req.params.id, periodStart, periodEnd);
      const total = bookings.length;
      const completed = bookings.filter(b => b.status === 'completed').length;
      const cancelled = bookings.filter(b => b.status === 'cancelled').length;
      const revenue = bookings.filter(b => b.status === 'completed').reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0);

      const perfId = uuidv4();
      db.prepare('INSERT OR REPLACE INTO staff_performance (id, staff_id, period_start, period_end, total_bookings, completed_bookings, cancelled_bookings, total_revenue) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(perfId, req.params.id, periodStart, periodEnd, total, completed, cancelled, revenue);
      res.json({ id: perfId, total_bookings: total, completed, cancelled, revenue });
    });

    // ── Public: Get staff for booking ──────────────────────
    app.get('/api/staff/public/:adminId', (req, res) => {
      const rows = db.prepare('SELECT id, name, email, role, avatar_url, color, bio, skills_json FROM managed_staff_members WHERE admin_id = ? AND is_active = 1').all(req.params.adminId);
      res.json(rows.map(r => ({ ...r, skills_json: JSON.parse(r.skills_json || '[]') })));
    });

    // ── Resources CRUD ─────────────────────────────────────
    app.get('/api/resources', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM resources WHERE admin_id = ? ORDER BY name').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, settings_json: JSON.parse(r.settings_json || '{}') })));
    });

    app.post('/api/resources', requireAuth, (req, res) => {
      const id = uuidv4();
      const { name, type, description, location, capacity, price_per_hour, image_url, settings_json } = req.body;
      db.prepare('INSERT INTO resources (id, admin_id, name, type, description, location, capacity, price_per_hour, image_url, settings_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, name, type || 'room', description || '', location || '', capacity || 1, price_per_hour || 0, image_url || '', JSON.stringify(settings_json || {}));
      res.json({ id });
    });

    app.put('/api/resources/:id', requireAuth, (req, res) => {
      const { name, type, description, location, capacity, price_per_hour, image_url, is_active, settings_json } = req.body;
      db.prepare('UPDATE resources SET name=?, type=?, description=?, location=?, capacity=?, price_per_hour=?, image_url=?, is_active=?, settings_json=? WHERE id=? AND admin_id=?').run(name, type || 'room', description || '', location || '', capacity || 1, price_per_hour || 0, image_url || '', is_active ? 1 : 0, JSON.stringify(settings_json || {}), req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/resources/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM resources WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Resource Bookings ──────────────────────────────────
    app.get('/api/resources/:id/bookings', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM resource_bookings WHERE resource_id = ? ORDER BY start_time').all(req.params.id);
      res.json(rows);
    });

    app.post('/api/resources/:id/bookings', requireAuth, (req, res) => {
      const id = uuidv4();
      const { booking_id, title, start_time, end_time, booked_by, notes, status } = req.body;
      db.prepare('INSERT INTO resource_bookings (id, resource_id, booking_id, title, start_time, end_time, booked_by, notes, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, booking_id || '', title, start_time, end_time, booked_by || '', notes || '', status || 'confirmed');
      res.json({ id });
    });

    app.delete('/api/resources/bookings/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM resource_bookings WHERE id = ?').run(req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Public: Get resources ──────────────────────────────
    app.get('/api/resources/public/:adminId', (req, res) => {
      const rows = db.prepare('SELECT * FROM resources WHERE admin_id = ? AND is_active = 1').all(req.params.adminId);
      res.json(rows);
    });

    // ── Staff Dashboard Stats ──────────────────────────────
    app.get('/api/staff/stats', requireAuth, (req, res) => {
      const total = db.prepare('SELECT count(*) as c FROM managed_staff_members WHERE admin_id = ?').get(req.user.admin_id);
      const active = db.prepare('SELECT count(*) as c FROM managed_staff_members WHERE admin_id = ? AND is_active = 1').get(req.user.admin_id);
      const upcoming = db.prepare('SELECT count(*) as c FROM bookings WHERE admin_id = ? AND staff_id IS NOT NULL AND status = "confirmed" AND start_time > datetime("now")').get(req.user.admin_id);
      const revenue = db.prepare('SELECT SUM(amount) as r FROM bookings WHERE admin_id = ? AND status = "completed" AND start_time >= date("now", "-30 days")').get(req.user.admin_id);
      res.json({ total_staff: total.c, active_staff: active.c, upcoming_appointments: upcoming.c, monthly_revenue: revenue.r || 0 });
    });
  }
};

module.exports = staffManagement;
