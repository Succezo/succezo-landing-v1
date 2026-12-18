const crypto = require('crypto');
const tokens = new Map();
function generateToken() {
  const now = Date.now();
  for (const [token, expires] of tokens) if (expires <= now) tokens.delete(token);
  const token = crypto.randomBytes(32).toString('hex');
  tokens.set(token, now + 3600000);
  return token;
}
function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  // Authentication uses explicit Bearer headers, never ambient cookies.
  // Protect browser submissions by origin; non-browser callbacks retain their own authentication.
  const origin = req.headers.origin;
  const allowed = new Set((process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean));
  if (process.env.FRONTEND_URL) allowed.add(process.env.FRONTEND_URL.replace(/\/$/, ''));
  allowed.add(req.protocol + '://' + req.get('host'));
  if (process.env.NODE_ENV !== 'production') {
    allowed.add('http://localhost:5173'); allowed.add('http://localhost:3000');
    allowed.add('http://127.0.0.1:5173'); allowed.add('http://127.0.0.1:3000');
  }
  if ((origin && !allowed.has(origin)) || (!origin && req.headers['sec-fetch-site'] === 'cross-site')) {
    return res.status(403).json({ error: 'Request origin is not allowed' });
  }
  return next();
}
function issueToken(req, res, next) { res.locals.csrfToken = generateToken(); next(); }
module.exports = { csrf, generateToken, issueToken };
