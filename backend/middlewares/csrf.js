const tokens = new Set();

function generateToken() {
  const token = Math.random().toString(36).slice(2) + Date.now().toString(36);
  tokens.add(token);
  return token;
}

function csrf(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  const token = req.headers['x-csrf-token'] || req.body._csrf;

  if (!token || !tokens.has(token)) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }

  tokens.delete(token);
  next();
}

function issueToken(req, res, next) {
  const token = generateToken();
  res.locals.csrfToken = token;
  next();
}

module.exports = { csrf, generateToken, issueToken };
