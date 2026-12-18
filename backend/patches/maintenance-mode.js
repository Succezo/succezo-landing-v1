// ============================================================
//  MAINTENANCE MODE
//  Backend toggle + frontend page
// ============================================================

module.exports.schema = `
  CREATE TABLE IF NOT EXISTS maintenance_mode (
    id TEXT PRIMARY KEY,
    enabled INTEGER DEFAULT 0,
    message TEXT DEFAULT 'We are performing scheduled maintenance. Please check back soon.',
    allowed_ips TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  )
`;

module.exports.seed = function(db) {
  try {
    db.prepare("INSERT OR IGNORE INTO maintenance_mode (id, enabled) VALUES ('global', 0)").run();
  } catch(e) { /* ignore */ }
};

module.exports.init = function initMaintenanceMode(app, db, auth, audit, uuidv4) {

  // ── Maintenance mode middleware ────────────────────────────
  app.use((req, res, next) => {
    try {
      const mode = db.prepare("SELECT * FROM maintenance_mode WHERE id = 'global'").get();
      if (mode && mode.enabled === 1) {
        // Allow maintenance bypass for authorized users
        const token = req.headers.authorization?.replace('Bearer ', '');
        if (token) {
          try {
            const decoded = require('jsonwebtoken').verify(token, process.env.JWT_SECRET);
            if (decoded && decoded.role === 'admin') return next();
          } catch (e) { /* continue to maintenance page */ }
        }

        // Serve maintenance page for HTML requests
        const accept = req.headers.accept || '';
        if (accept.includes('text/html')) {
          return res.status(503).send(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>Under Maintenance</title>
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <style>
                  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
                  .container { text-align: center; color: white; padding: 2rem; }
                  h1 { font-size: 3rem; margin-bottom: 1rem; }
                  p { font-size: 1.2rem; opacity: 0.9; max-width: 500px; margin: 0 auto 2rem; }
                  .status { display: inline-block; padding: 0.5rem 1rem; background: rgba(255,255,255,0.2); border-radius: 50px; font-size: 0.9rem; }
                </style>
              </head>
              <body>
                <div class="container">
                  <div style="font-size: 4rem; margin-bottom: 1rem;">🔧</div>
                  <h1>Under Maintenance</h1>
                  <p>${mode.message || 'We are performing scheduled maintenance. Please check back soon.'}</p>
                  <div class="status">We'll be back shortly</div>
                </div>
              </body>
            </html>
          `);
        }
        return res.status(503).json({ error: 'Maintenance in progress', message: mode.message });
      }
      next();
    } catch (e) { next(); }
  });

  // ── Toggle maintenance mode ────────────────────────────────
  app.post('/api/admin/maintenance', auth, (req, res) => {
    try {
      const { enabled, message } = req.body;
      db.prepare(
        "UPDATE maintenance_mode SET enabled = ?, message = COALESCE(?, message), updated_at = ? WHERE id = 'global'"
      ).run(enabled ? 1 : 0, message || null, new Date().toISOString());
      audit(req, 'maintenance_toggle', { enabled: !!enabled });
      res.json({ message: enabled ? 'Maintenance mode enabled' : 'Maintenance mode disabled', enabled: !!enabled });
    } catch (e) {
      res.status(500).json({ error: 'Failed to toggle maintenance mode' });
    }
  });

  // ── Get maintenance mode status ────────────────────────────
  app.get('/api/admin/maintenance', auth, (req, res) => {
    try {
      const mode = db.prepare("SELECT * FROM maintenance_mode WHERE id = 'global'").get();
      res.json({ enabled: !!mode?.enabled, message: mode?.message });
    } catch (e) {
      res.status(500).json({ error: 'Failed to get maintenance status' });
    }
  });
};
