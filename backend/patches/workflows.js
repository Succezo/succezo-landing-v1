/**
 * WORKFLOWS — Visual automation engine
 */
const workflows = {
  schema: `
CREATE TABLE IF NOT EXISTS workflows (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  trigger_event   TEXT NOT NULL,
  trigger_conditions TEXT DEFAULT '{}',
  actions_json    TEXT DEFAULT '[]',
  is_active       INTEGER DEFAULT 1,
  execution_count INTEGER DEFAULT 0,
  last_executed   TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_workflows_admin ON workflows(admin_id);
`,
  seed(db) {
    db.exec(`INSERT OR IGNORE INTO workflows (id, admin_id, name, trigger_event, actions_json) VALUES ('wf_demo', 'global', 'Welcome Email', 'form_submitted', '[{"type":"send_email","to":"{{email}}","subject":"Welcome!","body":"Hi {{name}}, thanks for signing up!"}]')`);
  },
  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager']);
    app.get('/api/workflows', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM workflows WHERE admin_id = ?').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, trigger_conditions: JSON.parse(r.trigger_conditions || '{}'), actions_json: JSON.parse(r.actions_json || '[]') })));
    });
    app.post('/api/workflows', requireAuth, (req, res) => {
      const id = uuidv4();
      db.prepare('INSERT INTO workflows (id, admin_id, name, trigger_event, actions_json) VALUES (?,?,?,?,?)').run(id, req.user.admin_id, req.body.name, req.body.trigger_event, JSON.stringify(req.body.actions_json || []));
      audit(req.user.admin_id, 'workflow_create', 'workflow', req.body);
      res.json({ id, ...req.body });
    });
    app.put('/api/workflows/:id', requireAuth, (req, res) => {
      db.prepare('UPDATE workflows SET name = ?, trigger_event = ?, actions_json = ?, is_active = ? WHERE id = ? AND admin_id = ?').run(req.body.name, req.body.trigger_event, JSON.stringify(req.body.actions_json || []), req.body.is_active ? 1 : 0, req.params.id, req.user.admin_id);
      res.json({ success: true });
    });
    app.delete('/api/workflows/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM workflows WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ success: true });
    });
    app.post('/api/workflows/:id/execute', requireAuth, async (req, res) => {
      const wf = db.prepare('SELECT * FROM workflows WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!wf || !wf.is_active) return res.status(404).json({ error: 'Workflow not found or inactive' });
      const actions = JSON.parse(wf.actions_json || '[]');
      const results = [];
      for (const action of actions) {
        try {
          const integrationHub = require('./integrations-hub.js');
          const result = await integrationHub.dispatchIntegration({ provider: 'system', category: action.type, config_json: '{}', admin_id: req.user.admin_id }, action.type, req.body.data || {}, db);
          results.push({ action: action.type, result });
        } catch (err) {
          results.push({ action: action.type, error: err.message });
        }
      }
      db.prepare('UPDATE workflows SET execution_count = COALESCE(execution_count,0)+1, last_executed = datetime("now") WHERE id = ?').run(req.params.id);
      res.json({ workflow: wf.name, results });
    });
  }
};

module.exports = workflows;
