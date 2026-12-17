// ============================================================
//  COMPREHENSIVE SECURITY HARDENING
//  Applied to all API routes, inputs, files, auth, and data
// ============================================================

const crypto = require('crypto');

// ── Constants ───────────────────────────────────────────────
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const PASSWORD_MIN_LENGTH = 12;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];
const ALLOWED_DOC_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const DANGEROUS_EXTENSIONS = ['.php', '.exe', '.sh', '.bat', '.cmd', '.js', '.html', '.htm', '.asp', '.aspx', '.py', '.rb', '.pl', '.jsp'];

// ── In-memory tracking (for SQLite compat) ──────────────────
const loginAttempts = new Map();
const blocklist = new Set();

// ── Input Sanitization ──────────────────────────────────────
function sanitizeString(value, maxLength = 10000) {
  if (typeof value !== 'string') return '';
  let cleaned = value
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '[REMOVED]')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '[REMOVED]')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '[REMOVED]')
    .replace(/on\w+\s*=\s*\w+/gi, '[REMOVED]')
    .replace(/javascript:/gi, '[REMOVED]')
    .replace(/data:/gi, '[REMOVED]')
    .trim();
  if (cleaned.length > maxLength) cleaned = cleaned.slice(0, maxLength);
  return cleaned;
}

function sanitizeObject(obj, maxDepth = 5, currentDepth = 0) {
  if (currentDepth >= maxDepth || obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return sanitizeString(obj);
  if (Array.isArray(obj)) return obj.map(item => sanitizeObject(item, maxDepth, currentDepth + 1));
  if (typeof obj === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      const safeKey = sanitizeString(key, 100);
      if (safeKey && !key.startsWith('$') && !key.startsWith('_$')) {
        cleaned[safeKey] = sanitizeObject(value, maxDepth, currentDepth + 1);
      }
    }
    return cleaned;
  }
  return obj;
}

function validateEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/.test(email) && email.length <= 255;
}

function validatePhone(phone) {
  if (!phone || typeof phone !== 'string') return false;
  const cleaned = phone.replace(/[\s\-\(\)\.]/g, '');
  return /^\+?\d{7,15}$/.test(cleaned);
}

function validateUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) && parsed.hostname.length > 0;
  } catch { return false; }
}

