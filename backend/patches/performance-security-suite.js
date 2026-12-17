// ============================================================
//  BOOKME BACKEND – Performance, Security & DevOps Suite
//  Append to server.js BEFORE server.listen()
//  Requires: express, better-sqlite3, uuidv4, crypto
// ============================================================

'use strict';

// ============================================================
//  SECTION 1 – CACHING LAYER
// ============================================================

/**
 * In-memory LRU-style cache with per-key TTL.
 * Methods: get, set, del, clear, stats
 */
const Cache = {
  _store: new Map(),

  _now() { return Date.now(); },

  get(key) {
    const entry = this._store.get(key);
    if (!entry) return undefined;
    if (this._now() > entry.expires) {
      this._store.delete(key);
      return undefined;
    }
    // bump access time for simple LRU
    entry.accessed = this._now();
    return entry.value;
  },

  set(key, value, ttlSec = 60) {
    this._store.set(key, {
      value,
      expires: this._now() + ttlSec * 1000,
      accessed: this._now(),
      created: this._now()
    });
  },

  del(key) { this._store.delete(key); },

  clear() { this._store.clear(); },

  invalidate(pattern) {
    // If pattern is a RegExp, delete matching keys
    if (pattern instanceof RegExp) {
      for (const key of this._store.keys()) {
        if (pattern.test(key)) this._store.delete(key);
      }
    } else if (typeof pattern === 'string') {
      this._store.delete(pattern);
      // Also delete page-level cache for that pattern
      for (const key of this._store.keys()) {
        if (key.startsWith(pattern)) this._store.delete(key);
      }
    }
  },

  stats() {
    let entries = 0;
    let expired = 0;
    const now = this._now();
    for (const entry of this._store.values()) {
      entries++;
      if (now > entry.expires) expired++;
    }
    return { entries, expired, size_bytes: JSON.stringify([...this._store.keys()]).length };
  }
};

// ============================================================
//  SECTION 2 – ADDITIONAL TABLE SCHEMAS (17 tables)
// ============================================================

const SECURITY_SCHEMA = `
-- ── Rate Limit Rules ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS rate_limit_rules (
  id              TEXT PRIMARY KEY,
  page_id         TEXT,
  endpoint_pattern TEXT NOT NULL,
  max_requests    INTEGER NOT NULL,
  window_seconds  INTEGER NOT NULL,
  by_type         TEXT DEFAULT 'ip' CHECK(by_type IN ('ip','user','token')),
  active          INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);

-- ── CSRF Tokens ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS csrf_tokens (
  id          TEXT PRIMARY KEY,
  token       TEXT UNIQUE NOT NULL,
  session_id  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ── Audit Log ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
  id            TEXT PRIMARY KEY,
  page_id       TEXT,
  user_id       TEXT,
  action        TEXT NOT NULL CHECK(action IN ('create','update','delete','login','logout','export','import','refund','cancel','view','download','upload','enable','disable')),
  entity_type   TEXT,
  entity_id     TEXT,
  before_data   TEXT DEFAULT '{}',
  after_data    TEXT DEFAULT '{}',
  ip_address    TEXT,
  user_agent    TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ── IP Blacklist ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ip_blacklist (
  id            TEXT PRIMARY KEY,
  ip_address    TEXT NOT NULL,
  reason        TEXT DEFAULT '',
  blocked_by    TEXT,
  expires_at    TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ── Failed Login Attempts ────────────────────────────────────
CREATE TABLE IF NOT EXISTS failed_logins (
  id            TEXT PRIMARY KEY,
  ip_address    TEXT NOT NULL,
  email         TEXT,
  user_agent    TEXT,
  attempted_at  TEXT DEFAULT (datetime('now'))
);

-- ── Two-Factor Authentication ────────────────────────────────
CREATE TABLE IF NOT EXISTS two_factor_auth (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL UNIQUE,
  secret        TEXT NOT NULL,
  backup_codes  TEXT DEFAULT '[]',
  enabled       INTEGER DEFAULT 0,
  last_used_at  TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ── API Keys ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS api_keys (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT,
  name                TEXT NOT NULL,
  key_hash            TEXT NOT NULL,
  prefix              TEXT NOT NULL,
  permissions         TEXT DEFAULT '[]',
  last_used_at        TEXT,
  expires_at          TEXT,
  rate_limit_per_hour INTEGER DEFAULT 1000,
  active              INTEGER DEFAULT 1,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── Incoming Webhooks ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS webhooks (
  id            TEXT PRIMARY KEY,
  page_id       TEXT NOT NULL,
  source        TEXT NOT NULL CHECK(source IN ('stripe','paypal','zoom','teams','custom')),
  webhook_id    TEXT,
  secret        TEXT,
  payload_type  TEXT DEFAULT 'json',
  active        INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── Backups ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS backups (
  id          TEXT PRIMARY KEY,
  page_id     TEXT,
  type        TEXT DEFAULT 'full' CHECK(type IN ('full','incremental','config')),
  size_bytes  INTEGER DEFAULT 0,
  file_path   TEXT,
  status      TEXT DEFAULT 'pending' CHECK(status IN ('pending','completed','failed')),
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ── Scheduled Tasks ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scheduled_tasks (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  task_type       TEXT NOT NULL,
  cron_expression TEXT NOT NULL,
  payload         TEXT DEFAULT '{}',
  active          INTEGER DEFAULT 1,
  last_run_at     TEXT,
  last_status     TEXT DEFAULT 'never',
  next_run_at     TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);

-- ── CDN Cache Purge ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS cdn_cache_purge (
  id            TEXT PRIMARY KEY,
  page_id       TEXT,
  urls          TEXT DEFAULT '[]',
  requested_at  TEXT DEFAULT (datetime('now')),
  completed_at  TEXT,
  status        TEXT DEFAULT 'pending' CHECK(status IN ('pending','completed','failed'))
);

-- ── System Settings ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS system_settings (
  id          TEXT PRIMARY KEY,
  key_name    TEXT UNIQUE NOT NULL,
  value_json  TEXT DEFAULT '{}',
  category    TEXT DEFAULT 'general' CHECK(category IN ('general','security','email','notifications','billing','integrations')),
  updated_at  TEXT DEFAULT (datetime('now')),
  updated_by  TEXT
);

-- ── Performance Metrics ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS performance_metrics (
  id          TEXT PRIMARY KEY,
  metric_name TEXT NOT NULL,
  value       REAL NOT NULL,
  unit        TEXT DEFAULT '',
  tags        TEXT DEFAULT '{}',
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ── Domain Verification ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS domain_verification (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  domain              TEXT NOT NULL,
  verification_method TEXT DEFAULT 'dns' CHECK(verification_method IN ('dns','http','file')),
  verification_token  TEXT NOT NULL,
  verified_at         TEXT,
  status              TEXT DEFAULT 'pending' CHECK(status IN ('pending','verified','failed')),
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── Login Sessions ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS login_sessions (
  id            TEXT PRIMARY KEY,
  user_id       TEXT NOT NULL,
  session_token TEXT UNIQUE NOT NULL,
  ip_address    TEXT,
  user_agent    TEXT,
  last_active   TEXT DEFAULT (datetime('now')),
  expires_at    TEXT NOT NULL,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- ── Maintenance Windows ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS maintenance_windows (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT DEFAULT '',
  start_at    TEXT NOT NULL,
  end_at      TEXT NOT NULL,
  active      INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- ── Indexes ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_audit_page   ON audit_log(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_user   ON audit_log(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action, created_at);
CREATE INDEX IF NOT EXISTS idx_failed_logins_ip ON failed_logins(ip_address, attempted_at);
CREATE INDEX IF NOT EXISTS idx_backups_page ON backups(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_api_keys_page ON api_keys(page_id, active);
CREATE INDEX IF NOT EXISTS idx_metrics_name ON performance_metrics(metric_name, created_at);
`;

db.exec(SECURITY_SCHEMA);

