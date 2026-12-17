// ============================================================================
// SECURITY LAYER PATCH
// Loaded via require() from server.js
// Variables in scope: app, db, uuidv4, upload
// ============================================================================

const crypto = require('crypto');

// ============================================================================
// SECTION 1: DATABASE TABLES
// ============================================================================

db.exec(`
  -- Two-Factor Authentication
  CREATE TABLE IF NOT EXISTS admin_2fa (
    id              TEXT PRIMARY KEY,
    admin_id        TEXT NOT NULL,
    secret          TEXT NOT NULL,
    backup_codes    TEXT DEFAULT '[]',
    enabled         INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- Admin Sessions
  CREATE TABLE IF NOT EXISTS admin_sessions (
    id              TEXT PRIMARY KEY,
    admin_id        TEXT NOT NULL,
    token_hash      TEXT NOT NULL,
    ip_address      TEXT,
    user_agent      TEXT,
    expires_at      TEXT NOT NULL,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- Login Attempts
  CREATE TABLE IF NOT EXISTS login_attempts (
    id              TEXT PRIMARY KEY,
    identifier      TEXT NOT NULL,
    ip_address      TEXT,
    success         INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- IP Blocks
  CREATE TABLE IF NOT EXISTS ip_blocks (
    id              TEXT PRIMARY KEY,
    ip_address      TEXT NOT NULL UNIQUE,
    reason          TEXT DEFAULT '',
    blocked_until   TEXT,
    permanent       INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- Password Policy
  CREATE TABLE IF NOT EXISTS password_policies (
    id              INTEGER PRIMARY KEY DEFAULT 1,
    min_length      INTEGER DEFAULT 8,
    require_uppercase INTEGER DEFAULT 1,
    require_lowercase INTEGER DEFAULT 1,
    require_number  INTEGER DEFAULT 1,
    require_special INTEGER DEFAULT 1,
    special_chars   TEXT DEFAULT '!@#$%^&*',
    max_age_days    INTEGER DEFAULT 90,
    prevent_reuse   INTEGER DEFAULT 5,
    lockout_attempts INTEGER DEFAULT 5,
    lockout_minutes INTEGER DEFAULT 15
  );

  -- Encrypted Data Store
  CREATE TABLE IF NOT EXISTS encrypted_data (
    id              TEXT PRIMARY KEY,
    key_name        TEXT UNIQUE NOT NULL,
    encrypted_value TEXT NOT NULL,
    iv              TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
  );

  -- API Key Scopes
  CREATE TABLE IF NOT EXISTS api_key_scopes (
    id              TEXT PRIMARY KEY,
    key_id          TEXT NOT NULL,
    scope           TEXT NOT NULL,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- File Upload Security Log
  CREATE TABLE IF NOT EXISTS upload_security_log (
    id              TEXT PRIMARY KEY,
    filename        TEXT NOT NULL,
    original_name   TEXT,
    mime_type       TEXT,
    file_hash       TEXT,
    size_bytes      INTEGER DEFAULT 0,
    uploaded_by     TEXT,
    ip_address      TEXT,
    status          TEXT DEFAULT 'scanned',
    scan_result     TEXT DEFAULT 'clean',
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- Security Audit Log
  CREATE TABLE IF NOT EXISTS security_audit_log (
    id              TEXT PRIMARY KEY,
    event_type      TEXT NOT NULL,
    admin_id        TEXT,
    ip_address      TEXT,
    user_agent      TEXT,
    details         TEXT DEFAULT '{}',
    severity        TEXT DEFAULT 'info',
    created_at      TEXT DEFAULT (datetime('now'))
  );
`);

// Insert default password policy if not exists
try {
  db.prepare('INSERT OR IGNORE INTO password_policies (id) VALUES (1)').run();
} catch (e) { /* ignore */ }

// ============================================================================
// SECTION 2: CRYPTO UTILITIES
// ============================================================================

