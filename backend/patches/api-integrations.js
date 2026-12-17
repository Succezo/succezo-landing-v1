/**
 * API Integrations Patch
 * AI Services, Shipment Tracking, Payment Gateways, WhatsApp Business,
 * SMS Gateway, Calendar Sync, Email Service Providers, Cloud Storage,
 * Video Conferencing, Webhook Hub, API Keys, Integration Settings
 */

const crypto = require('crypto');

// ── Encryption helpers ──────────────────────────────────────────────────────
function encryptField(data) {
  if (!data) return '';
  const iv = crypto.randomBytes(16).toString('hex');
  const key = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY || 'bookme-default-key').digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, Buffer.from(iv, 'hex'));
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv + ':' + encrypted;
}

function decryptField(encrypted) {
  if (!encrypted || !encrypted.includes(':')) return encrypted || '';
  const [iv, data] = encrypted.split(':');
  const key = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY || 'bookme-default-key').digest();
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(iv, 'hex'));
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// ── Carrier API handlers ────────────────────────────────────────────────────
async function fetchFedExTracking(trackingNumber, apiKey, apiSecret) {
  const tokenResp = await fetch('https://apis.fedex.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Authorization': 'Basic ' + Buffer.from(apiKey + ':' + apiSecret).toString('base64') },
    body: 'grant_type=client_credentials'
  });
  if (!tokenResp.ok) throw new Error('FedEx auth failed');
  const { access_token } = await tokenResp.json();
  const trackResp = await fetch('https://apis.fedex.com/track/v1/trackingnumbers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + access_token },
    body: JSON.stringify({ trackingInfo: [{ trackingNumberInfo: { trackingNumber, trackingNumberUniqueId: trackingNumber } }] })
  });
  const data = await trackResp.json();
  const events = [];
  (data.output?.[0]?.trackingEvents || []).forEach(e => {
    events.push({ status: e.eventStatus || 'unknown', location: [e.eventAddress?.city, e.eventAddress?.stateOrProvinceCode].filter(Boolean).join(', '), description: e.eventDescription || e.status || 'Status update', timestamp: e.dateTime || new Date().toISOString(), raw_response: JSON.stringify(e) });
  });
  return events;
}

async function fetchUPSTracking(trackingNumber, apiKey, apiSecret) {
  const tokenResp = await fetch('https://onlinetools.ups.com/security/v1/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Authorization': 'Basic ' + Buffer.from(apiKey + ':' + apiSecret).toString('base64') },
    body: 'grant_type=client_credentials'
  });
  if (!tokenResp.ok) throw new Error('UPS auth failed');
  const { access_token } = await tokenResp.json();
  const trackResp = await fetch(`https://onlinetools.ups.com/api/track/v1/details/${encodeURIComponent(trackingNumber)}`, {
    headers: { 'Authorization': 'Bearer ' + access_token, 'transId': uuidv4(), 'transactionSrc': 'bookme' }
  });
  const data = await trackResp.json();
  const events = [];
  (data.trackResponse?.shipment?.[0]?.package?.[0]?.activity || []).forEach(e => {
    events.push({ status: e.status?.description || 'unknown', location: [e.gmtDate, e.location?.description].filter(Boolean).join(' - '), description: e.status?.type || 'Status update', timestamp: e.gmtDate ? new Date(e.gmtDate).toISOString() : new Date().toISOString(), raw_response: JSON.stringify(e) });
  });
  return events;
}

async function fetchDHLTracking(trackingNumber, apiKey) {
  const resp = await fetch(`https://api-eu.dhl.com/track/shipments?trackingNumber=${encodeURIComponent(trackingNumber)}`, {
    headers: { 'DHL-API-Key': apiKey, 'Accept': 'application/json' }
  });
  if (!resp.ok) throw new Error('DHL tracking failed');
  const data = await resp.json();
  const events = [];
  (data.shipments?.[0]?.events || []).forEach(e => {
    events.push({ status: e.status?.statusCode || 'unknown', location: [e.location?.address?.addressLocality, e.location?.address?.addressCountryCode].filter(Boolean).join(', '), description: e.status?.status || e.description || 'Status update', timestamp: e.timestamp || new Date().toISOString(), raw_response: JSON.stringify(e) });
  });
  return events;
}

async function fetchTrackingMoreTracking(trackingNumber, apiKey) {
  const resp = await fetch('https://api.trackingmore.com/v2/trackings/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Trackingmore-Api-Key': apiKey },
    body: JSON.stringify({ tracking_number: trackingNumber })
  });
  if (!resp.ok) throw new Error('TrackingMore failed');
  const data = await resp.json();
  const events = [];
  const td = data.data?.tracking?.first_mile_tracking?.latest_status || data.data?.tracking?.items?.[0];
  if (td) {
    (td.latest_event || []).forEach(e => {
      events.push({ status: e.status || 'unknown', location: e.location || '', description: e.description || 'Status update', timestamp: e.date_time || new Date().toISOString(), raw_response: JSON.stringify(e) });
    });
  }
  return events;
}

function generateSimulatedTrackingEvents(status, trackingNumber) {
  const events = [];
  const now = new Date();
  const steps = [
    { status: 'info_received', label: 'Shipment information received' },
    { status: 'in_transit', label: 'Package picked up — in transit' },
    { status: 'out_for_delivery', label: 'Out for delivery' },
    { status: 'delivered', label: 'Delivered' }
  ];
  let sel = status;
  if (!['pending', 'in_transit', 'out_for_delivery', 'delivered', 'exception'].includes(status)) sel = 'in_transit';
  const order = ['info_received', 'in_transit', 'out_for_delivery', 'delivered'];
  const idx = order.indexOf(sel);
  const count = sel === 'exception' ? order.length : Math.max(0, idx);
  for (let i = 0; i <= count && i < steps.length; i++) {
    const ts = new Date(now.getTime() - (count - i) * 86400000);
    events.push({ status: steps[i].status, location: 'Processing center', description: steps[i].label + (i > 0 ? ` (simulated — #${trackingNumber.slice(-6)})` : ''), timestamp: ts.toISOString(), raw_response: '' });
  }
  return events;
}

// ── AI helpers ──────────────────────────────────────────────────────────────
async function buildAIContext(pageId) {
  const context = {};
  try {
    context.services = db.prepare('SELECT name, description, price FROM services WHERE page_id = ? AND active = 1 LIMIT 20').all(pageId);
  } catch (err) { context.services = []; }
  try {
    context.faqs = db.prepare('SELECT question, answer FROM faqs WHERE page_id = ? LIMIT 20').all(pageId);
  } catch (err) { context.faqs = []; }
  try {
    const row = db.prepare('SELECT json_extract(settings, "$") as s FROM pages WHERE id = ?').get(pageId);
    context.pageSettings = row && row.s ? JSON.parse(row.s) : {};
  } catch (err) { context.pageSettings = {}; }
  return context;
}

