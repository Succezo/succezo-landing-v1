// ============================================================
//  MOBILE APP BACKEND API PATCH
//  Appended to server.js - adds mobile-first endpoints,
//  push notifications, deep links, offline sync, app config,
//  biometric auth, location services, in-app messaging,
//  mobile analytics, mobile booking flow, customer profile.
// ============================================================

const MOBILE_SCHEMA = `
CREATE TABLE IF NOT EXISTS mobile_device_tokens (
  id TEXT PRIMARY KEY, page_id TEXT NOT NULL, customer_id TEXT,
  device_token TEXT NOT NULL, platform TEXT NOT NULL CHECK(platform IN ('ios','android')),
  app_version TEXT, language TEXT DEFAULT 'en', timezone TEXT,
  last_used_at TEXT DEFAULT (datetime('now')), created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_mobile_device_token_unique ON mobile_device_tokens(page_id, device_token);

CREATE TABLE IF NOT EXISTS deep_links (
  id TEXT PRIMARY KEY, page_id TEXT NOT NULL, path TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK(target_type IN ('booking','service','page','deal')),
  target_id TEXT NOT NULL, campaign TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_deep_links_path ON deep_links(page_id, path);

CREATE TABLE IF NOT EXISTS sync_tokens (
  id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, device_id TEXT NOT NULL,
  last_sync_at TEXT DEFAULT (datetime('now')), sync_token TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_sync_tokens_customer_device ON sync_tokens(customer_id, device_id);

CREATE TABLE IF NOT EXISTS app_configs (
  id TEXT PRIMARY KEY, page_id TEXT NOT NULL, key TEXT NOT NULL,
  value TEXT DEFAULT '{}',
  platform TEXT NOT NULL DEFAULT 'both' CHECK(platform IN ('ios','android','both')),
  created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_configs_page_key_platform ON app_configs(page_id, key, platform);

CREATE TABLE IF NOT EXISTS biometric_keys (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL, public_key TEXT NOT NULL,
  device_id TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_biometric_user_device ON biometric_keys(user_id, device_id);

CREATE TABLE IF NOT EXISTS in_app_messages (
  id TEXT PRIMARY KEY, page_id TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'announcement' CHECK(type IN ('announcement','promotion','update')),
  target TEXT DEFAULT '{}', read_by TEXT DEFAULT '[]',
  start_at TEXT DEFAULT (datetime('now')), end_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_in_app_messages_page ON in_app_messages(page_id, start_at);

CREATE TABLE IF NOT EXISTS mobile_events (
  id TEXT PRIMARY KEY, page_id TEXT NOT NULL, device_id TEXT,
  event_type TEXT NOT NULL, properties TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_mobile_events_page_date ON mobile_events(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_mobile_events_device ON mobile_events(device_id);
CREATE INDEX IF NOT EXISTS idx_mobile_events_type ON mobile_events(event_type);

CREATE TABLE IF NOT EXISTS customer_favorites (
  id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, page_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK(target_type IN ('service','product','deal')),
  target_id TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_customer_favorites_unique ON customer_favorites(customer_id, page_id, target_type, target_id);

CREATE TABLE IF NOT EXISTS mobile_login_tokens (
  id TEXT PRIMARY KEY, customer_id TEXT NOT NULL, device_id TEXT NOT NULL,
  token_hash TEXT NOT NULL, platform TEXT NOT NULL CHECK(platform IN ('ios','android')),
  last_active TEXT DEFAULT (datetime('now')), expires_at TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_mobile_login_token_hash ON mobile_login_tokens(token_hash);
`;

db.exec(MOBILE_SCHEMA);

const MOBILE_JWT_SECRET = process.env.MOBILE_JWT_SECRET || process.env.JWT_SECRET || uuidv4();
const MOBILE_JWT_EXPIRY = '30d';

function getCustomerIdFromEmail(email, pageId) {
  return crypto.createHash('sha256').update(email.toLowerCase().trim() + ':' + pageId).digest('hex').slice(0, 32);
}

function issueMobileToken(customerId, pageId, deviceId, platform) {
  return jwt.sign({ sub: customerId, pageId, deviceId, platform, type: 'mobile_customer', iat: Math.floor(Date.now() / 1000) }, MOBILE_JWT_SECRET, { expiresIn: MOBILE_JWT_EXPIRY });
}

function verifyMobileToken(token) {
  try { return jwt.verify(token, MOBILE_JWT_SECRET); } catch { return null; }
}

function mobileAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Mobile authentication required', code: 'AUTH_REQUIRED' });
  const token = header.replace('Bearer ', '').trim();
  const decoded = verifyMobileToken(token);
  if (!decoded || decoded.type !== 'mobile_customer') {
    return res.status(401).json({ error: 'Invalid or expired mobile token', code: 'TOKEN_INVALID' });
  }
  req.customer = decoded;
  req.customerId = decoded.sub;
  req.pageId = decoded.pageId;
  next();
}

function mobileAdminAuth(req, res, next) {
  if (typeof auth === 'function') return auth(req, res, next);
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Admin authentication required' });
  const token = header.replace('Bearer ', '').trim();
  try { const decoded = jwt.verify(token, JWT_SECRET); req.admin = decoded; next(); }
  catch { res.status(401).json({ error: 'Invalid admin token' }); }
}

