// ============================================================
//  BOOKME-LANDING BACKEND  –  WhatsApp Enhancements Patch
//  Append this file to server.js to add advanced WhatsApp features.
// ============================================================

// ── WhatsApp Schema Extensions ────────────────────────────────
// Run the SQL additions below to create new tables.
// These use the same style as the core schema in server.js.

const WA_SCHEMA_ADDITIONS = `
-- WhatsApp message templates
CREATE TABLE IF NOT EXISTS wa_templates (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL,
  name              TEXT NOT NULL,
  category          TEXT DEFAULT 'general',
  language_code     TEXT DEFAULT 'en',
  header_type       TEXT DEFAULT 'text',
  header_content    TEXT,
  body_text         TEXT NOT NULL,
  footer_text       TEXT,
  buttons           TEXT DEFAULT '[]',
  status            TEXT DEFAULT 'active',
  provider_template_id TEXT,
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- WhatsApp broadcast campaigns
CREATE TABLE IF NOT EXISTS wa_campaigns (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL,
  template_id       TEXT,
  name              TEXT NOT NULL,
  target_audience   TEXT DEFAULT '[]',
  scheduled_at      TEXT,
  sent_at           TEXT,
  total_recipients  INTEGER DEFAULT 0,
  delivered_count   INTEGER DEFAULT 0,
  read_count        INTEGER DEFAULT 0,
  replied_count     INTEGER DEFAULT 0,
  failed_count      INTEGER DEFAULT 0,
  status            TEXT DEFAULT 'draft',
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Conversational flow definitions
CREATE TABLE IF NOT EXISTS wa_flows (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  name            TEXT NOT NULL,
  steps           TEXT NOT NULL DEFAULT '[]',
  trigger_keyword TEXT,
  active          INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Product/service catalog for WhatsApp shop
CREATE TABLE IF NOT EXISTS wa_catalog (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  description TEXT,
  price       REAL DEFAULT 0,
  currency    TEXT DEFAULT '$',
  image_url   TEXT,
  category    TEXT,
  status      TEXT DEFAULT 'active',
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Multi-number WhatsApp accounts (extends whatsapp_accounts)
CREATE TABLE IF NOT EXISTS whatsapp_numbers (
  id                     TEXT PRIMARY KEY,
  page_id                TEXT NOT NULL,
  phone_number           TEXT NOT NULL,
  display_name           TEXT,
  is_primary             INTEGER DEFAULT 0,
  status                 TEXT DEFAULT 'active',
  assigned_team_member_id TEXT,
  created_at             TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);
`;

// Apply the schema additions
db.exec(WA_SCHEMA_ADDITIONS);

// ── Enhanced WhatsApp Sender (Quick Reply + Interactive Buttons) ──

/**
 * Sends a WhatsApp message with optional interactive elements.
 *
 * @param {Object} opts
 * @param {string} opts.phone        – E.164 destination (no whatsapp: prefix)
 * @param {string} opts.pageId       – Page context
 * @param {string} opts.message      – Plain-text body
 * @param {Array}  [opts.quickReplies]  – [{title, payload}]  (max 3)
 * @param {Array}  [opts.buttons]       – [{type:'url'|'call'|'copy', title, value}]
 * @param {string} [opts.headerType]    – 'text'|'image'|'video'|'document'
 * @param {string} [opts.headerContent] – URL or text depending on headerType
 * @param {string} [opts.footerText]    – Footer text
 * @param {string} [opts.fromNumber]    – Override sender number (for multi-number)
 */
