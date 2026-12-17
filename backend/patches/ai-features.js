/**
 * AI FEATURES — LLM-powered features across the platform
 * Chatbot with context, lead scoring, smart replies, content generation
 */
const aiFeatures = {
  schema: `
CREATE TABLE IF NOT EXISTS ai_conversations (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  visitor_id      TEXT,
  visitor_name    TEXT,
  visitor_email   TEXT,
  page_id         TEXT,
  context_json    TEXT DEFAULT '[]',
  summary         TEXT,
  sentiment       TEXT,
  lead_score      INTEGER DEFAULT 0,
  status          TEXT DEFAULT 'active',
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ai_conv_admin ON ai_conversations(admin_id);

CREATE TABLE IF NOT EXISTS ai_messages (
  id              TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  role            TEXT NOT NULL,
  content         TEXT NOT NULL,
  model           TEXT,
  tokens_used     INTEGER DEFAULT 0,
  feedback        TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_ai_msg_conv ON ai_messages(conversation_id);

CREATE TABLE IF NOT EXISTS ai_lead_scores (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  lead_id         TEXT NOT NULL,
  score           INTEGER DEFAULT 0,
  factors_json    TEXT DEFAULT '{}',
  predicted_value REAL DEFAULT 0,
  confidence      REAL DEFAULT 0,
  model_version   TEXT DEFAULT 'v1',
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_smart_replies (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  conversation_id TEXT NOT NULL,
  suggestions     TEXT DEFAULT '[]',
  selected        TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_content_generations (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL,
  page_id         TEXT,
  prompt          TEXT NOT NULL,
  generated_content TEXT,
  model           TEXT,
  status          TEXT DEFAULT 'pending',
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_config (
  id              TEXT PRIMARY KEY,
  admin_id        TEXT NOT NULL UNIQUE,
  provider        TEXT DEFAULT 'openai',
  model           TEXT DEFAULT 'gpt-4o-mini',
  system_prompt   TEXT DEFAULT 'You are a helpful assistant for {{business_name}}.',
  temperature     REAL DEFAULT 0.7,
  max_tokens      INTEGER DEFAULT 1024,
  auto_reply      INTEGER DEFAULT 1,
  lead_scoring    INTEGER DEFAULT 1,
  smart_replies   INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);
`,

  seed(db) {
    db.prepare('INSERT OR IGNORE INTO ai_config (id, admin_id) VALUES (?, ?)').run('ai-config-global', 'global');
  },

  init(app, db, auth, audit, uuidv4) {
    const requireAuth = auth(['admin', 'manager', 'staff']);

    // ── AI Config ─────────────────────────────────────────────────
    app.get('/api/ai/config', requireAuth, (req, res) => {
      let config = db.prepare('SELECT * FROM ai_config WHERE admin_id = ?').get(req.user.admin_id);
      if (!config) {
        const id = uuidv4();
        db.prepare('INSERT INTO ai_config (id, admin_id) VALUES (?, ?)').run(id, req.user.admin_id);
        config = db.prepare('SELECT * FROM ai_config WHERE id = ?').get(id);
      }
      res.json(config);
    });

    app.put('/api/ai/config', requireAuth, (req, res) => {
      let config = db.prepare('SELECT * FROM ai_config WHERE admin_id = ?').get(req.user.admin_id);
      if (!config) {
        db.prepare('INSERT INTO ai_config (id, admin_id) VALUES (?, ?)').run(uuidv4(), req.user.admin_id);
      }
      const fields = ['provider', 'model', 'system_prompt', 'temperature', 'max_tokens', 'auto_reply', 'lead_scoring', 'smart_replies'];
      fields.forEach(f => {
        if (req.body[f] !== undefined) db.prepare(`UPDATE ai_config SET ${f} = ? WHERE admin_id = ?`).run(req.body[f], req.user.admin_id);
      });
      audit(req.user.admin_id, 'ai_config_update', 'ai_config', req.body);
      res.json({ success: true });
    });

    // ── Chat Completion ───────────────────────────────────────────
    app.post('/api/ai/chat', requireAuth, async (req, res) => {
      const adminId = req.user.admin_id;
      const { message, conversation_id, page_id, visitor_info = {} } = req.body;
      const aiConf = db.prepare('SELECT * FROM ai_config WHERE admin_id = ?').get(adminId) || db.prepare('SELECT * FROM ai_config WHERE admin_id = "global"').get();

      // Get or create conversation
      let convId = conversation_id;
      if (!convId) {
        convId = uuidv4();
        db.prepare('INSERT INTO ai_conversations (id, admin_id, visitor_id, visitor_name, visitor_email, page_id, context_json) VALUES (?,?,?,?,?,?,?)').run(convId, adminId, visitor_info.id || null, visitor_info.name || null, visitor_info.email || null, page_id || null, JSON.stringify([]));
      }

      // Get conversation context
      const conv = db.prepare('SELECT * FROM ai_conversations WHERE id = ?').get(convId);
      const recentMessages = db.prepare('SELECT * FROM ai_messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 20').all(convId);
      const context = recentMessages.reverse().map(m => ({ role: m.role, content: m.content }));

      // Get active chat integration
      const chatInt = db.prepare('SELECT * FROM integrations WHERE admin_id = ? AND category = "chat" AND status = "active" LIMIT 1').get(adminId);
      if (!chatInt) return res.status(400).json({ error: 'No active AI/chat integration. Please connect an AI provider.' });

      const integrationHub = require('./integrations-hub.js');
      const result = await integrationHub.dispatchIntegration({ provider: aiConf.provider, category: 'chat', config_json: JSON.stringify(aiConf), admin_id: adminId }, 'chat', {
        messages: [...context, { role: 'user', content: message }]
      }, db);

      // Save user message
      const userMsgId = uuidv4();
      db.prepare('INSERT INTO ai_messages (id, conversation_id, role, content, model) VALUES (?,?,?,?,?)').run(userMsgId, convId, 'user', message, aiConf.model);

      // Save assistant reply
      const assistantMsgId = uuidv4();
      db.prepare('INSERT INTO ai_messages (id, conversation_id, role, content, model) VALUES (?,?,?,?,?)').run(assistantMsgId, convId, 'assistant', result.reply, aiConf.model);

      // Update conversation
      db.prepare('UPDATE ai_conversations SET updated_at = datetime("now") WHERE id = ?').run(convId);

      // Lead scoring if enabled
      let leadScore = 0;
      if (aiConf.lead_scoring) {
        leadScore = await scoreLead(message, visitor_info, db);
        db.prepare('UPDATE ai_conversations SET lead_score = ? WHERE id = ?').run(leadScore, convId);
      }

      // Smart replies
      let smartReplies = [];
      if (aiConf.smart_replies) {
        smartReplies = await generateSmartReplies(message, result.reply, aiConf, db, adminId, convId);
      }

      // Auto-save lead if high score
      if (leadScore >= 70 && visitor_info.email) {
        const existing = db.prepare('SELECT id FROM crm_contacts WHERE email = ? AND admin_id = ?').get(visitor_info.email, adminId);
        if (!existing) {
          db.prepare('INSERT INTO crm_contacts (id, admin_id, first_name, last_name, email, source, lead_score, notes) VALUES (?,?,?,?,?,?,?,?)').run(uuidv4(), adminId, visitor_info.name || 'Web Visitor', '', visitor_info.email, 'AI Chat', leadScore, `Chat conversation. Last message: ${message.substring(0, 200)}`);
        }
      }

      audit(adminId, 'ai_chat', 'conversation', { conversation_id: convId, lead_score: leadScore });

      res.json({ conversation_id: convId, reply: result.reply, lead_score: leadScore, smart_replies: smartReplies, model: result.model });
    });

    // ── Smart Replies ─────────────────────────────────────────────
    app.get('/api/ai/smart-replies/:conversationId', requireAuth, (req, res) => {
      const replies = db.prepare('SELECT * FROM ai_smart_replies WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 1').get(req.params.conversationId);
      if (!replies) return res.json({ suggestions: [] });
      res.json({ suggestions: JSON.parse(replies.suggestions || '[]') });
    });

    // ── Lead Score ────────────────────────────────────────────────
    app.get('/api/ai/lead-scores', requireAuth, (req, res) => {
      const { min_score } = req.query;
      let rows = db.prepare('SELECT ls.*, c.first_name, c.last_name, c.email, c.company FROM ai_lead_scores ls LEFT JOIN crm_contacts c ON ls.lead_id = c.id WHERE ls.admin_id = ?').all(req.user.admin_id);
      if (min_score) rows = rows.filter(r => r.score >= Number(min_score));
      res.json(rows.map(r => ({ ...r, factors_json: JSON.parse(r.factors_json || '{}') })));
    });

    // ── Content Generation ────────────────────────────────────────
    app.post('/api/ai/generate-content', requireAuth, async (req, res) => {
      const { prompt, page_id, type = 'page' } = req.body;
      const genId = uuidv4();
      db.prepare('INSERT INTO ai_content_generations (id, admin_id, page_id, prompt, status) VALUES (?,?,?,?,?)').run(genId, req.user.admin_id, page_id || null, prompt, 'processing');

      const aiConf = db.prepare('SELECT * FROM ai_config WHERE admin_id = ?').get(req.user.admin_id) || db.prepare('SELECT * FROM ai_config WHERE admin_id = "global"').get();
      const chatInt = db.prepare('SELECT * FROM integrations WHERE admin_id = ? AND category = "chat" AND status = "active" LIMIT 1').get(req.user.admin_id);

      try {
        const systemPrompt = type === 'page'
          ? `You are a professional landing page copywriter. Generate complete landing page content in JSON format. Include: title, subtitle, sections (hero, features, testimonials, cta), meta description. Respond ONLY with valid JSON.`
          : `You are a professional marketing copywriter. Generate high-quality content. Respond directly with the content, no formatting explanations.`;

        const integrationHub = require('./integrations-hub.js');
        const result = await integrationHub.dispatchIntegration({ provider: aiConf.provider, category: 'chat', config_json: JSON.stringify(aiConf), admin_id: req.user.admin_id }, 'chat', {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt }
          ]
        }, db);

        db.prepare('UPDATE ai_content_generations SET generated_content = ?, status = "completed" WHERE id = ?').run(result.reply, genId);
        audit(req.user.admin_id, 'ai_content_generation', 'content', { type, prompt_length: prompt.length });
        res.json({ id: genId, content: result.reply });
      } catch (err) {
        db.prepare('UPDATE ai_content_generations SET status = "error" WHERE id = ?').run(genId);
        res.status(500).json({ error: err.message });
      }
    });

    app.get('/api/ai/content-generations', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM ai_content_generations WHERE admin_id = ? ORDER BY created_at DESC LIMIT 50').all(req.user.admin_id);
      res.json(rows);
    });

    // ── Conversations List ────────────────────────────────────────
    app.get('/api/ai/conversations', requireAuth, (req, res) => {
      const rows = db.prepare('SELECT * FROM ai_conversations WHERE admin_id = ? ORDER BY updated_at DESC LIMIT 50').all(req.user.admin_id);
      res.json(rows);
    });

    app.get('/api/ai/conversations/:id/messages', requireAuth, (req, res) => {
      const msgs = db.prepare('SELECT * FROM ai_messages WHERE conversation_id = ? ORDER BY created_at ASC').all(req.params.id);
      res.json(msgs);
    });

    // ── Email Subject Optimizer ───────────────────────────────────
    app.post('/api/ai/optimize-subject', requireAuth, async (req, res) => {
      const { subject, content } = req.body;
      const aiConf = db.prepare('SELECT * FROM ai_config WHERE admin_id = ?').get(req.user.admin_id) || db.prepare('SELECT * FROM ai_config WHERE admin_id = "global"').get();
      try {
        const integrationHub = require('./integrations-hub.js');
        const result = await integrationHub.dispatchIntegration({ provider: aiConf.provider, category: 'chat', config_json: JSON.stringify(aiConf), admin_id: req.user.admin_id }, 'chat', {
          messages: [
            { role: 'system', content: 'You are an email marketing expert. Given a subject line and content, suggest 5 optimized subject lines that improve open rates. Return as a JSON array of strings.' },
            { role: 'user', content: `Subject: ${subject}\nContent: ${content.substring(0, 500)}` }
          ]
        }, db);
        let suggestions = [];
        try { suggestions = JSON.parse(result.reply); } catch { suggestions = [result.reply]; }
        res.json({ suggestions });
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });
  }
};

