// ============================================================
//  BOOKME-LANDING BACKEND  –  Omnichannel Communication Engine
//  Unified messaging across: Email, SMS, WhatsApp, Push,
//  Voice Calls, In-App Chat, Social DMs
//
//  Features:
//    1.  Unified inbox across all channels
//    2.  Conversation history merged per contact
//    3.  Contact mapping across channels
//    4.  Channel preference per contact
//    5.  Message templates per channel (9 presets)
//    6.  Automation rules with channel sequencing
//    7.  Broadcast campaigns with scheduling
//    8.  Voice call management + IVR
//    9.  Push notification delivery + tracking
//   10.  Quick replies per channel
//   11.  Helper functions: smart channel selection, lead scoring,
//        intent detection, template rendering, frequency capping
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ============================================================
//  DATABASE SCHEMA
// ============================================================
function schema() {
  return `
-- ── 1. Omnichannel Messages ──────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_messages (
  id                  TEXT PRIMARY KEY,
  contact_id          TEXT,
  customer_id         TEXT,
  channel             TEXT NOT NULL CHECK(channel IN ('email','sms','whatsapp','push','voice','in_app','social_dm')),
  direction           TEXT NOT NULL CHECK(direction IN ('inbound','outbound')),
  status              TEXT DEFAULT 'pending' CHECK(status IN ('pending','sent','delivered','read','failed','bounced','replied')),
  from_address        TEXT DEFAULT '',
  to_address          TEXT DEFAULT '',
  subject             TEXT DEFAULT '',
  body_text           TEXT NOT NULL,
  body_html           TEXT DEFAULT '',
  attachments         TEXT DEFAULT '[]',
  thread_id           TEXT,
  in_reply_to         TEXT,
  conversation_id     TEXT,
  campaign_id         TEXT,
  template_id         TEXT,
  provider            TEXT DEFAULT '',
  provider_message_id TEXT DEFAULT '',
  error_message       TEXT DEFAULT '',
  metadata            TEXT DEFAULT '{}',
  industry_key        TEXT DEFAULT '',
  page_id             TEXT,
  user_id             TEXT,
  read_at             TEXT,
  delivered_at        TEXT,
  sent_at             TEXT,
  created_at          TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_msg_channel     ON omnichannel_messages(channel);
CREATE INDEX IF NOT EXISTS idx_oc_msg_thread      ON omnichannel_messages(thread_id);
CREATE INDEX IF NOT EXISTS idx_oc_msg_contact     ON omnichannel_messages(contact_id);
CREATE INDEX IF NOT EXISTS idx_oc_msg_conversation ON omnichannel_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_oc_msg_created     ON omnichannel_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_oc_msg_status      ON omnichannel_messages(status);

-- ── 2. Omnichannel Threads ───────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_threads (
  id                   TEXT PRIMARY KEY,
  contact_id           TEXT,
  customer_id          TEXT,
  subject              TEXT DEFAULT '',
  channel              TEXT DEFAULT '',
  channels_used        TEXT DEFAULT '[]',
  message_count        INTEGER DEFAULT 0,
  last_message_at      TEXT,
  last_message_preview TEXT DEFAULT '',
  unread_count         INTEGER DEFAULT 0,
  status               TEXT DEFAULT 'open' CHECK(status IN ('open','pending','resolved','closed','snoozed')),
  priority             TEXT DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
  assigned_to          TEXT,
  tags                 TEXT DEFAULT '[]',
  snoozed_until        TEXT,
  industry_key         TEXT DEFAULT '',
  page_id              TEXT,
  created_at           TEXT DEFAULT (datetime('now')),
  updated_at           TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_thread_status   ON omnichannel_threads(status);
CREATE INDEX IF NOT EXISTS idx_oc_thread_contact  ON omnichannel_threads(contact_id);
CREATE INDEX IF NOT EXISTS idx_oc_thread_page     ON omnichannel_threads(page_id);
CREATE INDEX IF NOT EXISTS idx_oc_thread_priority ON omnichannel_threads(priority);

-- ── 3. Contact Preferences ───────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_contact_preferences (
  id                   TEXT PRIMARY KEY,
  contact_id           TEXT NOT NULL UNIQUE,
  email_enabled        INTEGER DEFAULT 1,
  sms_enabled          INTEGER DEFAULT 1,
  whatsapp_enabled     INTEGER DEFAULT 1,
  push_enabled         INTEGER DEFAULT 1,
  voice_enabled        INTEGER DEFAULT 0,
  preferred_channel    TEXT DEFAULT 'email',
  preferred_time_start TEXT DEFAULT '09:00',
  preferred_time_end   TEXT DEFAULT '21:00',
  preferred_days       TEXT DEFAULT '[]',
  timezone             TEXT DEFAULT 'Asia/Kolkata',
  language             TEXT DEFAULT 'en',
  do_not_disturb       INTEGER DEFAULT 0,
  unsubscribe_all      INTEGER DEFAULT 0,
  frequency_cap_daily  INTEGER DEFAULT 5,
  frequency_cap_weekly INTEGER DEFAULT 20,
  quiet_hours          TEXT DEFAULT '{}',
  industry_key         TEXT DEFAULT '',
  updated_at           TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_prefs_contact ON omnichannel_contact_preferences(contact_id);

-- ── 4. Message Templates ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_templates (
  id               TEXT PRIMARY KEY,
  template_name    TEXT NOT NULL,
  template_key     TEXT,
  channel          TEXT NOT NULL CHECK(channel IN ('email','sms','whatsapp','push','voice','in_app','social_dm')),
  language         TEXT DEFAULT 'en',
  subject          TEXT DEFAULT '',
  body_text        TEXT NOT NULL,
  body_html        TEXT DEFAULT '',
  variables        TEXT DEFAULT '[]',
  attachments      TEXT DEFAULT '[]',
  category         TEXT DEFAULT 'transactional',
  industry_key     TEXT DEFAULT '',
  active           INTEGER DEFAULT 1,
  approved         INTEGER DEFAULT 1,
  usage_count      INTEGER DEFAULT 0,
  open_rate        REAL DEFAULT 0,
  click_rate       REAL DEFAULT 0,
  reply_rate       REAL DEFAULT 0,
  created_at       TEXT DEFAULT (datetime('now')),
  updated_at       TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_tpl_channel  ON omnichannel_templates(channel);
CREATE INDEX IF NOT EXISTS idx_oc_tpl_active   ON omnichannel_templates(active);
CREATE INDEX IF NOT EXISTS idx_oc_tpl_category ON omnichannel_templates(category);

-- ── 5. Broadcasts ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_broadcasts (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT,
  user_id             TEXT,
  campaign_name       TEXT NOT NULL,
  channels            TEXT DEFAULT '[]',
  audience_filter     TEXT DEFAULT '{}',
  contact_count       INTEGER DEFAULT 0,
  message_template_id TEXT,
  custom_message      TEXT DEFAULT '',
  scheduled_at        TEXT,
  sent_at             TEXT,
  status              TEXT DEFAULT 'draft' CHECK(status IN ('draft','scheduled','sending','sent','paused','failed')),
  sent_count          INTEGER DEFAULT 0,
  delivered_count     INTEGER DEFAULT 0,
  read_count          INTEGER DEFAULT 0,
  click_count         INTEGER DEFAULT 0,
  reply_count         INTEGER DEFAULT 0,
  conversion_count    INTEGER DEFAULT 0,
  industry_key        TEXT DEFAULT '',
  created_at          TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_broadcast_status ON omnichannel_broadcasts(status);
CREATE INDEX IF NOT EXISTS idx_oc_broadcast_page   ON omnichannel_broadcasts(page_id);

-- ── 6. Automations ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_automations (
  id                   TEXT PRIMARY KEY,
  page_id              TEXT,
  name                 TEXT NOT NULL,
  description          TEXT DEFAULT '',
  trigger_event        TEXT NOT NULL,
  trigger_conditions   TEXT DEFAULT '{}',
  channel_sequence     TEXT DEFAULT '[]',
  delay_minutes        INTEGER DEFAULT 0,
  active               INTEGER DEFAULT 1,
  run_count            INTEGER DEFAULT 0,
  last_run_at          TEXT,
  industry_key         TEXT DEFAULT '',
  created_at           TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_auto_active ON omnichannel_automations(active);
CREATE INDEX IF NOT EXISTS idx_oc_auto_page   ON omnichannel_automations(page_id);

-- ── 7. Inbox Assignments ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_inbox_assignments (
  id          TEXT PRIMARY KEY,
  thread_id   TEXT NOT NULL,
  assigned_to TEXT NOT NULL,
  assigned_by TEXT,
  assigned_at TEXT DEFAULT (datetime('now')),
  status      TEXT DEFAULT 'assigned'
);

CREATE INDEX IF NOT EXISTS idx_oc_inbox_thread ON omnichannel_inbox_assignments(thread_id);
CREATE INDEX IF NOT EXISTS idx_oc_inbox_user   ON omnichannel_inbox_assignments(assigned_to);

-- ── 8. Quick Replies ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_quick_replies (
  id           TEXT PRIMARY KEY,
  page_id      TEXT,
  user_id      TEXT,
  shortcut     TEXT NOT NULL,
  message      TEXT NOT NULL,
  channel      TEXT DEFAULT 'all',
  usage_count  INTEGER DEFAULT 0,
  created_at   TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_qr_channel ON omnichannel_quick_replies(channel);
CREATE INDEX IF NOT EXISTS idx_oc_qr_page    ON omnichannel_quick_replies(page_id);

-- ── 9. Voice Calls ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_voice_calls (
  id                TEXT PRIMARY KEY,
  contact_id        TEXT,
  customer_id       TEXT,
  call_direction    TEXT NOT NULL CHECK(call_direction IN ('inbound','outbound')),
  call_status       TEXT DEFAULT 'initiated',
  from_number       TEXT DEFAULT '',
  to_number         TEXT DEFAULT '',
  duration_seconds  INTEGER DEFAULT 0,
  recording_url     TEXT DEFAULT '',
  transcript        TEXT DEFAULT '',
  sentiment_score   REAL DEFAULT 0,
  agent_id          TEXT,
  ivr_path          TEXT DEFAULT '[]',
  notes             TEXT DEFAULT '',
  industry_key      TEXT DEFAULT '',
  created_at        TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_voice_contact  ON omnichannel_voice_calls(contact_id);
CREATE INDEX IF NOT EXISTS idx_oc_voice_agent    ON omnichannel_voice_calls(agent_id);
CREATE INDEX IF NOT EXISTS idx_oc_voice_created  ON omnichannel_voice_calls(created_at);

-- ── 10. Push Notifications ───────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_push_notifications (
  id           TEXT PRIMARY KEY,
  contact_id   TEXT,
  customer_id  TEXT,
  device_token TEXT,
  platform     TEXT DEFAULT 'web' CHECK(platform IN ('web','android','ios')),
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  icon         TEXT DEFAULT '',
  image_url    TEXT DEFAULT '',
  action_url   TEXT DEFAULT '',
  status       TEXT DEFAULT 'pending',
  sent_at      TEXT,
  read_at      TEXT,
  clicked_at   TEXT,
  metadata     TEXT DEFAULT '{}',
  industry_key TEXT DEFAULT '',
  created_at   TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_push_contact ON omnichannel_push_notifications(contact_id);
CREATE INDEX IF NOT EXISTS idx_oc_push_token   ON omnichannel_push_notifications(device_token);
CREATE INDEX IF NOT EXISTS idx_oc_push_status  ON omnichannel_push_notifications(status);

-- ── 11. Contact Mapping ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS omnichannel_contact_mapping (
  id                   TEXT PRIMARY KEY,
  primary_contact_id   TEXT NOT NULL,
  channel              TEXT NOT NULL CHECK(channel IN ('email','sms','whatsapp','push','voice','in_app','social_dm')),
  channel_contact_id   TEXT NOT NULL,
  channel_username     TEXT DEFAULT '',
  channel_metadata     TEXT DEFAULT '{}',
  verified             INTEGER DEFAULT 0,
  last_active_at       TEXT,
  created_at           TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_oc_cmap_primary ON omnichannel_contact_mapping(primary_contact_id);
CREATE INDEX IF NOT EXISTS idx_oc_cmap_channel ON omnichannel_contact_mapping(channel);
`;
}

