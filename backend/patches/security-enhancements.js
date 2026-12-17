// ============================================================================
//  BOOKME-LANDING BACKEND  –  Security Enhancements Patch
//  Loaded via require() from server.js
//  Variables in scope: app, db, uuidv4, auth, audit
//
//  Usage in server.js:
//    const sec = require('./patches/security-enhancements.js');
//    db.exec(sec.schema);
//    sec.seed(db);
//    sec.init(app, db, auth, audit, uuidv4);
//
//  Export shape: { schema, seed, init, enhancedAuth, securityChallenge,
//    deviceFingerprint, logSecurityEvent, calculateThreatLevel,
//    getLocationFromIP, generateChallenge, verifyChallenge,
//    sendSecurityNotification, applySecurityHeaders, applyDynamicCORS,
//    applyRequestLogging, applyRouteSecurityAudit }
// ============================================================================

'use strict';

const crypto = require('crypto');
const http = require('http');
const { v4: uuidv4 } = require('uuid');

// ────────────────────────────────────────────────────────────────────────────
//  SECTION 1 – DATABASE SCHEMA
// ────────────────────────────────────────────────────────────────────────────

const SECURITY_SCHEMA = `
-- Security settings (key-value store for all configurable security parameters)
CREATE TABLE IF NOT EXISTS security_settings (
  id         TEXT PRIMARY KEY,
  key        TEXT UNIQUE NOT NULL,
  value      TEXT DEFAULT '',
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Security events log
CREATE TABLE IF NOT EXISTS security_events (
  id           TEXT PRIMARY KEY,
  event_type   TEXT NOT NULL,
  severity     TEXT DEFAULT 'info',
  source       TEXT,
  ip_address   TEXT,
  user_agent   TEXT,
  details      TEXT DEFAULT '{}',
  action_taken TEXT,
  resolved     INTEGER DEFAULT 0,
  resolved_by  TEXT,
  resolved_at  TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sec_events_type ON security_events(event_type);
CREATE INDEX IF NOT EXISTS idx_sec_events_ip ON security_events(ip_address);
CREATE INDEX IF NOT EXISTS idx_sec_events_created ON security_events(created_at);

-- Login history
CREATE TABLE IF NOT EXISTS login_history (
  id                TEXT PRIMARY KEY,
  admin_id          TEXT,
  email             TEXT,
  ip_address        TEXT,
  user_agent        TEXT,
  action            TEXT NOT NULL,
  success           INTEGER DEFAULT 0,
  failure_reason    TEXT,
  two_factor_used   INTEGER DEFAULT 0,
  device_fingerprint TEXT,
  location          TEXT,
  created_at        TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_history_admin ON login_history(admin_id);
CREATE INDEX IF NOT EXISTS idx_login_history_ip ON login_history(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_history_created ON login_history(created_at);

-- Device trust records
CREATE TABLE IF NOT EXISTS device_trust (
  id                 TEXT PRIMARY KEY,
  admin_id           TEXT NOT NULL,
  device_fingerprint TEXT NOT NULL,
  device_name        TEXT,
  user_agent         TEXT,
  ip_address         TEXT,
  first_seen         TEXT DEFAULT (datetime('now')),
  last_seen          TEXT DEFAULT (datetime('now')),
  trusted            INTEGER DEFAULT 0,
  trust_token        TEXT,
  UNIQUE(admin_id, device_fingerprint)
);
CREATE INDEX IF NOT EXISTS idx_device_trust_admin ON device_trust(admin_id);

-- Security challenges (captcha-like, no external dependency)
CREATE TABLE IF NOT EXISTS security_challenges (
  id            TEXT PRIMARY KEY,
  admin_id      TEXT,
  challenge_type TEXT NOT NULL,
  challenge_data TEXT DEFAULT '{}',
  answer        TEXT,
  expires_at    TEXT,
  attempts      INTEGER DEFAULT 0,
  max_attempts  INTEGER DEFAULT 3,
  resolved      INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Allowed origins for CORS management
CREATE TABLE IF NOT EXISTS allowed_origins (
  id         TEXT PRIMARY KEY,
  origin     TEXT NOT NULL,
  description TEXT DEFAULT '',
  active     INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Security notifications
CREATE TABLE IF NOT EXISTS security_notifications (
  id         TEXT PRIMARY KEY,
  admin_id   TEXT,
  type       TEXT NOT NULL,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  channel    TEXT DEFAULT 'email',
  sent_at    TEXT,
  read_at    TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_sec_notif_admin ON security_notifications(admin_id);
`;

// ────────────────────────────────────────────────────────────────────────────
//  SECTION 2 – SEED DEFAULTS
// ────────────────────────────────────────────────────────────────────────────