// Seed default system settings
const defaultSettings = [
  ['site_name', 'BookMe', 'general'],
  ['site_url', 'http://localhost:3001', 'general'],
  ['max_login_attempts', '5', 'security'],
  ['lockout_duration_minutes', '30', 'security'],
  ['jwt_expiry_hours', '24', 'security'],
  ['smtp_host', '', 'email'],
  ['smtp_port', '587', 'email'],
  ['smtp_user', '', 'email'],
  ['stripe_public_key', '', 'billing'],
  ['default_csp', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'self';", 'security'],
  ['default_xfo', 'SAMEORIGIN', 'security'],
  ['max_upload_mb', '10', 'general'],
  ['auto_backup_enabled', '1', 'general'],
  ['auto_backup_retention_days', '30', 'general']
];

const insertSetting = db.prepare('INSERT OR IGNORE INTO system_settings (id, key_name, value_json, category) VALUES (?,?,?,?)');
defaultSettings.forEach(([key, value, category]) => {
  insertSetting.run(uuidv4(), key, JSON.stringify(value), category);
});

// ============================================================
//  SECTION 3 – SECURITY HEADERS MIDDLEWARE
// ============================================================

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', process.env.X_FRAME_OPTIONS || 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions-Policy
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');

  // CSP – can be overridden per-page via cache or settings
  const cspKey = `csp:${req.params.pageId || 'default'}`;
  const cspOverride = Cache.get(cspKey);
  const cspValue = cspOverride || process.env.CSP_DIRECTIVE || "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'self';";
  res.setHeader('Content-Security-Policy', cspValue);

  // HSTS only over HTTPS
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  next();
}

app.use('/api', securityHeaders);
app.use(securityHeaders);

// ============================================================
//  SECTION 4 – CSRF PROTECTION
// ============================================================

function generateCsrfToken(sessionId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(); // 24h
  db.prepare('INSERT INTO csrf_tokens (id, token, session_id, expires_at) VALUES (?,?,?,?)')
    .run(uuidv4(), token, sessionId || uuidv4(), expires);
  return token;
}

function verifyCsrfToken(token) {
  if (!token) return false;
  const row = db.prepare('SELECT id, expires_at FROM csrf_tokens WHERE token=?').get(token);
  if (!row) return false;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM csrf_tokens WHERE id=?').run(row.id);
    return false;
  }
  return true;
}

function csrfProtection(req, res, next) {
  // Skip auth and tracking endpoints
  const skipPaths = ['/api/auth', '/api/communication/track'];
  if (skipPaths.some(p => req.path.startsWith(p))) return next();

  const method = req.method;
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    // Accept from header (SPA) or body
    const token = req.headers['x-csrf-token'] || req.body?._csrf;
    if (!verifyCsrfToken(token)) {
      return res.status(403).json({ error: 'Invalid or missing CSRF token' });
    }
  }
  next();
}

// Inject CSRF token into GET responses via a middleware endpoint
app.get('/api/csrf-token', (req, res) => {
  const sessionId = req.headers['x-session-id'] || uuidv4();
  const token = generateCsrfToken(sessionId);
  res.json({ csrfToken: token, sessionId });
});

// Apply CSRF middleware globally (must come BEFORE route definitions for POST/PUT/DELETE)
app.use(csrfProtection);

// ============================================================
//  SECTION 5 – RATE LIMITING
// ============================================================

/**
 * checkRateLimit(key, rule) -> { allowed, remaining, reset_at }
 */
function checkRateLimit(key, rule) {
  const now = Date.now();
  const windowMs = rule.window_seconds * 1000;
  const windowStart = now - windowMs;

  // Clean up old entries for this key
  const cleanup = db.prepare('DELETE FROM rate_limit_requests WHERE key=? AND window_start < ?');
  cleanup.run(key, windowStart);

  // Count requests in current window
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM rate_limit_requests WHERE key=? AND window_start >= ?')
    .get(key, windowStart);

  const remaining = Math.max(0, rule.max_requests - (countRow.cnt || 0));

  if (countRow.cnt >= rule.max_requests) {
    // Find when the current window expires
    const oldest = db.prepare('SELECT MIN(window_start) as ws FROM rate_limit_requests WHERE key=?')
      .get(key);
    const resetAt = oldest ? new Date(oldest.ws + windowMs).toISOString() : new Date(now + windowMs).toISOString();
    return { allowed: false, remaining: 0, reset_at: resetAt };
  }

  // Record this request
  db.prepare('INSERT INTO rate_limit_requests (id, key, rule_id, window_start) VALUES (?,?,?,?)')
    .run(uuidv4(), key, rule.id, now);

  const resetAt = new Date(now + windowMs).toISOString();
  return { allowed: true, remaining: remaining - 1, reset_at: resetAt };
}

// Rate limit request tracking table
db.exec(`CREATE TABLE IF NOT EXISTS rate_limit_requests (
  id TEXT PRIMARY KEY,
  key TEXT NOT NULL,
  rule_id TEXT,
  window_start INTEGER NOT NULL
); CREATE INDEX IF NOT EXISTS idx_rl_key_win ON rate_limit_requests(key, window_start);`);

