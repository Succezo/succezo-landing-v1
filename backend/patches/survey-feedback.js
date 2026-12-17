/**
 * SURVEY & FEEDBACK BUILDER — Create surveys, polls, feedback forms
 * Embed on landing pages, track responses, NPS scoring
 */
const surveyBuilder = {
  schema: `
CREATE TABLE IF NOT EXISTS surveys (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  title           TEXT NOT NULL,
  description     TEXT,
  type            TEXT DEFAULT 'survey',       -- survey | poll | feedback | nps
  welcome_message TEXT,
  thank_you_message TEXT DEFAULT 'Thank you for your feedback!',
  redirect_url    TEXT,
  is_active       INTEGER DEFAULT 1,
  is_anonymous    INTEGER DEFAULT 0,
  allow_multiple  INTEGER DEFAULT 0,
  close_date      TEXT,
  settings_json   TEXT DEFAULT '{}',
  style_json      TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS survey_questions (
  id              TEXT PRIMARY KEY,
  survey_id       TEXT NOT NULL,
  type            TEXT NOT NULL,               -- text | textarea | radio | checkbox | select | rating | nps | matrix | file | date
  label           TEXT NOT NULL,
  description     TEXT,
  required        INTEGER DEFAULT 0,
  options_json    TEXT DEFAULT '[]',
  logic_json      TEXT DEFAULT '{}',           -- conditional display logic
  weight          REAL DEFAULT 1,             -- for scoring
  sort_order      INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS survey_responses (
  id              TEXT PRIMARY KEY,
  survey_id       TEXT NOT NULL,
  data_json       TEXT DEFAULT '{}',
  score           REAL,                        -- calculated score (NPS, etc.)
  nps_category    TEXT,                        -- promoter | passive | detractor
  contact_id      TEXT,
  ip_address      TEXT,
  user_agent      TEXT,
  completed_at    TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS survey_analytics (
  id              TEXT PRIMARY KEY,
  survey_id       TEXT NOT NULL,
  date            TEXT DEFAULT (date('now')),
  views           INTEGER DEFAULT 0,
  starts          INTEGER DEFAULT 0,
  completions     INTEGER DEFAULT 0,
  avg_score       REAL DEFAULT 0,
  UNIQUE(survey_id, date)
);
CREATE TABLE IF NOT EXISTS feedback_entries (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  source          TEXT,                        -- survey | chat | email | whatsapp | manual
  survey_id       TEXT,
  contact_id      TEXT,
  rating          INTEGER,                     -- 1-5
  nps_score       INTEGER,                     -- 0-10
  category        TEXT,                        -- bug | feature | general | complaint
  message         TEXT,
  status          TEXT DEFAULT 'new',          -- new | read | in_progress | resolved
  priority        TEXT DEFAULT 'medium',
  assigned_to     TEXT,
  response        TEXT,
  resolved_at     TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_surveys_admin ON surveys(admin_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey ON survey_responses(survey_id);
CREATE INDEX IF NOT EXISTS idx_feedback_admin ON feedback_entries(admin_id);
`,

  seed(db) {
    db.exec(`INSERT OR IGNORE INTO surveys (id, admin_id, title, type, description) VALUES ('survey_demo', 'global', 'Customer Satisfaction', 'nps', 'Rate your experience with us')`);
    db.exec(`INSERT OR IGNORE INTO survey_questions (id, survey_id, type, label, required, sort_order) VALUES ('sq_demo', 'survey_demo', 'nps', 'How likely are you to recommend us?', 1, 1)`);
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager', 'agent']);

    // ── Surveys CRUD ───────────────────────────────────────
    app.get('/api/surveys', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM surveys WHERE admin_id = ? ORDER BY created_at DESC').all(req.user.admin_id);
      res.json(rows.map(r => ({ ...r, settings_json: JSON.parse(r.settings_json || '{}'), style_json: JSON.parse(r.style_json || '{}') })));
    });

    app.get('/api/surveys/:id', requireAuth, (req, res) => {
      const survey = db.prepare('SELECT * FROM surveys WHERE id = ? AND admin_id = ?').get(req.params.id, req.user.admin_id);
      if (!survey) return res.status(404).json({ error: 'Not found' });
      const questions = db.prepare('SELECT * FROM survey_questions WHERE survey_id = ? ORDER BY sort_order').all(req.params.id);
      const analytics = db.prepare('SELECT * FROM survey_analytics WHERE survey_id = ? AND date >= date("now", "-30 days") ORDER BY date DESC').all(req.params.id);
      const responseCount = db.prepare('SELECT count(*) as c FROM survey_responses WHERE survey_id = ?').get(req.params.id);
      res.json({ ...survey, questions: questions.map(q => ({ ...q, options_json: JSON.parse(q.options_json || '[]'), logic_json: JSON.parse(q.logic_json || '{}') })), analytics, responseCount: responseCount.c });
    });

    app.post('/api/surveys', requireAuth, (req, res) => {
      const id = uuidv4();
      const { title, description, type, welcome_message, thank_you_message, redirect_url, is_active, is_anonymous, allow_multiple, close_date, settings_json, style_json } = req.body;
      db.prepare('INSERT INTO surveys (id, admin_id, title, description, type, welcome_message, thank_you_message, redirect_url, is_active, is_anonymous, allow_multiple, close_date, settings_json, style_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, title, description || '', type || 'survey', welcome_message || '', thank_you_message || 'Thank you!', redirect_url || '', is_active ? 1 : 0, is_anonymous ? 1 : 0, allow_multiple ? 1 : 0, close_date || '', JSON.stringify(settings_json || {}), JSON.stringify(style_json || {}));
      audit(req, 'survey_created', { surveyId: id, title });
      res.json({ id });
    });

    app.put('/api/surveys/:id', requireAuth, (req, res) => {
      const { title, description, type, welcome_message, thank_you_message, redirect_url, is_active, is_anonymous, allow_multiple, close_date, settings_json, style_json } = req.body;
      db.prepare('UPDATE surveys SET title=?, description=?, type=?, welcome_message=?, thank_you_message=?, redirect_url=?, is_active=?, is_anonymous=?, allow_multiple=?, close_date=?, settings_json=?, style_json=? WHERE id=? AND admin_id=?').run(title, description || '', type || 'survey', welcome_message || '', thank_you_message || 'Thank you!', redirect_url || '', is_active ? 1 : 0, is_anonymous ? 1 : 0, allow_multiple ? 1 : 0, close_date || '', JSON.stringify(settings_json || {}), JSON.stringify(style_json || {}), req.params.id, req.user.admin_id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/surveys/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM survey_questions WHERE survey_id = ?').run(req.params.id);
      db.prepare('DELETE FROM surveys WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Questions CRUD ─────────────────────────────────────
    app.post('/api/surveys/:id/questions', requireAuth, (req, res) => {
      const id = uuidv4();
      const { type, label, description, required, options_json, logic_json, weight, sort_order } = req.body;
      db.prepare('INSERT INTO survey_questions (id, survey_id, type, label, description, required, options_json, logic_json, weight, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.params.id, type, label, description || '', required ? 1 : 0, JSON.stringify(options_json || []), JSON.stringify(logic_json || {}), weight || 1, sort_order || 0);
      res.json({ id });
    });

    app.put('/api/surveys/:id/questions/:qid', requireAuth, (req, res) => {
      const { type, label, description, required, options_json, logic_json, weight, sort_order } = req.body;
      db.prepare('UPDATE survey_questions SET type=?, label=?, description=?, required=?, options_json=?, logic_json=?, weight=?, sort_order=? WHERE id=? AND survey_id=?').run(type, label, description || '', required ? 1 : 0, JSON.stringify(options_json || []), JSON.stringify(logic_json || {}), weight || 1, sort_order || 0, req.params.qid, req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/surveys/:id/questions/:qid', requireAuth, (req, res) => {
      db.prepare('DELETE FROM survey_questions WHERE id = ? AND survey_id = ?').run(req.params.qid, req.params.id);
      res.json({ message: 'Deleted' });
    });

    // ── Public: Submit response ────────────────────────────
    app.get('/api/surveys/:id/take', (req, res) => {
      const survey = db.prepare('SELECT * FROM surveys WHERE id = ? AND is_active = 1').get(req.params.id);
      if (!survey) return res.status(404).json({ error: 'Survey not found' });
      const questions = db.prepare('SELECT * FROM survey_questions WHERE survey_id = ? ORDER BY sort_order').all(req.params.id);
      res.json({ ...survey, questions: questions.map(q => ({ ...q, options_json: JSON.parse(q.options_json || '[]') })) });
    });

    app.post('/api/surveys/:id/responses', (req, res) => {
      const survey = db.prepare('SELECT * FROM surveys WHERE id = ?').get(req.params.id);
      if (!survey) return res.status(404).json({ error: 'Not found' });

      const id = uuidv4();
      const { data, score } = req.body;

      // Calculate NPS category
      let npsCategory = null;
      if (survey.type === 'nps' && score !== undefined) {
        npsCategory = score >= 9 ? 'promoter' : score >= 7 ? 'passive' : 'detractor';
      }

      db.prepare('INSERT INTO survey_responses (id, survey_id, data_json, score, nps_category, ip_address, user_agent, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime("now"))').run(id, req.params.id, JSON.stringify(data || {}), score || null, npsCategory, req.ip, req.get('user-agent') || '');

      // Update analytics
      db.prepare('INSERT OR IGNORE INTO survey_analytics (survey_id, date, completions) VALUES (?, date("now"), 0)').run(req.params.id);
      db.prepare('UPDATE survey_analytics SET completions = completions + 1 WHERE survey_id = ? AND date = date("now")').run(req.params.id);
      if (score) db.prepare('UPDATE survey_analytics SET avg_score = (avg_score * (completions - 1) + ?) / completions WHERE survey_id = ? AND date = date("now")').run(score, req.params.id);

      // Send notification
      const notifEngine = require('../shared-notifications.js').get();
      if (survey.admin_id && notifEngine) {
        const admin = db.prepare('SELECT email FROM admins WHERE id = ?').get(survey.admin_id);
        if (admin) {
          notifEngine.sendEmail(admin.email, `New survey response: ${survey.title}`, `You have a new response to "${survey.title}".`);
        }
      }

      audit(req, 'survey_response', { surveyId: req.params.id, responseId: id });
      res.json({ id, message: 'Response recorded' });
    });

    // ── Responses ──────────────────────────────────────────
    app.get('/api/surveys/:id/responses', requireAuth, (req, res) => {
      const { page = 1, limit = 50 } = req.query;
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const rows = db.prepare('SELECT * FROM survey_responses WHERE survey_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?').all(req.params.id, parseInt(limit), offset);
      const total = db.prepare('SELECT count(*) as c FROM survey_responses WHERE survey_id = ?').get(req.params.id);
      res.json({ responses: rows.map(r => ({ ...r, data_json: JSON.parse(r.data_json || '{}') })), total: total.c });
    });

    // ── Feedback Management ────────────────────────────────
    app.get('/api/feedback', requireAuth, (req, res) => {
      const { status, category, priority, page = 1, limit = 25 } = req.query;
      let where = 'admin_id = ?', params = [req.user.admin_id];
      if (status) { where += ' AND status = ?'; params.push(status); }
      if (category) { where += ' AND category = ?'; params.push(category); }
      if (priority) { where += ' AND priority = ?'; params.push(priority); }
      const offset = (parseInt(page) - 1) * parseInt(limit);
      const rows = db.prepare(`SELECT * FROM feedback_entries WHERE ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, parseInt(limit), offset);
      const total = db.prepare(`SELECT count(*) as c FROM feedback_entries WHERE ${where}`).get(...params);
      res.json({ feedback: rows, total: total.c, page: parseInt(page) });
    });

    app.post('/api/feedback', requireAuth, (req, res) => {
      const id = uuidv4();
      const { source, survey_id, contact_id, rating, nps_score, category, message, status, priority, assigned_to } = req.body;
      db.prepare('INSERT INTO feedback_entries (id, admin_id, source, survey_id, contact_id, rating, nps_score, category, message, status, priority, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, req.user.admin_id, source || 'manual', survey_id || '', contact_id || '', rating || null, nps_score || null, category || 'general', message || '', status || 'new', priority || 'medium', assigned_to || '');
      audit(req, 'feedback_created', { feedbackId: id, category });
      res.json({ id });
    });

    app.put('/api/feedback/:id', requireAuth, (req, res) => {
      const { status, priority, assigned_to, response } = req.body;
      db.prepare('UPDATE feedback_entries SET status=?, priority=?, assigned_to=?, response=?, resolved_at = CASE WHEN ? = "resolved" THEN datetime("now") ELSE resolved_at END WHERE id=?').run(status || 'new', priority || 'medium', assigned_to || '', response || '', status || 'new', req.params.id);
      res.json({ message: 'Updated' });
    });

    app.delete('/api/feedback/:id', requireAuth, (req, res) => {
      db.prepare('DELETE FROM feedback_entries WHERE id = ? AND admin_id = ?').run(req.params.id, req.user.admin_id);
      res.json({ message: 'Deleted' });
    });

    // ── Feedback Analytics ─────────────────────────────────
    app.get('/api/feedback/analytics', requireAuth, (req, res) => {
      const days = parseInt(req.query.days) || 30;
      const total = db.prepare('SELECT count(*) as c FROM feedback_entries WHERE admin_id = ?').get(req.user.admin_id);
      const recent = db.prepare('SELECT count(*) as c FROM feedback_entries WHERE admin_id = ? AND created_at >= date("now", ?)').all(req.user.admin_id, `-${days} days`);
      const byCategory = db.prepare('SELECT category, count(*) as count FROM feedback_entries WHERE admin_id = ? GROUP BY category').all(req.user.admin_id);
      const byStatus = db.prepare('SELECT status, count(*) as count FROM feedback_entries WHERE admin_id = ? GROUP BY status').all(req.user.admin_id);
      const avgRating = db.prepare('SELECT avg(rating) as avg FROM feedback_entries WHERE admin_id = ? AND rating IS NOT NULL').get(req.user.admin_id);
      const npsData = db.prepare('SELECT nps_score, count(*) as count FROM feedback_entries WHERE admin_id = ? AND nps_score IS NOT NULL GROUP BY nps_score').all(req.user.admin_id);
      res.json({ total: total.c, recent: recent.c, byCategory, byStatus, avgRating: avgRating.avg || 0, npsDistribution: npsData });
    });

    // ── Public: Embed survey ───────────────────────────────
    app.get('/api/surveys/:id/embed', (req, res) => {
      const survey = db.prepare('SELECT * FROM surveys WHERE id = ? AND is_active = 1').get(req.params.id);
      if (!survey) return res.status(404).json({ error: 'Not found' });
      const questions = db.prepare('SELECT * FROM survey_questions WHERE survey_id = ? ORDER BY sort_order').all(req.params.id);
      res.json({ ...survey, questions: questions.map(q => ({ ...q, options_json: JSON.parse(q.options_json || '[]') })) });
    });
  }
};

module.exports = surveyBuilder;