function seed(db) {
  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO security_settings (key, value) VALUES (?, ?)'
  );

  const settings = [
    ['max_login_attempts',        '5'],
    ['lockout_duration',          '30'],
    ['session_timeout',           '1440'],
    ['password_min_length',       '8'],
    ['password_require_uppercase', '1'],
    ['password_require_number',   '1'],
    ['password_require_special',  '0'],
    ['password_max_age_days',     '90'],
    ['password_prevent_reuse',    '5'],
    ['enable_captcha',            '0'],
    ['captcha_site_key',          ''],
    ['captcha_secret_key',        ''],
    ['enable_device_trust',       '1'],
    ['block_suspicious_ips',      '1'],
    ['max_failed_ips',            '20'],
    ['notify_on_new_login',       '1'],
    ['notify_on_failed_login',    '1'],
    ['notify_on_password_change', '1'],
  ];

  for (const [key, value] of settings) {
    try { insertSetting.run(key, value); } catch (e) { /* ignore */ }
  }

  // Seed default allowed origins
  const insertOrigin = db.prepare(
    'INSERT OR IGNORE INTO allowed_origins (id, origin, description, active) VALUES (?, ?, ?, ?)'
  );
  const origins = [
    [uuidv4(), 'http://localhost:3000', 'Development frontend', 1],
    [uuidv4(), 'http://localhost:5173', 'Vite dev server', 1],
    [uuidv4(), 'https://bookme.local', 'Production frontend', 1],
  ];
  for (const [id, origin, desc, active] of origins) {
    try { insertOrigin.run(id, origin, desc, active); } catch (e) { /* ignore */ }
  }
}

// ────────────────────────────────────────────────────────────────────────────
//  SECTION 3 – HELPER FUNCTIONS
// ────────────────────────────────────────────────────────────────────────────

/**
 * Compute a stable device fingerprint from request properties.
 */
function getDeviceFingerprint(req) {
  const ua = req.headers['user-agent'] || '';
  const lang = req.headers['accept-language'] || '';
  const ip = req.ip || (req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown';
  const raw = `${ua}|${lang}|${ip}`;
  return crypto.createHash('sha256').update(raw).digest('hex').substring(0, 32);
}

/**
 * Get a best-effort location string from an IP address.
 * Results are cached in-memory to avoid rate-limiting the free API.
 */
const geoCache = new Map();

async function getLocationFromIP(ip) {
  if (!ip || ip === 'unknown' || ip === '127.0.0.1' || ip.startsWith('::')) {
    return 'Localhost';
  }

  if (geoCache.has(ip)) {
    return geoCache.get(ip);
  }

  try {
    const result = await new Promise((resolve) => {
      const req = http.get(
        { host: 'ip-api.com', path: `/json/${ip}?fields=status,country,regionName,city`, timeout: 3000 },
        (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => {
            try { resolve(JSON.parse(data)); } catch { resolve(null); }
          });
        }
      );
      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });
    });

    if (result && result.status === 'success') {
      const loc = `${result.city || ''}, ${result.regionName || ''}, ${result.country || ''}`.trim();
      geoCache.set(ip, loc);
      return loc;
    }
  } catch (_) { /* fall through */ }

  geoCache.set(ip, 'Unknown');
  return 'Unknown';
}

/**
 * Analyze recent security events and return a threat level string.
 */
function calculateThreatLevel(events) {
  if (!events || events.length === 0) return 'low';

  let critical = 0, high = 0, medium = 0, info = 0;
  const recent = events.filter(e => {
    const age = Date.now() - new Date(e.created_at).getTime();
    return age < 24 * 60 * 60 * 1000; // last 24h
  });

  for (const e of recent) {
    switch (e.severity) {
      case 'critical': critical++; break;
      case 'high':     high++;     break;
      case 'medium':   medium++;   break;
      default:         info++;     break;
    }
  }

  if (critical > 0)   return 'critical';
  if (high >= 3)       return 'high';
  if (high >= 1 || medium >= 5) return 'high';
  if (medium >= 2)     return 'medium';
  return 'low';
}

/**
 * Generate a security challenge of the given type.
 */
function generateChallenge(type) {
  let question = '';
  let answer = '';

  switch (type) {
    case 'math': {
      const a = Math.floor(Math.random() * 20) + 1;
      const b = Math.floor(Math.random() * 20) + 1;
      const ops = ['+', '-', '*'];
      const op = ops[Math.floor(Math.random() * ops.length)];
      question = `What is ${a} ${op} ${b}?`;
      switch (op) {
        case '+': answer = String(a + b); break;
        case '-': answer = String(a - b); break;
        case '*': answer = String(a * b); break;
      }
      break;
    }
    case 'sequence': {
      const start = Math.floor(Math.random() * 5) + 1;
      const step = Math.floor(Math.random() * 3) + 2;
      const terms = [start, start + step, start + step * 2];
      question = `What comes next? ${terms.join(', ')}`;
      answer = String(start + step * 3);
      break;
    }
    case 'pattern': {
      const words = ['apple', 'banana', 'cherry', 'dragonfruit'];
      const pick = () => words[Math.floor(Math.random() * words.length)];
      const w1 = pick(), w2 = pick(), w3 = pick();
      question = `What word starts with the same letter as: ${w1}, ${w2}, ${w3}? (first letter)`;
      const first = w1.charAt(0).toUpperCase();
      answer = first;
      break;
    }
    default:
      question = 'What is 2 + 2?';
      answer = '4';
  }

  return {
    challenge_id: uuidv4(),
    challenge_type: type,
    question,
    answer,
    expires_at: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    max_attempts: 3,
  };
}

/**
 * Verify a challenge answer.
 */
function verifyChallenge(challengeId, answer) {
  const row = db.prepare('SELECT * FROM security_challenges WHERE id = ?').get(challengeId);
  if (!row) return { valid: false, reason: 'Challenge not found' };
  if (row.resolved) return { valid: false, reason: 'Challenge already used' };
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return { valid: false, reason: 'Challenge expired' };
  }
  if (row.attempts >= row.max_attempts) {
    return { valid: false, reason: 'Too many attempts' };
  }

  const attempts = row.attempts + 1;
  db.prepare('UPDATE security_challenges SET attempts = ? WHERE id = ?').run(attempts, challengeId);

  if (answer === row.answer) {
    db.prepare('UPDATE security_challenges SET resolved = 1 WHERE id = ?').run(challengeId);
    return { valid: true };
  }

  return { valid: false, reason: 'Incorrect answer' };
}