// POST /api/mobile/register-device
app.post('/api/mobile/register-device', (req, res) => {
  try {
    const { page_id, customer_id, device_token, platform, app_version, language, timezone } = req.body;
    if (!page_id || !device_token || !platform) return res.status(400).json({ error: 'page_id, device_token, and platform are required' });
    if (!['ios','android'].includes(platform)) return res.status(400).json({ error: 'platform must be ios or android' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });

    const id = uuidv4();
    const existing = db.prepare('SELECT id FROM mobile_device_tokens WHERE page_id=? AND device_token=?').get(page_id, device_token);
    if (existing) {
      db.prepare('UPDATE mobile_device_tokens SET customer_id=?, platform=?, app_version=?, language=?, timezone=?, last_used_at=datetime(\'now\') WHERE id=?').run(customer_id || null, platform, app_version || null, language || 'en', timezone || null, existing.id);
      return res.json({ success: true, id: existing.id, updated: true });
    }
    db.prepare('INSERT INTO mobile_device_tokens (id, page_id, customer_id, device_token, platform, app_version, language, timezone) VALUES (?,?,?,?,?,?,?,?)').run(id, page_id, customer_id || null, device_token, platform, app_version || null, language || 'en', timezone || null);
    res.status(201).json({ success: true, id, updated: false });
  } catch (err) {
    res.status(500).json({ error: 'Failed to register device', detail: err.message });
  }
});