async function sendWhatsAppEnhanced(opts) {
  const {
    phone, pageId, message, quickReplies, buttons,
    headerType, headerContent, footerText, fromNumber
  } = opts;

  // Resolve the WhatsApp account for this page
  const waAccount = db.prepare('SELECT * FROM whatsapp_accounts WHERE page_id=? AND active=1 LIMIT 1').get(pageId);
  if (!waAccount) return;

  const from = fromNumber || waAccount.phone_number;

  // ── Twilio path (supports interactive content) ──────────────
  if (waAccount.provider === 'twilio') {
    const baseUrl = `https://api.twilio.com/2010-04-01/Accounts/${waAccount.api_key}/Messages.json`;

    // Build interactive payload for quick replies / buttons
    const hasInteractive = (quickReplies && quickReplies.length > 0) ||
                           (buttons && buttons.length > 0);

    if (hasInteractive) {
      const interactive = {};
      const replyActions = [];

      if (quickReplies && quickReplies.length > 0) {
        quickReplies.slice(0, 3).forEach(qr => {
          replyActions.push({ type: 'reply', reply: { id: qr.payload || qr.title, title: qr.title } });
        });
      }

      if (buttons && buttons.length > 0) {
        buttons.forEach(b => {
          if (b.type === 'url')      replyActions.push({ type: 'url',     url: { displayText: b.title, url: b.value } });
          else if (b.type === 'call') replyActions.push({ type: 'call',    call: { displayText: b.title, phoneNumber: b.value } });
          else if (b.type === 'copy') replyActions.push({ type: 'reply',   reply: { id: b.payload || b.value, title: b.title } });
        });
      }

      if (quickReplies && quickReplies.length > 0) {
        interactive.type = 'reply';
        interactive.action = { buttons: replyActions };
      } else {
        // Mix of URL / call buttons
        const urlButtons = replyActions.filter(a => a.type === 'url');
        const callButtons = replyActions.filter(a => a.type === 'call');
        if (urlButtons.length > 0 && callButtons.length === 0) {
          interactive.type = 'button';
          interactive.action = { buttons: replyActions.map(a => ({ type: 'url', url: a.url, title: a.url?.displayText || '' })) };
        } else {
          interactive.type = 'reply';
          interactive.action = { buttons: replyActions };
        }
      }

      // Build the full content
      const content = {
        messaging_product: 'whatsapp',
        to: `whatsapp:${phone}`,
        from: `whatsapp:${from}`,
        type: 'interactive',
        interactive
      };

      if (headerType && headerContent) {
        content.interactive.header = {
          type: headerType === 'image' || headerType === 'video' || headerType === 'document'
            ? headerType : 'text',
          ...(headerType === 'text'
            ? { text: headerContent }
            : { [headerType === 'image' ? 'image' : headerType === 'video' ? 'video' : 'document']: { link: headerContent } })
        };
      }

      if (footerText) {
        content.interactive.footer = { text: footerText };
      }

      if (message) {
        content.interactive.body = { text: message };
      }

      try {
        await axios.post(baseUrl, null, { params: content, auth: { username: waAccount.api_key, password: waAccount.api_secret || '' } });
        return;
      } catch (twilioErr) {
        console.error('[WhatsApp] Twilio interactive send failed, falling back to plain text:', twilioErr.message);
        // Fall through to plain-text fallback below
      }
    }

    // Plain-text Twilio send (original behavior, preserved)
    await axios.post(baseUrl, null, {
      params: { To: `whatsapp:${phone}`, From: `whatsapp:${from}`, Body: message },
      auth: { username: waAccount.api_key, password: waAccount.api_secret || '' }
    });
    return;
  }

  // ── Baileys / other provider path (placeholder) ─────────────
  if (waAccount.provider === 'baileys') {
    console.log('[WhatsApp] Enhanced message to', phone, ':', message);
    if (quickReplies?.length) console.log('[WhatsApp] Quick replies:', quickReplies);
    if (buttons?.length)      console.log('[WhatsApp] Buttons:', buttons);
    return;
  }

  // ── Generic fallback ────────────────────────────────────────
  console.log('[WhatsApp] Message to', phone, 'via', from, ':', message);
}

// Override the original sendWhatsApp to delegate to the enhanced version
// so all existing callers automatically gain quick-reply support.
const _origSendWhatsApp = sendWhatsApp;
async function sendWhatsApp(opts) {
  // If caller passes quickReplies / buttons, use the enhanced path.
  if (opts.quickReplies || opts.buttons || opts.headerType) {
    return sendWhatsAppEnhanced(opts);
  }
  // Otherwise preserve original behavior (plain text only).
  return _origSendWhatsApp(opts);
}