// ============================================================
//  SEED DATA
// ============================================================
function seed(db) {
  function uid(prefix) { return prefix + '-' + uuidv4().slice(0, 8); }

  function ins(table, obj) {
    const keys = Object.keys(obj);
    const vals = Object.values(obj);
    const ph = keys.map(() => '?').join(',');
    try {
      db.prepare(`INSERT OR IGNORE INTO ${table} (${keys.join(',')}) VALUES (${ph})`).run(...vals);
    } catch (_) { /* skip */ }
  }

  const templates = [
    // Email templates
    { template_name: 'Welcome Email', template_key: 'welcome_email', channel: 'email', category: 'transactional', subject: 'Welcome to {{business_name}}!', body_text: 'Hi {{first_name}},\n\nWelcome to {{business_name}}! We are thrilled to have you on board.\n\nHere is what you can do next:\n- Complete your profile\n- Explore our services\n- Book your first appointment\n\nIf you have any questions, feel free to reply to this email.\n\nBest regards,\nThe {{business_name}} Team', body_html: '<h2>Welcome to {{business_name}}!</h2><p>Hi {{first_name}},</p><p>We are thrilled to have you on board.</p>' },
    { template_name: 'Order Confirmation', template_key: 'order_confirmation', channel: 'email', category: 'transactional', subject: 'Order Confirmation #{{order_id}}', body_text: 'Hi {{first_name}},\n\nYour order #{{order_id}} has been confirmed!\n\nItems: {{items}}\nTotal: {{amount}}\nDelivery: {{delivery_date}}\n\nTrack your order here: {{tracking_url}}', body_html: '<h2>Order Confirmed!</h2><p>Order #{{order_id}} - {{amount}}</p>' },
    { template_name: 'Booking Confirmation', template_key: 'booking_confirmation', channel: 'email', category: 'transactional', subject: 'Booking Confirmed: {{service_name}} on {{booking_date}}', body_text: 'Hi {{first_name}},\n\nYour booking is confirmed!\n\nService: {{service_name}}\nDate: {{booking_date}}\nTime: {{booking_time}}\nLocation: {{location}}\n\nConfirmation #: {{booking_id}}', body_html: '<h2>Booking Confirmed</h2><p>{{service_name}} on {{booking_date}} at {{booking_time}}</p>' },
    { template_name: 'Password Reset', template_key: 'password_reset', channel: 'email', category: 'transactional', subject: 'Reset Your Password', body_text: 'Hi {{first_name}},\n\nClick the link below to reset your password:\n\n{{reset_link}}\n\nThis link expires in 24 hours. If you did not request this, please ignore this email.', body_html: '<h2>Password Reset</h2><p><a href="{{reset_link}}">Click here to reset your password</a></p>' },
    { template_name: 'Lead Nurturing', template_key: 'lead_nurturing', channel: 'email', category: 'marketing', subject: '{{first_name}}, here is something special for you', body_text: 'Hi {{first_name}},\n\nWe noticed you showed interest in our services. Here are some resources that might help:\n\n- {{resource_1}}\n- {{resource_2}}\n\nWould you like to schedule a quick call? {{cal_link}}', body_html: '<h2>Thanks for your interest!</h2><p>Here are some resources for you.</p>' },
    { template_name: 'Re-engagement', template_key: 're_engagement', channel: 'email', category: 'marketing', subject: 'We miss you, {{first_name}}!', body_text: 'Hi {{first_name}},\n\nIt has been a while since we last connected. We have new offerings that might interest you:\n\n{{new_offering}}\n\nCome back and enjoy an exclusive discount: {{discount_code}}', body_html: '<h2>We miss you!</h2><p>Here is an exclusive offer just for you.</p>' },
    { template_name: 'Birthday Wishes', template_key: 'birthday_wishes', channel: 'email', category: 'transactional', subject: 'Happy Birthday, {{first_name}}!', body_text: 'Hi {{first_name}},\n\nHappy Birthday! We have a special gift for you: {{birthday_offer}}\n\nEnjoy your special day!\n\nTeam {{business_name}}', body_html: '<h2>Happy Birthday, {{first_name}}!</h2><p>Here is your gift: {{birthday_offer}}</p>' },
    { template_name: 'Festival Greetings', template_key: 'festival_greetings', channel: 'email', category: 'marketing', subject: 'Happy {{festival_name}}!', body_text: 'Hi {{first_name}},\n\nWishing you a joyous {{festival_name}}!\n\nMay this festive season bring you happiness, prosperity, and good health.\n\nSpecial offer: {{festival_discount}}\n\nTeam {{business_name}}', body_html: '<h2>Happy {{festival_name}}!</h2><p>Wishing you joy and prosperity.</p>' },
    { template_name: 'Feedback Request', template_key: 'feedback_request', channel: 'email', category: 'transactional', subject: 'How was your experience with us?', body_text: 'Hi {{first_name}},\n\nWe hope you enjoyed {{service_name}}! We would love to hear your feedback.\n\nPlease take 2 minutes to share your experience: {{feedback_link}}\n\nThank you for your time!\n\nTeam {{business_name}}', body_html: '<h2>How was your experience?</h2><p><a href="{{feedback_link}}">Share your feedback</a></p>' },

    // SMS templates
    { template_name: 'SMS Welcome', template_key: 'sms_welcome', channel: 'sms', category: 'transactional', subject: '', body_text: 'Hi {{first_name}}, welcome to {{business_name}}! Reply STOP to unsubscribe.', body_html: '' },
    { template_name: 'SMS Booking Confirm', template_key: 'sms_booking_confirm', channel: 'sms', category: 'transactional', subject: '', body_text: '{{first_name}}, your booking for {{service_name}} on {{booking_date}} at {{booking_time}} is confirmed. Booking ID: {{booking_id}}', body_html: '' },
    { template_name: 'SMS Reminder', template_key: 'sms_reminder', channel: 'sms', category: 'transactional', subject: '', body_text: 'Reminder: {{service_name}} appointment tomorrow at {{booking_time}}. Reply C to confirm or R to reschedule.', body_html: '' },
    { template_name: 'SMS OTP', template_key: 'sms_otp', channel: 'sms', category: 'transactional', subject: '', body_text: 'Your verification code is {{otp_code}}. Valid for 10 minutes. Do not share this code.', body_html: '' },

    // WhatsApp templates
    { template_name: 'WA Booking Confirm', template_key: 'wa_booking_confirm', channel: 'whatsapp', category: 'transactional', subject: '', body_text: 'Hello {{first_name}}! Your booking for {{service_name}} on {{booking_date}} at {{booking_time}} is confirmed. Booking ID: {{booking_id}}. Need to reschedule? Reply here.', body_html: '' },
    { template_name: 'WA Support Greeting', template_key: 'wa_support_greeting', channel: 'whatsapp', category: 'support', subject: '', body_text: 'Hi {{first_name}}! Thanks for reaching out to {{business_name}}. How can I help you today?', body_html: '' },

    // Push notification templates
    { template_name: 'Push Booking Reminder', template_key: 'push_booking_reminder', channel: 'push', category: 'transactional', subject: 'Appointment Reminder', body_text: 'Your {{service_name}} appointment is in 1 hour at {{booking_time}}.', body_html: '' },
    { template_name: 'Push New Message', template_key: 'push_new_message', channel: 'push', category: 'notification', subject: 'New Message', body_text: 'You have a new message from {{sender_name}}.', body_html: '' },
    { template_name: 'Push Offer Alert', template_key: 'push_offer_alert', channel: 'push', category: 'marketing', subject: 'Special Offer', body_text: 'Exclusive {{discount}}% off just for you! Use code {{promo_code}}.', body_html: '' },

    // In-app chat templates
    { template_name: 'In-App Welcome', template_key: 'inapp_welcome', channel: 'in_app', category: 'support', subject: '', body_text: 'Hi {{first_name}}! Welcome to {{business_name}} support. How can I help you today?', body_html: '<p>Hi {{first_name}}! Welcome to <strong>{{business_name}}</strong> support.</p>' },
    { template_name: 'In-App Away Message', template_key: 'inapp_away', channel: 'in_app', category: 'support', subject: '', body_text: 'Thanks for your message! Our team will get back to you within {{response_time}} hours.', body_html: '' },

    // Voice call templates
    { template_name: 'Voice Welcome IVR', template_key: 'voice_welcome', channel: 'voice', category: 'ivr', subject: '', body_text: 'Thank you for calling {{business_name}}. Press 1 for bookings, 2 for support, 3 for inquiries, or 0 to speak with an agent.', body_html: '' },
    { template_name: 'Voice Appointment Reminder', template_key: 'voice_reminder', channel: 'voice', category: 'notification', subject: '', body_text: 'Hello {{first_name}}, this is a reminder about your {{service_name}} appointment scheduled for {{booking_date}} at {{booking_time}}. Press 1 to confirm, 2 to reschedule.', body_html: '' },

    // Social DM templates
    { template_name: 'Social Auto-Reply', template_key: 'social_auto_reply', channel: 'social_dm', category: 'support', subject: '', body_text: 'Hi {{first_name}}! Thanks for reaching out. A team member will respond to you shortly. For urgent queries, contact us at {{support_email}}.', body_html: '' },
    { template_name: 'Social Thank You', template_key: 'social_thank_you', channel: 'social_dm', category: 'transactional', subject: '', body_text: 'Thank you for your message, {{first_name}}! We appreciate your interest in {{business_name}}. How else can we help?', body_html: '' },
  ];

  for (const t of templates) {
    const template = {
      id: uid('tmpl'),
      template_name: t.template_name,
      template_key: t.template_key,
      channel: t.channel,
      language: 'en',
      subject: t.subject || '',
      body_text: t.body_text,
      body_html: t.body_html,
      variables: JSON.stringify(['first_name', 'last_name', 'business_name', 'service_name', 'booking_date', 'booking_time', 'booking_id', 'order_id', 'amount', 'items', 'delivery_date', 'tracking_url', 'reset_link', 'otp_code', 'discount_code', 'promo_code', 'resource_1', 'resource_2', 'new_offering', 'discount', 'feedback_link', 'sender_name', 'response_time', 'support_email', 'location', 'cal_link', 'birthday_offer', 'festival_name', 'festival_discount']),
      attachments: '[]',
      category: t.category,
      industry_key: '',
      active: 1,
      approved: 1,
      usage_count: 0,
      open_rate: 0,
      click_rate: 0,
      reply_rate: 0,
    };
    ins('omnichannel_templates', template);
  }

  // Default contact preferences
  ins('omnichannel_contact_preferences', {
    id: uid('pref'),
    contact_id: 'default-contact',
    email_enabled: 1, sms_enabled: 1, whatsapp_enabled: 1,
    push_enabled: 1, voice_enabled: 0, preferred_channel: 'email',
    preferred_time_start: '09:00', preferred_time_end: '21:00',
    preferred_days: JSON.stringify([1,2,3,4,5]), timezone: 'Asia/Kolkata',
    language: 'en', do_not_disturb: 0, unsubscribe_all: 0,
    frequency_cap_daily: 5, frequency_cap_weekly: 20, quiet_hours: '{}',
    industry_key: '',
  });
}

// ============================================================
//  CHANNEL CONSTANTS
// ============================================================
const CHANNEL_HANDLERS = {
  email:     { maxLength: 1000000, supportsHtml: true,  supportsAttachments: true,  supportsButtons: false, supportsMedia: false },
  sms:       { maxLength: 1600,    supportsHtml: false, supportsAttachments: false, supportsButtons: false, supportsMedia: false },
  whatsapp:  { maxLength: 65536,   supportsHtml: false, supportsAttachments: true,  supportsButtons: true,  supportsMedia: true },
  push:      { maxLength: 4096,    supportsHtml: false, supportsAttachments: false, supportsButtons: false, supportsMedia: false },
  voice:     { maxLength: null,    supportsHtml: false, supportsAttachments: false, supportsButtons: false, supportsMedia: false },
  in_app:    { maxLength: 10000,   supportsHtml: true,  supportsAttachments: false, supportsButtons: false, supportsMedia: true },
  social_dm: { maxLength: 10000,   supportsHtml: false, supportsAttachments: true,  supportsButtons: false, supportsMedia: true },
};

