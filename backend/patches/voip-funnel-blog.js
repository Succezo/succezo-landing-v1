// ============================================================
//  VOIP / SIP INTEGRATION PATCH
//  Providers: Twilio, Plivo, Nexmo/Vonage, custom SIP
//  Features: IVR, Call Routing, Queues, Agents, Logs,
//            Recordings, Dispositions, CRM linking
// ============================================================

const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

// ══════════════════════════════════════════════════════════════
//  SECTION A – DATABASE SCHEMA
// ══════════════════════════════════════════════════════════════

const VOIP_SCHEMA = `
  -- VoIP Providers
  CREATE TABLE IF NOT EXISTS voip_providers (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    provider_type TEXT DEFAULT 'twilio',
    account_sid   TEXT,
    auth_token    TEXT,
    api_key       TEXT,
    api_secret    TEXT,
    phone_number  TEXT,
    base_url      TEXT,
    webhook_url   TEXT,
    active        INTEGER DEFAULT 1,
    settings      TEXT DEFAULT '{}',
    created_at    TEXT DEFAULT (datetime('now'))
  );

  -- Virtual Phone Numbers
  CREATE TABLE IF NOT EXISTS voip_numbers (
    id              TEXT PRIMARY KEY,
    provider_id     TEXT NOT NULL,
    number          TEXT NOT NULL,
    country         TEXT DEFAULT 'US',
    number_type     TEXT DEFAULT 'local',
    capabilities    TEXT DEFAULT 'voice,sms',
    friendly_name   TEXT,
    active          INTEGER DEFAULT 1,
    forward_to      TEXT,
    ivr_menu_id     TEXT,
    assigned_to     TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (provider_id) REFERENCES voip_providers(id) ON DELETE CASCADE
  );

  -- SIP Trunks
  CREATE TABLE IF NOT EXISTS sip_trunks (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    provider        TEXT,
    sip_server      TEXT NOT NULL,
    sip_username    TEXT,
    sip_password    TEXT,
    sip_domain      TEXT,
    trunk_context   TEXT DEFAULT 'default',
    register        INTEGER DEFAULT 1,
    active          INTEGER DEFAULT 1,
    codecs          TEXT DEFAULT 'PCMU,PCMA,opus',
    dtmf_mode       TEXT DEFAULT 'rfc2833',
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- IVR Menus
  CREATE TABLE IF NOT EXISTS ivr_menus (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    greeting_audio  TEXT DEFAULT '',
    greeting_text   TEXT DEFAULT 'Welcome. Press 1 for Sales, 2 for Support, 0 to repeat.',
    timeout_sec     INTEGER DEFAULT 10,
    max_attempts    INTEGER DEFAULT 3,
    active          INTEGER DEFAULT 1,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- IVR Steps
  CREATE TABLE IF NOT EXISTS ivr_steps (
    id              TEXT PRIMARY KEY,
    menu_id         TEXT NOT NULL,
    digit           TEXT NOT NULL,
    action_type     TEXT DEFAULT 'forward',
    action_value    TEXT DEFAULT '',
    description     TEXT DEFAULT '',
    sort_order      INTEGER DEFAULT 0,
    FOREIGN KEY (menu_id) REFERENCES ivr_menus(id) ON DELETE CASCADE
  );

  -- Call Logs
  CREATE TABLE IF NOT EXISTS call_logs (
    id              TEXT PRIMARY KEY,
    provider_id     TEXT,
    from_number     TEXT,
    to_number       TEXT,
    direction       TEXT DEFAULT 'inbound',
    status          TEXT DEFAULT 'initiated',
    call_sid        TEXT,
    duration_sec    INTEGER DEFAULT 0,
    recording_url   TEXT,
    cost            REAL DEFAULT 0,
    currency        TEXT DEFAULT 'USD',
    ivr_menu_id     TEXT,
    routed_to       TEXT,
    agent_id        TEXT,
    lead_id         TEXT,
    disposition     TEXT DEFAULT 'no-answer',
    notes           TEXT DEFAULT '',
    metadata        TEXT DEFAULT '{}',
    created_at      TEXT DEFAULT (datetime('now')),
    ended_at        TEXT
  );

  -- Call Recordings
  CREATE TABLE IF NOT EXISTS call_recordings (
    id              TEXT PRIMARY KEY,
    call_log_id     TEXT NOT NULL,
    recording_sid   TEXT,
    url             TEXT,
    duration_sec    INTEGER DEFAULT 0,
    file_size_bytes INTEGER DEFAULT 0,
    transcription   TEXT DEFAULT '',
    created_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (call_log_id) REFERENCES call_logs(id) ON DELETE CASCADE
  );

  -- Call Routing Rules
  CREATE TABLE IF NOT EXISTS call_routing_rules (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    match_type      TEXT DEFAULT 'number',
    match_value     TEXT,
    action_type     TEXT DEFAULT 'forward',
    action_value    TEXT,
    priority        INTEGER DEFAULT 0,
    active          INTEGER DEFAULT 1,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- Call Queues
  CREATE TABLE IF NOT EXISTS call_queues (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    strategy        TEXT DEFAULT 'longest-idle',
    max_wait_sec    INTEGER DEFAULT 300,
    hold_music      TEXT DEFAULT '',
    announcement    TEXT DEFAULT '',
    active          INTEGER DEFAULT 1,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- Queue Agents
  CREATE TABLE IF NOT EXISTS call_queue_agents (
    id              TEXT PRIMARY KEY,
    queue_id        TEXT NOT NULL,
    agent_name      TEXT NOT NULL,
    phone_number    TEXT NOT NULL,
    status          TEXT DEFAULT 'available',
    wrapup_sec      INTEGER DEFAULT 10,
    max_calls       INTEGER DEFAULT 1,
    FOREIGN KEY (queue_id) REFERENCES call_queues(id) ON DELETE CASCADE
  );

  -- Call Dispositions (outcome labels)
  CREATE TABLE IF NOT EXISTS call_dispositions (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    color           TEXT DEFAULT '#3b82f6',
    sort_order      INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- ══ FUNNEL BUILDER ════════════════════════════════════════

  CREATE TABLE IF NOT EXISTS funnels (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    description     TEXT DEFAULT '',
    status          TEXT DEFAULT 'draft',
    entry_page_id   TEXT,
    settings        TEXT DEFAULT '{}',
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS funnel_steps (
    id              TEXT PRIMARY KEY,
    funnel_id       TEXT NOT NULL,
    step_type       TEXT NOT NULL,
    title           TEXT NOT NULL,
    page_id         TEXT,
    content         TEXT DEFAULT '{}',
    settings        TEXT DEFAULT '{}',
    sort_order      INTEGER DEFAULT 0,
    active          INTEGER DEFAULT 1,
    FOREIGN KEY (funnel_id) REFERENCES funnels(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS funnel_ab_tests (
    id              TEXT PRIMARY KEY,
    funnel_id       TEXT NOT NULL,
    step_id         TEXT,
    name            TEXT NOT NULL,
    status          TEXT DEFAULT 'running',
    winner_variant  TEXT,
    confidence      REAL DEFAULT 0,
    FOREIGN KEY (funnel_id) REFERENCES funnels(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS funnel_ab_variants (
    id              TEXT PRIMARY KEY,
    test_id         TEXT NOT NULL,
    name            TEXT NOT NULL,
    content         TEXT DEFAULT '{}',
    weight          INTEGER DEFAULT 50,
    conversions     INTEGER DEFAULT 0,
    visitors        INTEGER DEFAULT 0,
    FOREIGN KEY (test_id) REFERENCES funnel_ab_tests(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS funnel_events (
    id              TEXT PRIMARY KEY,
    funnel_id       TEXT NOT NULL,
    visitor_id      TEXT,
    event_type      TEXT NOT NULL,
    step_id         TEXT,
    page_id         TEXT,
    referrer        TEXT,
    utm_source      TEXT,
    utm_medium      TEXT,
    utm_campaign    TEXT,
    utm_term        TEXT,
    utm_content     TEXT,
    ip_address      TEXT,
    user_agent      TEXT,
    metadata        TEXT DEFAULT '{}',
    created_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS funnel_conversions (
    id              TEXT PRIMARY KEY,
    funnel_id       TEXT NOT NULL,
    visitor_id      TEXT,
    event_id        TEXT,
    conversion_type TEXT DEFAULT 'lead',
    value           REAL DEFAULT 0,
    currency        TEXT DEFAULT 'USD',
    metadata        TEXT DEFAULT '{}',
    created_at      TEXT DEFAULT (datetime('now'))
  );

  -- ══ BLOG CMS ENHANCED ══════════════════════════════════════

  CREATE TABLE IF NOT EXISTS blog_posts (
    id              TEXT PRIMARY KEY,
    title           TEXT NOT NULL,
    slug            TEXT UNIQUE,
    excerpt         TEXT DEFAULT '',
    content         TEXT DEFAULT '',
    content_html    TEXT DEFAULT '',
    featured_image  TEXT DEFAULT '',
    status          TEXT DEFAULT 'draft',
    post_type       TEXT DEFAULT 'post',
    author_id       TEXT,
    category_id     TEXT,
    tags            TEXT DEFAULT '[]',
    seo_title       TEXT DEFAULT '',
    seo_description TEXT DEFAULT '',
    seo_keywords    TEXT DEFAULT '',
    og_image        TEXT DEFAULT '',
    schema_type     TEXT DEFAULT 'article',
    reading_time    INTEGER DEFAULT 0,
    views           INTEGER DEFAULT 0,
    likes           INTEGER DEFAULT 0,
    comment_count   INTEGER DEFAULT 0,
    allow_comments  INTEGER DEFAULT 1,
    is_featured     INTEGER DEFAULT 0,
    is_pinned       INTEGER DEFAULT 0,
    publish_at      TEXT,
    published_at    TEXT,
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS blog_categories (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    slug            TEXT UNIQUE,
    description     TEXT DEFAULT '',
    color           TEXT DEFAULT '#3b82f6',
    parent_id       TEXT,
    sort_order      INTEGER DEFAULT 0,
    post_count      INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS blog_tags (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    slug            TEXT UNIQUE,
    color           TEXT DEFAULT '#6b7280',
    post_count      INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS blog_authors (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    slug            TEXT UNIQUE,
    bio             TEXT DEFAULT '',
    avatar          TEXT DEFAULT '',
    email           TEXT,
    website         TEXT,
    social_links    TEXT DEFAULT '{}',
    post_count      INTEGER DEFAULT 0,
    role            TEXT DEFAULT 'author',
    bio_html        TEXT DEFAULT '',
    created_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS blog_comments (
    id              TEXT PRIMARY KEY,
    post_id         TEXT NOT NULL,
    parent_id       TEXT,
    author_name     TEXT NOT NULL,
    author_email    TEXT NOT NULL,
    author_website  TEXT DEFAULT '',
    content         TEXT NOT NULL,
    content_html    TEXT DEFAULT '',
    status          TEXT DEFAULT 'pending',
    ip_address      TEXT,
    user_agent      TEXT,
    likes           INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now')),
    moderated_at    TEXT,
    moderated_by    TEXT
  );

  CREATE TABLE IF NOT EXISTS blog_media (
    id              TEXT PRIMARY KEY,
    filename        TEXT NOT NULL,
    original_name   TEXT,
    mime_type       TEXT,
    size_bytes      INTEGER DEFAULT 0,
    url             TEXT NOT NULL,
    alt_text        TEXT DEFAULT '',
    caption         TEXT DEFAULT '',
    category        TEXT DEFAULT 'general',
    width           INTEGER,
    height          INTEGER,
    tags            TEXT DEFAULT '[]',
    uploaded_by     TEXT,
    created_at      TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS blog_seo (
    id              TEXT PRIMARY KEY,
    post_id         TEXT UNIQUE,
    meta_title      TEXT DEFAULT '',
    meta_description TEXT DEFAULT '',
    meta_keywords   TEXT DEFAULT '',
    canonical_url   TEXT DEFAULT '',
    robots          TEXT DEFAULT 'index,follow',
    schema_markup   TEXT DEFAULT '',
    og_title        TEXT DEFAULT '',
    og_description  TEXT DEFAULT '',
    og_image        TEXT DEFAULT '',
    twitter_card    TEXT DEFAULT 'summary_large_image',
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (post_id) REFERENCES blog_posts(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS blog_settings (
    id              INTEGER PRIMARY KEY DEFAULT 1,
    site_title      TEXT DEFAULT 'Blog',
    site_description TEXT DEFAULT '',
    site_url        TEXT DEFAULT '',
    posts_per_page  INTEGER DEFAULT 10,
    default_author  TEXT,
    allow_comments  INTEGER DEFAULT 1,
    comment_moderation INTEGER DEFAULT 1,
    rss_enabled     INTEGER DEFAULT 1,
    rss_items       INTEGER DEFAULT 20,
    social_share    INTEGER DEFAULT 1,
    related_posts   INTEGER DEFAULT 1,
    reading_speed   INTEGER DEFAULT 200,
    custom_css      TEXT DEFAULT '',
    header_code     TEXT DEFAULT '',
    footer_code     TEXT DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS blog_post_revisions (
    id              TEXT PRIMARY KEY,
    post_id         TEXT NOT NULL,
    title           TEXT NOT NULL,
    content         TEXT NOT NULL,
    excerpt         TEXT DEFAULT '',
    author_id       TEXT,
    change_summary  TEXT DEFAULT '',
    created_at      TEXT DEFAULT (datetime('now'))
  );
`;

