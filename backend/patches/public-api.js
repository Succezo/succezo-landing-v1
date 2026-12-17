// ============================================================
//  PUBLIC API GATEWAY PATCH
//  Appended to server.js - public REST API with API key auth,
//  scopes, rate limiting, webhook delivery, versioning,
//  developer portal, and OpenAPI docs.
// ============================================================

const PUBLIC_API_SCHEMA = `
CREATE TABLE IF NOT EXISTS api_keys (
  id TEXT PRIMARY KEY, page_id TEXT, name TEXT NOT NULL,
  key_hash TEXT NOT NULL, prefix TEXT NOT NULL,
  scopes TEXT DEFAULT '[]', last_used_at TEXT,
  expires_at TEXT, rate_limit_per_hour INTEGER DEFAULT 1000,
  active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_api_keys_page ON api_keys(page_id, active);

CREATE TABLE IF NOT EXISTS developer_apps (
  id TEXT PRIMARY KEY, page_id TEXT NOT NULL,
  name TEXT NOT NULL, description TEXT DEFAULT '',
  website_url TEXT, callback_url TEXT,
  active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id TEXT PRIMARY KEY, webhook_id TEXT NOT NULL,
  url TEXT NOT NULL, method TEXT DEFAULT 'POST',
  headers TEXT DEFAULT '{}', payload TEXT DEFAULT '{}',
  status_code INTEGER, response_body TEXT,
  success INTEGER DEFAULT 0,
  attempt INTEGER DEFAULT 1, max_attempts INTEGER DEFAULT 5,
  next_retry_at TEXT, created_at TEXT DEFAULT (datetime('now')),
  delivered_at TEXT
);

CREATE TABLE IF NOT EXISTS api_rate_limits (
  id TEXT PRIMARY KEY, api_key_id TEXT NOT NULL,
  endpoint_pattern TEXT NOT NULL, request_count INTEGER DEFAULT 1,
  window_start TEXT NOT NULL, window_seconds INTEGER DEFAULT 60,
  FOREIGN KEY (api_key_id) REFERENCES api_keys(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_api_rate_limits_key_window ON api_rate_limits(api_key_id, window_start);
`;

db.exec(PUBLIC_API_SCHEMA);

const PUBLIC_API_SCOPES = [
  'pages:read', 'pages:write', 'bookings:read', 'bookings:write',
  'customers:read', 'analytics:read', 'webhooks:write'
];

function hasScope(apiKey, requiredScope) {
  if (!apiKey || !apiKey.scopes) return false;
  const scopes = JSON.parse(apiKey.scopes || '[]');
  if (scopes.includes('*')) return true;
  return scopes.includes(requiredScope);
}

function requireScope(scope) {
  return (req, res, next) => {
    const apiKey = req.publicApiKey;
    if (!apiKey) return res.status(401).json({ error: 'API key required', code: 'API_KEY_REQUIRED' });
    if (!hasScope(apiKey, scope)) return res.status(403).json({ error: 'Insufficient scope', code: 'INSUFFICIENT_SCOPE', required: scope, your_scopes: JSON.parse(apiKey.scopes || '[]') });
    next();
  };
}

const apiRateLimitStore = new Map();

function checkRateLimit(apiKeyId, limit, windowSec) {
  const key = apiKeyId + ':' + Math.floor(Date.now() / 1000 / windowSec);
  const current = apiRateLimitStore.get(key) || 0;
  if (current >= limit) return false;
  apiRateLimitStore.set(key, current + 1);
  if (Math.random() < 0.01) {
    const cutoff = Date.now() - 3600000;
    for (const [k, v] of apiRateLimitStore.entries()) {
      const ts = parseInt(k.split(':').pop()) * 1000;
      if (ts < cutoff) apiRateLimitStore.delete(k);
    }
  }
  return true;
}