// ── 10. WhatsApp Templates (CRUD) ─────────────────────────────

// List templates for a page
app.get('/api/pages/:pageId/whatsapp/templates', auth, (req, res) => {
  const { category, status, language_code } = req.query;
  let sql = 'SELECT * FROM wa_templates WHERE page_id=?', params = [req.params.pageId];
  if (category)     { sql += ' AND category=?';     params.push(category); }
  if (status)       { sql += ' AND status=?';       params.push(status); }
  if (language_code){ sql += ' AND language_code=?'; params.push(language_code); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

// Get a single template
app.get('/api/pages/:pageId/whatsapp/templates/:id', auth, (req, res) => {
  const tpl = db.prepare('SELECT * FROM wa_templates WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!tpl) return res.status(404).json({ error: 'Template not found' });
  res.json(tpl);
});

// Create a template
app.post('/api/pages/:pageId/whatsapp/templates', auth, (req, res) => {
  const { name, category, language_code, header_type, header_content, body_text, footer_text, buttons, provider_template_id } = req.body;
  if (!name || !body_text) return res.status(400).json({ error: 'name and body_text required' });
  const id = uuidv4();
  db.prepare(`INSERT INTO wa_templates (id,page_id,name,category,language_code,header_type,header_content,body_text,footer_text,buttons,provider_template_id)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, req.params.pageId, name, category || 'general', language_code || 'en',
      header_type || 'text', header_content || null, body_text, footer_text || null,
      JSON.stringify(buttons || []), provider_template_id || null);
  logAudit(req.admin.id, 'wa_template_create', `Created WhatsApp template "${name}"`);
  res.json({ id });
});

// Update a template
app.put('/api/pages/:pageId/whatsapp/templates/:id', auth, (req, res) => {
  const { name, category, language_code, header_type, header_content, body_text, footer_text, buttons, status, provider_template_id } = req.body;
  db.prepare(`UPDATE wa_templates SET name=?,category=?,language_code=?,header_type=?,header_content=?,body_text=?,footer_text=?,buttons=?,status=?,provider_template_id=? WHERE id=? AND page_id=?`)
    .run(name, category, language_code, header_type, header_content, body_text, footer_text, JSON.stringify(buttons || []), status || 'active', provider_template_id, req.params.id, req.params.pageId);
  logAudit(req.admin.id, 'wa_template_update', `Updated WhatsApp template ${req.params.id}`);
  res.json({ message: 'Template updated' });
});

// Delete a template
app.delete('/api/pages/:pageId/whatsapp/templates/:id', auth, (req, res) => {
  db.prepare('DELETE FROM wa_templates WHERE id=? AND page_id=?').run(req.params.id, req.params.pageId);
  logAudit(req.admin.id, 'wa_template_delete', `Deleted WhatsApp template ${req.params.id}`);
  res.json({ message: 'Deleted' });
});

// ── 10b. WhatsApp Campaigns (CRUD + Send/Stats) ───────────────

app.get('/api/pages/:pageId/whatsapp/campaigns', auth, (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT * FROM wa_campaigns WHERE page_id=?', params = [req.params.pageId];
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/pages/:pageId/whatsapp/campaigns/:id', auth, (req, res) => {
  const camp = db.prepare('SELECT * FROM wa_campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!camp) return res.status(404).json({ error: 'Campaign not found' });
  res.json(camp);
});

app.post('/api/pages/:pageId/whatsapp/campaigns', auth, (req, res) => {
  const { name, template_id, target_audience, scheduled_at } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  const audienceJson = JSON.stringify(target_audience || { type: 'all', filters: [] });
  db.prepare('INSERT INTO wa_campaigns (id,page_id,template_id,name,target_audience,status,scheduled_at) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, template_id || null, name, audienceJson,
      scheduled_at ? 'scheduled' : 'draft', scheduled_at || null);
  logAudit(req.admin.id, 'wa_campaign_create', `Created WhatsApp campaign "${name}"`);
  res.json({ id });
});

app.put('/api/pages/:pageId/whatsapp/campaigns/:id', auth, (req, res) => {
  const { name, template_id, target_audience, scheduled_at, status } = req.body;
  db.prepare(`UPDATE wa_campaigns SET name=?,template_id=?,target_audience=?,scheduled_at=?,status=? WHERE id=? AND page_id=?`)
    .run(name, template_id, JSON.stringify(target_audience || {}), scheduled_at || null, status, req.params.id, req.params.pageId);
  logAudit(req.admin.id, 'wa_campaign_update', `Updated WhatsApp campaign ${req.params.id}`);
  res.json({ message: 'Campaign updated' });
});

// Send a campaign immediately (async fire-and-forget)
app.post('/api/pages/:pageId/whatsapp/campaigns/:id/send', auth, async (req, res) => {
  const campaign = db.prepare('SELECT * FROM wa_campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (campaign.status === 'sending') return res.status(400).json({ error: 'Campaign already in progress' });

  db.prepare('UPDATE wa_campaigns SET status="sending" WHERE id=?').run(req.params.id);
  logAudit(req.admin.id, 'wa_campaign_send', `Sending WhatsApp campaign "${campaign.name}"`);

  // Resolve recipients based on target_audience
  const audience = JSON.parse(campaign.target_audience || '{}');
  let recipients = [];
  if (audience.type === 'all') {
    recipients = db.prepare("SELECT visitor_phone FROM bookings WHERE page_id=? AND visitor_phone IS NOT NULL AND visitor_phone!=''", [req.params.pageId]).all();
  } else if (audience.type === 'bookings') {
    const fromDate = audience.fromDate;
    const toDate = audience.toDate;
    let sql = "SELECT visitor_phone FROM bookings WHERE page_id=? AND visitor_phone IS NOT NULL AND visitor_phone!=''";
    const params = [req.params.pageId];
    if (fromDate) { sql += ' AND date >= ?'; params.push(fromDate); }
    if (toDate)   { sql += ' AND date <= ?'; params.push(toDate); }
    recipients = db.prepare(sql).all(...params);
  } else if (audience.type === 'submissions') {
    recipients = db.prepare("SELECT data FROM submissions WHERE page_id=? AND data LIKE '%\"phone%'", [req.params.pageId]).all();
    recipients = recipients.map(r => { try { const d = JSON.parse(r.data); return { visitor_phone: d.phone }; } catch { return null; } }).filter(Boolean);
  }

  const uniquePhones = [...new Set(recipients.map(r => r.visitor_phone).filter(Boolean))];
  const total = uniquePhones.length;

  // Fetch template content
  const template = campaign.template_id
    ? db.prepare('SELECT * FROM wa_templates WHERE id=?').get(campaign.template_id)
    : null;

  // Dispatch messages asynchronously (batched to avoid rate limits)
  let delivered = 0, failed = 0, read = 0, replied = 0;
  (async () => {
    const BATCH = 10;
    for (let i = 0; i < uniquePhones.length; i += BATCH) {
      const batch = uniquePhones.slice(i, i + BATCH);
      await Promise.allSettled(batch.map(async (phone) => {
        try {
          const msgText = template
            ? (template.header_content ? template.header_content + '\n\n' : '') + template.body_text + (template.footer_text ? '\n\n' + template.footer_text : '')
            : `Message from campaign: ${campaign.name}`;
          await sendWhatsAppEnhanced({
            phone, pageId: req.params.pageId, message: msgText,
            quickReplies: template ? (JSON.parse(template.buttons || '[]').filter(b => b.type === 'reply').map(b => ({ title: b.title, payload: b.payload || b.title }))) : [],
            headerType: template?.header_type, headerContent: template?.header_content,
            footerText: template?.footer_text
          });
          delivered++;
        } catch {
          failed++;
        }
      }));
      // Small delay between batches
      await new Promise(r => setTimeout(r, 2000));
    }

    const now = new Date().toISOString();
    db.prepare(`UPDATE wa_campaigns SET status="completed", sent_at=?, total_recipients=?, delivered_count=?, read_count=?, replied_count=?, failed_count=? WHERE id=?`)
      .run(now, total, delivered, read, replied, failed, req.params.id);
  })();

  res.json({ message: 'Campaign send started', total_recipients: total });
});

// Campaign statistics
app.get('/api/pages/:pageId/whatsapp/campaigns/:id/stats', auth, (req, res) => {
  const camp = db.prepare('SELECT * FROM wa_campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!camp) return res.status(404).json({ error: 'Campaign not found' });
  const total = camp.total_recipients || 1;
  res.json({
    id: camp.id,
    name: camp.name,
    status: camp.status,
    total_recipients: camp.total_recipients,
    delivered_count: camp.delivered_count,
    read_count: camp.read_count,
    replied_count: camp.replied_count,
    failed_count: camp.failed_count,
    delivery_rate: ((camp.delivered_count / total) * 100).toFixed(1) + '%',
    read_rate: ((camp.read_count / total) * 100).toFixed(1) + '%',
    reply_rate: ((camp.replied_count / total) * 100).toFixed(1) + '%',
    sent_at: camp.sent_at,
    created_at: camp.created_at
  });
});

// Delete a campaign
app.delete('/api/pages/:pageId/whatsapp/campaigns/:id', auth, (req, res) => {
  db.prepare('DELETE FROM wa_campaigns WHERE id=? AND page_id=?').run(req.params.id, req.params.pageId);
  res.json({ message: 'Deleted' });
});

// ── 10c. WhatsApp Flows (Conversational) ──────────────────────

app.get('/api/pages/:pageId/whatsapp/flows', auth, (req, res) => {
  const { active } = req.query;
  let sql = 'SELECT * FROM wa_flows WHERE page_id=?', params = [req.params.pageId];
  if (active !== undefined) { sql += ' AND active=?'; params.push(active ? 1 : 0); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/pages/:pageId/whatsapp/flows/:id', auth, (req, res) => {
  const flow = db.prepare('SELECT * FROM wa_flows WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!flow) return res.status(404).json({ error: 'Flow not found' });
  res.json(flow);
});

app.post('/api/pages/:pageId/whatsapp/flows', auth, (req, res) => {
  const { name, steps, trigger_keyword, active } = req.body;
  if (!name || !steps || !Array.isArray(steps)) return res.status(400).json({ error: 'name and steps (array) required' });
  const id = uuidv4();
  db.prepare('INSERT INTO wa_flows (id,page_id,name,steps,trigger_keyword,active) VALUES (?,?,?,?,?,?)')
    .run(id, req.params.pageId, name, JSON.stringify(steps), trigger_keyword || null, active ? 1 : 0);
  logAudit(req.admin.id, 'wa_flow_create', `Created WhatsApp flow "${name}"`);
  res.json({ id });
});

app.put('/api/pages/:pageId/whatsapp/flows/:id', auth, (req, res) => {
  const { name, steps, trigger_keyword, active } = req.body;
  db.prepare('UPDATE wa_flows SET name=?,steps=?,trigger_keyword=?,active=? WHERE id=? AND page_id=?')
    .run(name, JSON.stringify(steps || []), trigger_keyword || null, active ? 1 : 0, req.params.id, req.params.pageId);
  logAudit(req.admin.id, 'wa_flow_update', `Updated WhatsApp flow ${req.params.id}`);
  res.json({ message: 'Flow updated' });
});

app.delete('/api/pages/:pageId/whatsapp/flows/:id', auth, (req, res) => {
  db.prepare('DELETE FROM wa_flows WHERE id=? AND page_id=?').run(req.params.id, req.params.pageId);
  res.json({ message: 'Deleted' });
});

// ── 10d. WhatsApp Catalog (Products for WhatsApp Shop) ────────

app.get('/api/pages/:pageId/whatsapp/catalog', auth, (req, res) => {
  const { category, status } = req.query;
  let sql = 'SELECT * FROM wa_catalog WHERE page_id=?', params = [req.params.pageId];
  if (category) { sql += ' AND category=?'; params.push(category); }
  if (status)   { sql += ' AND status=?';   params.push(status); }
  sql += ' ORDER BY sort_order';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/pages/:pageId/whatsapp/catalog/:id', auth, (req, res) => {
  const item = db.prepare('SELECT * FROM wa_catalog WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!item) return res.status(404).json({ error: 'Catalog item not found' });
  res.json(item);
});

app.post('/api/pages/:pageId/whatsapp/catalog', auth, (req, res) => {
  const { name, description, price, currency, image_url, category, status } = req.body;
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = uuidv4();
  db.prepare('INSERT INTO wa_catalog (id,page_id,name,description,price,currency,image_url,category,status) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.pageId, name, description || null, price || 0, currency || '$', image_url || null, category || null, status || 'active');
  logAudit(req.admin.id, 'wa_catalog_create', `Created catalog item "${name}"`);
  res.json({ id });
});

app.put('/api/pages/:pageId/whatsapp/catalog/:id', auth, (req, res) => {
  const { name, description, price, currency, image_url, category, status } = req.body;
  db.prepare('UPDATE wa_catalog SET name=?,description=?,price=?,currency=?,image_url=?,category=?,status=? WHERE id=? AND page_id=?')
    .run(name, description, price, currency, image_url, category, status || 'active', req.params.id, req.params.pageId);
  logAudit(req.admin.id, 'wa_catalog_update', `Updated catalog item ${req.params.id}`);
  res.json({ message: 'Catalog item updated' });
});

app.delete('/api/pages/:pageId/whatsapp/catalog/:id', auth, (req, res) => {
  db.prepare('DELETE FROM wa_catalog WHERE id=? AND page_id=?').run(req.params.id, req.params.pageId);
  res.json({ message: 'Deleted' });
});

// ── 10e. WhatsApp Numbers (Multi-Number Support) ──────────────

app.get('/api/pages/:pageId/whatsapp/numbers', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM whatsapp_numbers WHERE page_id=? ORDER BY is_primary DESC, created_at ASC').all(req.params.pageId));
});

app.get('/api/pages/:pageId/whatsapp/numbers/:id', auth, (req, res) => {
  const num = db.prepare('SELECT * FROM whatsapp_numbers WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!num) return res.status(404).json({ error: 'Number not found' });
  res.json(num);
});

app.post('/api/pages/:pageId/whatsapp/numbers', auth, (req, res) => {
  const { phone_number, display_name, is_primary, assigned_team_member_id } = req.body;
  if (!phone_number) return res.status(400).json({ error: 'phone_number required' });

  // If this is set as primary, unset others first
  if (is_primary) {
    db.prepare('UPDATE whatsapp_numbers SET is_primary=0 WHERE page_id=?').run(req.params.pageId);
  }

  const id = uuidv4();
  db.prepare('INSERT INTO whatsapp_numbers (id,page_id,phone_number,display_name,is_primary,assigned_team_member_id) VALUES (?,?,?,?,?,?)')
    .run(id, req.params.pageId, phone_number, display_name || phone_number, is_primary ? 1 : 0, assigned_team_member_id || null);
  logAudit(req.admin.id, 'wa_number_add', `Added WhatsApp number ${phone_number}`);
  res.json({ id });
});

app.put('/api/pages/:pageId/whatsapp/numbers/:id', auth, (req, res) => {
  const { phone_number, display_name, is_primary, status, assigned_team_member_id } = req.body;
  if (is_primary) {
    db.prepare('UPDATE whatsapp_numbers SET is_primary=0 WHERE page_id=? AND id!=?').run(req.params.pageId, req.params.id);
  }
  db.prepare('UPDATE whatsapp_numbers SET phone_number=?,display_name=?,is_primary=?,status=?,assigned_team_member_id=? WHERE id=? AND page_id=?')
    .run(phone_number, display_name, is_primary ? 1 : 0, status || 'active', assigned_team_member_id || null, req.params.id, req.params.pageId);
  logAudit(req.admin.id, 'wa_number_update', `Updated WhatsApp number ${req.params.id}`);
  res.json({ message: 'Updated' });
});

app.delete('/api/pages/:pageId/whatsapp/numbers/:id', auth, (req, res) => {
  db.prepare('DELETE FROM whatsapp_numbers WHERE id=? AND page_id=?').run(req.params.id, req.params.pageId);
  res.json({ message: 'Deleted' });
});

// ── 10f. WhatsApp Analytics ───────────────────────────────────

app.get('/api/whatsapp/analytics', auth, (req, res) => {
  const { pageId, days } = req.query;
  const cutoff = days ? new Date(Date.now() - parseInt(days) * 86400000).toISOString() : null;

  let wherePage = '';
  const params = [];
  if (pageId) { wherePage = 'AND page_id=?'; params.push(pageId); }

  const whereCampaign = wherePage.replace('AND page_id', 'AND c.page_id');

  // Delivery metrics from campaigns
  const campaignStats = db.prepare(`
    SELECT
      COUNT(*) as total_campaigns,
      SUM(total_recipients) as total_sent,
      SUM(delivered_count) as total_delivered,
      SUM(read_count) as total_read,
      SUM(replied_count) as total_replied,
      SUM(failed_count) as total_failed
    FROM wa_campaigns c WHERE 1=1 ${whereCampaign}
  `).get(...params);

  // Template usage
  const templateStats = db.prepare(`
    SELECT t.name, t.category, COUNT(c.id) as usage_count, SUM(c.total_recipients) as total_sent
    FROM wa_templates t
    LEFT JOIN wa_campaigns c ON c.template_id = t.id AND c.page_id = t.page_id
    WHERE 1=1 ${wherePage.replace('AND', 'AND t.')}
    GROUP BY t.id ORDER BY usage_count DESC LIMIT 10
  `).all(...params);

  // Campaigns over time (daily)
  let timeQuery = `
    SELECT date(created_at) as day, COUNT(*) as campaigns_sent, SUM(total_recipients) as recipients
    FROM wa_campaigns WHERE status='completed' AND sent_at IS NOT NULL
  `;
  const timeParams = [];
  if (pageId) { timeQuery += ' AND page_id=?'; timeParams.push(pageId); }
  if (cutoff) { timeQuery += ' AND created_at >= ?'; timeParams.push(cutoff); }
  timeQuery += ' GROUP BY day ORDER BY day DESC LIMIT 30';
  const dailyStats = db.prepare(timeQuery).all(...timeParams);

  // Flow activity
  const flowStats = db.prepare(`
    SELECT COUNT(*) as total_flows, SUM(active) as active_flows
    FROM wa_flows WHERE 1=1 ${wherePage.replace('AND', 'AND')}
  `).get(...params);

  // Catalog size
  const catalogStats = db.prepare(`
    SELECT COUNT(*) as total_items, SUM(price) as total_value
    FROM wa_catalog WHERE status='active' AND 1=1 ${wherePage.replace('AND', 'AND')}
  `).get(...params);

  // Multi-number usage
  const numberStats = db.prepare(`
    SELECT COUNT(*) as total_numbers, SUM(is_primary) as primary_count
    FROM whatsapp_numbers WHERE status='active' AND 1=1 ${wherePage.replace('AND', 'AND')}
  `).get(...params);

  res.json({
    summary: {
      total_campaigns: campaignStats.total_campaigns || 0,
      total_sent: campaignStats.total_sent || 0,
      total_delivered: campaignStats.total_delivered || 0,
      total_read: campaignStats.total_read || 0,
      total_replied: campaignStats.total_replied || 0,
      total_failed: campaignStats.total_failed || 0,
      delivery_rate: campaignStats.total_sent ? ((campaignStats.total_delivered / campaignStats.total_sent) * 100).toFixed(1) + '%' : '0%',
      reply_rate: campaignStats.total_sent ? ((campaignStats.total_replied / campaignStats.total_sent) * 100).toFixed(1) + '%' : '0%'
    },
    template_usage: templateStats,
    daily_stats: dailyStats,
    flows: flowStats,
    catalog: catalogStats,
    numbers: numberStats
  });
});

// ── 10g. WhatsApp Share Link ──────────────────────────────────

app.get('/api/pages/:pageId/whatsapp-link', (req, res) => {
  const { text, phone } = req.query;
  const page = db.prepare('SELECT title,slug FROM pages WHERE id=?').get(req.params.pageId);
  if (!page) return res.status(404).json({ error: 'Page not found' });

  const waAccount = db.prepare('SELECT phone_number FROM whatsapp_accounts WHERE page_id=? AND active=1 LIMIT 1').get(req.params.pageId);
  const waNumbers = db.prepare('SELECT phone_number,display_name FROM whatsapp_numbers WHERE page_id=? AND status="active"').all(req.params.pageId);

  const waPhone = phone || waAccount?.phone_number || (waNumbers[0]?.phone_number) || '';

  // Build share links
  const pageUrl = `${process.env.BASE_URL || 'http://localhost:' + PORT}/${page.slug}`;
  const defaultText = text || `Check out ${page.title} – ${pageUrl}`;
  const encoded = encodeURIComponent(defaultText);

  const waMeUrl = waPhone
    ? `https://wa.me/${waPhone.replace(/\D/g, '')}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;

  // Additional share variants
  const shareLinks = {
    direct: waMeUrl,
    broadcast: waPhone ? `https://wa.me/${waPhone.replace(/\D/g, '')}?text=${encoded}&type=phone` : null,
    api_send: waPhone ? `https://api.whatsapp.com/send?phone=${waPhone.replace(/\D/g, '')}&text=${encoded}` : `https://api.whatsapp.com/send?text=${encoded}`,
    qr_data: `https://wa.me/${waPhone ? waPhone.replace(/\D/g, '') : ''}?text=${encoded}`
  };

  res.json({
    page_id: req.params.pageId,
    page_title: page.title,
    page_url: pageUrl,
    default_text: defaultText,
    from_number: waPhone,
    from_numbers: waNumbers,
    links: shareLinks
  });
});

// ── 10h. Public Webhook Receiver (for incoming WhatsApp messages) ──

app.post('/api/pages/:pageId/whatsapp/webhook', express.raw({ type: 'application/json' }), (req, res) => {
  const pageId = req.params.pageId;
  const body = JSON.parse(req.body.toString());

  // Store incoming message
  const waRow = db.prepare('SELECT * FROM whatsapp_accounts WHERE page_id=? LIMIT 1').get(pageId);
  if (!waRow) return res.status(404).json({ error: 'WhatsApp not configured' });

  const from = body.from || body.From || '';
  const messageBody = body.body || body.Body || body.text || '';
  const messageId = body.message_id || body.MessageSid || uuidv4();

  // Log the incoming message
  const msgId = uuidv4();
  db.prepare('INSERT INTO chat_messages (id,chat_id,sender_type,sender_name,message,attachment) VALUES (?,?,?,?,?,?)')
    .run(msgId, null, 'visitor', from, messageBody, JSON.stringify({ whatsapp_message_id: messageId, direction: 'inbound' }));

  // Check for flow trigger keyword
  if (messageBody) {
    const activeFlow = db.prepare('SELECT * FROM wa_flows WHERE page_id=? AND active=1 AND trigger_keyword IS NOT NULL').all(pageId);
    for (const flow of activeFlow) {
      const steps = JSON.parse(flow.steps || '[]');
      const triggerStep = steps[0];
      if (triggerStep && triggerStep.keyword && messageBody.toLowerCase().trim() === triggerStep.keyword.toLowerCase()) {
        // Execute flow
        (async () => {
          const flowMsg = triggerStep.message || 'Flow started. Please wait...';
          await sendWhatsAppEnhanced({
            phone: from, pageId,
            message: flowMsg,
            quickReplies: triggerStep.quick_replies || []
          });
        })();
        res.status(200).send('ok');
        return;
      }
    }
  }

  // Broadcast incoming message via WebSocket
  broadcast({ type: 'whatsapp_inbound', from, message: messageBody, pageId }, pageId);

  res.status(200).send('ok');
});