// ══════════════════════════════════════════════════════════════
//  SECTION B – APPLY SCHEMA
// ══════════════════════════════════════════════════════════════

if (typeof db !== 'undefined') {
  db.exec(VOIP_SCHEMA);
}

// Seed default dispositions
if (typeof db !== 'undefined') {
  const dispCount = db.prepare('SELECT count(*) as c FROM call_dispositions').get().c;
  if (dispCount === 0) {
    const ins = db.prepare('INSERT INTO call_dispositions (id,name,color,sort_order) VALUES (?,?,?,?)');
    [
      ['answered','Answered','#10b981',1],
      ['voicemail','Voicemail','#3b82f6',2],
      ['no-answer','No Answer','#f59e0b',3],
      ['busy','Busy','#ef4444',4],
      ['failed','Failed','#ef4444',5],
      ['callback','Callback','#8b5cf6',6],
      ['appointment','Appointment Set','#06b6d4',7],
      ['not-interested','Not Interested','#6b7280',8],
      ['wrong-number','Wrong Number','#6b7280',9],
      ['converted','Converted','#10b981',10],
    ].forEach(d => ins.run(uuidv4(), d[0], d[1], d[2], d[3]));
  }

  // Seed blog settings if not present
  const blogSet = db.prepare('SELECT * FROM blog_settings').get();
  if (!blogSet) {
    db.prepare(`INSERT INTO blog_settings (id,site_title,site_description,posts_per_page,allow_comments,comment_moderation,rss_enabled) VALUES (1,'Blog','Latest news and updates',10,1,1,1)`).run();
  }
}

// ══════════════════════════════════════════════════════════════
//  SECTION C – VOIP HELPERS
// ══════════════════════════════════════════════════════════════

async function twilioCall(provider, path, method, body) {
  const axios = require('axios');
  const url = `https://api.twilio.com/2010-04-01/Accounts/${provider.account_sid}${path}`;
  const auth = Buffer.from(`${provider.account_sid}:${provider.auth_token}`).toString('base64');
  const r = await axios({ method, url, data: body, headers: { Authorization: `Basic ${auth}` } });
  return r.data;
}

async function plivoCall(provider, path, method, body) {
  const axios = require('axios');
  const url = `${provider.base_url || 'https://api.plivo.com/v1/Account'}${provider.auth_token}${path}`;
  const auth = Buffer.from(`${provider.auth_token}:`).toString('base64');
  const r = await axios({ method, url, data: body, headers: { Authorization: `Basic ${auth}` } });
  return r.data;
}