const VALID_CHANNELS = Object.keys(CHANNEL_HANDLERS);
const VALID_DIRECTIONS = ['inbound', 'outbound'];
const VALID_STATUSES = ['pending', 'sent', 'delivered', 'read', 'failed', 'bounced', 'replied'];
const VALID_THREAD_STATUSES = ['open', 'pending', 'resolved', 'closed', 'snoozed'];
const VALID_PRIORITIES = ['low', 'normal', 'high', 'urgent'];
const VALID_BROADCAST_STATUSES = ['draft', 'scheduled', 'sending', 'sent', 'paused', 'failed'];

// ============================================================
//  HELPER FUNCTIONS
// ============================================================

function selectBestChannel(contactId, messageType) {
  try {
    const prefs = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(contactId);
    if (!prefs) return 'email';

    const channelMap = {
      email: prefs.email_enabled ? 'email' : null,
      sms: prefs.sms_enabled ? 'sms' : null,
      whatsapp: prefs.whatsapp_enabled ? 'whatsapp' : null,
      push: prefs.push_enabled ? 'push' : null,
      voice: prefs.voice_enabled ? 'voice' : null,
      in_app: 'in_app',
      social_dm: 'social_dm',
    };

    if (prefs.preferred_channel && channelMap[prefs.preferred_channel]) {
      return prefs.preferred_channel;
    }

    for (const ch of VALID_CHANNELS) {
      if (channelMap[ch]) return ch;
    }
    return 'email';
  } catch (_) {
    return 'email';
  }
}

function mergeConversationHistory(contactId) {
  try {
    return db.prepare(
      'SELECT * FROM omnichannel_messages WHERE contact_id=? ORDER BY created_at ASC'
    ).all(contactId);
  } catch (_) {
    return [];
  }
}

function checkFrequencyCap(contactId, channel) {
  try {
    const prefs = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(contactId);
    if (!prefs) return true;

    const dailyLimit = prefs.frequency_cap_daily || 5;
    const weeklyLimit = prefs.frequency_cap_weekly || 20;

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayISO = todayStart.toISOString();

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - 7);
    const weekISO = weekStart.toISOString();

    const dailyCount = db.prepare(
      'SELECT COUNT(*) as cnt FROM omnichannel_messages WHERE contact_id=? AND channel=? AND direction=? AND created_at>=?'
    ).get(contactId, channel, 'outbound', todayISO).cnt;

    const weeklyCount = db.prepare(
      'SELECT COUNT(*) as cnt FROM omnichannel_messages WHERE contact_id=? AND channel=? AND direction=? AND created_at>=?'
    ).get(contactId, channel, 'outbound', weekISO).cnt;

    return dailyCount < dailyLimit && weeklyCount < weeklyLimit;
  } catch (_) {
    return true;
  }
}

function renderTemplate(templateId, variables) {
  try {
    const template = db.prepare('SELECT * FROM omnichannel_templates WHERE id=?').get(templateId);
    if (!template) return null;

    let subject = template.subject || '';
    let bodyText = template.body_text || '';
    let bodyHtml = template.body_html || '';

    for (const [key, value] of Object.entries(variables || {})) {
      const regex = new RegExp('\\{\\{' + key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\}\\}', 'g');
      subject = subject.replace(regex, value ?? '');
      bodyText = bodyText.replace(regex, value ?? '');
      bodyHtml = bodyHtml.replace(regex, value ?? '');
    }

    return { subject, body_text: bodyText, body_html: bodyHtml };
  } catch (_) {
    return null;
  }
}

function scheduleBroadcast(broadcastId, scheduledAt) {
  try {
    db.prepare(
      'UPDATE omnichannel_broadcasts SET scheduled_at=?, status=? WHERE id=?'
    ).run(scheduledAt, 'scheduled', broadcastId);
    return { success: true, broadcastId, scheduledAt };
  } catch (_) {
    return { success: false };
  }
}

function detectIntent(messageText) {
  if (!messageText) return 'unknown';
  const text = messageText.toLowerCase();
  const intents = [
    { name: 'booking',    patterns: ['book','schedule','appointment','reserve','slot','timing'] },
    { name: 'cancellation', patterns: ['cancel','cancel my','refund','money back','not coming'] },
    { name: 'reschedule', patterns: ['reschedule','change time','postpone','move my'] },
    { name: 'support',    patterns: ['help','issue','problem','error','bug','broken','not working'] },
    { name: 'pricing',    patterns: ['price','cost','fee','charge','how much','pricing','plan'] },
    { name: 'feedback',   patterns: ['feedback','review','rating','suggest','improve','complaint'] },
    { name: 'inquiry',    patterns: ['info','information','tell me','what is','how do','question'] },
    { name: 'greeting',   patterns: ['hi','hello','hey','good morning','good afternoon','good evening'] },
    { name: 'gratitude',  patterns: ['thank','thanks','thx','appreciate'] },
  ];
  for (const intent of intents) {
    if (intent.patterns.some(p => text.includes(p))) return intent.name;
  }
  return 'other';
}

function calculateLeadScoreFromConversation(contactId) {
  try {
    let score = 0;
    const messages = db.prepare(
      'SELECT * FROM omnichannel_messages WHERE contact_id=?'
    ).all(contactId);

    if (messages.length === 0) return 0;

    const outbound = messages.filter(m => m.direction === 'outbound');
    const inbound = messages.filter(m => m.direction === 'inbound');

    // Base score for engagement
    score += Math.min(messages.length * 2, 20);

    // Response rate
    if (inbound.length > 0 && outbound.length > 0) {
      score += Math.min(20, (inbound.length / Math.max(outbound.length, 1)) * 15);
    }

    // Channel diversity
    const channels = [...new Set(messages.map(m => m.channel))];
    score += channels.length * 5;

    // Recency bonus
    const lastMsg = messages[messages.length - 1];
    if (lastMsg) {
      const hoursSince = (Date.now() - new Date(lastMsg.created_at).getTime()) / (1000 * 60 * 60);
      if (hoursSince < 24) score += 10;
      if (hoursSince < 1) score += 10;
    }

    // Has replied
    const replied = messages.filter(m => m.status === 'replied');
    score += replied.length * 5;

    // Check templates used
    const withTemplate = messages.filter(m => m.template_id);
    if (withTemplate.length === messages.length && messages.length > 2) score += 5;

    return Math.min(Math.round(score), 100);
  } catch (_) {
    return 0;
  }
}

function generateSmartReply(threadId, lastMessage) {
  try {
    const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(threadId);
    if (!thread) return null;

    const history = db.prepare(
      'SELECT * FROM omnichannel_messages WHERE thread_id=? ORDER BY created_at DESC LIMIT 10'
    ).all(threadId);

    const replies = [];
    if (thread.channel === 'email') {
      replies.push('Thank you for your message. I will get back to you shortly.');
    } else if (thread.channel === 'whatsapp' || thread.channel === 'sms') {
      replies.push('Thanks for reaching out! How can I help?');
    } else if (thread.channel === 'in_app') {
      replies.push('Thanks for your message! A team member will respond shortly.');
    } else {
      replies.push('Thank you for your message. We appreciate your patience.');
    }

    if (history.length > 0) {
      const lastInbound = history.find(m => m.direction === 'inbound');
      if (lastInbound) {
        const intent = detectIntent(lastInbound.body_text);
        if (intent === 'booking') {
          replies.push('I would be happy to help you with booking. Please share your preferred date and time.');
        } else if (intent === 'pricing') {
          replies.push('I can share our pricing details. What service are you interested in?');
        } else if (intent === 'support') {
          replies.push('I am sorry to hear about the issue. Could you provide more details so I can assist you better?');
        } else if (intent === 'cancellation') {
          replies.push('I understand you want to cancel. Let me help you with that. Can you share your booking reference?');
        }
      }
    }

    return { suggestions: replies, threadId };
  } catch (_) {
    return null;
  }
}

// ============================================================
//  INTERNAL HELPERS
// ============================================================
function generateId(prefix) {
  return prefix + '-' + uuidv4().slice(0, 8);
}

function nowISO() {
  return new Date().toISOString();
}

function isValidChannel(channel) {
  return VALID_CHANNELS.includes(channel);
}

function getChannelConfig(channel) {
  return CHANNEL_HANDLERS[channel] || null;
}

function json(val) {
  try { return JSON.stringify(val); } catch (_) { return '{}'; }
}

function parseJson(val) {
  try { return JSON.parse(val || '{}'); } catch (_) { return {}; }
}

function parseJsonArr(val) {
  try { return JSON.parse(val || '[]'); } catch (_) { return []; }
}

function getUnreadCount(threadId) {
  try {
    const row = db.prepare(
      'SELECT COUNT(*) as cnt FROM omnichannel_messages WHERE thread_id=? AND direction=? AND status NOT IN (?,?)'
    ).get(threadId, 'inbound', 'read', 'replied');
    return row ? row.cnt : 0;
  } catch (_) {
    return 0;
  }
}

function updateThreadFromMessage(messageId) {
  try {
    const msg = db.prepare('SELECT * FROM omnichannel_messages WHERE id=?').get(messageId);
    if (!msg || !msg.thread_id) return;

    const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(msg.thread_id);
    if (!thread) return;

    const channelsUsed = [...new Set([...parseJsonArr(thread.channels_used), msg.channel].filter(Boolean))];
    const unreadCount = getUnreadCount(msg.thread_id);
    const preview = msg.body_text.substring(0, 200);

    db.prepare(
      'UPDATE omnichannel_threads SET message_count=message_count+1, last_message_at=?, last_message_preview=?, channels_used=?, channel=?, unread_count=?, updated_at=? WHERE id=?'
    ).run(msg.created_at || nowISO(), preview, json(channelsUsed), msg.channel, unreadCount, nowISO(), msg.thread_id);
  } catch (_) {}
}

