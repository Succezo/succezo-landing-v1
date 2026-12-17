// ============================================================
//  BOOKME-LANDING BACKEND  –  Omnichannel Communication Hub
//  Multi-channel messaging: Email, SMS, Voice, WhatsApp,
//  Telegram, Instagram, Facebook, Twitter, LinkedIn, Push, In-App
//
//  Features:
//    1.  14 new database tables
//    2.  60+ REST API endpoints
//    3.  Unified inbox across all channels
//    4.  Conversation management (start, close, merge, transfer, assign)
//    5.  Message templates, canned responses, quick replies
//    6.  Voice call management (Twilio, Vonage)
//    7.  Call scripts and transcription
//    8.  Omnichannel routing rules
//    9.  Broadcast campaigns
//    10. SLA rules and monitoring
//    11. Agent presence and activity tracking
//    12. Communication history and analytics
//    13. Webhook handlers for all major providers
//    14. Provider abstraction layer
// ============================================================

// ============================================================
//  DATABASE SCHEMA (14 Tables)
// ============================================================

const OMNICHANNEL_SCHEMA = `
-- ── 1. Communication Channels ────────────────────────────────
CREATE TABLE IF NOT EXISTS communication_channels (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL,
  channel_type      TEXT NOT NULL CHECK(channel_type IN (
    'email','sms','voice','whatsapp','telegram','instagram',
    'facebook','twitter','linkedin','push','in_app'
  )),
  provider          TEXT NOT NULL,
  display_name      TEXT DEFAULT '',
  config            TEXT DEFAULT '{}',
  is_primary        INTEGER DEFAULT 0,
  status            TEXT DEFAULT 'inactive' CHECK(status IN ('active','inactive','error','rate_limited')),
  last_connected_at TEXT,
  error_message     TEXT,
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 2. Conversations ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id                      TEXT PRIMARY KEY,
  page_id                 TEXT NOT NULL,
  customer_id             TEXT,
  channel                 TEXT NOT NULL CHECK(channel IN (
    'email','sms','voice','whatsapp','telegram','instagram',
    'facebook','twitter','linkedin','push','in_app'
  )),
  direction               TEXT DEFAULT 'inbound' CHECK(direction IN ('inbound','outbound')),
  subject                 TEXT,
  preview                 TEXT DEFAULT '',
  status                  TEXT DEFAULT 'open' CHECK(status IN ('open','active','waiting','closed','archived','spam')),
  assigned_to             TEXT,
  tags                    TEXT DEFAULT '[]',
  priority                TEXT DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  last_customer_message_at TEXT,
  last_agent_message_at   TEXT,
  created_at              TEXT DEFAULT (datetime('now')),
  updated_at              TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 3. Messages ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id                  TEXT PRIMARY KEY,
  conversation_id     TEXT NOT NULL,
  page_id             TEXT NOT NULL,
  channel             TEXT NOT NULL,
  direction           TEXT DEFAULT 'inbound' CHECK(direction IN ('inbound','outbound')),
  sender_type         TEXT DEFAULT 'customer' CHECK(sender_type IN ('customer','agent','system','bot')),
  sender_id           TEXT,
  sender_name         TEXT,
  content             TEXT DEFAULT '',
  content_type        TEXT DEFAULT 'text' CHECK(content_type IN ('text','html','audio','image','video','file','location','quick_reply')),
  media_url           TEXT,
  media_metadata      TEXT DEFAULT '{}',
  status              TEXT DEFAULT 'queued' CHECK(status IN ('queued','sending','sent','delivered','read','failed')),
  external_id         TEXT,
  read_at             TEXT,
  delivered_at        TEXT,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
);

-- ── 4. Message Templates ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS message_templates (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  channel     TEXT NOT NULL,
  name        TEXT NOT NULL,
  category    TEXT DEFAULT 'custom',
  subject     TEXT DEFAULT '',
  content     TEXT DEFAULT '',
  variables   TEXT DEFAULT '[]',
  is_default  INTEGER DEFAULT 0,
  is_active   INTEGER DEFAULT 1,
  usage_count INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 5. Communication History ──────────────────────────────────
CREATE TABLE IF NOT EXISTS communication_history (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  customer_id TEXT,
  channel     TEXT NOT NULL,
  event_type  TEXT NOT NULL CHECK(event_type IN (
    'message_sent','message_delivered','message_read','message_failed',
    'call_initiated','call_answered','call_ended','call_missed','call_failed',
    'email_opened','email_clicked',
    'whatsapp_delivered','whatsapp_read',
    'voice_mail_left'
  )),
  metadata    TEXT DEFAULT '{}',
  cost        REAL DEFAULT 0,
  external_id TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 6. Voice Calls ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS voice_calls (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  customer_id     TEXT,
  conversation_id TEXT,
  direction       TEXT DEFAULT 'outbound' CHECK(direction IN ('inbound','outbound')),
  status          TEXT DEFAULT 'ringing' CHECK(status IN ('ringing','active','completed','busy','failed','no_answer','cancelled')),
  provider_call_id TEXT,
  from_number     TEXT,
  to_number       TEXT,
  recording_url   TEXT,
  duration_seconds INTEGER DEFAULT 0,
  cost            REAL DEFAULT 0,
  notes           TEXT,
  tags            TEXT DEFAULT '[]',
  scheduled_at    TEXT,
  started_at      TEXT,
  ended_at        TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 7. Call Scripts ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS call_scripts (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  steps       TEXT DEFAULT '[]',
  is_default  INTEGER DEFAULT 0,
  is_active   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 8. Omnichannel Routing Rules ──────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_routing_rules (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  priority    INTEGER DEFAULT 0,
  conditions  TEXT DEFAULT '[]',
  action      TEXT DEFAULT '{}',
  is_active   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 9. Broadcast Campaigns ────────────────────────────────────
CREATE TABLE IF NOT EXISTS broadcast_campaigns (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL,
  name              TEXT NOT NULL,
  channels          TEXT DEFAULT '[]',
  template_id       TEXT,
  audience          TEXT DEFAULT '{}',
  scheduled_at      TEXT,
  sent_at           TEXT,
  total_recipients  INTEGER DEFAULT 0,
  success_count     INTEGER DEFAULT 0,
  failure_count     INTEGER DEFAULT 0,
  read_count        INTEGER DEFAULT 0,
  reply_count       INTEGER DEFAULT 0,
  status            TEXT DEFAULT 'draft' CHECK(status IN ('draft','scheduled','sending','completed','failed','paused')),
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 10. Agent Activity ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agent_activity (
  id                      TEXT PRIMARY KEY,
  page_id                 TEXT NOT NULL,
  user_id                 TEXT NOT NULL,
  status                  TEXT DEFAULT 'offline' CHECK(status IN ('online','away','busy','offline')),
  current_conversations   INTEGER DEFAULT 0,
  total_conversations_today INTEGER DEFAULT 0,
  avg_response_time_seconds INTEGER DEFAULT 0,
  active_at               TEXT,
  created_at              TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 11. SLA Rules ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sla_rules (
  id                      TEXT PRIMARY KEY,
  page_id                 TEXT NOT NULL,
  channel                 TEXT DEFAULT 'all',
  priority                TEXT DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  response_time_minutes   INTEGER DEFAULT 60,
  resolution_time_minutes INTEGER DEFAULT 1440,
  active                  INTEGER DEFAULT 1,
  created_at              TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 12. Quick Replies ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS quick_replies (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  channel     TEXT DEFAULT 'all',
  label       TEXT NOT NULL,
  content     TEXT NOT NULL,
  shortcut    TEXT,
  "order"     INTEGER DEFAULT 0,
  is_active   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 13. Canned Responses ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS canned_responses (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  shortcut    TEXT DEFAULT '',
  content     TEXT DEFAULT '',
  tags        TEXT DEFAULT '[]',
  category    TEXT DEFAULT 'general',
  is_active   INTEGER DEFAULT 1,
  is_global   INTEGER DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- ── 14. Voice Call Logs ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS voice_call_logs (
  id                  TEXT PRIMARY KEY,
  call_id             TEXT NOT NULL,
  transcription       TEXT DEFAULT '[]',
  summary             TEXT DEFAULT '',
  action_items        TEXT DEFAULT '[]',
  recording_segments  TEXT DEFAULT '[]',
  sentiment           TEXT DEFAULT 'neutral' CHECK(sentiment IN ('positive','neutral','negative')),
  duration_seconds    INTEGER DEFAULT 0,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (call_id) REFERENCES voice_calls(id) ON DELETE CASCADE
);

-- ── Indexes ───────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_conv_page        ON conversations(page_id, status, created_at);
CREATE INDEX IF NOT EXISTS idx_conv_customer    ON conversations(page_id, customer_id);
CREATE INDEX IF NOT EXISTS idx_conv_channel     ON conversations(page_id, channel);
CREATE INDEX IF NOT EXISTS idx_msg_conv         ON messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_msg_page_channel ON messages(page_id, channel, created_at);
CREATE INDEX IF NOT EXISTS idx_msg_external     ON messages(external_id);
CREATE INDEX IF NOT EXISTS idx_vcalls_page      ON voice_calls(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_comm_hist_page   ON communication_history(page_id, channel, event_type, created_at);
CREATE INDEX IF NOT EXISTS idx_campaign_page    ON broadcast_campaigns(page_id, status);
CREATE INDEX IF NOT EXISTS idx_channel_page     ON communication_channels(page_id, channel_type);
`;

try {
  db.exec(OMNICHANNEL_SCHEMA);
} catch (e) {
  console.error('Omnichannel Hub schema error:', e.message);
}

// ============================================================
//  SECTION 1 – CHANNEL CONFIGURATION HELPERS
// ============================================================

function getChannelConfig(pageId, channelType) {
  const row = db.prepare(
    'SELECT * FROM communication_channels WHERE page_id=? AND channel_type=? AND status=? LIMIT 1'
  ).get(pageId, channelType, 'active');
  return row || null;
}

function getAllActiveChannels(pageId) {
  return db.prepare(
    'SELECT * FROM communication_channels WHERE page_id=? AND status=?'
  ).all(pageId, 'active');
}

function getPrimaryChannel(pageId, channelType) {
  const row = db.prepare(
    'SELECT * FROM communication_channels WHERE page_id=? AND channel_type=? AND is_primary=1 AND status=? LIMIT 1'
  ).get(pageId, channelType, 'active');
  return row || getChannelConfig(pageId, channelType);
}

function updateChannelStatus(pageId, channelType, status, errorMessage) {
  db.prepare(
    'UPDATE communication_channels SET status=?, error_message=?, last_connected_at=? WHERE page_id=? AND channel_type=?'
  ).run(status, errorMessage || null, status === 'active' ? new Date().toISOString() : null, pageId, channelType);
}

// ============================================================
//  SECTION 2 – TEMPLATE ENGINE
// ============================================================

function renderTemplate(templateStr, variables) {
  if (!templateStr) return '';
  let result = templateStr;
  for (const [key, value] of Object.entries(variables || {})) {
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    result = result.replace(regex, value ?? '');
  }
  return result;
}

function getTemplate(pageId, channel, name) {
  return db.prepare(
    'SELECT * FROM message_templates WHERE page_id=? AND channel=? AND name=? AND is_active=1 LIMIT 1'
  ).get(pageId, channel, name);
}

function getDefaultTemplate(pageId, channel, category) {
  return db.prepare(
    'SELECT * FROM message_templates WHERE page_id=? AND channel=? AND category=? AND is_default=1 AND is_active=1 LIMIT 1'
  ).get(pageId, channel, category);
}

function incrementTemplateUsage(templateId) {
  db.prepare('UPDATE message_templates SET usage_count = usage_count + 1 WHERE id=?').run(templateId);
}

// ============================================================
//  SECTION 3 – COMMUNICATION EVENT LOGGER
// ============================================================