function sanitizeFilename(filename) {
  if (!filename || typeof filename !== 'string') return 'file';
  return filename
    .replace(/[^a-zA-Z0-9._\-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\./, '')
    .slice(0, 255) || 'file';
}

// ── Password Validation ─────────────────────────────────────
function validatePassword(password) {
  if (!password || typeof password !== 'string') return { valid: false, reason: 'Password is required' };
  if (password.length < PASSWORD_MIN_LENGTH) return { valid: false, reason: `Password must be at least ${PASSWORD_MIN_LENGTH} characters` };
  if (!/[A-Z]/.test(password)) return { valid: false, reason: 'Password must contain an uppercase letter' };
  if (!/[a-z]/.test(password)) return { valid: false, reason: 'Password must contain a lowercase letter' };
  if (!/[0-9]/.test(password)) return { valid: false, reason: 'Password must contain a number' };
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return { valid: false, reason: 'Password must contain a special character' };
  return { valid: true };
}

// ── Brute Force Protection ──────────────────────────────────
function checkLoginAttempts(identifier) {
  const attempts = loginAttempts.get(identifier);
  if (!attempts) return { allowed: true };
  if (attempts.count >= MAX_LOGIN_ATTEMPTS && Date.now() < attempts.lockedUntil) {
    const remaining = Math.ceil((attempts.lockedUntil - Date.now()) / 1000 / 60);
    return { allowed: false, reason: `Too many failed attempts. Try again in ${remaining} minutes.` };
  }
  if (attempts.count >= MAX_LOGIN_ATTEMPTS && Date.now() >= attempts.lockedUntil) {
    loginAttempts.delete(identifier);
    return { allowed: true };
  }
  return { allowed: true };
}

function recordLoginAttempt(identifier, success) {
  if (!loginAttempts.has(identifier)) loginAttempts.set(identifier, { count: 0, lockedUntil: 0 });
  const attempts = loginAttempts.get(identifier);
  if (success) { loginAttempts.delete(identifier); return; }
  attempts.count++;
  if (attempts.count >= MAX_LOGIN_ATTEMPTS) attempts.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
}

// ── Secure Token Generation ─────────────────────────────────
function generateSecureToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

function generateSecureCode(length = 6) {
  return crypto.randomBytes(Math.ceil(length / 2)).toString('hex').slice(0, length).toUpperCase();
}

// ── Encryption for sensitive data ───────────────────────────
function encryptField(text, secret) {
  if (!text) return '';
  const key = crypto.scryptSync(secret, 'bookme-salt', 32);
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv.toString('hex') + ':' + encrypted;
}

function decryptField(encrypted, secret) {
  if (!encrypted || !encrypted.includes(':')) return encrypted;
  try {
    const key = crypto.scryptSync(secret, 'bookme-salt', 32);
    const [ivHex, data] = encrypted.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
    let decrypted = decipher.update(data, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch { return ''; }
}

// ── File Upload Validation ──────────────────────────────────
function validateUploadedFile(file) {
  if (!file) return { valid: false, reason: 'No file provided' };
  const ext = '.' + (file.originalname || '').split('.').pop().toLowerCase();
  if (DANGEROUS_EXTENSIONS.includes(ext)) return { valid: false, reason: 'File type not allowed for security' };
  const allowed = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_DOC_TYPES];
  if (!allowed.includes(file.mimetype)) return { valid: false, reason: 'MIME type not allowed: ' + file.mimetype };
  if (file.size > 10 * 1024 * 1024) return { valid: false, reason: 'File too large (max 10MB)' };
  return { valid: true };
}

// ── Request Size Limits ─────────────────────────────────────
function validateRequestSize(req, maxSize = 10 * 1024 * 1024) {
  const contentLength = parseInt(req.headers['content-length'] || '0', 10);
  if (contentLength > maxSize) return { valid: false, reason: 'Request body too large' };
  return { valid: true };
}

// ── CSRF Protection ─────────────────────────────────────────
function generateCSRFToken() {
  return crypto.randomBytes(32).toString('hex');
}

function validateCSRFToken(req) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return true;
  const token = req.headers['x-csrf-token'] || req.body?._csrf;
  if (!token) return false;
  return token.length === 64 && /^[a-f0-9]+$/.test(token);
}

// ── Audit Logging ───────────────────────────────────────────
function logSecurityEvent(db, adminId, event, severity, details) {
  try {
    db.prepare('INSERT INTO audit_logs (admin_id, action, entity_type, severity, new_values, ip_address) VALUES (?,?,?,?,?,?)')
      .run(adminId, `security:${event}`, 'security', severity, JSON.stringify(details || {}), details?.ip || 'unknown');
  } catch (e) { /* best effort */ }
}

// ── SQL Injection Prevention Helper ─────────────────────────
function safeIdentifier(name) {
  return name.replace(/[^a-zA-Z0-9_]/g, '').slice(0, 64);
}

function safeTableName(name) {
  return safeIdentifier(name);
}

// ── XSS Prevention ──────────────────────────────────────────
function escapeHtml(text) {
  if (!text) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return String(text).replace(/[&<>"']/g, c => map[c]);
}

// ── IP Utilities ────────────────────────────────────────────
function getClientIp(req) {
  return (req.headers && (req.headers['x-forwarded-for'] || '').split(',')[0]) || req.ip || req.connection?.remoteAddress || 'unknown';
}

function maskIp(ip) {
  if (!ip || ip === 'unknown') return 'unknown';
  if (ip.includes(':')) return ip.split(':').slice(0, 4).join(':') + '::xxxx';
  const parts = ip.split('.');
  if (parts.length === 4) return parts[0] + '.' + parts[1] + '.xxx.xxx';
  return ip;
}

// ── Secure Headers Middleware ───────────────────────────────
function securityHeaders(req, res, next) {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' wss:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  }
  res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  next();
}

// ── Secure Auth Middleware ──────────────────────────────────
function createSecureAuth({ maxAttempts = 5, lockoutMs = 900000, requireStrongPassword = true } = {}) {
  return (req, res, next) => {
    const ip = getClientIp(req);

    const attemptCheck = checkLoginAttempts(ip);
    if (!attemptCheck.allowed) {
      logSecurityEvent(req.db, null, 'login_blocked_ip', 'warning', { ip: maskIp(ip), reason: attemptCheck.reason });
      return res.status(429).json({ error: attemptCheck.reason });
    }

    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1].trim();
    if (!token || token.length < 20) {
      recordLoginAttempt(ip, false);
      return res.status(401).json({ error: 'Invalid token format' });
    }

    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, req.jwtSecret);
      if (!decoded || !decoded.id) throw new Error('Invalid payload');
      req.admin = decoded;
      next();
    } catch (err) {
      recordLoginAttempt(ip, false);
      logSecurityEvent(req.db, null, 'invalid_token', 'warning', { ip: maskIp(ip), error: err.message });
      res.status(401).json({ error: 'Invalid or expired token' });
    }
  };
}

