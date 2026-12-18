// ============================================================
//  PER-USER RATE LIMITING
//  Rate limits based on authenticated user ID, not just IP
// ============================================================

const path = require('path');
const dataDir = process.env.BOOKME_DATA_DIR || path.join(__dirname, '..', 'data');
require('fs').mkdirSync(dataDir, { recursive: true });
const db = require('better-sqlite3')(path.join(dataDir, 'rate-limits.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS user_rate_limits (
    key TEXT PRIMARY KEY,
    count INTEGER DEFAULT 0,
    reset_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  )
`);

/**
 * Per-user rate limiting middleware
 * @param {Object} options
 * @param {number} options.windowMs - Time window in milliseconds (default: 60000 = 1 min)
 * @param {number} options.max - Max requests per window (default: 100)
 * @param {string} options.keyGenerator - Function to generate the rate limit key
 */
function userRateLimiter(options = {}) {
  const windowMs = options.windowMs || 60 * 1000;
  const max = options.max || 100;
  const keyGenerator = options.keyGenerator || ((req) => `user:${req.user?.id || req.ip || 'unknown'}`);

  return (req, res, next) => {
    const key = keyGenerator(req);
    const now = new Date();
    const resetAt = new Date(now.getTime() + windowMs);

    const row = db.prepare(
      'SELECT count, reset_at FROM user_rate_limits WHERE key = ?'
    ).get(key);

    if (row && new Date(row.reset_at) > now) {
      // Window is still active
      const newCount = row.count + 1;

      if (newCount > max) {
        const retryAfter = Math.ceil((new Date(row.reset_at) - now) / 1000);
        res.setHeader('Retry-After', retryAfter);
        res.setHeader('X-RateLimit-Limit', max);
        res.setHeader('X-RateLimit-Remaining', 0);
        res.setHeader('X-RateLimit-Reset', row.reset_at);

        return res.status(429).json({
          error: 'Too many requests',
          message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
          limit: max,
          reset: row.reset_at,
        });
      }

      db.prepare('UPDATE user_rate_limits SET count = ? WHERE key = ?').run(newCount, key);
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', max - newCount);
      res.setHeader('X-RateLimit-Reset', row.reset_at);
    } else {
      // New window or expired
      db.prepare(
        'INSERT OR REPLACE INTO user_rate_limits (key, count, reset_at) VALUES (?, ?, ?)'
      ).run(key, 1, resetAt.toISOString());

      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', max - 1);
      res.setHeader('X-RateLimit-Reset', resetAt.toISOString());
    }

    next();
  };
}

/**
 * Stricter rate limiter for sensitive endpoints (login, password reset, etc.)
 */
const strictUserLimiter = userRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  keyGenerator: (req) => `strict:${req.user?.id || req.ip || req.connection?.remoteAddress || 'unknown'}`,
});

module.exports = {
  userRateLimiter,
  strictUserLimiter,
};