// ============================================================
//  INIT
// ============================================================
function init(app, db, auth, audit, uuidv4) {
  const requireAuth = auth(['admin', 'manager', 'staff']);
  const pageCheck = (req, res, next) => {
    if (req.user.role === 'admin') return next();
    const pid = req.body?.pageId || req.query?.pageId;
    if (pid && req.user.page_id && req.user.page_id !== pid) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    next();
  };

  // ============================================================
  //  MESSAGES — 12 routes
  // ============================================================

  // POST /api/omnichannel/messages/send
  app.post('/api/omnichannel/messages/send', requireAuth, pageCheck, async (req, res) => {
    try {
      const { contactId, customerId, channel, direction, fromAddress, toAddress, subject, bodyText, bodyHtml, attachments, threadId, inReplyTo, templateId, campaignId, variables, metadata, industryKey } = req.body;

      if (!channel || !bodyText) {
        return res.status(400).json({ error: 'channel and bodyText are required' });
      }
      if (!isValidChannel(channel)) {
        return res.status(400).json({ error: 'Invalid channel: ' + channel });
      }

      const chConfig = getChannelConfig(channel);
      if (bodyText.length > (chConfig.maxLength || Infinity)) {
        return res.status(400).json({ error: `Message exceeds ${channel} max length of ${chConfig.maxLength}` });
      }

      let renderedBody = bodyText;
      let renderedSubject = subject || '';

      if (templateId) {
        const rendered = renderTemplate(templateId, variables || {});
        if (rendered) {
          renderedBody = rendered.body_text;
          renderedSubject = rendered.subject;
        }
      }

      // Check frequency cap for outbound
      if (contactId && !checkFrequencyCap(contactId, channel)) {
        return res.status(429).json({ error: 'Frequency cap exceeded for this contact' });
      }

      // Select best channel if not specified
      if (!channel && contactId) {
        // already provided, skip
      }

      const id = generateId('msg');
      const now = nowISO();
      const thread = threadId || generateId('thread');

      const stmt = db.prepare(
        `INSERT INTO omnichannel_messages
        (id, contact_id, customer_id, channel, direction, from_address, to_address, subject, body_text, body_html, attachments, thread_id, in_reply_to, template_id, campaign_id, provider, metadata, industry_key, page_id, user_id, status, sent_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      );
      stmt.run(
        id, contactId || null, customerId || null, channel, direction || 'outbound',
        fromAddress || '', toAddress || '', renderedSubject,
        renderedBody, bodyHtml || '', json(attachments || []),
        thread, inReplyTo || null, templateId || null, campaignId || null,
        '', json(metadata || {}), industryKey || '', req.user?.page_id || null,
        req.user?.admin_id || null, 'sent', now
      );

      db.prepare(
        'UPDATE omnichannel_templates SET usage_count=usage_count+1 WHERE id=?'
      ).run(templateId);

      if (!threadId) {
        db.prepare(
          'INSERT INTO omnichannel_threads (id, contact_id, customer_id, subject, channel, channels_used, message_count, last_message_at, last_message_preview, unread_count, status, page_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)'
        ).run(thread, contactId || null, customerId || null, renderedSubject, channel, json([channel]), 1, now, renderedBody.substring(0, 200), 0, 'open', req.user?.page_id || null);
      } else {
        updateThreadFromMessage(id);
      }

      audit(req, 'omnichannel_send', { messageId: id, channel, contactId, threadId: thread });
      res.json({ id, threadId: thread, status: 'sent', sentAt: now });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/messages/reply
  app.post('/api/omnichannel/messages/reply', requireAuth, pageCheck, (req, res) => {
    try {
      const { threadId, bodyText, bodyHtml, channel, attachments, templateId, variables, toAddress, inReplyTo } = req.body;
      if (!threadId || !bodyText) {
        return res.status(400).json({ error: 'threadId and bodyText are required' });
      }

      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(threadId);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      let renderedBody = bodyText;
      let renderedSubject = '';

      if (templateId) {
        const rendered = renderTemplate(templateId, variables || {});
        if (rendered) {
          renderedBody = rendered.body_text;
          renderedSubject = rendered.subject;
        }
      }

      const id = generateId('msg');
      const now = nowISO();

      db.prepare(
        `INSERT INTO omnichannel_messages
        (id, thread_id, contact_id, customer_id, channel, direction, subject, body_text, body_html, attachments, in_reply_to, template_id, provider, metadata, industry_key, page_id, user_id, status, sent_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      ).run(
        id, threadId, thread.contact_id, thread.customer_id, channel || thread.channel,
        'outbound', renderedSubject, renderedBody, bodyHtml || '', json(attachments || []),
        inReplyTo || null, templateId || null, '', '{}', thread.industry_key || '',
        req.user?.page_id || null, req.user?.admin_id || null, 'sent', now
      );

      if (templateId) {
        db.prepare('UPDATE omnichannel_templates SET usage_count=usage_count+1 WHERE id=?').run(templateId);
      }

      updateThreadFromMessage(id);
      audit(req, 'omnichannel_reply', { messageId: id, threadId });
      res.json({ id, status: 'sent', sentAt: now });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/messages
  app.get('/api/omnichannel/messages', requireAuth, (req, res) => {
    try {
      const { contactId, threadId, channel, direction, status, pageId, limit, offset } = req.query;
      let sql = 'SELECT * FROM omnichannel_messages WHERE 1=1', params = [];
      if (contactId) { sql += ' AND contact_id=?'; params.push(contactId); }
      if (threadId) { sql += ' AND thread_id=?'; params.push(threadId); }
      if (channel) { sql += ' AND channel=?'; params.push(channel); }
      if (direction) { sql += ' AND direction=?'; params.push(direction); }
      if (status) { sql += ' AND status=?'; params.push(status); }
      if (pageId && req.user.role !== 'admin') { sql += ' AND page_id=?'; params.push(pageId); }
      sql += ' ORDER BY created_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);

      const messages = db.prepare(sql).all(...params);
      const total = db.prepare(sql.replace('ORDER BY created_at DESC LIMIT ? OFFSET ?', '')).all(...params.slice(0, -2)).length;

      res.json({ messages, total, limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/messages/:id
  app.get('/api/omnichannel/messages/:id', requireAuth, (req, res) => {
    try {
      const msg = db.prepare('SELECT * FROM omnichannel_messages WHERE id=?').get(req.params.id);
      if (!msg) return res.status(404).json({ error: 'Message not found' });
      res.json(msg);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/messages/thread/:threadId
  app.get('/api/omnichannel/messages/thread/:threadId', requireAuth, (req, res) => {
    try {
      const { limit, offset } = req.query;
      let sql = 'SELECT * FROM omnichannel_messages WHERE thread_id=? ORDER BY created_at DESC', params = [req.params.threadId];
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);

      const messages = db.prepare(sql).all(...params);
      res.json({ messages: messages.reverse(), threadId: req.params.threadId });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/messages/conversation/:contactId
  app.get('/api/omnichannel/messages/conversation/:contactId', requireAuth, (req, res) => {
    try {
      const history = mergeConversationHistory(req.params.contactId);
      res.json({ contactId: req.params.contactId, messages: history });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/messages/search
  app.get('/api/omnichannel/messages/search', requireAuth, (req, res) => {
    try {
      const { q, channel, contactId, threadId, limit } = req.query;
      if (!q) return res.status(400).json({ error: 'Query parameter q is required' });

      let sql = 'SELECT * FROM omnichannel_messages WHERE (body_text LIKE ? OR subject LIKE ? OR to_address LIKE ? OR from_address LIKE ?)', params = [];
      const pattern = '%' + q + '%';
      params.push(pattern, pattern, pattern, pattern);

      if (channel) { sql += ' AND channel=?'; params.push(channel); }
      if (contactId) { sql += ' AND contact_id=?'; params.push(contactId); }
      if (threadId) { sql += ' AND thread_id=?'; params.push(threadId); }
      sql += ' ORDER BY created_at DESC';
      const lim = parseInt(limit) || 50;
      sql += ' LIMIT ?';
      params.push(lim);

      res.json({ messages: db.prepare(sql).all(...params) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/messages/:id/read
  app.post('/api/omnichannel/messages/:id/read', requireAuth, (req, res) => {
    try {
      const msg = db.prepare('SELECT * FROM omnichannel_messages WHERE id=?').get(req.params.id);
      if (!msg) return res.status(404).json({ error: 'Message not found' });

      db.prepare("UPDATE omnichannel_messages SET status='read', read_at=? WHERE id=?").run(nowISO(), req.params.id);
      updateThreadFromMessage(req.params.id);
      res.json({ message: 'Marked as read' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/messages/:id/archive
  app.post('/api/omnichannel/messages/:id/archive', requireAuth, (req, res) => {
    try {
      const msg = db.prepare('SELECT * FROM omnichannel_messages WHERE id=?').get(req.params.id);
      if (!msg) return res.status(404).json({ error: 'Message not found' });
      db.prepare("UPDATE omnichannel_messages SET status='bounced' WHERE id=?").run(req.params.id);
      res.json({ message: 'Archived' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/messages/:id
  app.delete('/api/omnichannel/messages/:id', requireAuth, (req, res) => {
    try {
      const msg = db.prepare('SELECT * FROM omnichannel_messages WHERE id=?').get(req.params.id);
      if (!msg) return res.status(404).json({ error: 'Message not found' });
      db.prepare('DELETE FROM omnichannel_messages WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  THREADS — 10 routes
  // ============================================================

  // GET /api/omnichannel/threads
  app.get('/api/omnichannel/threads', requireAuth, (req, res) => {
    try {
      const { status, priority, channel, contactId, assignedTo, pageId, limit, offset, tag } = req.query;
      let sql = 'SELECT * FROM omnichannel_threads WHERE 1=1', params = [];
      if (status) { sql += ' AND status=?'; params.push(status); }
      if (priority) { sql += ' AND priority=?'; params.push(priority); }
      if (channel) { sql += ' AND channel=?'; params.push(channel); }
      if (contactId) { sql += ' AND contact_id=?'; params.push(contactId); }
      if (assignedTo) { sql += ' AND assigned_to=?'; params.push(assignedTo); }
      if (pageId && req.user.role !== 'admin') { sql += ' AND page_id=?'; params.push(pageId); }
      if (tag) {
        sql += " AND json_array_contains(tags, ?)";
        params.push(tag);
      }
      sql += ' ORDER BY updated_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);

      const threads = db.prepare(sql).all(...params);
      res.json({ threads, limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/threads
  app.post('/api/omnichannel/threads', requireAuth, pageCheck, (req, res) => {
    try {
      const { contactId, customerId, subject, channel, status, priority, tags, industryKey } = req.body;
      if (!contactId) return res.status(400).json({ error: 'contactId is required' });

      const id = generateId('thread');
      db.prepare(
        'INSERT INTO omnichannel_threads (id, contact_id, customer_id, subject, channel, channels_used, message_count, last_message_at, last_message_preview, unread_count, status, priority, tags, industry_key, page_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, contactId, customerId || null, subject || '', channel || 'in_app', json([channel || 'in_app']), 0, null, '', 0, status || 'open', priority || 'normal', json(tags || []), industryKey || '', req.user?.page_id || null);

      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/threads/:id/assign
  app.put('/api/omnichannel/threads/:id/assign', requireAuth, (req, res) => {
    try {
      const { assignedTo, assignedBy } = req.body;
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.id);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      db.prepare(
        'UPDATE omnichannel_threads SET assigned_to=?, status=? WHERE id=?'
      ).run(assignedTo, 'pending', req.params.id);

      db.prepare(
        'INSERT INTO omnichannel_inbox_assignments (id, thread_id, assigned_to, assigned_by, status) VALUES (?,?,?,?,?)'
      ).run(generateId('assign'), req.params.id, assignedTo, assignedBy || req.user?.admin_id || '', 'assigned');

      audit(req, 'thread_assign', { threadId: req.params.id, assignedTo });
      res.json({ message: 'Assigned' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/threads/:id/status
  app.put('/api/omnichannel/threads/:id/status', requireAuth, (req, res) => {
    try {
      const { status } = req.body;
      if (!VALID_THREAD_STATUSES.includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.id);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      db.prepare('UPDATE omnichannel_threads SET status=?, updated_at=? WHERE id=?').run(status, nowISO(), req.params.id);
      res.json({ message: 'Status updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/threads/:id/priority
  app.put('/api/omnichannel/threads/:id/priority', requireAuth, (req, res) => {
    try {
      const { priority } = req.body;
      if (!VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({ error: 'Invalid priority' });
      }
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.id);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      db.prepare('UPDATE omnichannel_threads SET priority=?, updated_at=? WHERE id=?').run(priority, nowISO(), req.params.id);
      res.json({ message: 'Priority updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/threads/:id/close
  app.post('/api/omnichannel/threads/:id/close', requireAuth, (req, res) => {
    try {
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.id);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });
      db.prepare("UPDATE omnichannel_threads SET status='closed', updated_at=? WHERE id=?").run(nowISO(), req.params.id);
      audit(req, 'thread_close', { threadId: req.params.id });
      res.json({ message: 'Thread closed' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/threads/:id/snooze
  app.post('/api/omnichannel/threads/:id/snooze', requireAuth, (req, res) => {
    try {
      const { snoozedUntil } = req.body;
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.id);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      db.prepare("UPDATE omnichannel_threads SET status='snoozed', snoozed_until=?, updated_at=? WHERE id=?").run(snoozedUntil, nowISO(), req.params.id);
      res.json({ message: 'Thread snoozed' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/threads/tags
  app.get('/api/omnichannel/threads/tags', requireAuth, (req, res) => {
    try {
      const rows = db.prepare('SELECT DISTINCT json_each.value as tag FROM omnichannel_threads, json_each(omnichannel_threads.tags)').all();
      const tags = rows.map(r => r.tag).filter(Boolean);
      res.json({ tags: [...new Set(tags)] });
    } catch (err) {
      // Fallback for SQLite versions without json_each
      try {
        const threads = db.prepare('SELECT tags FROM omnichannel_threads').all();
        const tagSet = new Set();
        threads.forEach(t => {
          parseJsonArr(t.tags).forEach(tag => tagSet.add(tag));
        });
        res.json({ tags: [...tagSet] });
      } catch (e2) {
        res.json({ tags: [] });
      }
    }
  });

  // GET /api/omnichannel/threads/:id
  app.get('/api/omnichannel/threads/:id', requireAuth, (req, res) => {
    try {
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.id);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      const assignments = db.prepare('SELECT * FROM omnichannel_inbox_assignments WHERE thread_id=?').all(req.params.id);
      res.json({ ...thread, assignments });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/threads/:id/smart-reply
  app.get('/api/omnichannel/threads/:id/smart-reply', requireAuth, (req, res) => {
    try {
      const lastMsg = db.prepare('SELECT * FROM omnichannel_messages WHERE thread_id=? ORDER BY created_at DESC LIMIT 1').get(req.params.id);
      const result = generateSmartReply(req.params.id, lastMsg);
      if (!result) return res.status(404).json({ error: 'Thread not found' });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  CONTACT PREFERENCES — 10 routes
  // ============================================================

  // GET /api/omnichannel/preferences/:contactId
  app.get('/api/omnichannel/preferences/:contactId', requireAuth, (req, res) => {
    try {
      let prefs = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(req.params.contactId);
      if (!prefs) {
        const id = generateId('pref');
        db.prepare(
          'INSERT INTO omnichannel_contact_preferences (id, contact_id) VALUES (?,?)'
        ).run(id, req.params.contactId);
        prefs = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(req.params.contactId);
      }
      res.json(prefs);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/preferences/:contactId
  app.put('/api/omnichannel/preferences/:contactId', requireAuth, (req, res) => {
    try {
      const existing = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(req.params.contactId);
      if (!existing) {
        const id = generateId('pref');
        db.prepare(
          'INSERT INTO omnichannel_contact_preferences (id, contact_id, email_enabled, sms_enabled, whatsapp_enabled, push_enabled, voice_enabled, preferred_channel, preferred_time_start, preferred_time_end, preferred_days, timezone, language, do_not_disturb, unsubscribe_all, frequency_cap_daily, frequency_cap_weekly, quiet_hours) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
        ).run(id, req.params.contactId, 1, 1, 1, 1, 0, 'email', '09:00', '21:00', '[]', 'Asia/Kolkata', 'en', 0, 0, 5, 20, '{}');
      }

      const fields = [];
      const params = [];
      const allowed = ['email_enabled','sms_enabled','whatsapp_enabled','push_enabled','voice_enabled','preferred_channel','preferred_time_start','preferred_time_end','preferred_days','timezone','language','do_not_disturb','unsubscribe_all','frequency_cap_daily','frequency_cap_weekly','quiet_hours'];
      for (const f of allowed) {
        if (req.body[f] !== undefined) {
          let val = req.body[f];
          if (['preferred_days','quiet_hours'].includes(f)) val = json(val);
          fields.push(`${f}=?`);
          params.push(val);
        }
      }
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
      params.push(req.params.contactId);

      db.prepare(`UPDATE omnichannel_contact_preferences SET ${fields.join(',')}, updated_at=? WHERE contact_id=?`).run(nowISO(), ...params);
      res.json({ message: 'Preferences updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/preferences/bulk
  app.put('/api/omnichannel/preferences/bulk', requireAuth, pageCheck, (req, res) => {
    try {
      const { updates } = req.body;
      if (!updates || !Array.isArray(updates)) {
        return res.status(400).json({ error: 'updates array is required' });
      }

      const results = [];
      for (const u of updates) {
        const { contactId, ...prefs } = u;
        if (!contactId) continue;

        let existing = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(contactId);
        if (!existing) {
          db.prepare(
            'INSERT INTO omnichannel_contact_preferences (id, contact_id) VALUES (?,?)'
          ).run(generateId('pref'), contactId);
        }

        const fields = [];
        const params = [];
        const allowed = ['email_enabled','sms_enabled','whatsapp_enabled','push_enabled','voice_enabled','preferred_channel','preferred_time_start','preferred_time_end','timezone','language','do_not_disturb','unsubscribe_all','frequency_cap_daily','frequency_cap_weekly'];
        for (const f of allowed) {
          if (prefs[f] !== undefined) {
            fields.push(`${f}=?`);
            params.push(prefs[f]);
          }
        }
        if (fields.length > 0) {
          params.push(contactId);
          db.prepare(`UPDATE omnichannel_contact_preferences SET ${fields.join(',')}, updated_at=? WHERE contact_id=?`).run(nowISO(), ...params);
        }
        results.push({ contactId, updated: fields.length });
      }
      res.json({ updated: results.length, results });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/preferences/default
  app.get('/api/omnichannel/preferences/default', requireAuth, (req, res) => {
    try {
      const row = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get('default-contact');
      if (row) return res.json(row);
      res.json({
        email_enabled: 1, sms_enabled: 1, whatsapp_enabled: 1, push_enabled: 1,
        voice_enabled: 0, preferred_channel: 'email', preferred_time_start: '09:00',
        preferred_time_end: '21:00', preferred_days: [1,2,3,4,5], timezone: 'Asia/Kolkata',
        language: 'en', do_not_disturb: 0, unsubscribe_all: 0,
        frequency_cap_daily: 5, frequency_cap_weekly: 20, quiet_hours: {}
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/preferences/unsubscribe
  app.post('/api/omnichannel/preferences/unsubscribe', (req, res) => {
    try {
      const { contactId, channels } = req.body;
      if (!contactId) return res.status(400).json({ error: 'contactId is required' });

      let existing = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(contactId);
      if (!existing) {
        db.prepare('INSERT INTO omnichannel_contact_preferences (id, contact_id) VALUES (?,?)').run(generateId('pref'), contactId);
      }

      const channelList = Array.isArray(channels) ? channels : ['email','sms','whatsapp','push'];
      const updates = {};
      const allowedChannels = ['email_enabled','sms_enabled','whatsapp_enabled','push_enabled','voice_enabled'];
      for (const ch of channelList) {
        const col = ch + '_enabled';
        if (allowedChannels.includes(col)) updates[col] = 0;
      }
      updates.unsubscribe_all = 1;

      const fields = Object.keys(updates).map(f => `${f}=?`).join(',');
      const params = [...Object.values(updates), contactId];

      db.prepare(`UPDATE omnichannel_contact_preferences SET ${fields} WHERE contact_id=?`).run(...params);
      res.json({ message: 'Unsubscribed', contactId });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/preferences/:contactId/unsubscribe
  app.post('/api/omnichannel/preferences/:contactId/unsubscribe', requireAuth, (req, res) => {
    try {
      const { channels } = req.body;
      let existing = db.prepare('SELECT * FROM omnichannel_contact_preferences WHERE contact_id=?').get(req.params.contactId);
      if (!existing) {
        db.prepare('INSERT INTO omnichannel_contact_preferences (id, contact_id) VALUES (?,?)').run(generateId('pref'), req.params.contactId);
      }

      const channelList = Array.isArray(channels) ? channels : ['email','sms','whatsapp','push'];
      const updates = {};
      for (const ch of channelList) {
        const col = ch + '_enabled';
        if (['email_enabled','sms_enabled','whatsapp_enabled','push_enabled','voice_enabled'].includes(col)) updates[col] = 0;
      }
      updates.unsubscribe_all = 1;

      const fields = Object.keys(updates).map(f => `${f}=?`).join(',');
      const params = [...Object.values(updates), req.params.contactId];

      db.prepare(`UPDATE omnichannel_contact_preferences SET ${fields}, updated_at=? WHERE contact_id=?`).run(nowISO(), ...params);
      audit(req, 'omnichannel_unsubscribe', { contactId: req.params.contactId, channels: channelList });
      res.json({ message: 'Unsubscribed' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/preferences
  app.get('/api/omnichannel/preferences', requireAuth, (req, res) => {
    try {
      const { contactId } = req.query;
      let sql = 'SELECT * FROM omnichannel_contact_preferences WHERE 1=1', params = [];
      if (contactId) { sql += ' AND contact_id=?'; params.push(contactId); }
      sql += ' LIMIT 100';
      res.json(db.prepare(sql).all(...params));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  TEMPLATES — 12 routes
  // ============================================================

  // GET /api/omnichannel/templates
  app.get('/api/omnichannel/templates', requireAuth, (req, res) => {
    try {
      const { channel, category, active, pageId } = req.query;
      let sql = 'SELECT * FROM omnichannel_templates WHERE 1=1', params = [];
      if (channel) { sql += ' AND channel=?'; params.push(channel); }
      if (category) { sql += ' AND category=?'; params.push(category); }
      if (active !== undefined) { sql += ' AND active=?'; params.push(active === 'true' || active === '1' ? 1 : 0); }
      if (pageId) { sql += ' AND industry_key=?'; params.push(pageId); }
      sql += ' ORDER BY channel, template_name ASC';
      res.json(db.prepare(sql).all(...params));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/templates/:id
  app.get('/api/omnichannel/templates/:id', requireAuth, (req, res) => {
    try {
      const tpl = db.prepare('SELECT * FROM omnichannel_templates WHERE id=?').get(req.params.id);
      if (!tpl) return res.status(404).json({ error: 'Template not found' });
      res.json(tpl);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/templates
  app.post('/api/omnichannel/templates', requireAuth, pageCheck, (req, res) => {
    try {
      const { templateName, templateKey, channel, language, subject, bodyText, bodyHtml, variables, attachments, category, industryKey } = req.body;
      if (!templateName || !channel || !bodyText) {
        return res.status(400).json({ error: 'templateName, channel, and bodyText are required' });
      }
      if (!isValidChannel(channel)) {
        return res.status(400).json({ error: 'Invalid channel: ' + channel });
      }

      const id = generateId('tmpl');
      db.prepare(
        'INSERT INTO omnichannel_templates (id, template_name, template_key, channel, language, subject, body_text, body_html, variables, attachments, category, industry_key, active, approved) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, templateName, templateKey || null, channel, language || 'en', subject || '', bodyText, bodyHtml || '', json(variables || []), json(attachments || []), category || 'transactional', industryKey || '', 1, 1);

      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/templates/:id
  app.put('/api/omnichannel/templates/:id', requireAuth, (req, res) => {
    try {
      const existing = db.prepare('SELECT * FROM omnichannel_templates WHERE id=?').get(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Template not found' });

      const fields = [];
      const params = [];
      const allowed = ['template_name','template_key','channel','language','subject','body_text','body_html','variables','attachments','category','active','approved'];
      for (const f of allowed) {
        if (req.body[f] !== undefined) {
          let val = req.body[f];
          if (['variables','attachments'].includes(f)) val = json(val);
          fields.push(`${f}=?`);
          params.push(val);
        }
      }
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
      params.push(req.params.id);

      db.prepare(`UPDATE omnichannel_templates SET ${fields.join(',')}, updated_at=? WHERE id=?`).run(nowISO(), ...params);
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/templates/:id
  app.delete('/api/omnichannel/templates/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM omnichannel_templates WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/templates/:id/duplicate
  app.post('/api/omnichannel/templates/:id/duplicate', requireAuth, (req, res) => {
    try {
      const src = db.prepare('SELECT * FROM omnichannel_templates WHERE id=?').get(req.params.id);
      if (!src) return res.status(404).json({ error: 'Template not found' });

      const id = generateId('tmpl');
      db.prepare(
        'INSERT INTO omnichannel_templates (id, template_name, template_key, channel, language, subject, body_text, body_html, variables, attachments, category, industry_key, active, approved) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, src.template_name + ' (Copy)', null, src.channel, src.language, src.subject, src.body_text, src.body_html, src.variables, src.attachments, src.category, src.industry_key, src.active, src.approved);
      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/templates/:id/preview
  app.post('/api/omnichannel/templates/:id/preview', requireAuth, (req, res) => {
    try {
      const { variables } = req.body;
      const rendered = renderTemplate(req.params.id, variables || {});
      if (!rendered) return res.status(404).json({ error: 'Template not found' });
      res.json({ ...rendered, templateId: req.params.id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/templates/:id/test
  app.post('/api/omnichannel/templates/:id/test', requireAuth, (req, res) => {
    try {
      const { to, variables, channel } = req.body;
      if (!to) return res.status(400).json({ error: 'to (recipient) is required' });

      const tpl = db.prepare('SELECT * FROM omnichannel_templates WHERE id=?').get(req.params.id);
      if (!tpl) return res.status(404).json({ error: 'Template not found' });

      const rendered = renderTemplate(req.params.id, variables || {});
      if (rendered) {
        db.prepare('UPDATE omnichannel_templates SET usage_count=usage_count+1 WHERE id=?').run(req.params.id);
        res.json({ message: 'Test template rendered successfully', templateName: tpl.template_name, channel: tpl.channel, subject: rendered.subject, bodyText: rendered.body_text, bodyHtml: rendered.body_html, to });
      } else {
        res.json({ message: 'Template found but rendering failed', templateId: req.params.id });
      }
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/templates/channels
  app.get('/api/omnichannel/templates/channels', requireAuth, (req, res) => {
    try {
      const channels = db.prepare('SELECT DISTINCT channel FROM omnichannel_templates').all();
      res.json({ channels: channels.map(c => c.channel) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/templates/:id/toggle
  app.post('/api/omnichannel/templates/:id/toggle', requireAuth, (req, res) => {
    try {
      const tpl = db.prepare('SELECT * FROM omnichannel_templates WHERE id=?').get(req.params.id);
      if (!tpl) return res.status(404).json({ error: 'Template not found' });
      db.prepare('UPDATE omnichannel_templates SET active=? WHERE id=?').run(tpl.active ? 0 : 1, req.params.id);
      res.json({ message: tpl.active ? 'Template deactivated' : 'Template activated', active: tpl.active ? 0 : 1 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  BROADCASTS — 10 routes
  // ============================================================

  // GET /api/omnichannel/broadcasts
  app.get('/api/omnichannel/broadcasts', requireAuth, (req, res) => {
    try {
      const { status, pageId, limit, offset } = req.query;
      let sql = 'SELECT * FROM omnichannel_broadcasts WHERE 1=1', params = [];
      if (status) { sql += ' AND status=?'; params.push(status); }
      if (pageId && req.user.role !== 'admin') { sql += ' AND page_id=?'; params.push(pageId); }
      sql += ' ORDER BY created_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);
      res.json({ broadcasts: db.prepare(sql).all(...params), limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/broadcasts/:id
  app.get('/api/omnichannel/broadcasts/:id', requireAuth, (req, res) => {
    try {
      const broadcast = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!broadcast) return res.status(404).json({ error: 'Broadcast not found' });
      res.json(broadcast);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/broadcasts
  app.post('/api/omnichannel/broadcasts', requireAuth, pageCheck, (req, res) => {
    try {
      const { campaignName, channels, audienceFilter, messageTemplateId, customMessage, scheduledAt, industryKey } = req.body;
      if (!campaignName) {
        return res.status(400).json({ error: 'campaignName is required' });
      }

      const id = generateId('broadcast');
      db.prepare(
        'INSERT INTO omnichannel_broadcasts (id, page_id, user_id, campaign_name, channels, audience_filter, message_template_id, custom_message, scheduled_at, status, industry_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, req.user?.page_id || null, req.user?.admin_id || null, campaignName, json(channels || ['email']), json(audienceFilter || {}), messageTemplateId || null, customMessage || '', scheduledAt || null, scheduledAt ? 'scheduled' : 'draft', industryKey || '');

      res.json({ id, status: scheduledAt ? 'scheduled' : 'draft' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/broadcasts/:id
  app.put('/api/omnichannel/broadcasts/:id', requireAuth, (req, res) => {
    try {
      const existing = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Broadcast not found' });

      const fields = [];
      const params = [];
      const allowed = ['campaign_name','channels','audience_filter','message_template_id','custom_message','scheduled_at'];
      for (const f of allowed) {
        if (req.body[f] !== undefined) {
          let val = req.body[f];
          if (['channels','audience_filter'].includes(f)) val = json(val);
          fields.push(`${f}=?`);
          params.push(val);
        }
      }
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
      params.push(req.params.id);

      db.prepare(`UPDATE omnichannel_broadcasts SET ${fields.join(',')} WHERE id=?`).run(...params);
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/broadcasts/:id
  app.delete('/api/omnichannel/broadcasts/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM omnichannel_broadcasts WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/broadcasts/:id/analytics
  app.get('/api/omnichannel/broadcasts/:id/analytics', requireAuth, (req, res) => {
    try {
      const broadcast = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!broadcast) return res.status(404).json({ error: 'Broadcast not found' });

      const totalSent = broadcast.sent_count || 0;
      const analytics = {
        totalContacts: broadcast.contact_count || 0,
        sent: totalSent,
        delivered: broadcast.delivered_count || 0,
        read: broadcast.read_count || 0,
        clicked: broadcast.click_count || 0,
        replied: broadcast.reply_count || 0,
        converted: broadcast.conversion_count || 0,
        deliveryRate: totalSent > 0 ? ((broadcast.delivered_count || 0) / totalSent * 100).toFixed(1) : 0,
        openRate: totalSent > 0 ? ((broadcast.read_count || 0) / totalSent * 100).toFixed(1) : 0,
        clickRate: totalSent > 0 ? ((broadcast.click_count || 0) / totalSent * 100).toFixed(1) : 0,
        replyRate: totalSent > 0 ? ((broadcast.reply_count || 0) / totalSent * 100).toFixed(1) : 0,
        conversionRate: totalSent > 0 ? ((broadcast.conversion_count || 0) / totalSent * 100).toFixed(1) : 0,
      };
      res.json({ broadcastId: req.params.id, analytics });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/broadcasts/:id/send
  app.post('/api/omnichannel/broadcasts/:id/send', requireAuth, (req, res) => {
    try {
      const broadcast = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!broadcast) return res.status(404).json({ error: 'Broadcast not found' });
      if (broadcast.status === 'sending') return res.status(400).json({ error: 'Broadcast already in progress' });

      db.prepare("UPDATE omnichannel_broadcasts SET status='sending', sent_at=? WHERE id=?").run(nowISO(), req.params.id);
      audit(req, 'broadcast_send', { broadcastId: req.params.id, name: broadcast.campaign_name });
      res.json({ message: 'Broadcast started', broadcastId: req.params.id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/broadcasts/:id/schedule
  app.post('/api/omnichannel/broadcasts/:id/schedule', requireAuth, (req, res) => {
    try {
      const { scheduledAt } = req.body;
      if (!scheduledAt) return res.status(400).json({ error: 'scheduledAt is required' });

      const broadcast = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!broadcast) return res.status(404).json({ error: 'Broadcast not found' });

      const result = scheduleBroadcast(req.params.id, scheduledAt);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/broadcasts/:id/pause
  app.post('/api/omnichannel/broadcasts/:id/pause', requireAuth, (req, res) => {
    try {
      const broadcast = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!broadcast) return res.status(404).json({ error: 'Broadcast not found' });

      const newStatus = broadcast.status === 'sending' ? 'paused' : broadcast.status;
      db.prepare("UPDATE omnichannel_broadcasts SET status=? WHERE id=?").run(newStatus, req.params.id);
      res.json({ message: 'Broadcast ' + (newStatus === 'paused' ? 'paused' : 'status updated'), status: newStatus });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/broadcasts/:id/resume
  app.post('/api/omnichannel/broadcasts/:id/resume', requireAuth, (req, res) => {
    try {
      const broadcast = db.prepare('SELECT * FROM omnichannel_broadcasts WHERE id=?').get(req.params.id);
      if (!broadcast) return res.status(404).json({ error: 'Broadcast not found' });
      if (broadcast.status !== 'paused') return res.status(400).json({ error: 'Broadcast is not paused' });

      db.prepare("UPDATE omnichannel_broadcasts SET status='sending' WHERE id=?").run(req.params.id);
      res.json({ message: 'Broadcast resumed', status: 'sending' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  AUTOMATIONS — 10 routes
  // ============================================================

  // GET /api/omnichannel/automations
  app.get('/api/omnichannel/automations', requireAuth, (req, res) => {
    try {
      const { active, pageId, limit, offset } = req.query;
      let sql = 'SELECT * FROM omnichannel_automations WHERE 1=1', params = [];
      if (active !== undefined) { sql += ' AND active=?'; params.push(active === 'true' || active === '1' ? 1 : 0); }
      if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
      sql += ' ORDER BY created_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);
      res.json({ automations: db.prepare(sql).all(...params), limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/automations/:id
  app.get('/api/omnichannel/automations/:id', requireAuth, (req, res) => {
    try {
      const automation = db.prepare('SELECT * FROM omnichannel_automations WHERE id=?').get(req.params.id);
      if (!automation) return res.status(404).json({ error: 'Automation not found' });
      res.json(automation);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/automations
  app.post('/api/omnichannel/automations', requireAuth, pageCheck, (req, res) => {
    try {
      const { name, description, triggerEvent, triggerConditions, channelSequence, delayMinutes, industryKey } = req.body;
      if (!name || !triggerEvent) {
        return res.status(400).json({ error: 'name and triggerEvent are required' });
      }

      const id = generateId('auto');
      db.prepare(
        'INSERT INTO omnichannel_automations (id, page_id, name, description, trigger_event, trigger_conditions, channel_sequence, delay_minutes, active, industry_key) VALUES (?,?,?,?,?,?,?,?,?,?)'
      ).run(id, req.user?.page_id || null, name, description || '', triggerEvent, json(triggerConditions || {}), json(channelSequence || []), delayMinutes || 0, 1, industryKey || '');
      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/automations/:id
  app.put('/api/omnichannel/automations/:id', requireAuth, (req, res) => {
    try {
      const existing = db.prepare('SELECT * FROM omnichannel_automations WHERE id=?').get(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Automation not found' });

      const fields = [];
      const params = [];
      const allowed = ['name','description','trigger_event','trigger_conditions','channel_sequence','delay_minutes','active'];
      for (const f of allowed) {
        if (req.body[f] !== undefined) {
          let val = req.body[f];
          if (['trigger_conditions','channel_sequence'].includes(f)) val = json(val);
          fields.push(`${f}=?`);
          params.push(val);
        }
      }
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
      params.push(req.params.id);

      db.prepare(`UPDATE omnichannel_automations SET ${fields.join(',')} WHERE id=?`).run(...params);
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/automations/:id
  app.delete('/api/omnichannel/automations/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM omnichannel_automations WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/automations/:id/toggle
  app.post('/api/omnichannel/automations/:id/toggle', requireAuth, (req, res) => {
    try {
      const automation = db.prepare('SELECT * FROM omnichannel_automations WHERE id=?').get(req.params.id);
      if (!automation) return res.status(404).json({ error: 'Automation not found' });
      db.prepare('UPDATE omnichannel_automations SET active=? WHERE id=?').run(automation.active ? 0 : 1, req.params.id);
      res.json({ message: automation.active ? 'Deactivated' : 'Activated', active: automation.active ? 0 : 1 });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/automations/:id/run
  app.post('/api/omnichannel/automations/:id/run', requireAuth, (req, res) => {
    try {
      const automation = db.prepare('SELECT * FROM omnichannel_automations WHERE id=?').get(req.params.id);
      if (!automation) return res.status(404).json({ error: 'Automation not found' });
      if (!automation.active) return res.status(400).json({ error: 'Automation is inactive' });

      db.prepare('UPDATE omnichannel_automations SET run_count=run_count+1, last_run_at=? WHERE id=?').run(nowISO(), req.params.id);
      audit(req, 'automation_run', { automationId: req.params.id, name: automation.name });
      res.json({ message: 'Automation triggered', automationId: req.params.id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/automations/:id/history
  app.get('/api/omnichannel/automations/:id/history', requireAuth, (req, res) => {
    try {
      const automation = db.prepare('SELECT * FROM omnichannel_automations WHERE id=?').get(req.params.id);
      if (!automation) return res.status(404).json({ error: 'Automation not found' });
      res.json({ automationId: req.params.id, name: automation.name, runCount: automation.run_count, lastRunAt: automation.last_run_at, triggerEvent: automation.trigger_event, channelSequence: parseJsonArr(automation.channel_sequence) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  INBOX — 8 routes
  // ============================================================

  // GET /api/omnichannel/inbox
  app.get('/api/omnichannel/inbox', requireAuth, (req, res) => {
    try {
      const { status, priority, pageId, limit, offset } = req.query;
      let sql = 'SELECT * FROM omnichannel_threads WHERE 1=1', params = [];
      if (status) { sql += ' AND status=?'; params.push(status); }
      if (priority) { sql += ' AND priority=?'; params.push(priority); }
      if (pageId && req.user.role !== 'admin') { sql += ' AND page_id=?'; params.push(pageId); }
      sql += ' ORDER BY CASE priority WHEN \'urgent\' THEN 1 WHEN \'high\' THEN 2 WHEN \'normal\' THEN 3 WHEN \'low\' THEN 4 END, updated_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);

      const threads = db.prepare(sql).all(...params);
      const unassigned = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE assigned_to IS NULL AND status != 'closed'").get().cnt;

      res.json({ threads, unassignedCount: unassigned, limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/inbox/assigned
  app.get('/api/omnichannel/inbox/assigned', requireAuth, (req, res) => {
    try {
      const userId = req.user?.admin_id || req.query?.userId;
      const threads = db.prepare(
        'SELECT t.* FROM omnichannel_threads t INNER JOIN omnichannel_inbox_assignments a ON t.id=a.thread_id WHERE a.assigned_to=? AND a.status=? ORDER BY t.updated_at DESC'
      ).all(userId, 'assigned');
      res.json({ threads, assignedTo: userId });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/inbox/priority
  app.get('/api/omnichannel/inbox/priority', requireAuth, (req, res) => {
    try {
      const threads = db.prepare(
        'SELECT * FROM omnichannel_threads WHERE status IN (\'open\',\'pending\') ORDER BY CASE priority WHEN \'urgent\' THEN 1 WHEN \'high\' THEN 2 WHEN \'normal\' THEN 3 WHEN \'low\' THEN 4 END, created_at ASC'
      ).all();
      res.json({ threads });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/inbox/:threadId/snooze
  app.post('/api/omnichannel/inbox/:threadId/snooze', requireAuth, (req, res) => {
    try {
      const { snoozedUntil } = req.body;
      if (!snoozedUntil) return res.status(400).json({ error: 'snoozedUntil is required' });
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.threadId);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      db.prepare("UPDATE omnichannel_threads SET status='snoozed', snoozed_until=?, updated_at=? WHERE id=?").run(snoozedUntil, nowISO(), req.params.threadId);
      res.json({ message: 'Snoozed', threadId: req.params.threadId, snoozedUntil });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/inbox/:threadId/escalate
  app.post('/api/omnichannel/inbox/:threadId/escalate', requireAuth, (req, res) => {
    try {
      const { priority } = req.body;
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.threadId);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      const newPriority = VALID_PRIORITIES.includes(priority) ? priority : 'urgent';
      db.prepare('UPDATE omnichannel_threads SET priority=?, updated_at=? WHERE id=?').run(newPriority, nowISO(), req.params.threadId);
      audit(req, 'thread_escalate', { threadId: req.params.threadId, priority: newPriority });
      res.json({ message: 'Escalated', threadId: req.params.threadId, priority: newPriority });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/inbox/:threadId/transfer
  app.post('/api/omnichannel/inbox/:threadId/transfer', requireAuth, (req, res) => {
    try {
      const { transferredTo, reason } = req.body;
      if (!transferredTo) return res.status(400).json({ error: 'transferredTo is required' });
      const thread = db.prepare('SELECT * FROM omnichannel_threads WHERE id=?').get(req.params.threadId);
      if (!thread) return res.status(404).json({ error: 'Thread not found' });

      db.prepare('UPDATE omnichannel_threads SET assigned_to=?, status=? WHERE id=?').run(transferredTo, 'pending', req.params.threadId);
      db.prepare(
        'INSERT INTO omnichannel_inbox_assignments (id, thread_id, assigned_to, assigned_by, status) VALUES (?,?,?,?,?)'
      ).run(generateId('assign'), req.params.threadId, transferredTo, req.user?.admin_id || '', 'transferred');

      audit(req, 'thread_transfer', { threadId: req.params.threadId, transferredTo, reason });
      res.json({ message: 'Transferred', threadId: req.params.threadId, transferredTo });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/inbox/stats
  app.get('/api/omnichannel/inbox/stats', requireAuth, (req, res) => {
    try {
      const open = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE status='open'").get().cnt;
      const pending = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE status='pending'").get().cnt;
      const resolved = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE status='resolved'").get().cnt;
      const closed = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE status='closed'").get().cnt;
      const unassigned = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE assigned_to IS NULL AND status IN ('open','pending')").get().cnt;
      const urgent = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_threads WHERE priority='urgent' AND status IN ('open','pending')").get().cnt;

      const channelBreakdown = {};
      try {
        const channels = db.prepare("SELECT channel, COUNT(*) as cnt FROM omnichannel_threads WHERE status IN ('open','pending') GROUP BY channel").all();
        channels.forEach(c => { channelBreakdown[c.channel] = c.cnt; });
      } catch (_) {}

      res.json({ open, pending, resolved, closed, unassigned, urgent, channelBreakdown });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  QUICK REPLIES — 8 routes
  // ============================================================

  // GET /api/omnichannel/quick-replies
  app.get('/api/omnichannel/quick-replies', requireAuth, (req, res) => {
    try {
      const { channel, pageId } = req.query;
      let sql = 'SELECT * FROM omnichannel_quick_replies WHERE 1=1', params = [];
      if (channel) { sql += ' AND channel=?'; params.push(channel); }
      if (pageId) { sql += ' AND page_id=?'; params.push(pageId); }
      sql += ' ORDER BY shortcut ASC';
      res.json(db.prepare(sql).all(...params));
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/quick-replies
  app.post('/api/omnichannel/quick-replies', requireAuth, pageCheck, (req, res) => {
    try {
      const { shortcut, message, channel } = req.body;
      if (!shortcut || !message) {
        return res.status(400).json({ error: 'shortcut and message are required' });
      }
      const id = generateId('qr');
      db.prepare(
        'INSERT INTO omnichannel_quick_replies (id, page_id, user_id, shortcut, message, channel) VALUES (?,?,?,?,?,?)'
      ).run(id, req.user?.page_id || null, req.user?.admin_id || null, shortcut, message, channel || 'all');
      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/quick-replies/:id
  app.get('/api/omnichannel/quick-replies/:id', requireAuth, (req, res) => {
    try {
      const qr = db.prepare('SELECT * FROM omnichannel_quick_replies WHERE id=?').get(req.params.id);
      if (!qr) return res.status(404).json({ error: 'Quick reply not found' });
      res.json(qr);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/quick-replies/:id
  app.put('/api/omnichannel/quick-replies/:id', requireAuth, (req, res) => {
    try {
      const existing = db.prepare('SELECT * FROM omnichannel_quick_replies WHERE id=?').get(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Quick reply not found' });

      const fields = [];
      const params = [];
      const allowed = ['shortcut','message','channel'];
      for (const f of allowed) {
        if (req.body[f] !== undefined) {
          fields.push(`${f}=?`);
          params.push(req.body[f]);
        }
      }
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
      params.push(req.params.id);

      db.prepare(`UPDATE omnichannel_quick_replies SET ${fields.join(',')} WHERE id=?`).run(...params);
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/quick-replies/:id
  app.delete('/api/omnichannel/quick-replies/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM omnichannel_quick_replies WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/quick-replies/:id/use
  app.post('/api/omnichannel/quick-replies/:id/use', requireAuth, (req, res) => {
    try {
      const qr = db.prepare('SELECT * FROM omnichannel_quick_replies WHERE id=?').get(req.params.id);
      if (!qr) return res.status(404).json({ error: 'Quick reply not found' });
      db.prepare('UPDATE omnichannel_quick_replies SET usage_count=usage_count+1 WHERE id=?').run(req.params.id);
      res.json({ message: qr.message, shortcut: qr.shortcut, channel: qr.channel });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/quick-replies/by-channel/:channel
  app.get('/api/omnichannel/quick-replies/by-channel/:channel', requireAuth, (req, res) => {
    try {
      const channel = req.params.channel;
      const items = db.prepare(
        'SELECT * FROM omnichannel_quick_replies WHERE channel=? OR channel=\'all\' ORDER BY usage_count DESC, shortcut ASC'
      ).all(channel);
      res.json({ channel, quickReplies: items });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  VOICE CALLS — 10 routes
  // ============================================================

  // GET /api/omnichannel/voice/calls
  app.get('/api/omnichannel/voice/calls', requireAuth, (req, res) => {
    try {
      const { contactId, agentId, callStatus, limit, offset, from, to } = req.query;
      let sql = 'SELECT * FROM omnichannel_voice_calls WHERE 1=1', params = [];
      if (contactId) { sql += ' AND contact_id=?'; params.push(contactId); }
      if (agentId) { sql += ' AND agent_id=?'; params.push(agentId); }
      if (callStatus) { sql += ' AND call_status=?'; params.push(callStatus); }
      if (from) { sql += ' AND created_at>=?'; params.push(from); }
      if (to) { sql += ' AND created_at<=?'; params.push(to); }
      sql += ' ORDER BY created_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);
      res.json({ calls: db.prepare(sql).all(...params), limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/voice/calls
  app.post('/api/omnichannel/voice/calls/initiate', requireAuth, (req, res) => {
    try {
      const { contactId, customerId, callDirection, toNumber, fromNumber, agentId, notes, industryKey } = req.body;
      if (!callDirection || !toNumber) {
        return res.status(400).json({ error: 'callDirection and toNumber are required' });
      }

      const id = generateId('call');
      db.prepare(
        'INSERT INTO omnichannel_voice_calls (id, contact_id, customer_id, call_direction, call_status, from_number, to_number, agent_id, notes, industry_key) VALUES (?,?,?,?,?,?,?,?,?,?)'
      ).run(id, contactId || null, customerId || null, callDirection, 'initiated', fromNumber || '', toNumber, agentId || null, notes || '', industryKey || '');

      audit(req, 'voice_call_initiate', { callId: id, direction: callDirection, toNumber });
      res.json({ id, status: 'initiated', callDirection, toNumber });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/voice/calls/:id
  app.get('/api/omnichannel/voice/calls/:id', requireAuth, (req, res) => {
    try {
      const call = db.prepare('SELECT * FROM omnichannel_voice_calls WHERE id=?').get(req.params.id);
      if (!call) return res.status(404).json({ error: 'Call not found' });
      res.json(call);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/voice/calls/:id/recording
  app.get('/api/omnichannel/voice/calls/:id/recording', requireAuth, (req, res) => {
    try {
      const call = db.prepare('SELECT id, recording_url, duration_seconds FROM omnichannel_voice_calls WHERE id=?').get(req.params.id);
      if (!call) return res.status(404).json({ error: 'Call not found' });
      res.json({ callId: call.id, recordingUrl: call.recording_url, durationSeconds: call.duration_seconds });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/voice/calls/:id/transcript
  app.get('/api/omnichannel/voice/calls/:id/transcript', requireAuth, (req, res) => {
    try {
      const call = db.prepare('SELECT id, transcript, sentiment_score FROM omnichannel_voice_calls WHERE id=?').get(req.params.id);
      if (!call) return res.status(404).json({ error: 'Call not found' });
      res.json({ callId: call.id, transcript: call.transcript, sentimentScore: call.sentiment_score });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/voice/calls/:id/status
  app.put('/api/omnichannel/voice/calls/:id/status', requireAuth, (req, res) => {
    try {
      const { callStatus, durationSeconds, recordingUrl, transcript, sentimentScore } = req.body;
      const call = db.prepare('SELECT * FROM omnichannel_voice_calls WHERE id=?').get(req.params.id);
      if (!call) return res.status(404).json({ error: 'Call not found' });

      const updates = [];
      const params = [];
      if (callStatus) { updates.push('call_status=?'); params.push(callStatus); }
      if (durationSeconds !== undefined) { updates.push('duration_seconds=?'); params.push(durationSeconds); }
      if (recordingUrl) { updates.push('recording_url=?'); params.push(recordingUrl); }
      if (transcript) { updates.push('transcript=?'); params.push(transcript); }
      if (sentimentScore !== undefined) { updates.push('sentiment_score=?'); params.push(sentimentScore); }
      if (callStatus === 'completed') updates.push('duration_seconds=COALESCE(duration_seconds,?)');

      params.push(req.params.id);
      db.prepare(`UPDATE omnichannel_voice_calls SET ${updates.join(',')} WHERE id=?`).run(...params);
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/voice/calls/:id/ivr
  app.post('/api/omnichannel/voice/calls/:id/ivr', requireAuth, (req, res) => {
    try {
      const { ivrPath } = req.body;
      const call = db.prepare('SELECT * FROM omnichannel_voice_calls WHERE id=?').get(req.params.id);
      if (!call) return res.status(404).json({ error: 'Call not found' });

      const currentPath = parseJsonArr(call.ivr_path);
      currentPath.push({ ...ivrPath, timestamp: nowISO() });

      db.prepare('UPDATE omnichannel_voice_calls SET ivr_path=? WHERE id=?').run(json(currentPath), req.params.id);
      res.json({ message: 'IVR step recorded', ivrPath: currentPath });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/voice/calls/:id/notes
  app.post('/api/omnichannel/voice/calls/:id/notes', requireAuth, (req, res) => {
    try {
      const { notes } = req.body;
      if (!notes) return res.status(400).json({ error: 'notes is required' });
      const call = db.prepare('SELECT * FROM omnichannel_voice_calls WHERE id=?').get(req.params.id);
      if (!call) return res.status(404).json({ error: 'Call not found' });

      db.prepare('UPDATE omnichannel_voice_calls SET notes=? WHERE id=?').run(notes, req.params.id);
      res.json({ message: 'Notes saved' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  PUSH NOTIFICATIONS — 8 routes
  // ============================================================

  // GET /api/omnichannel/push
  app.get('/api/omnichannel/push', requireAuth, (req, res) => {
    try {
      const { contactId, status, platform, limit, offset } = req.query;
      let sql = 'SELECT * FROM omnichannel_push_notifications WHERE 1=1', params = [];
      if (contactId) { sql += ' AND contact_id=?'; params.push(contactId); }
      if (status) { sql += ' AND status=?'; params.push(status); }
      if (platform) { sql += ' AND platform=?'; params.push(platform); }
      sql += ' ORDER BY created_at DESC';
      const lim = parseInt(limit) || 50;
      const off = parseInt(offset) || 0;
      sql += ' LIMIT ? OFFSET ?';
      params.push(lim, off);
      res.json({ notifications: db.prepare(sql).all(...params), limit: lim, offset: off });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/push
  app.post('/api/omnichannel/push', requireAuth, pageCheck, (req, res) => {
    try {
      const { contactId, customerId, deviceToken, platform, title, body, icon, imageUrl, actionUrl, metadata } = req.body;
      if (!title || !body) return res.status(400).json({ error: 'title and body are required' });

      const id = generateId('push');
      db.prepare(
        'INSERT INTO omnichannel_push_notifications (id, contact_id, customer_id, device_token, platform, title, body, icon, image_url, action_url, status, metadata, industry_key) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)'
      ).run(id, contactId || null, customerId || null, deviceToken || '', platform || 'web', title, body, icon || '', imageUrl || '', actionUrl || '', 'pending', json(metadata || {}), '');

      res.json({ id, status: 'pending' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/push/:id
  app.get('/api/omnichannel/push/:id', requireAuth, (req, res) => {
    try {
      const notification = db.prepare('SELECT * FROM omnichannel_push_notifications WHERE id=?').get(req.params.id);
      if (!notification) return res.status(404).json({ error: 'Notification not found' });
      res.json(notification);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/omnichannel/push/:id
  app.put('/api/omnichannel/push/:id', requireAuth, (req, res) => {
    try {
      const existing = db.prepare('SELECT * FROM omnichannel_push_notifications WHERE id=?').get(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Notification not found' });

      const fields = [];
      const params = [];
      const allowed = ['device_token','platform','title','body','icon','image_url','action_url','status'];
      for (const f of allowed) {
        if (req.body[f] !== undefined) {
          fields.push(`${f}=?`);
          params.push(req.body[f]);
        }
      }
      if (fields.length === 0) return res.status(400).json({ error: 'No valid fields provided' });
      params.push(req.params.id);
      db.prepare(`UPDATE omnichannel_push_notifications SET ${fields.join(',')} WHERE id=?`).run(...params);
      res.json({ message: 'Updated' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/push/:id
  app.delete('/api/omnichannel/push/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM omnichannel_push_notifications WHERE id=?').run(req.params.id);
      res.json({ message: 'Deleted' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/push/stats
  app.get('/api/omnichannel/push/stats', requireAuth, (req, res) => {
    try {
      const total = db.prepare('SELECT COUNT(*) as cnt FROM omnichannel_push_notifications').get().cnt;
      const pending = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_push_notifications WHERE status='pending'").get().cnt;
      const sent = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_push_notifications WHERE status='sent'").get().cnt;
      const read = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_push_notifications WHERE status='read'").get().cnt;
      const clicked = db.prepare("SELECT COUNT(*) as cnt FROM omnichannel_push_notifications WHERE clicked_at IS NOT NULL").get().cnt;

      res.json({ total, pending, sent, read, clicked });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/push/:id/click
  app.post('/api/omnichannel/push/:id/click', (req, res) => {
    try {
      const notification = db.prepare('SELECT * FROM omnichannel_push_notifications WHERE id=?').get(req.params.id);
      if (!notification) return res.status(404).json({ error: 'Notification not found' });

      db.prepare("UPDATE omnichannel_push_notifications SET status='read', read_at=?, clicked_at=? WHERE id=?").run(nowISO(), nowISO(), req.params.id);
      res.json({ actionUrl: notification.action_url || '/' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  CONTACT MAPPING — 8 routes
  // ============================================================

  // GET /api/omnichannel/contact-mapping
  app.get('/api/omnichannel/contact-mapping', requireAuth, (req, res) => {
    try {
      const { primaryContactId, channel } = req.query;
      let sql = 'SELECT * FROM omnichannel_contact_mapping WHERE 1=1', params = [];
      if (primaryContactId) { sql += ' AND primary_contact_id=?'; params.push(primaryContactId); }
      if (channel) { sql += ' AND channel=?'; params.push(channel); }
      sql += ' ORDER BY created_at DESC';
      res.json({ mappings: db.prepare(sql).all(...params) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/contact-mapping/:primaryContactId
  app.get('/api/omnichannel/contact-mapping/:primaryContactId', requireAuth, (req, res) => {
    try {
      const mappings = db.prepare('SELECT * FROM omnichannel_contact_mapping WHERE primary_contact_id=?').all(req.params.primaryContactId);
      res.json({ primaryContactId: req.params.primaryContactId, mappings });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/contact-mapping
  app.post('/api/omnichannel/contact-mapping', requireAuth, (req, res) => {
    try {
      const { primaryContactId, channel, channelContactId, channelUsername, channelMetadata } = req.body;
      if (!primaryContactId || !channel || !channelContactId) {
        return res.status(400).json({ error: 'primaryContactId, channel, and channelContactId are required' });
      }
      if (!isValidChannel(channel)) {
        return res.status(400).json({ error: 'Invalid channel: ' + channel });
      }

      const existing = db.prepare(
        'SELECT * FROM omnichannel_contact_mapping WHERE primary_contact_id=? AND channel=?'
      ).get(primaryContactId, channel);

      if (existing) {
        db.prepare(
          'UPDATE omnichannel_contact_mapping SET channel_contact_id=?, channel_username=?, channel_metadata=?, verified=?, last_active_at=? WHERE id=?'
        ).run(channelContactId, channelUsername || existing.channel_username, json(channelMetadata || {}), 0, nowISO(), existing.id);
        return res.json({ id: existing.id, message: 'Updated existing mapping' });
      }

      const id = generateId('cmap');
      db.prepare(
        'INSERT INTO omnichannel_contact_mapping (id, primary_contact_id, channel, channel_contact_id, channel_username, channel_metadata, verified, last_active_at) VALUES (?,?,?,?,?,?,?,?)'
      ).run(id, primaryContactId, channel, channelContactId, channelUsername || '', json(channelMetadata || {}), 0, nowISO());

      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/contact-mapping/link
  app.post('/api/omnichannel/contact-mapping/link', requireAuth, (req, res) => {
    try {
      const { primaryContactId, channel, channelContactId, channelUsername, channelMetadata } = req.body;
      if (!primaryContactId || !channel || !channelContactId) {
        return res.status(400).json({ error: 'primaryContactId, channel, and channelContactId are required' });
      }

      const existing = db.prepare(
        'SELECT * FROM omnichannel_contact_mapping WHERE primary_contact_id=? AND channel=?'
      ).get(primaryContactId, channel);

      if (existing) {
        db.prepare(
          'UPDATE omnichannel_contact_mapping SET channel_contact_id=?, channel_metadata=?, last_active_at=? WHERE id=?'
        ).run(channelContactId, json(channelMetadata || {}), nowISO(), existing.id);
        return res.json({ id: existing.id, message: 'Linked channel updated' });
      }

      const id = generateId('cmap');
      db.prepare(
        'INSERT INTO omnichannel_contact_mapping (id, primary_contact_id, channel, channel_contact_id, channel_username, channel_metadata, last_active_at) VALUES (?,?,?,?,?,?,?)'
      ).run(id, primaryContactId, channel, channelContactId, channelUsername || '', json(channelMetadata || {}), nowISO());

      audit(req, 'contact_map_link', { contactId: primaryContactId, channel, channelContactId });
      res.json({ id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/contact-mapping/:id/verify
  app.post('/api/omnichannel/contact-mapping/:id/verify', requireAuth, (req, res) => {
    try {
      const mapping = db.prepare('SELECT * FROM omnichannel_contact_mapping WHERE id=?').get(req.params.id);
      if (!mapping) return res.status(404).json({ error: 'Mapping not found' });

      db.prepare('UPDATE omnichannel_contact_mapping SET verified=1 WHERE id=?').run(req.params.id);
      audit(req, 'contact_map_verify', { mappingId: req.params.id, channel: mapping.channel });
      res.json({ message: 'Verified', verified: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/contact-mapping/:id
  app.delete('/api/omnichannel/contact-mapping/:id', requireAuth, (req, res) => {
    try {
      db.prepare('DELETE FROM omnichannel_contact_mapping WHERE id=?').run(req.params.id);
      res.json({ message: 'Unlinked' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/omnichannel/contact-mapping/unlink/:primaryContactId/:channel
  app.delete('/api/omnichannel/contact-mapping/unlink/:primaryContactId/:channel', requireAuth, (req, res) => {
    try {
      const mapping = db.prepare(
        'SELECT * FROM omnichannel_contact_mapping WHERE primary_contact_id=? AND channel=?'
      ).get(req.params.primaryContactId, req.params.channel);
      if (!mapping) return res.status(404).json({ error: 'Mapping not found' });

      db.prepare('DELETE FROM omnichannel_contact_mapping WHERE id=?').run(mapping.id);
      res.json({ message: 'Unlinked' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/contact-mapping/stats/:contactId
  app.get('/api/omnichannel/contact-mapping/stats/:contactId', requireAuth, (req, res) => {
    try {
      const mappings = db.prepare('SELECT * FROM omnichannel_contact_mapping WHERE primary_contact_id=?').all(req.params.contactId);
      const stats = mappings.map(m => ({
        channel: m.channel,
        channelContactId: m.channel_contact_id,
        channelUsername: m.channel_username,
        verified: !!m.verified,
        lastActiveAt: m.last_active_at,
      }));
      res.json({ contactId: req.params.contactId, mappings: stats, totalChannels: stats.length });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // ============================================================
  //  UTILITY ROUTES
  // ============================================================

  // GET /api/omnichannel/channels
  app.get('/api/omnichannel/channels', requireAuth, (req, res) => {
    try {
      const channels = VALID_CHANNELS.map(ch => ({
        name: ch,
        ...CHANNEL_HANDLERS[ch],
      }));
      res.json({ channels });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/omnichannel/lead-score/:contactId
  app.get('/api/omnichannel/lead-score/:contactId', requireAuth, (req, res) => {
    try {
      const score = calculateLeadScoreFromConversation(req.params.contactId);
      res.json({ contactId: req.params.contactId, score, level: score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/intent
  app.post('/api/omnichannel/intent', requireAuth, (req, res) => {
    try {
      const { messageText } = req.body;
      if (!messageText) return res.status(400).json({ error: 'messageText is required' });
      const intent = detectIntent(messageText);
      res.json({ intent, messageText: messageText.substring(0, 500) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST /api/omnichannel/best-channel
  app.post('/api/omnichannel/best-channel', requireAuth, (req, res) => {
    try {
      const { contactId, messageType } = req.body;
      if (!contactId) return res.status(400).json({ error: 'contactId is required' });
      const channel = selectBestChannel(contactId, messageType || 'general');
      res.json({ contactId, bestChannel: channel, messageType });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

module.exports = { schema, seed, init };