function publicApiAuth(req, res, next) {
  const key = req.headers['x-api-key'] || req.query.api_key;
  if (!key) return res.status(401).json({ error: 'API key required', code: 'API_KEY_MISSING' });

  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  const apiKey = db.prepare('SELECT * FROM api_keys WHERE key_hash=? AND active=1').get(keyHash);
  if (!apiKey) return res.status(401).json({ error: 'Invalid API key', code: 'API_KEY_INVALID' });

  if (apiKey.expires_at && new Date(apiKey.expires_at) < new Date()) {
    return res.status(401).json({ error: 'API key expired', code: 'API_KEY_EXPIRED' });
  }

  const rateLimit = parseInt(apiKey.rate_limit_per_hour) || 1000;
  const windowSec = 60;
  if (!checkRateLimit(apiKey.id, rateLimit, windowSec)) {
    res.set('Retry-After', '60');
    return res.status(429).json({ error: 'Rate limit exceeded', code: 'RATE_LIMIT_EXCEEDED', retry_after: 60 });
  }

  db.prepare('UPDATE api_keys SET last_used_at=datetime(\'now\') WHERE id=?').run(apiKey.id);
  req.publicApiKey = apiKey;
  req.apiKeyId = apiKey.id;
  req.pageId = apiKey.page_id;
  next();
}

app.use('/api/v1', (req, res, next) => {
  const version = req.headers['accept'] ? (req.headers['accept'].includes('vnd.bookme.v2+json') ? 'v2' : 'v1') : 'v1';
  req.apiVersion = version;
  res.set('X-API-Supported-Versions', 'v1');
  res.set('X-API-Version', 'v1');
  next();
});