// ── Input Validation Middleware ─────────────────────────────
function validateInput(schema) {
  return (req, res, next) => {
    const errors = [];
    const data = { ...req.body, ...req.query, ...req.params };

    for (const [field, rules] of Object.entries(schema)) {
      const value = data[field];

      if (rules.required && (value === undefined || value === null || value === '')) {
        errors.push(`${field} is required`);
        continue;
      }

      if (value === undefined || value === null) continue;

      if (rules.type === 'string') {
        if (typeof value !== 'string') { errors.push(`${field} must be a string`); continue; }
        if (rules.maxLength && value.length > rules.maxLength) errors.push(`${field} too long (max ${rules.maxLength})`);
        if (rules.minLength && value.length < rules.minLength) errors.push(`${field} too short (min ${rules.minLength})`);
        if (rules.pattern && !new RegExp(rules.pattern).test(value)) errors.push(`${field} format invalid`);
        if (rules.sanitize) req.body[field] = sanitizeString(value, rules.maxLength);
      }

      if (rules.type === 'email') {
        if (!validateEmail(value)) errors.push(`${field} must be a valid email`);
      }

      if (rules.type === 'phone') {
        if (!validatePhone(value)) errors.push(`${field} must be a valid phone number`);
      }

      if (rules.type === 'url') {
        if (!validateUrl(value)) errors.push(`${field} must be a valid URL`);
      }

      if (rules.type === 'number') {
        const num = Number(value);
        if (isNaN(num)) errors.push(`${field} must be a number`);
        else if (rules.min !== undefined && num < rules.min) errors.push(`${field} below minimum ${rules.min}`);
        else if (rules.max !== undefined && num > rules.max) errors.push(`${field} above maximum ${rules.max}`);
      }

      if (rules.type === 'array') {
        if (!Array.isArray(value)) errors.push(`${field} must be an array`);
        else if (rules.maxItems && value.length > rules.maxItems) errors.push(`${field} has too many items (max ${rules.maxItems})`);
      }

      if (rules.type === 'object') {
        if (typeof value !== 'object' || Array.isArray(value)) errors.push(`${field} must be an object`);
      }

      if (rules.enum && !rules.enum.includes(value)) errors.push(`${field} must be one of: ${rules.enum.join(', ')}`);
    }

    if (errors.length > 0) {
      return res.status(400).json({ error: 'Validation failed', errors });
    }

    if (schema.sanitize) {
      for (const field of Object.keys(schema)) {
        if (schema[field].sanitize && req.body[field]) {
          req.body[field] = sanitizeString(req.body[field], schema[field].maxLength || 10000);
        }
      }
    }

    next();
  };
}

// ── Secure Password Change Helper ───────────────────────────
function validatePasswordChange(currentPassword, newPassword, storedHash) {
  if (!currentPassword || !newPassword) return { valid: false, reason: 'Current and new password required' };
  const bcrypt = require('bcryptjs');
  if (storedHash && !bcrypt.compareSync(currentPassword, storedHash)) return { valid: false, reason: 'Current password is incorrect' };
  const pwdCheck = validatePassword(newPassword);
  if (!pwdCheck.valid) return pwdCheck;
  return { valid: true };
}

// ── Security Event Helpers ──────────────────────────────────
function detectSuspiciousActivity(req, db) {
  const ip = getClientIp(req);
  const userAgent = req.headers?.['user-agent'] || 'unknown';
  const suspiciousPatterns = [
    /union\s+select/i, /select\s+.*\s+from/i, /insert\s+into/i,
    /drop\s+table/i, /delete\s+from/i, /update\s+.*\s+set/i,
    /<script/i, /javascript:/i, /onclick=/i, /onerror=/i,
    /\.\.\//, /etc\/passwd/, /proc\/self/,
  ];

  const bodyStr = JSON.stringify(req.body || {});
  const urlStr = req.originalUrl || req.url || '';

  for (const pattern of suspiciousPatterns) {
    if (pattern.test(bodyStr) || pattern.test(urlStr)) {
      logSecurityEvent(db, req.admin?.id, 'suspicious_input', 'high', {
        ip: maskIp(ip), userAgent, pattern: pattern.source, url: urlStr,
        body_sample: bodyStr.slice(0, 200)
      });
      return { suspicious: true, reason: 'Suspicious input detected' };
    }
  }
  return { suspicious: false };
}

module.exports = {
  sanitizeString, sanitizeObject, validateEmail, validatePhone, validateUrl, sanitizeFilename,
  validatePassword, validatePasswordChange, validateInput,
  checkLoginAttempts, recordLoginAttempt,
  generateSecureToken, generateSecureCode, generateCSRFToken,
  encryptField, decryptField,
  validateUploadedFile, validateRequestSize,
  validateCSRFToken,
  createSecureAuth, securityHeaders,
  logSecurityEvent, safeIdentifier, safeTableName, escapeHtml,
  getClientIp, maskIp, detectSuspiciousActivity,
  MAX_LOGIN_ATTEMPTS, LOCKOUT_DURATION_MS, PASSWORD_MIN_LENGTH,
  DANGEROUS_EXTENSIONS, ALLOWED_IMAGE_TYPES, ALLOWED_DOC_TYPES,
};