/**
 * Enhanced security event logger that also sends notifications.
 */
async function logSecurityEvent(eventType, adminId, details, severity) {
  const _severity = severity || 'info';
  const _adminId = adminId || null;

  try {
    const ip = arguments.length > 3 ? '' : '';
    db.prepare(
      `INSERT INTO security_events (id, event_type, severity, ip_address, user_agent, details, source)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      uuidv4(),
      eventType,
      _severity,
      '',
      '',
      JSON.stringify(details || {}),
      'security-enhancements'
    );
  } catch (e) { /* ignore */ }

  // Also store in login_history for relevant events
  if (['login_success', 'login_failed', 'login_locked'].includes(eventType)) {
    try {
      db.prepare(
        `INSERT INTO login_history (id, admin_id, email, ip_address, user_agent, action, success, failure_reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        uuidv4(),
        _adminId,
        details?.email || null,
        details?.ip_address || '',
        details?.user_agent || '',
        eventType,
        eventType === 'login_success' ? 1 : 0,
        eventType === 'login_failed' ? (details?.reason || 'Invalid credentials') : null
      );
    } catch (e) { /* ignore */ }
  }

  // Fire-and-forget notification triggers
  triggerSecurityNotifications(eventType, _adminId, details, _severity);
}

/**
 * Trigger in-app and email notifications for specific security events.
 */