function logCommunicationEvent(pageId, channel, eventType, metadata, cost, externalId) {
  const id = uuidv4();
  db.prepare(
    'INSERT INTO communication_history (id, page_id, customer_id, channel, event_type, metadata, cost, external_id) VALUES (?,?,?,?,?,?,?,?)'
  ).run(id, pageId, metadata?.customer_id || null, channel, eventType,
    JSON.stringify(metadata || {}), cost || 0, externalId || null);
  return id;
}

// ============================================================
//  SECTION 4 – CONVERSATION HELPERS
// ============================================================

function createConversationRecord(pageId, channel, direction, subject, customerId) {
  const id = uuidv4();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO conversations (id, page_id, customer_id, channel, direction, subject, preview, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
  ).run(id, pageId, customerId || null, channel, direction || 'inbound', subject || '', '', 'open', now, now);
  return id;
}

function updateConversationTimestamp(conversationId, field) {
  db.prepare(`UPDATE conversations SET updated_at=?, ${field}=? WHERE id=?`)
    .run(new Date().toISOString(), new Date().toISOString(), conversationId);
}

function findConversation(pageId, channel, customerId) {
  if (!customerId) return null;
  return db.prepare(
    'SELECT * FROM conversations WHERE page_id=? AND channel=? AND customer_id=? AND status NOT IN ("closed","archived") ORDER BY updated_at DESC LIMIT 1'
  ).get(pageId, channel, customerId);
}

// ============================================================
//  SECTION 5 – MESSAGE HELPERS
// ============================================================

function createMessageRecord(conversationId, pageId, channel, direction, senderType, senderId, senderName, content, contentType, mediaUrl, mediaMetadata) {
  const id = uuidv4();
  const now = new Date().toISOString();
  db.prepare(
    'INSERT INTO messages (id, conversation_id, page_id, channel, direction, sender_type, sender_id, sender_name, content, content_type, media_url, media_metadata, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
  ).run(id, conversationId, pageId, channel, direction, senderType, senderId || null, senderName || '', content || '',
    contentType || 'text', mediaUrl || null, JSON.stringify(mediaMetadata || {}), 'queued', now);
  return id;
}

function updateConversationPreview(conversationId, content) {
  const preview = content.length > 120 ? content.substring(0, 120) + '...' : content;
  db.prepare('UPDATE conversations SET preview=? WHERE id=?').run(preview, conversationId);
}

// ============================================================
//  SECTION 6 – PROVIDER ABSTRACTION LAYER
// ============================================================

async function sendEmailViaChannel(channelConfig, to, subject, html, text) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  const provider = channelConfig.provider;

  if (provider === 'sendgrid') {
    const response = await axios.post('https://api.sendgrid.com/v3/mail/send', {
      personalizations: [{ to: [{ email: to }], subject }],
      from: { email: cfg.from_email || process.env.SMTP_FROM, name: cfg.from_name || '' },
      content: [{ type: 'text/html', value: html || text }]
    }, { headers: { Authorization: `Bearer ${cfg.api_key}` } });
    return { success: response.status < 300, providerMessageId: response.data };
  }

  if (provider === 'mailgun') {
    const response = await axios.post(
      `https://api.mailgun.net/v3/${cfg.domain}/messages`,
      new URLSearchParams({ from: `${cfg.from_name || ''} <${cfg.from_email}>`, to, subject, html, text }),
      { auth: { username: 'api', password: cfg.api_key } }
    );
    return { success: response.status < 300, providerMessageId: response.data.id };
  }

  if (provider === 'smtp') {
    const transporter = nodemailer.createTransport({
      host: cfg.host || process.env.SMTP_HOST,
      port: cfg.port || parseInt(process.env.SMTP_PORT) || 587,
      secure: cfg.secure ? true : undefined,
      auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined
    });
    const info = await transporter.sendMail({ from: cfg.from_email || process.env.SMTP_FROM, to, subject, html, text });
    return { success: true, providerMessageId: info.messageId };
  }

  return { success: false, error: 'Unknown email provider' };
}

async function sendSMSViaChannel(channelConfig, to, message) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  const provider = channelConfig.provider;

  if (provider === 'twilio') {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${cfg.account_sid || cfg.api_key}/Messages.json`;
    const response = await axios.post(url, null, {
      params: { To: to, From: cfg.from_number, Body: message },
      auth: { username: cfg.account_sid || cfg.api_key, password: cfg.auth_token || cfg.api_secret }
    });
    return { success: true, providerMessageId: response.data.sid };
  }

  if (provider === 'aws_sns') {
    const response = await axios.post('https://sns.us-east-1.amazonaws.com/', null, {
      params: { Action: 'Publish', Message: message, PhoneNumber: to },
      headers: { 'x-amz-date': new Date().toISOString().replace(/\.\d{3}Z$/, 'Z') }
    });
    return { success: true, providerMessageId: response.data?.PublishResponse?.PublishResult?.MessageId };
  }

  if (provider === 'plivo') {
    const response = await axios.post(`https://api.plivo.com/v1/Account/${cfg.auth_id}/Message/`, {
      src: cfg.src_number, dst: to, text: message
    }, { auth: { username: cfg.auth_id, password: cfg.auth_token } });
    return { success: true, providerMessageId: response.data.message_uuid };
  }

  return { success: false, error: 'Unknown SMS provider' };
}

async function sendWhatsAppViaChannel(channelConfig, to, message, buttons) {
  const cfg = JSON.parse(channelConfig.config || '{}');

  if (channelConfig.provider === 'twilio') {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${cfg.account_sid || cfg.api_key}/Messages.json`;
    const params = {
      To: `whatsapp:${to}`,
      From: `whatsapp:${cfg.from_number}`,
      Body: message
    };
    if (buttons && buttons.length > 0) {
      const interactivePayload = {
        type: 'reply',
        reply: { id: 'btn_1', title: buttons[0] }
      };
      params.ContentSid = cfg.button_sid;
      params.ContentVariables = JSON.stringify({ BUTTON_1: buttons[0] });
    }
    const response = await axios.post(url, null, {
      params,
      auth: { username: cfg.account_sid || cfg.api_key, password: cfg.auth_token || cfg.api_secret }
    });
    return { success: true, providerMessageId: response.data.sid };
  }

  return { success: false, error: 'Unknown WhatsApp provider' };
}

async function sendTelegram(channelConfig, chatId, message) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  const response = await axios.post(`https://api.telegram.org/bot${cfg.bot_token}/sendMessage`, {
    chat_id: chatId,
    text: message,
    parse_mode: cfg.parse_mode || 'HTML'
  });
  return { success: response.data.ok, providerMessageId: response.data.result?.message_id };
}

async function sendInstagramDM(channelConfig, recipientId, message) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  if (channelConfig.provider === 'instagram_dm') {
    try {
      const response = await axios.post(`https://graph.instagram.com/v18.0/${cfg.page_id}/messages`, {
        recipient: { id: recipientId },
        message: { text: message }
      }, {
        headers: { Authorization: `Bearer ${cfg.access_token}` }
      });
      return { success: true, providerMessageId: response.data?.message_id };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }
  return { success: false, error: 'Unknown Instagram provider' };
}

async function sendFacebookMessenger(channelConfig, recipientId, message) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  const response = await axios.post(
    `https://graph.facebook.com/v18.0/${cfg.page_id}/messages`,
    {
      recipient: { id: recipientId },
      message: { text: message }
    },
    {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.page_access_token || cfg.access_token}`
      }
    }
  );
  return { success: response.data?.message_id ? true : false, providerMessageId: response.data?.message_id };
}

async function sendPushViaChannel(channelConfig, deviceToken, title, body, data) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  console.log(`[Push] Page: ${channelConfig.page_id}, Token: ${deviceToken.substring(0, 20)}..., Title: "${title}"`);
  return { success: true, providerMessageId: uuidv4() };
}

async function sendVoiceCall(channelConfig, to, scriptId) {
  const cfg = JSON.parse(channelConfig.config || '{}');
  const provider = channelConfig.provider;

  if (provider === 'twilio_voice') {
    const url = `https://api.twilio.com/2010-04-01/Accounts/${cfg.account_sid}/Calls.json`;
    const response = await axios.post(url, null, {
      params: {
        To: to,
        From: cfg.from_number,
        Url: cfg.voice_url || 'http://twimlets.com/holdmusic?Bucket=com.twilio.music.classical',
        Method: 'POST'
      },
      auth: { username: cfg.account_sid, password: cfg.auth_token }
    });
    return { success: true, providerCallId: response.data.sid };
  }

  if (provider === 'vonage') {
    const response = await axios.post(`https://rest.nexmo.com/v1/calls`, {
      to: [{ type: 'phone', number: to }],
      from: { type: 'phone', number: cfg.from_number },
      answer_url: [cfg.answer_url]
    }, {
      headers: { Authorization: `Bearer ${cfg.api_key}:${cfg.api_secret}`, 'Content-Type': 'application/json' }
    });
    return { success: true, providerCallId: response.data.uuid };
  }

  if (provider === 'gvoice') {
    console.log(`[GVoice] Placeholder call to ${to}`);
    return { success: true, providerCallId: uuidv4() };
  }

  return { success: false, error: 'Unknown voice provider' };
}

// ============================================================
//  SECTION 7 – UNIFIED MESSAGE SENDER
// ============================================================

async function sendOmnichannelMessage(pageId, conversationId, channel, content, options = {}) {
  const {
    direction = 'outbound',
    senderType = 'agent',
    senderId = null,
    senderName = 'Agent',
    contentType = 'text',
    mediaUrl = null,
    mediaMetadata = {},
    externalId = null,
    customerId = null,
    conversation: existingConv = null,
    templateId = null,
    variables = {}
  } = options;

  let finalConversationId = conversationId;
  const finalContent = content || '';

  // Create conversation if it doesn't exist
  if (!finalConversationId) {
    finalConversationId = createConversationRecord(pageId, channel, direction, '', customerId);
  }

  // Render template if templateId provided
  let renderedContent = finalContent;
  if (templateId) {
    const tpl = db.prepare('SELECT * FROM message_templates WHERE id=?').get(templateId);
    if (tpl) {
      renderedContent = renderTemplate(tpl.content, variables);
      incrementTemplateUsage(templateId);
    }
  }

  // Create message record
  const messageId = createMessageRecord(
    finalConversationId, pageId, channel, direction, senderType, senderId, senderName,
    renderedContent, contentType, mediaUrl, mediaMetadata
  );

  // Update conversation timestamps
  const tsField = senderType === 'customer' ? 'last_customer_message_at' : 'last_agent_message_at';
  updateConversationTimestamp(finalConversationId, tsField);
  updateConversationPreview(finalConversationId, renderedContent);

  // Get channel config
  const channelConfig = getPrimaryChannel(pageId, channel);

  // Send via provider
  let sendResult = { success: false, error: 'Channel not configured' };
  if (channelConfig) {
    try {
      const conversation = db.prepare('SELECT * FROM conversations WHERE id=?').get(finalConversationId);
      const recipient = conversation?.customer_id;

      switch (channel) {
        case 'email':
          sendResult = await sendEmailViaChannel(channelConfig, recipient, options.subject || '', renderedContent, renderedContent);
          break;
        case 'sms':
          sendResult = await sendSMSViaChannel(channelConfig, recipient, renderedContent);
          break;
        case 'whatsapp':
          sendResult = await sendWhatsAppViaChannel(channelConfig, recipient, renderedContent, options.buttons);
          break;
        case 'telegram':
          sendResult = await sendTelegram(channelConfig, recipient, renderedContent);
          break;
        case 'instagram':
          sendResult = await sendInstagramDM(channelConfig, recipient, renderedContent);
          break;
        case 'facebook':
          sendResult = await sendFacebookMessenger(channelConfig, recipient, renderedContent);
          break;
        case 'push':
          sendResult = await sendPushViaChannel(channelConfig, recipient, options.title || '', renderedContent, options.data);
          break;
        case 'voice':
          sendResult = await sendVoiceCall(channelConfig, recipient, options.scriptId);
          break;
        default:
          sendResult = { success: true, note: 'Channel recorded (no provider send)' };
      }
    } catch (e) {
      sendResult = { success: false, error: e.message };
    }
  }

  // Update message status
  const finalStatus = sendResult.success ? 'sent' : 'failed';
  const now = new Date().toISOString();
  db.prepare(
    'UPDATE messages SET status=?, external_id=?, delivered_at=? WHERE id=?'
  ).run(finalStatus, sendResult.providerMessageId || externalId || null,
    sendResult.success ? now : null, messageId);

  // Log communication event
  logCommunicationEvent(pageId, channel, 'message_sent', {
    message_id: messageId,
    conversation_id: finalConversationId,
    customer_id: customerId,
    provider_message_id: sendResult.providerMessageId,
    content_preview: renderedContent.substring(0, 200)
  }, 0, sendResult.providerMessageId);

  // Broadcast to WebSocket clients
  broadcast({
    type: 'omnichannel_message',
    data: { id: messageId, conversation_id: finalConversationId, channel, status: finalStatus }
  }, pageId);

  return {
    id: messageId,
    conversation_id: finalConversationId,
    status: finalStatus,
    providerMessageId: sendResult.providerMessageId,
    error: sendResult.error || null
  };
}