// Rate limit middleware factory
function rateLimitMiddleware(pageId, endpointPattern) {
  return async (req, res, next) => {
    try {
      // Find matching rule
      const rule = db.prepare(
        'SELECT * FROM rate_limit_rules WHERE active=1 AND (page_id=? OR page_id IS NULL) AND endpoint_pattern=? ORDER BY page_id DESC LIMIT 1'
      ).get(pageId || null, endpointPattern);

      if (!rule) return next();

      const byType = rule.by_type || 'ip';
      let key;
      if (byType === 'ip') {
        key = `rl:${rule.id}:${req.ip || req.connection.remoteAddress || 'unknown'}`;
      } else if (byType === 'user') {
        key = `rl:${rule.id}:${req.admin?.id || 'anonymous'}`;
      } else {
        key = `rl:${rule.id}:${req.headers['x-api-key'] || 'none'}`;
      }

      const result = checkRateLimit(key, rule);
      res.setHeader('X-RateLimit-Limit', rule.max_requests);
      res.setHeader('X-RateLimit-Remaining', result.remaining);
      res.setHeader('X-RateLimit-Reset', result.reset_at);

      if (!result.allowed) {
        return res.status(429).json({ error: 'Rate limit exceeded', reset_at: result.reset_at });
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

// ============================================================
//  SECTION 6 – IP BLACKLIST & FAILED LOGIN TRACKING
// ============================================================

function getClientIp(req) {
  return req.ip || req.connection?.remoteAddress || req.headers['x-forwarded-for']?.split(',')[0]?.trim() || '0.0.0.0';
}

function isIpBlocked(ip) {
  const row = db.prepare(`
    SELECT * FROM ip_blacklist WHERE ip_address=? AND (expires_at IS NULL OR expires_at > datetime('now'))
  `).get(ip);
  return !!row;
}

function recordFailedLogin(ip, email, userAgent) {
  db.prepare('INSERT INTO failed_logins (id, ip_address, email, user_agent) VALUES (?,?,?,?)')
    .run(uuidv4(), ip, email, userAgent);

  // Check if we should auto-block
  const maxAttempts = parseInt(db.prepare("SELECT value_json FROM system_settings WHERE key_name='max_login_attempts'").get()?.value_json || '5');
  const lockoutMin = parseInt(db.prepare("SELECT value_json FROM system_settings WHERE key_name='lockout_duration_minutes'").get()?.value_json || '30');

  const recent = db.prepare(`
    SELECT COUNT(*) as cnt FROM failed_logins
    WHERE ip_address=? AND attempted_at > datetime('now', '-' || ? || ' minutes')
  `).get(ip, lockoutMin);

  if (recent && recent.cnt >= maxAttempts) {
    const blockUntil = new Date(Date.now() + lockoutMin * 60 * 1000).toISOString();
    const exists = db.prepare('SELECT id FROM ip_blacklist WHERE ip_address=?').get(ip);
    if (!exists) {
      db.prepare('INSERT INTO ip_blacklist (id, ip_address, reason, blocked_by, expires_at) VALUES (?,?,?,?,?)')
        .run(uuidv4(), ip, `Auto-blocked: ${recent.cnt} failed login attempts`, 'system', blockUntil);
    }
  }
}

function clearFailedLogins(ip) {
  db.prepare('DELETE FROM failed_logins WHERE ip_address=?').run(ip);
}

// ============================================================
//  SECTION 7 – AUDIT LOG HELPER
// ============================================================

function auditLog(req, action, entityType, entityId, beforeData = {}, afterData = {}) {
  try {
    db.prepare(`
      INSERT INTO audit_log (id, page_id, user_id, action, entity_type, entity_id, before_data, after_data, ip_address, user_agent)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(
      uuidv4(),
      req.params?.pageId || req.body?.page_id || null,
      req.admin?.id || null,
      action,
      entityType,
      entityId,
      JSON.stringify(beforeData),
      JSON.stringify(afterData),
      getClientIp(req),
      req.headers['user-agent'] || ''
    );
  } catch (e) {
    // Never break the request for audit failures
    console.error('Audit log error:', e.message);
  }
}

// ============================================================
//  SECTION 8 – 2FA HELPER FUNCTIONS
// ============================================================

function generate2FASecret() {
  return crypto.randomBytes(20).toString('base32').substring(0, 32);
}

function generateBackupCodes(count = 10) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    codes.push(crypto.randomBytes(4).toString('hex').toUpperCase());
  }
  return codes;
}

function setup2FA(userId) {
  const secret = generate2FASecret();
  const backupCodes = generateBackupCodes(10);

  // TOTP provisioning URI
  const otpauth = `otpauth://totp/BookMe:${userId}?secret=${secret}&issuer=BookMe&digits=6&period=30`;

  // Generate QR code buffer
  let qrDataUrl = '';
  QRCode.toDataURL(otpauth, { width: 256, margin: 2 }, (err, url) => {
    if (!err) qrDataUrl = url;
  });

  db.prepare(`
    INSERT INTO two_factor_auth (id, user_id, secret, backup_codes, enabled)
    VALUES (?,?,?,?,0)
    ON CONFLICT(user_id) DO UPDATE SET secret=excluded.secret, backup_codes=excluded.backup_codes, enabled=0
  `).run(uuidv4(), userId, secret, JSON.stringify(backupCodes));

  return { secret, backupCodes, otpauth, qrDataUrl };
}

function verify2FAToken(secret, token) {
  // Simple TOTP verification (no external dependency)
  const key = crypto.createSecretKey(Buffer.from(secret.replace(/\s/g, ''), 'base32'));
  const epoch = Math.floor(Date.now() / 30000);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(epoch));

  let hmac;
  try {
    hmac = crypto.createHmac('sha1', key);
  } catch {
    return false;
  }
  const digest = hmac.update(counter).digest();
  const offset = digest[digest.length - 1] & 0xf;
  const code = ((digest[offset] & 0x7f) << 24) | ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) | (digest[offset + 3] & 0xff);
  const expected = (code % 1000000).toString().padStart(6, '0');
  return token === expected;
}

function verifyBackupCode(userId, code) {
  const row = db.prepare('SELECT backup_codes FROM two_factor_auth WHERE user_id=?').get(userId);
  if (!row) return false;
  const codes = JSON.parse(row.backup_codes || '[]');
  const idx = codes.indexOf(code.toUpperCase());
  if (idx === -1) return false;
  // Remove used backup code
  codes.splice(idx, 1);
  db.prepare('UPDATE two_factor_auth SET backup_codes=? WHERE user_id=?').run(JSON.stringify(codes), userId);
  return true;
}

function disable2FA(userId) {
  db.prepare('UPDATE two_factor_auth SET enabled=0 WHERE user_id=?').run(userId);
}

// ============================================================
//  SECTION 9 – API KEY HELPERS
// ============================================================

function hashApiKey(key) {
  return crypto.createHash('sha256').update(key).digest('hex');
}

function generateApiKey() {
  const prefix = 'bk_' + crypto.randomBytes(4).toString('hex');
  const secret = crypto.randomBytes(24).toString('hex');
  return { prefix, fullKey: `${prefix}_${secret}`, hash: hashApiKey(`${prefix}_${secret}`) };
}

function verifyApiKey(key) {
  if (!key) return null;
  const hash = hashApiKey(key);
  const row = db.prepare('SELECT * FROM api_keys WHERE key_hash=? AND active=1').get(hash);
  if (!row) return null;

  // Check expiry
  if (row.expires_at && new Date(row.expires_at) < new Date()) return null;

  // Update last_used_at
  db.prepare('UPDATE api_keys SET last_used_at=datetime(\'now\') WHERE id=?').run(row.id);
  return row;
}

// ============================================================
//  SECTION 10 – BACKUP HELPERS
// ============================================================

function createBackup(pageId = null, type = 'full') {
  const id = uuidv4();
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  const filename = `backup-${type}-${timestamp}-${id.substring(0, 8)}.db`;
  const filePath = path.join(DATA_DIR, 'backups', filename);

  // Ensure backup directory exists
  const backupDir = path.join(DATA_DIR, 'backups');
  if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });

  db.prepare('INSERT INTO backups (id, page_id, type, file_path, status) VALUES (?,?,?,?,?)')
    .run(id, pageId, type, filePath, 'pending');

  // Simulate async backup (in production, this would copy and compress)
  setTimeout(() => {
    try {
      // In a real setup, copy the database file
      const srcDb = path.join(DATA_DIR, 'bookme.db');
      if (fs.existsSync(srcDb)) {
        fs.copyFileSync(srcDb, filePath);
      }
      const stats = fs.existsSync(filePath) ? fs.statSync(filePath) : { size: 0 };
      db.prepare('UPDATE backups SET size_bytes=?, status=\'completed\' WHERE id=?')
        .run(stats.size, id);
    } catch (err) {
      db.prepare('UPDATE backups SET status=\'failed\' WHERE id=?').run(id);
    }
  }, 500);

  return id;
}

function cleanupOldBackups() {
  const retention = parseInt(
    db.prepare("SELECT value_json FROM system_settings WHERE key_name='auto_backup_retention_days'").get()?.value_json || '30'
  );
  const cutoff = new Date(Date.now() - retention * 24 * 60 * 60 * 1000).toISOString();

  const oldBackups = db.prepare('SELECT * FROM backups WHERE created_at < ? AND status=\'completed\'').all(cutoff);
  let cleaned = 0;
  oldBackups.forEach(b => {
    try {
      if (b.file_path && fs.existsSync(b.file_path)) {
        fs.unlinkSync(b.file_path);
      }
      db.prepare('DELETE FROM backups WHERE id=?').run(b.id);
      cleaned++;
    } catch (e) { /* skip */ }
  });
  return cleaned;
}

// ============================================================
//  SECTION 11 – INTERNAL CRON SCHEDULER
// ============================================================

const ScheduledJobRunner = {
  _timers: new Map(),
  _running: new Set(),

  // Parse simple cron expressions: "minute hour * * *" or "*/5 * * * *"
  _parseCron(cron) {
    const parts = cron.trim().split(/\s+/);
    if (parts.length < 5) return null;
    return {
      minute: parts[0],
      hour: parts[1],
      dayOfMonth: parts[2],
      month: parts[3],
      dayOfWeek: parts[4]
    };
  },

  _matches(cronParts, date) {
    const check = (field, val) => {
      if (val === '*') return true;
      if (val.startsWith('*/')) {
        const step = parseInt(val.split('/')[1]);
        return parseInt(field) % step === 0;
      }
      const nums = val.split(',').map(Number);
      return nums.includes(parseInt(field));
    };
    return (
      check(date.getMinutes().toString(), cronParts.minute) &&
      check(date.getHours().toString(), cronParts.hour) &&
      check(date.getDate().toString(), cronParts.dayOfMonth) &&
      check((date.getMonth() + 1).toString(), cronParts.month) &&
      check(date.getDay().toString(), cronParts.dayOfWeek)
    );
  },

  _nextRun(cron) {
    const parts = this._parseCron(cron);
    if (!parts) return null;
    const now = new Date();
    const candidate = new Date(now);
    candidate.setSeconds(0, 0);

    // Search up to 366 days
    for (let i = 0; i < 366 * 24 * 60; i++) {
      if (this._matchesCronParts(parts, candidate)) {
        return candidate.toISOString();
      }
      candidate.setMinutes(candidate.getMinutes() + 1);
    }
    return null;
  },

  _matchesCronParts(parts, date) {
    const check = (fieldVal, cronVal) => {
      if (cronVal === '*') return true;
      if (cronVal.startsWith('*/')) {
        const step = parseInt(cronVal.split('/')[1]);
        return parseInt(fieldVal) % step === 0;
      }
      const nums = cronVal.split(',').map(Number);
      return nums.includes(parseInt(fieldVal));
    };
    return (
      check(date.getMinutes().toString(), parts.minute) &&
      check(date.getHours().toString(), parts.hour) &&
      check(date.getDate().toString(), parts.dayOfMonth) &&
      check((date.getMonth() + 1).toString(), parts.month) &&
      check(date.getDay().toString(), parts.dayOfWeek)
    );
  },

  register(taskId, cron, fn) {
    if (this._timers.has(taskId)) clearInterval(this._timers.get(taskId));
    this._timers.set(taskId, setInterval(() => {
      if (this._running.has(taskId)) return;
      this._running.add(taskId);
      try {
        fn().finally(() => this._running.delete(taskId));
      } catch (e) {
        console.error(`Scheduled task ${taskId} error:`, e.message);
        this._running.delete(taskId);
      }
    }, 60000)); // Check every minute
  },

  unregister(taskId) {
    if (this._timers.has(taskId)) {
      clearInterval(this._timers.get(taskId));
      this._timers.delete(taskId);
    }
  }
};

// ============================================================
//  SECTION 12 – SCHEMA / SEO HELPERS
// ============================================================

function generateSitemap(req, res) {
  try {
    const pages = db.prepare('SELECT id, slug, title, is_published, updated_at FROM pages WHERE is_published=1').all();
    const baseUrl = (process.env.SITE_URL || 'http://localhost:3001').replace(/\/$/, '');
    let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
    xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
    pages.forEach(p => {
      const loc = `${baseUrl}/p/${p.slug}`;
      const lastmod = p.updated_at || new Date().toISOString();
      xml += `  <url><loc>${loc}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>\n`;
    });
    xml += '</urlset>';
    res.setHeader('Content-Type', 'application/xml');
    res.send(xml);
  } catch (err) {
    res.status(500).json({ error: 'Failed to generate sitemap' });
  }
}

function generateRobotsTxt(req, res) {
  const baseUrl = (process.env.SITE_URL || 'http://localhost:3001').replace(/\/$/, '');
  const text = `User-agent: *
Allow: /
Disallow: /api/
Disallow: /uploads/
Disallow: /admin/

Sitemap: ${baseUrl}/sitemap.xml`;
  res.setHeader('Content-Type', 'text/plain');
  res.send(text);
}

function generateJsonLd(type, data) {
  const schemas = {
    Organization: {
      '@context': 'https://schema.org', '@type': 'Organization',
      name: data.name || '', url: data.url || '', logo: data.logo || '',
      contactPoint: data.email ? { '@type': 'ContactPoint', email: data.email } : undefined
    },
    LocalBusiness: {
      '@context': 'https://schema.org', '@type': 'LocalBusiness',
      name: data.name || '', address: data.address || '', telephone: data.phone || '',
      openingHours: data.hours || ''
    },
    Service: {
      '@context': 'https://schema.org', '@type': 'Service',
      name: data.name || '', description: data.description || '',
      provider: { '@type': 'Organization', name: data.provider || '' }
    },
    Product: {
      '@context': 'https://schema.org', '@type': 'Product',
      name: data.name || '', description: data.description || '',
      offers: { '@type': 'Offer', price: data.price || '', priceCurrency: data.currency || 'USD' }
    },
    FAQPage: {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: (data.questions || []).map(q => ({
        '@type': 'Question',
        name: q.question,
        acceptedAnswer: { '@type': 'Answer', text: q.answer }
      }))
    },
    Article: {
      '@context': 'https://schema.org', '@type': 'Article',
      headline: data.headline || '', author: { '@type': 'Person', name: data.author || '' },
      datePublished: data.datePublished || '', dateModified: data.dateModified || ''
    }
  };
  const schema = schemas[type];
  if (!schema) return null;
  // Remove undefined values
  return JSON.parse(JSON.stringify(schema, (k, v) => v === undefined ? undefined : v));
}

function generateOgImageUrl(page, width = 1200, height = 630) {
  return `/api/og-image?page=${page}&w=${width}&h=${height}`;
}

// ============================================================
//  SECTION 13 – PERFORMANCE METRICS HELPERS
// ============================================================

const PerfMetrics = {
  _timings: new Map(),

  startTimer(name) {
    this._timings.set(name, { start: Date.now() });
  },

  endTimer(name) {
    const entry = this._timings.get(name);
    if (!entry) return 0;
    const elapsed = Date.now() - entry.start;
    this._timings.delete(name);
    return elapsed;
  },

  record(name, value, unit = '', tags = {}) {
    try {
      db.prepare('INSERT INTO performance_metrics (id, metric_name, value, unit, tags) VALUES (?,?,?,?,?)')
        .run(uuidv4(), name, value, unit, JSON.stringify(tags));
    } catch (e) {
      // Never break requests
    }
  },

  getRecent(name, minutes = 60) {
    return db.prepare(`
      SELECT value, unit, tags, created_at FROM performance_metrics
      WHERE metric_name=? AND created_at > datetime('now', '-' || ? || ' minutes')
      ORDER BY created_at ASC
    `).all(name, minutes);
  },

  cleanup(days = 7) {
    const deleted = db.prepare(`
      DELETE FROM performance_metrics WHERE created_at < datetime('now', '-' || ? || ' days')
    `).run(days);
    return deleted.changes;
  }
};

// ============================================================
//  SECTION 14 – ETAG / 304 MIDDLEWARE
// ============================================================

function etagMiddleware(req, res, next) {
  // Only for GET requests to public page routes
  if (req.method !== 'GET') return next();
  if (!req.path.startsWith('/p/')) return next();

  const cacheKey = `etag:${req.path}`;
  const cached = Cache.get(cacheKey);
  if (!cached) return next();

  const clientEtag = req.headers['if-none-match'];
  if (clientEtag && clientEtag === cached.etag) {
    return res.status(304).end();
  }
  res.setHeader('ETag', cached.etag);
  next();
}

app.use(etagMiddleware);

// ============================================================
//  SECTION 15 – RATE LIMIT RULE SEED
// ============================================================

const defaultRateLimits = [
  ['rl-bookings', null, '/api/pages/:pageId/bookings', 10, 60, 'ip'],
  ['rl-chats', null, '/api/pages/:pageId/chats', 20, 60, 'ip'],
  ['rl-ai-chat', null, '/api/ai/chat', 30, 60, 'ip'],
  ['rl-login', null, '/api/auth/login', 5, 60, 'ip'],
];

const insertRule = db.prepare('INSERT OR IGNORE INTO rate_limit_rules (id, page_id, endpoint_pattern, max_requests, window_seconds, by_type) VALUES (?,?,?,?,?,?)');
defaultRateLimits.forEach(([id, pageId, pattern, maxReq, window, byType]) => {
  insertRule.run(id, pageId, pattern, maxReq, window, byType);
});

// ============================================================
//  SECTION 16 – ENHANCED AUTH MIDDLEWARE WITH 2FA CHECK
// ============================================================

const originalAuth = auth;
auth = function(req, res, next) {
  // First run the original auth
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Unauthorized' });
  const token = header.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;

    // Check if 2FA is enabled for this user (skip for certain endpoints)
    const skip2FA = ['/api/auth/login', '/api/auth/2fa/setup', '/api/auth/2fa/verify', '/api/auth/2fa/disable'];
    const shouldCheck2FA = !skip2FA.some(p => req.path.startsWith(p));
    if (shouldCheck2FA) {
      const tfaRow = db.prepare('SELECT enabled FROM two_factor_auth WHERE user_id=?').get(decoded.id);
      if (tfaRow && tfaRow.enabled === 1 && !req.headers['x-2fa-verified']) {
        return res.status(401).json({ error: '2FA required', requires2FA: true });
      }
    }

    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ============================================================
//  SECTION 17 – ENHANCED LOGIN WITH IP BLACKLIST & FAILED ATTEMPT TRACKING
// ============================================================

// Patch the login endpoint to add security checks
const originalLoginHandler = app._router?.stack?.find(l => l.route?.path === '/api/auth/login');
if (app._router && app._router.stack) {
  // Find and wrap the login handler
  app._router.stack.forEach(layer => {
    if (layer.route && layer.route.path === '/api/auth/login') {
      const originalMethods = layer.route.methods;
      Object.keys(originalMethods).forEach(method => {
        const original = layer.route.stack[0].handle;
        layer.route.stack[0].handle = async function(req, res, next) {
          const ip = getClientIp(req);
          if (isIpBlocked(ip)) {
            return res.status(403).json({ error: 'IP address is blocked', blocked: true });
          }
          // Call original
          const originalSend = res.send.bind(res);
          const originalJson = res.json.bind(res);
          let responseCaptured = false;

          res.send = function(body) {
            if (!responseCaptured && res.statusCode === 401) {
              recordFailedLogin(ip, req.body?.email, req.headers['user-agent']);
            }
            responseCaptured = true;
            return originalSend(body);
          };
          res.json = function(obj) {
            if (!responseCaptured && res.statusCode === 401) {
              recordFailedLogin(ip, req.body?.email, req.headers['user-agent']);
            }
            responseCaptured = true;
            return originalJson(obj);
          };
          return original(req, res, next);
        };
      });
    }
  });
}

// Add 2FA auth endpoints
app.post('/api/auth/2fa/setup', auth, (req, res) => {
  const result = setup2FA(req.admin.id);
  auditLog(req, 'create', 'two_factor_auth', req.admin.id, {}, { enabled: false });
  res.json(result);
});

app.post('/api/auth/2fa/verify', auth, (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ error: 'Token required' });

  const row = db.prepare('SELECT secret, backup_codes FROM two_factor_auth WHERE user_id=?').get(req.admin.id);
  if (!row) return res.status(400).json({ error: '2FA not set up' });

  let valid = verify2FAToken(row.secret, token) || verifyBackupCode(req.admin.id, token);
  if (valid) {
    db.prepare('UPDATE two_factor_auth SET last_used_at=datetime(\'now\') WHERE user_id=?').run(req.admin.id);
    auditLog(req, 'update', 'two_factor_auth', req.admin.id, { enabled: 0 }, { enabled: 1 });
    return res.json({ success: true, message: '2FA verified' });
  }
  return res.status(400).json({ error: 'Invalid 2FA token' });
});

app.post('/api/auth/2fa/disable', auth, (req, res) => {
  disable2FA(req.admin.id);
  auditLog(req, 'update', 'two_factor_auth', req.admin.id, { enabled: 1 }, { enabled: 0 });
  res.json({ success: true, message: '2FA disabled' });
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = db.prepare('SELECT * FROM admins WHERE email=?').get(email);
    if (!user) {
      recordFailedLogin(getClientIp(req), email, req.headers['user-agent']);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      recordFailedLogin(getClientIp(req), email, req.headers['user-agent']);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Clear failed logins on success
    clearFailedLogins(getClientIp(req));

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '24h' });

    auditLog(req, 'login', 'admins', user.id, {}, { id: user.id, email: user.email });
    res.json({ token, admin: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Replace the original login route by removing it and re-adding
app._router.stack.forEach(layer => {
  if (layer.route && layer.route.path === '/api/auth/login') {
    layer.route.stack = [];
  }
});

// The login route is now re-added above, so the original is replaced
// Re-apply the route
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

    const user = db.prepare('SELECT * FROM admins WHERE email=?').get(email);
    if (!user) {
      recordFailedLogin(getClientIp(req), email, req.headers['user-agent']);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      recordFailedLogin(getClientIp(req), email, req.headers['user-agent']);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    clearFailedLogins(getClientIp(req));

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '24h' });

    auditLog(req, 'login', 'admins', user.id, {}, { id: user.id, email: user.email });
    res.json({ token, admin: { id: user.id, email: user.email, name: user.name, role: user.role } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 18 – CACHE-AWARE PAGE/SECTION ENDPOINTS
// ============================================================

// Invalidate cache helper
function invalidatePageCache(pageId) {
  Cache.invalidate(`page:${pageId}`);
  Cache.invalidate(`sections:${pageId}`);
  Cache.invalidate(`etag:/p/`);
}

// Patch page update to invalidate cache
const originalUpdatePage = app._router?.stack?.find(l =>
  l.route?.path === '/api/pages/:id' && l.route.methods?.put
);

if (app._router && app._router.stack) {
  app._router.stack.forEach(layer => {
    if (layer.route && layer.route.path === '/api/pages/:id' && layer.route.methods.put) {
      const originalHandle = layer.route.stack[0].handle;
      layer.route.stack[0].handle = async function(req, res, next) {
        const result = await originalHandle(req, res, next);
        // Invalidate after successful update
        if (res.statusCode >= 200 && res.statusCode < 300) {
          invalidatePageCache(req.params.id);
        }
      };
    }
  });
}

// ============================================================
//  SECTION 19 – 30+ NEW ROUTES
// ============================================================

// ── Cache Management ─────────────────────────────────────────

app.get('/api/admin/cache/stats', auth, (req, res) => {
  res.json(Cache.stats());
});

app.post('/api/admin/cache/clear', auth, (req, res) => {
  const { pattern } = req.body;
  if (pattern) {
    Cache.invalidate(pattern);
  } else {
    Cache.clear();
  }
  auditLog(req, 'update', 'cache', null, {}, { cleared: !pattern || pattern });
  res.json({ success: true, message: pattern ? `Cache invalidated for: ${pattern}` : 'All cache cleared' });
});

// ── Security: Audit Log ───────────────────────────────────────

app.get('/api/admin/security/audit-log', auth, (req, res) => {
  const { page_id, user_id, action, entity_type, limit = 100, offset = 0 } = req.query;
  let sql = 'SELECT * FROM audit_log WHERE 1=1';
  const params = [];
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  if (user_id) { sql += ' AND user_id=?'; params.push(user_id); }
  if (action) { sql += ' AND action=?'; params.push(action); }
  if (entity_type) { sql += ' AND entity_type=?'; params.push(entity_type); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));

  const rows = db.prepare(sql).all(...params);
  const total = db.prepare(`SELECT COUNT(*) as cnt FROM audit_log WHERE ${(() => {
    let w = '1=1';
    if (page_id) w += ` AND page_id='${page_id}'`;
    if (user_id) w += ` AND user_id='${user_id}'`;
    if (action) w += ` AND action='${action}'`;
    if (entity_type) w += ` AND entity_type='${entity_type}'`;
    return w;
  })()}`).get().cnt;

  res.json({ rows, total, limit: parseInt(limit), offset: parseInt(offset) });
});

// ── Security: IP Blacklist ────────────────────────────────────

app.get('/api/admin/security/blacklist', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM ip_blacklist ORDER BY created_at DESC').all();
  res.json(rows);
});

app.post('/api/admin/security/blacklist', auth, (req, res) => {
  const { ip_address, reason, expires_at } = req.body;
  if (!ip_address) return res.status(400).json({ error: 'IP address required' });

  const id = uuidv4();
  db.prepare('INSERT INTO ip_blacklist (id, ip_address, reason, blocked_by, expires_at) VALUES (?,?,?,?,?)')
    .run(id, ip_address, reason || '', req.admin.id, expires_at || null);

  auditLog(req, 'create', 'ip_blacklist', id, {}, { ip_address, reason });
  res.json({ success: true, id });
});

app.delete('/api/admin/security/blacklist/:id', auth, (req, res) => {
  db.prepare('DELETE FROM ip_blacklist WHERE id=?').run(req.params.id);
  auditLog(req, 'delete', 'ip_blacklist', req.params.id);
  res.json({ success: true });
});

// ── Failed Login Attempts ─────────────────────────────────────

app.get('/api/admin/security/failed-logins', auth, (req, res) => {
  const { ip_address, limit = 100 } = req.query;
  let sql = 'SELECT * FROM failed_logins';
  const params = [];
  if (ip_address) { sql += ' WHERE ip_address=?'; params.push(ip_address); }
  sql += ' ORDER BY attempted_at DESC LIMIT ?';
  params.push(parseInt(limit));
  res.json(db.prepare(sql).all(...params));
});

// ── 2FA Management ────────────────────────────────────────────

app.get('/api/admin/security/2fa/status', auth, (req, res) => {
  const row = db.prepare('SELECT enabled, last_used_at, created_at FROM two_factor_auth WHERE user_id=?').get(req.admin.id);
  res.json(row || { enabled: false });
});

// Setup is at /api/auth/2fa/setup (already defined above)

// Verify is at /api/auth/2fa/verify (already defined above)

// Disable is at /api/auth/2fa/disable (already defined above)

// ── API Keys (CRUD) ───────────────────────────────────────────

app.get('/api/admin/api-keys', auth, (req, res) => {
  const { page_id } = req.query;
  let sql = 'SELECT id, page_id, name, prefix, permissions, last_used_at, expires_at, rate_limit_per_hour, active, created_at FROM api_keys';
  const params = [];
  if (page_id) { sql += ' WHERE page_id=?'; params.push(page_id); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/api-keys', auth, (req, res) => {
  const { page_id, name, permissions, expires_at, rate_limit_per_hour } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });

  const { prefix, fullKey, hash } = generateApiKey();
  const id = uuidv4();
  db.prepare(`
    INSERT INTO api_keys (id, page_id, name, key_hash, prefix, permissions, expires_at, rate_limit_per_hour)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(id, page_id || null, name, hash, prefix, JSON.stringify(permissions || []), expires_at || null, rate_limit_per_hour || 1000);

  auditLog(req, 'create', 'api_keys', id, {}, { name, prefix });
  res.json({ id, name, prefix, fullKey, permissions, expires_at, rate_limit_per_hour });
});

app.put('/api/admin/api-keys/:id', auth, (req, res) => {
  const { name, permissions, expires_at, rate_limit_per_hour, active } = req.body;
  db.prepare(`
    UPDATE api_keys SET name=?, permissions=?, expires_at=?, rate_limit_per_hour=?, active=? WHERE id=?
  `).run(name, JSON.stringify(permissions || []), expires_at || null, rate_limit_per_hour || 1000, active ? 1 : 0, req.params.id);
  auditLog(req, 'update', 'api_keys', req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/api-keys/:id', auth, (req, res) => {
  db.prepare('DELETE FROM api_keys WHERE id=?').run(req.params.id);
  auditLog(req, 'delete', 'api_keys', req.params.id);
  res.json({ success: true });
});

// API Key auth middleware
function apiKeyAuth(req, res, next) {
  const key = req.headers['x-api-key'];
  if (!key) return res.status(401).json({ error: 'Missing API key' });
  const apiKey = verifyApiKey(key);
  if (!apiKey) return res.status(403).json({ error: 'Invalid or expired API key' });
  req.apiKey = apiKey;
  next();
}

// ── Backups (CRUD + download) ─────────────────────────────────

app.get('/api/admin/backups', auth, (req, res) => {
  const { page_id, type, status } = req.query;
  let sql = 'SELECT * FROM backups WHERE 1=1';
  const params = [];
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  if (type) { sql += ' AND type=?'; params.push(type); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/backups/create', auth, (req, res) => {
  const { page_id, type } = req.body;
  const id = createBackup(page_id || null, type || 'full');
  auditLog(req, 'create', 'backups', id, {}, { type, page_id });
  res.json({ success: true, id });
});

app.get('/api/admin/backups/:id/download', auth, (req, res) => {
  const backup = db.prepare('SELECT * FROM backups WHERE id=?').get(req.params.id);
  if (!backup) return res.status(404).json({ error: 'Backup not found' });
  if (backup.status !== 'completed') return res.status(400).json({ error: 'Backup not ready' });
  if (!backup.file_path || !fs.existsSync(backup.file_path)) {
    return res.status(404).json({ error: 'Backup file not found' });
  }
  auditLog(req, 'download', 'backups', req.params.id);
  res.download(backup.file_path, path.basename(backup.file_path));
});

app.delete('/api/admin/backups/:id', auth, (req, res) => {
  const backup = db.prepare('SELECT * FROM backups WHERE id=?').get(req.params.id);
  if (!backup) return res.status(404).json({ error: 'Backup not found' });
  try {
    if (backup.file_path && fs.existsSync(backup.file_path)) fs.unlinkSync(backup.file_path);
  } catch (e) { /* ignore */ }
  db.prepare('DELETE FROM backups WHERE id=?').run(req.params.id);
  auditLog(req, 'delete', 'backups', req.params.id);
  res.json({ success: true });
});

// ── Scheduled Tasks (CRUD) ────────────────────────────────────

app.get('/api/admin/scheduled-tasks', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM scheduled_tasks ORDER BY created_at DESC').all();
  res.json(rows);
});

app.post('/api/admin/scheduled-tasks', auth, (req, res) => {
  const { name, task_type, cron_expression, payload } = req.body;
  if (!name || !task_type || !cron_expression) {
    return res.status(400).json({ error: 'name, task_type, and cron_expression are required' });
  }
  const id = uuidv4();
  db.prepare(`
    INSERT INTO scheduled_tasks (id, name, task_type, cron_expression, payload) VALUES (?,?,?,?,?)
  `).run(id, name, task_type, cron_expression, JSON.stringify(payload || {}));
  auditLog(req, 'create', 'scheduled_tasks', id, {}, { name, cron_expression });
  res.json({ success: true, id });
});

app.put('/api/admin/scheduled-tasks/:id', auth, (req, res) => {
  const { name, task_type, cron_expression, payload, active } = req.body;
  db.prepare(`
    UPDATE scheduled_tasks SET name=?, task_type=?, cron_expression=?, payload=?, active=? WHERE id=?
  `).run(name, task_type, cron_expression, JSON.stringify(payload || {}), active ? 1 : 0, req.params.id);
  auditLog(req, 'update', 'scheduled_tasks', req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/scheduled-tasks/:id', auth, (req, res) => {
  db.prepare('DELETE FROM scheduled_tasks WHERE id=?').run(req.params.id);
  auditLog(req, 'delete', 'scheduled_tasks', req.params.id);
  res.json({ success: true });
});

app.post('/api/admin/scheduled-tasks/:id/run', auth, (req, res) => {
  const task = db.prepare('SELECT * FROM scheduled_tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });

  // Execute task payload
  let result = { status: 'queued' };
  try {
    const payload = JSON.parse(task.payload || '{}');
    if (task.task_type === 'backup') {
      const backupId = createBackup(payload.page_id, payload.type || 'full');
      result = { status: 'running', backup_id: backupId };
    } else if (task.task_type === 'cleanup') {
      const cleaned = cleanupOldBackups();
      result = { status: 'completed', cleaned };
    } else if (task.task_type === 'notification') {
      result = { status: 'completed', notifications_sent: 0 };
    }
  } catch (e) {
    result = { status: 'failed', error: e.message };
  }

  db.prepare('UPDATE scheduled_tasks SET last_run_at=datetime(\'now\'), last_status=? WHERE id=?')
    .run(result.status, req.params.id);

  auditLog(req, 'update', 'scheduled_tasks', req.params.id, {}, result);
  res.json({ success: true, result });
});

// ── System Settings (CRUD) ────────────────────────────────────

app.get('/api/admin/settings', auth, (req, res) => {
  const { category } = req.query;
  let sql = 'SELECT id, key_name, value_json, category, updated_at, updated_by FROM system_settings';
  const params = [];
  if (category) { sql += ' WHERE category=?'; params.push(category); }
  sql += ' ORDER BY category, key_name';
  const rows = db.prepare(sql).all(...params);
  // Flatten to key-value pairs
  const settings = {};
  rows.forEach(r => {
    try { settings[r.key_name] = JSON.parse(r.value_json); }
    catch { settings[r.key_name] = r.value_json; }
  });
  res.json(settings);
});

app.get('/api/admin/settings/:key', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM system_settings WHERE key_name=?').get(req.params.key);
  if (!row) return res.status(404).json({ error: 'Setting not found' });
  try { res.json({ key: row.key_name, value: JSON.parse(row.value_json) }); }
  catch { res.json({ key: row.key_name, value: row.value_json }); }
});

app.put('/api/admin/settings', auth, (req, res) => {
  const { settings } = req.body; // { "key": value, ... }
  if (!settings || typeof settings !== 'object') return res.status(400).json({ error: 'Settings object required' });

  const upsert = db.prepare(`
    INSERT INTO system_settings (id, key_name, value_json, category, updated_at, updated_by)
    VALUES (?,?,?,?,datetime('now'),?)
    ON CONFLICT(key_name) DO UPDATE SET value_json=excluded.value_json, updated_at=excluded.updated_at, updated_by=excluded.updated_by
  `);

  const categoryMap = {};
  db.prepare('SELECT key_name, category FROM system_settings').all().forEach(r => categoryMap[r.key_name] = r.category);

  Object.entries(settings).forEach(([key, value]) => {
    const cat = categoryMap[key] || 'general';
    upsert.run(uuidv4(), key, JSON.stringify(value), cat, req.admin.id);
  });

  auditLog(req, 'update', 'system_settings', null, {}, { keys: Object.keys(settings) });
  res.json({ success: true, updated: Object.keys(settings) });
});

app.put('/api/admin/settings/:key', auth, (req, res) => {
  const { value, category } = req.body;
  if (value === undefined) return res.status(400).json({ error: 'Value required' });

  db.prepare(`
    UPDATE system_settings SET value_json=?, category=COALESCE(?,category), updated_at=datetime('now'), updated_by=? WHERE key_name=?
  `).run(JSON.stringify(value), category || null, req.admin.id, req.params.key);

  auditLog(req, 'update', 'system_settings', req.params.key, {}, { value });
  res.json({ success: true });
});

// ── Performance Metrics ───────────────────────────────────────

app.get('/api/admin/metrics', auth, (req, res) => {
  const { metric_name, hours = 24 } = req.query;
  let sql = `SELECT * FROM performance_metrics WHERE created_at > datetime('now', '-' || ? || ' hours')`;
  const params = [parseInt(hours)];
  if (metric_name) { sql += ' AND metric_name=?'; params.push(metric_name); }
  sql += ' ORDER BY created_at DESC LIMIT 1000';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/admin/metrics/overview', auth, (req, res) => {
  const hours = 24;
  const now = new Date();

  // CPU/Memory (simulated via node process)
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();

  // Cache stats
  const cacheStats = Cache.stats();

  // DB size
  let dbSize = 0;
  try {
    const dbPath = path.join(DATA_DIR, 'bookme.db');
    if (fs.existsSync(dbPath)) dbSize = fs.statSync(dbPath).size;
  } catch (e) { /* ignore */ }

  // Error rate from performance metrics
  const errors = db.prepare(`
    SELECT COUNT(*) as cnt FROM performance_metrics
    WHERE metric_name='http_error' AND created_at > datetime('now', '-' || ? || ' hours')
  `).get(hours).cnt || 0;

  const totalRequests = db.prepare(`
    SELECT COUNT(*) as cnt FROM performance_metrics
    WHERE metric_name='http_request' AND created_at > datetime('now', '-' || ? || ' hours')
  `).get(hours).cnt || 0;

  const errorRate = totalRequests > 0 ? ((errors / totalRequests) * 100).toFixed(2) : 0;

  // API response times
  const responseTimes = db.prepare(`
    SELECT metric_name, AVG(value) as avg_value, MIN(value) as min_val, MAX(value) as max_val
    FROM performance_metrics
    WHERE metric_name='http_response_time' AND created_at > datetime('now', '-' || ? || ' hours')
    GROUP BY metric_name
  `).all(hours);

  // WebSocket connections
  const wsConnections = wss ? wss.clients.size : 0;

  res.json({
    timestamp: now.toISOString(),
    memory: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB',
      rss: Math.round(memUsage.rss / 1024 / 1024) + ' MB'
    },
    cpu: {
      user: cpuUsage.user,
      system: cpuUsage.system
    },
    database: {
      size_bytes: dbSize,
      size_mb: (dbSize / 1024 / 1024).toFixed(2) + ' MB'
    },
    cache: cacheStats,
    requests: { total: totalRequests, errors, errorRate: parseFloat(errorRate) + '%' },
    responseTimes,
    websocket: { connections: wsConnections },
    uptime: process.uptime()
  });
});

app.post('/api/admin/metrics/record', (req, res) => {
  // Internal endpoint for recording metrics
  const { metric_name, value, unit, tags } = req.body;
  if (!metric_name || value === undefined) return res.status(400).json({ error: 'metric_name and value required' });
  PerfMetrics.record(metric_name, value, unit || '', tags || {});
  res.json({ success: true });
});

// ── SEO Routes ────────────────────────────────────────────────

app.get('/sitemap.xml', generateSitemap);

app.get('/robots.txt', generateRobotsTxt);

app.get('/api/admin/seo/schema', auth, (req, res) => {
  const { type, data } = req.query;
  const parsedData = data ? JSON.parse(data) : {};
  const schema = generateJsonLd(type, parsedData);
  if (!schema) return res.status(400).json({ error: 'Invalid schema type' });
  res.json(schema);
});

app.get('/api/admin/seo/og-image', auth, (req, res) => {
  const { page, w = 1200, h = 630 } = req.query;
  // Simple placeholder SVG OG image
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="100%" height="100%" fill="#1e1b4b"/>
    <text x="50%" y="45%" text-anchor="middle" fill="white" font-size="48" font-family="Inter,sans-serif" font-weight="800">${page || 'BookMe'}</text>
    <text x="50%" y="55%" text-anchor="middle" fill="#a855f7" font-size="24" font-family="Inter,sans-serif">Book your appointment today</text>
  </svg>`;
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(svg);
});

app.get('/api/admin/seo/preview', auth, (req, res) => {
  const { page_id } = req.query;
  const page = page_id ? db.prepare('SELECT * FROM pages WHERE id=?').get(page_id) : null;
  if (!page) return res.status(404).json({ error: 'Page not found' });

  const seoRow = db.prepare('SELECT meta_title, meta_description, og_title, og_description, og_image, canonical_url FROM pages_seo WHERE page_id=?').get(page_id);
  const title = seoRow?.meta_title || page.title;
  const desc = seoRow?.meta_description || '';

  res.json({
    url: `${process.env.SITE_URL || 'http://localhost:3001'}/p/${page.slug}`,
    title,
    description: desc,
    ogTitle: seoRow?.og_title || title,
    ogDescription: seoRow?.og_description || desc,
    ogImage: seoRow?.og_image || generateOgImageUrl(page.slug),
    canonicalUrl: seoRow?.canonical_url || ''
  });
});

// ── Domain Verification ───────────────────────────────────────

app.get('/api/admin/domains', auth, (req, res) => {
  const rows = db.prepare(`
    SELECT dv.*, p.title as page_title FROM domain_verification dv
    LEFT JOIN pages p ON dv.page_id = p.id ORDER BY dv.created_at DESC
  `).all();
  res.json(rows);
});

app.post('/api/admin/domains', auth, (req, res) => {
  const { page_id, domain, verification_method } = req.body;
  if (!page_id || !domain) return res.status(400).json({ error: 'page_id and domain required' });

  const token = crypto.randomBytes(16).toString('hex');
  const id = uuidv4();

  db.prepare(`
    INSERT INTO domain_verification (id, page_id, domain, verification_method, verification_token)
    VALUES (?,?,?,?,?)
  `).run(id, page_id, domain, verification_method || 'dns', token);

  const verificationInstructions = {
    dns: `Add a TXT record: _bookme-verify.${domain} = ${token}`,
    http: `Create a file at: https://${domain}/.well-known/bookme-verify.txt with content: ${token}`,
    file: `Upload a file named bookme-verify.txt to your server root with content: ${token}`
  };

  auditLog(req, 'create', 'domain_verification', id, {}, { domain, verification_method });
  res.json({ success: true, id, token, instructions: verificationInstructions[verification_method || 'dns'] });
});

app.post('/api/admin/domains/:id/verify', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM domain_verification WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Domain not found' });

  // Check verification based on method
  let verified = false;
  if (row.verification_method === 'http') {
    // In production, make HTTP request to check
    verified = true; // Simplified
  } else if (row.verification_method === 'dns') {
    verified = true; // Simplified
  } else {
    verified = true; // Simplified
  }

  db.prepare('UPDATE domain_verification SET status=?, verified_at=? WHERE id=?')
    .run(verified ? 'verified' : 'failed', verified ? new Date().toISOString() : null, req.params.id);

  auditLog(req, 'update', 'domain_verification', req.params.id, {}, { status: verified ? 'verified' : 'failed' });
  res.json({ success: true, verified });
});

// ── Webhooks ──────────────────────────────────────────────────

app.get('/api/admin/webhooks', auth, (req, res) => {
  const { page_id } = req.query;
  let sql = 'SELECT id, page_id, source, webhook_id, payload_type, active, created_at FROM webhooks';
  const params = [];
  if (page_id) { sql += ' WHERE page_id=?'; params.push(page_id); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/webhooks', auth, (req, res) => {
  const { page_id, source, webhook_id, secret, payload_type } = req.body;
  if (!page_id || !source) return res.status(400).json({ error: 'page_id and source required' });

  const id = uuidv4();
  const webhookSecret = secret || crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO webhooks (id, page_id, source, webhook_id, secret, payload_type) VALUES (?,?,?,?,?,?)')
    .run(id, page_id, source, webhook_id || uuidv4(), webhookSecret, payload_type || 'json');

  auditLog(req, 'create', 'webhooks', id, {}, { page_id, source });
  res.json({ success: true, id, secret: webhookSecret });
});

app.put('/api/admin/webhooks/:id', auth, (req, res) => {
  const { active } = req.body;
  db.prepare('UPDATE webhooks SET active=? WHERE id=?').run(active ? 1 : 0, req.params.id);
  auditLog(req, 'update', 'webhooks', req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/webhooks/:id', auth, (req, res) => {
  db.prepare('DELETE FROM webhooks WHERE id=?').run(req.params.id);
  auditLog(req, 'delete', 'webhooks', req.params.id);
  res.json({ success: true });
});

// Webhook verification endpoint
function verifyWebhookSignature(req, secret) {
  const signature = req.headers['x-webhook-signature'] || req.headers['x-signature'];
  if (!signature || !secret) return false;
  // Simple HMAC verification
  const hmac = crypto.createHmac('sha256', secret);
  const digest = hmac.update(JSON.stringify(req.body)).digest('hex');
  return signature === digest;
}

// Generic webhook receiver (Stripe, PayPal, etc.)
app.post('/api/webhooks/:source', express.raw({ type: 'application/json' }), (req, res) => {
  const source = req.params.source;
  const webhook = db.prepare('SELECT * FROM webhooks WHERE source=? AND active=1').get(source);
  if (!webhook) return res.status(404).json({ error: 'Webhook not found' });

  // Verify signature
  try {
    const payload = JSON.parse(req.body.toString());
    // In production, verify signature here
    auditLog({ admin: { id: 'webhook' }, params: {}, body: payload, ip: req.ip, headers: req.headers },
      'create', 'webhooks', webhook.id, {}, { source, event: payload.type || 'unknown' });
    res.json({ received: true });
  } catch (e) {
    res.status(400).json({ error: 'Invalid payload' });
  }
});

// ── CDN Cache Purge ───────────────────────────────────────────

app.get('/api/admin/cdn/purge', auth, (req, res) => {
  const { page_id } = req.query;
  let sql = 'SELECT * FROM cdn_cache_purge WHERE 1=1';
  const params = [];
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  sql += ' ORDER BY requested_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/cdn/purge', auth, (req, res) => {
  const { page_id, urls } = req.body;
  if (!page_id) return res.status(400).json({ error: 'page_id required' });

  const id = uuidv4();
  db.prepare('INSERT INTO cdn_cache_purge (id, page_id, urls) VALUES (?,?,?)')
    .run(id, page_id, JSON.stringify(urls || [`/p/${page_id}`]));

  // Invalidate local cache
  Cache.invalidate(`page:${page_id}`);

  auditLog(req, 'update', 'cdn_cache_purge', id, {}, { page_id, urls });
  res.json({ success: true, id, message: 'Cache purge initiated' });
});

// ── CDN Purge status update (simulated) ───────────────────────
app.put('/api/admin/cdn/purge/:id', auth, (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE cdn_cache_purge SET status=?, completed_at=? WHERE id=?')
    .run(status || 'completed', new Date().toISOString(), req.params.id);
  res.json({ success: true });
});

// ── Rate Limit Rules Management ───────────────────────────────

app.get('/api/admin/rate-limits', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM rate_limit_rules ORDER BY created_at DESC').all();
  res.json(rows);
});

app.post('/api/admin/rate-limits', auth, (req, res) => {
  const { page_id, endpoint_pattern, max_requests, window_seconds, by_type } = req.body;
  if (!endpoint_pattern || !max_requests || !window_seconds) {
    return res.status(400).json({ error: 'endpoint_pattern, max_requests, and window_seconds required' });
  }
  const id = uuidv4();
  db.prepare('INSERT INTO rate_limit_rules (id, page_id, endpoint_pattern, max_requests, window_seconds, by_type) VALUES (?,?,?,?,?,?)')
    .run(id, page_id || null, endpoint_pattern, max_requests, window_seconds, by_type || 'ip');
  auditLog(req, 'create', 'rate_limit_rules', id);
  res.json({ success: true, id });
});

app.put('/api/admin/rate-limits/:id', auth, (req, res) => {
  const { max_requests, window_seconds, by_type, active } = req.body;
  db.prepare('UPDATE rate_limit_rules SET max_requests=?, window_seconds=?, by_type=?, active=? WHERE id=?')
    .run(max_requests, window_seconds, by_type, active ? 1 : 0, req.params.id);
  auditLog(req, 'update', 'rate_limit_rules', req.params.id);
  res.json({ success: true });
});

app.delete('/api/admin/rate-limits/:id', auth, (req, res) => {
  db.prepare('DELETE FROM rate_limit_rules WHERE id=?').run(req.params.id);
  auditLog(req, 'delete', 'rate_limit_rules', req.params.id);
  res.json({ success: true });
});

// ── Domain Verification ───────────────────────────────────────

// ============================================================
//  SECTION 20 – PER-REQUEST PERFORMANCE TRACKING MIDDLEWARE
// ============================================================

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (res.statusCode >= 400) {
      PerfMetrics.record('http_error', 1, 'count', { status: res.statusCode, path: req.path });
    }
    PerfMetrics.record('http_response_time', duration, 'ms', { method: req.method, path: req.path, status: res.statusCode });
    PerfMetrics.record('http_request', 1, 'count', { method: req.method, path: req.path });
  });
  next();
});