// --- Base32 encode/decode for TOTP ---
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
  let bits = 0;
  let val = 0;
  let result = '';
  for (const byte of buffer) {
    val = (val << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      result += BASE32_ALPHABET[(val >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    result += BASE32_ALPHABET[(val << (5 - bits)) & 31];
  }
  return result;
}

function base32Decode(str) {
  const clean = str.replace(/=+$/, '').replace(/\s/g, '').toUpperCase();
  let bits = 0;
  let val = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    val = (val << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((val >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

// --- TOTP ---
function generateTOTPSecret() {
  return base32Encode(crypto.randomBytes(20));
}

function generateTOTP(secret, timeStep = 30, digits = 6) {
  const key = base32Decode(secret);
  const epoch = Math.floor(Date.now() / 1000);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(epoch / timeStep)));
  const hmac = crypto.createHmac('sha1', key);
  hmac.update(counter);
  const hash = hmac.digest();
  const offset = hash[hash.length - 1] & 0x0f;
  const code = ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);
  const otp = (code % 10 ** digits).toString().padStart(digits, '0');
  return otp;
}

function verifyTOTP(token, secret) {
  if (!token || !secret) return false;
  const expected = generateTOTP(secret);
  if (expected.length !== token.length) return false;
  const expectedBuf = Buffer.from(expected);
  const tokenBuf = Buffer.from(token);
  if (expectedBuf.length !== tokenBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, tokenBuf);
}

function generateQRCodeUrl(secret, issuer = 'BookMe', account = 'admin') {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

function generateBackupCodes(count = 10) {
  const codes = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.randomBytes(6);
    codes.push(bytes.toString('hex').match(/.{1,4}/g).join('-').toUpperCase());
  }
  return codes;
}

// --- Encryption ---
function hashPassword(password) {
  const bcrypt = require('bcryptjs');
  return bcrypt.hashSync(password, 10);
}

function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(password, salt, 10000, 32, 'sha256');
}

function encryptAES256(text, key) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted;
  try {
    encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  } catch (e) {
    throw new Error('Encryption failed');
  }
  const tag = cipher.getAuthTag();
  return {
    encrypted: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: tag.toString('base64')
  };
}

function decryptAES256(encryptedBase64, ivBase64, tagBase64, key) {
  const encrypted = Buffer.from(encryptedBase64, 'base64');
  const iv = Buffer.from(ivBase64, 'base64');
  const tag = Buffer.from(tagBase64, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  let decrypted;
  try {
    decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  } catch (e) {
    throw new Error('Decryption failed');
  }
  return decrypted.toString('utf8');
}

function hashSHA256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

// --- Timing safe comparison ---
function safeCompare(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

// ============================================================================
// SECTION 3: SECURITY HEADERS MIDDLEWARE
// ============================================================================

app.use((req, res, next) => {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' wss:; frame-ancestors 'none';"
  );
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

// ============================================================================
// SECTION 4: RATE LIMITING (Token Bucket per IP)
// ============================================================================

const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000; // 15 minutes
const DEFAULT_MAX_REQUESTS = 100;
const AUTH_MAX_REQUESTS = 5;

function isLocalhost(ip) {
  return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1' || ip === 'localhost';
}

function getClientIp(req) {
  return (
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.connection?.remoteAddress ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

function rateLimitMiddleware(maxRequests) {
  return (req, res, next) => {
    const ip = getClientIp(req);
    if (isLocalhost(ip)) return next();

    const now = Date.now();
    let bucket = rateLimitStore.get(ip);

    if (!bucket) {
      bucket = { tokens: maxRequests, lastRefill: now };
      rateLimitStore.set(ip, bucket);
    }

    // Refill tokens
    const elapsed = now - bucket.lastRefill;
    const refillRate = maxRequests / RATE_LIMIT_WINDOW;
    bucket.tokens = Math.min(maxRequests, bucket.tokens + elapsed * refillRate);
    bucket.lastRefill = now;

    if (bucket.tokens >= 1) {
      bucket.tokens -= 1;
      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.floor(bucket.tokens)));
      res.setHeader('X-RateLimit-Reset', String(Math.ceil((RATE_LIMIT_WINDOW - elapsed) / 1000)));
      return next();
    }

    res.setHeader('Retry-After', String(Math.ceil((1 - bucket.tokens) / refillRate)));
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  };
}

// General rate limiter
app.use('/api/', rateLimitMiddleware(DEFAULT_MAX_REQUESTS));

// Auth endpoints stricter rate limiter
const authPaths = ['/api/auth/login', '/api/auth/register', '/api/auth/2fa'];
const strictAuthLimiter = rateLimitMiddleware(AUTH_MAX_REQUESTS);
authPaths.forEach(path => {
  app.use(path, strictAuthLimiter);
});

// Periodic cleanup of rate limit store
setInterval(() => {
  const now = Date.now();
  for (const [ip, bucket] of rateLimitStore.entries()) {
    if (now - bucket.lastRefill > RATE_LIMIT_WINDOW) {
      rateLimitStore.delete(ip);
    }
  }
}, 5 * 60 * 1000);

// ============================================================================
// SECTION 5: CSRF PROTECTION (Double-Submit Cookie)
// ============================================================================

const csrfStore = new Map();

function generateCsrfToken(req) {
  const ip = getClientIp(req);
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + (2 * 60 * 60 * 1000); // 2 hours
  csrfStore.set(token, { ip, expiresAt });
  return token;
}

// GET /api/csrf-token
app.get('/api/csrf-token', (req, res) => {
  const token = generateCsrfToken(req);
  res.cookie('_csrf', token, {
    httpOnly: false,
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    sameSite: 'strict',
    maxAge: 2 * 60 * 60 * 1000
  });
  res.json({ csrfToken: token });
});

function csrfProtection(req, res, next) {
  const method = req.method;
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return next();

  const cookieToken = req.cookies?._csrf;
  const headerToken = req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken) {
    return res.status(403).json({ error: 'CSRF token missing' });
  }

  const session = csrfStore.get(cookieToken);
  if (!session || session.expiresAt < Date.now()) {
    csrfStore.delete(cookieToken);
    return res.status(403).json({ error: 'CSRF token expired or invalid' });
  }

  if (session.ip !== getClientIp(req)) {
    return res.status(403).json({ error: 'CSRF token mismatch' });
  }

  if (!safeCompare(cookieToken, headerToken)) {
    return res.status(403).json({ error: 'CSRF token mismatch' });
  }

  next();
}

// Apply CSRF to state-changing routes
app.use('/api/', csrfProtection);

// ============================================================================
// SECTION 6: INPUT SANITIZATION
// ============================================================================

const SUSPICIOUS_PATTERNS = [
  /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|UNION|ALTER|CREATE|EXEC|EXECUTE)\b)/gi,
  /(OR\s+['"]?\s*1\s*=\s*1\s*['"]?)/gi,
  /(AND\s+['"]?\s*1\s*=\s*1\s*['"]?)/gi,
  /(<script[^>]*>.*?<\/script>)/gi,
  /(<script)/gi,
  /(javascript\s*:)/gi,
  /(on\w+\s*=\s*['"][^'"]*['"])/gi,
  /(\.\.(\/|\\))/g,
  /(%2e%2e)/gi,
  /(<iframe)/gi,
  /(<object)/gi,
  /(<embed)/gi,
];

function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  // Strip null bytes
  str = str.replace(/\0/g, '');
  // Limit length
  if (str.length > 10000) {
    str = str.substring(0, 10000);
  }
  // Check suspicious patterns
  for (const pattern of SUSPICIOUS_PATTERNS) {
    if (pattern.test(str)) {
      throw new Error(`Suspicious input detected and blocked`);
    }
  }
  return str;
}

function sanitizeObject(obj) {
  if (typeof obj !== 'object' || obj === null) return obj;
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeString(value);
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

app.use('/api/', (req, res, next) => {
  // Validate JSON content-type for JSON endpoints
  if (['POST', 'PUT', 'PATCH'].includes(req.method) && req.headers['content-type']?.includes('application/json')) {
    if (!req.headers['content-type'].includes('application/json')) {
      return res.status(415).json({ error: 'Content-Type must be application/json' });
    }
  }

  // Sanitize body
  if (req.body && typeof req.body === 'object') {
    try {
      req.body = sanitizeObject(req.body);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
  }

  // Sanitize query params
  if (req.query && typeof req.query === 'object') {
    try {
      req.query = sanitizeObject(req.query);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
  }

  next();
});

// ============================================================================
// SECTION 7: BRUTE FORCE PROTECTION
// ============================================================================

const bruteForceStore = new Map();
const BRUTE_FORCE_WINDOW = 15 * 60 * 1000; // 15 minutes
const MAX_LOGIN_ATTEMPTS = 5;

function recordLoginAttempt(identifier, ip, success) {
  const id = uuidv4();
  db.prepare(
    'INSERT INTO login_attempts (id, identifier, ip_address, success) VALUES (?, ?, ?, ?)'
  ).run(id, identifier, ip, success ? 1 : 0);
}

function getFailedAttempts(identifier, ip) {
  const since = new Date(Date.now() - BRUTE_FORCE_WINDOW).toISOString();
  let emailAttempts = 0;
  let ipAttempts = 0;

  try {
    const emailRow = db.prepare(
      'SELECT COUNT(*) as count FROM login_attempts WHERE identifier = ? AND success = 0 AND created_at > ?'
    ).get(identifier, since);
    emailAttempts = emailRow ? emailRow.count : 0;

    const ipRow = db.prepare(
      'SELECT COUNT(*) as count FROM login_attempts WHERE ip_address = ? AND success = 0 AND created_at > ?'
    ).get(ip, ip);
    ipAttempts = ipRow ? ipRow.count : 0;
  } catch (e) {
    // table might not exist yet, return 0
  }

  return { emailAttempts, ipAttempts };
}

function isBlocked(identifier, ip) {
  const since = new Date(Date.now() - BRUTE_FORCE_WINDOW).toISOString();

  try {
    // Check IP blocks table
    const ipBlock = db.prepare(
      'SELECT * FROM ip_blocks WHERE ip_address = ? AND (permanent = 1 OR blocked_until > ?)'
    ).get(ip, new Date().toISOString());
    if (ipBlock) return { blocked: true, reason: 'IP blocked' };

    // Check login attempt lockout
    const { emailAttempts, ipAttempts } = getFailedAttempts(identifier, ip);
    if (emailAttempts >= MAX_LOGIN_ATTEMPTS || ipAttempts >= MAX_LOGIN_ATTEMPTS) {
      return { blocked: true, reason: 'Too many failed attempts' };
    }
  } catch (e) {
    // ignore DB errors
  }

  return { blocked: false };
}

function checkBruteForce(req, res, next) {
  const ip = getClientIp(req);
  const identifier = req.body?.email || req.body?.identifier || ip;
  const result = isBlocked(identifier, ip);

  if (result.blocked) {
    return res.status(429).json({ error: 'Access temporarily blocked. Please try again later.' });
  }

  next();
}

function clearFailedAttempts(identifier, ip) {
  try {
    db.prepare('DELETE FROM login_attempts WHERE identifier = ? OR ip_address = ?').run(identifier, ip);
  } catch (e) { /* ignore */ }
}

// Auto-cleanup old login attempts
setInterval(() => {
  try {
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    db.prepare('DELETE FROM login_attempts WHERE created_at < ?').run(cutoff);
  } catch (e) { /* ignore */ }
}, 60 * 60 * 1000);

// ============================================================================
// SECTION 8: IP BLOCKING
// ============================================================================

function blockIp(ip, reason = '', durationMinutes = null) {
  const id = uuidv4();
  let blockedUntil = null;
  let permanent = 0;

  if (durationMinutes) {
    blockedUntil = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
  }

  try {
    db.prepare(
      'INSERT OR REPLACE INTO ip_blocks (id, ip_address, reason, blocked_until, permanent) VALUES (?, ?, ?, ?, ?)'
    ).run(id, ip, reason, blockedUntil, permanent);
  } catch (e) {
    return null;
  }
  return id;
}

function unblockIp(ip) {
  try {
    db.prepare('DELETE FROM ip_blocks WHERE ip_address = ?').run(ip);
  } catch (e) { /* ignore */ }
}

function autoBlockIp(ip) {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  try {
    const row = db.prepare(
      'SELECT COUNT(*) as count FROM login_attempts WHERE ip_address = ? AND success = 0 AND created_at > ?'
    ).get(ip, since);
    if (row && row.count >= 20) {
      blockIp(ip, 'Auto-blocked: 20 failed login attempts', 24 * 60);
      logSecurityEvent('ip_auto_blocked', null, { ip, attempts: row.count }, 'warning');
    }
  } catch (e) { /* ignore */ }
}

// ============================================================================
// SECTION 9: SECURITY AUDIT LOG
// ============================================================================

function logSecurityEvent(eventType, adminId, details, severity = 'info') {
  try {
    const id = uuidv4();
    db.prepare(
      'INSERT INTO security_audit_log (id, event_type, admin_id, ip_address, user_agent, details, severity) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      eventType,
      adminId,
      getClientIp({ headers: global.headers || {} }) || 'unknown',
      (global.headers || {})['user-agent'] || 'unknown',
      JSON.stringify(details || {}),
      severity
    );
  } catch (e) { /* ignore */ }
}

// ============================================================================
// SECTION 10: PASSWORD POLICY
// ============================================================================

function validatePasswordPolicy(password) {
  const errors = [];
  let policy;

  try {
    policy = db.prepare('SELECT * FROM password_policies WHERE id = 1').get();
  } catch (e) {
    policy = null;
  }

  if (!policy) {
    policy = {
      min_length: 8,
      require_uppercase: 1,
      require_lowercase: 1,
      require_number: 1,
      require_special: 1,
      special_chars: '!@#$%^&*',
      max_age_days: 90,
      prevent_reuse: 5
    };
  }

  if (password.length < policy.min_length) {
    errors.push(`Password must be at least ${policy.min_length} characters`);
  }
  if (policy.require_uppercase && !/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (policy.require_lowercase && !/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (policy.require_number && !/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }
  if (policy.require_special && !new RegExp(`[${policy.special_chars.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}]`).test(password)) {
    errors.push(`Password must contain at least one special character (${policy.special_chars})`);
  }

  return { valid: errors.length === 0, errors, policy };
}

function isPasswordReused(adminId, newPasswordHash) {
  let policy;
  try {
    policy = db.prepare('SELECT prevent_reuse FROM password_policies WHERE id = 1').get();
  } catch (e) {
    return false;
  }

  if (!policy || policy.prevent_reuse === 0) return false;

  try {
    const rows = db.prepare(
      'SELECT password_hash FROM password_history WHERE admin_id = ? ORDER BY created_at DESC LIMIT ?'
    ).all(adminId, policy.prevent_reuse);

    for (const row of rows) {
      if (safeCompare(row.password_hash, newPasswordHash)) {
        return true;
      }
    }
  } catch (e) { /* password_history table might not exist */ }

  return false;
}

// ============================================================================
// SECTION 11: SESSION MANAGEMENT
// ============================================================================

function createSession(adminId, req) {
  const sessionId = uuidv4();
  const token = crypto.randomBytes(64).toString('hex');
  const tokenHash = hashSHA256(token);
  const ip = getClientIp(req);
  const userAgent = req.headers['user-agent'] || 'unknown';
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

  try {
    db.prepare(
      'INSERT INTO admin_sessions (id, admin_id, token_hash, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(sessionId, adminId, tokenHash, ip, userAgent, expiresAt);
  } catch (e) {
    return null;
  }

  return { sessionId, token, expiresAt };
}

function getActiveSessions(adminId) {
  try {
    const now = new Date().toISOString();
    return db.prepare(
      'SELECT id, ip_address, user_agent, expires_at, created_at FROM admin_sessions WHERE admin_id = ? AND expires_at > ? ORDER BY created_at DESC'
    ).all(adminId, now);
  } catch (e) {
    return [];
  }
}

function revokeSession(sessionId, adminId) {
  try {
    db.prepare('DELETE FROM admin_sessions WHERE id = ? AND admin_id = ?').run(sessionId, adminId);
  } catch (e) { /* ignore */ }
}

function revokeAllSessions(adminId, exceptSessionId = null) {
  try {
    if (exceptSessionId) {
      db.prepare('DELETE FROM admin_sessions WHERE admin_id = ? AND id != ?').run(adminId, exceptSessionId);
    } else {
      db.prepare('DELETE FROM admin_sessions WHERE admin_id = ?').run(adminId);
    }
  } catch (e) { /* ignore */ }
}

function cleanupExpiredSessions() {
  try {
    const now = new Date().toISOString();
    db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now);
  } catch (e) { /* ignore */ }
}

setInterval(cleanupExpiredSessions, 30 * 60 * 1000);

// ============================================================================
// SECTION 12: FILE UPLOAD SECURITY
// ============================================================================

const FILE_SIGNATURES = {
  'image/jpeg': [Buffer.from([0xff, 0xd8, 0xff])],
  'image/png': [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  'image/gif': [Buffer.from('GIF87a'), Buffer.from('GIF89a')],
  'image/webp': [Buffer.from('RIFF'), Buffer.from([0x52, 0x49, 0x46, 0x46])],
  'application/pdf': [Buffer.from('%PDF')],
  'application/zip': [
    Buffer.from([0x50, 0x4b, 0x03, 0x04]),
    Buffer.from([0x50, 0x4b, 0x05, 0x06]),
    Buffer.from([0x50, 0x4b, 0x07, 0x08])
  ],
};

const BLOCKED_MIME_TYPES = [
  'application/x-msdownload',
  'application/x-sh',
  'application/x-executable',
  'application/octet-stream',
  'application/x-msdos-program',
  'application/x-php',
  'application/x-httpd-php',
  'text/x-php',
  'application/x-elf',
  'application/dosexec',
];

const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB

function validateMagicNumbers(buffer, declaredMimeType) {
  if (buffer.length < 4) return false;

  for (const [mime, signatures] of Object.entries(FILE_SIGNATURES)) {
    for (const sig of signatures) {
      if (buffer.length >= sig.length && Buffer.compare(buffer.subarray(0, sig.length), sig) === 0) {
        if (declaredMimeType && mime !== declaredMimeType && !declaredMimeType.startsWith('image/')) {
          return { valid: true, actualMime: mime, mismatch: true };
        }
        return { valid: true, actualMime: mime, mismatch: false };
      }
    }
  }
  return { valid: false, actualMime: null, mismatch: false };
}

function scanAndLogUpload(file, uploadedBy, ip) {
  const buffer = file.buffer;
  const size = buffer.length;

  if (size > MAX_UPLOAD_SIZE) {
    logUploadSecurityEvent(file.filename, file.originalname, file.mimetype, null, size, uploadedBy, ip, 'rejected', 'File too large');
    return { allowed: false, reason: 'File exceeds maximum size of 10MB' };
  }

  if (BLOCKED_MIME_TYPES.includes(file.mimetype)) {
    logUploadSecurityEvent(file.filename, file.originalname, file.mimetype, null, size, uploadedBy, ip, 'rejected', 'Blocked file type');
    return { allowed: false, reason: 'File type not allowed' };
  }

  const magicResult = validateMagicNumbers(buffer, file.mimetype);

  // For images, allow even without magic numbers (some formats vary)
  if (file.mimetype.startsWith('image/') && !magicResult.valid && buffer.length > 12) {
    // Re-validate: if it looks like text, allow it might be SVG
    const startStr = buffer.subarray(0, Math.min(100, buffer.length)).toString('utf8');
    if (startStr.trim().startsWith('<') || startStr.trim().startsWith('#')) {
      // Could be SVG or CSS - log but allow for images
      logUploadSecurityEvent(file.filename, file.originalname, file.mimetype, null, size, uploadedBy, ip, 'scanned', 'Unverified - allowed');
    }
  }

  const fileHash = hashSHA256(buffer);

  logUploadSecurityEvent(
    file.filename, file.originalname, file.mimetype,
    fileHash, size, uploadedBy, ip,
    magicResult.mismatch ? 'flagged' : 'scanned',
    magicResult.mismatch ? `MIME mismatch: declared ${file.mimetype}, detected ${magicResult.actualMime}` : 'clean'
  );

  if (magicResult.mismatch) {
    return { allowed: false, reason: 'File type mismatch detected', actualMime: magicResult.actualMime };
  }

  return { allowed: true, fileHash };
}

function logUploadSecurityEvent(filename, originalName, mimeType, fileHash, sizeBytes, uploadedBy, ip, status, scanResult) {
  try {
    const id = uuidv4();
    db.prepare(
      'INSERT INTO upload_security_log (id, filename, original_name, mime_type, file_hash, size_bytes, uploaded_by, ip_address, status, scan_result) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, filename, originalName, mimeType, fileHash, sizeBytes, uploadedBy, ip, status, scanResult);
  } catch (e) { /* ignore */ }
}

// ============================================================================
// SECTION 13: AUTH MIDDLEWARE ENHANCEMENTS
// ============================================================================

// Wrapper for auth routes with brute force + IP block check
function enhancedAuthMiddleware(req, res, next) {
  const ip = getClientIp(req);

  // Check IP block
  try {
    const ipBlock = db.prepare(
      'SELECT * FROM ip_blocks WHERE ip_address = ? AND (permanent = 1 OR blocked_until > ?)'
    ).get(ip, new Date().toISOString());
    if (ipBlock) {
      logSecurityEvent('blocked_access_attempt', null, { ip, reason: ipBlock.reason }, 'warning');
      return res.status(429).json({ error: 'Access temporarily blocked.' });
    }
  } catch (e) { /* ignore */ }

  // Brute force check
  const identifier = req.body?.email || req.body?.identifier || ip;
  const bfResult = isBlocked(identifier, ip);
  if (bfResult.blocked) {
    logSecurityEvent('brute_force_blocked', null, { identifier, ip, reason: bfResult.reason }, 'warning');
    return res.status(429).json({ error: 'Access temporarily blocked. Please try again later.' });
  }

  next();
}

// Login success handler
function onLoginSuccess(adminId, req) {
  const ip = getClientIp(req);
  clearFailedAttempts(adminId, ip);
  logSecurityEvent('login_success', adminId, { ip, userAgent: req.headers['user-agent'] }, 'info');
  autoBlockIp(ip);
}

// Login failure handler
function onLoginFailure(identifier, req) {
  const ip = getClientIp(req);
  recordLoginAttempt(identifier, ip, false);
  autoBlockIp(ip);
}

// ============================================================================
// SECTION 14: API ROUTES — 2FA
// ============================================================================

// POST /api/auth/2fa/setup
app.post('/api/auth/2fa/setup', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const secret = generateTOTPSecret();
    const backupCodes = generateBackupCodes();

    // Store temporary secret (not enabled yet)
    const id = uuidv4();
    db.prepare(
      'INSERT OR REPLACE INTO admin_2fa (id, admin_id, secret, backup_codes, enabled) VALUES (?, ?, ?, ?, 0)'
    ).run(id, adminId, secret, JSON.stringify(backupCodes));

    logSecurityEvent('2fa_setup_initiated', adminId, {}, 'info');

    res.json({
      secret,
      qrCodeUrl: generateQRCodeUrl(secret, 'BookMe', `admin-${adminId}`),
      backupCodes
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to setup 2FA' });
  }
});

// POST /api/auth/2fa/enable
app.post('/api/auth/2fa/enable', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const { token } = req.body;

    if (!token) return res.status(400).json({ error: 'Token is required' });

    const record = db.prepare('SELECT secret FROM admin_2fa WHERE admin_id = ?').get(adminId);
    if (!record) return res.status(400).json({ error: '2FA setup not initiated' });

    if (!verifyTOTP(token, record.secret)) {
      logSecurityEvent('2fa_enable_failed', adminId, {}, 'warning');
      return res.status(400).json({ error: 'Invalid token' });
    }

    db.prepare('UPDATE admin_2fa SET enabled = 1 WHERE admin_id = ?').run(adminId);
    logSecurityEvent('2fa_enabled', adminId, {}, 'info');

    res.json({ success: true, message: '2FA enabled successfully' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to enable 2FA' });
  }
});

// POST /api/auth/2fa/disable
app.post('/api/auth/2fa/disable', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const { token, password } = req.body;

    if (!token) return res.status(400).json({ error: 'Token is required' });

    const record = db.prepare('SELECT secret FROM admin_2fa WHERE admin_id = ?').get(adminId);
    if (!record || !record.secret) return res.status(400).json({ error: '2FA not enabled' });

    if (!verifyTOTP(token, record.secret)) {
      logSecurityEvent('2fa_disable_failed', adminId, {}, 'warning');
      return res.status(400).json({ error: 'Invalid token' });
    }

    db.prepare('UPDATE admin_2fa SET enabled = 0, secret = "" WHERE admin_id = ?').run(adminId);
    logSecurityEvent('2fa_disabled', adminId, {}, 'info');

    res.json({ success: true, message: '2FA disabled successfully' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
});

// POST /api/auth/2fa/verify
app.post('/api/auth/2fa/verify', (req, res) => {
  try {
    const { email, token } = req.body;

    if (!email || !token) return res.status(400).json({ error: 'Email and token are required' });

    // Find admin by email
    let admin;
    try {
      admin = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }

    if (!admin) return res.status(400).json({ error: 'Invalid credentials' });

    const record = db.prepare('SELECT secret, enabled, backup_codes FROM admin_2fa WHERE admin_id = ?').get(admin.id);
    if (!record || !record.enabled) {
      return res.status(400).json({ error: '2FA not enabled' });
    }

    // Try TOTP first
    if (verifyTOTP(token, record.secret)) {
      return res.json({ success: true, verified: true });
    }

    // Try backup codes
    try {
      const backupCodes = JSON.parse(record.backup_codes || '[]');
      const tokenUpper = token.toUpperCase();
      const codeIndex = backupCodes.findIndex(c => safeCompare(c, tokenUpper));

      if (codeIndex !== -1) {
        // Remove used backup code
        backupCodes.splice(codeIndex, 1);
        db.prepare('UPDATE admin_2fa SET backup_codes = ? WHERE admin_id = ?').run(
          JSON.stringify(backupCodes), admin.id
        );
        logSecurityEvent('2fa_backup_code_used', admin.id, {}, 'info');
        return res.json({ success: true, verified: true });
      }
    } catch (e) { /* ignore */ }

    logSecurityEvent('2fa_verify_failed', admin.id, {}, 'warning');
    res.status(400).json({ error: 'Invalid token' });
  } catch (e) {
    res.status(500).json({ error: 'Verification failed' });
  }
});

// GET /api/auth/2fa/status
app.get('/api/auth/2fa/status', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const record = db.prepare('SELECT enabled, created_at FROM admin_2fa WHERE admin_id = ?').get(adminId);
    res.json({
      enabled: record ? !!record.enabled : false,
      createdAt: record ? record.created_at : null
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to check 2FA status' });
  }
});

// ============================================================================
// SECTION 15: API ROUTES — SESSIONS
// ============================================================================

// GET /api/auth/sessions
app.get('/api/auth/sessions', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const sessions = getActiveSessions(adminId);

    // Mask token hashes, return only session metadata
    const safe = sessions.map(s => ({
      id: s.id,
      ipAddress: s.ip_address,
      userAgent: s.user_agent,
      expiresAt: s.expires_at,
      createdAt: s.created_at,
      current: false
    }));
    res.json({ sessions: safe });
  } catch (e) {
    res.status(500).json({ error: 'Failed to retrieve sessions' });
  }
});

// DELETE /api/auth/sessions/:id
app.delete('/api/auth/sessions/:id', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const { id } = req.params;
    revokeSession(id, adminId);
    logSecurityEvent('session_revoked', adminId, { sessionId: id }, 'info');
    res.json({ success: true, message: 'Session revoked' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to revoke session' });
  }
});

// DELETE /api/auth/sessions — Revoke all others
app.delete('/api/auth/sessions', auth, (req, res) => {
  try {
    const adminId = req.admin.id;
    const currentSessionId = req.session?.id || req.headers['x-session-id'];
    revokeAllSessions(adminId, currentSessionId);
    logSecurityEvent('all_sessions_revoked', adminId, {}, 'info');
    res.json({ success: true, message: 'All other sessions revoked' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to revoke sessions' });
  }
});

// ============================================================================
// SECTION 16: API ROUTES — IP BLOCKS
// ============================================================================

// GET /api/security/ip-blocks
app.get('/api/security/ip-blocks', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const blocks = db.prepare(
      'SELECT id, ip_address, reason, blocked_until, permanent, created_at FROM ip_blocks ORDER BY created_at DESC'
    ).all();
    res.json({ blocks });
  } catch (e) {
    res.status(500).json({ error: 'Failed to retrieve IP blocks' });
  }
});

// POST /api/security/ip-blocks
app.post('/api/security/ip-blocks', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const { ipAddress, reason, durationMinutes, permanent } = req.body;

    if (!ipAddress) return res.status(400).json({ error: 'IP address is required' });

    const id = blockIp(ipAddress, reason || 'Manual block', permanent ? null : (durationMinutes || 60));
    logSecurityEvent('ip_manually_blocked', req.admin.id, { ipAddress, reason, permanent }, 'warning');

    res.status(201).json({ id, ipAddress, reason, permanent });
  } catch (e) {
    res.status(500).json({ error: 'Failed to block IP' });
  }
});

// DELETE /api/security/ip-blocks/:id
app.delete('/api/security/ip-blocks/:id', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const { id } = req.params;
    const block = db.prepare('SELECT * FROM ip_blocks WHERE id = ?').get(id);
    if (block) {
      unblockIp(block.ip_address);
      logSecurityEvent('ip_unblocked', req.admin.id, { ipAddress: block.ip_address }, 'info');
    }
    res.json({ success: true, message: 'IP unblocked' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to unblock IP' });
  }
});

// ============================================================================
// SECTION 17: API ROUTES — PASSWORD POLICY
// ============================================================================

// GET /api/security/password-policy
app.get('/api/security/password-policy', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const policy = db.prepare('SELECT * FROM password_policies WHERE id = 1').get();
    res.json({ policy });
  } catch (e) {
    res.status(500).json({ error: 'Failed to retrieve password policy' });
  }
});

// PUT /api/security/password-policy
app.put('/api/security/password-policy', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const { min_length, require_uppercase, require_lowercase, require_number, require_special, special_chars, max_age_days, prevent_reuse, lockout_attempts, lockout_minutes } = req.body;

    db.prepare(
      'UPDATE password_policies SET min_length = ?, require_uppercase = ?, require_lowercase = ?, require_number = ?, require_special = ?, special_chars = ?, max_age_days = ?, prevent_reuse = ?, lockout_attempts = ?, lockout_minutes = ? WHERE id = 1'
    ).run(
      min_length || 8,
      require_uppercase !== undefined ? require_uppercase : 1,
      require_lowercase !== undefined ? require_lowercase : 1,
      require_number !== undefined ? require_number : 1,
      require_special !== undefined ? require_special : 1,
      special_chars || '!@#$%^&*',
      max_age_days || 90,
      prevent_reuse || 5,
      lockout_attempts || 5,
      lockout_minutes || 15
    );

    logSecurityEvent('password_policy_updated', req.admin.id, { policy: req.body }, 'info');
    res.json({ success: true, message: 'Password policy updated' });
  } catch (e) {
    res.status(500).json({ error: 'Failed to update password policy' });
  }
});

// ============================================================================
// SECTION 18: API ROUTES — AUDIT LOG
// ============================================================================

// GET /api/security/audit-log
app.get('/api/security/audit-log', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const { event_type, severity, admin_id, limit = 100, offset = 0 } = req.query;

    let query = 'SELECT * FROM security_audit_log WHERE 1=1';
    const params = [];

    if (event_type) {
      query += ' AND event_type = ?';
      params.push(event_type);
    }
    if (severity) {
      query += ' AND severity = ?';
      params.push(severity);
    }
    if (admin_id) {
      query += ' AND admin_id = ?';
      params.push(admin_id);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const logs = db.prepare(query).all(...params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM security_audit_log WHERE 1=1';
    const countParams = [];
    if (event_type) { countQuery += ' AND event_type = ?'; countParams.push(event_type); }
    if (severity) { countQuery += ' AND severity = ?'; countParams.push(severity); }
    if (admin_id) { countQuery += ' AND admin_id = ?'; countParams.push(admin_id); }

    const countRow = db.prepare(countQuery).get(...countParams);

    res.json({ logs, total: countRow ? countRow.total : 0 });
  } catch (e) {
    res.status(500).json({ error: 'Failed to retrieve audit log' });
  }
});

// ============================================================================
// SECTION 19: API ROUTES — ENCRYPTION
// ============================================================================

// POST /api/security/encrypt
app.post('/api/security/encrypt', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const { text, keyName } = req.body;

    if (!text) return res.status(400).json({ error: 'Text is required' });

    const salt = crypto.randomBytes(16).toString('hex');
    const key = deriveKey(process.env.SECURITY_MASTER_KEY || 'bookme-default-key-change-me', salt);
    const result = encryptAES256(text, key);

    if (keyName) {
      const id = uuidv4();
      const value = JSON.stringify({ encrypted: result.encrypted, iv: result.iv, tag: result.tag, salt });
      db.prepare(
        'INSERT OR REPLACE INTO encrypted_data (id, key_name, encrypted_value, iv) VALUES (?, ?, ?, ?)'
      ).run(id, keyName, value, result.iv);
    }

    logSecurityEvent('data_encrypted', req.admin.id, { keyName }, 'info');

    res.json({ encrypted: result.encrypted, iv: result.iv, tag: result.tag, salt });
  } catch (e) {
    res.status(500).json({ error: 'Encryption failed' });
  }
});

// POST /api/security/decrypt
app.post('/api/security/decrypt', auth, (req, res) => {
  try {
    const isAdmin = req.admin?.role === 'superadmin' || req.admin?.is_superadmin;
    if (!isAdmin) return res.status(403).json({ error: 'Forbidden' });

    const { encrypted, iv, tag, salt } = req.body;

    if (!encrypted || !iv || !tag) return res.status(400).json({ error: 'Missing decryption parameters' });

    const masterKey = process.env.SECURITY_MASTER_KEY || 'bookme-default-key-change-me';
    const keySalt = salt || 'default-salt';
    const key = deriveKey(masterKey, keySalt);

    const decrypted = decryptAES256(encrypted, iv, tag, key);

    logSecurityEvent('data_decrypted', req.admin.id, {}, 'info');

    res.json({ decrypted });
  } catch (e) {
    res.status(500).json({ error: 'Decryption failed' });
  }
});

// ============================================================================
// SECTION 20: FILE UPLOAD SECURITY MIDDLEWARE
// ============================================================================

function secureUploadMiddleware(req, res, next) {
  if (!req.files) return next();

  const uploadedBy = req.admin?.id || 'anonymous';
  const ip = getClientIp(req);

  for (const fieldName of Object.keys(req.files)) {
    const files = Array.isArray(req.files[fieldName]) ? req.files[fieldName] : [req.files[fieldName]];

    for (const file of files) {
      const scanResult = scanAndLogUpload(file, uploadedBy, ip);

      if (!scanResult.allowed) {
        return res.status(400).json({ error: scanResult.reason });
      }

      // Attach hash to file for downstream use
      if (!file.security) file.security = {};
      file.security.hash = scanResult.fileHash;
      file.security.scanResult = 'clean';
    }
  }

  next();
}

app.use('/api/upload', secureUploadMiddleware);

// ============================================================================
// SECTION 21: UTILITY EXPORTS (attach to app for use in server.js)
// ============================================================================

app.security = {
  validatePasswordPolicy,
  isPasswordReused,
  hashPassword,
  generateTOTP,
  verifyTOTP,
  generateTOTPSecret,
  generateBackupCodes,
  generateQRCodeUrl,
  encryptAES256,
  decryptAES256,
  deriveKey,
  hashSHA256,
  safeCompare,
  sanitizeString,
  sanitizeObject,
  createSession,
  getActiveSessions,
  revokeSession,
  revokeAllSessions,
  blockIp,
  unblockIp,
  logSecurityEvent,
  logUploadSecurityEvent,
  onLoginSuccess,
  onLoginFailure,
  getClientIp,
  scanAndLogUpload,
  rateLimitMiddleware,
  enhancedAuthMiddleware,
  cleanupExpiredSessions,
  base32Encode,
  base32Decode
};

// ============================================================================
// SECTION 22: EXPORT FOR UNIT TESTING
// ============================================================================

module.exports = app.security;
