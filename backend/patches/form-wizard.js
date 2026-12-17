/**
 * FORM WIZARD BUILDER — Multi-step forms with conditional logic
 * Handles: form creation, steps, fields, conditional logic, submissions, chat-wizard mode
 */
const formWizard = {
  schema: `
CREATE TABLE IF NOT EXISTS form_wizards (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  mode            TEXT DEFAULT 'form',      -- form | wizard | chat | inline
  welcome_message TEXT,
  thank_you_message TEXT DEFAULT 'Thank you! Your submission has been received.',
  submit_text     TEXT DEFAULT 'Submit',
  progress_bar    INTEGER DEFAULT 1,
  one_page        INTEGER DEFAULT 0,
  redirect_url    TEXT,
  webhook_url     TEXT,
  email_notify    TEXT,
  auto_respond    INTEGER DEFAULT 1,
  captcha_enabled INTEGER DEFAULT 0,
  is_active       INTEGER DEFAULT 1,
  is_multi_step   INTEGER DEFAULT 0,
  steps_json      TEXT DEFAULT '[]',
  settings_json   TEXT DEFAULT '{}',
  style_json      TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS form_fields (
  id              TEXT PRIMARY KEY,
  form_id         TEXT NOT NULL,
  step_id         TEXT,
  type            TEXT NOT NULL,            -- text | email | phone | select | radio | checkbox | textarea | file | date | time | number | rating | signature | address
  label           TEXT NOT NULL,
  placeholder     TEXT,
  help_text       TEXT,
  required        INTEGER DEFAULT 0,
  disabled        INTEGER DEFAULT 0,
  hidden          INTEGER DEFAULT 0,
  options_json    TEXT DEFAULT '[]',        -- for select/radio/checkbox
  validation_json TEXT DEFAULT '{}',
  conditional_json TEXT DEFAULT '{}',       -- show/hide based on other field values
  width           TEXT DEFAULT 'full',      -- full | half | third
  css_class       TEXT,
  sort_order      INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS form_submissions (
  id              TEXT PRIMARY KEY,
  form_id         TEXT NOT NULL,
  data_json       TEXT DEFAULT '{}',
  step_data_json  TEXT DEFAULT '{}',
  current_step    INTEGER DEFAULT 0,
  ip_address      TEXT,
  user_agent      TEXT,
  referrer        TEXT,
  source          TEXT,
  utm_params      TEXT DEFAULT '{}',
  contact_id      TEXT,
  lead_id         TEXT,
  status          TEXT DEFAULT 'completed', -- started | completed | abandoned
  meta_json       TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  completed_at    TEXT
);
CREATE TABLE IF NOT EXISTS form_analytics (
  id              TEXT PRIMARY KEY,
  form_id         TEXT NOT NULL,
  date            TEXT DEFAULT (date('now')),
  views           INTEGER DEFAULT 0,
  starts          INTEGER DEFAULT 0,
  completions     INTEGER DEFAULT 0,
  abandonments    INTEGER DEFAULT 0,
  avg_time_secs   REAL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE(form_id, date)
);
CREATE TABLE IF NOT EXISTS chat_wizard_sessions (
  id              TEXT PRIMARY KEY,
  form_id         TEXT NOT NULL,
  visitor_name    TEXT,
  visitor_email   TEXT,
  visitor_phone   TEXT,
  messages_json   TEXT DEFAULT '[]',
  current_field   TEXT,
  collected_data  TEXT DEFAULT '{}',
  is_completed    INTEGER DEFAULT 0,
  ip_address      TEXT,
  user_agent      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  completed_at    TEXT
);
CREATE INDEX IF NOT EXISTS idx_form_wizards_admin ON form_wizards(admin_id);
CREATE INDEX IF NOT EXISTS idx_form_submissions_form ON form_submissions(form_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_form ON chat_wizard_sessions(form_id);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO form_wizards (id, admin_id, title, mode, is_multi_step, steps_json, welcome_message, thank_you_message)
      VALUES ('fw_demo', 'global', 'Contact Form', 'wizard', 1,
        '[{"id":"step1","title":"Personal Info","fields":["name","email","phone"]},{"id":"step2","title":"Message","fields":["subject","message"]}]',
        'Hi! Let us get to know you.', 'Thanks for reaching out!')`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager']);

    // ── CRUD ───────────────────────────────────────────────
    app.get('/api/form-wizards', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM form_wizards WHERE admin_id = ? ORDER BY created_at DESC').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, steps_json: JSON.parse(r.steps_json || '[]'), settings_json: JSON.parse(r.settings_json || '{}'), style_json: JSON.parse(r.style_json || '{}') })));
    });

    app.get('/api/form-wizards/:id', requireAuth, (req, res) => {
      const row = db.prepare('SELECT * FROM form_wizards WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!row) return res.status(404).json({ error: 'Not found' });
      const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? ORDER BY sort_order').all(req.params.id);
      res.json({ ...row, steps_json: JSON.parse(row.steps_json || '[]'), settings_json: JSON.parse(row.settings_json || '{}'), style_json: JSON.parse(row.style_json || '{}'), fields: fields.map(f => ({ ...f, options_json: JSON.parse(f.options_json || '[]'), validation_json: JSON.parse(f.validation_json || '{}'), conditional_json: JSON.parse(f.conditional_json || '{}') })) });
    });

    app.post('/api/form-wizards', requireAuth, (req, res) => {
      const id = uuidv4();
      const { title, description, mode, welcome_message, thank_you_message, submit_text, progress_bar, one_page, redirect_url, webhook_url, email_notify, auto_respond, captcha_enabled, is_multi_step, steps_json, settings_json, style_json } = req.body;
      db.prepare('INSERT INTO form_wizards (id, admin_id, title, description, mode, welcome_message, thank_you_message, submit_text, progress_bar, one_page, redirect_url, webhook_url, email_notify, auto_respond, captcha_enabled, is_multi_step, steps_json, settings_json, style_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, title, description || '', mode || 'form', welcome_message || '', thank_you_message || 'Thank you!', submit_text || 'Submit', progress_bar ? 1 : 0, one_page ? 1 : 0, redirect_url || '', webhook_url || '', email_notify || '', auto_respond ? 1 : 0, captcha_enabled ? 1 : 0, is_multi_step ? 1 : 0, JSON.stringify(steps_json || []), JSON.stringify(settings_json || {}), JSON.stringify(style_json || {}));
      audit(req, 'form_wizard_created', { formId: id, title });
      res.json({ id, message: 'Form created' });
    });

    app.put('/api/form-wizards/:id', requireAuth, (req, res) => {
      const { title, description, mode, welcome_message, thank_you_message, submit_text, progress_bar, one_page, redirect_url, webhook_url, email_notify, auto_respond, captcha_enabled, is_multi_step, is_active, steps_json, settings_json, style_json } = req.body;
      db.prepare('UPDATE form_wizards SET title=?, description=?, mode=?, welcome_message=?, thank_you_message=?, submit_text=?, progress_bar=?, one_page=?, redirect_url=?, webhook_url=?, email_notify=?, auto_respond=?, captcha_enabled=?, is_multi_step=?, is_active=?, steps_json=?, settings_json=?, style_json=?, updated_at=datetime("now") WHERE id=? AND admin_id=?').run(title, description || '', mode || 'form', welcome_message || '', thank_you_message || 'Thank you!', submit_text || 'Submit', progress_bar ? 1 : 0, one_page ? 1 : 0, redirect_url || '', webhook_url || '', email_notify || '', auto_respond ? 1 : 0, captcha_enabled ? 1 : 0, is_multi_step ? 1 : 0, is_active ? 1 : 0, JSON.stringify(steps_json || []), JSON.stringify(settings_json || {}), JSON.stringify(style_json || {}), req.params.id, req.user.admin_id);
      audit(req, 'form_wizard_updated', { formId: req.params.id, title });
      res.json({ message: 'Updated' });
    });

    app.delete('/api/form-wizards/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM form_fields WHERE form_id = ?').run(req.params.id);
      db.prepare('DELETE FROM form_wizards WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      audit(req, 'form_wizard_deleted', { formId: req.params.id });
      res.json({ message: 'Deleted' });
    });

    // ── Fields CRUD ─────────────────────────────────────────
    app.post('/api/form-wizards/:id/fields', requireAuth, (req, res) => {
      const id = uuidv4();
      const { step_id, type, label, placeholder, help_text, required, disabled, hidden, options_json, validation_json, conditional_json, width, css_class, sort_order } = req.body;
      db.prepare('INSERT INTO form_fields (id, form_id, step_id, type, label, placeholder, help_text, required, disabled, hidden, options_json, validation_json, conditional_json, width, css_class, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, step_id || '', type, label, placeholder || '', help_text || '', required ? 1 : 0, disabled ? 1 : 0, hidden ? 1 : 0, JSON.stringify(options_json || []), JSON.stringify(validation_json || {}), JSON.stringify(conditional_json || {}), width || 'full', css_class || '', sort_order || 0);
      res.json({ id });
    });

    app.put('/api/form-wizards/:id/fields/:fid', requireAuth, (req, res) => {
      const { step_id, type, label, placeholder, help_text, required, disabled, hidden, options_json, validation_json, conditional_json, width, css_class, sort_order } = req.body;
      db.prepare('UPDATE form_fields SET step_id=?, type=?, label=?, placeholder=?, help_text=?, required=?, disabled=?, hidden=?, options_json=?, validation_json=?, conditional_json=?, width=?, css_class=?, sort_order=? WHERE id=? AND form_id=?').run(step_id || '', type, label, placeholder || '', help_text || '', required ? 1 : 0, disabled ? 1 : 0, hidden ? 1 : 0, JSON.stringify(options_json || []), JSON.stringify(validation_json || {}), JSON.stringify(conditional_json || {}), width || 'full', css_class || '', sort_order || 0, req.params.fid, req.params.id);
      res.json({ message: 'Field updated' });
    });

    app.delete('/api/form-wizards/:id/fields/:fid', requireAuth, (req, res) => {
      db.prepare('DELETE FROM form_fields WHERE id = ? AND form_id = ?').run(req.params.fid, req.params.id);
      res.json({ message: 'Field deleted' });
    });

    // ── Public: Render form ─────────────────────────────────
    app.get('/api/forms/:id/render', (req, res) => {
      const form = db.prepare('SELECT * FROM form_wizards WHERE id = ? AND is_active = 1').get(req.params.id);
      if (!form) return res.status(404).json({ error: 'Form not found' });
      const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? AND hidden = 0 ORDER BY sort_order').all(req.params.id);
      res.json({ ...form, steps_json: JSON.parse(form.steps_json || '[]'), fields: fields.map(f => ({ ...f, options_json: JSON.parse(f.options_json || '[]'), validation_json: JSON.parse(f.validation_json || '{}'), conditional_json: JSON.parse(f.conditional_json || '{}') })) });
    });

    // ── Public: Submit form ─────────────────────────────────
    app.post('/api/forms/:id/submit', (req, res) => {
      const form = db.prepare('SELECT * FROM form_wizards WHERE id = ?').get(req.params.id);
      if (!form) return res.status(404).json({ error: 'Form not found' });

      const id = uuidv4();
      const { step_data, collected_data, current_step, status } = req.body;
      const now = new Date().toISOString();

      db.prepare('INSERT INTO form_submissions (id, form_id, data_json, step_data_json, current_step, ip_address, user_agent, referrer, source, utm_params, status, meta_json, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, JSON.stringify(collected_data || {}), JSON.stringify(step_data || {}), current_step || 0, req.ip, req.get('user-agent') || '', req.get('referrer') || '', req.query.source || 'direct', JSON.stringify(req.query), status || 'completed', JSON.stringify({}), status === 'completed' ? now : null);

      // Update analytics
      db.prepare('INSERT OR IGNORE INTO form_analytics (form_id, date, views) VALUES (?, date("now"), 0)').run(req.params.id);
      if (status === 'completed') {
        db.prepare('UPDATE form_analytics SET completions = completions + 1 WHERE form_id = ? AND date = date("now")').run(req.params.id);
      }

      // Trigger webhook
      if (form.webhook_url) {
        axios.post(form.webhook_url, { formId: req.params.id, submissionId: id, data: collected_data }).catch(() => {});
      }

      // Send notification email
      if (form.email_notify && collected_data) {
        const admin = db.prepare('SELECT email FROM admins WHERE id = ?').get(form.admin_id);
        const notifEngine = require('../shared-notifications.js').get();
        if (admin && notifEngine) {
          notifEngine.sendEmail(admin.email, `New form submission: ${form.title}`, `Form "${form.title}" received new submission. Data: ${JSON.stringify(collected_data)}`);
        }
      }

      // Auto-responder
      if (form.auto_respond && collected_data && collected_data.email) {
        const notifEngine = require('../shared-notifications.js').get();
        if (notifEngine) {
          notifEngine.sendEmail(collected_data.email, form.thank_you_message || 'Thank you!', form.thank_you_message || '');
        }
      }

      audit(req, 'form_submitted', { formId: req.params.id, submissionId: id });
      res.json({ id, message: 'Submitted successfully' });
    });

    // ── Submissions list ────────────────────────────────────
    app.get('/api/form-wizards/:id/submissions', requireAuth, (req, res) => {
      const { status, page = 1, limit = 50 } = req.query;
      let where = 'form_id = ?';
      const params = [req.params.id];
      if (status) { where += ' AND status = ?'; params.push(status); }
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const rows = db.prepare(`SELECT * FROM form_submissions WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(limit), offset);
      const total = db.prepare(`SELECT count(*) as cnt FROM form_submissions WHERE ${where}`).get(...params);
      res.json({ submissions: rows.map(r => ({ ...r, data_json: JSON.parse(r.data_json || '{}'), step_data_json: JSON.parse(r.step_data_json || '{}') })), total: total.cnt, page: parseInt(page) });
    });

    // ── Chat Wizard sessions ────────────────────────────────
    app.get('/api/form-wizards/:id/chat-sessions', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM chat_wizard_sessions WHERE form_id = ? ORDER BY created_at DESC').all(req.params.id);
      res.json(rows.map(r => ({ ...r, messages_json: JSON.parse(r.messages_json || '[]'), collected_data: JSON.parse(r.collected_data || '{}') })));
    });

    app.post('/api/chat-wizard/:formId/start', (req, res) => {
      const form = db.prepare('SELECT * FROM form_wizards WHERE id = ? AND is_active = 1').get(req.params.formId);
      if (!form) return res.status(404).json({ error: 'Form not found' });

      const sessionId = uuidv4();
      const welcome = { role: 'bot', text: form.welcome_message || 'Hello! Let\'s get started.', timestamp: new Date().toISOString() };
      const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? AND hidden = 0 ORDER BY sort_order').all(req.params.formId);

      db.prepare('INSERT INTO chat_wizard_sessions (id, form_id, messages_json, current_field, collected_data, ip_address, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)').run(sessionId, req.params.formId, JSON.stringify([welcome]), fields[0]?.id || '', JSON.stringify({}), req.ip, req.get('user-agent') || '');

      res.json({ sessionId, message: welcome.text, nextField: fields[0] || null });
    });

    app.post('/api/chat-wizard/:sessionId/message', (req, res) => {
      const { message } = req.body;
      const session = db.prepare('SELECT * FROM chat_wizard_sessions WHERE id = ?').get(req.params.sessionId);
      if (!session) return res.status(404).json({ error: 'Session not found' });

      const form = db.prepare('SELECT * FROM form_wizards WHERE id = ?').get(session.form_id);
      const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? AND hidden = 0 ORDER BY sort_order').all(session.form_id);
      const collected = JSON.parse(session.collected_data || '{}');
      const messages = JSON.parse(session.messages_json || '[]');

      // Save user message
      messages.push({ role: 'user', text: message, timestamp: new Date().toISOString() });

      // Collect data based on current field
      const currentFieldId = session.current_field;
      const currentField = fields.find(f => f.id === currentFieldId);
      if (currentField) {
        collected[currentField.label] = message;
      }

      // Move to next field
      const currentIndex = fields.findIndex(f => f.id === currentFieldId);
      const nextField = fields[currentIndex + 1];

      let botReply;
      if (nextField) {
        const fieldLabel = nextField.label;
        const type = nextField.type;
        let questionText = '';

        if (type === 'select' || type === 'radio') {
          const opts = JSON.parse(nextField.options_json || '[]');
          questionText = `${fieldLabel}\n${opts.map((o, i) => `${i + 1}. ${typeof o === 'string' ? o : o.label}`).join('\n')}`;
        } else if (type === 'email') {
          questionText = `Please enter your ${fieldLabel.toLowerCase()}:`;
        } else if (type === 'phone') {
          questionText = `Please enter your phone number:`;
        } else {
          questionText = `${fieldLabel}:`;
        }

        botReply = { role: 'bot', text: questionText, timestamp: new Date().toISOString() };
        db.prepare('UPDATE chat_wizard_sessions SET messages_json = ?, current_field = ?, collected_data = ? WHERE id = ?').run(JSON.stringify(messages), nextField.id, JSON.stringify(collected), req.params.sessionId);
      } else {
        // Completed
        botReply = { role: 'bot', text: form.thank_you_message || 'Thank you!', timestamp: new Date().toISOString() };
        db.prepare('UPDATE chat_wizard_sessions SET messages_json = ?, collected_data = ?, is_completed = 1, completed_at = datetime("now") WHERE id = ?').run(JSON.stringify([...messages, botReply]), JSON.stringify(collected), req.params.sessionId);

        // Save as submission
        const subId = uuidv4();
        db.prepare('INSERT INTO form_submissions (id, form_id, data_json, status, ip_address, user_agent, completed_at) VALUES (?, ?, ?, ?, ?, ?, datetime("now"))').run(subId, session.form_id, JSON.stringify(collected), 'completed', session.ip_address, session.user_agent);
      }

      res.json({ reply: botReply.text, completed: !nextField });
    });

    // ── Analytics ───────────────────────────────────────────
    app.get('/api/form-wizards/:id/analytics', requireAuth, (req, res) => {
      const { days = 30 } = req.query;
      const rows = db.prepare('SELECT * FROM form_analytics WHERE form_id = ? AND date >= date("now", ?) ORDER BY date DESC').all(req.params.id, `-${days} days`);
      const totalSubs = db.prepare('SELECT count(*) as c FROM form_submissions WHERE form_id = ? AND status = "completed"').get(req.params.id);
      const totalStarts = db.prepare('SELECT count(*) as c FROM form_submissions WHERE form_id = ?').get(req.params.id);
      res.json({ daily: rows, totals: { submissions: totalSubs.c, starts: totalStarts.c, completion_rate: totalStarts.c > 0 ? Math.round((totalSubs.c / totalStarts.c) * 100) : 0 } });
    });

    // ── Public embed endpoint ───────────────────────────────
    app.get('/api/forms/embed/:id', (req, res) => {
      const form = db.prepare('SELECT id, title, description, mode, welcome_message, thank_you_message, submit_text, progress_bar, steps_json, style_json FROM form_wizards WHERE id = ? AND is_active = 1').get(req.params.id);
      if (!form) return res.status(404).json({ error: 'Form not found' });
      const fields = db.prepare('SELECT * FROM form_fields WHERE form_id = ? AND hidden = 0 ORDER BY sort_order').all(req.params.id);
      res.json({ ...form, fields: fields.map(f => ({ ...f, options_json: JSON.parse(f.options_json || '[]') })) });
    });
  }
};

module.exports = formWizard;