// GET /api/v1/pages
app.get('/api/v1/pages', publicApiAuth, requireScope('pages:read'), (req, res) => {
  try {
    const { limit, offset, published } = req.query;
    const limitVal = Math.min(parseInt(limit) || 50, 100);
    const offsetVal = parseInt(offset) || 0;
    let sql = 'SELECT id, slug, title, domain, is_published, created_at, updated_at FROM pages';
    const params = [];
    if (published === 'true') sql += ' WHERE is_published=1';
    else if (published === 'false') sql += ' WHERE is_published=0';
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);
    const pages = db.prepare(sql).all(...params);
    res.json({ data: pages, meta: { limit: limitVal, offset: offsetVal, count: pages.length } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch pages', code: 'FETCH_ERROR', detail: err.message });
  }
});

// GET /api/v1/pages/:id
app.get('/api/v1/pages/:id', publicApiAuth, requireScope('pages:read'), (req, res) => {
  try {
    const page = db.prepare('SELECT id, slug, title, domain, is_published, settings, created_at, updated_at FROM pages WHERE id=?').get(req.params.id);
    if (!page) return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
    res.json({ data: page });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch page', code: 'FETCH_ERROR', detail: err.message });
  }
});

// POST /api/v1/pages
app.post('/api/v1/pages', publicApiAuth, requireScope('pages:write'), (req, res) => {
  try {
    const { slug, title, domain, is_published, settings } = req.body;
    if (!slug) return res.status(400).json({ error: 'slug is required', code: 'VALIDATION_ERROR' });
    const existing = db.prepare('SELECT id FROM pages WHERE slug=?').get(slug);
    if (existing) return res.status(409).json({ error: 'Page with this slug already exists', code: 'SLUG_EXISTS' });
    const pageId = uuidv4();
    db.prepare('INSERT INTO pages (id, slug, title, domain, is_published, settings) VALUES (?,?,?,?,?,?)').run(pageId, slug, title || 'Welcome', domain || null, is_published ? 1 : 0, JSON.stringify(settings || {}));
    const page = db.prepare('SELECT id, slug, title, domain, is_published, settings, created_at FROM pages WHERE id=?').get(pageId);
    res.status(201).json({ data: page, message: 'Page created successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create page', code: 'CREATE_ERROR', detail: err.message });
  }
});

// PUT /api/v1/pages/:id
app.put('/api/v1/pages/:id', publicApiAuth, requireScope('pages:write'), (req, res) => {
  try {
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(req.params.id);
    if (!page) return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
    const { slug, title, domain, is_published, settings } = req.body;
    const updates = {};
    if (slug !== undefined) updates.slug = slug;
    if (title !== undefined) updates.title = title;
    if (domain !== undefined) updates.domain = domain;
    if (is_published !== undefined) updates.is_published = is_published ? 1 : 0;
    if (settings !== undefined) updates.settings = JSON.stringify(settings);
    updates.updated_at = new Date().toISOString();
    const setClause = Object.keys(updates).map(k => k + '=?').join(', ');
    db.prepare('UPDATE pages SET ' + setClause + ' WHERE id=?').run(...Object.values(updates), req.params.id);
    const updated = db.prepare('SELECT id, slug, title, domain, is_published, settings, created_at, updated_at FROM pages WHERE id=?').get(req.params.id);
    res.json({ data: updated, message: 'Page updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update page', code: 'UPDATE_ERROR', detail: err.message });
  }
});

// DELETE /api/v1/pages/:id
app.delete('/api/v1/pages/:id', publicApiAuth, requireScope('pages:write'), (req, res) => {
  try {
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(req.params.id);
    if (!page) return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
    db.prepare('DELETE FROM pages WHERE id=?').run(req.params.id);
    res.json({ success: true, message: 'Page deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete page', code: 'DELETE_ERROR', detail: err.message });
  }
});
// GET /api/v1/bookings
app.get('/api/v1/bookings', publicApiAuth, requireScope('bookings:read'), (req, res) => {
  try {
    const { page_id, status, limit, offset, date_from, date_to } = req.query;
    const limitVal = Math.min(parseInt(limit) || 50, 100);
    const offsetVal = parseInt(offset) || 0;
    let sql = 'SELECT id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, status, notes, meet_link, reminder_sent, created_at FROM bookings WHERE 1=1';
    const params = [];
    if (req.pageId) { sql += ' AND page_id=?'; params.push(req.pageId); }
    if (status) { sql += ' AND status=?'; params.push(status); }
    if (date_from) { sql += ' AND date >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date <= ?'; params.push(date_to); }
    sql += ' ORDER BY date DESC LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);
    const bookings = db.prepare(sql).all(...params);
    res.json({ data: bookings, meta: { limit: limitVal, offset: offsetVal, count: bookings.length, filters: { page_id: req.pageId, status, date_from, date_to } } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings', code: 'FETCH_ERROR', detail: err.message });
  }
});

// GET /api/v1/bookings/:id
app.get('/api/v1/bookings/:id', publicApiAuth, requireScope('bookings:read'), (req, res) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found', code: 'BOOKING_NOT_FOUND' });
    if (req.pageId && booking.page_id !== req.pageId) return res.status(403).json({ error: 'Access denied', code: 'ACCESS_DENIED' });
    res.json({ data: booking });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch booking', code: 'FETCH_ERROR', detail: err.message });
  }
});

// POST /api/v1/bookings
app.post('/api/v1/bookings', publicApiAuth, requireScope('bookings:write'), (req, res) => {
  try {
    const pageId = req.body.page_id || req.pageId;
    if (!pageId) return res.status(400).json({ error: 'page_id is required', code: 'VALIDATION_ERROR' });
    const { service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes } = req.body;
    if (!service_id || !date || !time_slot) return res.status(400).json({ error: 'service_id, date, and time_slot are required', code: 'VALIDATION_ERROR' });
    const service = db.prepare('SELECT id, duration_min FROM services WHERE id=? AND page_id=? AND active=1').get(service_id, pageId);
    if (!service) return res.status(404).json({ error: 'Service not found or inactive', code: 'SERVICE_NOT_FOUND' });
    const duration = duration_min || service.duration_min;
    const dayOfWeek = new Date(date + 'T00:00:00').getDay();
    const availability = db.prepare('SELECT id FROM availability WHERE page_id=? AND day_of_week=? AND start_time<=? AND end_time>=?').get(pageId, dayOfWeek, time_slot, time_slot);
    if (!availability) return res.status(409).json({ error: 'This time slot is not available', code: 'SLOT_UNAVAILABLE' });
    const blackout = db.prepare('SELECT id FROM blackouts WHERE page_id=? AND date=?').get(pageId, date);
    if (blackout) return res.status(409).json({ error: 'This date is not available', code: 'BLACKOUT_DATE' });
    const existing = db.prepare("SELECT id FROM bookings WHERE page_id=? AND date=? AND time_slot=? AND status != 'cancelled'").get(pageId, date, time_slot);
    if (existing) return res.status(409).json({ error: 'This time slot is already booked', code: 'SLOT_TAKEN' });
    const bookingId = uuidv4();
    const meetLink = 'https://meet.bookme.app/' + bookingId;
    db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, meet_link) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(bookingId, pageId, service_id, visitor_name || null, visitor_email || null, visitor_phone || null, date, time_slot, duration, notes || null, meetLink);
    const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(bookingId);
    res.status(201).json({ data: booking, message: 'Booking created successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create booking', code: 'CREATE_ERROR', detail: err.message });
  }
});