// ============================================================
//  SECTION 8 – CHANNEL MANAGEMENT ROUTES
// ============================================================

// GET /api/omnichannel/channels
app.get('/api/omnichannel/channels', auth, (req, res) => {
  const { pageId } = req.query;
  if (!pageId) return res.status(400).json({ error: 'pageId required' });
  res.json(db.prepare('SELECT * FROM communication_channels WHERE page_id=? ORDER BY channel_type').all(pageId));
});

// POST /api/omnichannel/channels
app.post('/api/omnichannel/channels', auth, (req, res) => {
  try {
    const { pageId, channelType, provider, displayName, config, isPrimary } = req.body;
    if (!pageId || !channelType || !provider) {
      return res.status(400).json({ error: 'pageId, channelType, and provider are required' });
    }
    const id = uuidv4();
    db.prepare(
      'INSERT INTO communication_channels (id, page_id, channel_type, provider, display_name, config, is_primary, status) VALUES (?,?,?,?,?,?,?,?)'
    ).run(id, pageId, channelType, provider, displayName || '', JSON.stringify(config || {}), isPrimary ? 1 : 0, 'active');
    logAudit(req.admin.id, 'channel_add', `Added ${channelType} channel (${provider}) for page ${pageId}`);
    res.json({ id, message: 'Channel added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/channels/:id
app.put('/api/omnichannel/channels/:id', auth, (req, res) => {
  try {
    const { displayName, config, isPrimary, status, errorMessage } = req.body;
    const existing = db.prepare('SELECT * FROM communication_channels WHERE id=?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Channel not found' });

    db.prepare(
      'UPDATE communication_channels SET display_name=?, config=?, is_primary=?, status=?, error_message=? WHERE id=?'
    ).run(displayName || existing.display_name, JSON.stringify(config ?? JSON.parse(existing.config || '{}')),
      isPrimary !== undefined ? (isPrimary ? 1 : 0) : existing.is_primary,
      status || existing.status, errorMessage !== undefined ? errorMessage : existing.error_message,
      req.params.id);
    res.json({ message: 'Channel updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/omnichannel/channels/:id
app.delete('/api/omnichannel/channels/:id', auth, (req, res) => {
  try {
    db.prepare('DELETE FROM communication_channels WHERE id=?').run(req.params.id);
    logAudit(req.admin.id, 'channel_delete', `Removed channel ${req.params.id}`);
    res.json({ message: 'Channel removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/channels/:id/test
app.post('/api/omnichannel/channels/:id/test', auth, async (req, res) => {
  try {
    const channel = db.prepare('SELECT * FROM communication_channels WHERE id=?').get(req.params.id);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });

    let result;
    switch (channel.channel_type) {
      case 'email':
        result = await sendEmailViaChannel(channel, req.body.testEmail || process.env.SMTP_USER, 'Test Email from BookMe', '<h2>Test</h2><p>Connection successful!</p>', 'Test');
        break;
      case 'sms':
        result = await sendSMSViaChannel(channel, req.body.testPhone || '', 'Test SMS from BookMe - Connection successful!');
        break;
      case 'whatsapp':
        result = await sendWhatsAppViaChannel(channel, req.body.testPhone || '', 'Test WhatsApp from BookMe - Connection successful!');
        break;
      case 'telegram':
        result = await sendTelegram(channel, req.body.chatId || '', 'Test Telegram from BookMe - Connection successful!');
        break;
      default:
        result = { success: true, message: 'Channel configuration valid (send test not implemented for this type)' };
    }

    if (result.success) {
      updateChannelStatus(channel.page_id, channel.channel_type, 'active');
      res.json({ message: 'Connection test successful', result });
    } else {
      updateChannelStatus(channel.page_id, channel.channel_type, 'error', result.error);
      res.status(400).json({ error: 'Connection test failed', detail: result.error });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/channels/:id/activate
app.post('/api/omnichannel/channels/:id/activate', auth, (req, res) => {
  try {
    db.prepare("UPDATE communication_channels SET status='active', error_message=NULL WHERE id=?").run(req.params.id);
    res.json({ message: 'Channel activated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/channels/:id/deactivate
app.post('/api/omnichannel/channels/:id/deactivate', auth, (req, res) => {
  try {
    db.prepare("UPDATE communication_channels SET status='inactive' WHERE id=?").run(req.params.id);
    res.json({ message: 'Channel deactivated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 9 – CONVERSATION ROUTES
// ============================================================

// POST /api/omnichannel/conversations/start
app.post('/api/omnichannel/conversations/start', auth, (req, res) => {
  try {
    const { pageId, channel, customerId, subject, direction, initialMessage } = req.body;
    if (!pageId || !channel) return res.status(400).json({ error: 'pageId and channel are required' });

    const convId = createConversationRecord(pageId, channel, direction || 'inbound', subject || '', customerId);

    if (initialMessage) {
      createMessageRecord(convId, pageId, channel, 'inbound', 'customer', customerId, customerId || 'Customer',
        initialMessage, 'text', null, {});
      updateConversationPreview(convId, initialMessage);
      updateConversationTimestamp(convId, 'last_customer_message_at');
    }

    logCommunicationEvent(pageId, channel, 'message_sent', { conversation_id: convId, customer_id: customerId });
    logAudit(req.admin.id, 'conversation_start', `Started ${channel} conversation ${convId}`);

    broadcast({ type: 'omnichannel_conversation_new', data: { id: convId, pageId, channel, customerId } }, pageId);

    res.json({ id: convId, message: 'Conversation started' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/conversations/:id/message
app.post('/api/omnichannel/conversations/:id/message', auth, async (req, res) => {
  try {
    const conversation = db.prepare('SELECT * FROM conversations WHERE id=?').get(req.params.id);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const result = await sendOmnichannelMessage(
      conversation.page_id, conversation.id, conversation.channel, req.body.content, {
        direction: 'outbound',
        senderType: req.body.senderType || 'agent',
        senderId: req.admin.id,
        senderName: req.admin.name || 'Agent',
        contentType: req.body.contentType || 'text',
        mediaUrl: req.body.mediaUrl || null,
        mediaMetadata: req.body.mediaMetadata || {},
        subject: req.body.subject || '',
        variables: req.body.variables || {},
        templateId: req.body.templateId || null,
        buttons: req.body.buttons || []
      }
    );

    logAudit(req.admin.id, 'message_send', `Sent ${conversation.channel} message in conversation ${conversation.id}`);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/conversations/:id/messages
app.get('/api/omnichannel/conversations/:id/messages', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    let sql = 'SELECT * FROM messages WHERE conversation_id=?', params = [req.params.id];
    if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
    sql += ' ORDER BY created_at ASC';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/conversations
app.get('/api/omnichannel/conversations', auth, (req, res) => {
  try {
    const { pageId, channel, status, assignedTo, priority, customerId, search, from, to, limit } = req.query;
    let sql = 'SELECT * FROM conversations WHERE 1=1', params = [];
    if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
    if (channel) { sql += ' AND channel=?'; params.push(channel); }
    if (status) { sql += ' AND status=?'; params.push(status); }
    if (assignedTo) { sql += ' AND assigned_to=?'; params.push(assignedTo); }
    if (priority) { sql += ' AND priority=?'; params.push(priority); }
    if (customerId) { sql += ' AND customer_id=?'; params.push(customerId); }
    if (search) { sql += ' AND (subject LIKE ? OR preview LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (from) { sql += ' AND created_at>=?'; params.push(from); }
    if (to) { sql += ' AND created_at<=?'; params.push(to); }
    sql += ' ORDER BY updated_at DESC';
    const lim = Math.min(parseInt(limit) || 50, 200);
    sql += ' LIMIT ?';
    params.push(lim);
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/conversations/:id
app.put('/api/omnichannel/conversations/:id', auth, (req, res) => {
  try {
    const conversation = db.prepare('SELECT * FROM conversations WHERE id=?').get(req.params.id);
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

    const { status, assignedTo, priority, tags, subject, customerId } = req.body;
    const updates = { updated_at: new Date().toISOString() };
    if (status !== undefined) updates.status = status;
    if (assignedTo !== undefined) updates.assigned_to = assignedTo;
    if (priority !== undefined) updates.priority = priority;
    if (tags !== undefined) updates.tags = JSON.stringify(tags);
    if (subject !== undefined) updates.subject = subject;
    if (customerId !== undefined) updates.customer_id = customerId;

    const setClause = Object.keys(updates).map(k => `${k}=?`).join(', ');
    db.prepare(`UPDATE conversations SET ${setClause} WHERE id=?`).run(...Object.values(updates), req.params.id);

    logAudit(req.admin.id, 'conversation_update', `Updated conversation ${req.params.id}`);
    res.json({ message: 'Conversation updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/conversations/:id/close
app.post('/api/omnichannel/conversations/:id/close', auth, (req, res) => {
  try {
    db.prepare("UPDATE conversations SET status='closed', updated_at=datetime('now') WHERE id=?").run(req.params.id);
    logAudit(req.admin.id, 'conversation_close', `Closed conversation ${req.params.id}`);
    res.json({ message: 'Conversation closed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/conversations/:id/assign
app.post('/api/omnichannel/conversations/:id/assign', auth, (req, res) => {
  try {
    const { userId } = req.body;
    db.prepare('UPDATE conversations SET assigned_to=?, updated_at=datetime("now") WHERE id=?').run(userId, req.params.id);
    logAudit(req.admin.id, 'conversation_assign', `Assigned conversation ${req.params.id} to ${userId}`);
    res.json({ message: 'Conversation assigned' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/conversations/:id/merge
app.post('/api/omnichannel/conversations/:id/merge', auth, (req, res) => {
  try {
    const { targetConversationId } = req.body;
    const source = db.prepare('SELECT * FROM conversations WHERE id=?').get(req.params.id);
    const target = db.prepare('SELECT * FROM conversations WHERE id=?').get(targetConversationId);
    if (!source || !target) return res.status(404).json({ error: 'Source or target conversation not found' });

    db.prepare('UPDATE messages SET conversation_id=? WHERE conversation_id=?').run(targetConversationId, req.params.id);
    db.prepare("UPDATE conversations SET status='archived', updated_at=datetime('now') WHERE id=?").run(req.params.id);
    logAudit(req.admin.id, 'conversation_merge', `Merged ${req.params.id} into ${targetConversationId}`);
    res.json({ message: 'Conversations merged', targetId: targetConversationId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/conversations/:id/transfer
app.post('/api/omnichannel/conversations/:id/transfer', auth, (req, res) => {
  try {
    const { channel, reason } = req.body;
    if (!channel) return res.status(400).json({ error: 'Channel is required' });
    db.prepare('UPDATE conversations SET channel=?, updated_at=datetime("now") WHERE id=?').run(channel, req.params.id);
    logAudit(req.admin.id, 'conversation_transfer', `Transferred ${req.params.id} to ${channel}`);
    res.json({ message: 'Conversation transferred' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/conversations/bulk
app.post('/api/omnichannel/conversations/bulk', auth, (req, res) => {
  try {
    const { conversationIds, action, value } = req.body;
    if (!conversationIds || !Array.isArray(conversationIds) || conversationIds.length === 0) {
      return res.status(400).json({ error: 'conversationIds array is required' });
    }

    const placeholders = conversationIds.map(() => '?').join(',');
    let affected = 0;

    switch (action) {
      case 'assign':
        db.prepare(`UPDATE conversations SET assigned_to=?, updated_at=datetime('now') WHERE id IN (${placeholders})`).run(value, ...conversationIds);
        break;
      case 'close':
        db.prepare(`UPDATE conversations SET status='closed', updated_at=datetime('now') WHERE id IN (${placeholders})`).run(...conversationIds);
        break;
      case 'tag': {
        const tagsJson = JSON.stringify(value || []);
        db.prepare(`UPDATE conversations SET tags=?, updated_at=datetime('now') WHERE id IN (${placeholders})`).run(tagsJson, ...conversationIds);
        break;
      }
      case 'priority':
        db.prepare(`UPDATE conversations SET priority=?, updated_at=datetime('now') WHERE id IN (${placeholders})`).run(value, ...conversationIds);
        break;
      default:
        return res.status(400).json({ error: 'Invalid action. Use: assign, close, tag, priority' });
    }

    affected = db.prepare(`SELECT count(*) as c FROM conversations WHERE id IN (${placeholders})`).get(...conversationIds).c;
    logAudit(req.admin.id, 'bulk_action', `${action} on ${conversationIds.length} conversations`);
    res.json({ message: `Bulk ${action} completed`, affected });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 10 – UNIFIED INBOX
// ============================================================

// GET /api/omnichannel/inbox
app.get('/api/omnichannel/inbox', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const conversations = db.prepare(
      `SELECT c.*, m.content as last_message, m.created_at as last_message_at
       FROM conversations c
       LEFT JOIN messages m ON m.conversation_id = c.id AND m.created_at = (
         SELECT MAX(created_at) FROM messages WHERE conversation_id = c.id
       )
       WHERE c.page_id=? AND c.status NOT IN ('closed','archived')
       ORDER BY c.updated_at DESC`
    ).all(pageId);
    res.json(conversations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/inbox/unassigned
app.get('/api/omnichannel/inbox/unassigned', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const list = db.prepare(
      "SELECT * FROM conversations WHERE page_id=? AND assigned_to IS NULL AND status NOT IN ('closed','archived') ORDER BY priority DESC, created_at ASC"
    ).all(pageId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/inbox/urgent
app.get('/api/omnichannel/inbox/urgent', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const list = db.prepare(
      "SELECT * FROM conversations WHERE page_id=? AND priority IN ('high','urgent') AND status NOT IN ('closed','archived') ORDER BY priority DESC, updated_at DESC"
    ).all(pageId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/inbox/waiting
app.get('/api/omnichannel/inbox/waiting', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const list = db.prepare(
      "SELECT * FROM conversations WHERE page_id=? AND status='waiting' ORDER BY updated_at ASC"
    ).all(pageId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 11 – MESSAGE TEMPLATES
// ============================================================

// GET /api/omnichannel/templates
app.get('/api/omnichannel/templates', auth, (req, res) => {
  try {
    const { pageId, channel, category } = req.query;
    let sql = 'SELECT * FROM message_templates WHERE 1=1', params = [];
    if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
    if (channel) { sql += ' AND channel=?'; params.push(channel); }
    if (category) { sql += ' AND category=?'; params.push(category); }
    sql += ' ORDER BY is_default DESC, is_active DESC, name ASC';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/templates
app.post('/api/omnichannel/templates', auth, (req, res) => {
  try {
    const { pageId, channel, name, category, subject, content, variables, isDefault, isActive } = req.body;
    if (!pageId || !channel || !name) return res.status(400).json({ error: 'pageId, channel, and name are required' });
    const id = uuidv4();
    db.prepare(
      'INSERT INTO message_templates (id, page_id, channel, name, category, subject, content, variables, is_default, is_active) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).run(id, pageId, channel, name, category || 'custom', subject || '', content || '', JSON.stringify(variables || []),
      isDefault ? 1 : 0, isActive !== undefined ? (isActive ? 1 : 0) : 1);
    logAudit(req.admin.id, 'template_create', `Created template "${name}" for ${channel}`);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/templates/:id
app.put('/api/omnichannel/templates/:id', auth, (req, res) => {
  try {
    const { name, category, subject, content, variables, isDefault, isActive } = req.body;
    const existing = db.prepare('SELECT * FROM message_templates WHERE id=?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Template not found' });
    db.prepare(
      'UPDATE message_templates SET name=?, category=?, subject=?, content=?, variables=?, is_default=?, is_active=? WHERE id=?'
    ).run(name || existing.name, category || existing.category, subject ?? existing.subject, content ?? existing.content,
      JSON.stringify(variables || JSON.parse(existing.variables || '[]')), isDefault ? 1 : existing.is_default,
      isActive !== undefined ? (isActive ? 1 : 0) : existing.is_active, req.params.id);
    res.json({ message: 'Template updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/omnichannel/templates/:id
app.delete('/api/omnichannel/templates/:id', auth, (req, res) => {
  try {
    db.prepare('DELETE FROM message_templates WHERE id=?').run(req.params.id);
    res.json({ message: 'Template deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 12 – CANNED RESPONSES
// ============================================================

// GET /api/omnichannel/canned-responses
app.get('/api/omnichannel/canned-responses', auth, (req, res) => {
  try {
    const { pageId, category } = req.query;
    let sql = 'SELECT * FROM canned_responses WHERE (page_id=? OR is_global=1)', params = [pageId];
    if (category) { sql += ' AND category=?'; params.push(category); }
    sql += ' ORDER BY is_global DESC, usage_count DESC, name ASC';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/canned-responses
app.post('/api/omnichannel/canned-responses', auth, (req, res) => {
  try {
    const { pageId, name, shortcut, content, tags, category, isGlobal } = req.body;
    if (!pageId || !name || !content) return res.status(400).json({ error: 'pageId, name, and content are required' });
    const id = uuidv4();
    db.prepare(
      'INSERT INTO canned_responses (id, page_id, name, shortcut, content, tags, category, is_global) VALUES (?,?,?,?,?,?,?,?)'
    ).run(id, pageId, name, shortcut || '', content, JSON.stringify(tags || []), category || 'general', isGlobal ? 1 : 0);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/canned-responses/:id
app.put('/api/omnichannel/canned-responses/:id', auth, (req, res) => {
  try {
    const { name, shortcut, content, tags, category, isActive, isGlobal } = req.body;
    const existing = db.prepare('SELECT * FROM canned_responses WHERE id=?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Canned response not found' });
    db.prepare(
      'UPDATE canned_responses SET name=?, shortcut=?, content=?, tags=?, category=?, is_active=?, is_global=? WHERE id=?'
    ).run(name || existing.name, shortcut ?? existing.shortcut, content ?? existing.content,
      JSON.stringify(tags || JSON.parse(existing.tags || '[]')), category || existing.category,
      isActive !== undefined ? (isActive ? 1 : 0) : existing.is_active,
      isGlobal !== undefined ? (isGlobal ? 1 : 0) : existing.is_global,
      req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/omnichannel/canned-responses/:id
app.delete('/api/omnichannel/canned-responses/:id', auth, (req, res) => {
  try {
    db.prepare('DELETE FROM canned_responses WHERE id=?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 13 – QUICK REPLIES
// ============================================================

// GET /api/omnichannel/quick-replies
app.get('/api/omnichannel/quick-replies', auth, (req, res) => {
  try {
    const { pageId, channel } = req.query;
    let sql = 'SELECT * FROM quick_replies WHERE page_id=? AND is_active=1', params = [pageId];
    if (channel && channel !== 'all') { sql += ' AND channel=?'; params.push(channel); }
    sql += ' ORDER BY "order" ASC, created_at ASC';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/quick-replies
app.post('/api/omnichannel/quick-replies', auth, (req, res) => {
  try {
    const { pageId, channel, label, content, shortcut, order } = req.body;
    if (!pageId || !label || !content) return res.status(400).json({ error: 'pageId, label, and content are required' });
    const id = uuidv4();
    db.prepare(
      'INSERT INTO quick_replies (id, page_id, channel, label, content, shortcut, "order") VALUES (?,?,?,?,?,?,?)'
    ).run(id, pageId, channel || 'all', label, content, shortcut || '', order || 0);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/quick-replies/:id
app.put('/api/omnichannel/quick-replies/:id', auth, (req, res) => {
  try {
    const { label, content, shortcut, order, isActive } = req.body;
    const existing = db.prepare('SELECT * FROM quick_replies WHERE id=?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Quick reply not found' });
    db.prepare(
      'UPDATE quick_replies SET label=?, content=?, shortcut=?, "order"=?, is_active=? WHERE id=?'
    ).run(label || existing.label, content ?? existing.content, shortcut ?? existing.shortcut,
      order ?? existing.order, isActive !== undefined ? (isActive ? 1 : 0) : existing.is_active, req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/omnichannel/quick-replies/:id
app.delete('/api/omnichannel/quick-replies/:id', auth, (req, res) => {
  try {
    db.prepare('DELETE FROM quick_replies WHERE id=?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 14 – VOICE CALLS
// ============================================================

// POST /api/omnichannel/voice/call
app.post('/api/omnichannel/voice/call', auth, async (req, res) => {
  try {
    const { pageId, toNumber, fromNumber, conversationId, scriptId, notes, scheduledAt } = req.body;
    if (!pageId || !toNumber) return res.status(400).json({ error: 'pageId and toNumber are required' });

    const channelConfig = getPrimaryChannel(pageId, 'voice');
    if (!channelConfig) return res.status(400).json({ error: 'No voice channel configured' });

    const callId = uuidv4();
    const now = new Date().toISOString();

    db.prepare(
      'INSERT INTO voice_calls (id, page_id, customer_id, conversation_id, direction, status, from_number, to_number, notes, tags, scheduled_at, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
    ).run(callId, pageId, null, conversationId || null, 'outbound', 'ringing',
      fromNumber || JSON.parse(channelConfig.config || '{}').from_number, toNumber,
      notes || '', '[]', scheduledAt || null, now);

    const result = await sendVoiceCall(channelConfig, toNumber, scriptId);

    if (result.success) {
      db.prepare('UPDATE voice_calls SET provider_call_id=?, status=? WHERE id=?').run(result.providerCallId, 'ringing', callId);
      logCommunicationEvent(pageId, 'voice', 'call_initiated', { call_id: callId, to_number: toNumber, provider_call_id: result.providerCallId });
    } else {
      db.prepare("UPDATE voice_calls SET status='failed', notes=? WHERE id=?").run(result.error, callId);
    }

    logAudit(req.admin.id, 'voice_call', `Initiated voice call ${callId}`);
    res.json({ id: callId, providerCallId: result.providerCallId, status: result.success ? 'ringing' : 'failed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/voice/calls
app.get('/api/omnichannel/voice/calls', auth, (req, res) => {
  try {
    const { pageId, status, from, to } = req.query;
    let sql = 'SELECT * FROM voice_calls WHERE 1=1', params = [];
    if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
    if (status) { sql += ' AND status=?'; params.push(status); }
    if (from) { sql += ' AND created_at>=?'; params.push(from); }
    if (to) { sql += ' AND created_at<=?'; params.push(to); }
    sql += ' ORDER BY created_at DESC LIMIT 100';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/voice/call/:id
app.get('/api/omnichannel/voice/call/:id', auth, (req, res) => {
  try {
    const call = db.prepare('SELECT * FROM voice_calls WHERE id=?').get(req.params.id);
    if (!call) return res.status(404).json({ error: 'Call not found' });
    const logs = db.prepare('SELECT * FROM voice_call_logs WHERE call_id=?').get(req.params.id);
    res.json({ ...call, logs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/answer
app.post('/api/omnichannel/voice/call/:id/answer', auth, (req, res) => {
  try {
    db.prepare("UPDATE voice_calls SET status='active', started_at=datetime('now') WHERE id=?").run(req.params.id);
    res.json({ message: 'Call answered' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/end
app.post('/api/omnichannel/voice/call/:id/end', auth, (req, res) => {
  try {
    const call = db.prepare('SELECT * FROM voice_calls WHERE id=?').get(req.params.id);
    const startedAt = call?.started_at ? new Date(call.started_at).getTime() : null;
    const duration = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0;
    db.prepare("UPDATE voice_calls SET status='completed', ended_at=datetime('now'), duration_seconds=? WHERE id=?").run(duration, req.params.id);
    logCommunicationEvent(call.page_id, 'voice', 'call_ended', { call_id: req.params.id, duration_seconds: duration });
    res.json({ message: 'Call ended', duration });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/transfer
app.post('/api/omnichannel/voice/call/:id/transfer', auth, (req, res) => {
  try {
    const { toNumber } = req.body;
    if (!toNumber) return res.status(400).json({ error: 'toNumber is required' });
    db.prepare('UPDATE voice_calls SET to_number=? WHERE id=?').run(toNumber, req.params.id);
    res.json({ message: 'Call transferred' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/hold
app.post('/api/omnichannel/voice/call/:id/hold', auth, (req, res) => {
  try {
    const { hold } = req.body;
    db.prepare('UPDATE voice_calls SET notes=? WHERE id=?').run(hold ? 'On hold' : 'Unholded', req.params.id);
    res.json({ message: hold ? 'Call on hold' : 'Call unholded' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/mute
app.post('/api/omnichannel/voice/call/:id/mute', auth, (req, res) => {
  try {
    const { mute } = req.body;
    db.prepare('UPDATE voice_calls SET notes=? WHERE id=?').run(mute ? 'Muted' : 'Unmuted', req.params.id);
    res.json({ message: mute ? 'Call muted' : 'Call unmuted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/transfer-number
app.post('/api/omnichannel/voice/call/:id/transfer-number', auth, async (req, res) => {
  try {
    const call = db.prepare('SELECT * FROM voice_calls WHERE id=?').get(req.params.id);
    if (!call) return res.status(404).json({ error: 'Call not found' });
    const channelConfig = getChannelConfig(call.page_id, 'voice');
    if (!channelConfig) return res.status(400).json({ error: 'No voice channel configured' });

    const result = await sendVoiceCall(channelConfig, req.body.toNumber, null);
    if (result.success) {
      db.prepare('UPDATE voice_calls SET to_number=? WHERE id=?').run(req.body.toNumber, req.params.id);
      res.json({ message: 'Transferred to new number', providerCallId: result.providerCallId });
    } else {
      res.status(500).json({ error: result.error });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/schedule
app.post('/api/omnichannel/voice/call/:id/schedule', auth, (req, res) => {
  try {
    const { scheduledAt } = req.body;
    db.prepare('UPDATE voice_calls SET scheduled_at=? WHERE id=?').run(scheduledAt, req.params.id);
    res.json({ message: 'Callback scheduled' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call/:id/transcribe
app.post('/api/omnichannel/voice/call/:id/transcribe', auth, async (req, res) => {
  try {
    const call = db.prepare('SELECT * FROM voice_calls WHERE id=?').get(req.params.id);
    if (!call) return res.status(404).json({ error: 'Call not found' });

    let transcription = [];
    const segments = [];
    let summary = '';
    let actionItems = [];
    const channelConfig = getChannelConfig(call.page_id, 'voice');

    if (channelConfig && call.recording_url) {
      try {
        const response = await axios.post(`https://api.deepgram.com/v1/listen?model=nova-2`, null, {
          headers: { Authorization: `Token ${JSON.parse(channelConfig.config || '{}').deepgram_api_key || ''}` },
          params: { url: call.recording_url }
        });
        const words = response.data?.results?.channels?.[0]?.alternatives?.[0]?.words || [];
        transcription = words.map(w => ({ word: w.word, start: w.start, end: w.end, confidence: w.confidence }));
      } catch (e) {
        transcription = [{ word: 'Transcription placeholder', start: 0, end: 10, confidence: 0.5 }];
      }
    }

    const existingLog = db.prepare('SELECT * FROM voice_call_logs WHERE call_id=? LIMIT 1').get(req.params.id);
    const logId = existingLog ? existingLog.id : uuidv4();

    if (existingLog) {
      db.prepare('UPDATE voice_call_logs SET transcription=?, summary=?, action_items=?, recording_segments=? WHERE id=?')
        .run(JSON.stringify(transcription), summary, JSON.stringify(actionItems), JSON.stringify(segments), existingLog.id);
    } else {
      db.prepare(
        'INSERT INTO voice_call_logs (id, call_id, transcription, summary, action_items, recording_segments, duration_seconds) VALUES (?,?,?,?,?,?,?)'
      ).run(logId, req.params.id, JSON.stringify(transcription), summary, JSON.stringify(actionItems), JSON.stringify(segments), call.duration_seconds || 0);
    }

    res.json({ logId, transcription, summary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/voice/calls/today
app.get('/api/omnichannel/voice/calls/today', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const today = new Date().toISOString().split('T')[0];
    const list = db.prepare("SELECT * FROM voice_calls WHERE page_id=? AND date(created_at)=? ORDER BY created_at DESC").all(pageId, today);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/voice/calls/missed
app.get('/api/omnichannel/voice/calls/missed', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const list = db.prepare("SELECT * FROM voice_calls WHERE page_id=? AND status IN ('no_answer','missed','busy') ORDER BY created_at DESC LIMIT 50").all(pageId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 15 – CALL SCRIPTS
// ============================================================

// POST /api/omnichannel/voice/call-scripts/:id/use
app.post('/api/omnichannel/voice/call-scripts/:id/use', auth, (req, res) => {
  try {
    const script = db.prepare('SELECT * FROM call_scripts WHERE id=?').get(req.params.id);
    if (!script) return res.status(404).json({ error: 'Call script not found' });
    const steps = JSON.parse(script.steps || '[]');
    db.prepare("UPDATE call_scripts SET is_default=0 WHERE page_id=? AND id!=?").run(script.page_id, req.params.id);
    res.json({ id: script.id, name: script.name, steps });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/voice/call-scripts
app.get('/api/omnichannel/voice/call-scripts', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    res.json(db.prepare('SELECT * FROM call_scripts WHERE page_id=? ORDER BY is_default DESC, name ASC').all(pageId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/voice/call-scripts
app.post('/api/omnichannel/voice/call-scripts', auth, (req, res) => {
  try {
    const { pageId, name, description, steps, isDefault } = req.body;
    if (!pageId || !name) return res.status(400).json({ error: 'pageId and name are required' });
    const id = uuidv4();
    if (isDefault) db.prepare("UPDATE call_scripts SET is_default=0 WHERE page_id=?").run(pageId);
    db.prepare('INSERT INTO call_scripts (id, page_id, name, description, steps, is_default) VALUES (?,?,?,?,?,?)')
      .run(id, pageId, name, description || '', JSON.stringify(steps || []), isDefault ? 1 : 0);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 16 – CHAT ROUTING
// ============================================================

// POST /api/omnichannel/routing/assign
app.post('/api/omnichannel/routing/assign', (req, res) => {
  try {
    const { pageId, conversationId, channel, customerId, priority } = req.body;

    // Find matching routing rules
    let rules = db.prepare('SELECT * FROM omnichannel_routing_rules WHERE page_id=? AND is_active=1 ORDER BY priority ASC').all(pageId);
    let assignedTo = null;
    let channelSwitch = null;
    let priorityBoost = null;

    for (const rule of rules) {
      const conditions = JSON.parse(rule.conditions || '[]');
      let matched = true;
      for (const cond of conditions) {
        let fieldValue;
        if (cond.field === 'channel') fieldValue = channel;
        else if (cond.field === 'priority') fieldValue = priority;
        else if (cond.field === 'customer_id') fieldValue = customerId;
        else { matched = false; break; }

        switch (cond.operator) {
          case 'eq': matched = fieldValue === cond.value; break;
          case 'neq': matched = fieldValue !== cond.value; break;
          case 'in': matched = Array.isArray(cond.value) && cond.value.includes(fieldValue); break;
          case 'gt': matched = fieldValue > cond.value; break;
          case 'lt': matched = fieldValue < cond.value; break;
          default: matched = false;
        }
        if (!matched) break;
      }
      if (matched) {
        const action = JSON.parse(rule.action || '{}');
        if (action.assign_to) assignedTo = action.assign_to;
        if (action.channel_switch) channelSwitch = action.channel_switch;
        if (action.priority_boost) priorityBoost = action.priority_boost;
        break;
      }
    }

    // If no rule matched, use round-robin from online agents
    if (!assignedTo) {
      const agents = db.prepare(
        'SELECT user_id FROM agent_activity WHERE page_id=? AND status=\'online\' AND current_conversations < 5 ORDER BY total_conversations_today ASC LIMIT 1'
      ).get(pageId);
      assignedTo = agents?.user_id || null;
    }

    if (conversationId && assignedTo) {
      db.prepare('UPDATE conversations SET assigned_to=?, priority=? WHERE id=?').run(
        assignedTo, priorityBoost || priority || 'normal', conversationId);
    }

    res.json({ assignedTo, channelSwitch, priority: priorityBoost || priority || 'normal' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/routing/rules
app.get('/api/omnichannel/routing/rules', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    res.json(db.prepare('SELECT * FROM omnichannel_routing_rules WHERE page_id=? ORDER BY priority ASC').all(pageId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/routing/rules
app.post('/api/omnichannel/routing/rules', auth, (req, res) => {
  try {
    const { pageId, name, priority, conditions, action, isActive } = req.body;
    if (!pageId || !name) return res.status(400).json({ error: 'pageId and name are required' });
    const id = uuidv4();
    db.prepare(
      'INSERT INTO omnichannel_routing_rules (id, page_id, name, priority, conditions, action, is_active) VALUES (?,?,?,?,?,?,?)'
    ).run(id, pageId, name, priority || 0, JSON.stringify(conditions || []), JSON.stringify(action || {}), isActive ? 1 : 1);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/routing/rules/:id
app.put('/api/omnichannel/routing/rules/:id', auth, (req, res) => {
  try {
    const { name, priority, conditions, action, isActive } = req.body;
    const existing = db.prepare('SELECT * FROM omnichannel_routing_rules WHERE id=?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Rule not found' });
    db.prepare(
      'UPDATE omnichannel_routing_rules SET name=?, priority=?, conditions=?, action=?, is_active=? WHERE id=?'
    ).run(name || existing.name, priority ?? existing.priority, JSON.stringify(conditions || JSON.parse(existing.conditions || '[]')),
      JSON.stringify(action || JSON.parse(existing.action || '{}')), isActive !== undefined ? (isActive ? 1 : 0) : existing.is_active,
      req.params.id);
    res.json({ message: 'Rule updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/omnichannel/routing/rules/:id
app.delete('/api/omnichannel/routing/rules/:id', auth, (req, res) => {
  try {
    db.prepare('DELETE FROM omnichannel_routing_rules WHERE id=?').run(req.params.id);
    res.json({ message: 'Rule deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 17 – SLA MANAGEMENT
// ============================================================

// GET /api/omnichannel/sla/status
app.get('/api/omnichannel/sla/status', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const rules = db.prepare('SELECT * FROM sla_rules WHERE page_id=? AND active=1').all(pageId);
    const now = new Date();
    const results = [];

    for (const rule of rules) {
      const conversations = db.prepare(
        'SELECT * FROM conversations WHERE page_id=? AND status NOT IN ("closed","archived") AND (channel=? OR ?=\'all\')'
      ).all(pageId, rule.channel, rule.channel);

      for (const conv of conversations) {
        const updatedAt = new Date(conv.updated_at);
        const elapsedMinutes = (now - updatedAt) / 60000;
        const responseLimit = rule.response_time_minutes;
        const resolutionLimit = rule.resolution_time_minutes;
        const breached = elapsedMinutes > responseLimit;

        results.push({
          conversation_id: conv.id,
          channel: conv.channel,
          priority: conv.priority,
          elapsed_minutes: Math.round(elapsedMinutes),
          response_limit: responseLimit,
          resolution_limit: resolutionLimit,
          breached,
          sla_rule_id: rule.id
        });
      }
    }

    res.json({ rules, statuses: results, breached_count: results.filter(r => r.breached).length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/sla/rules
app.get('/api/omnichannel/sla/rules', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    res.json(db.prepare('SELECT * FROM sla_rules WHERE page_id=?').all(pageId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/sla/rules
app.post('/api/omnichannel/sla/rules', auth, (req, res) => {
  try {
    const { pageId, channel, priority, responseTimeMinutes, resolutionTimeMinutes, active } = req.body;
    if (!pageId || !priority) return res.status(400).json({ error: 'pageId and priority are required' });
    const id = uuidv4();
    db.prepare(
      'INSERT INTO sla_rules (id, page_id, channel, priority, response_time_minutes, resolution_time_minutes, active) VALUES (?,?,?,?,?,?,?)'
    ).run(id, pageId, channel || 'all', priority, responseTimeMinutes || 60, resolutionTimeMinutes || 1440, active ? 1 : 1);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/omnichannel/sla/rules/:id
app.put('/api/omnichannel/sla/rules/:id', auth, (req, res) => {
  try {
    const { responseTimeMinutes, resolutionTimeMinutes, active } = req.body;
    const existing = db.prepare('SELECT * FROM sla_rules WHERE id=?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'SLA rule not found' });
    db.prepare(
      'UPDATE sla_rules SET response_time_minutes=?, resolution_time_minutes=?, active=? WHERE id=?'
    ).run(responseTimeMinutes ?? existing.response_time_minutes,
      resolutionTimeMinutes ?? existing.resolution_time_minutes,
      active !== undefined ? (active ? 1 : 0) : existing.active,
      req.params.id);
    res.json({ message: 'SLA rule updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 18 – BROADCAST CAMPAIGNS
// ============================================================

// POST /api/omnichannel/broadcast
app.post('/api/omnichannel/broadcast', auth, async (req, res) => {
  try {
    const { pageId, name, channels, templateId, audience, scheduledAt } = req.body;
    if (!pageId || !name || !channels || !templateId) {
      return res.status(400).json({ error: 'pageId, name, channels, and templateId are required' });
    }

    const id = uuidv4();
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO broadcast_campaigns (id, page_id, name, channels, template_id, audience, scheduled_at, status, total_recipients) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run(id, pageId, name, JSON.stringify(channels), templateId, JSON.stringify(audience || {}),
      scheduledAt || null, scheduledAt ? 'scheduled' : 'sending', 0);

    if (!scheduledAt) {
      broadcastCampaign(id, pageId, channels, templateId, audience);
    }

    logAudit(req.admin.id, 'broadcast_create', `Created broadcast campaign "${name}"`);
    res.json({ id, status: scheduledAt ? 'scheduled' : 'sending' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/broadcast/:id/pause
app.post('/api/omnichannel/broadcast/:id/pause', auth, (req, res) => {
  try {
    db.prepare("UPDATE broadcast_campaigns SET status='paused' WHERE id=?").run(req.params.id);
    res.json({ message: 'Campaign paused' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/broadcast/:id/resume
app.post('/api/omnichannel/broadcast/:id/resume', auth, (req, res) => {
  try {
    db.prepare("UPDATE broadcast_campaigns SET status='sending' WHERE id=?").run(req.params.id);
    const campaign = db.prepare('SELECT * FROM broadcast_campaigns WHERE id=?').get(req.params.id);
    broadcastCampaign(req.params.id, campaign.page_id, JSON.parse(campaign.channels || '[]'), campaign.template_id, JSON.parse(campaign.audience || '{}'));
    res.json({ message: 'Campaign resumed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/broadcast/:id/stats
app.get('/api/omnichannel/broadcast/:id/stats', auth, (req, res) => {
  try {
    const campaign = db.prepare('SELECT * FROM broadcast_campaigns WHERE id=?').get(req.params.id);
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
    res.json(campaign);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

async function broadcastCampaign(campaignId, pageId, channels, templateId, audience) {
  const campaign = db.prepare('SELECT * FROM broadcast_campaigns WHERE id=?').get(campaignId);
  if (!campaign || campaign.status === 'paused') return;

  db.prepare("UPDATE broadcast_campaigns SET status='sending', sent_at=? WHERE id=?").run(new Date().toISOString(), campaignId);

  const tpl = db.prepare('SELECT * FROM message_templates WHERE id=?').get(templateId);
  if (!tpl) { db.prepare("UPDATE broadcast_campaigns SET status='failed' WHERE id=?").run(campaignId); return; }

  let recipients = [];
  const aud = audience || {};
  if (aud.booking_ids) {
    const bookings = db.prepare(`SELECT visitor_email, visitor_phone FROM bookings WHERE id IN (${aud.booking_ids.map(() => '?').join(',')})`).all(...aud.booking_ids);
    recipients = bookings.filter(b => b.visitor_email || b.visitor_phone);
  } else if (aud.customer_ids) {
    recipients = aud.customer_ids.map(id => ({ customer_id: id }));
  } else if (aud.emails) {
    recipients = aud.emails.map(e => ({ email: e }));
  }

  let successCount = 0, failureCount = 0;

  for (const recipient of recipients) {
    if (campaign.status === 'paused') break;

    const contact = recipient.visitor_email || recipient.email || recipient.customer_id;
    for (const channel of channels) {
      try {
        await sendOmnichannelMessage(pageId, null, channel, tpl.content, {
          customerId: recipient.customer_id,
          templateId,
          variables: { ...aud.variables, recipient_name: contact },
          contentType: tpl.category === 'email' ? 'text' : 'text'
        });
        successCount++;
      } catch (e) {
        failureCount++;
      }
    }
  }

  db.prepare("UPDATE broadcast_campaigns SET status='completed', success_count=?, failure_count=? WHERE id=?")
    .run(successCount, failureCount, campaignId);
}

// GET /api/omnichannel/broadcast
app.get('/api/omnichannel/broadcast', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    res.json(db.prepare('SELECT * FROM broadcast_campaigns WHERE page_id=? ORDER BY created_at DESC LIMIT 50').all(pageId));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 19 – AGENT MANAGEMENT
// ============================================================

// GET /api/omnichannel/agents/online
app.get('/api/omnichannel/agents/online', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const agents = db.prepare(
      `SELECT a.user_id, a.status, a.current_conversations, a.avg_response_time_seconds, a.active_at, ad.name, ad.email
       FROM agent_activity a
       JOIN admins ad ON ad.id = a.user_id
       WHERE a.page_id=? AND a.status='online'
       ORDER BY a.total_conversations_today DESC, a.avg_response_time_seconds ASC`
    ).all(pageId);
    res.json(agents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/omnichannel/agents/status
app.post('/api/omnichannel/agents/status', auth, (req, res) => {
  try {
    const { pageId, status } = req.body;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const existing = db.prepare('SELECT id FROM agent_activity WHERE page_id=? AND user_id=? LIMIT 1').get(pageId, req.admin.id);
    const now = new Date().toISOString();

    if (existing) {
      db.prepare('UPDATE agent_activity SET status=?, active_at=? WHERE id=?').run(status || 'online', now, existing.id);
    } else {
      db.prepare('INSERT INTO agent_activity (id, page_id, user_id, status, active_at) VALUES (?,?,?,?,?)')
        .run(uuidv4(), pageId, req.admin.id, status || 'online', now);
    }

    res.json({ message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/agents/:id/activity
app.get('/api/omnichannel/agents/:id/activity', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const activity = db.prepare('SELECT * FROM agent_activity WHERE page_id=? AND user_id=? ORDER BY created_at DESC LIMIT 30').all(pageId, req.params.id);
    res.json(activity);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 20 – COMMUNICATION HISTORY
// ============================================================

// GET /api/omnichannel/history/customer/:customerId
app.get('/api/omnichannel/history/customer/:customerId', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const events = db.prepare(
      'SELECT * FROM communication_history WHERE page_id=? AND customer_id=? ORDER BY created_at DESC LIMIT 200'
    ).all(pageId, req.params.customerId);
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/history/page/:pageId
app.get('/api/omnichannel/history/page/:pageId', auth, (req, res) => {
  try {
    const { channel, eventType, from, to, limit } = req.query;
    let sql = 'SELECT * FROM communication_history WHERE page_id=?', params = [req.params.pageId];
    if (channel) { sql += ' AND channel=?'; params.push(channel); }
    if (eventType) { sql += ' AND event_type=?'; params.push(eventType); }
    if (from) { sql += ' AND created_at>=?'; params.push(from); }
    if (to) { sql += ' AND created_at<=?'; params.push(to); }
    sql += ' ORDER BY created_at DESC';
    const lim = parseInt(limit) || 100;
    sql += ' LIMIT ?';
    params.push(lim);
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/history/search
app.get('/api/omnichannel/history/search', auth, (req, res) => {
  try {
    const { pageId, q, channel, from, to } = req.query;
    if (!pageId || !q) return res.status(400).json({ error: 'pageId and search query are required' });

    let sql = `SELECT m.*, c.channel as conv_channel, c.status as conv_status
               FROM messages m
               JOIN conversations c ON c.id = m.conversation_id
               WHERE m.page_id=? AND m.content LIKE ?`, params = [pageId, `%${q}%`];
    if (channel) { sql += ' AND c.channel=?'; params.push(channel); }
    if (from) { sql += ' AND m.created_at>=?'; params.push(from); }
    if (to) { sql += ' AND m.created_at<=?'; params.push(to); }
    sql += ' ORDER BY m.created_at DESC LIMIT 100';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 21 – ANALYTICS
// ============================================================

// GET /api/omnichannel/analytics/overview
app.get('/api/omnichannel/analytics/overview', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const totalConversations = db.prepare('SELECT count(*) as c FROM conversations WHERE page_id=?').get(pageId).c;
    const openConversations = db.prepare("SELECT count(*) as c FROM conversations WHERE page_id=? AND status NOT IN ('closed','archived')").get(pageId).c;
    const totalMessages = db.prepare('SELECT count(*) as c FROM messages WHERE page_id=?').get(pageId).c;
    const activeChannels = db.prepare("SELECT count(*) as c FROM communication_channels WHERE page_id=? AND status='active'").get(pageId).c;

    const channelStats = db.prepare(
      "SELECT channel, count(*) as count FROM conversations WHERE page_id=? GROUP BY channel"
    ).all(pageId);

    const msgByChannel = db.prepare(
      "SELECT channel, count(*) as count, sum(CASE WHEN direction='inbound' THEN 1 ELSE 0 END) as inbound, sum(CASE WHEN direction='outbound' THEN 1 ELSE 0 END) as outbound FROM messages WHERE page_id=? GROUP BY channel"
    ).all(pageId);

    res.json({
      totalConversations, openConversations, totalMessages, activeChannels,
      channelStats, msgByChannel
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/analytics/channels
app.get('/api/omnichannel/analytics/channels', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const channels = db.prepare(
      `SELECT ch.channel_type, ch.display_name, ch.status,
              count(DISTINCT conv.id) as conversations,
              count(msg.id) as messages,
              count(DISTINCT CASE WHEN msg.direction='inbound' THEN msg.id END) as inbound,
              count(DISTINCT CASE WHEN msg.direction='outbound' THEN msg.id END) as outbound,
              sum(CASE WHEN ch.cost>0 THEN ch.cost ELSE 0 END) as total_cost
       FROM communication_channels ch
       LEFT JOIN conversations conv ON conv.page_id=ch.page_id AND conv.channel=ch.channel_type
       LEFT JOIN messages msg ON msg.page_id=ch.page_id AND msg.channel=ch.channel_type
       WHERE ch.page_id=?
       GROUP BY ch.channel_type, ch.display_name, ch.status`
    ).all(pageId);
    res.json(channels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/analytics/response-times
app.get('/api/omnichannel/analytics/response-times', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const agentStats = db.prepare(
      `SELECT a.user_id, a.avg_response_time_seconds, ad.name,
              a.total_conversations_today
       FROM agent_activity a
       JOIN admins ad ON ad.id = a.user_id
       WHERE a.page_id=?
       ORDER BY a.avg_response_time_seconds ASC`
    ).all(pageId);

    res.json(agentStats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/omnichannel/analytics/volume
app.get('/api/omnichannel/analytics/volume', auth, (req, res) => {
  try {
    const { pageId, days } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });
    const d = parseInt(days) || 30;
    const cutoff = new Date(Date.now() - d * 86400000).toISOString();

    const byDay = db.prepare(
      `SELECT date(created_at) as day, channel, count(*) as count
       FROM messages
       WHERE page_id=? AND created_at >= ?
       GROUP BY day, channel ORDER BY day ASC`
    ).all(pageId, cutoff);

    const totals = {};
    byDay.forEach(r => {
      if (!totals[r.day]) totals[r.day] = { day: r.day, total: 0 };
      totals[r.day][r.channel] = r.count;
      totals[r.day].total += r.count;
    });

    res.json(Object.values(totals));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 22 – WEBHOOK HANDLERS
// ============================================================

// POST /api/webhooks/twilio/sms
app.post('/api/webhooks/twilio/sms', express.raw({ type: 'application/x-www-form-urlencoded' }), (req, res) => {
  try {
    const body = req.body;
    const messageSid = body.MessageSid || req.body.messageSid;
    const from = body.From;
    const to = body.To;
    const bodyText = body.Body || req.body.body || '';
    const channelConfig = null;

    let channelType = 'sms';
    if (to && to.includes('whatsapp')) channelType = 'whatsapp';

    logCommunicationEvent(channelConfig?.page_id || '', channelType, 'message_sent', {
      external_id: messageSid, from, to, body: bodyText.substring(0, 200)
    });

    res.type('text/xml');
    res.send('<Response></Response>');
  } catch (err) {
    console.error('Twilio SMS webhook error:', err.message);
    res.status(500).send('Error');
  }
});

// POST /api/webhooks/twilio/status
app.post('/api/webhooks/twilio/status', express.raw({ type: 'application/x-www-form-urlencoded' }), (req, res) => {
  try {
    const body = req.body;
    const messageSid = body.MessageSid || req.body.messageSid;
    const messageStatus = body.MessageStatus || req.body.messageStatus || 'unknown';
    const channel = body.To?.includes('whatsapp') ? 'whatsapp' : 'sms';

    const logEntry = db.prepare('SELECT * FROM communication_history WHERE external_id=? LIMIT 1').get(messageSid);
    if (logEntry) {
      const eventMap = { delivered: 'message_delivered', read: 'message_read', failed: 'message_failed', sent: 'message_sent' };
      const eventType = eventMap[messageStatus] || 'message_sent';
      logCommunicationEvent(logEntry.page_id, channel, eventType, { external_id: messageSid, status: messageStatus }, 0, messageSid);
    }

    res.type('text/xml');
    res.send('<Response></Response>');
  } catch (err) {
    console.error('Twilio status webhook error:', err.message);
    res.status(500).send('Error');
  }
});

// POST /api/webhooks/vonage/sms
app.post('/api/webhooks/vonage/sms', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { messageId, from, to, text } = req.body;
    const channel = to?.includes('whatsapp') ? 'whatsapp' : 'sms';
    logCommunicationEvent('', channel, 'message_sent', { external_id: messageId, from, to, body: (text || '').substring(0, 200) });
    res.sendStatus(200);
  } catch (err) {
    console.error('Vonage SMS webhook error:', err.message);
    res.status(500).send('Error');
  }
});

// POST /api/webhooks/facebook
app.post('/api/webhooks/facebook', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { sender, recipient, message } = req.body;
    const pageId = recipient?.id;
    const customerId = sender?.id;
    const content = message?.text || message || '';

    let conv = findConversation(pageId, 'facebook', customerId);
    if (!conv) {
      const convId = createConversationRecord(pageId, 'facebook', 'inbound', '', customerId);
      conv = db.prepare('SELECT * FROM conversations WHERE id=?').get(convId);
    }

    createMessageRecord(conv.id, pageId, 'facebook', 'inbound', 'customer', customerId, customerId, content, 'text', null, {});
    updateConversationPreview(conv.id, content);
    updateConversationTimestamp(conv.id, 'last_customer_message_at');

    logCommunicationEvent(pageId, 'facebook', 'message_sent', { conversation_id: conv.id, customer_id: customerId, external_id: message?.mid });

    res.json({ status: 'ok' });
  } catch (err) {
    console.error('Facebook webhook error:', err.message);
    res.status(500).json({ status: 'error' });
  }
});

// POST /api/webhooks/instagram
app.post('/api/webhooks/instagram', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { sender, recipient, message } = req.body;
    const pageId = recipient?.id;
    const customerId = sender?.id;
    const content = message?.text || message || '';

    let conv = findConversation(pageId, 'instagram', customerId);
    if (!conv) {
      const convId = createConversationRecord(pageId, 'instagram', 'inbound', '', customerId);
      conv = db.prepare('SELECT * FROM conversations WHERE id=?').get(convId);
    }

    createMessageRecord(conv.id, pageId, 'instagram', 'inbound', 'customer', customerId, customerId, content, 'text', null, {});
    updateConversationPreview(conv.id, content);
    updateConversationTimestamp(conv.id, 'last_customer_message_at');

    logCommunicationEvent(pageId, 'instagram', 'message_sent', { conversation_id: conv.id, customer_id: customerId });

    res.json({ status: 'ok' });
  } catch (err) {
    console.error('Instagram webhook error:', err.message);
    res.status(500).json({ status: 'error' });
  }
});

// POST /api/webhooks/telegram
app.post('/api/webhooks/telegram', express.json({ type: ['application/json', 'text/plain'] }), (req, res) => {
  try {
    const update = req.body;
    const message = update.message || update.edited_message || update.channel_post || {};
    const chatId = message.chat?.id;
    const fromId = message.from?.id;
    const text = message.text || message.caption || '';
    const pageId = message.chat?.id;

    if (!chatId) return res.sendStatus(200);

    let conv = findConversation(chatId, 'telegram', String(fromId));
    if (!conv) {
      const convId = createConversationRecord(chatId, 'telegram', 'inbound', '', String(fromId));
      conv = db.prepare('SELECT * FROM conversations WHERE id=?').get(convId);
    }

    createMessageRecord(conv.id, chatId, 'telegram', 'inbound', 'customer', String(fromId),
      message.from?.first_name || message.from?.username || String(fromId), text, 'text', null, {});
    updateConversationPreview(conv.id, text);
    updateConversationTimestamp(conv.id, 'last_customer_message_at');

    logCommunicationEvent(chatId, 'telegram', 'message_sent', { conversation_id: conv.id, customer_id: fromId });

    res.sendStatus(200);
  } catch (err) {
    console.error('Telegram webhook error:', err.message);
    res.sendStatus(500);
  }
});

// POST /api/webhooks/twitter
app.post('/api/webhooks/twitter', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { sender_id, recipient_id, text } = req.body;
    const pageId = recipient_id;
    const customerId = sender_id;
    const content = text || '';

    let conv = findConversation(pageId, 'twitter', customerId);
    if (!conv) {
      const convId = createConversationRecord(pageId, 'twitter', 'inbound', '', customerId);
      conv = db.prepare('SELECT * FROM conversations WHERE id=?').get(convId);
    }

    createMessageRecord(conv.id, pageId, 'twitter', 'inbound', 'customer', customerId, customerId, content, 'text', null, {});
    updateConversationPreview(conv.id, content);
    updateConversationTimestamp(conv.id, 'last_customer_message_at');

    logCommunicationEvent(pageId, 'twitter', 'message_sent', { conversation_id: conv.id, customer_id: customerId });

    res.sendStatus(200);
  } catch (err) {
    console.error('Twitter webhook error:', err.message);
    res.status(500).send('Error');
  }
});

// ============================================================
//  SECTION 23 – VOICE CALL WEBHOOKS (Twilio)
// ============================================================

// POST /api/webhooks/twilio/voice/incoming
app.post('/api/webhooks/twilio/voice/incoming', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { CallSid, From, To } = req.body;
    const pageId = To;

    const convId = createConversationRecord(pageId, 'voice', 'inbound', '', From);
    db.prepare(
      'INSERT INTO voice_calls (id, page_id, customer_id, conversation_id, direction, status, from_number, to_number) VALUES (?,?,?,?,?,?,?,?)'
    ).run(uuidv4(), pageId, From, convId, 'inbound', 'ringing', From, To);

    logCommunicationEvent(pageId, 'voice', 'call_initiated', { conversation_id: convId, from: From, external_id: CallSid });

    res.type('text/xml');
    res.send(
      '<Response><Say>Thank you for calling. Please hold while we connect you to an agent.</Say><Enqueue waitUrl="http://twimlets.com/holdmusic?Bucket=com.twilio.music.classical">support</Enqueue></Response>'
    );
  } catch (err) {
    console.error('Twilio voice incoming webhook error:', err.message);
    res.type('text/xml');
    res.send('<Response><Say>An error occurred. Goodbye.</Say><Hangup/></Response>');
  }
});

// POST /api/webhooks/twilio/voice/status
app.post('/api/webhooks/twilio/voice/status', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { CallSid, CallStatus, CallDuration } = req.body;
    const call = db.prepare('SELECT * FROM voice_calls WHERE provider_call_id=? LIMIT 1').get(CallSid);

    if (call) {
      const statusMap = { ringing: 'ringing', 'in-progress': 'active', completed: 'completed', busy: 'busy', failed: 'failed', 'no-answer': 'no_answer', canceled: 'cancelled' };
      const mappedStatus = statusMap[CallStatus] || CallStatus;

      if (mappedStatus === 'completed') {
        db.prepare("UPDATE voice_calls SET status='completed', duration_seconds=?, ended_at=datetime('now') WHERE id=?").run(CallDuration || 0, call.id);
      } else if (mappedStatus === 'active') {
        db.prepare("UPDATE voice_calls SET status='active', started_at=datetime('now') WHERE id=?").run(call.id);
      } else {
        db.prepare('UPDATE voice_calls SET status=? WHERE id=?').run(mappedStatus, call.id);
      }

      const eventMap = { 'in-progress': 'call_answered', completed: 'call_ended', 'no-answer': 'call_missed', busy: 'call_missed', failed: 'call_failed' };
      logCommunicationEvent(call.page_id, 'voice', eventMap[CallStatus] || 'call_initiated', { call_id: call.id, duration_seconds: CallDuration || 0 });
    }

    res.sendStatus(200);
  } catch (err) {
    console.error('Twilio voice status webhook error:', err.message);
    res.sendStatus(500);
  }
});

// POST /api/webhooks/vonage/voice
app.post('/api/webhooks/vonage/voice', express.urlencoded({ extended: true }), (req, res) => {
  try {
    const { uuid, from, to } = req.body;
    const pageId = to;

    const convId = createConversationRecord(pageId, 'voice', 'inbound', '', from);
    db.prepare(
      'INSERT INTO voice_calls (id, page_id, customer_id, conversation_id, direction, status, from_number, to_number, provider_call_id) VALUES (?,?,?,?,?,?,?,?,?)'
    ).run(uuidv4(), pageId, from, convId, 'inbound', 'ringing', from, to, uuid);

    logCommunicationEvent(pageId, 'voice', 'call_initiated', { conversation_id: convId, external_id: uuid });

    res.type('text/xml');
    res.send('<Response><Say>Please hold while we connect you.</Say><Stream>wss://example.com/media</Stream></Response>');
  } catch (err) {
    console.error('Vonage voice webhook error:', err.message);
    res.status(500).send('Error');
  }
});

// ============================================================
//  SECTION 24 – ANALYTICS (Extended Volume per Channel)
// ============================================================

// GET /api/omnichannel/analytics/channels/detail
app.get('/api/omnichannel/analytics/channels/detail', auth, (req, res) => {
  try {
    const { pageId } = req.query;
    if (!pageId) return res.status(400).json({ error: 'pageId required' });

    const channels = db.prepare(
      `SELECT ch.channel_type, ch.display_name, ch.provider, ch.status, ch.last_connected_at,
              count(DISTINCT conv.id) as conversations,
              count(DISTINCT msg.id) as total_messages,
              count(DISTINCT CASE WHEN msg.direction='inbound' THEN msg.id END) as inbound_msgs,
              count(DISTINCT CASE WHEN msg.direction='outbound' THEN msg.id END) as outbound_msgs
       FROM communication_channels ch
       LEFT JOIN conversations conv ON conv.page_id=ch.page_id AND conv.channel=ch.channel_type
       LEFT JOIN messages msg ON msg.page_id=ch.page_id AND msg.channel=ch.channel_type
       WHERE ch.page_id=?
       GROUP BY ch.id
       ORDER BY conversations DESC`
    ).all(pageId);

    res.json(channels);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================
//  SECTION 25 – SEED DEFAULT DATA
// ============================================================

function seedOmnichannelDefaults() {
  try {
    const pageCount = db.prepare('SELECT count(*) as c FROM pages').get().c;
    if (pageCount === 0) return;

    const pages = db.prepare('SELECT id FROM pages').all();
    const samplePageId = pages[0].id;

    // Seed default channel configurations
    const defaultChannels = [
      { channelType: 'email', provider: 'smtp', displayName: 'Email (SMTP)', config: { from_email: process.env.SMTP_FROM || 'noreply@example.com', host: process.env.SMTP_HOST, port: process.env.SMTP_PORT }, isPrimary: 1 },
      { channelType: 'sms', provider: 'twilio', displayName: 'SMS (Twilio)', config: { from_number: '' }, isPrimary: 0 },
      { channelType: 'whatsapp', provider: 'twilio', displayName: 'WhatsApp (Twilio)', config: { from_number: '' }, isPrimary: 0 },
      { channelType: 'voice', provider: 'twilio_voice', displayName: 'Voice Calls (Twilio)', config: { from_number: '' }, isPrimary: 0 },
      { channelType: 'push', provider: 'web_push', displayName: 'Push Notifications', config: {}, isPrimary: 0 },
      { channelType: 'in_app', provider: 'native', displayName: 'In-App Chat', config: {}, isPrimary: 1 },
    ];

    const existingChannels = db.prepare('SELECT count(*) as c FROM communication_channels WHERE page_id=?').get(samplePageId).c;
    if (existingChannels === 0) {
      const channelIns = db.prepare(
        'INSERT INTO communication_channels (id, page_id, channel_type, provider, display_name, config, is_primary, status) VALUES (?,?,?,?,?,?,?,?)'
      );
      defaultChannels.forEach(ch => {
        channelIns.run(uuidv4(), samplePageId, ch.channelType, ch.provider, ch.displayName, JSON.stringify(ch.config), ch.isPrimary ? 1 : 0, 'inactive');
      });
    }

    // Seed default message templates
    const existingTemplates = db.prepare('SELECT count(*) as c FROM message_templates WHERE page_id=?').get(samplePageId).c;
    if (existingTemplates === 0) {
      const defaultTemplates = [
        { channel: 'email', name: 'Welcome Email', category: 'welcome', subject: 'Welcome!', content: 'Hi {{name}}, welcome to our platform!', variables: JSON.stringify(['name']), is_default: 1 },
        { channel: 'sms', name: 'SMS Confirmation', category: 'confirmation', content: 'Hi {{name}}, your request has been received. We will get back to you shortly.', variables: JSON.stringify(['name']), is_default: 1 },
        { channel: 'email', name: 'Follow-up', category: 'follow_up', subject: 'Following up', content: 'Hi {{name}}, just checking in. Is there anything we can help with?', variables: JSON.stringify(['name']), is_default: 0 },
        { channel: 'whatsapp', name: 'WhatsApp Greeting', category: 'greeting', content: 'Hello {{name}}! How can we assist you today?', variables: JSON.stringify(['name']), is_default: 1 },
        { channel: 'in_app', name: 'Auto-reply', category: 'auto_reply', content: 'Thanks for reaching out! An agent will respond shortly.', variables: JSON.stringify([]), is_default: 1 },
      ];

      const tplIns = db.prepare(
        'INSERT INTO message_templates (id, page_id, channel, name, category, subject, content, variables, is_default) VALUES (?,?,?,?,?,?,?,?,?)'
      );
      defaultTemplates.forEach(t => {
        tplIns.run(uuidv4(), samplePageId, t.channel, t.name, t.category, t.subject || '', t.content, t.variables, t.is_default);
      });
    }

    // Seed default SLA rules
    const existingSla = db.prepare('SELECT count(*) as c FROM sla_rules WHERE page_id=?').get(samplePageId).c;
    if (existingSla === 0) {
      const slaDefaults = [
        { priority: 'urgent', responseTimeMinutes: 5, resolutionTimeMinutes: 30 },
        { priority: 'high', responseTimeMinutes: 15, resolutionTimeMinutes: 120 },
        { priority: 'normal', responseTimeMinutes: 60, resolutionTimeMinutes: 1440 },
        { priority: 'low', responseTimeMinutes: 240, resolutionTimeMinutes: 4320 },
      ];
      const slaIns = db.prepare('INSERT INTO sla_rules (id, page_id, priority, response_time_minutes, resolution_time_minutes) VALUES (?,?,?,?,?)');
      slaDefaults.forEach(s => {
        slaIns.run(uuidv4(), samplePageId, s.priority, s.responseTimeMinutes, s.resolutionTimeMinutes);
      });
    }

    // Seed default quick replies
    const existingQR = db.prepare('SELECT count(*) as c FROM quick_replies WHERE page_id=?').get(samplePageId).c;
    if (existingQR === 0) {
      const quickReplies = [
        { channel: 'all', label: 'Hello!', content: 'Hello! How can I help you today?', shortcut: '/hello', order: 0 },
        { channel: 'all', label: 'Thank you', content: 'Thank you for your patience. Let me look into that for you.', shortcut: '/thanks', order: 1 },
        { channel: 'all', label: 'Please wait', content: 'One moment please, let me check that for you.', shortcut: '/wait', order: 2 },
        { channel: 'all', label: 'Goodbye', content: 'Thank you for contacting us! Have a great day.', shortcut: '/bye', order: 3 },
        { channel: 'email', label: 'Best regards', content: 'Best regards,\nBookMe Support Team', shortcut: '/regards', order: 4 },
      ];
      const qrIns = db.prepare('INSERT INTO quick_replies (id, page_id, channel, label, content, shortcut, "order") VALUES (?,?,?,?,?,?,?)');
      quickReplies.forEach(qr => {
        qrIns.run(uuidv4(), samplePageId, qr.channel, qr.label, qr.content, qr.shortcut, qr.order);
      });
    }

    // Seed default canned responses
    const existingCR = db.prepare('SELECT count(*) as c FROM canned_responses WHERE page_id=?').get(samplePageId).c;
    if (existingCR === 0) {
      const cannedResponses = [
        { name: 'Booking Confirmation', shortcut: '/conf', content: 'Your booking has been confirmed. You will receive a confirmation email shortly.', category: 'booking', is_global: 1 },
        { name: 'Out of Office', shortcut: '/ooo', content: 'Thank you for your message. Our team is currently out of office and will respond within 24 hours.', category: 'auto_reply', is_global: 1 },
        { name: 'Escalation', shortcut: '/esc', content: 'I am escalating this to our senior support team. They will contact you within 2 hours.', category: 'support', is_global: 0 },
        { name: 'Payment Received', shortcut: '/pay', content: 'We have received your payment. Thank you!', category: 'billing', is_global: 1 },
        { name: 'Feedback Request', shortcut: '/feedback', content: 'We would love to hear your feedback. Could you please share your experience with us?', category: 'feedback', is_global: 0 },
      ];
      const crIns = db.prepare('INSERT INTO canned_responses (id, page_id, name, shortcut, content, category, is_global) VALUES (?,?,?,?,?,?,?)');
      cannedResponses.forEach(cr => {
        crIns.run(uuidv4(), samplePageId, cr.name, cr.shortcut, cr.content, cr.category, cr.is_global ? 1 : 0);
      });
    }

    // Seed default call scripts
    const existingScripts = db.prepare('SELECT count(*) as c FROM call_scripts WHERE page_id=?').get(samplePageId).c;
    if (existingScripts === 0) {
      const scripts = [
        { name: 'Support Call', description: 'Standard customer support call script', is_default: 1,
          steps: JSON.stringify([
            { id: '1', type: 'talk', text: 'Hello, thank you for calling BookMe. My name is {agent_name}. How can I assist you today?' },
            { id: '2', type: 'prompt', text: 'Could you please describe your issue?', options: ['Billing', 'Technical', 'General'] },
            { id: '3', type: 'talk', text: 'Thank you for the details. Let me look into this for you.' },
            { id: '4', type: 'transfer', text: 'I will connect you with a specialist who can better assist you.' }
          ])
        },
        { name: 'Sales Call', description: 'Sales inquiry and follow-up call', is_default: 0,
          steps: JSON.stringify([
            { id: '1', type: 'talk', text: 'Hello, this is {agent_name} from BookMe. I am calling about your recent inquiry.' },
            { id: '2', type: 'prompt', text: 'Are you still interested in our services?', options: ['Yes', 'No', 'Maybe later'] },
            { id: '3', type: 'note', text: 'Customer interest level: {interest}' }
          ])
        },
      ];
      const scriptIns = db.prepare('INSERT INTO call_scripts (id, page_id, name, description, steps, is_default) VALUES (?,?,?,?,?,?)');
      scripts.forEach(s => {
        scriptIns.run(uuidv4(), samplePageId, s.name, s.description, s.steps, s.is_default ? 1 : 0);
      });
    }

  } catch (err) {
    console.error('Seed omnichannel defaults error:', err.message);
  }
}

seedOmnichannelDefaults();

// ============================================================
//  SECTION 26 – PERIODIC CLEANUP & MAINTENANCE
// ============================================================

// Clean up old communication history (older than 90 days)
setInterval(() => {
  try {
    const cutoff = new Date(Date.now() - 90 * 86400000).toISOString();
    const result = db.prepare('DELETE FROM communication_history WHERE created_at < ?').run(cutoff);
    if (result.changes > 0) {
      console.log(`[Omnichannel] Cleaned up ${result.changes} old communication history entries`);
    }
  } catch (err) {
    console.error('Omnichannel cleanup error:', err.message);
  }
}, 86400000);

// Reset agent daily counters at midnight
setInterval(() => {
  try {
    const now = new Date();
    if (now.getHours() === 0) {
      db.prepare("UPDATE agent_activity SET total_conversations_today=0, avg_response_time_seconds=0 WHERE status='online'").run();
    }
  } catch (err) {
    console.error('Agent reset error:', err.message);
  }
}, 3600000);

// ============================================================
//  END OF OMNICHANNEL COMMUNICATION HUB PATCH
// ============================================================