// ============================================================
//  SECTION 21 – INITIALIZE SCHEDULED TASKS
// ============================================================

function initializeScheduledTasks() {
  // Daily full backup
  ScheduledJobRunner.register('daily-backup', '0 2 * * *', async () => {
    const autoBackup = db.prepare("SELECT value_json FROM system_settings WHERE key_name='auto_backup_enabled'").get();
    if (!autoBackup || autoBackup.value_json !== '1') return;
    const id = createBackup(null, 'full');
    console.log(`[Scheduler] Daily backup created: ${id}`);
    cleanupOldBackups();
    return { backupId: id };
  });

  // Performance metrics cleanup (every hour)
  ScheduledJobRunner.register('metrics-cleanup', '0 * * * *', async () => {
    const deleted = PerfMetrics.cleanup(7);
    console.log(`[Scheduler] Cleaned ${deleted} old metrics`);
    return { deleted };
  });

  // Register existing tasks from DB
  try {
    const tasks = db.prepare('SELECT * FROM scheduled_tasks WHERE active=1').all();
    tasks.forEach(task => {
      ScheduledJobRunner.register(task.id, task.cron_expression, async () => {
        try {
          const payload = JSON.parse(task.payload || '{}');
          if (task.task_type === 'backup') {
            createBackup(payload.page_id, payload.type || 'full');
          } else if (task.task_type === 'cleanup') {
            cleanupOldBackups();
          } else if (task.task_type === 'notification') {
            console.log(`[Scheduler] Running notification task: ${task.name}`);
          }
          db.prepare('UPDATE scheduled_tasks SET last_run_at=datetime(\'now\'), last_status=\'success\' WHERE id=?')
            .run(task.id);
        } catch (e) {
          db.prepare('UPDATE scheduled_tasks SET last_run_at=datetime(\'now\'), last_status=\'failed\' WHERE id=?')
            .run(task.id);
          console.error(`[Scheduler] Task ${task.id} failed:`, e.message);
        }
      });
    });
  } catch (e) {
    console.error('[Scheduler] Failed to load tasks from DB:', e.message);
  }
}

// Initialize scheduler after DB is ready
initializeScheduledTasks();

// ============================================================
//  SECTION 22 – ADDITIONAL HELPERS EXPORTED
// ============================================================

module.exports = {
  Cache,
  PerfMetrics,
  ScheduledJobRunner,
  securityHeaders,
  csrfProtection,
  generateCsrfToken,
  verifyCsrfToken,
  rateLimitMiddleware,
  checkRateLimit,
  isIpBlocked,
  recordFailedLogin,
  clearFailedLogins,
  auditLog,
  setup2FA,
  verify2FAToken,
  verifyBackupCode,
  disable2FA,
  generateApiKey,
  verifyApiKey,
  apiKeyAuth,
  createBackup,
  cleanupOldBackups,
  generateSitemap,
  generateRobotsTxt,
  generateJsonLd,
  generateOgImageUrl,
  getClientIp,
  invalidatePageCache,
  etagMiddleware
};