// PUT /api/v1/bookings/:id
app.put('/api/v1/bookings/:id', publicApiAuth, requireScope('bookings:write'), (req, res) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found', code: 'BOOKING_NOT_FOUND' });
    if (req.pageId && booking.page_id !== req.pageId) return res.status(403).json({ error: 'Access denied', code: 'ACCESS_DENIED' });
    const { status, date, time_slot, notes, visitor_name, visitor_email, visitor_phone } = req.body;
    const updates = {};
    if (status !== undefined) updates.status = status;
    if (date !== undefined) updates.date = date;
    if (time_slot !== undefined) updates.time_slot = time_slot;
    if (notes !== undefined) updates.notes = notes;
    if (visitor_name !== undefined) updates.visitor_name = visitor_name;
    if (visitor_email !== undefined) updates.visitor_email = visitor_email;
    if (visitor_phone !== undefined) updates.visitor_phone = visitor_phone;
    if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No fields to update', code: 'VALIDATION_ERROR' });
    const setClause = Object.keys(updates).map(k => k + '=?').join(', ');
    db.prepare('UPDATE bookings SET ' + setClause + ' WHERE id=?').run(...Object.values(updates), booking.id);
    const updated = db.prepare('SELECT * FROM bookings WHERE id=?').get(booking.id);
    res.json({ data: updated, message: 'Booking updated successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update booking', code: 'UPDATE_ERROR', detail: err.message });
  }
});
// GET /api/v1/customers
app.get('/api/v1/customers', publicApiAuth, requireScope('customers:read'), (req, res) => {
  try {
    const { page_id, limit, offset, search } = req.query;
    const limitVal = Math.min(parseInt(limit) || 50, 100);
    const offsetVal = parseInt(offset) || 0;
    const effectivePageId = page_id || req.pageId;
    if (!effectivePageId) return res.status(400).json({ error: 'page_id is required', code: 'VALIDATION_ERROR' });
    let sql = 'SELECT id, page_id, form_type, data, status, created_at FROM submissions WHERE page_id=?';
    const params = [effectivePageId];
    if (search) { sql += ' AND data LIKE ?'; params.push('%' + search + '%'); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);
    const submissions = db.prepare(sql).all(...params);
    const customers = submissions.map(s => {
      try { const data = JSON.parse(s.data); return { id: s.id, page_id: s.page_id, form_type: s.form_type, data, status: s.status, created_at: s.created_at, email: data.email || null, name: data.name || null, phone: data.phone || null }; }
      catch { return { id: s.id, page_id: s.page_id, form_type: s.form_type, data: s.data, status: s.status, created_at: s.created_at }; }
    });
    res.json({ data: customers, meta: { limit: limitVal, offset: offsetVal, count: customers.length, page_id: effectivePageId } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch customers', code: 'FETCH_ERROR', detail: err.message });
  }
});

// GET /api/v1/analytics
app.get('/api/v1/analytics', publicApiAuth, requireScope('analytics:read'), (req, res) => {
  try {
    const { page_id, metric, from, to } = req.query;
    const effectivePageId = page_id || req.pageId;
    if (!effectivePageId) return res.status(400).json({ error: 'page_id is required', code: 'VALIDATION_ERROR' });
    const now = new Date();
    let dateFrom = from || new Date(now - 7 * 86400000).toISOString();
    let dateTo = to || now.toISOString();
    const data = {};
    if (!metric || metric === 'overview') {
      const pv = db.prepare('SELECT COUNT(*) as count FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ?').get(effectivePageId, dateFrom, dateTo);
      const bk = db.prepare('SELECT COUNT(*) as count FROM bookings WHERE page_id=? AND created_at >= ? AND created_at <= ?').get(effectivePageId, dateFrom, dateTo);
      const sub = db.prepare('SELECT COUNT(*) as count FROM submissions WHERE page_id=? AND created_at >= ? AND created_at <= ?').get(effectivePageId, dateFrom, dateTo);
      const me = db.prepare('SELECT COUNT(*) as count FROM mobile_events WHERE page_id=? AND created_at >= ? AND created_at <= ?').get(effectivePageId, dateFrom, dateTo);
      data.overview = { page_views: pv.count, bookings: bk.count, submissions: sub.count, mobile_events: me.count, period: { from: dateFrom, to: dateTo } };
    }
    if (!metric || metric === 'events') {
      const events = db.prepare('SELECT event_type, COUNT(*) as count FROM mobile_events WHERE page_id=? AND created_at >= ? AND created_at <= ? GROUP BY event_type ORDER BY count DESC').all(effectivePageId, dateFrom, dateTo);
      data.events = events;
    }
    if (!metric || metric === 'daily') {
      const daily = db.prepare('SELECT date(created_at) as date, COUNT(*) as count FROM mobile_events WHERE page_id=? AND created_at >= ? AND created_at <= ? GROUP BY date(created_at) ORDER BY date').all(effectivePageId, dateFrom, dateTo);
      data.daily = daily;
    }
    res.json({ data, meta: { page_id: effectivePageId, period: { from: dateFrom, to: dateTo }, metric: metric || 'all' } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics', code: 'FETCH_ERROR', detail: err.message });
  }
});
// GET /api/v1/services/:pageId
app.get('/api/v1/services/:pageId', (req, res) => {
  try {
    const pageId = req.params.pageId;
    const page = db.prepare('SELECT id, title FROM pages WHERE id=?').get(pageId);
    if (!page) return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
    const services = db.prepare('SELECT id, name, description, duration_min, price, color, sort_order, active FROM services WHERE page_id=? AND active=1 ORDER BY sort_order ASC, name ASC').all(pageId);
    const result = services.map(s => ({ id: s.id, name: s.name, description: s.description, duration_min: s.duration_min, price: s.price, color: s.color, formatted_price: s.price > 0 ? '$' + s.price.toFixed(2) : 'Free' }));
    res.json({ data: result, page_id: pageId, page_title: page.title, count: result.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch services', code: 'FETCH_ERROR', detail: err.message });
  }
});

// GET /api/v1/availability/:pageId
app.get('/api/v1/availability/:pageId', (req, res) => {
  try {
    const pageId = req.params.pageId;
    const { date, days_ahead } = req.query;
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(pageId);
    if (!page) return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
    const availability = db.prepare('SELECT day_of_week, start_time, end_time FROM availability WHERE page_id=? ORDER BY day_of_week, start_time').all(pageId);
    const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const slots = availability.map(a => ({ day: dayNames[a.day_of_week], day_of_week: a.day_of_week, start: a.start_time, end: a.end_time }));
    const queryDate = date || new Date().toISOString().split('T')[0];
    const targetDate = new Date(queryDate + 'T00:00:00');
    const maxDays = parseInt(days_ahead) || 14;
    const blackouts = db.prepare('SELECT date, reason FROM blackouts WHERE page_id=? AND date >= ? AND date <= ?').all(pageId, queryDate, new Date(targetDate.getTime() + maxDays * 86400000).toISOString().split('T')[0]);
    const blackoutDates = {};
    blackouts.forEach(b => { blackoutDates[b.date] = b.reason; });
    const availableSlots = [];
    for (let d = 0; d < maxDays; d++) {
      const currentDate = new Date(targetDate.getTime() + d * 86400000);
      const dateStr = currentDate.toISOString().split('T')[0];
      const dow = currentDate.getDay();
      if (blackoutDates[dateStr]) continue;
      const daySlots = availability.filter(a => a.day_of_week === dow);
      daySlots.forEach(s => { availableSlots.push({ date: dateStr, day: dayNames[dow], start: s.start_time, end: s.end_time }); });
    }
    res.json({ data: { slots, available: availableSlots, blackouts }, page_id: pageId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch availability', code: 'FETCH_ERROR', detail: err.message });
  }
});
// POST /api/v1/webhooks
app.post('/api/v1/webhooks', publicApiAuth, requireScope('webhooks:write'), (req, res) => {
  try {
    const { page_id, source, webhook_url, secret, payload_type } = req.body;
    if (!page_id || !source || !webhook_url) return res.status(400).json({ error: 'page_id, source, and webhook_url are required', code: 'VALIDATION_ERROR' });
    const validSources = ['stripe', 'paypal', 'zoom', 'teams', 'custom'];
    if (!validSources.includes(source)) return res.status(400).json({ error: 'Invalid source. Must be one of: ' + validSources.join(', '), code: 'VALIDATION_ERROR' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found', code: 'PAGE_NOT_FOUND' });
    const webhookId = uuidv4();
    const webhookSecret = secret || crypto.randomBytes(32).toString('hex');
    db.prepare('INSERT INTO webhooks (id, page_id, source, webhook_id, secret, payload_type, active) VALUES (?,?,?,?,?,?,1)').run(webhookId, page_id, source, uuidv4(), webhookSecret, payload_type || 'json');
    res.status(201).json({ data: { id: webhookId, page_id, source, webhook_url, secret: webhookSecret, payload_type: payload_type || 'json', active: true, created_at: new Date().toISOString() }, message: 'Webhook registered successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register webhook', code: 'CREATE_ERROR', detail: err.message });
  }
});

// GET /api/v1/webhooks
app.get('/api/v1/webhooks', publicApiAuth, requireScope('webhooks:write'), (req, res) => {
  try {
    const { page_id } = req.query;
    let sql = 'SELECT id, page_id, source, webhook_id, payload_type, active, created_at FROM webhooks WHERE 1=1';
    const params = [];
    if (req.pageId) { sql += ' AND page_id=?'; params.push(req.pageId); }
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    const webhooks = db.prepare(sql).all(...params);
    res.json({ data: webhooks, count: webhooks.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch webhooks', code: 'FETCH_ERROR', detail: err.message });
  }
});

// POST /api/v1/webhooks/:id/deliver
app.post('/api/v1/webhooks/:id/deliver', publicApiAuth, requireScope('webhooks:write'), (req, res) => {
  try {
    const webhook = db.prepare('SELECT * FROM webhooks WHERE id=?').get(req.params.id);
    if (!webhook) return res.status(404).json({ error: 'Webhook not found', code: 'WEBHOOK_NOT_FOUND' });
    if (req.pageId && webhook.page_id !== req.pageId) return res.status(403).json({ error: 'Access denied', code: 'ACCESS_DENIED' });
    const payload = req.body.payload || {};
    const headers = JSON.stringify({ 'Content-Type': 'application/json', 'X-BookMe-Signature': webhook.secret });
    const deliveryId = uuidv4();
    db.prepare('INSERT INTO webhook_deliveries (id, webhook_id, url, headers, payload, attempt, max_attempts) VALUES (?,?,?,?,?,?,?)').run(deliveryId, webhook.id, webhook.webhook_url, headers, JSON.stringify(payload), 1, 5);
    const startTime = Date.now();
    axios.post(webhook.webhook_url, payload, { headers: JSON.parse(headers), timeout: 10000 })
      .then(response => {
        db.prepare('UPDATE webhook_deliveries SET status_code=?, response_body=?, success=1, delivered_at=datetime(\'now\') WHERE id=?').run(response.status, JSON.stringify(response.data).slice(0, 2000), deliveryId);
      })
      .catch(error => {
        const nextRetry = new Date(Date.now() + Math.pow(2, 1) * 60000).toISOString();
        db.prepare('UPDATE webhook_deliveries SET status_code=?, response_body=?, next_retry_at=? WHERE id=?').run(error.response?.status || 0, error.message, nextRetry, deliveryId);
      });
    res.json({ success: true, delivery_id: deliveryId, webhook_id: webhook.id, status: 'delivery_queued', message: 'Webhook delivery initiated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to deliver webhook', code: 'DELIVERY_ERROR', detail: err.message });
  }
});
// GET /api/v1/docs
app.get('/api/v1/docs', (req, res) => {
  try {
    const openApiSpec = {
      openapi: '3.0.3',
      info: { title: 'BookMe Public API', version: '1.0.0', description: 'Public REST API for BookMe platform integration' },
      servers: [{ url: '/api/v1', description: 'API v1' }],
      security: [{ ApiKeyAuth: [] }],
      components: {
        securitySchemes: { ApiKeyAuth: { type: 'apiKey', in: 'header', name: 'X-API-Key', description: 'Your BookMe API key' } },
        schemas: {
          Page: { type: 'object', properties: { id: { type: 'string' }, slug: { type: 'string' }, title: { type: 'string' }, domain: { type: 'string' }, is_published: { type: 'boolean' }, settings: { type: 'object' }, created_at: { type: 'string' }, updated_at: { type: 'string' } } },
          Booking: { type: 'object', properties: { id: { type: 'string' }, page_id: { type: 'string' }, service_id: { type: 'string' }, visitor_name: { type: 'string' }, visitor_email: { type: 'string' }, date: { type: 'string' }, time_slot: { type: 'string' }, duration_min: { type: 'integer' }, status: { type: 'string' }, created_at: { type: 'string' } } },
          Error: { type: 'object', properties: { error: { type: 'string' }, code: { type: 'string' }, detail: { type: 'string' } } }
        }
      },
      paths: {
        '/pages': {
          get: { summary: 'List pages', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'limit', in: 'query', schema: { type: 'integer', default: 50 } }, { name: 'offset', in: 'query', schema: { type: 'integer', default: 0 } }], responses: { '200': { description: 'List of pages' } } },
          post: { summary: 'Create page', security: [{ ApiKeyAuth: [] }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['slug'], properties: { slug: { type: 'string' }, title: { type: 'string' } } } } } }, responses: { '201': { description: 'Page created' } } }
        },
        '/pages/{id}': {
          get: { summary: 'Get page', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Page details' } } },
          put: { summary: 'Update page', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Page updated' } } },
          delete: { summary: 'Delete page', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Page deleted' } } }
        },
        '/bookings': {
          get: { summary: 'List bookings', security: [{ ApiKeyAuth: [] }], responses: { '200': { description: 'List of bookings' } } },
          post: { summary: 'Create booking', security: [{ ApiKeyAuth: [] }], responses: { '201': { description: 'Booking created' } } }
        },
        '/bookings/{id}': {
          get: { summary: 'Get booking', security: [{ ApiKeyAuth: [] }], responses: { '200': { description: 'Booking details' } } },
          put: { summary: 'Update booking', security: [{ ApiKeyAuth: [] }], responses: { '200': { description: 'Booking updated' } } }
        },
        '/customers': { get: { summary: 'List customers', security: [{ ApiKeyAuth: [] }], responses: { '200': { description: 'List of customers' } } } },
        '/analytics': { get: { summary: 'Get analytics', security: [{ ApiKeyAuth: [] }], responses: { '200': { description: 'Analytics data' } } } },
        '/services/{pageId}': { get: { summary: 'List services', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'pageId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'List of services' } } } },
        '/availability/{pageId}': { get: { summary: 'Get availability', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'pageId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Availability slots' } } } },
        '/webhooks': { get: { summary: 'List webhooks', security: [{ ApiKeyAuth: [] }], responses: { '200': { description: 'List of webhooks' } } }, post: { summary: 'Register webhook', security: [{ ApiKeyAuth: [] }], responses: { '201': { description: 'Webhook registered' } } } },
        '/webhooks/{id}/deliver': { post: { summary: 'Manual webhook delivery', security: [{ ApiKeyAuth: [] }], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Delivery queued' } } } }
      }
    };
    res.json(openApiSpec);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate API docs', code: 'DOCS_ERROR', detail: err.message });
  }
});

// GET /api/v1/docs/oauth2
app.get('/api/v1/docs/oauth2', (req, res) => {
  try {
    res.json({ oauth2: { type: 'oauth2', description: 'BookMe uses API keys for authentication. Contact support@bookme.app to obtain an API key for your application.', flows: { apiKey: { description: 'Include your API key in the X-API-Key header or as a query parameter api_key.' } } } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load OAuth2 docs', detail: err.message });
  }
});

// GET /api/v1/status
app.get('/api/v1/status', (req, res) => {
  try {
    const apiKeys = db.prepare('SELECT COUNT(*) as count FROM api_keys WHERE active=1').get();
    const pages = db.prepare('SELECT COUNT(*) as count FROM pages').get();
    const bookings = db.prepare('SELECT COUNT(*) as count FROM bookings').get();
    res.json({ status: 'operational', version: 'v1', timestamp: new Date().toISOString(), stats: { active_api_keys: apiKeys.count, total_pages: pages.count, total_bookings: bookings.count } });
  } catch (err) {
    res.json({ status: 'operational', version: 'v1', timestamp: new Date().toISOString() });
  }
});

// GET /api/v1/health
app.get('/api/v1/health', (req, res) => {
  res.json({ status: 'ok', version: 'v1', timestamp: new Date().toISOString() });
});
// GET /api/developers/apps
app.get('/api/developers/apps', mobileAdminAuth, (req, res) => {
  try {
    const { page_id } = req.query;
    let sql = 'SELECT id, page_id, name, description, website_url, callback_url, active, created_at FROM developer_apps WHERE 1=1';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY created_at DESC';
    const apps = db.prepare(sql).all(...params);
    res.json({ data: apps, count: apps.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch apps', detail: err.message });
  }
});

// POST /api/developers/apps
app.post('/api/developers/apps', mobileAdminAuth, (req, res) => {
  try {
    const { page_id, name, description, website_url, callback_url } = req.body;
    if (!page_id || !name) return res.status(400).json({ error: 'page_id and name are required' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const appId = uuidv4();
    db.prepare('INSERT INTO developer_apps (id, page_id, name, description, website_url, callback_url) VALUES (?,?,?,?,?,?)').run(appId, page_id, name, description || '', website_url || null, callback_url || null);
    const app = db.prepare('SELECT * FROM developer_apps WHERE id=?').get(appId);
    res.status(201).json({ data: app, message: 'App created successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create app', detail: err.message });
  }
});

// GET /api/developers/apps/:id/keys
app.get('/api/developers/apps/:id/keys', mobileAdminAuth, (req, res) => {
  try {
    const app = db.prepare('SELECT id, page_id FROM developer_apps WHERE id=?').get(req.params.id);
    if (!app) return res.status(404).json({ error: 'App not found' });
    const keys = db.prepare('SELECT id, page_id, name, prefix, scopes, last_used_at, expires_at, rate_limit_per_hour, active, created_at FROM api_keys WHERE page_id=?').all(app.page_id);
    res.json({ data: keys, count: keys.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch keys', detail: err.message });
  }
});

// POST /api/developers/apps/:id/keys
app.post('/api/developers/apps/:id/keys', mobileAdminAuth, (req, res) => {
  try {
    const { name, scopes, expires_at, rate_limit_per_hour } = req.body;
    if (!name) return res.status(400).json({ error: 'name is required' });
    const app = db.prepare('SELECT id, page_id FROM developer_apps WHERE id=?').get(req.params.id);
    if (!app) return res.status(404).json({ error: 'App not found' });
    const rawKey = 'bk_' + uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '').slice(0, 16);
    const prefix = rawKey.slice(0, 8);
    const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
    const scopesJson = JSON.stringify(scopes || ['pages:read', 'bookings:read']);
    const keyId = uuidv4();
    db.prepare('INSERT INTO api_keys (id, page_id, name, key_hash, prefix, scopes, expires_at, rate_limit_per_hour) VALUES (?,?,?,?,?,?,?,?)').run(keyId, app.page_id, name, keyHash, prefix, scopesJson, expires_at || null, parseInt(rate_limit_per_hour) || 1000);
    const key = db.prepare('SELECT id, page_id, name, prefix, scopes, expires_at, rate_limit_per_hour, active, created_at FROM api_keys WHERE id=?').get(keyId);
    res.status(201).json({ data: { ...key, key: rawKey }, message: 'API key generated. Save it securely - it will not be shown again.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate key', detail: err.message });
  }
});

// DELETE /api/developers/apps/:id/keys/:keyId
app.delete('/api/developers/apps/:id/keys/:keyId', mobileAdminAuth, (req, res) => {
  try {
    const app = db.prepare('SELECT page_id FROM developer_apps WHERE id=?').get(req.params.id);
    if (!app) return res.status(404).json({ error: 'App not found' });
    const key = db.prepare('SELECT id FROM api_keys WHERE id=? AND page_id=?').get(req.params.keyId, app.page_id);
    if (!key) return res.status(404).json({ error: 'API key not found' });
    db.prepare('DELETE FROM api_keys WHERE id=?').run(key.id);
    res.json({ success: true, message: 'API key revoked' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to revoke key', detail: err.message });
  }
});

// GET /api/developers/apps/:id/usage
app.get('/api/developers/apps/:id/usage', mobileAdminAuth, (req, res) => {
  try {
    const app = db.prepare('SELECT page_id FROM developer_apps WHERE id=?').get(req.params.id);
    if (!app) return res.status(404).json({ error: 'App not found' });
    const { days } = req.query;
    const daysAgo = parseInt(days) || 30;
    const cutoff = new Date(Date.now() - daysAgo * 86400000).toISOString();
    const usage = db.prepare('SELECT window_start, SUM(request_count) as requests FROM api_rate_limits WHERE api_key_id IN (SELECT id FROM api_keys WHERE page_id=?) AND window_start >= ? GROUP BY window_start ORDER BY window_start').all(app.page_id, cutoff);
    const keys = db.prepare('SELECT id, name, prefix, last_used_at, active, created_at FROM api_keys WHERE page_id=?').all(app.page_id);
    res.json({ data: { usage, keys, period_days: daysAgo, total_requests: usage.reduce((sum, u) => sum + u.requests, 0) } });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch usage', detail: err.message });
  }
});