async function nexmoCall(provider, path, method, body) {
  const axios = require('axios');
  const url = `https://rest.nexmo.com${path}`;
  const r = await axios({ method, url, data: { ...body, api_key: provider.api_key, api_secret: provider.api_secret }, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  return r.data;
}

async function voipApiCall(provider, path, method = 'GET', body) {
  switch (provider.provider_type) {
    case 'twilio': return twilioCall(provider, path, method, body);
    case 'plivo': return plivoCall(provider, path, method, body);
    case 'nexmo': return nexmoCall(provider, path, method, body);
    default: throw new Error('Unsupported provider type');
  }
}

// ══════════════════════════════════════════════════════════════
//  SECTION D – VOIP API ROUTES
// ══════════════════════════════════════════════════════════════

// ── Providers ────────────────────────────────────────────────

app.get('/api/voip/providers', auth, (req, res) => {
  res.json(db.prepare('SELECT id,name,provider_type,phone_number,active,settings,created_at FROM voip_providers').all());
});

app.post('/api/voip/providers', auth, (req, res) => {
  const { name, provider_type, account_sid, auth_token, api_key, api_secret, phone_number, base_url, webhook_url, settings } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO voip_providers (id,name,provider_type,account_sid,auth_token,api_key,api_secret,phone_number,base_url,webhook_url,settings) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, name, provider_type, account_sid || '', auth_token || '', api_key || '', api_secret || '', phone_number || '', base_url || '', webhook_url || '', JSON.stringify(settings || {}));
  res.json({ id });
});

app.put('/api/voip/providers/:id', auth, (req, res) => {
  const { name, account_sid, auth_token, api_key, api_secret, phone_number, base_url, webhook_url, active, settings } = req.body;
  db.prepare('UPDATE voip_providers SET name=?,account_sid=?,auth_token=?,api_key=?,api_secret=?,phone_number=?,base_url=?,webhook_url=?,active=?,settings=? WHERE id=?')
    .run(name, account_sid || '', auth_token || '', api_key || '', api_secret || '', phone_number || '', base_url || '', webhook_url || '', active ? 1 : 0, JSON.stringify(settings || {}), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/providers/:id', auth, (req, res) => {
  db.prepare('DELETE FROM voip_providers WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.post('/api/voip/providers/:id/test', auth, async (req, res) => {
  try {
    const provider = db.prepare('SELECT * FROM voip_providers WHERE id=?').get(req.params.id);
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    let result;
    switch (provider.provider_type) {
      case 'twilio':
        result = await twilioCall(provider, '/Accounts.json', 'GET');
        break;
      case 'plivo':
        result = await plivoCall(provider, '/', 'GET');
        break;
      case 'nexmo':
        result = await nexmoCall(provider, '/account/get-balance', 'GET');
        break;
      default:
        result = { status: 'connected' };
    }
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── Virtual Numbers ──────────────────────────────────────────

app.get('/api/voip/numbers', auth, (req, res) => {
  const provider_id = req.query.provider_id;
  let sql = 'SELECT * FROM voip_numbers', params = [];
  if (provider_id) { sql += ' WHERE provider_id=?'; params.push(provider_id); }
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/voip/numbers', auth, async (req, res) => {
  const { provider_id, number, country, number_type, capabilities, friendly_name, forward_to } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO voip_numbers (id,provider_id,number,country,number_type,capabilities,friendly_name,forward_to) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, provider_id, number, country || 'US', number_type || 'local', capabilities || 'voice,sms', friendly_name || '', forward_to || '');
  res.json({ id });
});

app.put('/api/voip/numbers/:id', auth, (req, res) => {
  const { forward_to, ivr_menu_id, assigned_to, active } = req.body;
  db.prepare('UPDATE voip_numbers SET forward_to=?,ivr_menu_id=?,assigned_to=?,active=? WHERE id=?')
    .run(forward_to || '', ivr_menu_id || '', assigned_to || '', active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/numbers/:id', auth, (req, res) => {
  db.prepare('DELETE FROM voip_numbers WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.post('/api/voip/providers/:providerId/buy-number', auth, async (req, res) => {
  try {
    const provider = db.prepare('SELECT * FROM voip_providers WHERE id=?').get(req.params.providerId);
    if (!provider) return res.status(404).json({ error: 'Provider not found' });
    const { country, number_type, capabilities } = req.body;
    let result;
    if (provider.provider_type === 'twilio') {
      result = await twilioCall(provider, `/IncomingPhoneNumbers.json`, 'POST', { PhoneNumber: '', CountryCode: country, SmsEnabled: (capabilities || 'voice,sms').includes('sms'), VoiceEnabled: (capabilities || 'voice,sms').includes('voice') });
    } else {
      result = { message: 'Number purchase simulated for this provider' };
    }
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ── SIP Trunks ───────────────────────────────────────────────

app.get('/api/voip/trunks', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM sip_trunks ORDER BY created_at DESC').all());
});

app.post('/api/voip/trunks', auth, (req, res) => {
  const { name, provider, sip_server, sip_username, sip_password, sip_domain, trunk_context, register, codecs, dtmf_mode } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO sip_trunks (id,name,provider,sip_server,sip_username,sip_password,sip_domain,trunk_context,register,codecs,dtmf_mode) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, name, provider || '', sip_server, sip_username || '', sip_password || '', sip_domain || '', trunk_context || 'default', register ? 1 : 0, codecs || 'PCMU,PCMA,opus', dtmf_mode || 'rfc2833');
  res.json({ id });
});

app.put('/api/voip/trunks/:id', auth, (req, res) => {
  const { name, provider, sip_server, sip_username, sip_password, sip_domain, trunk_context, register, codecs, dtmf_mode, active } = req.body;
  db.prepare('UPDATE sip_trunks SET name=?,provider=?,sip_server=?,sip_username=?,sip_password=?,sip_domain=?,trunk_context=?,register=?,codecs=?,dtmf_mode=?,active=? WHERE id=?')
    .run(name, provider || '', sip_server, sip_username || '', sip_password || '', sip_domain || '', trunk_context || 'default', register ? 1 : 0, codecs || 'PCMU,PCMA,opus', dtmf_mode || 'rfc2833', active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/trunks/:id', auth, (req, res) => {
  db.prepare('DELETE FROM sip_trunks WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── IVR Menus ────────────────────────────────────────────────

app.get('/api/voip/ivr/menus', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM ivr_menus ORDER BY created_at DESC').all());
});

app.get('/api/voip/ivr/menus/:id', auth, (req, res) => {
  const menu = db.prepare('SELECT * FROM ivr_menus WHERE id=?').get(req.params.id);
  if (!menu) return res.status(404).json({ error: 'IVR menu not found' });
  const steps = db.prepare('SELECT * FROM ivr_steps WHERE menu_id=? ORDER BY sort_order').all(req.params.id);
  res.json({ ...menu, steps });
});

app.post('/api/voip/ivr/menus', auth, (req, res) => {
  const { name, greeting_text, greeting_audio, timeout_sec, max_attempts, steps } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO ivr_menus (id,name,greeting_text,greeting_audio,timeout_sec,max_attempts) VALUES (?,?,?,?,?,?)')
    .run(id, name, greeting_text || '', greeting_audio || '', timeout_sec || 10, max_attempts || 3);

  if (steps && Array.isArray(steps)) {
    const ins = db.prepare('INSERT INTO ivr_steps (id,menu_id,digit,action_type,action_value,description,sort_order) VALUES (?,?,?,?,?,?,?)');
    steps.forEach((s, i) => ins.run(uuidv4(), id, String(s.digit), s.action_type || 'forward', s.action_value || '', s.description || '', i));
  }

  res.json({ id });
});

app.put('/api/voip/ivr/menus/:id', auth, (req, res) => {
  const { name, greeting_text, greeting_audio, timeout_sec, max_attempts, active, steps } = req.body;
  db.prepare('UPDATE ivr_menus SET name=?,greeting_text=?,greeting_audio=?,timeout_sec=?,max_attempts=?,active=? WHERE id=?')
    .run(name, greeting_text || '', greeting_audio || '', timeout_sec || 10, max_attempts || 3, active ? 1 : 0, req.params.id);

  if (steps && Array.isArray(steps)) {
    db.prepare('DELETE FROM ivr_steps WHERE menu_id=?').run(req.params.id);
    const ins = db.prepare('INSERT INTO ivr_steps (id,menu_id,digit,action_type,action_value,description,sort_order) VALUES (?,?,?,?,?,?,?)');
    steps.forEach((s, i) => ins.run(uuidv4(), req.params.id, String(s.digit), s.action_type || 'forward', s.action_value || '', s.description || '', i));
  }

  res.json({ message: 'Updated' });
});

app.delete('/api/voip/ivr/menus/:id', auth, (req, res) => {
  db.prepare('DELETE FROM ivr_steps WHERE menu_id=?').run(req.params.id);
  db.prepare('DELETE FROM ivr_menus WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Call Routing Rules ───────────────────────────────────────

app.get('/api/voip/routing-rules', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM call_routing_rules ORDER BY priority DESC, created_at DESC').all());
});

app.post('/api/voip/routing-rules', auth, (req, res) => {
  const { name, match_type, match_value, action_type, action_value, priority } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO call_routing_rules (id,name,match_type,match_value,action_type,action_value,priority) VALUES (?,?,?,?,?,?,?)')
    .run(id, name, match_type || 'number', match_value || '', action_type || 'forward', action_value || '', priority || 0);
  res.json({ id });
});

app.put('/api/voip/routing-rules/:id', auth, (req, res) => {
  const { name, match_type, match_value, action_type, action_value, priority, active } = req.body;
  db.prepare('UPDATE call_routing_rules SET name=?,match_type=?,match_value=?,action_type=?,action_value=?,priority=?,active=? WHERE id=?')
    .run(name, match_type || 'number', match_value || '', action_type || 'forward', action_value || '', priority || 0, active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/routing-rules/:id', auth, (req, res) => {
  db.prepare('DELETE FROM call_routing_rules WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Call Logs ────────────────────────────────────────────────

app.get('/api/voip/calls', auth, (req, res) => {
  const { direction, status, disposition, agent_id, date_from, date_to, search } = req.query;
  let sql = 'SELECT * FROM call_logs WHERE 1=1', params = [];
  if (direction) { sql += ' AND direction=?'; params.push(direction); }
  if (status) { sql += ' AND status=?'; params.push(status); }
  if (disposition) { sql += ' AND disposition=?'; params.push(disposition); }
  if (agent_id) { sql += ' AND agent_id=?'; params.push(agent_id); }
  if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
  if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
  if (search) { sql += ' AND (from_number LIKE ? OR to_number LIKE ? OR notes LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  sql += ' ORDER BY created_at DESC LIMIT 500';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/voip/calls/:id', auth, (req, res) => {
  const call = db.prepare('SELECT * FROM call_logs WHERE id=?').get(req.params.id);
  if (!call) return res.status(404).json({ error: 'Call not found' });
  const recordings = db.prepare('SELECT * FROM call_recordings WHERE call_log_id=?').all(req.params.id);
  res.json({ ...call, recordings });
});

app.put('/api/voip/calls/:id', auth, (req, res) => {
  const { disposition, notes, agent_id, duration_sec, cost, status, ended_at } = req.body;
  db.prepare('UPDATE call_logs SET disposition=?,notes=?,agent_id=?,duration_sec=?,cost=?,status=?,ended_at=? WHERE id=?')
    .run(disposition || '', notes || '', agent_id || '', duration_sec || 0, cost || 0, status || '', ended_at || '', req.params.id);
  res.json({ message: 'Updated' });
});

app.get('/api/voip/calls/:id/transcription', auth, async (req, res) => {
  const rec = db.prepare('SELECT * FROM call_recordings WHERE call_log_id=? LIMIT 1').get(req.params.id);
  if (!rec) return res.status(404).json({ error: 'No recording found' });
  res.json({ transcription: rec.transcription || '' });
});

// ── Call Recordings ──────────────────────────────────────────

app.get('/api/voip/recordings', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM call_recordings ORDER BY created_at DESC LIMIT 200').all());
});

app.get('/api/voip/recordings/:id', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM call_recordings WHERE id=?').get(req.params.id) || {});
});

// ── Call Queues ─────────────────────────────────────────────

app.get('/api/voip/queues', auth, (req, res) => {
  const queues = db.prepare('SELECT * FROM call_queues ORDER BY created_at DESC').all();
  for (const q of queues) {
    q.agents = db.prepare('SELECT * FROM call_queue_agents WHERE queue_id=?').all(q.id);
  }
  res.json(queues);
});

app.post('/api/voip/queues', auth, (req, res) => {
  const { name, strategy, max_wait_sec, hold_music, announcement } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO call_queues (id,name,strategy,max_wait_sec,hold_music,announcement) VALUES (?,?,?,?,?,?)')
    .run(id, name, strategy || 'longest-idle', max_wait_sec || 300, hold_music || '', announcement || '');
  res.json({ id });
});

app.put('/api/voip/queues/:id', auth, (req, res) => {
  const { name, strategy, max_wait_sec, hold_music, announcement, active } = req.body;
  db.prepare('UPDATE call_queues SET name=?,strategy=?,max_wait_sec=?,hold_music=?,announcement=?,active=? WHERE id=?')
    .run(name, strategy || 'longest-idle', max_wait_sec || 300, hold_music || '', announcement || '', active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/queues/:id', auth, (req, res) => {
  db.prepare('DELETE FROM call_queue_agents WHERE queue_id=?').run(req.params.id);
  db.prepare('DELETE FROM call_queues WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Queue Agents ─────────────────────────────────────────────

app.get('/api/voip/queues/:queueId/agents', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM call_queue_agents WHERE queue_id=?').all(req.params.queueId));
});

app.post('/api/voip/queues/:queueId/agents', auth, (req, res) => {
  const { agent_name, phone_number, wrapup_sec, max_calls } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO call_queue_agents (id,queue_id,agent_name,phone_number,wrapup_sec,max_calls) VALUES (?,?,?,?,?,?)')
    .run(id, req.params.queueId, agent_name, phone_number, wrapup_sec || 10, max_calls || 1);
  res.json({ id });
});

app.put('/api/voip/agents/:id', auth, (req, res) => {
  const { agent_name, phone_number, status, wrapup_sec, max_calls } = req.body;
  db.prepare('UPDATE call_queue_agents SET agent_name=?,phone_number=?,status=?,wrapup_sec=?,max_calls=? WHERE id=?')
    .run(agent_name, phone_number, status || 'available', wrapup_sec || 10, max_calls || 1, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/agents/:id', auth, (req, res) => {
  db.prepare('DELETE FROM call_queue_agents WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Call Dispositions ────────────────────────────────────────

app.get('/api/voip/dispositions', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM call_dispositions ORDER BY sort_order').all());
});

app.post('/api/voip/dispositions', auth, (req, res) => {
  const { name, color, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO call_dispositions (id,name,color,sort_order) VALUES (?,?,?,?)')
    .run(id, name, color || '#3b82f6', sort_order || 99);
  res.json({ id });
});

app.put('/api/voip/dispositions/:id', auth, (req, res) => {
  const { name, color, sort_order } = req.body;
  db.prepare('UPDATE call_dispositions SET name=?,color=?,sort_order=? WHERE id=?')
    .run(name, color || '#3b82f6', sort_order || 99, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/voip/dispositions/:id', auth, (req, res) => {
  db.prepare('DELETE FROM call_dispositions WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── VoIP Dashboard Stats ─────────────────────────────────────

app.get('/api/voip/stats', auth, (req, res) => {
  const days = parseInt(req.query.days) || 30;
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();

  const totalCalls = db.prepare('SELECT count(*) as c FROM call_logs WHERE created_at >= ?').get(cutoff).c;
  const inbound = db.prepare('SELECT count(*) as c FROM call_logs WHERE direction="inbound" AND created_at >= ?').get(cutoff).c;
  const outbound = db.prepare('SELECT count(*) as c FROM call_logs WHERE direction="outbound" AND created_at >= ?').get(cutoff).c;
  const answered = db.prepare('SELECT count(*) as c FROM call_logs WHERE status="completed" AND created_at >= ?').get(cutoff).c;
  const missed = db.prepare('SELECT count(*) as c FROM call_logs WHERE status IN ("no-answer","failed","busy") AND created_at >= ?').get(cutoff).c;
  const avgDuration = db.prepare('SELECT avg(duration_sec) as avg FROM call_logs WHERE created_at >= ?').get(cutoff).avg || 0;
  const totalCost = db.prepare('SELECT sum(cost) as total FROM call_logs WHERE created_at >= ?').get(cutoff).total || 0;

  const byDisposition = db.prepare(
    'SELECT disposition, count(*) as count FROM call_logs WHERE created_at >= ? GROUP BY disposition ORDER BY count DESC'
  ).all(cutoff);

  const byDay = db.prepare(
    'SELECT date(created_at) as day, count(*) as count FROM call_logs WHERE created_at >= ? GROUP BY day ORDER BY day'
  ).all(cutoff);

  res.json({ totalCalls, inbound, outbound, answered, missed, avgDuration: Math.round(avgDuration), totalCost, byDisposition, byDay });
});

// ── VoIP Settings ────────────────────────────────────────────

app.get('/api/voip/settings', auth, (req, res) => {
  let settings = db.prepare('SELECT * FROM settings WHERE key="voip_settings"').get();
  if (!settings) settings = { key: 'voip_settings', value: JSON.stringify({
    default_provider: '',
    recording_enabled: true,
    transcription_enabled: false,
    whisper_message: '',
    voicemail_email: '',
    business_hours_start: '09:00',
    business_hours_end: '18:00',
    after_hours_message: 'Thank you for calling. Our business hours are 9 AM to 6 PM. Please leave a message.',
    fallback_number: '',
  })};
  res.json(JSON.parse(settings.value));
});

app.put('/api/voip/settings', auth, (req, res) => {
  const value = JSON.stringify(req.body);
  const existing = db.prepare('SELECT * FROM settings WHERE key="voip_settings"').get();
  if (existing) {
    db.prepare('UPDATE settings SET value=? WHERE key="voip_settings"').run(value);
  } else {
    db.prepare('INSERT INTO settings (key,value) VALUES (?,?)').run('voip_settings', value);
  }
  res.json({ message: 'Settings saved' });
});

// ══════════════════════════════════════════════════════════════
//  SECTION E – FUNNEL BUILDER API ROUTES
// ══════════════════════════════════════════════════════════════

app.get('/api/funnels', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM funnels ORDER BY updated_at DESC').all());
});

app.get('/api/funnels/:id', auth, (req, res) => {
  const funnel = db.prepare('SELECT * FROM funnels WHERE id=?').get(req.params.id);
  if (!funnel) return res.status(404).json({ error: 'Funnel not found' });
  const steps = db.prepare('SELECT * FROM funnel_steps WHERE funnel_id=? ORDER BY sort_order').all(req.params.id);
  const abTests = db.prepare('SELECT * FROM funnel_ab_tests WHERE funnel_id=?').all(req.params.id);
  for (const test of abTests) {
    test.variants = db.prepare('SELECT * FROM funnel_ab_variants WHERE test_id=?').all(test.id);
  }
  res.json({ ...funnel, steps, abTests });
});

app.post('/api/funnels', auth, (req, res) => {
  const { name, description, settings } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO funnels (id,name,description,settings) VALUES (?,?,?,?)')
    .run(id, name, description || '', JSON.stringify(settings || {}));
  res.json({ id });
});

app.put('/api/funnels/:id', auth, (req, res) => {
  const { name, description, status, entry_page_id, settings } = req.body;
  db.prepare('UPDATE funnels SET name=?,description=?,status=?,entry_page_id=?,settings=? WHERE id=?')
    .run(name, description || '', status || 'draft', entry_page_id || '', JSON.stringify(settings || {}), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/funnels/:id', auth, (req, res) => {
  db.prepare('DELETE FROM funnel_ab_variants WHERE test_id IN (SELECT id FROM funnel_ab_tests WHERE funnel_id=?)').run(req.params.id);
  db.prepare('DELETE FROM funnel_ab_tests WHERE funnel_id=?').run(req.params.id);
  db.prepare('DELETE FROM funnel_steps WHERE funnel_id=?').run(req.params.id);
  db.prepare('DELETE FROM funnels WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Funnel Steps ─────────────────────────────────────────────

app.get('/api/funnels/:funnelId/steps', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM funnel_steps WHERE funnel_id=? ORDER BY sort_order').all(req.params.funnelId));
});

app.post('/api/funnels/:funnelId/steps', auth, (req, res) => {
  const { step_type, title, page_id, content, settings } = req.body;
  const id = uuidv4();
  const maxOrder = db.prepare('SELECT max(sort_order) as m FROM funnel_steps WHERE funnel_id=?').get(req.params.funnelId).m || -1;
  db.prepare('INSERT INTO funnel_steps (id,funnel_id,step_type,title,page_id,content,settings,sort_order) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, req.params.funnelId, step_type || 'landing', title, page_id || '', JSON.stringify(content || {}), JSON.stringify(settings || {}), maxOrder + 1);
  res.json({ id });
});

app.put('/api/funnel-steps/:id', auth, (req, res) => {
  const { step_type, title, page_id, content, settings, sort_order, active } = req.body;
  db.prepare('UPDATE funnel_steps SET step_type=?,title=?,page_id=?,content=?,settings=?,sort_order=?,active=? WHERE id=?')
    .run(step_type, title, page_id || '', JSON.stringify(content || {}), JSON.stringify(settings || {}), sort_order || 0, active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/funnel-steps/:id', auth, (req, res) => {
  db.prepare('DELETE FROM funnel_steps WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.get('/api/funnels/:funnelId/public-steps', (req, res) => {
  const funnel = db.prepare('SELECT * FROM funnels WHERE id=? AND status="active"').get(req.params.funnelId);
  if (!funnel) return res.status(404).json({ error: 'Funnel not found or not active' });
  const steps = db.prepare('SELECT * FROM funnel_steps WHERE funnel_id=? AND active=1 ORDER BY sort_order').all(req.params.funnelId);
  res.json({ funnel: { name: funnel.name, settings: JSON.parse(funnel.settings) }, steps });
});

// ── Funnel A/B Tests ─────────────────────────────────────────

app.get('/api/funnels/:funnelId/ab-tests', auth, (req, res) => {
  const tests = db.prepare('SELECT * FROM funnel_ab_tests WHERE funnel_id=?').all(req.params.funnelId);
  for (const t of tests) {
    t.variants = db.prepare('SELECT * FROM funnel_ab_variants WHERE test_id=?').all(t.id);
  }
  res.json(tests);
});

app.post('/api/funnel-ab-tests', auth, (req, res) => {
  const { funnel_id, step_id, name } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO funnel_ab_tests (id,funnel_id,step_id,name) VALUES (?,?,?,?)')
    .run(id, funnel_id, step_id || '', name);
  res.json({ id });
});

app.put('/api/funnel-ab-tests/:id', auth, (req, res) => {
  const { status, winner_variant, confidence } = req.body;
  db.prepare('UPDATE funnel_ab_tests SET status=?,winner_variant=?,confidence=? WHERE id=?')
    .run(status || 'running', winner_variant || '', confidence || 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/funnel-ab-tests/:id', auth, (req, res) => {
  db.prepare('DELETE FROM funnel_ab_variants WHERE test_id=?').run(req.params.id);
  db.prepare('DELETE FROM funnel_ab_tests WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Funnel A/B Variants ──────────────────────────────────────

app.post('/api/funnel-ab-variants', auth, (req, res) => {
  const { test_id, name, content, weight } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO funnel_ab_variants (id,test_id,name,content,weight) VALUES (?,?,?,?,?)')
    .run(id, test_id, name, JSON.stringify(content || {}), weight || 50);
  res.json({ id });
});

app.put('/api/funnel-ab-variants/:id', auth, (req, res) => {
  const { name, content, weight, conversions, visitors } = req.body;
  db.prepare('UPDATE funnel_ab_variants SET name=?,content=?,weight=?,conversions=?,visitors=? WHERE id=?')
    .run(name, JSON.stringify(content || {}), weight || 50, conversions || 0, visitors || 0, req.params.id);
  res.json({ message: 'Updated' });
});

// ── Funnel Analytics & Events ────────────────────────────────

app.post('/api/funnels/:funnelId/events', async (req, res) => {
  const { event_type, step_id, page_id, referrer, utm_source, utm_medium, utm_campaign, utm_term, utm_content, visitor_id, metadata } = req.body;
  const id = uuidv4();
  const ip = req.ip || req.connection.remoteAddress || '';
  const ua = req.headers['user-agent'] || '';
  db.prepare('INSERT INTO funnel_events (id,funnel_id,visitor_id,event_type,step_id,page_id,referrer,utm_source,utm_medium,utm_campaign,utm_term,utm_content,ip_address,user_agent,metadata) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.funnelId, visitor_id || '', event_type, step_id || '', page_id || '', referrer || '', utm_source || '', utm_medium || '', utm_campaign || '', utm_term || '', utm_content || '', ip, ua, JSON.stringify(metadata || {}));
  res.json({ id });
});

app.get('/api/funnels/:funnelId/analytics', auth, (req, res) => {
  const funnelId = req.params.funnelId;
  const days = parseInt(req.query.days) || 30;
  const cutoff = new Date(Date.now() - days * 86400000).toISOString();

  const totalVisitors = db.prepare('SELECT count(DISTINCT visitor_id) as c FROM funnel_events WHERE funnel_id=? AND created_at >= ?').get(funnelId, cutoff).c;
  const totalConversions = db.prepare('SELECT count(*) as c FROM funnel_conversions WHERE funnel_id=? AND created_at >= ?').get(funnelId, cutoff).c;
  const conversionRate = totalVisitors > 0 ? ((totalConversions / totalVisitors) * 100).toFixed(2) : 0;
  const totalRevenue = db.prepare('SELECT sum(value) as total FROM funnel_conversions WHERE funnel_id=? AND created_at >= ?').get(funnelId, cutoff).total || 0;

  const byStep = db.prepare(
    'SELECT fs.title, count(DISTINCT fe.visitor_id) as visitors FROM funnel_events fe JOIN funnel_steps fs ON fe.step_id=fs.id WHERE fe.funnel_id=? AND fe.created_at >= ? GROUP BY fe.step_id ORDER BY fs.sort_order'
  ).all(funnelId, cutoff);

  const byEventType = db.prepare(
    'SELECT event_type, count(*) as count FROM funnel_events WHERE funnel_id=? AND created_at >= ? GROUP BY event_type ORDER BY count DESC'
  ).all(funnelId, cutoff);

  const byDay = db.prepare(
    'SELECT date(created_at) as day, count(DISTINCT visitor_id) as visitors, count(*) as events FROM funnel_events WHERE funnel_id=? AND created_at >= ? GROUP BY day ORDER BY day'
  ).all(funnelId, cutoff);

  const sourceBreakdown = db.prepare(
    'SELECT utm_source, count(DISTINCT visitor_id) as visitors FROM funnel_events WHERE funnel_id=? AND utm_source != "" AND created_at >= ? GROUP BY utm_source ORDER BY visitors DESC LIMIT 10'
  ).all(funnelId, cutoff);

  res.json({ totalVisitors, totalConversions, conversionRate, totalRevenue, byStep, byEventType, byDay, sourceBreakdown });
});

// ── Funnel Conversions ───────────────────────────────────────

app.post('/api/funnels/:funnelId/conversions', (req, res) => {
  const { visitor_id, event_id, conversion_type, value, metadata } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO funnel_conversions (id,funnel_id,visitor_id,event_id,conversion_type,value,metadata) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.params.funnelId, visitor_id || '', event_id || '', conversion_type || 'lead', value || 0, JSON.stringify(metadata || {}));
  res.json({ id });
});

app.get('/api/funnels/:funnelId/conversions', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM funnel_conversions WHERE funnel_id=? ORDER BY created_at DESC LIMIT 500').all(req.params.funnelId));
});

// ══════════════════════════════════════════════════════════════
//  SECTION F – BLOG CMS ENHANCED API ROUTES
// ══════════════════════════════════════════════════════════════

// ── Blog Settings ────────────────────────────────────────────

app.get('/api/blog/settings', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM blog_settings LIMIT 1').get();
  res.json(row || {});
});

app.put('/api/blog/settings', auth, (req, res) => {
  const s = req.body;
  const existing = db.prepare('SELECT id FROM blog_settings LIMIT 1').get();
  if (existing) {
    db.prepare(`UPDATE blog_settings SET site_title=?,site_description=?,site_url=?,posts_per_page=?,default_author=?,allow_comments=?,comment_moderation=?,rss_enabled=?,rss_items=?,social_share=?,related_posts=?,reading_speed=?,custom_css=?,header_code=?,footer_code=? WHERE id=1`)
      .run(s.site_title || 'Blog', s.site_description || '', s.site_url || '', s.posts_per_page || 10, s.default_author || '', s.allow_comments !== undefined ? (s.allow_comments ? 1 : 0) : 1, s.comment_moderation !== undefined ? (s.comment_moderation ? 1 : 0) : 1, s.rss_enabled !== undefined ? (s.rss_enabled ? 1 : 0) : 1, s.rss_items || 20, s.social_share !== undefined ? (s.social_share ? 1 : 0) : 1, s.related_posts !== undefined ? (s.related_posts ? 1 : 0) : 1, s.reading_speed || 200, s.custom_css || '', s.header_code || '', s.footer_code || '');
  }
  res.json({ message: 'Settings saved' });
});

// ── Posts ────────────────────────────────────────────────────

app.get('/api/blog/posts', auth, (req, res) => {
  const { status, search, category, tag, author, page = 1, limit = 20 } = req.query;
  let sql = 'SELECT bp.*, bc.name as category_name, ba.name as author_name FROM blog_posts bp LEFT JOIN blog_categories bc ON bp.category_id=bc.id LEFT JOIN blog_authors ba ON bp.author_id=ba.id WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND bp.status=?'; params.push(status); }
  if (search) { sql += ' AND (bp.title LIKE ? OR bp.excerpt LIKE ? OR bp.content LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  if (category) { sql += ' AND bp.category_id=?'; params.push(category); }
  if (tag) { sql += ' AND (bp.tags LIKE ?)'; params.push(`%"${tag}"%`); }
  if (author) { sql += ' AND bp.author_id=?'; params.push(author); }
  sql += ' ORDER BY bp.created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
  const posts = db.prepare(sql).all(...params);
  res.json({ posts, page: parseInt(page), limit: parseInt(limit) });
});

app.get('/api/blog/posts/slug/:slug', (req, res) => {
  const post = db.prepare('SELECT bp.*, bc.name as category_name, ba.name as author_name FROM blog_posts bp LEFT JOIN blog_categories bc ON bp.category_id=bc.id LEFT JOIN blog_authors ba ON bp.author_id=ba.id WHERE bp.slug=?').get(req.params.slug);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json(post);
});

app.get('/api/blog/posts/:id', auth, (req, res) => {
  const post = db.prepare('SELECT * FROM blog_posts WHERE id=?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json(post);
});

app.post('/api/blog/posts', auth, (req, res) => {
  const { title, slug, excerpt, content, content_html, featured_image, status, post_type, author_id, category_id, tags, seo_title, seo_description, seo_keywords, og_image, allow_comments, is_featured, is_pinned, publish_at } = req.body;
  const id = uuidv4();
  const readingTime = Math.max(1, Math.ceil(((content || '').split(/\s+/).length) / 200));
  const now = new Date().toISOString();
  const publishedAt = (status === 'published') ? (publish_at || now) : null;
  db.prepare('INSERT INTO blog_posts (id,title,slug,excerpt,content,content_html,featured_image,status,post_type,author_id,category_id,tags,seo_title,seo_description,seo_keywords,og_image,reading_time,allow_comments,is_featured,is_pinned,publish_at,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, title, slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80), excerpt || '', content || '', content_html || '', featured_image || '', status || 'draft', post_type || 'post', author_id || '', category_id || '', JSON.stringify(tags || []), seo_title || '', seo_description || '', seo_keywords || '', og_image || '', readingTime, allow_comments !== false ? 1 : 0, is_featured ? 1 : 0, is_pinned ? 1 : 0, publish_at || '', publishedAt, now, now);
  res.json({ id });
});

app.put('/api/blog/posts/:id', auth, (req, res) => {
  const { title, slug, excerpt, content, content_html, featured_image, status, post_type, author_id, category_id, tags, seo_title, seo_description, seo_keywords, og_image, allow_comments, is_featured, is_pinned, publish_at } = req.body;
  const readingTime = Math.max(1, Math.ceil(((content || '').split(/\s+/).length) / 200));
  const existing = db.prepare('SELECT status FROM blog_posts WHERE id=?').get(req.params.id);
  const now = new Date().toISOString();
  let publishedAt = existing.published_at;
  if (existing.status !== 'published' && status === 'published') {
    publishedAt = publish_at || now;
  }
  db.prepare('UPDATE blog_posts SET title=?,slug=?,excerpt=?,content=?,content_html=?,featured_image=?,status=?,post_type=?,author_id=?,category_id=?,tags=?,seo_title=?,seo_description=?,seo_keywords=?,og_image=?,reading_time=?,allow_comments=?,is_featured=?,is_pinned=?,publish_at=?,published_at=?,updated_at=? WHERE id=?')
    .run(title, slug || '', excerpt || '', content || '', content_html || '', featured_image || '', status || 'draft', post_type || 'post', author_id || '', category_id || '', JSON.stringify(tags || []), seo_title || '', seo_description || '', seo_keywords || '', og_image || '', readingTime, allow_comments ? 1 : 0, is_featured ? 1 : 0, is_pinned ? 1 : 0, publish_at || '', publishedAt || '', now, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/blog/posts/:id', auth, (req, res) => {
  db.prepare('DELETE FROM blog_comments WHERE post_id=?').run(req.params.id);
  db.prepare('DELETE FROM blog_seo WHERE post_id=?').run(req.params.id);
  db.prepare('DELETE FROM blog_post_revisions WHERE post_id=?').run(req.params.id);
  db.prepare('DELETE FROM blog_posts WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Blog Revisions ───────────────────────────────────────────

app.post('/api/blog/posts/:id/revisions', auth, (req, res) => {
  const { title, content, excerpt, change_summary } = req.body;
  const id = uuidv4();
  const post = db.prepare('SELECT author_id FROM blog_posts WHERE id=?').get(req.params.id);
  db.prepare('INSERT INTO blog_post_revisions (id,post_id,title,content,excerpt,author_id,change_summary) VALUES (?,?,?,?,?,?,?)')
    .run(id, req.params.id, title, content || '', excerpt || '', post ? post.author_id : '', change_summary || 'Auto-saved');
  res.json({ id });
});

app.get('/api/blog/posts/:id/revisions', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_post_revisions WHERE post_id=? ORDER BY created_at DESC').all(req.params.id));
});

// ── Categories ───────────────────────────────────────────────

app.get('/api/blog/categories', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_categories ORDER BY sort_order, name').all());
});

app.get('/api/blog/categories/:id/posts', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_posts WHERE category_id=? AND status="published" ORDER BY published_at DESC').all(req.params.id));
});

app.post('/api/blog/categories', auth, (req, res) => {
  const { name, slug, description, color, parent_id, sort_order } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO blog_categories (id,name,slug,description,color,parent_id,sort_order) VALUES (?,?,?,?,?,?,?)')
    .run(id, name, slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), description || '', color || '#3b82f6', parent_id || '', sort_order || 0);
  res.json({ id });
});

app.put('/api/blog/categories/:id', auth, (req, res) => {
  const { name, slug, description, color, parent_id, sort_order } = req.body;
  db.prepare('UPDATE blog_categories SET name=?,slug=?,description=?,color=?,parent_id=?,sort_order=? WHERE id=?')
    .run(name, slug || '', description || '', color || '#3b82f6', parent_id || '', sort_order || 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/blog/categories/:id', auth, (req, res) => {
  db.prepare('UPDATE blog_posts SET category_id=NULL WHERE category_id=?').run(req.params.id);
  db.prepare('DELETE FROM blog_categories WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Tags ─────────────────────────────────────────────────────

app.get('/api/blog/tags', auth, (req, res) => {
  const search = req.query.search;
  let sql = 'SELECT * FROM blog_tags', params = [];
  if (search) { sql += ' WHERE name LIKE ?'; params.push(`%${search}%`); }
  sql += ' ORDER BY name';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/blog/tags', auth, (req, res) => {
  const { name, color } = req.body;
  const id = uuidv4();
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  db.prepare('INSERT INTO blog_tags (id,name,slug,color) VALUES (?,?,?,?)').run(id, name, slug, color || '#6b7280');
  res.json({ id });
});

app.put('/api/blog/tags/:id', auth, (req, res) => {
  const { name, color } = req.body;
  db.prepare('UPDATE blog_tags SET name=?,color=? WHERE id=?').run(name, color || '#6b7280', req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/blog/tags/:id', auth, (req, res) => {
  db.prepare('DELETE FROM blog_tags WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Authors ──────────────────────────────────────────────────

app.get('/api/blog/authors', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_authors ORDER BY name').all());
});

app.get('/api/blog/authors/:id/posts', auth, (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_posts WHERE author_id=? AND status="published" ORDER BY published_at DESC').all(req.params.id));
});

app.post('/api/blog/authors', auth, (req, res) => {
  const { name, slug, bio, avatar, email, website, social_links, bio_html, role } = req.body;
  const id = uuidv4();
  db.prepare('INSERT INTO blog_authors (id,name,slug,bio,avatar,email,website,social_links,bio_html,role) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(id, name, slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), bio || '', avatar || '', email || '', website || '', JSON.stringify(social_links || {}), bio_html || '', role || 'author');
  res.json({ id });
});

app.put('/api/blog/authors/:id', auth, (req, res) => {
  const { name, slug, bio, avatar, email, website, social_links, bio_html, role } = req.body;
  db.prepare('UPDATE blog_authors SET name=?,slug=?,bio=?,avatar=?,email=?,website=?,social_links=?,bio_html=?,role=? WHERE id=?')
    .run(name, slug || '', bio || '', avatar || '', email || '', website || '', JSON.stringify(social_links || {}), bio_html || '', role || 'author', req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/blog/authors/:id', auth, (req, res) => {
  db.prepare('UPDATE blog_posts SET author_id=NULL WHERE author_id=?').run(req.params.id);
  db.prepare('DELETE FROM blog_authors WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Comments ─────────────────────────────────────────────────

app.get('/api/blog/posts/:postId/comments', auth, (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT * FROM blog_comments WHERE post_id=?', params = [req.params.postId];
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/blog/comments', auth, (req, res) => {
  const { status, post_id } = req.query;
  let sql = 'SELECT bc.*, bp.title as post_title FROM blog_comments bc LEFT JOIN blog_posts bp ON bc.post_id=bp.id WHERE 1=1', params = [];
  if (status) { sql += ' AND bc.status=?'; params.push(status); }
  if (post_id) { sql += ' AND bc.post_id=?'; params.push(post_id); }
  sql += ' ORDER BY bc.created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/blog/posts/:postId/comments', async (req, res) => {
  const { author_name, author_email, author_website, content, parent_id } = req.body;
  const id = uuidv4();
  const ip = req.ip || req.connection.remoteAddress || '';
  const ua = req.headers['user-agent'] || '';
  const moderationEnabled = db.prepare('SELECT comment_moderation FROM blog_settings LIMIT 1').get().comment_moderation;
  db.prepare('INSERT INTO blog_comments (id,post_id,parent_id,author_name,author_email,author_website,content,ip_address,user_agent,status) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(id, req.params.postId, parent_id || '', author_name, author_email, author_website || '', content, ip, ua, moderationEnabled ? 'pending' : 'approved');
  db.prepare('UPDATE blog_posts SET comment_count = comment_count + 1 WHERE id=?').run(req.params.postId);
  res.json({ id });
});

app.put('/api/blog/comments/:id', auth, (req, res) => {
  const { status } = req.body;
  const moderatedAt = status ? new Date().toISOString() : '';
  db.prepare('UPDATE blog_comments SET status=?,moderated_at=?,moderated_by=? WHERE id=?')
    .run(status || 'pending', moderatedAt, req.admin.name, req.params.id);
  res.json({ message: 'Updated' });
});

app.put('/api/blog/comments/:id/reply', auth, (req, res) => {
  const { content } = req.body;
  const id = uuidv4();
  const comment = db.prepare('SELECT * FROM blog_comments WHERE id=?').get(req.params.id);
  db.prepare('INSERT INTO blog_comments (id,post_id,parent_id,author_name,author_email,author_website,content,status) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, comment.post_id, req.params.id, req.admin.name, '', '', content, 'approved');
  res.json({ id });
});

app.delete('/api/blog/comments/:id', auth, (req, res) => {
  db.prepare('UPDATE blog_posts SET comment_count = max(0, comment_count - 1) WHERE id = (SELECT post_id FROM blog_comments WHERE id=?)').run(req.params.id);
  db.prepare('DELETE FROM blog_comments WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

app.post('/api/blog/comments/bulk-approve', auth, (req, res) => {
  const { comment_ids } = req.body;
  const now = new Date().toISOString();
  comment_ids.forEach(cid => {
    db.prepare('UPDATE blog_comments SET status="approved",moderated_at=?,moderated_by=? WHERE id=?').run(now, req.admin.name, cid);
  });
  res.json({ approved: comment_ids.length });
});

// ── Media Library ────────────────────────────────────────────

app.get('/api/blog/media', auth, (req, res) => {
  const { category, search } = req.query;
  let sql = 'SELECT * FROM blog_media WHERE 1=1', params = [];
  if (category) { sql += ' AND category=?'; params.push(category); }
  if (search) { sql += ' AND (original_name LIKE ? OR caption LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
  sql += ' ORDER BY created_at DESC LIMIT 100';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/blog/media', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });
  const id = uuidv4();
  const { category, alt_text, caption, tags } = req.body;
  db.prepare('INSERT INTO blog_media (id,filename,original_name,mime_type,size_bytes,url,category,alt_text,caption,tags,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, req.file.filename, req.file.originalname, req.file.mimetype, req.file.size, `/uploads/${req.file.filename}`, category || 'general', alt_text || '', caption || '', JSON.stringify((tags || '').split(',').filter(Boolean)), req.admin.id);
  res.json({ id, url: `/uploads/${req.file.filename}` });
});

app.put('/api/blog/media/:id', auth, (req, res) => {
  const { alt_text, caption, category, tags } = req.body;
  db.prepare('UPDATE blog_media SET alt_text=?,caption=?,category=?,tags=? WHERE id=?')
    .run(alt_text || '', caption || '', category || 'general', JSON.stringify((tags || '').split(',').filter(Boolean)), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/blog/media/:id', auth, (req, res) => {
  db.prepare('DELETE FROM blog_media WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── SEO Per Post ─────────────────────────────────────────────

app.get('/api/blog/posts/:postId/seo', auth, (req, res) => {
  let seo = db.prepare('SELECT * FROM blog_seo WHERE post_id=?').get(req.params.postId);
  if (!seo) {
    const post = db.prepare('SELECT title,excerpt FROM blog_posts WHERE id=?').get(req.params.postId);
    seo = {
      post_id: req.params.postId,
      meta_title: post?.title || '',
      meta_description: post?.excerpt || '',
      meta_keywords: '', canonical_url: '', robots: 'index,follow',
      schema_markup: '', og_title: '', og_description: '', og_image: '', twitter_card: 'summary_large_image'
    };
  }
  res.json(seo);
});

app.put('/api/blog/posts/:postId/seo', auth, (req, res) => {
  const { meta_title, meta_description, meta_keywords, canonical_url, robots, schema_markup, og_title, og_description, og_image, twitter_card } = req.body;
  const existing = db.prepare('SELECT id FROM blog_seo WHERE post_id=?').get(req.params.postId);
  const now = new Date().toISOString();
  if (existing) {
    db.prepare('UPDATE blog_seo SET meta_title=?,meta_description=?,meta_keywords=?,canonical_url=?,robots=?,schema_markup=?,og_title=?,og_description=?,og_image=?,twitter_card=?,updated_at=? WHERE post_id=?')
      .run(meta_title || '', meta_description || '', meta_keywords || '', canonical_url || '', robots || 'index,follow', schema_markup || '', og_title || '', og_description || '', og_image || '', twitter_card || 'summary_large_image', now, req.params.postId);
  } else {
    db.prepare('INSERT INTO blog_seo (post_id,meta_title,meta_description,meta_keywords,canonical_url,robots,schema_markup,og_title,og_description,og_image,twitter_card,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(req.params.postId, meta_title || '', meta_description || '', meta_keywords || '', canonical_url || '', robots || 'index,follow', schema_markup || '', og_title || '', og_description || '', og_image || '', twitter_card || 'summary_large_image', now, now);
  }
  res.json({ message: 'SEO saved' });
});

// ── Blog Dashboard Stats ─────────────────────────────────────

app.get('/api/blog/stats', auth, (req, res) => {
  const total = db.prepare('SELECT count(*) as c FROM blog_posts').get().c;
  const published = db.prepare('SELECT count(*) as c FROM blog_posts WHERE status="published"').get().c;
  const drafts = db.prepare('SELECT count(*) as c FROM blog_posts WHERE status="draft"').get().c;
  const totalComments = db.prepare('SELECT count(*) as c FROM blog_comments').get().c;
  const pendingComments = db.prepare('SELECT count(*) as c FROM blog_comments WHERE status="pending"').get().c;
  const totalCategories = db.prepare('SELECT count(*) as c FROM blog_categories').get().c;
  const totalAuthors = db.prepare('SELECT count(*) as c FROM blog_authors').get().c;
  const totalViews = db.prepare('SELECT sum(views) as t FROM blog_posts').get().t || 0;
  const featured = db.prepare('SELECT count(*) as c FROM blog_posts WHERE is_featured=1').get().c;

  const recentPosts = db.prepare('SELECT id,title,status,views,created_at FROM blog_posts ORDER BY created_at DESC LIMIT 10').all();
  const recentComments = db.prepare('SELECT bc.*,bp.title as post_title FROM blog_comments bc LEFT JOIN blog_posts bp ON bc.post_id=bp.id ORDER BY bc.created_at DESC LIMIT 10').all();
  const popularPosts = db.prepare('SELECT id,title,views,likes FROM blog_posts WHERE status="published" ORDER BY views DESC LIMIT 5').all();

  const byMonth = db.prepare(
    'SELECT strftime("%Y-%m", created_at) as month, count(*) as posts FROM blog_posts GROUP BY month ORDER BY month DESC LIMIT 12'
  ).all();

  res.json({ total, published, drafts, totalComments, pendingComments, totalCategories, totalAuthors, totalViews, featured, recentPosts, recentComments, popularPosts, byMonth });
});

// ── Blog Import/Export ───────────────────────────────────────

app.get('/api/blog/export', auth, (req, res) => {
  const posts = db.prepare('SELECT * FROM blog_posts').all();
  const categories = db.prepare('SELECT * FROM blog_categories').all();
  const tags = db.prepare('SELECT * FROM blog_tags').all();
  const authors = db.prepare('SELECT * FROM blog_authors').all();
  const comments = db.prepare('SELECT * FROM blog_comments').all();
  res.json({ posts, categories, tags, authors, comments, exportedAt: new Date().toISOString() });
});

app.post('/api/blog/import', auth, (req, res) => {
  const data = req.body;
  let imported = { posts: 0, categories: 0, tags: 0, authors: 0, comments: 0 };

  if (data.categories) {
    const ins = db.prepare('INSERT OR IGNORE INTO blog_categories (id,name,slug,description,color) VALUES (?,?,?,?,?)');
    data.categories.forEach(c => {
      ins.run(c.id || uuidv4(), c.name, c.slug || '', c.description || '', c.color || '#3b82f6');
      imported.categories++;
    });
  }
  if (data.tags) {
    const ins = db.prepare('INSERT OR IGNORE INTO blog_tags (id,name,slug,color) VALUES (?,?,?,?)');
    data.tags.forEach(t => {
      ins.run(t.id || uuidv4(), t.name, t.slug || '', t.color || '#6b7280');
      imported.tags++;
    });
  }
  if (data.authors) {
    const ins = db.prepare('INSERT OR IGNORE INTO blog_authors (id,name,slug,bio) VALUES (?,?,?,?)');
    data.authors.forEach(a => {
      ins.run(a.id || uuidv4(), a.name, a.slug || '', a.bio || '');
      imported.authors++;
    });
  }
  if (data.posts) {
    const ins = db.prepare('INSERT OR IGNORE INTO blog_posts (id,title,slug,excerpt,content,content_html,status,author_id,category_id,tags,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    data.posts.forEach(p => {
      ins.run(p.id || uuidv4(), p.title, p.slug || '', p.excerpt || '', p.content || '', p.content_html || '', p.status || 'draft', p.author_id || '', p.category_id || '', p.tags || '[]', p.created_at, p.updated_at || new Date().toISOString());
      imported.posts++;
    });
  }
  res.json({ message: `Imported ${imported.posts} posts, ${imported.categories} categories, ${imported.tags} tags, ${imported.authors} authors`, imported });
});

// ── Public RSS Feed ──────────────────────────────────────────

app.get('/blog/rss.xml', (req, res) => {
  res.set('Content-Type', 'application/rss+xml');
  const settings = db.prepare('SELECT * FROM blog_settings LIMIT 1').get() || {};
  const posts = db.prepare('SELECT * FROM blog_posts WHERE status="published" ORDER BY published_at DESC LIMIT ?').all(settings.rss_items || 20);
  const siteUrl = settings.site_url || 'http://localhost';

  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${settings.site_title || 'Blog'}</title>
<link>${siteUrl}</link>
<description>${settings.site_description || ''}</description>
<language>en</language>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
<atom:link href="${siteUrl}/blog/rss.xml" rel="self" type="application/rss+xml"/>`;

  posts.forEach(p => {
    const url = `${siteUrl}/blog/post/${p.slug}`;
    xml += `
<item>
<title>${p.title}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<pubDate>${p.published_at ? new Date(p.published_at).toUTCString() : new Date(p.created_at).toUTCString()}</pubDate>
<description>${p.excerpt || p.content.substring(0, 500)}</description>
${p.featured_image ? `<enclosure url="${siteUrl}${p.featured_image}" type="image/jpeg"/>` : ''}
</item>`;
  });

  xml += `\n</channel>\n</rss>`;
  res.send(xml);
});

// ── Public Blog Posts (no auth) ──────────────────────────────

app.get('/blog/api/posts', (req, res) => {
  const { page = 1, limit = 10, category, tag, search } = req.query;
  let sql = 'SELECT bp.*, bc.name as category_name, ba.name as author_name, ba.avatar as author_avatar FROM blog_posts bp LEFT JOIN blog_categories bc ON bp.category_id=bc.id LEFT JOIN blog_authors ba ON bp.author_id=ba.id WHERE bp.status="published"', params = [];
  if (category) { sql += ' AND bc.slug=?'; params.push(category); }
  if (tag) { sql += ' AND bp.tags LIKE ?'; params.push(`%"${tag}"%`); }
  if (search) { sql += ' AND (bp.title LIKE ? OR bp.excerpt LIKE ? OR bp.content LIKE ?)'; params.push(`%${search}%`, `%${search}%`, `%${search}%`); }
  sql += ' ORDER BY bp.is_pinned DESC, bp.published_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
  res.json(db.prepare(sql).all(...params));
});

app.get('/blog/api/categories', (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_categories ORDER BY sort_order, name').all());
});

app.get('/blog/api/tags', (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_tags ORDER BY name').all());
});

app.get('/blog/api/authors', (req, res) => {
  res.json(db.prepare('SELECT * FROM blog_authors ORDER BY name').all());
});

app.get('/blog/api/post/:slug', (req, res) => {
  db.prepare('UPDATE blog_posts SET views = views + 1 WHERE slug=?').run(req.params.slug);
  const post = db.prepare('SELECT bp.*, bc.name as category_name, bc.slug as category_slug, ba.name as author_name, ba.avatar as author_avatar, ba.bio as author_bio FROM blog_posts bp LEFT JOIN blog_categories bc ON bp.category_id=bc.id LEFT JOIN blog_authors ba ON bp.author_id=ba.id WHERE bp.slug=? AND bp.status="published"').get(req.params.slug);
  if (!post) return res.status(404).json({ error: 'Not found' });
  res.json(post);
});

app.get('/blog/api/related/:postId', (req, res) => {
  const post = db.prepare('SELECT category_id,tags FROM blog_posts WHERE id=?').get(req.params.postId);
  if (!post) return res.json([]);
  const tags = JSON.parse(post.tags || '[]');
  const limit = parseInt(req.query.limit) || 4;
  let sql = 'SELECT id,title,slug,excerpt,featured_image,published_at FROM blog_posts WHERE status="published" AND id!=?';
  const params = [req.params.postId];
  if (post.category_id) { sql += ' AND category_id=?'; params.push(post.category_id); }
  sql += ' ORDER BY published_at DESC LIMIT ?';
  res.json(db.prepare(sql, ...params, limit).all());
});

app.post('/blog/api/search', (req, res) => {
  const { q, limit = 20 } = req.body;
  const results = db.prepare('SELECT id,title,slug,excerpt,featured_image,published_at FROM blog_posts WHERE status="published" AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?) ORDER BY published_at DESC LIMIT ?').all(`%${q}%`, `%${q}%`, `%${q}%`, parseInt(limit));
  res.json(results);
});

// ── Webhook for external events (Zapier, Make, etc.) ─────────

app.post('/api/blog/webhook/new-comment', (req, res) => {
  const { post_id, author_name, content } = req.body;
  const post = db.prepare('SELECT title FROM blog_posts WHERE id=?').get(post_id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const eventId = uuidv4();
  db.prepare('INSERT INTO funnel_events (id,funnel_id,visitor_id,event_type,page_id,metadata) VALUES (?,?,?,?,?,?)')
    .run(eventId, '', '', 'blog_comment', post_id, JSON.stringify({ author_name, content, post_title: post.title }));
  res.json({ eventId });
});
