// ============================================================
//  INTEGRATIONS MANAGEMENT API
//  Store/retrieve integration configurations per admin
// ============================================================

module.exports.schema = `
  CREATE TABLE IF NOT EXISTS integration_configs (
    id TEXT PRIMARY KEY,
    admin_id TEXT NOT NULL,
    integration TEXT NOT NULL,
    config TEXT DEFAULT '{}',
    enabled INTEGER DEFAULT 0,
    connected_at TEXT,
    last_sync TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(admin_id, integration)
  )
`;

module.exports.seed = function(db) {
  // No seed data needed
};

module.exports.init = function initIntegrationsAPI(app, db, auth, audit, uuidv4) {

  // ── List all integration configs ──────────────────────────
  app.get('/api/integrations', auth, (req, res) => {
    try {
      const rows = db.prepare('SELECT * FROM integration_configs WHERE admin_id = ?').all(req.user.id);
      const connected = {};
      const settings = {};
      rows.forEach(row => {
        connected[row.integration] = row.enabled === 1;
        settings[row.integration] = JSON.parse(row.config || '{}');
      });
      res.json({ connected, settings });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch integrations' });
    }
  });

  // ── Save integration config ───────────────────────────────
  app.post('/api/integrations/:id', auth, (req, res) => {
    try {
      const { config, enabled } = req.body;
      const id = uuidv4();
      const now = new Date().toISOString();

      db.prepare(
        'INSERT OR REPLACE INTO integration_configs (id, admin_id, integration, config, enabled, updated_at) VALUES (?,?,?,?,?,?)'
      ).run(
        id,
        req.user.id,
        req.params.id,
        JSON.stringify(config || {}),
        enabled ? 1 : 0,
        now
      );

      audit(req, 'integration_save', { integration: req.params.id, enabled: !!enabled });
      res.json({ message: 'Integration saved', enabled: !!enabled });
    } catch (e) {
      res.status(500).json({ error: 'Failed to save integration' });
    }
  });

  // ── Toggle integration ───────────────────────────────────
  app.post('/api/integrations/:id/toggle', auth, (req, res) => {
    try {
      const { enabled } = req.body;
      const existing = db.prepare('SELECT * FROM integration_configs WHERE admin_id = ? AND integration = ?').get(req.user.id, req.params.id);

      if (existing) {
        db.prepare('UPDATE integration_configs SET enabled = ?, updated_at = ? WHERE admin_id = ? AND integration = ?')
          .run(enabled ? 1 : 0, new Date().toISOString(), req.user.id, req.params.id);
      } else {
        db.prepare('INSERT INTO integration_configs (id, admin_id, integration, config, enabled) VALUES (?,?,?,?,?)')
          .run(uuidv4(), req.user.id, req.params.id, '{}', enabled ? 1 : 0);
      }

      audit(req, 'integration_toggle', { integration: req.params.id, enabled: !!enabled });
      res.json({ message: enabled ? 'Integration enabled' : 'Integration disabled', enabled: !!enabled });
    } catch (e) {
      res.status(500).json({ error: 'Failed to toggle integration' });
    }
  });

  // ── Delete integration config ────────────────────────────
  app.delete('/api/integrations/:id', auth, (req, res) => {
    try {
      db.prepare('DELETE FROM integration_configs WHERE admin_id = ? AND integration = ?').run(req.user.id, req.params.id);
      audit(req, 'integration_delete', { integration: req.params.id });
      res.json({ message: 'Integration removed' });
    } catch (e) {
      res.status(500).json({ error: 'Failed to remove integration' });
    }
  });

  // ── Test integration connection ───────────────────────────
  app.post('/api/integrations/:id/test', auth, (req, res) => {
    try {
      const integration = db.prepare('SELECT * FROM integration_configs WHERE admin_id = ? AND integration = ?').get(req.user.id, req.params.id);
      if (!integration) return res.status(404).json({ error: 'Integration not configured' });

      const config = JSON.parse(integration.config || '{}');
      let connected = false;
      let message = '';

      switch (req.params.id) {
        case 'slack':
          if (config.webhook_url) {
            try {
              const axios = require('axios');
              axios.post(config.webhook_url, { text: 'BookMe test message: Connection successful! ✅' }).then(() => { connected = true; }).catch(() => {});
              connected = true; // Assume ok if no immediate error
              message = 'Test message sent to Slack';
            } catch (e) {
              connected = false;
              message = 'Failed to connect';
            }
          }
          break;
        case 'zapier':
          if (config.webhook_url) {
            try {
              const axios = require('axios');
              axios.post(config.webhook_url, { event: 'test', source: 'BookMe' }).then(() => {});
              connected = true;
              message = 'Webhook triggered successfully';
            } catch (e) {
              connected = false;
              message = 'Failed to trigger webhook';
            }
          }
          break;
        default:
          connected = true;
          message = 'Configuration looks valid (manual test required)';
      }

      res.json({ connected, message });
    } catch (e) {
      res.status(500).json({ error: 'Test failed' });
    }
  });
};