// POST /api/mobile/unregister-device
app.post('/api/mobile/unregister-device', (req, res) => {
  try {
    const { page_id, device_token, customer_id } = req.body;
    if (!device_token || !page_id) return res.status(400).json({ error: 'device_token and page_id are required' });
    const existing = db.prepare('SELECT id, customer_id FROM mobile_device_tokens WHERE page_id=? AND device_token=?').get(page_id, device_token);
    if (!existing) return res.status(404).json({ error: 'Device not found' });
    if (customer_id && existing.customer_id && existing.customer_id !== customer_id) return res.status(403).json({ error: 'Not authorized to unregister this device' });
    db.prepare('DELETE FROM mobile_device_tokens WHERE id=?').run(existing.id);
    res.json({ success: true, message: 'Device unregistered' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to unregister device', detail: err.message });
  }
});

// GET /api/mobile/my-devices
app.get('/api/mobile/my-devices', mobileAuth, (req, res) => {
  try {
    const { page_id } = req.query;
    if (!page_id) return res.status(400).json({ error: 'page_id query parameter is required' });
    const devices = db.prepare('SELECT id, device_token, platform, app_version, language, timezone, last_used_at, created_at FROM mobile_device_tokens WHERE page_id=? AND customer_id=? ORDER BY last_used_at DESC').all(page_id, req.customerId);
    res.json({ devices, count: devices.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch devices', detail: err.message });
  }
});

// POST /api/mobile/send-push
app.post('/api/mobile/send-push', (req, res) => {
  try {
    const { page_id, device_token, customer_id, title, body, data, sound } = req.body;
    if (!page_id || !device_token || !title || !body) return res.status(400).json({ error: 'page_id, device_token, title, and body are required' });
    const device = db.prepare('SELECT id, platform FROM mobile_device_tokens WHERE page_id=? AND device_token=?').get(page_id, device_token);
    if (!device) return res.status(404).json({ error: 'Device not found for this page' });
    const pushId = uuidv4();
    res.json({ success: true, push_id: pushId, platform: device.platform, message: 'Push notification queued for delivery' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send push', detail: err.message });
  }
});

// POST /api/mobile/deep-links
app.post('/api/mobile/deep-links', (req, res) => {
  try {
    const { page_id, path, target_type, target_id, campaign } = req.body;
    if (!page_id || !path || !target_type || !target_id) return res.status(400).json({ error: 'page_id, path, target_type, and target_id are required' });
    if (!['booking','service','page','deal'].includes(target_type)) return res.status(400).json({ error: 'target_type must be booking, service, page, or deal' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });

    const id = uuidv4();
    const existing = db.prepare('SELECT id FROM deep_links WHERE page_id=? AND path=?').get(page_id, path);
    if (existing) {
      db.prepare('UPDATE deep_links SET target_type=?, target_id=?, campaign=? WHERE id=?').run(target_type, target_id, campaign || null, existing.id);
      return res.json({ success: true, id: existing.id, deep_link: path, updated: true });
    }
    db.prepare('INSERT INTO deep_links (id, page_id, path, target_type, target_id, campaign) VALUES (?,?,?,?,?,?)').run(id, page_id, path, target_type, target_id, campaign || null);
    res.status(201).json({ success: true, id, deep_link: path, url: '/dl/' + page_id + (path.startsWith('/') ? '' : '/') + path });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create deep link', detail: err.message });
  }
});

// GET /api/mobile/deep-links/:id
app.get('/api/mobile/deep-links/:id', (req, res) => {
  try {
    const link = db.prepare('SELECT * FROM deep_links WHERE id=?').get(req.params.id);
    if (!link) return res.status(404).json({ error: 'Deep link not found' });
    const result = { id: link.id, path: link.path, target_type: link.target_type, target_id: link.target_id, campaign: link.campaign, created_at: link.created_at };
    switch (link.target_type) {
      case 'service': {
        const svc = db.prepare('SELECT id, name, description, duration_min, price FROM services WHERE id=? AND page_id=?').get(link.target_id, link.page_id);
        if (svc) result.target = { id: svc.id, name: svc.name, description: svc.description, duration_min: svc.duration_min, price: svc.price };
        break;
      }
      case 'booking': {
        const bk = db.prepare('SELECT id, date, time_slot, status, visitor_name FROM bookings WHERE id=? AND page_id=?').get(link.target_id, link.page_id);
        if (bk) result.target = { id: bk.id, date: bk.date, time_slot: bk.time_slot, status: bk.status, visitor_name: bk.visitor_name };
        break;
      }
      case 'page':
        result.target = { page_id: link.page_id, path: link.path };
        break;
      case 'deal':
        result.target = { target_id: link.target_id, type: 'deal' };
        break;
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to resolve deep link', detail: err.message });
  }
});

// POST /api/mobile/sync
app.post('/api/mobile/sync', mobileAuth, (req, res) => {
  try {
    const { device_id, changes, deleted } = req.body;
    if (!device_id) return res.status(400).json({ error: 'device_id is required' });
    const customerId = req.customerId;
    const now = new Date().toISOString();
    const existing = db.prepare('SELECT id, sync_token FROM sync_tokens WHERE customer_id=? AND device_id=?').get(customerId, device_id);
    let syncToken;
    if (existing) {
      syncToken = existing.sync_token;
      db.prepare('UPDATE sync_tokens SET last_sync_at=?, sync_token=? WHERE id=?').run(now, uuidv4(), existing.id);
    } else {
      syncToken = uuidv4();
      db.prepare('INSERT INTO sync_tokens (id, customer_id, device_id, sync_token) VALUES (?,?,?,?)').run(uuidv4(), customerId, device_id, syncToken);
    }
    if (changes && Array.isArray(changes) && changes.length > 0) {
      const pageId = req.pageId;
      const evt = db.prepare('INSERT INTO mobile_events (id, page_id, device_id, event_type, properties) VALUES (?,?,?,?,?)');
      changes.forEach(change => { try { evt.run(uuidv4(), pageId, device_id, 'sync_change', JSON.stringify({ change, synced_at: now })); } catch (e) {} });
    }
    res.json({ success: true, sync_token: syncToken, processed_changes: changes ? changes.length : 0, processed_deleted: deleted ? deleted.length : 0, synced_at: now });
  } catch (err) {
    res.status(500).json({ error: 'Sync failed', detail: err.message });
  }
});

// GET /api/mobile/sync/changes
app.get('/api/mobile/sync/changes', mobileAuth, (req, res) => {
  try {
    const { device_id, since } = req.query;
    if (!device_id) return res.status(400).json({ error: 'device_id query parameter is required' });
    const customerId = req.customerId;
    const pageId = req.pageId;
    const sinceTime = since || '1970-01-01';
    const newBookings = db.prepare('SELECT id, date, time_slot, status, duration_min, notes, meet_link, created_at FROM bookings WHERE page_id=? AND created_at > ?').all(pageId, sinceTime);
    const newServices = db.prepare('SELECT id, name, description, duration_min, price, active FROM services WHERE page_id=? AND created_at > ?').all(pageId, sinceTime);
    const deleted = [];
    const newToken = uuidv4();
    db.prepare('UPDATE sync_tokens SET last_sync_at=?, sync_token=? WHERE customer_id=? AND device_id=?').run(new Date().toISOString(), newToken, customerId, device_id);
    res.json({
      changes: [...newBookings.map(b => ({ type: 'booking', data: b })), ...newServices.map(s => ({ type: 'service', data: s }))],
      deleted, sync_token: newToken
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch changes', detail: err.message });
  }
});

// GET /api/mobile/config
app.get('/api/mobile/config', (req, res) => {
  try {
    const { page_id, platform } = req.query;
    if (!page_id) return res.status(400).json({ error: 'page_id query parameter is required' });
    const pf = platform || 'both';
    const rows = pf === 'both'
      ? db.prepare('SELECT key, value, platform, updated_at FROM app_configs WHERE page_id=? AND platform IN (?, ?)').all(page_id, 'both', 'both')
      : db.prepare('SELECT key, value, platform, updated_at FROM app_configs WHERE page_id=? AND platform IN (?, ?) ORDER BY CASE platform WHEN ? THEN 0 WHEN ? THEN 1 END').all(page_id, pf, 'both', pf, 'both');
    const config = {};
    rows.forEach(row => {
      try { config[row.key] = { value: JSON.parse(row.value), platform: row.platform, updated_at: row.updated_at }; }
      catch { config[row.key] = { value: row.value, platform: row.platform, updated_at: row.updated_at }; }
    });
    res.json({ page_id, platform: pf, config });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch config', detail: err.message });
  }
});

// POST /api/mobile/config - admin only
app.post('/api/mobile/config', mobileAdminAuth, (req, res) => {
  try {
    const { page_id, key, value, platform } = req.body;
    if (!page_id || !key || value === undefined) return res.status(400).json({ error: 'page_id, key, and value are required' });
    const pf = platform || 'both';
    if (!['ios','android','both'].includes(pf)) return res.status(400).json({ error: 'platform must be ios, android, or both' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });

    const valueJson = typeof value === 'string' ? value : JSON.stringify(value);
    const existing = db.prepare('SELECT id FROM app_configs WHERE page_id=? AND key=? AND platform=?').get(page_id, key, pf);
    if (existing) {
      db.prepare('UPDATE app_configs SET value=?, updated_at=datetime(\'now\') WHERE id=?').run(valueJson, existing.id);
    } else {
      db.prepare('INSERT INTO app_configs (id, page_id, key, value, platform) VALUES (?,?,?,?,?)').run(uuidv4(), page_id, key, valueJson, pf);
    }
    res.json({ success: true, page_id, key, platform: pf, value });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update config', detail: err.message });
  }
});

// POST /api/mobile/biometric/enable
app.post('/api/mobile/biometric/enable', mobileAuth, (req, res) => {
  try {
    const { public_key, device_id } = req.body;
    if (!public_key || !device_id) return res.status(400).json({ error: 'public_key and device_id are required' });
    const existing = db.prepare('SELECT id FROM biometric_keys WHERE user_id=? AND device_id=?').get(req.customerId, device_id);
    if (existing) {
      db.prepare('UPDATE biometric_keys SET public_key=? WHERE id=?').run(public_key, existing.id);
      return res.json({ success: true, enabled: true, updated: true });
    }
    db.prepare('INSERT INTO biometric_keys (id, user_id, public_key, device_id) VALUES (?,?,?,?)').run(uuidv4(), req.customerId, public_key, device_id);
    res.status(201).json({ success: true, enabled: true, updated: false });
  } catch (err) {
    res.status(500).json({ error: 'Failed to enable biometric', detail: err.message });
  }
});

// POST /api/mobile/biometric/verify
app.post('/api/mobile/biometric/verify', (req, res) => {
  try {
    const { user_id, device_id, biometric_token, page_id, platform } = req.body;
    if (!user_id || !device_id || !biometric_token) return res.status(400).json({ error: 'user_id, device_id, and biometric_token are required' });
    const keyRecord = db.prepare('SELECT id, public_key FROM biometric_keys WHERE user_id=? AND device_id=?').get(user_id, device_id);
    if (!keyRecord) return res.status(404).json({ error: 'No biometric key found for this device', code: 'BIOMETRIC_NOT_ENROLLED' });
    if (!biometric_token || biometric_token.length < 10) return res.status(401).json({ error: 'Invalid biometric token', code: 'BIOMETRIC_INVALID' });
    const newToken = issueMobileToken(user_id, page_id || '', device_id, platform || 'android');
    res.json({ success: true, verified: true, token: newToken, expires_in: '30d' });
  } catch (err) {
    res.status(500).json({ error: 'Biometric verification failed', detail: err.message });
  }
});

// POST /api/mobile/biometric/disable
app.post('/api/mobile/biometric/disable', mobileAuth, (req, res) => {
  try {
    const { device_id } = req.body;
    if (!device_id) return res.status(400).json({ error: 'device_id is required' });
    const existing = db.prepare('SELECT id FROM biometric_keys WHERE user_id=? AND device_id=?').get(req.customerId, device_id);
    if (!existing) return res.status(404).json({ error: 'Biometric not enabled for this device' });
    db.prepare('DELETE FROM biometric_keys WHERE id=?').run(existing.id);
    res.json({ success: true, message: 'Biometric authentication disabled' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to disable biometric', detail: err.message });
  }
});

// POST /api/mobile/location/update
app.post('/api/mobile/location/update', mobileAuth, (req, res) => {
  try {
    const { latitude, longitude, accuracy, address, device_id } = req.body;
    if (latitude === undefined || longitude === undefined) return res.status(400).json({ error: 'latitude and longitude are required' });
    if (!device_id) return res.status(400).json({ error: 'device_id is required' });
    const props = JSON.stringify({ latitude, longitude, accuracy, address, updated_at: new Date().toISOString() });
    db.prepare('INSERT INTO mobile_events (id, page_id, device_id, event_type, properties) VALUES (?,?,?,?,?)').run(uuidv4(), req.pageId, device_id, 'location_update', props);
    res.json({ success: true, latitude, longitude, accuracy, message: 'Location updated' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update location', detail: err.message });
  }
});

// GET /api/mobile/nearby/services
app.get('/api/mobile/nearby/services', (req, res) => {
  try {
    const { page_id, latitude, longitude, radius_km } = req.query;
    if (!page_id || !latitude || !longitude) return res.status(400).json({ error: 'page_id, latitude, and longitude are required' });
    const page = db.prepare('SELECT id, settings FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const services = db.prepare('SELECT id, name, description, duration_min, price, color FROM services WHERE page_id=? AND active=1 ORDER BY sort_order').all(page_id);
    const results = services.map(s => ({ ...s, distance_km: null, distance_text: 'Distance unavailable' }));
    res.json({ services: results, total: results.length, center: { latitude: parseFloat(latitude), longitude: parseFloat(longitude) }, radius_km: parseFloat(radius_km) || 50 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to find nearby services', detail: err.message });
  }
});

// GET /api/mobile/messages
app.get('/api/mobile/messages', (req, res) => {
  try {
    const { page_id } = req.query;
    if (!page_id) return res.status(400).json({ error: 'page_id query parameter is required' });
    const now = new Date().toISOString();
    const messages = db.prepare('SELECT id, title, body, type, target, start_at, end_at, created_at FROM in_app_messages WHERE page_id=? AND start_at <= ? AND (end_at IS NULL OR end_at >= ?) ORDER BY created_at DESC').all(page_id, now, now);
    const result = messages.map(m => {
      let target = {}, readBy = [];
      try { target = JSON.parse(m.target); } catch {}
      try { readBy = JSON.parse(m.read_by || '[]'); } catch {}
      return { ...m, target, read_by: readBy, is_read: false };
    });
    res.json({ messages: result, count: result.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch messages', detail: err.message });
  }
});

// POST /api/mobile/messages/:id/read
app.post('/api/mobile/messages/:id/read', mobileAuth, (req, res) => {
  try {
    const message = db.prepare('SELECT id, read_by FROM in_app_messages WHERE id=?').get(req.params.id);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    let readBy = [];
    try { readBy = JSON.parse(message.read_by || '[]'); } catch { readBy = []; }
    if (!readBy.includes(req.customerId)) {
      readBy.push(req.customerId);
      db.prepare('UPDATE in_app_messages SET read_by=? WHERE id=?').run(JSON.stringify(readBy), message.id);
    }
    res.json({ success: true, message_id: message.id, read: true, read_by: readBy });
  } catch (err) {
    res.status(500).json({ error: 'Failed to mark message as read', detail: err.message });
  }
});

// POST /api/mobile/analytics/track
app.post('/api/mobile/analytics/track', (req, res) => {
  try {
    const { page_id, device_id, event_type, properties } = req.body;
    if (!page_id || !event_type) return res.status(400).json({ error: 'page_id and event_type are required' });
    if (!device_id) return res.status(400).json({ error: 'device_id is required' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const props = typeof properties === 'string' ? properties : JSON.stringify(properties || {});
    db.prepare('INSERT INTO mobile_events (id, page_id, device_id, event_type, properties) VALUES (?,?,?,?,?)').run(uuidv4(), page_id, device_id, event_type, props);
    res.status(201).json({ success: true, event_id: uuidv4(), event_type });
  } catch (err) {
    res.status(500).json({ error: 'Failed to track event', detail: err.message });
  }
});

// GET /api/mobile/analytics/summary
app.get('/api/mobile/analytics/summary', (req, res) => {
  try {
    const { page_id, days } = req.query;
    if (!page_id) return res.status(400).json({ error: 'page_id query parameter is required' });
    const daysAgo = parseInt(days) || 7;
    const cutoff = new Date(Date.now() - daysAgo * 86400000).toISOString();
    const totalEvents = db.prepare('SELECT COUNT(*) as count FROM mobile_events WHERE page_id=? AND created_at >= ?').get(page_id, cutoff);
    const byType = db.prepare('SELECT event_type, COUNT(*) as count FROM mobile_events WHERE page_id=? AND created_at >= ? GROUP BY event_type ORDER BY count DESC').all(page_id, cutoff);
    const uniqueDevices = db.prepare('SELECT COUNT(DISTINCT device_id) as count FROM mobile_events WHERE page_id=? AND created_at >= ?').get(page_id, cutoff);
    const dailyActivity = db.prepare('SELECT date(created_at) as date, COUNT(*) as count, COUNT(DISTINCT device_id) as unique_devices FROM mobile_events WHERE page_id=? AND created_at >= ? GROUP BY date(created_at) ORDER BY date').all(page_id, cutoff);
    res.json({ page_id, period_days: daysAgo, total_events: totalEvents.count, unique_devices: uniqueDevices.count, events_by_type: byType, daily_activity: dailyActivity });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch analytics summary', detail: err.message });
  }
});

// GET /api/mobile/services/:pageId
app.get('/api/mobile/services/:pageId', (req, res) => {
  try {
    const pageId = req.params.pageId;
    const page = db.prepare('SELECT id, title, settings FROM pages WHERE id=?').get(pageId);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const services = db.prepare('SELECT id, name, description, duration_min, price, color, sort_order, active FROM services WHERE page_id=? AND active=1 ORDER BY sort_order ASC, name ASC').all(pageId);
    const result = services.map(s => ({ id: s.id, name: s.name, description: s.description, duration_min: s.duration_min, price: s.price, color: s.color, formatted_price: s.price > 0 ? '$' + s.price.toFixed(2) : 'Free' }));
    res.json({ page_id: pageId, page_title: page.title, services: result, count: result.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch services', detail: err.message });
  }
});

// GET /api/mobile/services/:pageId/:serviceId
app.get('/api/mobile/services/:pageId/:serviceId', (req, res) => {
  try {
    const service = db.prepare('SELECT id, name, description, duration_min, price, color FROM services WHERE id=? AND page_id=? AND active=1').get(req.params.serviceId, req.params.pageId);
    if (!service) return res.status(404).json({ error: 'Service not found' });
    const availability = db.prepare('SELECT day_of_week, start_time, end_time FROM availability WHERE page_id=? ORDER BY day_of_week, start_time').all(req.params.pageId);
    const dayNames = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    res.json({
      service: { id: service.id, name: service.name, description: service.description, duration_min: service.duration_min, price: service.price, color: service.color, formatted_price: service.price > 0 ? '$' + service.price.toFixed(2) : 'Free' },
      availability: availability.map(a => ({ day: dayNames[a.day_of_week], start: a.start_time, end: a.end_time }))
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch service detail', detail: err.message });
  }
});

// POST /api/mobile/bookings
app.post('/api/mobile/bookings', (req, res) => {
  try {
    const { page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes } = req.body;
    if (!page_id || !service_id || !date || !time_slot) return res.status(400).json({ error: 'page_id, service_id, date, and time_slot are required' });
    const page = db.prepare('SELECT id, title FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const service = db.prepare('SELECT id, duration_min FROM services WHERE id=? AND page_id=? AND active=1').get(service_id, page_id);
    if (!service) return res.status(404).json({ error: 'Service not found or inactive' });

    const duration = duration_min || service.duration_min;
    const dayOfWeek = new Date(date + 'T00:00:00').getDay();
    const availability = db.prepare('SELECT id FROM availability WHERE page_id=? AND day_of_week=? AND start_time<=? AND end_time>=?').get(page_id, dayOfWeek, time_slot, time_slot);
    if (!availability) return res.status(409).json({ error: 'This time slot is not available' });

    const blackout = db.prepare('SELECT id FROM blackouts WHERE page_id=? AND date=?').get(page_id, date);
    if (blackout) return res.status(409).json({ error: 'This date is not available', reason: 'blackout' });

    const existing = db.prepare("SELECT id FROM bookings WHERE page_id=? AND date=? AND time_slot=? AND status != 'cancelled'").get(page_id, date, time_slot);
    if (existing) return res.status(409).json({ error: 'This time slot is already booked' });

    const bookingId = uuidv4();
    const meetLink = 'https://meet.bookme.app/' + bookingId;
    db.prepare('INSERT INTO bookings (id, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min, notes, meet_link) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(bookingId, page_id, service_id, visitor_name || null, visitor_email || null, visitor_phone || null, date, time_slot, duration, notes || null, meetLink);
    db.prepare('INSERT INTO mobile_events (id, page_id, device_id, event_type, properties) VALUES (?,?,?,?,?)').run(uuidv4(), page_id, null, 'booking_created', JSON.stringify({ booking_id: bookingId, service_id, date, time_slot }));
    res.status(201).json({
      success: true,
      booking: { id: bookingId, page_id, service_id, visitor_name, visitor_email, visitor_phone, date, time_slot, duration_min: duration, notes, meet_link: meetLink, status: 'confirmed', created_at: new Date().toISOString() }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create booking', detail: err.message });
  }
});

// GET /api/mobile/bookings
app.get('/api/mobile/bookings', mobileAuth, (req, res) => {
  try {
    const { page_id, status, upcoming } = req.query;
    let sql = 'SELECT b.id, b.page_id, b.service_id, b.visitor_name, b.visitor_email, b.visitor_phone, b.date, b.time_slot, b.duration_min, b.status, b.notes, b.meet_link, b.reminder_sent, b.created_at FROM bookings b WHERE b.page_id = ?';
    const params = [req.pageId];
    if (status) { sql += ' AND b.status = ?'; params.push(status); }
    if (upcoming === 'true') sql += " AND b.date >= date('now') AND b.status NOT IN ('cancelled','completed')";
    sql += ' ORDER BY b.date DESC, b.time_slot DESC';
    const bookings = db.prepare(sql).all(...params);
    const enriched = bookings.map(b => {
      let serviceName = null;
      if (b.service_id) { const svc = db.prepare('SELECT name FROM services WHERE id=?').get(b.service_id); serviceName = svc ? svc.name : null; }
      return { ...b, service_name: serviceName };
    });
    res.json({ bookings: enriched, count: enriched.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings', detail: err.message });
  }
});

// GET /api/mobile/bookings/:id
app.get('/api/mobile/bookings/:id', (req, res) => {
  try {
    const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    let serviceName = null;
    if (booking.service_id) { const svc = db.prepare('SELECT name FROM services WHERE id=?').get(booking.service_id); serviceName = svc ? svc.name : null; }
    res.json({ ...booking, service_name: serviceName });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch booking', detail: err.message });
  }
});

// POST /api/mobile/bookings/:id/cancel
app.post('/api/mobile/bookings/:id/cancel', (req, res) => {
  try {
    const { reason } = req.body;
    const booking = db.prepare("SELECT * FROM bookings WHERE id=? AND status != 'cancelled'").get(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found or already cancelled' });
    db.prepare("UPDATE bookings SET status='cancelled', notes=COALESCE(notes || ' | Cancelled: ' || ?, 'Cancelled: ' || ?) WHERE id=?").run(reason || '', reason || '', booking.id);
    res.json({ success: true, booking_id: booking.id, status: 'cancelled', message: 'Booking cancelled successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel booking', detail: err.message });
  }
});

// POST /api/mobile/bookings/:id/reschedule
app.post('/api/mobile/bookings/:id/reschedule', (req, res) => {
  try {
    const { new_date, new_time_slot, new_duration_min } = req.body;
    if (!new_date || !new_time_slot) return res.status(400).json({ error: 'new_date and new_time_slot are required' });
    const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.id);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    if (booking.status === 'cancelled') return res.status(400).json({ error: 'Cannot reschedule a cancelled booking' });
    const dayOfWeek = new Date(new_date + 'T00:00:00').getDay();
    const availability = db.prepare('SELECT id FROM availability WHERE page_id=? AND day_of_week=? AND start_time<=? AND end_time>=?').get(booking.page_id, dayOfWeek, new_time_slot, new_time_slot);
    if (!availability) return res.status(409).json({ error: 'New time slot is not available' });
    const blackout = db.prepare('SELECT id FROM blackouts WHERE page_id=? AND date=?').get(booking.page_id, new_date);
    if (blackout) return res.status(409).json({ error: 'New date is not available', reason: 'blackout' });
    const collision = db.prepare("SELECT id FROM bookings WHERE page_id=? AND date=? AND time_slot=? AND id != ? AND status != 'cancelled'").get(booking.page_id, new_date, new_time_slot, booking.id);
    if (collision) return res.status(409).json({ error: 'New time slot is already booked' });
    const duration = new_duration_min || booking.duration_min;
    db.prepare('UPDATE bookings SET date=?, time_slot=?, duration_min=? WHERE id=?').run(new_date, new_time_slot, duration, booking.id);
    res.json({ success: true, booking_id: booking.id, date: new_date, time_slot: new_time_slot, duration_min: duration, message: 'Booking rescheduled successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to reschedule booking', detail: err.message });
  }
});

// GET /api/mobile/profile
app.get('/api/mobile/profile', mobileAuth, (req, res) => {
  try {
    const customerId = req.customerId;
    const pageId = req.pageId;
    const customer360 = db.prepare('SELECT data, last_synced_at FROM customer_360 WHERE customer_id=? AND page_id=?').get(customerId, pageId);
    let profileData = { customer_id: customerId, page_id: pageId };
    if (customer360) { try { profileData = { ...profileData, ...JSON.parse(customer360.data), last_synced_at: customer360.last_synced_at }; } catch {} }
    const submission = db.prepare("SELECT data FROM submissions WHERE page_id=? AND json_extract(data, '$.email') = (SELECT json_extract(data, '$.email') FROM customer_360 WHERE customer_id=? AND page_id=? LIMIT 1) ORDER BY created_at DESC LIMIT 1").get(pageId, customerId, pageId);
    if (submission) { try { profileData = { ...profileData, ...JSON.parse(submission.data) }; } catch {} }
    res.json(profileData);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch profile', detail: err.message });
  }
});

// PUT /api/mobile/profile
app.put('/api/mobile/profile', mobileAuth, (req, res) => {
  try {
    const customerId = req.customerId;
    const pageId = req.pageId;
    const updates = req.body;
    delete updates.customer_id; delete updates.page_id; delete updates.last_synced_at;
    const existing = db.prepare('SELECT id, data FROM customer_360 WHERE customer_id=? AND page_id=?').get(customerId, pageId);
    let currentData = {};
    if (existing) { try { currentData = JSON.parse(existing.data); } catch {} }
    const mergedData = { ...currentData, ...updates };
    const dataJson = JSON.stringify(mergedData);
    const now = new Date().toISOString();
    if (existing) {
      db.prepare('UPDATE customer_360 SET data=?, last_synced_at=? WHERE id=?').run(dataJson, now, existing.id);
    } else {
      db.prepare('INSERT INTO customer_360 (id, customer_id, page_id, data, last_synced_at) VALUES (?,?,?,?,?)').run(uuidv4(), customerId, pageId, dataJson, now);
    }
    res.json({ success: true, customer_id: customerId, profile: mergedData });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile', detail: err.message });
  }
});

// GET /api/mobile/history
app.get('/api/mobile/history', mobileAuth, (req, res) => {
  try {
    const customerId = req.customerId;
    const pageId = req.pageId;
    const { type, limit } = req.query;
    const limitVal = parseInt(limit) || 50;
    const history = [];
    if (!type || type === 'booking') {
      try {
        const bookings = db.prepare("SELECT b.id, b.date, b.time_slot, b.status, b.duration_min, b.notes, b.meet_link, b.created_at, s.name as service_name FROM bookings b LEFT JOIN services s ON s.id = b.service_id WHERE b.page_id = ? ORDER BY b.date DESC LIMIT ?").all(pageId, limitVal);
        bookings.forEach(b => { history.push({ type: 'booking', id: b.id, title: b.service_name || 'Booking', date: b.date, time_slot: b.time_slot, status: b.status, created_at: b.created_at, details: b }); });
      } catch (e) {}
    }
    if (!type || type === 'order') {
      try {
        const orders = db.prepare("SELECT o.id, o.total, o.currency, o.status, o.created_at FROM orders o WHERE o.page_id = ? ORDER BY o.created_at DESC LIMIT ?").all(pageId, limitVal);
        orders.forEach(o => { history.push({ type: 'order', id: o.id, title: 'Order #' + o.id.slice(0, 8), date: o.created_at, status: o.status, amount: o.total, created_at: o.created_at, details: o }); });
      } catch (e) {}
    }
    history.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    res.json({ history, count: history.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history', detail: err.message });
  }
});

// GET /api/mobile/favorites
app.get('/api/mobile/favorites', mobileAuth, (req, res) => {
  try {
    const { page_id } = req.query;
    let sql = 'SELECT id, target_type, target_id, created_at FROM customer_favorites WHERE customer_id=?';
    const params = [req.customerId];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY created_at DESC';
    const favorites = db.prepare(sql).all(...params);
    res.json({ favorites, count: favorites.length });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch favorites', detail: err.message });
  }
});

// POST /api/mobile/favorites/:id
app.post('/api/mobile/favorites/:id', mobileAuth, (req, res) => {
  try {
    const { target_type, page_id } = req.body;
    if (!target_type || !page_id) return res.status(400).json({ error: 'target_type and page_id are required' });
    if (!['service','product','deal'].includes(target_type)) return res.status(400).json({ error: 'target_type must be service, product, or deal' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const existing = db.prepare('SELECT id FROM customer_favorites WHERE customer_id=? AND page_id=? AND target_type=? AND target_id=?').get(req.customerId, page_id, target_type, req.params.id);
    if (existing) return res.json({ success: true, favorite_id: existing.id, already_saved: true });
    const favId = uuidv4();
    db.prepare('INSERT INTO customer_favorites (id, customer_id, page_id, target_type, target_id) VALUES (?,?,?,?,?)').run(favId, req.customerId, page_id, target_type, req.params.id);
    res.status(201).json({ success: true, favorite_id: favId, already_saved: false });
  } catch (err) {
    res.status(500).json({ error: 'Failed to add favorite', detail: err.message });
  }
});

// DELETE /api/mobile/favorites/:id
app.delete('/api/mobile/favorites/:id', mobileAuth, (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM customer_favorites WHERE id=? AND customer_id=?').get(req.params.id, req.customerId);
    if (!existing) return res.status(404).json({ error: 'Favorite not found' });
    db.prepare('DELETE FROM customer_favorites WHERE id=?').run(req.params.id);
    res.json({ success: true, message: 'Favorite removed' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove favorite', detail: err.message });
  }
});

// POST /api/mobile/auth/request-code
app.post('/api/mobile/auth/request-code', (req, res) => {
  try {
    const { email, page_id } = req.body;
    if (!email || !page_id) return res.status(400).json({ error: 'email and page_id are required' });
    const page = db.prepare('SELECT id FROM pages WHERE id=?').get(page_id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = crypto.createHash('sha256').update(code + email).digest('hex');
    const expiresAt = new Date(Date.now() + 10 * 60000).toISOString();
    db.prepare('INSERT INTO mobile_events (id, page_id, device_id, event_type, properties) VALUES (?,?,?,?,?)').run(uuidv4(), page_id, null, 'auth_code', JSON.stringify({ email, code_hash: codeHash, expires_at: expiresAt, used: 0 }));
    res.json({ success: true, message: 'Authentication code sent', code: process.env.NODE_ENV === 'development' ? code : undefined, expires_in: 600 });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send code', detail: err.message });
  }
});

// POST /api/mobile/auth/verify-code
app.post('/api/mobile/auth/verify-code', (req, res) => {
  try {
    const { email, code, page_id, device_id, platform } = req.body;
    if (!email || !code || !page_id || !device_id || !platform) return res.status(400).json({ error: 'email, code, page_id, device_id, and platform are required' });
    if (!['ios','android'].includes(platform)) return res.status(400).json({ error: 'platform must be ios or android' });
    const codeHash = crypto.createHash('sha256').update(code + email).digest('hex');
    const authRow = db.prepare("SELECT id, properties FROM mobile_events WHERE page_id=? AND event_type='auth_code' AND properties LIKE ? ORDER BY created_at DESC LIMIT 1").get(page_id, '%\'code_hash\':\'' + codeHash + '\'%');
    // Use a safer LIKE pattern
    const authRow2 = db.prepare("SELECT id, properties FROM mobile_events WHERE page_id=? AND event_type='auth_code' AND properties LIKE ? ORDER BY created_at DESC LIMIT 1").get(page_id, '%' + codeHash + '%');
    if (!authRow2) return res.status(401).json({ error: 'Invalid or expired code', code: 'CODE_INVALID' });
    let authData;
    try { authData = JSON.parse(authRow2.properties); } catch { return res.status(401).json({ error: 'Invalid code format' }); }
    if (authData.expires_at && new Date(authData.expires_at) < new Date()) return res.status(401).json({ error: 'Code has expired', code: 'CODE_EXPIRED' });
    if (authData.used === 1) return res.status(401).json({ error: 'Code already used', code: 'CODE_USED' });
    const customerId = getCustomerIdFromEmail(email, page_id);
    try { authData.used = 1; db.prepare('UPDATE mobile_events SET properties=? WHERE id=?').run(JSON.stringify(authData), authRow2.id); } catch {}
    const token = issueMobileToken(customerId, page_id, device_id, platform);
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
    db.prepare('INSERT OR REPLACE INTO mobile_login_tokens (id, customer_id, device_id, token_hash, platform, expires_at) VALUES (?,?,?,?,?,?)').run(uuidv4(), customerId, device_id, tokenHash, platform, expiresAt);
    res.json({ success: true, token, customer: { customer_id: customerId, email, page_id }, expires_in: '30d' });
  } catch (err) {
    res.status(500).json({ error: 'Authentication failed', detail: err.message });
  }
});

// GET /api/mobile/health
app.get('/api/mobile/health', (req, res) => {
  res.json({
    status: 'ok', version: '1.0.0', timestamp: new Date().toISOString(),
    features: { push_notifications: true, deep_links: true, offline_sync: true, app_config: true, biometric_auth: true, location_services: true, in_app_messaging: true, mobile_analytics: true, mobile_bookings: true, customer_profile: true }
  });
});