// ── Lead Scoring Engine ────────────────────────────────────────────
async function scoreLead(message, visitorInfo, db) {
  let score = 0;
  const factors = {};

  // Content-based signals
  const purchaseSignals = ['buy', 'order', 'purchase', 'price', 'cost', 'subscribe', 'upgrade', 'demo', 'trial', 'pricing', 'how much', 'schedule', 'book', 'appointment'];
  const urgencySignals = ['today', 'urgent', 'asap', 'soon', 'immediately', 'deadline', 'rush'];
  const authoritySignals = ['ceo', 'director', 'manager', 'decision', 'budget', 'team', 'company', 'enterprise'];
  const budgetSignals = ['$', 'budget', 'afford', 'expensive', 'cheap', 'value', 'investment', 'cost'];

  const lower = message.toLowerCase();

  if (purchaseSignals.some(s => lower.includes(s))) { score += 30; factors.purchase_intent = 30; }
  if (urgencySignals.some(s => lower.includes(s))) { score += 20; factors.urgency = 20; }
  if (authoritySignals.some(s => lower.includes(s))) { score += 15; factors.authority = 15; }
  if (budgetSignals.some(s => lower.includes(s))) { score += 10; factors.budget_mention = 10; }
  if (visitorInfo.email) { score += 15; factors.has_email = 15; }
  if (visitorInfo.phone) { score += 10; factors.has_phone = 10; }
  if (visitorInfo.name) { score += 5; factors.has_name = 5; }

  // Message length indicates engagement
  if (message.length > 200) { score += 10; factors.detailed_message = 10; }
  if (message.split(' ').length > 20) { score += 5; factors.longer_message = 5; }

  // Question marks indicate engagement
  const questionCount = (message.match(/\?/g) || []).length;
  if (questionCount > 0) { score += Math.min(questionCount * 3, 15); factors.questions = Math.min(questionCount * 3, 15); }

  return Math.min(score, 100);
}

async function generateSmartReplies(userMessage, aiReply, aiConf, db, adminId, conversationId) {
  try {
    const integrationHub = require('./integrations-hub.js');
    const result = await integrationHub.dispatchIntegration({ provider: aiConf.provider, category: 'chat', config_json: JSON.stringify(aiConf), admin_id: adminId }, 'chat', {
      messages: [
        { role: 'system', content: 'Based on the conversation, suggest 3 short reply options for the agent. Return as JSON array: ["reply1", "reply2", "reply3"]. Keep replies under 50 chars each.' },
        { role: 'user', content: `Visitor: ${userMessage}\nAgent: ${aiReply}` }
      ]
    }, db);

    let suggestions = [];
    try { suggestions = JSON.parse(result.reply); } catch { suggestions = [result.reply]; }

    const replyId = uuidv4();
    db.prepare('INSERT INTO ai_smart_replies (id, admin_id, conversation_id, suggestions) VALUES (?,?,?,?)').run(replyId, adminId, conversationId, JSON.stringify(suggestions.slice(0, 3)));
    return suggestions.slice(0, 3);
  } catch {
    return [];
  }
}

module.exports = aiFeatures;