async function triggerSecurityNotifications(eventType, adminId, details, severity) {
  let notificationType = null;
  let title = '';
  let message = '';
  let channel = 'email';

  switch (eventType) {
    case 'new_device_login':
      notificationType = 'new_device';
      title = 'New device login detected';
      message = `A login from a new device was detected for your account. IP: ${details?.ip_address || 'unknown'}`;
      break;
    case 'failed_login_burst':
      notificationType = 'failed_login';
      title = 'Multiple failed login attempts';
      message = `More than 3 failed login attempts detected from IP ${details?.ip_address || 'unknown'}`;
      break;
    case 'password_changed':
      notificationType = 'password_change';
      title = 'Password was changed';
      message = 'Your account password was recently changed. If this was not you, please secure your account immediately.';
      break;
    case 'account_lockout':
      notificationType = 'account_lockout';
      title = 'Account temporarily locked';
      message = `Your account has been locked due to too many failed login attempts. IP: ${details?.ip_address || 'unknown'}`;
      channel = 'email';
      break;
    case 'bulk_data_export':
      notificationType = 'bulk_export';
      title = 'Bulk data export performed';
      message = `A bulk export of data was initiated by ${details?.initiated_by || 'an administrator'}.`;
      break;
    case 'two_factor_disabled':
      notificationType = '2fa_disabled';
      title = 'Two-factor authentication disabled';
      message = '2FA was disabled on your account. If this was not you, please re-enable it immediately.';
      break;
    default:
      return;
  }

  // Only send notifications for warning and above unless specifically configured
  const notifLevels = { info: 0, low: 0, medium: 1, high: 2, critical: 3 };
  if ((notifLevels[severity] || 0) < 1 && !['new_device_login', 'two_factor_disabled', 'bulk_data_export'].includes(eventType)) {
    return;
  }

  if (!adminId) return;

  try {
    const id = uuidv4();
    db.prepare(
      `INSERT INTO security_notifications (id, admin_id, type, title, message, channel, sent_at)
       VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
    ).run(id, adminId, notificationType, title, message, channel);

    // Send email if SMTP is configured
    const SMTP_HOST = process.env.SMTP_HOST;
    if (SMTP_HOST) {
      const nodemailer = require('nodemailer');
      const admin = db.prepare('SELECT email, name FROM admins WHERE id = ?').get(adminId);
      if (admin && admin.email) {
        const transporter = nodemailer.createTransport({
          host: SMTP_HOST,
          port: +(process.env.SMTP_PORT || 587),
          secure: +(process.env.SMTP_PORT || 587) === 465,
          auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
        });
        transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: admin.email,
          subject: `[BookMe Security] ${title}`,
          text: `${message}\n\nTimestamp: ${new Date().toISOString()}`,
        }).catch(() => {});
      }
    }
  } catch (e) { /* ignore notification errors */ }
}

/**
 * Retrieve a security setting value by key.
 */
function getSecuritySetting(key) {
  try {
    const row = db.prepare('SELECT value FROM security_settings WHERE key = ?').get(key);
    return row ? row.value : null;
  } catch (e) {
    return null;
  }
}

/**
 * Update one or more security settings in bulk.
 */
function updateSecuritySettings(updates) {
  const keys = Object.keys(updates);
  if (keys.length === 0) return;

  const upsert = db.prepare(
    'INSERT OR REPLACE INTO security_settings (key, value, updated_at) VALUES (?, ?, datetime(\'now\'))'
  );
  for (const key of keys) {
    try { upsert.run(key, String(updates[key])); } catch (e) { /* ignore */ }
  }
}

// ────────────────────────────────────────────────────────────────────────────
//  SECTION 4 – MIDDLEWARE FUNCTIONS
// ────────────────────────────────────────────────────────────────────────────

/**
 * enhancedAuth – upgraded auth middleware.
 * Adds IP block check, device trust, JWT verification, login logging,
 * device last_seen update, and session timeout check.
 */
function enhancedAuth(req, res, next) {
  const clientIp =
    (req.headers && (req.headers['x-forwarded-for'] || '').split(',')[0]?.trim()) ||
    req.ip ||
    'unknown';

  // 1. Check IP block
  try {
    const ipBlock = db.prepare(
      'SELECT * FROM ip_blocks WHERE ip_address = ? AND (permanent = 1 OR blocked_until > datetime(\'now\'))'
    ).get(clientIp);
    if (ipBlock) {
      logSecurityEvent('blocked_access_attempt', null, { ip: clientIp, reason: ipBlock.reason }, 'warning');
      return res.status(403).json({ error: 'Access denied. Your IP has been blocked.' });
    }
  } catch (e) { /* table may not exist */ }

  // 2. Check device trust if enabled
  const deviceTrustEnabled = getSecuritySetting('enable_device_trust');
  let deviceTrusted = true;
  let fingerprint = null;
  try {
    fingerprint = getDeviceFingerprint(req);
    if (deviceTrustEnabled && deviceTrustEnabled !== '0') {
      const dev = db.prepare(
        'SELECT * FROM device_trust WHERE admin_id = ? AND device_fingerprint = ?'
      ).get(req.admin?.id, fingerprint);
      deviceTrusted = !!(dev && dev.trusted);
    }
  } catch (e) { /* ignore */ }

  // 3. Verify JWT token (relies on parent auth middleware having already set req.admin)
  if (!req.admin) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  // 4. Log login attempt
  try {
    logSecurityEvent('authenticated_request', req.admin.id, {
      ip: clientIp,
      path: req.path,
      method: req.method,
    }, 'info');
  } catch (e) { /* ignore */ }

  // 5. Update device last_seen
  if (fingerprint && req.admin?.id) {
    try {
      const now = new Date().toISOString();
      const existing = db.prepare(
        'SELECT id FROM device_trust WHERE admin_id = ? AND device_fingerprint = ?'
      ).get(req.admin.id, fingerprint);
      if (existing) {
        db.prepare(
          'UPDATE device_trust SET last_seen = ?, ip_address = ?, user_agent = ? WHERE admin_id = ? AND device_fingerprint = ?'
        ).run(now, clientIp, req.headers['user-agent'] || '', req.admin.id, fingerprint);
      }
    } catch (e) { /* ignore */ }
  }

  // 6. Check session timeout
  const sessionTimeoutMin = parseInt(getSecuritySetting('session_timeout') || '1440', 10);
  const sessionAgeMin = 0;
  if (sessionTimeoutMin > 0 && req.user?.iat) {
    const ageMin = (Date.now() / 1000 - req.user.iat) / 60;
    if (ageMin > sessionTimeoutMin) {
      return res.status(401).json({ error: 'Session expired. Please log in again.' });
    }
  }

  // Attach security context to request
  req.security = {
    ip: clientIp,
    deviceTrusted,
    deviceFingerprint: fingerprint,
    sessionAge: sessionAgeMin,
  };

  next();
}

/**
 * securityChallenge – middleware that requires a challenge when login
 * attempts exceed the configured threshold.
 */
function securityChallenge(req, res, next) {
  const clientIp =
    (req.headers && (req.headers['x-forwarded-for'] || '').split(',')[0]?.trim()) ||
    req.ip ||
    'unknown';
  const maxAttempts = parseInt(getSecuritySetting('max_login_attempts') || '5', 10);

  try {
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const row = db.prepare(
      'SELECT COUNT(*) as count FROM login_history WHERE ip_address = ? AND success = 0 AND created_at > ?'
    ).get(clientIp, since);
    if (row.count >= maxAttempts) {
      // Generate a challenge
      const types = ['math', 'sequence', 'pattern'];
      const type = types[Math.floor(Math.random() * types.length)];
      const challenge = generateChallenge(type);

      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO security_challenges (id, challenge_type, challenge_data, answer, expires_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(challenge.challenge_id, type, JSON.stringify(challenge), challenge.answer, challenge.expires_at);

      return res.status(429).json({
        error: 'Too many failed attempts. Please complete the challenge.',
        challenge_required: true,
        challenge: {
          challenge_id: challenge.challenge_id,
          challenge_type: type,
          question: challenge.question,
        },
      });
    }
  } catch (e) { /* ignore */ }

  next();
}

/**
 * deviceFingerprint – extract/create a stable device fingerprint for the request.
 */
function getDeviceFingerprintMiddleware(req, res, next) {
  req.deviceFingerprint = getDeviceFingerprint(req);
  next();
}

/**
 * applySecurityHeaders – add enhanced security headers to all responses.
 */
function applySecurityHeaders() {
  app.use((req, res, next) => {
    res.removeHeader('X-Powered-By');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

    // COOP / COEP for cross-origin isolation
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

    // Dynamic CSP – nonce support for inline scripts
    const nonce = crypto.randomBytes(16).toString('base64');
    res.locals = res.locals || {};
    res.locals.cspNonce = nonce;

    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' wss:; frame-ancestors 'none';`
    );

    // Server-Timing header in non-production for debugging
    if (process.env.NODE_ENV !== 'production') {
      res.setHeader('Server-Timing', 'app;dur=0.1, db;dur=0.2');
    }

    // HSTS in production
    if (process.env.NODE_ENV === 'production' || req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
    }

    next();
  });
}

/**
 * applyDynamicCORS – configure CORS from allowed_origins table.
 * Falls back to localhost/development origins and environment-based defaults.
 */