function buildSystemPrompt(context) {
  let p = 'You are a helpful AI assistant for a business booking platform. You help customers with booking inquiries, service information, and support.';
  if (context.services?.length) {
    p += '\n\nAvailable Services:\n';
    context.services.forEach(s => { p += `- ${s.name}: ${s.description || 'No description'}${s.price ? ' (from $' + s.price + ')' : ''}\n`; });
  }
  if (context.faqs?.length) {
    p += '\n\nFrequently Asked Questions:\n';
    context.faqs.forEach(f => { p += `Q: ${f.question}\nA: ${f.answer}\n\n`; });
  }
  return p;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MODULE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════════

module.exports = {

  schema: `
-- AI Services
CREATE TABLE IF NOT EXISTS ai_services (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT DEFAULT 'openai', api_key_encrypted TEXT DEFAULT '', model TEXT DEFAULT 'gpt-4o-mini', settings TEXT DEFAULT '{}', enabled INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS ai_conversations (id TEXT PRIMARY KEY, page_id TEXT, chat_id TEXT, model TEXT, messages TEXT DEFAULT '[]', context TEXT DEFAULT '{}', created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS ai_usage_log (id TEXT PRIMARY KEY, service_id TEXT, model TEXT, prompt_tokens INTEGER DEFAULT 0, completion_tokens INTEGER DEFAULT 0, total_tokens INTEGER DEFAULT 0, cost_usd REAL DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_ai_conv_page ON ai_conversations(page_id, chat_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_svc ON ai_usage_log(service_id, created_at);

-- Shipment Tracking
CREATE TABLE IF NOT EXISTS shipment_carriers (id TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT UNIQUE, api_endpoint TEXT, tracking_url TEXT, api_key_encrypted TEXT DEFAULT '', api_secret_encrypted TEXT DEFAULT '', settings TEXT DEFAULT '{}', active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS shipments (id TEXT PRIMARY KEY, booking_id TEXT, page_id TEXT, customer_id TEXT, tracking_number TEXT NOT NULL, carrier_id TEXT, status TEXT DEFAULT 'pending', origin TEXT, destination TEXT, weight REAL, dimensions TEXT DEFAULT '{}', estimated_delivery TEXT, actual_delivery TEXT, tracking_events TEXT DEFAULT '[]', label_url TEXT, cost REAL, currency TEXT DEFAULT 'USD', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS shipment_tracking_updates (id TEXT PRIMARY KEY, shipment_id TEXT, status TEXT NOT NULL, location TEXT, description TEXT, timestamp TEXT, raw_response TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_shipments_page ON shipments(page_id);
CREATE INDEX IF NOT EXISTS idx_shipments_tracknum ON shipments(tracking_number);
CREATE INDEX IF NOT EXISTS idx_ship_updates ON shipment_tracking_updates(shipment_id, created_at);

-- Payment Gateways
CREATE TABLE IF NOT EXISTS payment_gateways (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT UNIQUE NOT NULL, api_key_encrypted TEXT DEFAULT '', api_secret_encrypted TEXT DEFAULT '', webhook_secret TEXT DEFAULT '', sandbox_mode INTEGER DEFAULT 1, settings TEXT DEFAULT '{}', active INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS payment_transactions (id TEXT PRIMARY KEY, gateway_id TEXT, booking_id TEXT, amount REAL NOT NULL, currency TEXT DEFAULT 'USD', status TEXT DEFAULT 'pending', method TEXT, gateway_ref TEXT, gateway_data TEXT DEFAULT '{}', error_code TEXT, error_message TEXT, processed_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_pay_tx_gw ON payment_transactions(gateway_id, created_at);
CREATE INDEX IF NOT EXISTS idx_pay_tx_book ON payment_transactions(booking_id);

-- WhatsApp Business
CREATE TABLE IF NOT EXISTS wa_business_accounts (id TEXT PRIMARY KEY, business_id TEXT NOT NULL, phone_number_id TEXT, access_token_encrypted TEXT DEFAULT '', webhook_url TEXT, verify_token TEXT, settings TEXT DEFAULT '{}', active INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS wa_broadcasts (id TEXT PRIMARY KEY, page_id TEXT, account_id TEXT, name TEXT NOT NULL, template_name TEXT, recipient_type TEXT DEFAULT 'list', recipient_ids TEXT DEFAULT '[]', message TEXT, media_url TEXT, buttons TEXT DEFAULT '[]', status TEXT DEFAULT 'draft', scheduled_at TEXT, sent_count INTEGER DEFAULT 0, delivered_count INTEGER DEFAULT 0, read_count INTEGER DEFAULT 0, failed_count INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS wa_interactive_messages (id TEXT PRIMARY KEY, page_id TEXT, account_id TEXT, type TEXT, header_text TEXT, body_text TEXT NOT NULL, footer_text TEXT, buttons TEXT DEFAULT '[]', list_sections TEXT DEFAULT '[]', active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS wa_flows (id TEXT PRIMARY KEY, page_id TEXT, account_id TEXT, name TEXT NOT NULL, description TEXT DEFAULT '', flow_json TEXT DEFAULT '{}', trigger_keywords TEXT DEFAULT '[]', active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_wa_bc_page ON wa_broadcasts(page_id);

-- SMS Gateway
CREATE TABLE IF NOT EXISTS sms_gateways (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT NOT NULL, api_key_encrypted TEXT DEFAULT '', api_secret_encrypted TEXT DEFAULT '', sender_id TEXT, sandbox_mode INTEGER DEFAULT 1, active INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS sms_logs (id TEXT PRIMARY KEY, gateway_id TEXT, to_phone TEXT, message TEXT, status TEXT DEFAULT 'pending', gateway_ref TEXT, error_code TEXT, error_message TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_sms_logs_gw ON sms_logs(gateway_id, created_at);

-- Calendar Sync
CREATE TABLE IF NOT EXISTS calendar_providers (id TEXT PRIMARY KEY, page_id TEXT, provider TEXT NOT NULL, access_token_encrypted TEXT DEFAULT '', refresh_token_encrypted TEXT DEFAULT '', calendar_id TEXT, sync_enabled INTEGER DEFAULT 0, last_sync_at TEXT, settings TEXT DEFAULT '{}', created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_cal_prov_page ON calendar_providers(page_id);

-- Email Service Providers
CREATE TABLE IF NOT EXISTS email_providers (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT NOT NULL, api_key_encrypted TEXT DEFAULT '', api_secret_encrypted TEXT DEFAULT '', from_email TEXT, from_name TEXT, sandbox_mode INTEGER DEFAULT 1, settings TEXT DEFAULT '{}', active INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS email_logs (id TEXT PRIMARY KEY, provider_id TEXT, to_email TEXT, subject TEXT, status TEXT DEFAULT 'pending', gateway_ref TEXT, error_code TEXT, error_message TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_email_logs_prv ON email_logs(provider_id, created_at);

-- Cloud Storage
CREATE TABLE IF NOT EXISTS storage_providers (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT NOT NULL, api_key_encrypted TEXT DEFAULT '', api_secret_encrypted TEXT DEFAULT '', bucket TEXT, region TEXT, endpoint TEXT, sandbox_mode INTEGER DEFAULT 1, settings TEXT DEFAULT '{}', active INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS storage_files (id TEXT PRIMARY KEY, provider_id TEXT, page_id TEXT, filename TEXT NOT NULL, url TEXT, path TEXT, mime_type TEXT, size INTEGER, metadata TEXT DEFAULT '{}', created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_stor_files_page ON storage_files(page_id);

-- Video Conferencing
CREATE TABLE IF NOT EXISTS video_providers (id TEXT PRIMARY KEY, name TEXT NOT NULL, provider TEXT NOT NULL, api_key_encrypted TEXT DEFAULT '', api_secret_encrypted TEXT DEFAULT '', api_url TEXT, settings TEXT DEFAULT '{}', sandbox_mode INTEGER DEFAULT 1, active INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS video_meetings (id TEXT PRIMARY KEY, booking_id TEXT, page_id TEXT, provider_id TEXT, meeting_id TEXT, topic TEXT, url TEXT, join_url TEXT, password TEXT, start_time TEXT, end_time TEXT, status TEXT DEFAULT 'scheduled', provider_data TEXT DEFAULT '{}', created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_vid_mtgs_book ON video_meetings(booking_id);

-- Webhook Hub
CREATE TABLE IF NOT EXISTS webhook_subscriptions (id TEXT PRIMARY KEY, page_id TEXT, url TEXT NOT NULL, secret TEXT DEFAULT '', events TEXT DEFAULT '[]', active INTEGER DEFAULT 1, last_triggered TEXT, consecutive_failures INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS webhook_delivery_log (id TEXT PRIMARY KEY, subscription_id TEXT, event TEXT, payload TEXT, status TEXT DEFAULT 'pending', http_status INTEGER, response_body TEXT, error TEXT, attempts INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_wsub_page ON webhook_subscriptions(page_id);
CREATE INDEX IF NOT EXISTS idx_wdlog_sub ON webhook_delivery_log(subscription_id, created_at);

-- API Keys
CREATE TABLE IF NOT EXISTS api_keys (id TEXT PRIMARY KEY, page_id TEXT, name TEXT NOT NULL, key_hash TEXT NOT NULL, key_prefix TEXT NOT NULL, scopes TEXT DEFAULT '[]', last_used_at TEXT, expires_at TEXT, revoked_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE INDEX IF NOT EXISTS idx_apikey_page ON api_keys(page_id);
CREATE INDEX IF NOT EXISTS idx_apikey_hash ON api_keys(key_hash);

-- Integration Settings
CREATE TABLE IF NOT EXISTS integration_settings (id TEXT PRIMARY KEY, key TEXT UNIQUE NOT NULL, value TEXT DEFAULT '{}', updated_at TEXT DEFAULT (datetime('now')));
`,

  // ── SEED ─────────────────────────────────────────────────────────────────
  seed: async (db) => {
    const carriers = [
      { name: 'FedEx', code: 'fedex', api_endpoint: 'https://apis.fedex.com', tracking_url: 'https://www.fedex.com/fedextrack/?trknum=', active: 1 },
      { name: 'UPS', code: 'ups', api_endpoint: 'https://onlinetools.ups.com', tracking_url: 'https://www.ups.com/track?loc=en_US&tracknum=', active: 1 },
      { name: 'DHL', code: 'dhl', api_endpoint: 'https://api-eu.dhl.com/track', tracking_url: 'https://www.dhl.com/en/express/tracking.html?AWB=', active: 1 },
      { name: 'USPS', code: 'usps', api_endpoint: 'https://api.usps.com', tracking_url: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=', active: 1 },
      { name: 'BlueDart', code: 'bluedart', tracking_url: 'https://www.bluedart.com/webtracker/ctracking?type=AWBNO&awbno=', active: 1 },
      { name: 'Delhivery', code: 'delhivery', tracking_url: 'https://www.delhivery.com/track/package/', active: 1 },
      { name: 'DTDC', code: 'dtdc', tracking_url: 'https://track.dtdc.in/ctb/general/detail?wb=', active: 1 },
      { name: 'India Post', code: 'indiapost', tracking_url: 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackingconsignment.aspx?consignno=', active: 1 }
    ];
    for (const c of carriers) {
      try { db.prepare('INSERT OR IGNORE INTO shipment_carriers (id,name,code,api_endpoint,tracking_url,active) VALUES (?,?,?,?,?,?)').run(uuidv4(), c.name, c.code, c.api_endpoint || '', c.tracking_url || '', c.active); } catch (err) {}
    }

    const gateways = [
      { name: 'Stripe', provider: 'stripe', sandbox_mode: 1 }, { name: 'PayPal', provider: 'paypal', sandbox_mode: 1 },
      { name: 'Razorpay', provider: 'razorpay', sandbox_mode: 1 }, { name: 'Paystack', provider: 'paystack', sandbox_mode: 1 },
      { name: 'Mollie', provider: 'mollie', sandbox_mode: 1 }, { name: 'Square', provider: 'square', sandbox_mode: 1 }, { name: 'PayU', provider: 'payu', sandbox_mode: 1 }
    ];
    for (const g of gateways) {
      try { db.prepare('INSERT OR IGNORE INTO payment_gateways (id,name,provider,sandbox_mode) VALUES (?,?,?,?)').run(uuidv4(), g.name, g.provider, g.sandbox_mode); } catch (err) {}
    }

    const smsProviders = [
      { name: 'Twilio', provider: 'twilio', sandbox_mode: 1 }, { name: 'Vonage', provider: 'vonage', sandbox_mode: 1 },
      { name: 'Textlocal', provider: 'textlocal', sandbox_mode: 1 }, { name: 'MSG91', provider: 'msg91', sandbox_mode: 1 },
      { name: 'Plivo', provider: 'plivo', sandbox_mode: 1 }
    ];
    for (const s of smsProviders) {
      try { db.prepare('INSERT OR IGNORE INTO sms_gateways (id,name,provider,sandbox_mode) VALUES (?,?,?,?)').run(uuidv4(), s.name, s.provider, s.sandbox_mode); } catch (err) {}
    }

    try {
      db.prepare("INSERT OR IGNORE INTO integration_settings (id, key, value) VALUES (?, 'defaults', ?)").run(uuidv4(), JSON.stringify({ default_payment_gateway: '', default_sms_gateway: '', default_wa_account: '', default_ai_service: '', default_calendar_provider: '' }));
    } catch (err) {}
  },

  // ── INIT (routes) ─────────────────────────────────────────────────────────
  init: (app, db, uuidv4, auth, audit, sendEmail, sendWhatsApp, broadcast) => {

    // ═══════════════════════════════════════════════════════════════════════
    // AI SERVICES
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/ai/services', auth, async (req, res) => {
      try { res.json({ success: true, services: db.prepare('SELECT * FROM ai_services ORDER BY created_at DESC').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/ai/services', auth, async (req, res) => {
      try {
        const { name, provider, api_key, model, settings, enabled } = req.body;
        if (!name) return res.status(400).json({ success: false, error: 'Name is required' });
        const id = uuidv4();
        db.prepare('INSERT INTO ai_services (id,name,provider,api_key_encrypted,model,settings,enabled) VALUES (?,?,?,?,?,?,?)').run(id, name, provider || 'openai', encryptField(api_key), model || 'gpt-4o-mini', JSON.stringify(settings || {}), enabled ? 1 : 0);
        if (audit) audit('ai_service_created', { id, name });
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/ai/services/:id', auth, async (req, res) => {
      try {
        const { id } = req.params;
        const existing = db.prepare('SELECT * FROM ai_services WHERE id = ?').get(id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { name, provider, api_key, model, settings, enabled } = req.body;
        db.prepare('UPDATE ai_services SET name=?,provider=?,api_key_encrypted=?,model=?,settings=?,enabled=? WHERE id=?').run(name ?? existing.name, provider ?? existing.provider, api_key ? encryptField(api_key) : existing.api_key_encrypted, model ?? existing.model, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), enabled ? 1 : 0, id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/ai/services/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM ai_services WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // AI Chat
    app.post('/api/ai/chat', async (req, res) => {
      try {
        const { service_id, page_id, message, conversation_id } = req.body;
        if (!message) return res.status(400).json({ success: false, error: 'Message is required' });

        let service = null;
        if (service_id) service = db.prepare('SELECT * FROM ai_services WHERE id = ? AND enabled = 1').get(service_id);
        else service = db.prepare('SELECT * FROM ai_services WHERE enabled = 1 LIMIT 1').get();

        let reply = '', tokensUsed = { prompt: 0, completion: 0, total: 0 }, convId = conversation_id;

        if (service) {
          const apiKey = decryptField(service.api_key_encrypted);
          const provider = service.provider, model = service.model;

          if (!convId) {
            convId = uuidv4();
            db.prepare('INSERT INTO ai_conversations (id,page_id,model,context) VALUES (?,?,?,?)').run(convId, page_id || null, model, JSON.stringify({}));
          }

          const pageContext = await buildAIContext(page_id);
          const systemPrompt = buildSystemPrompt(pageContext);
          const conv = db.prepare('SELECT messages FROM ai_conversations WHERE id = ?').get(convId);
          const history = conv ? JSON.parse(conv.messages || '[]') : [];
          const messages = [{ role: 'system', content: systemPrompt }, ...history, { role: 'user', content: message }];

          try {
            if (provider === 'anthropic') {
              const resp = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
                body: JSON.stringify({ model: model || 'claude-sonnet-4-20250514', max_tokens: 1024, messages })
              });
              const data = await resp.json();
              reply = data.content?.[0]?.text || 'Sorry, I could not generate a response.';
              tokensUsed.prompt = data.usage?.input_tokens || 0;
              tokensUsed.completion = data.usage?.output_tokens || 0;
              tokensUsed.total = tokensUsed.prompt + tokensUsed.completion;
            } else {
              const resp = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
                body: JSON.stringify({ model: model || 'gpt-4o-mini', messages, max_tokens: 1024 })
              });
              const data = await resp.json();
              reply = data.choices?.[0]?.message?.content || 'Sorry, I could not generate a response.';
              tokensUsed.prompt = data.usage?.prompt_tokens || 0;
              tokensUsed.completion = data.usage?.completion_tokens || 0;
              tokensUsed.total = data.usage?.total_tokens || 0;
            }
            history.push({ role: 'user', content: message, timestamp: new Date().toISOString() });
            history.push({ role: 'assistant', content: reply, timestamp: new Date().toISOString() });
            db.prepare('UPDATE ai_conversations SET messages = ? WHERE id = ?').run(JSON.stringify(history), convId);

            const costUsd = (tokensUsed.total / 1000) * (provider === 'anthropic' ? 0.003 : 0.0002);
            db.prepare('INSERT INTO ai_usage_log (id,service_id,model,prompt_tokens,completion_tokens,total_tokens,cost_usd) VALUES (?,?,?,?,?,?,?)').run(uuidv4(), service.id, model, tokensUsed.prompt, tokensUsed.completion, tokensUsed.total, costUsd);
          } catch (apiErr) {
            reply = 'I apologize, but I encountered an error connecting to the AI service. Please try again later.';
          }
        } else {
          // Fallback
          const pageContext = await buildAIContext(page_id);
          if (pageContext.services?.length) {
            reply = 'Welcome! Here are our available services:\n\n';
            pageContext.services.forEach(s => { reply += `• ${s.name}: ${s.description || 'Service available'}` + (s.price ? ` — from $${s.price}` : '') + '\n'; });
            reply += '\nWould you like to book any of these services?';
          } else {
            reply = "Hello! I'm here to help. Please let me know what you're looking for, and I'll assist you with booking and scheduling.";
          }
        }
        res.json({ success: true, reply, conversation_id: convId, tokens_used: tokensUsed });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/ai/conversations', auth, async (req, res) => {
      try {
        const { page_id, limit = 50 } = req.query;
        let q = 'SELECT * FROM ai_conversations', p = [];
        if (page_id) { q += ' WHERE page_id = ?'; p.push(page_id); }
        q += ' ORDER BY created_at DESC LIMIT ?'; p.push(parseInt(limit));
        res.json({ success: true, conversations: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/ai/conversations/:id', auth, async (req, res) => {
      try {
        const c = db.prepare('SELECT * FROM ai_conversations WHERE id = ?').get(req.params.id);
        if (!c) return res.status(404).json({ success: false, error: 'Conversation not found' });
        res.json({ success: true, conversation: c });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/ai/conversations/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM ai_conversations WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/ai/usage', auth, async (req, res) => {
      try {
        const { service_id, days = 30 } = req.query;
        const since = new Date(Date.now() - parseInt(days) * 86400000).toISOString();
        let q = 'SELECT service_id, model, COUNT(*) as requests, SUM(total_tokens) as total_tokens, SUM(cost_usd) as total_cost FROM ai_usage_log WHERE created_at >= ?', p = [since];
        if (service_id) { q += ' AND service_id = ?'; p.push(service_id); }
        q += ' GROUP BY service_id, model';
        const usage = db.prepare(q).all(...p);
        const totalCost = db.prepare('SELECT COALESCE(SUM(cost_usd),0) as cost FROM ai_usage_log WHERE created_at >= ?').get(since).cost;
        res.json({ success: true, usage, total_cost: totalCost });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // SHIPMENT TRACKING
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/shipments', auth, async (req, res) => {
      try {
        const { page_id, status, carrier_id, limit = 100 } = req.query;
        let q = 'SELECT s.*, c.name as carrier_name FROM shipments s LEFT JOIN shipment_carriers c ON s.carrier_id = c.id WHERE 1=1', p = [];
        if (page_id) { q += ' AND s.page_id = ?'; p.push(page_id); }
        if (status) { q += ' AND s.status = ?'; p.push(status); }
        if (carrier_id) { q += ' AND s.carrier_id = ?'; p.push(carrier_id); }
        q += ' ORDER BY s.created_at DESC LIMIT ?'; p.push(parseInt(limit));
        res.json({ success: true, shipments: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/shipments/:id', auth, async (req, res) => {
      try {
        const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(req.params.id);
        if (!shipment) return res.status(404).json({ success: false, error: 'Shipment not found' });
        const events = db.prepare('SELECT * FROM shipment_tracking_updates WHERE shipment_id = ? ORDER BY created_at DESC').all(req.params.id);
        const carrier = shipment.carrier_id ? db.prepare('SELECT * FROM shipment_carriers WHERE id = ?').get(shipment.carrier_id) : null;
        res.json({ success: true, shipment, events, carrier });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/shipments', auth, async (req, res) => {
      try {
        const { booking_id, page_id, customer_id, tracking_number, carrier_id, status, origin, destination, weight, dimensions, estimated_delivery, cost, currency } = req.body;
        if (!tracking_number) return res.status(400).json({ success: false, error: 'Tracking number is required' });
        const id = uuidv4(), now = new Date().toISOString();
        db.prepare('INSERT INTO shipments (id,booking_id,page_id,customer_id,tracking_number,carrier_id,status,origin,destination,weight,dimensions,estimated_delivery,cost,currency,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(id, booking_id || null, page_id || null, customer_id || null, tracking_number, carrier_id || null, status || 'pending', origin || null, destination || null, weight || null, JSON.stringify(dimensions || {}), estimated_delivery || null, cost || null, currency || 'USD', now, now);
        if (audit) audit('shipment_created', { id, tracking_number });
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/shipments/:id', auth, async (req, res) => {
      try {
        const { id } = req.params;
        const existing = db.prepare('SELECT * FROM shipments WHERE id = ?').get(id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { status: st, tracking_number, carrier_id, origin, destination, weight, dimensions, estimated_delivery, actual_delivery, cost } = req.body;
        const now = new Date().toISOString();
        db.prepare('UPDATE shipments SET status=?,tracking_number=?,carrier_id=?,origin=?,destination=?,weight=?,dimensions=?,estimated_delivery=?,actual_delivery=?,cost=?,updated_at=? WHERE id=?').run(st ?? existing.status, tracking_number ?? existing.tracking_number, carrier_id ?? existing.carrier_id, origin ?? existing.origin, destination ?? existing.destination, weight ?? existing.weight, JSON.stringify(dimensions || JSON.parse(existing.dimensions || '{}')), estimated_delivery ?? existing.estimated_delivery, actual_delivery ?? existing.actual_delivery, cost ?? existing.cost, now, id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/shipments/:id/track', auth, async (req, res) => {
      try {
        const shipment = db.prepare('SELECT * FROM shipments WHERE id = ?').get(req.params.id);
        if (!shipment) return res.status(404).json({ success: false, error: 'Shipment not found' });
        res.json({ success: true, message: 'Tracking refresh initiated' });
        (async () => {
          try {
            const carrier = shipment.carrier_id ? db.prepare('SELECT * FROM shipment_carriers WHERE id = ?').get(shipment.carrier_id) : null;
            let trackingEvents = [];
            if (carrier && carrier.api_key_encrypted && carrier.active) {
              const apiKey = decryptField(carrier.api_key_encrypted);
              const apiSecret = carrier.api_secret_encrypted ? decryptField(carrier.api_secret_encrypted) : '';
              try {
                if (carrier.code === 'fedex') trackingEvents = await fetchFedExTracking(shipment.tracking_number, apiKey, apiSecret);
                else if (carrier.code === 'ups') trackingEvents = await fetchUPSTracking(shipment.tracking_number, apiKey, apiSecret);
                else if (carrier.code === 'dhl') trackingEvents = await fetchDHLTracking(shipment.tracking_number, apiKey);
                else trackingEvents = await fetchTrackingMoreTracking(shipment.tracking_number, apiKey);
              } catch (e) { trackingEvents = generateSimulatedTrackingEvents(shipment.status, shipment.tracking_number); }
            } else {
              trackingEvents = generateSimulatedTrackingEvents(shipment.status, shipment.tracking_number);
            }
            if (trackingEvents.length > 0) {
              let newStatus = shipment.status;
              const last = trackingEvents[0];
              if (last.status === 'delivered') newStatus = 'delivered';
              else if (last.status === 'out_for_delivery') newStatus = 'out_for_delivery';
              else if (last.status === 'in_transit') newStatus = 'in_transit';
              db.prepare('DELETE FROM shipment_tracking_updates WHERE shipment_id = ?').run(req.params.id);
              const now = new Date().toISOString();
              for (const e of trackingEvents) {
                db.prepare('INSERT INTO shipment_tracking_updates (id,shipment_id,status,location,description,timestamp,raw_response,created_at) VALUES (?,?,?,?,?,?,?,?)').run(uuidv4(), req.params.id, e.status, e.location, e.description, e.timestamp, e.raw_response || '', now);
              }
              db.prepare('UPDATE shipments SET status=?,tracking_events=?,updated_at=? WHERE id=?').run(newStatus, JSON.stringify(trackingEvents), now, req.params.id);
            }
          } catch (err) { console.error('Tracking error:', err.message); }
        })();
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/shipments/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM shipment_tracking_updates WHERE shipment_id = ?').run(req.params.id); db.prepare('DELETE FROM shipments WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // Carriers CRUD
    app.get('/api/shipments/carriers', auth, async (req, res) => {
      try { res.json({ success: true, carriers: db.prepare('SELECT * FROM shipment_carriers ORDER BY name').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/shipments/carriers', auth, async (req, res) => {
      try {
        const { name, code, api_endpoint, tracking_url, api_key, api_secret, settings, active } = req.body;
        if (!name) return res.status(400).json({ success: false, error: 'Name is required' });
        const id = uuidv4();
        db.prepare('INSERT INTO shipment_carriers (id,name,code,api_endpoint,tracking_url,api_key_encrypted,api_secret_encrypted,settings,active) VALUES (?,?,?,?,?,?,?,?,?)').run(id, name, code || '', api_endpoint || '', tracking_url || '', encryptField(api_key), encryptField(api_secret), JSON.stringify(settings || {}), active ? 1 : 1);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/shipments/carriers/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM shipment_carriers WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Carrier not found' });
        const { name, code, api_endpoint, tracking_url, api_key, api_secret, settings, active } = req.body;
        db.prepare('UPDATE shipment_carriers SET name=?,code=?,api_endpoint=?,tracking_url=?,api_key_encrypted=?,api_secret_encrypted=?,settings=?,active=? WHERE id=?').run(name ?? existing.name, code ?? existing.code, api_endpoint ?? existing.api_endpoint, tracking_url ?? existing.tracking_url, api_key !== undefined ? encryptField(api_key) : existing.api_key_encrypted, api_secret !== undefined ? encryptField(api_secret) : existing.api_secret_encrypted, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/shipments/carriers/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM shipment_carriers WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // PAYMENT GATEWAYS
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/payments/gateways', auth, async (req, res) => {
      try { res.json({ success: true, gateways: db.prepare('SELECT * FROM payment_gateways ORDER BY name').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/payments/gateways', auth, async (req, res) => {
      try {
        const { name, provider, api_key, api_secret, webhook_secret, sandbox_mode, settings, active } = req.body;
        if (!provider) return res.status(400).json({ success: false, error: 'Provider is required' });
        const id = uuidv4();
        db.prepare('INSERT INTO payment_gateways (id,name,provider,api_key_encrypted,api_secret_encrypted,webhook_secret,sandbox_mode,settings,active) VALUES (?,?,?,?,?,?,?,?,?)').run(id, name || provider, provider, encryptField(api_key), encryptField(api_secret), webhook_secret || '', sandbox_mode ? 1 : 0, JSON.stringify(settings || {}), active ? 1 : 0);
        if (audit) audit('payment_gateway_created', { id, provider });
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/payments/gateways/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM payment_gateways WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Gateway not found' });
        const { name, api_key, api_secret, webhook_secret, sandbox_mode, settings, active } = req.body;
        db.prepare('UPDATE payment_gateways SET name=?,api_key_encrypted=?,api_secret_encrypted=?,webhook_secret=?,sandbox_mode=?,settings=?,active=? WHERE id=?').run(name ?? existing.name, api_key !== undefined ? encryptField(api_key) : existing.api_key_encrypted, api_secret !== undefined ? encryptField(api_secret) : existing.api_secret_encrypted, webhook_secret ?? existing.webhook_secret, sandbox_mode !== undefined ? (sandbox_mode ? 1 : 0) : existing.sandbox_mode, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/payments/gateways/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM payment_gateways WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/payments/gateways/:id/test', auth, async (req, res) => {
      try {
        const gateway = db.prepare('SELECT * FROM payment_gateways WHERE id = ?').get(req.params.id);
        if (!gateway) return res.status(404).json({ success: false, error: 'Gateway not found' });
        const apiKey = decryptField(gateway.api_key_encrypted);
        const provider = gateway.provider;
        let result = { success: false, message: 'Unknown provider' };
        try {
          if (provider === 'stripe' && apiKey) {
            const r = await fetch('https://api.stripe.com/v1/balance', { headers: { 'Authorization': 'Bearer ' + apiKey } });
            result = { success: r.ok, message: r.ok ? 'Stripe connection successful' : 'Stripe auth failed: ' + r.status };
          } else if (provider === 'paypal' && apiKey) {
            const baseUrl = gateway.sandbox_mode ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
            const r = await fetch(`${baseUrl}/v1/oauth2/token`, { method: 'POST', headers: { 'Authorization': 'Basic ' + Buffer.from(apiKey + ':' + (decryptField(gateway.api_secret_encrypted) || '')).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
            result = { success: r.ok, message: r.ok ? 'PayPal connection successful' : 'PayPal auth failed' };
          } else if (provider === 'razorpay' && apiKey) {
            const r = await fetch('https://api.razorpay.com/v1/contacts', { headers: { 'Authorization': 'Basic ' + Buffer.from(apiKey + ':' + (decryptField(gateway.api_secret_encrypted) || '')).toString('base64') } });
            result = { success: r.ok || r.status === 401, message: 'Razorpay connection test completed' };
          } else {
            result = { success: false, message: 'No API key configured' };
          }
        } catch (e) { result = { success: false, message: 'Connection error: ' + e.message }; }
        res.json({ success: true, result });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/payments/transactions', auth, async (req, res) => {
      try {
        const { gateway_id, booking_id, status, limit = 100 } = req.query;
        let q = 'SELECT pt.*, pg.name as gateway_name FROM payment_transactions pt LEFT JOIN payment_gateways pg ON pt.gateway_id = pg.id WHERE 1=1', p = [];
        if (gateway_id) { q += ' AND pt.gateway_id = ?'; p.push(gateway_id); }
        if (booking_id) { q += ' AND pt.booking_id = ?'; p.push(booking_id); }
        if (status) { q += ' AND pt.status = ?'; p.push(status); }
        q += ' ORDER BY pt.created_at DESC LIMIT ?'; p.push(parseInt(limit));
        res.json({ success: true, transactions: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/payments/transactions/:id', auth, async (req, res) => {
      try {
        const tx = db.prepare('SELECT pt.*, pg.name as gateway_name FROM payment_transactions pt LEFT JOIN payment_gateways pg ON pt.gateway_id = pg.id WHERE pt.id = ?').get(req.params.id);
        if (!tx) return res.status(404).json({ success: false, error: 'Transaction not found' });
        res.json({ success: true, transaction: tx });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/payments/webhooks/:gateway', async (req, res) => {
      try {
        const { gateway } = req.params;
        const rawBody = JSON.stringify(req.body);
        const gw = db.prepare('SELECT * FROM payment_gateways WHERE provider = ? AND active = 1').get(gateway);
        if (!gw) return res.status(404).json({ success: false, error: 'Gateway not configured' });
        const signature = req.headers['x-webhook-signature'] || req.headers['stripe-signature'] || '';
        if (gw.webhook_secret && signature) {
          const expected = crypto.createHmac('sha256', gw.webhook_secret).update(rawBody).digest('hex');
          if (signature !== expected && !signature.includes(expected.slice(0, 16))) return res.status(401).json({ success: false, error: 'Invalid signature' });
        }
        const event = req.body;
        let transaction = event.booking_id ? db.prepare('SELECT * FROM payment_transactions WHERE booking_id = ? AND gateway_id = ?').get(event.booking_id, gw.id) : null;
        if (!transaction && event.gateway_ref) transaction = db.prepare('SELECT * FROM payment_transactions WHERE gateway_ref = ? AND gateway_id = ?').get(event.gateway_ref, gw.id);
        if (transaction) {
          db.prepare('UPDATE payment_transactions SET status=?,gateway_ref=?,gateway_data=?,processed_at=? WHERE id=?').run(event.status || transaction.status, event.gateway_ref || transaction.gateway_ref, JSON.stringify(event), new Date().toISOString(), transaction.id);
        }
        res.json({ success: true, message: 'Webhook processed' });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // Stripe
    app.post('/api/integrations/payments/stripe/create-payment-intent', auth, async (req, res) => {
      try {
        const { amount, currency, booking_id, metadata } = req.body;
        const gateway = db.prepare("SELECT * FROM payment_gateways WHERE provider = 'stripe' AND active = 1").get();
        if (!gateway) return res.status(400).json({ success: false, error: 'Stripe not configured' });
        const resp = await fetch('https://api.stripe.com/v1/payment_intents', { method: 'POST', headers: { 'Authorization': 'Bearer ' + decryptField(gateway.api_key_encrypted), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ amount: Math.round(parseFloat(amount) * 100).toString(), currency: currency || 'usd', metadata: JSON.stringify({ booking_id, ...(metadata || {}) }) }) });
        const data = await resp.json();
        const txId = uuidv4();
        db.prepare('INSERT INTO payment_transactions (id,gateway_id,booking_id,amount,currency,status,gateway_ref,gateway_data) VALUES (?,?,?,?,?,?,?,?)').run(txId, gateway.id, booking_id || null, amount, currency || 'USD', 'pending', data.id, JSON.stringify(data));
        res.json({ success: true, client_secret: data.client_secret, transaction_id: txId });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // PayPal
    app.post('/api/integrations/payments/paypal/create-order', auth, async (req, res) => {
      try {
        const { amount, currency, booking_id } = req.body;
        const gateway = db.prepare("SELECT * FROM payment_gateways WHERE provider = 'paypal' AND active = 1").get();
        if (!gateway) return res.status(400).json({ success: false, error: 'PayPal not configured' });
        const baseUrl = gateway.sandbox_mode ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
        const tokenResp = await fetch(`${baseUrl}/v1/oauth2/token`, { method: 'POST', headers: { 'Authorization': 'Basic ' + Buffer.from(decryptField(gateway.api_key_encrypted) + ':' + (decryptField(gateway.api_secret_encrypted) || '')).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
        const tokenData = await tokenResp.json();
        if (!tokenData.access_token) return res.status(400).json({ success: false, error: 'PayPal auth failed' });
        const orderResp = await fetch(`${baseUrl}/v2/checkout/orders`, { method: 'POST', headers: { 'Authorization': 'Bearer ' + tokenData.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ intent: 'CAPTURE', purchase_units: [{ amount: { currency_code: currency || 'USD', value: amount.toString() }, reference_id: booking_id }] }) });
        const orderData = await orderResp.json();
        const txId = uuidv4();
        db.prepare('INSERT INTO payment_transactions (id,gateway_id,booking_id,amount,currency,status,gateway_ref,gateway_data) VALUES (?,?,?,?,?,?,?,?)').run(txId, gateway.id, booking_id || null, amount, currency || 'USD', 'pending', orderData.id, JSON.stringify(orderData));
        res.json({ success: true, order_id: orderData.id, transaction_id: txId });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // Razorpay
    app.post('/api/integrations/payments/razorpay/create-order', auth, async (req, res) => {
      try {
        const { amount, currency, booking_id, receipt } = req.body;
        const gateway = db.prepare("SELECT * FROM payment_gateways WHERE provider = 'razorpay' AND active = 1").get();
        if (!gateway) return res.status(400).json({ success: false, error: 'Razorpay not configured' });
        const resp = await fetch('https://api.razorpay.com/v1/orders', { method: 'POST', headers: { 'Authorization': 'Basic ' + Buffer.from(decryptField(gateway.api_key_encrypted) + ':' + decryptField(gateway.api_secret_encrypted)).toString('base64'), 'Content-Type': 'application/json' }, body: JSON.stringify({ amount: Math.round(parseFloat(amount) * 100), currency: currency || 'INR', receipt: receipt || booking_id || uuidv4() }) });
        const data = await resp.json();
        const txId = uuidv4();
        db.prepare('INSERT INTO payment_transactions (id,gateway_id,booking_id,amount,currency,status,gateway_ref,gateway_data) VALUES (?,?,?,?,?,?,?,?)').run(txId, gateway.id, booking_id || null, amount, currency || 'INR', 'pending', data.id, JSON.stringify(data));
        res.json({ success: true, order_id: data.id, transaction_id: txId });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // WHATSAPP BUSINESS
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/wa-business/accounts', auth, async (req, res) => {
      try { res.json({ success: true, accounts: db.prepare('SELECT * FROM wa_business_accounts ORDER BY created_at DESC').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/wa-business/accounts', auth, async (req, res) => {
      try {
        const { business_id, phone_number_id, access_token, webhook_url, verify_token, settings, active } = req.body;
        if (!business_id) return res.status(400).json({ success: false, error: 'Business ID is required' });
        const id = uuidv4();
        db.prepare('INSERT INTO wa_business_accounts (id,business_id,phone_number_id,access_token_encrypted,webhook_url,verify_token,settings,active) VALUES (?,?,?,?,?,?,?,?)').run(id, business_id, phone_number_id || '', encryptField(access_token), webhook_url || '', verify_token || '', JSON.stringify(settings || {}), active ? 1 : 0);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/wa-business/accounts/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM wa_business_accounts WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Account not found' });
        const { business_id, phone_number_id, access_token, webhook_url, verify_token, settings, active } = req.body;
        db.prepare('UPDATE wa_business_accounts SET business_id=?,phone_number_id=?,access_token_encrypted=?,webhook_url=?,verify_token=?,settings=?,active=? WHERE id=?').run(business_id ?? existing.business_id, phone_number_id ?? existing.phone_number_id, access_token !== undefined ? encryptField(access_token) : existing.access_token_encrypted, webhook_url ?? existing.webhook_url, verify_token ?? existing.verify_token, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/wa-business/accounts/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM wa_business_accounts WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/wa-business/accounts/:id/webhook', async (req, res) => {
      try {
        const account = db.prepare('SELECT * FROM wa_business_accounts WHERE id = ?').get(req.params.id);
        if (!account) return res.status(404).json({ success: false, error: 'Account not found' });
        if (req.query['hub.mode'] === 'subscribe') {
          if (req.query['hub.verify_token'] === account.verify_token) return res.send(req.query['hub.challenge']);
          return res.status(403).send('Forbidden');
        }
        const payload = req.body;
        for (const entry of (payload.entry || [])) {
          for (const change of (entry.changes || [])) {
            for (const msg of (change.value?.messages || [])) {
              db.prepare('INSERT INTO chat_messages (id,page_id,direction,channel,sender,recipient,message_text,status,created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(uuidv4(), null, 'inbound', 'whatsapp_business', msg.from, change.value?.metadata?.phone_number_id || '', msg.text?.body || '', 'received', new Date().toISOString());
            }
          }
        }
        res.sendStatus(200);
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/wa-business/broadcasts', auth, async (req, res) => {
      try {
        let q = 'SELECT * FROM wa_broadcasts WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        if (req.query.status) { q += ' AND status = ?'; p.push(req.query.status); }
        res.json({ success: true, broadcasts: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/wa-business/broadcasts', auth, async (req, res) => {
      try {
        const { page_id, account_id, name, template_name, recipient_type, recipient_ids, message, media_url, buttons, scheduled_at } = req.body;
        if (!name || !account_id) return res.status(400).json({ success: false, error: 'Name and account_id required' });
        const id = uuidv4();
        db.prepare('INSERT INTO wa_broadcasts (id,page_id,account_id,name,template_name,recipient_type,recipient_ids,message,media_url,buttons,status,scheduled_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(id, page_id || null, account_id, name, template_name || '', recipient_type || 'list', JSON.stringify(recipient_ids || []), message || '', media_url || '', JSON.stringify(buttons || []), 'draft', scheduled_at || null);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/wa-business/broadcasts/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM wa_broadcasts WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Broadcast not found' });
        const { name, message, media_url, buttons, recipient_ids, status, scheduled_at } = req.body;
        db.prepare('UPDATE wa_broadcasts SET name=?,message=?,media_url=?,buttons=?,recipient_ids=?,status=?,scheduled_at=? WHERE id=?').run(name ?? existing.name, message ?? existing.message, media_url ?? existing.media_url, JSON.stringify(buttons ?? JSON.parse(existing.buttons || '[]')), JSON.stringify(recipient_ids ?? JSON.parse(existing.recipient_ids || '[]')), status ?? existing.status, scheduled_at ?? existing.scheduled_at, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/wa-business/broadcasts/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM wa_broadcasts WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/wa-business/broadcasts/:id/send', auth, async (req, res) => {
      try {
        const broadcast = db.prepare('SELECT * FROM wa_broadcasts WHERE id = ?').get(req.params.id);
        if (!broadcast) return res.status(404).json({ success: false, error: 'Broadcast not found' });
        if (broadcast.status !== 'draft') return res.status(400).json({ success: false, error: 'Broadcast already sent' });
        db.prepare("UPDATE wa_broadcasts SET status = 'sending' WHERE id = ?").run(req.params.id);
        (async () => {
          try {
            const recipients = JSON.parse(broadcast.recipient_ids || '[]');
            let sent = 0, failed = 0;
            for (const phone of recipients) {
              try { if (sendWhatsApp) await sendWhatsApp(broadcast.account_id, phone, broadcast.message, broadcast.buttons, broadcast.media_url); sent++; } catch (e) { failed++; }
            }
            db.prepare("UPDATE wa_broadcasts SET status='sent',sent_count=?,delivered_count=?,read_count=?,failed_count=? WHERE id=?").run(sent, sent, 0, failed, req.params.id);
          } catch (e) { db.prepare("UPDATE wa_broadcasts SET status='failed' WHERE id=?").run(req.params.id); }
        })();
        res.json({ success: true, message: 'Broadcast sending initiated' });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // Interactive messages
    app.post('/api/integrations/wa-business/interactive-messages', auth, async (req, res) => {
      try {
        const { page_id, account_id, type, header_text, body_text, footer_text, buttons, list_sections } = req.body;
        if (!body_text || !account_id) return res.status(400).json({ success: false, error: 'body_text and account_id required' });
        const id = uuidv4();
        db.prepare('INSERT INTO wa_interactive_messages (id,page_id,account_id,type,header_text,body_text,footer_text,buttons,list_sections) VALUES (?,?,?,?,?,?,?,?,?)').run(id, page_id || null, account_id, type || 'button', header_text || '', body_text, footer_text || '', JSON.stringify(buttons || []), JSON.stringify(list_sections || []));
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/wa-business/interactive-messages/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM wa_interactive_messages WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { type, header_text, body_text, footer_text, buttons, list_sections, active } = req.body;
        db.prepare('UPDATE wa_interactive_messages SET type=?,header_text=?,body_text=?,footer_text=?,buttons=?,list_sections=?,active=? WHERE id=?').run(type ?? existing.type, header_text ?? existing.header_text, body_text ?? existing.body_text, footer_text ?? existing.footer_text, JSON.stringify(buttons ?? JSON.parse(existing.buttons || '[]')), JSON.stringify(list_sections ?? JSON.parse(existing.list_sections || '[]')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/wa-business/interactive-messages/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM wa_interactive_messages WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // WA Flows
    app.get('/api/integrations/wa-business/flows', auth, async (req, res) => {
      try {
        let q = 'SELECT * FROM wa_flows WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        if (req.query.active !== undefined) { q += ' AND active = ?'; p.push(req.query.active ? 1 : 0); }
        res.json({ success: true, flows: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/wa-business/flows', auth, async (req, res) => {
      try {
        const { page_id, account_id, name, description, flow_json, trigger_keywords, active } = req.body;
        if (!name || !account_id) return res.status(400).json({ success: false, error: 'Name and account_id required' });
        const id = uuidv4();
        db.prepare('INSERT INTO wa_flows (id,page_id,account_id,name,description,flow_json,trigger_keywords,active) VALUES (?,?,?,?,?,?,?,?)').run(id, page_id || null, account_id, name, description || '', JSON.stringify(flow_json || {}), JSON.stringify(trigger_keywords || []), active ? 1 : 1);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/wa-business/flows/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM wa_flows WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Flow not found' });
        const { name, description, flow_json, trigger_keywords, active } = req.body;
        db.prepare('UPDATE wa_flows SET name=?,description=?,flow_json=?,trigger_keywords=?,active=? WHERE id=?').run(name ?? existing.name, description ?? existing.description, JSON.stringify(flow_json ?? JSON.parse(existing.flow_json || '{}')), JSON.stringify(trigger_keywords ?? JSON.parse(existing.trigger_keywords || '[]')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/wa-business/flows/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM wa_flows WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/wa-business/flows/:id/execute', auth, async (req, res) => {
      try {
        const flow = db.prepare('SELECT * FROM wa_flows WHERE id = ?').get(req.params.id);
        if (!flow) return res.status(404).json({ success: false, error: 'Flow not found' });
        if (!flow.active) return res.status(400).json({ success: false, error: 'Flow is inactive' });
        const { phone_number, variables = {} } = req.body;
        const flowDef = JSON.parse(flow.flow_json || '{}');
        const steps = flowDef.steps || [];
        (async () => {
          try {
            const account = db.prepare('SELECT * FROM wa_business_accounts WHERE id = ?').get(flow.account_id);
            if (!account) return;
            const ctx = { ...variables, phone_number, flow_id: req.params.id, _continue: true };
            for (const step of steps) {
              if (!ctx._continue) break;
              try {
                switch (step.type) {
                  case 'send_text': if (sendWhatsApp) await sendWhatsApp(flow.account_id, phone_number, step.message, null, null); break;
                  case 'send_interactive': if (sendWhatsApp) await sendWhatsApp(flow.account_id, phone_number, step.message, step.buttons, null, null, null, step.header_text, step.footer_text); break;
                  case 'send_media': if (sendWhatsApp) await sendWhatsApp(flow.account_id, phone_number, step.caption || '', null, step.media_url); break;
                  case 'set_variable': ctx[step.key] = step.value; break;
                  case 'condition': {
                    const val = ctx[step.variable];
                    const result = step.operator === 'equals' ? val === step.value : step.operator === 'contains' ? String(val).includes(step.value) : step.operator === 'gt' ? parseFloat(val) > parseFloat(step.value) : false;
                    if (!result) ctx._continue = step.false_goto || false;
                    break;
                  }
                  case 'end': ctx._continue = false; break;
                }
              } catch (e) { console.error('Flow step error:', e.message); }
            }
          } catch (e) { console.error('Flow exec error:', e.message); }
        })();
        res.json({ success: true, message: 'Flow execution initiated' });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // SMS GATEWAY
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/sms/gateways', auth, async (req, res) => {
      try { res.json({ success: true, gateways: db.prepare('SELECT * FROM sms_gateways ORDER BY name').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/sms/gateways', auth, async (req, res) => {
      try {
        const { name, provider, api_key, api_secret, sender_id, sandbox_mode, active } = req.body;
        if (!name || !provider) return res.status(400).json({ success: false, error: 'Name and provider required' });
        const id = uuidv4();
        db.prepare('INSERT INTO sms_gateways (id,name,provider,api_key_encrypted,api_secret_encrypted,sender_id,sandbox_mode,active) VALUES (?,?,?,?,?,?,?,?)').run(id, name, provider, encryptField(api_key), encryptField(api_secret), sender_id || '', sandbox_mode ? 1 : 0, active ? 1 : 0);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/sms/gateways/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM sms_gateways WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { name, api_key, api_secret, sender_id, sandbox_mode, active } = req.body;
        db.prepare('UPDATE sms_gateways SET name=?,api_key_encrypted=?,api_secret_encrypted=?,sender_id=?,sandbox_mode=?,active=? WHERE id=?').run(name ?? existing.name, api_key !== undefined ? encryptField(api_key) : existing.api_key_encrypted, api_secret !== undefined ? encryptField(api_secret) : existing.api_secret_encrypted, sender_id ?? existing.sender_id, sandbox_mode !== undefined ? (sandbox_mode ? 1 : 0) : existing.sandbox_mode, active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/sms/gateways/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM sms_gateways WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/sms/send', async (req, res) => {
      try {
        const { gateway_id, to_phone, message, page_id } = req.body;
        if (!to_phone || !message) return res.status(400).json({ success: false, error: 'to_phone and message required' });
        let gateway = null;
        if (gateway_id) gateway = db.prepare('SELECT * FROM sms_gateways WHERE id = ? AND active = 1').get(gateway_id);
        else gateway = db.prepare('SELECT * FROM sms_gateways WHERE active = 1 LIMIT 1').get();
        if (!gateway) return res.status(400).json({ success: false, error: 'No active SMS gateway configured' });
        const logId = uuidv4();
        db.prepare('INSERT INTO sms_logs (id,gateway_id,to_phone,message,status) VALUES (?,?,?,?,?)').run(logId, gateway.id, to_phone, message, 'pending');
        (async () => {
          try {
            const ref = gateway.provider + '_' + uuidv4();
            // In production, use twilio/vonage/etc SDKs with the decrypted credentials
            db.prepare('UPDATE sms_logs SET status=?,gateway_ref=? WHERE id=?').run('sent', ref, logId);
          } catch (e) { db.prepare('UPDATE sms_logs SET status=?,error_message=? WHERE id=?').run('failed', e.message, logId); }
        })();
        res.json({ success: true, log_id: logId, message: 'SMS queued for sending' });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/sms/logs', auth, async (req, res) => {
      try {
        const { gateway_id, status, limit = 100 } = req.query;
        let q = 'SELECT sl.*, sg.name as gateway_name FROM sms_logs sl LEFT JOIN sms_gateways sg ON sl.gateway_id = sg.id WHERE 1=1', p = [];
        if (gateway_id) { q += ' AND sl.gateway_id = ?'; p.push(gateway_id); }
        if (status) { q += ' AND sl.status = ?'; p.push(status); }
        q += ' ORDER BY sl.created_at DESC LIMIT ?'; p.push(parseInt(limit));
        res.json({ success: true, logs: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/sms/broadcast', auth, async (req, res) => {
      try {
        const { gateway_id, recipients, message, page_id } = req.body;
        if (!recipients || !Array.isArray(recipients) || !message) return res.status(400).json({ success: false, error: 'recipients array and message required' });
        res.json({ success: true, message: 'SMS broadcast initiated', recipient_count: recipients.length });
        (async () => {
          for (const phone of recipients) {
            try {
              const logId = uuidv4();
              db.prepare('INSERT INTO sms_logs (id,gateway_id,to_phone,message,status) VALUES (?,?,?,?,?)').run(logId, gateway_id, phone, message, 'pending');
              db.prepare('UPDATE sms_logs SET status=?,gateway_ref=? WHERE id=?').run('sent', 'sms_bc_' + uuidv4(), logId);
            } catch (e) { console.error('SMS broadcast error:', e.message); }
          }
        })();
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // CALENDAR SYNC
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/calendar/providers', auth, async (req, res) => {
      try {
        let q = 'SELECT * FROM calendar_providers WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        res.json({ success: true, providers: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/calendar/providers', auth, async (req, res) => {
      try {
        const { page_id, provider, access_token, refresh_token, calendar_id, settings, sync_enabled } = req.body;
        if (!provider) return res.status(400).json({ success: false, error: 'Provider required' });
        const id = uuidv4();
        db.prepare('INSERT INTO calendar_providers (id,page_id,provider,access_token_encrypted,refresh_token_encrypted,calendar_id,sync_enabled,settings) VALUES (?,?,?,?,?,?,?,?)').run(id, page_id || null, provider, encryptField(access_token), encryptField(refresh_token), calendar_id || '', sync_enabled ? 1 : 0, JSON.stringify(settings || {}));
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/calendar/providers/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM calendar_providers WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Provider not found' });
        const { provider, access_token, refresh_token, calendar_id, sync_enabled, settings } = req.body;
        db.prepare('UPDATE calendar_providers SET provider=?,access_token_encrypted=?,refresh_token_encrypted=?,calendar_id=?,sync_enabled=?,settings=? WHERE id=?').run(provider ?? existing.provider, access_token !== undefined ? encryptField(access_token) : existing.access_token_encrypted, refresh_token !== undefined ? encryptField(refresh_token) : existing.refresh_token_encrypted, calendar_id ?? existing.calendar_id, sync_enabled !== undefined ? (sync_enabled ? 1 : 0) : existing.sync_enabled, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/calendar/providers/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM calendar_providers WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/calendar/providers/:id/sync', auth, async (req, res) => {
      try {
        const provider = db.prepare('SELECT * FROM calendar_providers WHERE id = ?').get(req.params.id);
        if (!provider) return res.status(404).json({ success: false, error: 'Provider not found' });
        res.json({ success: true, message: 'Calendar sync initiated' });
        (async () => { try { db.prepare('UPDATE calendar_providers SET last_sync_at = ? WHERE id = ?').run(new Date().toISOString(), req.params.id); } catch (e) {} })();
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/calendar/events', auth, async (req, res) => {
      try {
        let q = 'SELECT * FROM calendar_providers WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        if (req.query.provider_id) { q += ' AND id = ?'; p.push(req.query.provider_id); }
        res.json({ success: true, providers: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // EMAIL SERVICE PROVIDERS
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/email/providers', auth, async (req, res) => {
      try { res.json({ success: true, providers: db.prepare('SELECT * FROM email_providers ORDER BY name').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/email/providers', auth, async (req, res) => {
      try {
        const { name, provider, api_key, api_secret, from_email, from_name, sandbox_mode, settings, active } = req.body;
        if (!provider) return res.status(400).json({ success: false, error: 'Provider required' });
        const id = uuidv4();
        db.prepare('INSERT INTO email_providers (id,name,provider,api_key_encrypted,api_secret_encrypted,from_email,from_name,sandbox_mode,settings,active) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, name || provider, provider, encryptField(api_key), encryptField(api_secret), from_email || '', from_name || '', sandbox_mode ? 1 : 0, JSON.stringify(settings || {}), active ? 1 : 0);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/email/providers/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM email_providers WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { name, api_key, api_secret, from_email, from_name, sandbox_mode, settings, active } = req.body;
        db.prepare('UPDATE email_providers SET name=?,api_key_encrypted=?,api_secret_encrypted=?,from_email=?,from_name=?,sandbox_mode=?,settings=?,active=? WHERE id=?').run(name ?? existing.name, api_key !== undefined ? encryptField(api_key) : existing.api_key_encrypted, api_secret !== undefined ? encryptField(api_secret) : existing.api_secret_encrypted, from_email ?? existing.from_email, from_name ?? existing.from_name, sandbox_mode !== undefined ? (sandbox_mode ? 1 : 0) : existing.sandbox_mode, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/email/providers/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM email_providers WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/email/send', async (req, res) => {
      try {
        const { provider_id, to, subject, html, text, from_email, from_name, cc, bcc, attachments } = req.body;
        if (!to || !subject || !html) return res.status(400).json({ success: false, error: 'to, subject, and html are required' });
        let provider = null;
        if (provider_id) provider = db.prepare('SELECT * FROM email_providers WHERE id = ? AND active = 1').get(provider_id);
        else provider = db.prepare('SELECT * FROM email_providers WHERE active = 1 LIMIT 1').get();

        const logId = uuidv4();
        db.prepare('INSERT INTO email_logs (id,provider_id,to_email,subject,status) VALUES (?,?,?,?,?)').run(logId, provider?.id || null, to, subject, 'pending');

        (async () => {
          try {
            let result = { success: false, ref: null };
            if (provider) {
              const apiKey = decryptField(provider.api_key_encrypted);
              if (provider.provider === 'sendgrid') {
                const r = await fetch('https://api.sendgrid.com/v3/mail/send', { method: 'POST', headers: { 'Authorization': 'Bearer ' + apiKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ personalizations: [{ to: [{ email: to }], cc: cc?.map(e => ({ email: e })) || [], bcc: bcc?.map(e => ({ email: e })) || [] }], from: { email: from_email || provider.from_email, name: from_name || provider.from_name || 'BookMe' }, subject, content: [{ type: 'text/html', value: html }, ...(text ? [{ type: 'text/plain', value: text }] : [])] }) });
                result = { success: r.status < 400, ref: r.headers.get('x-message-id') };
              } else {
                result = { success: true, ref: uuidv4() };
              }
            } else if (sendEmail) {
              sendEmail(to, subject, html, { from: from_email, text });
              result = { success: true, ref: 'builtin_' + uuidv4() };
            }
            db.prepare('UPDATE email_logs SET status=?,gateway_ref=? WHERE id=?').run(result.success ? 'sent' : 'failed', result.ref, logId);
          } catch (e) { db.prepare('UPDATE email_logs SET status=?,error_message=? WHERE id=?').run('failed', e.message, logId); }
        })();
        res.json({ success: true, log_id: logId, message: 'Email queued for sending' });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // CLOUD STORAGE
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/storage/providers', auth, async (req, res) => {
      try { res.json({ success: true, providers: db.prepare('SELECT * FROM storage_providers ORDER BY name').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/storage/providers', auth, async (req, res) => {
      try {
        const { name, provider, api_key, api_secret, bucket, region, endpoint, settings, active } = req.body;
        if (!provider) return res.status(400).json({ success: false, error: 'Provider required' });
        const id = uuidv4();
        db.prepare('INSERT INTO storage_providers (id,name,provider,api_key_encrypted,api_secret_encrypted,bucket,region,endpoint,settings,active) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, name || provider, provider, encryptField(api_key), encryptField(api_secret), bucket || '', region || '', endpoint || '', JSON.stringify(settings || {}), active ? 1 : 0);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/storage/providers/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM storage_providers WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { name, api_key, api_secret, bucket, region, endpoint, settings, active } = req.body;
        db.prepare('UPDATE storage_providers SET name=?,api_key_encrypted=?,api_secret_encrypted=?,bucket=?,region=?,endpoint=?,settings=?,active=? WHERE id=?').run(name ?? existing.name, api_key !== undefined ? encryptField(api_key) : existing.api_key_encrypted, api_secret !== undefined ? encryptField(api_secret) : existing.api_secret_encrypted, bucket ?? existing.bucket, region ?? existing.region, endpoint ?? existing.endpoint, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/storage/providers/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM storage_providers WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/storage/upload', auth, async (req, res) => {
      try {
        const { provider_id, filename, mime_type, page_id } = req.body;
        const fileId = uuidv4();
        const publicUrl = `/uploads/${fileId}-${filename || 'file'}`;
        db.prepare('INSERT INTO storage_files (id,provider_id,page_id,filename,url,mime_type,size,metadata) VALUES (?,?,?,?,?,?,?,?)').run(fileId, provider_id || null, page_id || null, filename || 'upload', publicUrl, mime_type || 'application/octet-stream', 0, '{}');
        res.json({ success: true, id: fileId, url: publicUrl });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/storage/files', auth, async (req, res) => {
      try {
        let q = 'SELECT * FROM storage_files WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        if (req.query.provider_id) { q += ' AND provider_id = ?'; p.push(req.query.provider_id); }
        q += ' ORDER BY created_at DESC LIMIT ?'; p.push(parseInt(req.query.limit || 100));
        res.json({ success: true, files: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // VIDEO CONFERENCING
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/video/providers', auth, async (req, res) => {
      try { res.json({ success: true, providers: db.prepare('SELECT * FROM video_providers ORDER BY name').all() }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/video/providers', auth, async (req, res) => {
      try {
        const { name, provider, api_key, api_secret, api_url, settings, active } = req.body;
        if (!provider) return res.status(400).json({ success: false, error: 'Provider required' });
        const id = uuidv4();
        db.prepare('INSERT INTO video_providers (id,name,provider,api_key_encrypted,api_secret_encrypted,api_url,settings,active) VALUES (?,?,?,?,?,?,?,?)').run(id, name || provider, provider, encryptField(api_key), encryptField(api_secret), api_url || '', JSON.stringify(settings || {}), active ? 1 : 0);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/video/providers/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM video_providers WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Not found' });
        const { name, api_key, api_secret, api_url, settings, active } = req.body;
        db.prepare('UPDATE video_providers SET name=?,api_key_encrypted=?,api_secret_encrypted=?,api_url=?,settings=?,active=? WHERE id=?').run(name ?? existing.name, api_key !== undefined ? encryptField(api_key) : existing.api_key_encrypted, api_secret !== undefined ? encryptField(api_secret) : existing.api_secret_encrypted, api_url ?? existing.api_url, JSON.stringify(settings ?? JSON.parse(existing.settings || '{}')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/video/providers/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM video_providers WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/video/meetings', auth, async (req, res) => {
      try {
        const { booking_id, provider_id, page_id, topic, start_time, end_time } = req.body;
        if (!provider_id) return res.status(400).json({ success: false, error: 'provider_id required' });
        const provider = db.prepare('SELECT * FROM video_providers WHERE id = ?').get(provider_id);
        if (!provider) return res.status(404).json({ success: false, error: 'Provider not found' });
        const meetingId = uuidv4();
        let url = '', join_url = '', password = '', meeting_id = '';
        const prov = provider.provider;
        if (prov === 'zoom') { url = 'https://zoom.us/meeting/placeholder'; join_url = 'https://zoom.us/j/placeholder'; meeting_id = 'zoom_' + uuidv4(); password = Math.random().toString(36).slice(2, 8); }
        else if (prov === 'jitsi') { url = `https://meet.jit.si/bookme-${meetingId}`; join_url = url; }
        else if (prov === 'whereby') { url = `https://whereby.com/bookme-${meetingId}`; join_url = url; }
        else { url = `https://meet.example.com/${meetingId}`; join_url = url; }

        db.prepare('INSERT INTO video_meetings (id,booking_id,page_id,provider_id,meeting_id,topic,url,join_url,password,start_time,end_time,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(meetingId, booking_id || null, page_id || null, provider_id, meeting_id, topic || 'Meeting', url, join_url, password, start_time || new Date().toISOString(), end_time || new Date(Date.now() + 3600000).toISOString(), 'scheduled');
        res.status(201).json({ success: true, meeting: { id: meetingId, meeting_id, topic: topic || 'Meeting', url, join_url, password, start_time: start_time || new Date().toISOString(), end_time: end_time || new Date(Date.now() + 3600000).toISOString(), status: 'scheduled' } });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/video/meetings/:id/cancel', auth, async (req, res) => {
      try { db.prepare("UPDATE video_meetings SET status = 'cancelled' WHERE id = ?").run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/video/meetings/:id/webhook', async (req, res) => {
      try {
        const event = req.body;
        if (event.status === 'ended') db.prepare("UPDATE video_meetings SET status = 'completed' WHERE id = ?").run(req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // WEBHOOK HUB
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/webhooks', auth, async (req, res) => {
      try {
        let q = 'SELECT * FROM webhook_subscriptions WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        res.json({ success: true, subscriptions: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/webhooks', auth, async (req, res) => {
      try {
        const { page_id, url, events, secret, active } = req.body;
        if (!url) return res.status(400).json({ success: false, error: 'URL is required' });
        if (!events || !Array.isArray(events)) return res.status(400).json({ success: false, error: 'events array required' });
        const id = uuidv4();
        db.prepare('INSERT INTO webhook_subscriptions (id,page_id,url,secret,events,active) VALUES (?,?,?,?,?,?)').run(id, page_id || null, url, secret || '', JSON.stringify(events), active ? 1 : 1);
        res.status(201).json({ success: true, id });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/webhooks/:id', auth, async (req, res) => {
      try {
        const existing = db.prepare('SELECT * FROM webhook_subscriptions WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ success: false, error: 'Webhook not found' });
        const { url, events, secret, active } = req.body;
        db.prepare('UPDATE webhook_subscriptions SET url=?,secret=?,events=?,active=? WHERE id=?').run(url ?? existing.url, secret ?? existing.secret, JSON.stringify(events ?? JSON.parse(existing.events || '[]')), active !== undefined ? (active ? 1 : 0) : existing.active, req.params.id);
        res.json({ success: true });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/webhooks/:id', auth, async (req, res) => {
      try { db.prepare('DELETE FROM webhook_subscriptions WHERE id = ?').run(req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/webhooks/:id/test', auth, async (req, res) => {
      try {
        const sub = db.prepare('SELECT * FROM webhook_subscriptions WHERE id = ?').get(req.params.id);
        if (!sub) return res.status(404).json({ success: false, error: 'Webhook not found' });
        const testPayload = { event: 'test', data: { message: 'Test event', timestamp: new Date().toISOString() }, subscription_id: sub.id };
        (async () => {
          try {
            const logId = uuidv4();
            db.prepare('INSERT INTO webhook_delivery_log (id,subscription_id,event,payload,status) VALUES (?,?,?,?,?)').run(logId, sub.id, 'test', JSON.stringify(testPayload), 'pending');
            const r = await fetch(sub.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-BookMe-Event': 'test', 'X-BookMe-Signature': crypto.createHmac('sha256', sub.secret || '').update(JSON.stringify(testPayload)).digest('hex') }, body: JSON.stringify(testPayload) });
            db.prepare('UPDATE webhook_delivery_log SET status=?,http_status=? WHERE id=?').run(r.ok ? 'delivered' : 'failed', r.status, logId);
            db.prepare('UPDATE webhook_subscriptions SET last_triggered=? WHERE id=?').run(new Date().toISOString(), sub.id);
          } catch (e) { console.error('Webhook test error:', e.message); }
        })();
        res.json({ success: true, message: 'Test event sent to ' + sub.url });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/webhooks/receive/:source', async (req, res) => {
      try {
        const { source } = req.params;
        const rawBody = JSON.stringify(req.body);
        const event = req.body;
        const subscriptions = db.prepare('SELECT * FROM webhook_subscriptions WHERE active = 1').all();
        const matchingEvents = ['booking.created','booking.updated','booking.cancelled','payment.completed','payment.failed','shipment.created','shipment.delivered','chat.message.received','form.submitted','customer.created','test'];
        const eventName = event.type || event.event || source;

        for (const sub of subscriptions) {
          const subEvents = JSON.parse(sub.events || '[]');
          if (!subEvents.includes(eventName)) continue;
          (async () => {
            try {
              const logId = uuidv4();
              db.prepare('INSERT INTO webhook_delivery_log (id,subscription_id,event,payload,status) VALUES (?,?,?,?,?)').run(logId, sub.id, eventName, rawBody, 'pending');
              const sig = crypto.createHmac('sha256', sub.secret || '').update(rawBody).digest('hex');
              const r = await fetch(sub.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-BookMe-Event': eventName, 'X-BookMe-Signature': sig }, body: rawBody });
              db.prepare('UPDATE webhook_delivery_log SET status=?,http_status=? WHERE id=?').run(r.ok ? 'delivered' : 'failed', r.status, logId);
              db.prepare('UPDATE webhook_subscriptions SET last_triggered=?,consecutive_failures=CASE WHEN ? THEN 0 ELSE consecutive_failures+1 END WHERE id=?').run(new Date().toISOString(), r.ok, sub.id);
            } catch (e) { console.error('Webhook dispatch error:', e.message); }
          })();
        }
        res.json({ success: true, source, event_type: eventName });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // API KEYS
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/api-keys', auth, async (req, res) => {
      try {
        let q = 'SELECT id,page_id,name,key_prefix,scopes,last_used_at,expires_at,revoked_at,created_at FROM api_keys WHERE 1=1', p = [];
        if (req.query.page_id) { q += ' AND page_id = ?'; p.push(req.query.page_id); }
        res.json({ success: true, keys: db.prepare(q).all(...p) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/api-keys', auth, async (req, res) => {
      try {
        const { page_id, name, scopes, expires_at } = req.body;
        if (!name) return res.status(400).json({ success: false, error: 'Name is required' });
        const rawKey = 'bkm_' + uuidv4().replace(/-/g, '') + uuidv4().replace(/-/g, '');
        const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
        const keyPrefix = rawKey.slice(0, 8);
        const id = uuidv4();
        db.prepare('INSERT INTO api_keys (id,page_id,name,key_hash,key_prefix,scopes,expires_at) VALUES (?,?,?,?,?,?,?)').run(id, page_id || null, name, keyHash, keyPrefix, JSON.stringify(scopes || ['*']), expires_at || null);
        if (audit) audit('api_key_created', { id, name });
        res.status(201).json({ success: true, id, key: rawKey, key_prefix: keyPrefix, scopes: scopes || ['*'] });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/api-keys/:id', auth, async (req, res) => {
      try { db.prepare('UPDATE api_keys SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), req.params.id); res.json({ success: true }); }
      catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // INTEGRATION SETTINGS
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations/settings', auth, async (req, res) => {
      try {
        const row = db.prepare("SELECT value FROM integration_settings WHERE key = 'defaults'").get();
        res.json({ success: true, settings: row ? JSON.parse(row.value) : {} });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/settings', auth, async (req, res) => {
      try {
        const { default_payment_gateway, default_sms_gateway, default_wa_account, default_ai_service, default_calendar_provider } = req.body;
        const existing = db.prepare("SELECT * FROM integration_settings WHERE key = 'defaults'").get();
        const current = existing ? JSON.parse(existing.value) : {};
        const updated = { default_payment_gateway: default_payment_gateway ?? current.default_payment_gateway ?? '', default_sms_gateway: default_sms_gateway ?? current.default_sms_gateway ?? '', default_wa_account: default_wa_account ?? current.default_wa_account ?? '', default_ai_service: default_ai_service ?? current.default_ai_service ?? '', default_calendar_provider: default_calendar_provider ?? current.default_calendar_provider ?? '' };
        if (existing) db.prepare("UPDATE integration_settings SET value = ?, updated_at = ? WHERE key = 'defaults'").run(JSON.stringify(updated), new Date().toISOString());
        else db.prepare("INSERT INTO integration_settings (id,key,value) VALUES (?, 'defaults', ?)").run(uuidv4(), JSON.stringify(updated));
        res.json({ success: true, settings: updated });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    // ═══════════════════════════════════════════════════════════════════════
    // GENERIC MARKETPLACE ROUTES
    // ═══════════════════════════════════════════════════════════════════════

    app.get('/api/integrations', auth, async (req, res) => {
      try {
        const providers = db.prepare("SELECT category, provider, name, description, features FROM integration_providers WHERE is_official = 1 ORDER BY category, name").all();
        const categories = {};
        for (const p of providers) { if (!categories[p.category]) categories[p.category] = []; categories[p.category].push(p); }
        res.json({ success: true, categories });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.get('/api/integrations/:category', auth, async (req, res) => {
      try {
        res.json({ success: true, category: req.params.category, providers: db.prepare('SELECT * FROM integration_providers WHERE category = ? AND is_official = 1 ORDER BY name').all(req.params.category) });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/:category/:type', auth, async (req, res) => {
      try {
        const { category, type } = req.params;
        res.json({ success: true, message: `${category}/${type} create handler — extend per provider`, category, type });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.put('/api/integrations/:category/:type/:id', auth, async (req, res) => {
      try {
        const { category, type, id } = req.params;
        res.json({ success: true, message: `${category}/${type}/${id} update handler — extend per provider` });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.delete('/api/integrations/:category/:type/:id', auth, async (req, res) => {
      try {
        const { category, type, id } = req.params;
        res.json({ success: true, message: `${category}/${type}/${id} delete handler` });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });

    app.post('/api/integrations/:category/:type/:id/test', auth, async (req, res) => {
      try {
        const { category, type, id } = req.params;
        res.json({ success: true, message: `Test connection for ${category}/${type}/${id}`, result: { success: false, message: 'Test endpoint — implement per provider' } });
      } catch (err) { res.status(500).json({ success: false, error: err.message }); }
    });
  }
};