function applyDynamicCORS() {
  const cors = require('cors');

  function loadAllowedOrigins() {
    try {
      const rows = db.prepare('SELECT origin FROM allowed_origins WHERE active = 1').all();
      return rows.map(r => r.origin);
    } catch (e) {
      return [];
    }
  }

  const isDev = process.env.NODE_ENV !== 'production';
  const devOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:5173',
    'http://localhost:8080',
    'http://127.0.0.1:3000',
  ];

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (!origin) return next();

    let allowed = loadAllowedOrigins();

    // Always allow localhost in development
    if (isDev) {
      allowed = allowed.concat(devOrigins);
    }

    const isAllowed = allowed.includes(origin);
    if (isAllowed) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-CSRF-Token, X-Requested-With');
      res.setHeader('Access-Control-Max-Age', '86400');
    } else if (isDev) {
      // Permissive in dev
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    }

    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }

    next();
  });
}

/**
 * applyRequestLogging – middleware that logs every /api/ request to
 * security_events for audit purposes. Exposes GET /api/security/requests.
 */
function applyRequestLogging() {
  app.use('/api/', (req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
      try {
        const clientIp =
          (req.headers && (req.headers['x-forwarded-for'] || '').split(',')[0]?.trim()) ||
          req.ip ||
          'unknown';

        db.prepare(
          `INSERT INTO security_events (id, event_type, severity, source, ip_address, user_agent, details, action_taken)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          uuidv4(),
          'api_request',
          res.statusCode >= 400 ? 'warning' : 'info',
          'request-logger',
          clientIp,
          req.headers['user-agent'] || '',
          JSON.stringify({
            method: req.method,
            path: req.path,
            status: res.statusCode,
            duration_ms: Date.now() - start,
            admin_id: req.admin?.id || null,
          }),
          null
        );
      } catch (e) { /* ignore */ }
    });

    next();
  });

  // GET /api/security/requests – paginated request log
  app.get('/api/security/requests', auth, (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 50;
      const offset = (page - 1) * limit;
      const eventType = req.query.event_type;

      let sql = 'SELECT * FROM security_events WHERE event_type = ? OR event_type = \'api_request\'';
      const params = ['api_request'];
      if (eventType && eventType !== 'api_request') {
        sql = 'SELECT * FROM security_events WHERE event_type = ?';
        params.length = 0;
        params.push(eventType);
      }

      sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(limit, offset);

      const rows = db.prepare(sql).all(...params);
      res.json({ requests: rows, page, limit });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve request log' });
    }
  });
}

/**
 * applyRouteSecurityAudit – monitor sensitive routes for admin actions,
 * sensitive data access, bulk operations, and failed authorization attempts.
 */
function applyRouteSecurityAudit() {
  const SENSITIVE_PATHS = [
    '/api/payments', '/api/submissions', '/api/admins',
    '/api/pages', '/api/bookings', '/api/export',
    '/api/gdpr', '/api/settings',
  ];
  const BULK_PATHS = ['/api/export', '/api/gdpr/data-export'];

  app.use('/api/', (req, res, next) => {
    const isSensitive = SENSITIVE_PATHS.some(p => req.path.startsWith(p));
    const isBulk = BULK_PATHS.some(p => req.path.startsWith(p));
    const isMutation = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method);

    if (!isSensitive && !isBulk) return next();

    const eventType = isBulk
      ? 'bulk_operation'
      : isMutation
        ? 'admin_action'
        : 'sensitive_data_access';

    const severity = isBulk ? 'high' : isMutation ? 'medium' : 'info';

    res.on('finish', () => {
      try {
        const clientIp =
          (req.headers && (req.headers['x-forwarded-for'] || '').split(',')[0]?.trim()) ||
          req.ip ||
          'unknown';

        if (res.statusCode === 401 || res.statusCode === 403) {
          db.prepare(
            `INSERT INTO security_events (id, event_type, severity, source, ip_address, user_agent, details)
             VALUES (?, ?, 'high', ?, ?, ?, ?)`
          ).run(
            uuidv4(),
            'failed_authorization',
            'route-audit',
            clientIp,
            req.headers['user-agent'] || '',
            JSON.stringify({
              method: req.method,
              path: req.path,
              status: res.statusCode,
              admin_id: req.admin?.id || null,
            })
          );
        } else {
          db.prepare(
            `INSERT INTO security_events (id, event_type, severity, source, ip_address, user_agent, details)
             VALUES (?, ?, ?, ?, ?, ?, ?)`
          ).run(
            uuidv4(),
            eventType,
            severity,
            'route-audit',
            clientIp,
            req.headers['user-agent'] || '',
            JSON.stringify({
              method: req.method,
              path: req.path,
              status: res.statusCode,
              admin_id: req.admin?.id || null,
            })
          );
        }
      } catch (e) { /* ignore */ }
    });

    next();
  });
}

// ────────────────────────────────────────────────────────────────────────────
//  SECTION 5 – API ROUTES
// ────────────────────────────────────────────────────────────────────────────

function init(app, _app, db, auth, audit, uuidv4) {

  // ── 5.1 Security Settings ─────────────────────────────────────────────

  // GET /api/security/settings – all key-value pairs
  app.get('/api/security/settings', auth, (req, res) => {
    try {
      const rows = db.prepare('SELECT key, value, updated_at FROM security_settings').all();
      const obj = {};
      for (const r of rows) obj[r.key] = r.value;
      res.json(obj);
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve settings' });
    }
  });

  // PUT /api/security/settings – bulk update
  app.put('/api/security/settings', auth, (req, res) => {
    try {
      updateSecuritySettings(req.body || {});
      audit(req, 'security_settings_update', { keys: Object.keys(req.body || {}) });
      res.json({ message: 'Security settings updated' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to update settings' });
    }
  });

  // GET /api/security/settings/:key – single setting
  app.get('/api/security/settings/:key', auth, (req, res) => {
    try {
      const val = getSecuritySetting(req.params.key);
      if (val === null) return res.status(404).json({ error: 'Setting not found' });
      res.json({ key: req.params.key, value: val });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve setting' });
    }
  });

  // ── 5.2 Login History ──────────────────────────────────────────────────

  // GET /api/security/login-history
  app.get('/api/security/login-history', auth, (req, res) => {
    try {
      const { admin_id, success, date_from, date_to, limit = '100', offset = '0' } = req.query;
      let sql = 'SELECT * FROM login_history WHERE 1=1';
      const params = [];
      if (admin_id) { sql += ' AND admin_id = ?'; params.push(admin_id); }
      if (success !== undefined) { sql += ' AND success = ?'; params.push(success === 'true' ? 1 : 0); }
      if (date_from) { sql += ' AND created_at >= ?'; params.push(date_from); }
      if (date_to) { sql += ' AND created_at <= ?'; params.push(date_to); }
      sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));
      const rows = db.prepare(sql).all(...params);
      res.json({ entries: rows });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve login history' });
    }
  });

  // GET /api/security/login-history/:id
  app.get('/api/security/login-history/:id', auth, (req, res) => {
    try {
      const row = db.prepare('SELECT * FROM login_history WHERE id = ?').get(req.params.id);
      if (!row) return res.status(404).json({ error: 'Not found' });
      res.json(row);
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve entry' });
    }
  });

  // GET /api/security/login-history/summary
  app.get('/api/security/login-history/summary', auth, (req, res) => {
    try {
      const total = db.prepare('SELECT COUNT(*) as c FROM login_history').get().c;
      const successful = db.prepare('SELECT COUNT(*) as c FROM login_history WHERE success = 1').get().c;
      const failed = db.prepare('SELECT COUNT(*) as c FROM login_history WHERE success = 0').get().c;
      const uniqueIps = db.prepare('SELECT COUNT(DISTINCT ip_address) as c FROM login_history').get().c;

      const today = new Date().toISOString().split('T')[0];
      const todayCount = db.prepare(
        'SELECT COUNT(*) as c FROM login_history WHERE date(created_at) = ?'
      ).get(today).c;

      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
      const thisWeek = db.prepare(
        'SELECT COUNT(*) as c FROM login_history WHERE created_at >= ?'
      ).get(weekAgo).c;

      const uniqueDevices = 0; // device_fingerprint tracking populated via enhancedAuth
      const twoFaCount = db.prepare(
        'SELECT COUNT(*) as c FROM login_history WHERE two_factor_used = 1'
      ).get().c;
      const twoFaRate = successful > 0 ? ((twoFaCount / successful) * 100).toFixed(1) : '0.0';

      res.json({
        total_logins: total,
        successful,
        failed,
        unique_ips: uniqueIps,
        unique_devices: uniqueDevices,
        two_fa_adoption_rate: parseFloat(twoFaRate),
        today_logins: todayCount,
        this_week_logins: thisWeek,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to compute summary' });
    }
  });

  // ── 5.3 Device Trust ───────────────────────────────────────────────────

  // GET /api/security/devices
  app.get('/api/security/devices', auth, (req, res) => {
    try {
      const rows = db.prepare(
        'SELECT * FROM device_trust WHERE admin_id = ? ORDER BY last_seen DESC'
      ).all(req.admin.id);
      // Mask trust tokens
      const safe = rows.map(r => ({ ...r, trust_token: r.trust_token ? '***' : null }));
      res.json({ devices: safe });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve devices' });
    }
  });

  // POST /api/security/devices/trust
  app.post('/api/security/devices/trust', auth, (req, res) => {
    try {
      const fingerprint = req.body?.device_fingerprint || getDeviceFingerprint(req);
      const ua = req.headers['user-agent'] || 'unknown';
      const ip = req.ip || (req.headers['x-forwarded-for'] || '').split(',')[0] || 'unknown';
      const token = crypto.randomBytes(24).toString('hex');
      const now = new Date().toISOString();

      const existing = db.prepare(
        'SELECT id FROM device_trust WHERE admin_id = ? AND device_fingerprint = ?'
      ).get(req.admin.id, fingerprint);

      if (existing) {
        db.prepare(
          'UPDATE device_trust SET trusted = 1, trust_token = ?, last_seen = ? WHERE admin_id = ? AND device_fingerprint = ?'
        ).run(token, now, req.admin.id, fingerprint);
      } else {
        db.prepare(
          `INSERT INTO device_trust (id, admin_id, device_fingerprint, device_name, user_agent, ip_address, trusted, trust_token)
           VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
        ).run(uuidv4(), req.admin.id, fingerprint, ua.substring(0, 120), ua, ip, token);
      }

      logSecurityEvent('device_trusted', req.admin.id, { device_fingerprint: fingerprint }, 'info');
      audit(req, 'device_trust', { fingerprint });

      res.json({ success: true, device_fingerprint: fingerprint, trusted: true, trust_token: token });
    } catch (e) {
      res.status(500).json({ error: 'Failed to trust device' });
    }
  });

  // POST /api/security/devices/:id/trust
  app.post('/api/security/devices/:id/trust', auth, (req, res) => {
    try {
      const dev = db.prepare('SELECT * FROM device_trust WHERE id = ? AND admin_id = ?').get(
        req.params.id, req.admin.id
      );
      if (!dev) return res.status(404).json({ error: 'Device not found' });
      const token = crypto.randomBytes(24).toString('hex');
      db.prepare('UPDATE device_trust SET trusted = 1, trust_token = ? WHERE id = ?').run(token, dev.id);
      audit(req, 'device_trust', { device_id: dev.id });
      res.json({ success: true, trusted: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to trust device' });
    }
  });

  // DELETE /api/security/devices/:id
  app.delete('/api/security/devices/:id', auth, (req, res) => {
    try {
      db.prepare('DELETE FROM device_trust WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
      audit(req, 'device_untrust', { device_id: req.params.id });
      res.json({ success: true, message: 'Device untrusted' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to untrust device' });
    }
  });

  // POST /api/security/devices/verify
  app.post('/api/security/devices/verify', auth, (req, res) => {
    try {
      const fingerprint = req.body?.device_fingerprint || getDeviceFingerprint(req);
      const dev = db.prepare(
        'SELECT * FROM device_trust WHERE admin_id = ? AND device_fingerprint = ?'
      ).get(req.admin.id, fingerprint);
      res.json({ trusted: !!(dev && dev.trusted), device: dev || null });
    } catch (e) {
      res.status(500).json({ error: 'Failed to verify device' });
    }
  });

  // ── 5.4 Security Challenges ────────────────────────────────────────────

  // POST /api/security/challenge
  app.post('/api/security/challenge', (req, res) => {
    try {
      const type = req.body?.challenge_type || 'math';
      const challenge = generateChallenge(type);

      db.prepare(
        `INSERT INTO security_challenges (id, challenge_type, challenge_data, answer, expires_at)
         VALUES (?, ?, ?, ?, ?)`
      ).run(challenge.challenge_id, type, JSON.stringify(challenge), challenge.answer, challenge.expires_at);

      res.json({
        challenge_id: challenge.challenge_id,
        challenge_type: type,
        question: challenge.question,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to generate challenge' });
    }
  });

  // POST /api/security/challenge/verify
  app.post('/api/security/challenge/verify', (req, res) => {
    try {
      const { challenge_id, answer } = req.body;
      if (!challenge_id || answer === undefined) {
        return res.status(400).json({ error: 'challenge_id and answer are required' });
      }
      const result = verifyChallenge(challenge_id, String(answer));
      if (result.valid) {
        return res.json({ valid: true, message: 'Challenge solved' });
      }
      res.status(400).json({ valid: false, reason: result.reason });
    } catch (e) {
      res.status(500).json({ error: 'Verification failed' });
    }
  });

  // ── 5.5 Allowed Origins (CORS management) ─────────────────────────────

  // GET /api/security/origins
  app.get('/api/security/origins', auth, (req, res) => {
    try {
      const rows = db.prepare('SELECT * FROM allowed_origins ORDER BY created_at DESC').all();
      res.json({ origins: rows });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve origins' });
    }
  });

  // POST /api/security/origins
  app.post('/api/security/origins', auth, (req, res) => {
    try {
      const { origin, description } = req.body;
      if (!origin) return res.status(400).json({ error: 'Origin URL is required' });
      const id = uuidv4();
      db.prepare(
        'INSERT INTO allowed_origins (id, origin, description) VALUES (?, ?, ?)'
      ).run(id, origin, description || '');
      audit(req, 'origin_added', { origin });
      res.status(201).json({ id, origin, description });
    } catch (e) {
      res.status(500).json({ error: 'Failed to add origin' });
    }
  });

  // DELETE /api/security/origins/:id
  app.delete('/api/security/origins/:id', auth, (req, res) => {
    try {
      db.prepare('DELETE FROM allowed_origins WHERE id = ?').run(req.params.id);
      audit(req, 'origin_removed', { origin_id: req.params.id });
      res.json({ success: true, message: 'Origin removed' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to remove origin' });
    }
  });

  // ── 5.6 Security Notifications ───────────────────────────────────────

  // GET /api/security/notifications
  app.get('/api/security/notifications', auth, (req, res) => {
    try {
      const rows = db.prepare(
        'SELECT * FROM security_notifications WHERE admin_id = ? ORDER BY created_at DESC LIMIT 100'
      ).all(req.admin.id);
      res.json({ notifications: rows });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve notifications' });
    }
  });

  // POST /api/security/notifications – internal use
  app.post('/api/security/notifications', auth, (req, res) => {
    try {
      const { type, title, message, channel = 'email' } = req.body;
      const id = uuidv4();
      db.prepare(
        'INSERT INTO security_notifications (id, admin_id, type, title, message, channel) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, req.admin.id, type, title, message, channel);
      res.status(201).json({ id });
    } catch (e) {
      res.status(500).json({ error: 'Failed to create notification' });
    }
  });

  // PUT /api/security/notifications/:id/read
  app.put('/api/security/notifications/:id/read', auth, (req, res) => {
    try {
      db.prepare(
        'UPDATE security_notifications SET read_at = datetime(\'now\') WHERE id = ? AND admin_id = ?'
      ).run(req.params.id, req.admin.id);
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to mark notification as read' });
    }
  });

  // DELETE /api/security/notifications/:id
  app.delete('/api/security/notifications/:id', auth, (req, res) => {
    try {
      db.prepare(
        'DELETE FROM security_notifications WHERE id = ? AND admin_id = ?'
      ).run(req.params.id, req.admin.id);
      res.json({ success: true });
    } catch (e) {
      res.status(500).json({ error: 'Failed to delete notification' });
    }
  });

  // ── 5.7 Security Dashboard ────────────────────────────────────────────

  // GET /api/security/dashboard
  app.get('/api/security/dashboard', auth, (req, res) => {
    try {
      // Login stats
      const totalLogins = db.prepare('SELECT COUNT(*) as c FROM login_history').get().c;
      const successful = db.prepare('SELECT COUNT(*) as c FROM login_history WHERE success = 1').get().c;
      const failed = db.prepare('SELECT COUNT(*) as c FROM login_history WHERE success = 0').get().c;
      const today = new Date().toISOString().split('T')[0];
      const todayCount = db.prepare(
        'SELECT COUNT(*) as c FROM login_history WHERE date(created_at) = ?'
      ).get(today).c;
      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
      const thisWeek = db.prepare(
        'SELECT COUNT(*) as c FROM login_history WHERE created_at >= ?'
      ).get(weekAgo).c;

      // Device stats
      const trusted = db.prepare(
        'SELECT COUNT(*) as c FROM device_trust WHERE admin_id = ? AND trusted = 1'
      ).get(req.admin.id).c;
      const untrusted = db.prepare(
        'SELECT COUNT(*) as c FROM device_trust WHERE admin_id = ? AND trusted = 0'
      ).get(req.admin.id).c;
      const newThisWeek = db.prepare(
        'SELECT COUNT(*) as c FROM device_trust WHERE admin_id = ? AND first_seen >= ?'
      ).get(req.admin.id, weekAgo).c;

      // IP stats
      const uniqueIps = db.prepare(
        'SELECT COUNT(DISTINCT ip_address) as c FROM login_history'
      ).get().c;
      const blockedIps = 0;
      try {
        db.prepare('SELECT COUNT(*) as c FROM ip_blocks').get().c;
      } catch (e) { /* ignore */ }

      // Recent events
      const recentEvents = db.prepare(
        "SELECT * FROM security_events WHERE event_type != 'api_request' ORDER BY created_at DESC LIMIT 20"
      ).all();

      // Threat level
      const threatLevel = calculateThreatLevel(recentEvents);

      // Recommendations
      const recommendations = [];
      try {
        const twoFaEnabled = db.prepare(
          'SELECT COUNT(*) as c FROM admin_2fa WHERE admin_id = ? AND enabled = 1'
        ).get(req.admin.id).c;
        if (!twoFaEnabled) recommendations.push('Enable two-factor authentication for your account');
      } catch (e) { /* ignore */ }
      if (untrusted > 0) recommendations.push('Review and trust or remove untrusted devices');
      if (failed > 10) recommendations.push('High number of failed logins detected. Review login history.');
      if (recommendations.length === 0) recommendations.push('No security issues detected. Keep up the good practice.');

      res.json({
        login_stats: {
          total: totalLogins,
          successful,
          failed,
          today: todayCount,
          this_week: thisWeek,
        },
        device_stats: { trusted, untrusted, new_this_week: newThisWeek },
        ip_stats: { unique_ips: uniqueIps, blocked: blockedIps, top_countries: [] },
        threat_level: threatLevel,
        recent_events: recentEvents,
        recommendations,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to compute dashboard' });
    }
  });

  // GET /api/security/threats
  app.get('/api/security/threats', auth, (req, res) => {
    try {
      const threats = db.prepare(
        "SELECT * FROM security_events WHERE severity IN ('high', 'critical') AND resolved = 0 ORDER BY created_at DESC"
      ).all();
      res.json({ threats });
    } catch (e) {
      res.status(500).json({ error: 'Failed to retrieve threats' });
    }
  });

  // POST /api/security/threats/:id/resolve
  app.post('/api/security/threats/:id/resolve', auth, (req, res) => {
    try {
      const now = new Date().toISOString();
      db.prepare(
        'UPDATE security_events SET resolved = 1, resolved_by = ?, resolved_at = ? WHERE id = ?'
      ).run(req.admin.id, now, req.params.id);
      audit(req, 'threat_resolved', { event_id: req.params.id });
      res.json({ success: true, message: 'Threat marked as resolved' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to resolve threat' });
    }
  });

  // ── 5.8 Apply Middleware Stacks ────────────────────────────────────────

  applySecurityHeaders();
  applyDynamicCORS();
  applyRequestLogging();
  applyRouteSecurityAudit();
}

// ────────────────────────────────────────────────────────────────────────────
//  SECTION 6 – MODULE EXPORT
// ────────────────────────────────────────────────────────────────────────────

module.exports = {
  schema: SECURITY_SCHEMA,
  seed,
  init,

  // Middleware functions
  enhancedAuth,
  securityChallenge,
  deviceFingerprint: getDeviceFingerprintMiddleware,

  // Helper functions
  getDeviceFingerprint,
  getSecuritySetting,
  updateSecuritySettings,
  calculateThreatLevel,
  getLocationFromIP,
  generateChallenge,
  verifyChallenge,
  logSecurityEvent,

  // Notification helper
  triggerSecurityNotifications,

  // Middleware apply functions
  applySecurityHeaders,
  applyDynamicCORS,
  applyRequestLogging,
  applyRouteSecurityAudit,
};
