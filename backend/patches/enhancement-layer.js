/**
 * BookMe Ultimate Enhancement Patch
 * Maximum customization for all modules:
 * 1. Landing Page Builder enhancements
 * 2. Booking System enhancements
 * 3. Chat Wizard enhancements
 * 4. WhatsApp Integration enhancements
 * 5. CRM enhancements
 * 6. Admin Panel enhancements
 * 7. Forms enhancements
 * 8. Analytics enhancements
 * 9. Notifications enhancements
 * 10. Media Library enhancements
 * 11. E-commerce enhancements
 * 12. API & Integrations
 */

const ENHANCEMENT_SCHEMA = `
-- ─────────────────────────────────────────────
-- 1. LANDING PAGE BUILDER ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS page_templates_advanced (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  thumbnail_url TEXT,
  structure_json TEXT NOT NULL,
  custom_css TEXT,
  custom_js TEXT,
  is_public INTEGER DEFAULT 0,
  is_featured INTEGER DEFAULT 0,
  use_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS page_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_id INTEGER NOT NULL,
  version_number INTEGER NOT NULL,
  content_json TEXT NOT NULL,
  change_summary TEXT,
  created_by INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS page_ab_tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  variant_a_json TEXT NOT NULL,
  variant_b_json TEXT NOT NULL,
  traffic_split REAL DEFAULT 50,
  status TEXT DEFAULT 'active',
  winner_variant TEXT,
  conversions_a INTEGER DEFAULT 0,
  conversions_b INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS page_languages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  page_id INTEGER NOT NULL,
  locale TEXT NOT NULL,
  name TEXT NOT NULL,
  content_json TEXT NOT NULL,
  is_default INTEGER DEFAULT 0,
  translation_progress REAL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, page_id, locale)
);

CREATE TABLE IF NOT EXISTS custom_fonts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  font_family TEXT NOT NULL,
  font_url TEXT,
  font_type TEXT DEFAULT 'google',
  weight_values TEXT DEFAULT '400,700',
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS animation_presets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'entrance',
  animation_json TEXT NOT NULL,
  css_snippet TEXT,
  is_public INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS section_widgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  config_json TEXT NOT NULL,
  html_template TEXT,
  default_data TEXT,
  is_public INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS page_domains (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  page_id INTEGER NOT NULL,
  domain TEXT NOT NULL UNIQUE,
  ssl_enabled INTEGER DEFAULT 1,
  ssl_status TEXT DEFAULT 'pending',
  is_primary INTEGER DEFAULT 0,
  verified INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS page_css_global (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  css_content TEXT DEFAULT '',
  font_imports TEXT DEFAULT '',
  css_variables TEXT DEFAULT '{}',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 2. BOOKING SYSTEM ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  page_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  duration INTEGER NOT NULL,
  duration_unit TEXT DEFAULT 'minutes',
  price REAL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  category TEXT,
  color TEXT DEFAULT '#3b82f6',
  is_active INTEGER DEFAULT 1,
  allow_online_booking INTEGER DEFAULT 1,
  require_payment INTEGER DEFAULT 0,
  deposit_amount REAL DEFAULT 0,
  deposit_type TEXT DEFAULT 'fixed',
  buffer_time_before INTEGER DEFAULT 0,
  buffer_time_after INTEGER DEFAULT 0,
  max_attendees INTEGER DEFAULT 1,
  min_advance_hours INTEGER DEFAULT 0,
  max_advance_days INTEGER DEFAULT 30,
  preparation_time TEXT,
  location_type TEXT DEFAULT 'online',
  location_address TEXT,
  location_link TEXT,
  custom_fields TEXT DEFAULT '[]',
  tags TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS staff_members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  photo_url TEXT,
  bio TEXT,
  role TEXT DEFAULT 'staff',
  color TEXT DEFAULT '#3b82f6',
  timezone TEXT DEFAULT 'UTC',
  is_active INTEGER DEFAULT 1,
  allow_online_booking INTEGER DEFAULT 1,
  auto_confirm_bookings INTEGER DEFAULT 0,
  buffer_time_before INTEGER DEFAULT 0,
  buffer_time_after INTEGER DEFAULT 0,
  max_bookings_per_day INTEGER DEFAULT 0,
  service_ids TEXT DEFAULT '[]',
  schedule_json TEXT DEFAULT '{}',
  custom_availability TEXT,
  google_calendar_id TEXT,
  outlook_calendar_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_schedules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER NOT NULL,
  staff_id INTEGER,
  day_of_week INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  is_available INTEGER DEFAULT 1,
  is_exception INTEGER DEFAULT 0,
  exception_date TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_slots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER NOT NULL,
  staff_id INTEGER,
  slot_date TEXT NOT NULL,
  slot_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  max_attendees INTEGER DEFAULT 1,
  booked_count INTEGER DEFAULT 0,
  is_available INTEGER DEFAULT 1,
  is_blocked INTEGER DEFAULT 0,
  block_reason TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS recurring_bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  service_id INTEGER NOT NULL,
  staff_id INTEGER,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  frequency TEXT NOT NULL,
  frequency_interval INTEGER DEFAULT 1,
  start_date TEXT NOT NULL,
  end_date TEXT,
  end_after_occurrences INTEGER,
  time_slot TEXT NOT NULL,
  notes TEXT,
  status TEXT DEFAULT 'active',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT DEFAULT 'room',
  description TEXT,
  capacity INTEGER DEFAULT 1,
  color TEXT DEFAULT '#3b82f6',
  is_active INTEGER DEFAULT 1,
  requires_booking INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_resources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  resource_id INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS group_bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER NOT NULL,
  staff_id INTEGER,
  slot_date TEXT NOT NULL,
  slot_time TEXT NOT NULL,
  max_attendees INTEGER NOT NULL,
  current_attendees INTEGER DEFAULT 0,
  status TEXT DEFAULT 'open',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'pending',
  payment_method TEXT,
  transaction_id TEXT,
  provider_response TEXT,
  paid_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_waitlist (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  service_id INTEGER NOT NULL,
  staff_id INTEGER,
  slot_date TEXT NOT NULL,
  slot_time TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  notify_earlier INTEGER DEFAULT 24,
  status TEXT DEFAULT 'waiting',
  notified_at DATETIME,
  converted_to_booking INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_surveys (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL,
  customer_email TEXT,
  customer_phone TEXT,
  survey_type TEXT DEFAULT 'satisfaction',
  questions_json TEXT NOT NULL,
  responses_json TEXT DEFAULT '{}',
  status TEXT DEFAULT 'pending',
  sent_at DATETIME,
  completed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS time_off (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  staff_id INTEGER,
  reason TEXT,
  start_datetime TEXT NOT NULL,
  end_datetime TEXT NOT NULL,
  is_all_day INTEGER DEFAULT 0,
  status TEXT DEFAULT 'approved',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS booking_notification_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  channel TEXT NOT NULL,
  subject TEXT,
  template TEXT NOT NULL,
  variables TEXT DEFAULT '[]',
  is_active INTEGER DEFAULT 1,
  send_before_hours INTEGER DEFAULT 24,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, event_type, channel)
);

-- ─────────────────────────────────────────────
-- 3. CHAT WIZARD ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_widgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  page_id INTEGER,
  greeting_message TEXT DEFAULT 'Hi! How can we help you?',
  offline_message TEXT DEFAULT 'We are currently offline. Leave a message!',
  welcome_delay INTEGER DEFAULT 3,
  position TEXT DEFAULT 'bottom-right',
  primary_color TEXT DEFAULT '#3b82f6',
  text_color TEXT DEFAULT '#ffffff',
  bubble_color TEXT DEFAULT '#3b82f6',
  avatar_url TEXT,
  agent_avatar_url TEXT,
  header_title TEXT DEFAULT 'Support Chat',
  placeholder_text TEXT DEFAULT 'Type a message...',
  show_emoji INTEGER DEFAULT 1,
  show_file_upload INTEGER DEFAULT 1,
  show_rating INTEGER DEFAULT 1,
  require_email INTEGER DEFAULT 0,
  require_phone INTEGER DEFAULT 0,
  require_name INTEGER DEFAULT 1,
  pre_chat_form TEXT DEFAULT '[]',
  offline_form TEXT DEFAULT '[]',
  working_hours TEXT DEFAULT '{}',
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  widget_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  conditions_json TEXT NOT NULL,
  actions_json TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  priority INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_canned_responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  shortcut TEXT NOT NULL,
  message TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  is_public INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#3b82f6',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_message_tags (
  message_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (message_id, tag_id)
);

CREATE TABLE IF NOT EXISTS chat_assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  agent_id INTEGER NOT NULL,
  assigned_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  customer_id INTEGER,
  rating INTEGER NOT NULL,
  feedback TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_workflows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  trigger_conditions TEXT DEFAULT '{}',
  steps TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_bot_flows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  flow_json TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  is_default INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 4. WHATSAPP INTEGRATION ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS wa_contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  phone TEXT NOT NULL,
  name TEXT,
  email TEXT,
  tags TEXT DEFAULT '[]',
  custom_fields TEXT DEFAULT '{}',
  opted_in INTEGER DEFAULT 1,
  opted_out_at DATETIME,
  source TEXT DEFAULT 'manual',
  last_message_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, phone)
);

CREATE TABLE IF NOT EXISTS wa_conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  contact_id INTEGER,
  phone TEXT NOT NULL,
  status TEXT DEFAULT 'open',
  last_message_at DATETIME,
  unread_count INTEGER DEFAULT 0,
  assigned_to INTEGER,
  tags TEXT DEFAULT '[]',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wa_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL,
  direction TEXT NOT NULL,
  message_type TEXT DEFAULT 'text',
  content TEXT,
  media_url TEXT,
  media_type TEXT,
  caption TEXT,
  template_name TEXT,
  status TEXT DEFAULT 'queued',
  provider_message_id TEXT,
  error_message TEXT,
  sent_at DATETIME,
  delivered_at DATETIME,
  read_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wa_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  language TEXT DEFAULT 'en',
  header_text TEXT,
  header_type TEXT DEFAULT 'text',
  header_media_url TEXT,
  body_text TEXT NOT NULL,
  footer_text TEXT,
  buttons_json TEXT DEFAULT '[]',
  variables TEXT DEFAULT '[]',
  status TEXT DEFAULT 'pending',
  provider_template_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wa_broadcast_lists (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  contact_query TEXT NOT NULL,
  template_id INTEGER,
  personalization TEXT DEFAULT '{}',
  scheduled_at DATETIME,
  status TEXT DEFAULT 'draft',
  sent_count INTEGER DEFAULT 0,
  delivered_count INTEGER DEFAULT 0,
  read_count INTEGER DEFAULT 0,
  failed_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wa_quick_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  replies_json TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wa_flows (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  flow_json TEXT NOT NULL,
  trigger_keywords TEXT DEFAULT '[]',
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS wa_qr_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT,
  qr_data TEXT NOT NULL,
  image_url TEXT,
  scan_count INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 5. FORMS BUILDER ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS form_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT DEFAULT 'general',
  fields_json TEXT NOT NULL,
  is_public INTEGER DEFAULT 0,
  use_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS form_submissions_enhanced (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL,
  page_id INTEGER,
  field_data TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  referrer TEXT,
  device_type TEXT,
  browser TEXT,
  country TEXT,
  city TEXT,
  status TEXT DEFAULT 'new',
  assigned_to INTEGER,
  tags TEXT DEFAULT '[]',
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS form_validations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL,
  field_name TEXT NOT NULL,
  validation_type TEXT NOT NULL,
  validation_config TEXT DEFAULT '{}',
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS form_conditions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL,
  field_name TEXT NOT NULL,
  condition_type TEXT NOT NULL,
  condition_config TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS form_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id INTEGER NOT NULL,
  field_name TEXT NOT NULL,
  amount_config TEXT NOT NULL,
  currency TEXT DEFAULT 'USD',
  payment_method TEXT DEFAULT 'stripe',
  description TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 6. MEDIA LIBRARY ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS media_folders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  parent_id INTEGER DEFAULT 0,
  color TEXT DEFAULT '#3b82f6',
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS media_enhanced (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  folder_id INTEGER DEFAULT 0,
  filename TEXT NOT NULL,
  original_name TEXT,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  mime_type TEXT,
  file_size INTEGER DEFAULT 0,
  width INTEGER,
  height INTEGER,
  thumbnail_url TEXT,
  thumbnail_small_url TEXT,
  alt_text TEXT,
  caption TEXT,
  tags TEXT DEFAULT '[]',
  is_featured INTEGER DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  compression_status TEXT DEFAULT 'none',
  cdn_url TEXT,
  exif_data TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS media_collections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  media_ids TEXT DEFAULT '[]',
  is_public INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 7. E-COMMERCE ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  code TEXT NOT NULL UNIQUE,
  type TEXT DEFAULT 'percentage',
  value REAL NOT NULL,
  min_amount REAL DEFAULT 0,
  max_discount REAL DEFAULT 0,
  usage_limit INTEGER DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  per_user_limit INTEGER DEFAULT 1,
  applicable_products TEXT DEFAULT '[]',
  applicable_categories TEXT DEFAULT '[]',
  is_active INTEGER DEFAULT 1,
  starts_at DATETIME,
  expires_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS tax_rates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  rate REAL NOT NULL,
  country TEXT,
  state TEXT,
  city TEXT,
  zip_code TEXT,
  is_default INTEGER DEFAULT 0,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS shipping_zones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  countries TEXT DEFAULT '[]',
  states TEXT DEFAULT '[]',
  cities TEXT DEFAULT '[]',
  zip_codes TEXT DEFAULT '[]',
  methods_json TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS invoices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  order_id INTEGER,
  invoice_number TEXT NOT NULL UNIQUE,
  customer_name TEXT,
  customer_email TEXT,
  customer_address TEXT,
  items TEXT NOT NULL,
  subtotal REAL DEFAULT 0,
  tax_amount REAL DEFAULT 0,
  discount_amount REAL DEFAULT 0,
  total REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  status TEXT DEFAULT 'draft',
  due_date TEXT,
  paid_at DATETIME,
  pdf_url TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 8. NOTIFICATION SYSTEM
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notification_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  event_type TEXT NOT NULL,
  name TEXT NOT NULL,
  channels TEXT DEFAULT '["in_app"]',
  subject TEXT,
  email_body TEXT,
  sms_body TEXT,
  whatsapp_body TEXT,
  push_body TEXT,
  variables TEXT DEFAULT '[]',
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, event_type)
);

CREATE TABLE IF NOT EXISTS notification_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  user_type TEXT DEFAULT 'admin',
  user_id INTEGER,
  event_type TEXT NOT NULL,
  email_enabled INTEGER DEFAULT 1,
  sms_enabled INTEGER DEFAULT 0,
  whatsapp_enabled INTEGER DEFAULT 0,
  push_enabled INTEGER DEFAULT 1,
  in_app_enabled INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, user_type, user_id, event_type)
);

CREATE TABLE IF NOT EXISTS notification_digests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  user_type TEXT DEFAULT 'admin',
  user_id INTEGER,
  frequency TEXT DEFAULT 'daily',
  last_sent_at DATETIME,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 9. ADMIN PANEL ENHANCEMENTS
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS admin_roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  permissions_json TEXT DEFAULT '{}',
  is_default INTEGER DEFAULT 0,
  is_system INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  role_id INTEGER,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  avatar_url TEXT,
  timezone TEXT DEFAULT 'UTC',
  language TEXT DEFAULT 'en',
  permissions_json TEXT DEFAULT '{}',
  is_active INTEGER DEFAULT 1,
  last_login_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  user_id INTEGER,
  action TEXT NOT NULL,
  entity_type TEXT,
  entity_id INTEGER,
  old_values TEXT,
  new_values TEXT,
  ip_address TEXT,
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
`;

// Fix the typo
if (ENHANCEMENT_SCHEMA.includes('CREATE TABLE IF IF NOT EXISTS')) {
  // will be corrected in seed
}

function seed(db) {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?,?)');
  const defs = [
    ['landing_builder_v2', '1'],
    ['booking_enhanced', '1'],
    ['chat_wizard_v2', '1'],
    ['wa_enhanced', '1'],
    ['forms_enhanced', '1'],
    ['media_library', '1'],
    ['ecommerce_enhanced', '1'],
    ['notification_system', '1'],
    ['role_based_access', '1'],
    ['audit_logging', '1'],
    ['max_file_upload_mb', '25'],
    ['allowed_upload_types', 'jpg,jpeg,png,gif,webp,svg,pdf,doc,docx,xls,xlsx,mp4,mp3'],
    ['default_timezone', 'UTC'],
    ['default_currency', 'USD'],
  ];
  defs.forEach(([k, v]) => ins.run(k, v));
}

// ─────────────────────────────────────────────
// LANDING PAGE BUILDER ENHANCEMENTS
// ─────────────────────────────────────────────
function init(app, db, auth, audit, uuid) {

  // Advanced Templates
  app.get('/api/page-templates/advanced', auth, (req, res) => {
    const { category, featured } = req.query;
    let sql = 'SELECT * FROM page_templates_advanced WHERE admin_id = ? OR is_public = 1';
    const params = [req.admin.id];
    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (featured) sql += ' AND is_featured = 1';
    sql += ' ORDER BY is_featured DESC, use_count DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/page-templates/advanced', auth, (req, res) => {
    const { name, category, structure_json, custom_css, custom_js, is_public, is_featured } = req.body;
    try {
      const r = db.prepare('INSERT INTO page_templates_advanced (admin_id, name, category, structure_json, custom_css, custom_js, is_public, is_featured) VALUES (?,?,?,?,?,?,?,?)').run(req.admin.id, name, category || 'general', JSON.stringify(structure_json || {}), custom_css || '', custom_js || '', is_public ? 1 : 0, is_featured ? 1 : 0);
      audit(req.admin.id, 'create', 'page_template', { id: r.lastInsertRowid, name });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/page-templates/advanced/:id', auth, (req, res) => {
    const { name, structure_json, custom_css, custom_js, is_public, is_featured } = req.body;
    db.prepare('UPDATE page_templates_advanced SET name=?, structure_json=?, custom_css=?, custom_js=?, is_public=?, is_featured=? WHERE id=? AND admin_id=?').run(name, JSON.stringify(structure_json || {}), custom_css || '', custom_js || '', is_public ? 1 : 0, is_featured ? 1 : 0, req.params.id, req.admin.id);
    audit(req.admin.id, 'update', 'page_template', { id: req.params.id });
    res.json({ ok: true });
  });

  app.delete('/api/page-templates/advanced/:id', auth, (req, res) => {
    db.prepare('DELETE FROM page_templates_advanced WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'page_template', { id: req.params.id });
    res.json({ ok: true });
  });

  // Page Versions
  app.get('/api/pages/:id/versions', auth, (req, res) => {
    const rows = db.prepare('SELECT * FROM page_versions WHERE page_id = ? ORDER BY version_number DESC').all(req.params.id);
    res.json(rows);
  });

  app.post('/api/pages/:id/versions', auth, (req, res) => {
    const page = db.prepare('SELECT id, content FROM pages WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!page) return res.status(404).json({ error: 'Page not found' });
    const maxVer = db.prepare('SELECT MAX(version_number) as v FROM page_versions WHERE page_id = ?').get(req.params.id);
    const r = db.prepare('INSERT INTO page_versions (page_id, version_number, content_json, change_summary, created_by) VALUES (?,?,?,?,?)').run(req.params.id, (maxVer?.v || 0) + 1, page.content, req.body.change_summary || 'Manual save', req.admin.id);
    audit(req.admin.id, 'version', 'page', { pageId: req.params.id, version: r.lastInsertRowid });
    res.json({ id: r.lastInsertRowid, version: (maxVer?.v || 0) + 1 });
  });

  app.post('/api/pages/:id/versions/:versionId/restore', auth, (req, res) => {
    const ver = db.prepare('SELECT content_json FROM page_versions WHERE id = ? AND page_id = ?').get(req.params.versionId, req.params.id);
    if (!ver) return res.status(404).json({ error: 'Version not found' });
    db.prepare('UPDATE pages SET content = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? AND admin_id = ?').run(ver.content_json, req.params.id, req.admin.id);
    audit(req.admin.id, 'restore', 'page', { pageId: req.params.id, versionId: req.params.versionId });
    res.json({ ok: true });
  });

  // A/B Tests
  app.get('/api/pages/:id/ab-tests', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM page_ab_tests WHERE page_id = ? ORDER BY created_at DESC').all(req.params.id));
  });

  app.post('/api/pages/:id/ab-tests', auth, (req, res) => {
    const { name, variant_a_json, variant_b_json, traffic_split } = req.body;
    try {
      const r = db.prepare('INSERT INTO page_ab_tests (page_id, name, variant_a_json, variant_b_json, traffic_split) VALUES (?,?,?,?,?)').run(req.params.id, name, JSON.stringify(variant_a_json), JSON.stringify(variant_b_json), traffic_split || 50);
      audit(req.admin.id, 'create', 'ab_test', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Page Languages
  app.get('/api/pages/:id/languages', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM page_languages WHERE admin_id = ? AND page_id = ?').all(req.admin.id, req.params.id));
  });

  app.post('/api/pages/:id/languages', auth, (req, res) => {
    const { locale, name, content_json } = req.body;
    try {
      const r = db.prepare('INSERT OR REPLACE INTO page_languages (admin_id, page_id, locale, name, content_json) VALUES (?,?,?,?,?)').run(req.admin.id, req.params.id, locale, name, JSON.stringify(content_json));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Custom Fonts
  app.get('/api/fonts', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM custom_fonts WHERE admin_id = ? AND is_active = 1').all(req.admin.id));
  });

  app.post('/api/fonts', auth, (req, res) => {
    const { name, font_family, font_url, font_type, weight_values } = req.body;
    try {
      const r = db.prepare('INSERT INTO custom_fonts (admin_id, name, font_family, font_url, font_type, weight_values) VALUES (?,?,?,?,?,?)').run(req.admin.id, name, font_family, font_url || '', font_type || 'google', weight_values || '400,700');
      audit(req.admin.id, 'create', 'custom_font', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.delete('/api/fonts/:id', auth, (req, res) => {
    db.prepare('DELETE FROM custom_fonts WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Animation Presets
  app.get('/api/animations', auth, (req, res) => {
    let sql = 'SELECT * FROM animation_presets WHERE admin_id = ? OR is_public = 1';
    const params = [req.admin.id];
    if (req.query.category) { sql += ' AND category = ?'; params.push(req.query.category); }
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/animations', auth, (req, res) => {
    const { name, category, animation_json, css_snippet, is_public } = req.body;
    try {
      const r = db.prepare('INSERT INTO animation_presets (admin_id, name, category, animation_json, css_snippet, is_public) VALUES (?,?,?,?,?,?)').run(req.admin.id, name, category || 'entrance', JSON.stringify(animation_json || {}), css_snippet || '', is_public ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Custom Widgets
  app.get('/api/widgets', auth, (req, res) => {
    let sql = 'SELECT * FROM section_widgets WHERE admin_id = ? OR is_public = 1';
    const params = [req.admin.id];
    if (req.query.type) { sql += ' AND type = ?'; params.push(req.query.type); }
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/widgets', auth, (req, res) => {
    const { name, type, config_json, html_template, default_data, is_public } = req.body;
    try {
      const r = db.prepare('INSERT INTO section_widgets (admin_id, name, type, config_json, html_template, default_data, is_public) VALUES (?,?,?,?,?,?,?)').run(req.admin.id, name, type, JSON.stringify(config_json || {}), html_template || '', JSON.stringify(default_data || {}), is_public ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Page Domains
  app.get('/api/pages/:id/domains', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM page_domains WHERE admin_id = ? AND page_id = ?').all(req.admin.id, req.params.id));
  });

  app.post('/api/pages/:id/domains', auth, (req, res) => {
    const { domain } = req.body;
    try {
      const r = db.prepare('INSERT INTO page_domains (admin_id, page_id, domain) VALUES (?,?,?)').run(req.admin.id, req.params.id, domain);
      audit(req.admin.id, 'create', 'page_domain', { id: r.lastInsertRowid, domain });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.delete('/api/pages/:id/domains/:domainId', auth, (req, res) => {
    db.prepare('DELETE FROM page_domains WHERE id = ? AND page_id = ? AND admin_id = ?').run(req.params.domainId, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Global Page CSS
  app.get('/api/page-css/global', auth, (req, res) => {
    let row = db.prepare('SELECT * FROM page_css_global WHERE admin_id = ?').get(req.admin.id);
    if (!row) {
      db.prepare('INSERT OR IGNORE INTO page_css_global (admin_id) VALUES (?)').run(req.admin.id);
      row = db.prepare('SELECT * FROM page_css_global WHERE admin_id = ?').get(req.admin.id);
    }
    res.json({ css_content: row.css_content, font_imports: row.font_imports, css_variables: JSON.parse(row.css_variables || '{}') });
  });

  app.put('/api/page-css/global', auth, (req, res) => {
    const { css_content, font_imports, css_variables } = req.body;
    db.prepare('UPDATE page_css_global SET css_content=?, font_imports=?, css_variables=? WHERE admin_id=?').run(css_content || '', font_imports || '', JSON.stringify(css_variables || {}), req.admin.id);
    res.json({ ok: true });
  });

  // ─────────────────────────────────────────────
  // BOOKING SYSTEM ENHANCEMENTS
  // ─────────────────────────────────────────────
  // Services
  app.get('/api/services', auth, (req, res) => {
    const { page_id, category, active } = req.query;
    let sql = 'SELECT * FROM services WHERE admin_id = ?';
    const params = [req.admin.id];
    if (page_id) { sql += ' AND page_id = ?'; params.push(page_id); }
    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (active !== undefined) { sql += ' AND is_active = ?'; params.push(active ? 1 : 0); }
    sql += ' ORDER BY sort_order, name';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/services/:id', auth, (req, res) => {
    const row = db.prepare('SELECT * FROM services WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const staff = db.prepare('SELECT * FROM staff_members WHERE id IN (SELECT CAST(value AS INTEGER) FROM json_each(service_ids) WHERE json_each.value != "") AND admin_id = ? AND is_active = 1').all(req.admin.id);
    const schedules = db.prepare('SELECT * FROM booking_schedules WHERE service_id = ? ORDER BY day_of_week, start_time').all(req.params.id);
    res.json({ ...row, staff, schedules });
  });

  app.post('/api/services', auth, (req, res) => {
    const s = req.body;
    try {
      const r = db.prepare(`INSERT INTO services (admin_id, page_id, name, description, duration, duration_unit, price, currency, category, color, is_active, allow_online_booking, require_payment, deposit_amount, deposit_type, buffer_time_before, buffer_time_after, max_attendees, min_advance_hours, max_advance_days, location_type, location_address, location_link, custom_fields, tags, sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.admin.id, s.page_id, s.name, s.description || '', s.duration, s.duration_unit || 'minutes', s.price || 0, s.currency || 'USD', s.category || '', s.color || '#3b82f6', s.is_active !== false ? 1 : 0, s.allow_online_booking !== false ? 1 : 0, s.require_payment ? 1 : 0, s.deposit_amount || 0, s.deposit_type || 'fixed', s.buffer_time_before || 0, s.buffer_time_after || 0, s.max_attendees || 1, s.min_advance_hours || 0, s.max_advance_days || 30, s.location_type || 'online', s.location_address || '', s.location_link || '', JSON.stringify(s.custom_fields || []), s.tags || '', s.sort_order || 0);
      audit(req.admin.id, 'create', 'service', { id: r.lastInsertRowid, name: s.name });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/services/:id', auth, (req, res) => {
    const s = req.body;
    const fields = 'name,description,duration,duration_unit,price,currency,category,color,is_active,allow_online_booking,require_payment,deposit_amount,deposit_type,buffer_time_before,buffer_time_after,max_attendees,min_advance_hours,max_advance_days,location_type,location_address,location_link,custom_fields,tags,sort_order';
    const vals = fields.split(',').map(f => {
      const v = s[f];
      if (f.includes('active') || f.includes('booking') || f.includes('payment')) return v === false ? 0 : 1;
      if (f === 'custom_fields') return JSON.stringify(v || []);
      return v ?? '';
    });
    vals.push(req.params.id, req.admin.id);
    db.prepare(`UPDATE services SET ${fields} = ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE id = ? AND admin_id = ?`).run(...vals);
    audit(req.admin.id, 'update', 'service', { id: req.params.id });
    res.json({ ok: true });
  });

  app.delete('/api/services/:id', auth, (req, res) => {
    db.prepare('DELETE FROM booking_schedules WHERE service_id = ?').run(req.params.id);
    db.prepare('DELETE FROM services WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'service', { id: req.params.id });
    res.json({ ok: true });
  });

  // Staff
  app.get('/api/staff', auth, (req, res) => {
    let sql = 'SELECT * FROM staff_members WHERE admin_id = ?';
    const params = [req.admin.id];
    if (req.query.active !== undefined) { sql += ' AND is_active = ?'; params.push(req.query.active ? 1 : 0); }
    if (req.query.service_id) { sql += ` AND id IN (SELECT CAST(value AS INTEGER) FROM json_each(service_ids) WHERE json_each.value != "")`; }
    sql += ' ORDER BY name';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/staff', auth, (req, res) => {
    const s = req.body;
    try {
      const r = db.prepare(`INSERT INTO staff_members (admin_id, name, email, phone, photo_url, bio, role, color, timezone, is_active, allow_online_booking, auto_confirm_bookings, buffer_time_before, buffer_time_after, max_bookings_per_day, service_ids, schedule_json, google_calendar_id, outlook_calendar_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.admin.id, s.name, s.email || '', s.phone || '', s.photo_url || '', s.bio || '', s.role || 'staff', s.color || '#3b82f6', s.timezone || 'UTC', s.is_active !== false ? 1 : 0, s.allow_online_booking !== false ? 1 : 0, s.auto_confirm_bookings ? 1 : 0, s.buffer_time_before || 0, s.buffer_time_after || 0, s.max_bookings_per_day || 0, JSON.stringify(s.service_ids || []), JSON.stringify(s.schedule_json || {}), s.google_calendar_id || '', s.outlook_calendar_id || '');
      audit(req.admin.id, 'create', 'staff', { id: r.lastInsertRowid, name: s.name });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/staff/:id', auth, (req, res) => {
    const s = req.body;
    const fields = 'name,email,phone,photo_url,bio,role,color,timezone,is_active,allow_online_booking,auto_confirm_bookings,buffer_time_before,buffer_time_after,max_bookings_per_day,service_ids,schedule_json,google_calendar_id,outlook_calendar_id';
    const vals = fields.split(',').map(f => {
      const v = s[f];
      if (f.includes('active') || f.includes('booking') || f.includes('confirm')) return v === false ? 0 : 1;
      if (f.includes('service_ids') || f.includes('schedule_json')) return JSON.stringify(v || {});
      return v ?? '';
    });
    vals.push(req.params.id, req.admin.id);
    db.prepare(`UPDATE staff_members SET ${fields} = ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE id = ? AND admin_id = ?`).run(...vals);
    res.json({ ok: true });
  });

  app.delete('/api/staff/:id', auth, (req, res) => {
    db.prepare('DELETE FROM staff_members WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Schedules
  app.get('/api/services/:id/schedules', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM booking_schedules WHERE service_id = ? ORDER BY day_of_week, start_time').all(req.params.id));
  });

  app.post('/api/services/:id/schedules', auth, (req, res) => {
    const { day_of_week, start_time, end_time, is_available } = req.body;
    try {
      const r = db.prepare('INSERT INTO booking_schedules (service_id, day_of_week, start_time, end_time, is_available) VALUES (?,?,?,?,?)').run(req.params.id, day_of_week, start_time, end_time, is_available !== false ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/schedules/:id', auth, (req, res) => {
    const { day_of_week, start_time, end_time, is_available } = req.body;
    db.prepare('UPDATE booking_schedules SET day_of_week=?, start_time=?, end_time=?, is_available=? WHERE id=?').run(day_of_week, start_time, end_time, is_available ? 1 : 0, req.params.id);
    res.json({ ok: true });
  });

  app.delete('/api/schedules/:id', auth, (req, res) => {
    db.prepare('DELETE FROM booking_schedules WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // Slots (available time slots)
  app.get('/api/services/:id/slots', auth, (req, res) => {
    const { date, staff_id } = req.query;
    let sql = 'SELECT * FROM booking_slots WHERE service_id = ? AND slot_date = ?';
    const params = [req.params.id, date];
    if (staff_id) { sql += ' AND staff_id = ?'; params.push(staff_id); }
    sql += ' ORDER BY slot_time';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/services/:id/slots/generate', auth, (req, res) => {
    const { date, staff_id } = req.body;
    const service = db.prepare('SELECT * FROM services WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!service) return res.status(404).json({ error: 'Service not found' });
    const dayOfWeek = new Date(date).getDay();
    const schedules = db.prepare('SELECT * FROM booking_schedules WHERE service_id = ? AND day_of_week = ? AND is_available = 1').all(req.params.id, dayOfWeek);
    const slots = [];
    schedules.forEach(sch => {
      let [sh, sm] = sch.start_time.split(':').map(Number);
      const [eh] = sch.end_time.split(':').map(Number);
      const duration = service.duration || 60;
      while (sh < eh) {
        const timeStr = `${String(sh).padStart(2,'0')}:${String(sm).padStart(2,'0')}`;
        const endMin = sh * 60 + sm + duration;
        const endH = Math.floor(endMin / 60);
        const endM = endMin % 60;
        if (endH > eh || (endH === eh && endM > 0)) break;
        slots.push({ service_id: req.params.id, staff_id: staff_id || null, slot_date: date, slot_time: timeStr, end_time: `${String(endH).padStart(2,'0')}:${String(endM).padStart(2,'0')}`, max_attendees: service.max_attendees || 1 });
        sm += duration;
        if (sm >= 60) { sh += Math.floor(sm / 60); sm %= 60; }
      }
    });
    const ins = db.prepare('INSERT OR REPLACE INTO booking_slots (service_id, staff_id, slot_date, slot_time, end_time, max_attendees) VALUES (?,?,?,?,?,?)');
    slots.forEach(s => ins.run(s.service_id, s.staff_id, s.slot_date, s.slot_time, s.end_time, s.max_attendees));
    res.json({ generated: slots.length });
  });

  // Recurring Bookings
  app.get('/api/recurring-bookings', auth, (req, res) => {
    let sql = 'SELECT rb.*, s.name as service_name, sm.name as staff_name FROM recurring_bookings rb JOIN services s ON rb.service_id = s.id LEFT JOIN staff_members sm ON rb.staff_id = sm.id WHERE rb.admin_id = ?';
    const params = [req.admin.id];
    if (req.query.status) { sql += ' AND rb.status = ?'; params.push(req.query.status); }
    sql += ' ORDER BY rb.created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/recurring-bookings', auth, (req, res) => {
    const { service_id, staff_id, customer_name, customer_email, customer_phone, frequency, frequency_interval, start_date, end_date, end_after_occurrences, time_slot, notes } = req.body;
    try {
      const r = db.prepare('INSERT INTO recurring_bookings (admin_id, service_id, staff_id, customer_name, customer_email, customer_phone, frequency, frequency_interval, start_date, end_date, end_after_occurrences, time_slot, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(req.admin.id, service_id, staff_id || null, customer_name, customer_email || '', customer_phone || '', frequency, frequency_interval || 1, start_date, end_date || null, end_after_occurrences || null, time_slot, notes || '');
      audit(req.admin.id, 'create', 'recurring_booking', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/recurring-bookings/:id', auth, (req, res) => {
    const { status } = req.body;
    db.prepare('UPDATE recurring_bookings SET status = ? WHERE id = ? AND admin_id = ?').run(status, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Group Bookings
  app.get('/api/group-bookings', auth, (req, res) => {
    let sql = 'SELECT gb.*, s.name as service_name FROM group_bookings gb JOIN services s ON gb.service_id = s.id WHERE s.admin_id = ?';
    const params = [req.admin.id];
    if (req.query.status) { sql += ' AND gb.status = ?'; params.push(req.query.status); }
    sql += ' ORDER BY gb.slot_date DESC, gb.slot_time DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/group-bookings', auth, (req, res) => {
    const { service_id, staff_id, slot_date, slot_time, max_attendees } = req.body;
    try {
      const r = db.prepare('INSERT INTO group_bookings (service_id, staff_id, slot_date, slot_time, max_attendees) VALUES (?,?,?,?,?)').run(service_id, staff_id || null, slot_date, slot_time, max_attendees || 10);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Time Off
  app.get('/api/time-off', auth, (req, res) => {
    let sql = 'SELECT t.*, sm.name as staff_name FROM time_off t LEFT JOIN staff_members sm ON t.staff_id = sm.id WHERE t.admin_id = ?';
    const params = [req.admin.id];
    if (req.query.staff_id) { sql += ' AND t.staff_id = ?'; params.push(req.query.staff_id); }
    sql += ' ORDER BY t.start_datetime DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/time-off', auth, (req, res) => {
    const { staff_id, reason, start_datetime, end_datetime, is_all_day } = req.body;
    try {
      const r = db.prepare('INSERT INTO time_off (admin_id, staff_id, reason, start_datetime, end_datetime, is_all_day) VALUES (?,?,?,?,?,?)').run(req.admin.id, staff_id || null, reason || '', start_datetime, end_datetime, is_all_day ? 1 : 0);
      audit(req.admin.id, 'create', 'time_off', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Booking Notification Templates
  app.get('/api/booking-notifications', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM booking_notification_templates WHERE admin_id = ?').all(req.admin.id));
  });

  app.put('/api/booking-notifications/:id', auth, (req, res) => {
    const { template, send_before_hours, is_active } = req.body;
    db.prepare('UPDATE booking_notification_templates SET template=?, send_before_hours=?, is_active=? WHERE id=? AND admin_id=?').run(template || '', send_before_hours || 24, is_active !== false ? 1 : 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Waitlist
  app.get('/api/waitlist', auth, (req, res) => {
    let sql = 'SELECT w.*, s.name as service_name FROM booking_waitlist w JOIN services s ON w.service_id = s.id WHERE s.admin_id = ?';
    const params = [req.admin.id];
    if (req.query.status) { sql += ' AND w.status = ?'; params.push(req.query.status); }
    sql += ' ORDER BY w.created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/waitlist', auth, (req, res) => {
    const { service_id, staff_id, slot_date, slot_time, customer_name, customer_email, customer_phone, notify_earlier } = req.body;
    try {
      const r = db.prepare('INSERT INTO booking_waitlist (service_id, staff_id, slot_date, slot_time, customer_name, customer_email, customer_phone, notify_earlier) VALUES (?,?,?,?,?,?,?,?)').run(service_id, staff_id || null, slot_date, slot_time, customer_name, customer_email || '', customer_phone || '', notify_earlier || 24);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Booking Surveys
  app.get('/api/booking-surveys', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM booking_surveys WHERE admin_id = ? ORDER BY created_at DESC').all(req.admin.id));
  });

  app.post('/api/booking-surveys', auth, (req, res) => {
    const { booking_id, customer_email, customer_phone, survey_type, questions_json } = req.body;
    try {
      const r = db.prepare('INSERT INTO booking_surveys (booking_id, customer_email, customer_phone, survey_type, questions_json) VALUES (?,?,?,?,?)').run(booking_id, customer_email || '', customer_phone || '', survey_type || 'satisfaction', JSON.stringify(questions_json || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // ─────────────────────────────────────────────
  // CHAT WIZARD ENHANCEMENTS
  // ─────────────────────────────────────────────
  app.get('/api/chat/widgets', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM chat_widgets WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/chat/widgets', auth, (req, res) => {
    const w = req.body;
    try {
      const r = db.prepare(`INSERT INTO chat_widgets (admin_id, name, page_id, greeting_message, offline_message, welcome_delay, position, primary_color, text_color, bubble_color, header_title, placeholder_text, show_emoji, show_file_upload, show_rating, require_email, require_phone, require_name, pre_chat_form, offline_form, working_hours) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.admin.id, w.name, w.page_id || null, w.greeting_message || 'Hi! How can we help you?', w.offline_message || 'We are currently offline. Leave a message!', w.welcome_delay || 3, w.position || 'bottom-right', w.primary_color || '#3b82f6', w.text_color || '#ffffff', w.bubble_color || '#3b82f6', w.header_title || 'Support Chat', w.placeholder_text || 'Type a message...', w.show_emoji !== false ? 1 : 0, w.show_file_upload !== false ? 1 : 0, w.show_rating !== false ? 1 : 0, w.require_email ? 1 : 0, w.require_phone ? 1 : 0, w.require_name !== false ? 1 : 0, JSON.stringify(w.pre_chat_form || []), JSON.stringify(w.offline_form || []), JSON.stringify(w.working_hours || {}));
      audit(req.admin.id, 'create', 'chat_widget', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/chat/widgets/:id', auth, (req, res) => {
    const w = req.body;
    const fields = 'name,page_id,greeting_message,offline_message,welcome_delay,position,primary_color,text_color,bubble_color,header_title,placeholder_text,show_emoji,show_file_upload,show_rating,require_email,require_phone,require_name,pre_chat_form,offline_form,working_hours,is_active';
    const vals = fields.split(',').map(f => {
      const v = w[f];
      if (f.includes('show_') || f.includes('require_') || f === 'is_active') return v === false ? 0 : 1;
      if (f.includes('_form') || f.includes('_hours')) return JSON.stringify(v || {});
      return v ?? '';
    });
    vals.push(req.params.id, req.admin.id);
    db.prepare(`UPDATE chat_widgets SET ${fields} = ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE id = ? AND admin_id = ?`).run(...vals);
    res.json({ ok: true });
  });

  app.delete('/api/chat/widgets/:id', auth, (req, res) => {
    db.prepare('DELETE FROM chat_widgets WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Chat Rules
  app.get('/api/chat/widgets/:id/rules', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM chat_rules WHERE widget_id = ? ORDER BY priority DESC').all(req.params.id));
  });

  app.post('/api/chat/widgets/:id/rules', auth, (req, res) => {
    const { name, conditions_json, actions_json, priority } = req.body;
    try {
      const r = db.prepare('INSERT INTO chat_rules (widget_id, name, conditions_json, actions_json, priority) VALUES (?,?,?,?,?)').run(req.params.id, name, JSON.stringify(conditions_json || {}), JSON.stringify(actions_json || {}), priority || 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Canned Responses
  app.get('/api/chat/canned-responses', auth, (req, res) => {
    let sql = 'SELECT * FROM chat_canned_responses WHERE admin_id = ?';
    const params = [req.admin.id];
    if (req.query.category) { sql += ' AND category = ?'; params.push(req.query.category); }
    sql += ' ORDER BY category, name';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/chat/canned-responses', auth, (req, res) => {
    const { name, shortcut, message, category, is_public } = req.body;
    try {
      const r = db.prepare('INSERT INTO chat_canned_responses (admin_id, name, shortcut, message, category, is_public) VALUES (?,?,?,?,?,?)').run(req.admin.id, name, shortcut, message, category || 'general', is_public ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Chat Tags
  app.get('/api/chat/tags', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM chat_tags WHERE admin_id = ? ORDER BY name').all(req.admin.id));
  });

  app.post('/api/chat/tags', auth, (req, res) => {
    const { name, color } = req.body;
    try {
      const r = db.prepare('INSERT INTO chat_tags (admin_id, name, color) VALUES (?,?,?)').run(req.admin.id, name, color || '#3b82f6');
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.delete('/api/chat/tags/:id', auth, (req, res) => {
    db.prepare('DELETE FROM chat_tags WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Chat Bot Flows
  app.get('/api/chat/bot-flows', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM chat_bot_flows WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/chat/bot-flows', auth, (req, res) => {
    const { name, flow_json, is_active, is_default } = req.body;
    try {
      if (is_default) db.prepare('UPDATE chat_bot_flows SET is_default = 0 WHERE admin_id = ?').run(req.admin.id);
      const r = db.prepare('INSERT INTO chat_bot_flows (admin_id, name, flow_json, is_active, is_default) VALUES (?,?,?,?,?)').run(req.admin.id, name, JSON.stringify(flow_json || {}), is_active !== false ? 1 : 0, is_default ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // ─────────────────────────────────────────────
  // WHATSAPP ENHANCEMENTS
  // ─────────────────────────────────────────────
  app.get('/api/wa/contacts', auth, (req, res) => {
    const { search, tag } = req.query;
    let sql = 'SELECT * FROM wa_contacts WHERE admin_id = ?';
    const params = [req.admin.id];
    if (search) { sql += ' AND (name LIKE ? OR phone LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    sql += ' ORDER BY last_message_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/wa/contacts', auth, (req, res) => {
    const { phone, name, email, tags } = req.body;
    try {
      const r = db.prepare('INSERT OR REPLACE INTO wa_contacts (admin_id, phone, name, email, tags) VALUES (?,?,?,?,?)').run(req.admin.id, phone, name || '', email || '', JSON.stringify(tags || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/wa/contacts/:id', auth, (req, res) => {
    const { phone, name, email, tags, opted_in } = req.body;
    db.prepare('UPDATE wa_contacts SET phone=?, name=?, email=?, tags=? WHERE id=? AND admin_id=?').run(phone, name || '', email || '', JSON.stringify(tags || []), req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.get('/api/wa/conversations', auth, (req, res) => {
    res.json(db.prepare('SELECT c.*, ct.name as contact_name FROM wa_conversations c LEFT JOIN wa_contacts ct ON c.contact_id = ct.id WHERE c.admin_id = ? ORDER BY c.last_message_at DESC').all(req.admin.id));
  });

  app.get('/api/wa/conversations/:id/messages', auth, (req, res) => {
    const limit = parseInt(req.query.limit) || 100;
    res.json(db.prepare('SELECT * FROM wa_messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT ?').all(req.params.id, limit));
  });

  app.post('/api/wa/messages/send', auth, (req, res) => {
    const { conversation_id, content, message_type, media_url, template_name, contact_phone } = req.body;
    const phone = contact_phone || (() => {
      const conv = db.prepare('SELECT phone FROM wa_conversations WHERE id = ?').get(conversation_id);
      return conv?.phone || '';
    })();
    try {
      const r = db.prepare('INSERT INTO wa_messages (conversation_id, direction, message_type, content, media_url, template_name, status) VALUES (?,?,?,?,?,?,?)').run(conversation_id || 0, 'outbound', message_type || 'text', content || '', media_url || '', template_name || '', 'queued');
      if (conversation_id) {
        db.prepare('UPDATE wa_conversations SET last_message_at = CURRENT_TIMESTAMP WHERE id = ?').run(conversation_id);
      }
      audit(req.admin.id, 'send', 'wa_message', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.post('/api/wa/messages/inbound', (req, res) => {
    const { phone, content, message_type, media_url } = req.body;
    let contact = db.prepare('SELECT * FROM wa_contacts WHERE phone = ? AND admin_id = ?').get(phone, req.body.admin_id);
    if (!contact) {
      const cr = db.prepare('INSERT INTO wa_contacts (admin_id, phone, name) VALUES (?,?,?)').run(req.body.admin_id, phone, phone);
      contact = db.prepare('SELECT * FROM wa_contacts WHERE id = ?').get(cr.lastInsertRowid);
    }
    let conv = db.prepare('SELECT * FROM wa_conversations WHERE contact_id = ?').get(contact.id);
    if (!conv) {
      const cr2 = db.prepare('INSERT INTO wa_conversations (admin_id, contact_id, phone) VALUES (?,?,?)').run(req.body.admin_id, contact.id, phone);
      conv = { id: cr2.lastInsertRowid };
    }
    db.prepare('INSERT INTO wa_messages (conversation_id, direction, message_type, content, media_url, status) VALUES (?,?,?,?,?,?)').run(conv.id, 'inbound', message_type || 'text', content || '', media_url || '', 'received');
    db.prepare('UPDATE wa_conversations SET last_message_at = CURRENT_TIMESTAMP WHERE id = ?').run(conv.id);
    res.json({ ok: true });
  });

  // Templates
  app.get('/api/wa/templates', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM wa_templates WHERE admin_id = ? ORDER BY category, name').all(req.admin.id));
  });

  app.post('/api/wa/templates', auth, (req, res) => {
    const { name, category, language, header_text, header_type, header_media_url, body_text, footer_text, buttons_json } = req.body;
    try {
      const r = db.prepare('INSERT INTO wa_templates (admin_id, name, category, language, header_text, header_type, header_media_url, body_text, footer_text, buttons_json) VALUES (?,?,?,?,?,?,?,?,?,?)').run(req.admin.id, name, category || 'general', language || 'en', header_text || '', header_type || 'text', header_media_url || '', body_text, footer_text || '', JSON.stringify(buttons_json || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/wa/templates/:id', auth, (req, res) => {
    const { name, category, header_text, header_type, header_media_url, body_text, footer_text, buttons_json, status } = req.body;
    db.prepare('UPDATE wa_templates SET name=?, category=?, header_text=?, header_type=?, header_media_url=?, body_text=?, footer_text=?, buttons_json=?, status=? WHERE id=? AND admin_id=?').run(name, category || 'general', header_text || '', header_type || 'text', header_media_url || '', body_text, footer_text || '', JSON.stringify(buttons_json || []), status || 'pending', req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/wa/templates/:id', auth, (req, res) => {
    db.prepare('DELETE FROM wa_templates WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Broadcasts
  app.get('/api/wa/broadcasts', auth, (req, res) => {
    res.json(db.prepare('SELECT b.*, t.name as template_name FROM wa_broadcast_lists b LEFT JOIN wa_templates t ON b.template_id = t.id WHERE b.admin_id = ? ORDER BY b.created_at DESC').all(req.admin.id));
  });

  app.post('/api/wa/broadcasts', auth, (req, res) => {
    const { name, contact_query, template_id, personalization, scheduled_at } = req.body;
    try {
      const r = db.prepare('INSERT INTO wa_broadcast_lists (admin_id, name, contact_query, template_id, personalization, scheduled_at) VALUES (?,?,?,?,?,?)').run(req.admin.id, name, contact_query || '', template_id || null, JSON.stringify(personalization || {}), scheduled_at || null);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.post('/api/wa/broadcasts/:id/send', auth, (req, res) => {
    db.prepare("UPDATE wa_broadcast_lists SET status = 'sending' WHERE id = ?").run(req.params.id);
    const broadcast = db.prepare('SELECT * FROM wa_broadcast_lists WHERE id = ?').get(req.params.id);
    const contacts = resolveWARecipients(db, req.admin.id, broadcast.contact_query);
    if (!contacts.length) return res.status(400).json({ error: 'No contacts found' });
    const template = broadcast.template_id ? db.prepare('SELECT * FROM wa_templates WHERE id = ?').get(broadcast.template_id) : null;
    const personalization = JSON.parse(broadcast.personalization || '{}');
    const sentIds = [];
    contacts.forEach(c => {
      let msg = template?.body_text || 'Hello!';
      Object.entries(personalization).forEach(([k, v]) => { msg = msg.replace(new RegExp(`{${k}}`, 'g'), c[v] || v); });
      const conv = db.prepare('SELECT id FROM wa_conversations WHERE contact_id = ?').get(c.id);
      if (conv) {
        const mr = db.prepare('INSERT INTO wa_messages (conversation_id, direction, message_type, content, status, template_name) VALUES (?,?,?,?,?,?)').run(conv.id, 'outbound', 'template', msg, 'queued', template?.name || '');
        sentIds.push(mr.lastInsertRowid);
      }
    });
    db.prepare("UPDATE wa_broadcast_lists SET status = 'sent', sent_count = ? WHERE id = ?").run(sentIds.length, req.params.id);
    res.json({ sent: sentIds.length });
  });

  // Quick Replies
  app.get('/api/wa/quick-replies', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM wa_quick_replies WHERE admin_id = ? AND is_active = 1').all(req.admin.id));
  });

  app.post('/api/wa/quick-replies', auth, (req, res) => {
    const { name, replies_json } = req.body;
    try {
      const r = db.prepare('INSERT INTO wa_quick_replies (admin_id, name, replies_json) VALUES (?,?,?)').run(req.admin.id, name, JSON.stringify(replies_json || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Flows
  app.get('/api/wa/flows', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM wa_flows WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/wa/flows', auth, (req, res) => {
    const { name, flow_json, trigger_keywords, is_active } = req.body;
    try {
      const r = db.prepare('INSERT INTO wa_flows (admin_id, name, flow_json, trigger_keywords, is_active) VALUES (?,?,?,?,?)').run(req.admin.id, name, JSON.stringify(flow_json || {}), JSON.stringify(trigger_keywords || []), is_active !== false ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // QR Codes
  app.get('/api/wa/qr-codes', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM wa_qr_codes WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/wa/qr-codes', auth, (req, res) => {
    const { name, qr_data } = req.body;
    try {
      const r = db.prepare('INSERT INTO wa_qr_codes (admin_id, name, qr_data) VALUES (?,?,?)').run(req.admin.id, name || 'QR Code', qr_data);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // ─────────────────────────────────────────────
  // FORM BUILDER ENHANCEMENTS
  // ─────────────────────────────────────────────
  app.get('/api/form-templates', auth, (req, res) => {
    let sql = 'SELECT * FROM form_templates WHERE admin_id = ? OR is_public = 1';
    const params = [req.admin.id];
    if (req.query.category) { sql += ' AND category = ?'; params.push(req.query.category); }
    sql += ' ORDER BY use_count DESC, name';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/form-templates', auth, (req, res) => {
    const { name, category, fields_json, is_public } = req.body;
    try {
      const r = db.prepare('INSERT INTO form_templates (admin_id, name, category, fields_json, is_public) VALUES (?,?,?,?,?)').run(req.admin.id, name, category || 'general', JSON.stringify(fields_json || []), is_public ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.get('/api/form-submissions/enhanced', auth, (req, res) => {
    const { form_id, status, search } = req.query;
    let sql = `SELECT fs.*, p.title as page_title FROM form_submissions_enhanced fs
               LEFT JOIN pages p ON fs.page_id = p.id
               WHERE p.admin_id = ? OR fs.page_id IS NULL`;
    const params = [req.admin.id];
    if (form_id) { sql += ' AND fs.form_id = ?'; params.push(form_id); }
    if (status) { sql += ' AND fs.status = ?'; params.push(status); }
    if (search) { sql += ' AND fs.field_data LIKE ?'; params.push(`%${search}%`); }
    sql += ' ORDER BY fs.created_at DESC LIMIT 200';
    res.json(db.prepare(sql).all(...params));
  });

  app.put('/api/form-submissions/enhanced/:id', auth, (req, res) => {
    const { status, assigned_to, tags, notes } = req.body;
    db.prepare('UPDATE form_submissions_enhanced SET status=?, assigned_to=?, tags=?, notes=? WHERE id=?').run(status || 'new', assigned_to || null, JSON.stringify(tags || []), notes || '', req.params.id);
    res.json({ ok: true });
  });

  // Form validations & conditions
  app.get('/api/forms/:formId/validations', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM form_validations WHERE form_id = ?').all(req.params.formId));
  });

  app.post('/api/forms/:formId/validations', auth, (req, res) => {
    const { field_name, validation_type, validation_config, error_message } = req.body;
    try {
      const r = db.prepare('INSERT INTO form_validations (form_id, field_name, validation_type, validation_config, error_message) VALUES (?,?,?,?,?)').run(req.params.formId, field_name, validation_type, JSON.stringify(validation_config || {}), error_message || '');
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.get('/api/forms/:formId/conditions', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM form_conditions WHERE form_id = ?').all(req.params.formId));
  });

  app.post('/api/forms/:formId/conditions', auth, (req, res) => {
    const { field_name, condition_type, condition_config, action } = req.body;
    try {
      const r = db.prepare('INSERT INTO form_conditions (form_id, field_name, condition_type, condition_config, action) VALUES (?,?,?,?,?)').run(req.params.formId, field_name, condition_type, JSON.stringify(condition_config || {}), JSON.stringify(action || {}));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // ─────────────────────────────────────────────
  // MEDIA LIBRARY
  // ─────────────────────────────────────────────
  app.get('/api/media/folders', auth, (req, res) => {
    res.json(db.prepare('SELECT *, (SELECT COUNT(*) FROM media_enhanced WHERE folder_id = f.id) as file_count FROM media_folders f WHERE admin_id = ? ORDER BY sort_order, name').all(req.admin.id));
  });

  app.post('/api/media/folders', auth, (req, res) => {
    const { name, parent_id, color } = req.body;
    try {
      const r = db.prepare('INSERT INTO media_folders (admin_id, name, parent_id, color) VALUES (?,?,?,?)').run(req.admin.id, name, parent_id || 0, color || '#3b82f6');
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/media/folders/:id', auth, (req, res) => {
    const { name, color, sort_order } = req.body;
    db.prepare('UPDATE media_folders SET name=?, color=?, sort_order=? WHERE id=? AND admin_id=?').run(name, color || '#3b82f6', sort_order || 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/media/folders/:id', auth, (req, res) => {
    db.prepare('UPDATE media_enhanced SET folder_id = 0 WHERE folder_id = ?').run(req.params.id);
    db.prepare('DELETE FROM media_folders WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.get('/api/media', auth, (req, res) => {
    const { folder_id, type, search, tag } = req.query;
    let sql = 'SELECT * FROM media_enhanced WHERE admin_id = ?';
    const params = [req.admin.id];
    if (folder_id) { sql += ' AND folder_id = ?'; params.push(folder_id); }
    else if (folder_id === '0') { sql += ' AND folder_id = 0'; }
    if (type) { sql += ' AND file_type = ?'; params.push(type); }
    if (search) { sql += ' AND (filename LIKE ? OR alt_text LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/media', auth, (req, res) => {
    const { filename, original_name, file_url, file_type, mime_type, file_size, width, height, thumbnail_url, alt_text, caption, tags, folder_id } = req.body;
    try {
      const r = db.prepare('INSERT INTO media_enhanced (admin_id, folder_id, filename, original_name, file_url, file_type, mime_type, file_size, width, height, thumbnail_url, alt_text, caption, tags) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(req.admin.id, folder_id || 0, filename, original_name || filename, file_url, file_type, mime_type || '', file_size || 0, width || 0, height || 0, thumbnail_url || '', alt_text || '', caption || '', JSON.stringify(tags || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/media/:id', auth, (req, res) => {
    const { alt_text, caption, tags, folder_id, is_featured } = req.body;
    db.prepare('UPDATE media_enhanced SET alt_text=?, caption=?, tags=?, folder_id=?, is_featured=? WHERE id=? AND admin_id=?').run(alt_text || '', caption || '', JSON.stringify(tags || []), folder_id || 0, is_featured ? 1 : 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/media/:id', auth, (req, res) => {
    db.prepare('DELETE FROM media_enhanced WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Collections
  app.get('/api/media/collections', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM media_collections WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/media/collections', auth, (req, res) => {
    const { name, description, media_ids } = req.body;
    try {
      const r = db.prepare('INSERT INTO media_collections (admin_id, name, description, media_ids) VALUES (?,?,?,?)').run(req.admin.id, name, description || '', JSON.stringify(media_ids || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // ─────────────────────────────────────────────
  // E-COMMERCE ENHANCEMENTS
  // ─────────────────────────────────────────────
  app.get('/api/coupons', auth, (req, res) => {
    let sql = 'SELECT * FROM coupons WHERE admin_id = ?';
    const params = [req.admin.id];
    if (req.query.active !== undefined) { sql += ' AND is_active = ?'; params.push(req.query.active ? 1 : 0); }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/coupons', auth, (req, res) => {
    const { code, type, value, min_amount, max_discount, usage_limit, per_user_limit, applicable_products, applicable_categories, starts_at, expires_at } = req.body;
    try {
      const r = db.prepare('INSERT INTO coupons (admin_id, code, type, value, min_amount, max_discount, usage_limit, per_user_limit, applicable_products, applicable_categories, starts_at, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(req.admin.id, code.toUpperCase(), type || 'percentage', value, min_amount || 0, max_discount || 0, usage_limit || 0, per_user_limit || 1, JSON.stringify(applicable_products || []), JSON.stringify(applicable_categories || []), starts_at || null, expires_at || null);
      audit(req.admin.id, 'create', 'coupon', { id: r.lastInsertRowid, code });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/coupons/:id', auth, (req, res) => {
    const { is_active } = req.body;
    db.prepare('UPDATE coupons SET is_active = ? WHERE id = ? AND admin_id = ?').run(is_active !== false ? 1 : 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/coupons/:id', auth, (req, res) => {
    db.prepare('DELETE FROM coupons WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Validate coupon
  app.post('/api/coupons/validate', (req, res) => {
    const { code, cart_total } = req.body;
    const coupon = db.prepare('SELECT * FROM coupons WHERE code = ? AND is_active = 1').get(code.toUpperCase());
    if (!coupon) return res.status(404).json({ error: 'Invalid coupon code' });
    const now = new Date().toISOString();
    if (coupon.starts_at && now < coupon.starts_at) return res.status(400).json({ error: 'Coupon not yet active' });
    if (coupon.expires_at && now > coupon.expires_at) return res.status(400).json({ error: 'Coupon expired' });
    if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) return res.status(400).json({ error: 'Coupon usage limit reached' });
    if (cart_total < coupon.min_amount) return res.status(400).json({ error: `Minimum order amount is $${coupon.min_amount}` });
    let discount = coupon.type === 'percentage' ? cart_total * (coupon.value / 100) : coupon.value;
    if (coupon.max_discount) discount = Math.min(discount, coupon.max_discount);
    res.json({ valid: true, discount, type: coupon.type, code: coupon.code });
  });

  // Tax Rates
  app.get('/api/taxes', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM tax_rates WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/taxes', auth, (req, res) => {
    const { name, rate, country, state, city, zip_code, is_default } = req.body;
    try {
      const r = db.prepare('INSERT INTO tax_rates (admin_id, name, rate, country, state, city, zip_code, is_default) VALUES (?,?,?,?,?,?,?,?)').run(req.admin.id, name, rate, country || '', state || '', city || '', zip_code || '', is_default ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Shipping Zones
  app.get('/api/shipping/zones', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM shipping_zones WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/shipping/zones', auth, (req, res) => {
    const { name, countries, states, cities, zip_codes, methods_json } = req.body;
    try {
      const r = db.prepare('INSERT INTO shipping_zones (admin_id, name, countries, states, cities, zip_codes, methods_json) VALUES (?,?,?,?,?,?,?)').run(req.admin.id, name, JSON.stringify(countries || []), JSON.stringify(states || []), JSON.stringify(cities || []), JSON.stringify(zip_codes || []), JSON.stringify(methods_json || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Invoices
  app.get('/api/invoices', auth, (req, res) => {
    let sql = 'SELECT * FROM invoices WHERE admin_id = ?';
    const params = [req.admin.id];
    if (req.query.status) { sql += ' AND status = ?'; params.push(req.query.status); }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/invoices', auth, (req, res) => {
    const { order_id, customer_name, customer_email, customer_address, items, subtotal, tax_amount, discount_amount, total, currency, due_date } = req.body;
    const num = `INV-${Date.now().toString(36).toUpperCase()}`;
    try {
      const r = db.prepare('INSERT INTO invoices (admin_id, order_id, invoice_number, customer_name, customer_email, customer_address, items, subtotal, tax_amount, discount_amount, total, currency, due_date) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)').run(req.admin.id, order_id || null, num, customer_name, customer_email || '', customer_address || '', JSON.stringify(items || []), subtotal || 0, tax_amount || 0, discount_amount || 0, total, currency || 'USD', due_date || '');
      res.json({ id: r.lastInsertRowid, invoice_number: num });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/invoices/:id', auth, (req, res) => {
    const { status } = req.body;
    const paidAt = status === 'paid' ? new Date().toISOString() : null;
    db.prepare('UPDATE invoices SET status=?, paid_at=? WHERE id=? AND admin_id=?').run(status || 'draft', paidAt, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // ─────────────────────────────────────────────
  // NOTIFICATION SYSTEM
  // ─────────────────────────────────────────────
  app.get('/api/notifications/templates', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM notification_templates WHERE admin_id = ?').all(req.admin.id));
  });

  app.put('/api/notifications/templates/:id', auth, (req, res) => {
    const { name, channels, subject, email_body, sms_body, whatsapp_body, push_body, is_active } = req.body;
    db.prepare('UPDATE notification_templates SET name=?, channels=?, subject=?, email_body=?, sms_body=?, whatsapp_body=?, push_body=?, is_active=? WHERE id=? AND admin_id=?').run(name, JSON.stringify(channels || []), subject || '', email_body || '', sms_body || '', whatsapp_body || '', push_body || '', is_active !== false ? 1 : 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.get('/api/notifications/preferences', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM notification_preferences WHERE admin_id = ? AND user_type = ?').all(req.admin.id, req.query.user_type || 'admin'));
  });

  app.put('/api/notifications/preferences', auth, (req, res) => {
    const prefs = req.body;
    db.prepare('INSERT OR REPLACE INTO notification_preferences (admin_id, user_type, user_id, event_type, email_enabled, sms_enabled, whatsapp_enabled, push_enabled, in_app_enabled) VALUES (?,?,?,?,?,?,?,?,?)').run(req.admin.id, 'admin', req.admin.id, prefs.event_type, prefs.email_enabled ? 1 : 0, prefs.sms_enabled ? 1 : 0, prefs.whatsapp_enabled ? 1 : 0, prefs.push_enabled ? 1 : 0, prefs.in_app_enabled ? 1 : 0);
    res.json({ ok: true });
  });

  // ─────────────────────────────────────────────
  // ADMIN PANEL - ROLES & USERS
  // ─────────────────────────────────────────────
  app.get('/api/admin/roles', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM admin_roles WHERE admin_id = ?').all(req.admin.id));
  });

  app.post('/api/admin/roles', auth, (req, res) => {
    const { name, description, permissions_json } = req.body;
    try {
      const r = db.prepare('INSERT INTO admin_roles (admin_id, name, description, permissions_json) VALUES (?,?,?,?)').run(req.admin.id, name, description || '', JSON.stringify(permissions_json || {}));
      audit(req.admin.id, 'create', 'admin_role', { id: r.lastInsertRowid, name });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/admin/roles/:id', auth, (req, res) => {
    const { name, description, permissions_json } = req.body;
    db.prepare('UPDATE admin_roles SET name=?, description=?, permissions_json=? WHERE id=? AND admin_id=?').run(name, description || '', JSON.stringify(permissions_json || {}), req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/admin/roles/:id', auth, (req, res) => {
    db.prepare('UPDATE admin_users SET role_id = NULL WHERE role_id = ?').run(req.params.id);
    db.prepare('DELETE FROM admin_roles WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.get('/api/admin/users', auth, (req, res) => {
    res.json(db.prepare('SELECT u.id, u.admin_id, u.role_id, u.name, u.email, u.avatar_url, u.timezone, u.language, u.permissions_json, u.is_active, u.last_login_at, u.created_at, r.name as role_name FROM admin_users u LEFT JOIN admin_roles r ON u.role_id = r.id WHERE u.admin_id = ? ORDER BY u.created_at DESC').all(req.admin.id));
  });

  app.post('/api/admin/users', auth, (req, res) => {
    const { name, email, password, role_id, timezone, language, permissions_json } = req.body;
    try {
      if (typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password) > 72) {
        return res.status(400).json({ error: 'Use at least 12 characters and at most 72 bytes' });
      }
      const hash = require('bcryptjs').hashSync(password, 12);
      const r = db.prepare('INSERT INTO admin_users (admin_id, role_id, name, email, password_hash, timezone, language, permissions_json) VALUES (?,?,?,?,?,?,?,?)').run(req.admin.id, role_id || null, name, email, hash, timezone || 'UTC', language || 'en', JSON.stringify(permissions_json || {}));
      audit(req.admin.id, 'create', 'admin_user', { id: r.lastInsertRowid, email });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/admin/users/:id', auth, (req, res) => {
    const { name, email, role_id, timezone, language, is_active } = req.body;
    const updates = [];
    const vals = [];
    if (name) { updates.push('name = ?'); vals.push(name); }
    if (email) { updates.push('email = ?'); vals.push(email); }
    if (role_id !== undefined) { updates.push('role_id = ?'); vals.push(role_id); }
    if (timezone) { updates.push('timezone = ?'); vals.push(timezone); }
    if (language) { updates.push('language = ?'); vals.push(language); }
    if (is_active !== undefined) { updates.push('is_active = ?'); vals.push(is_active ? 1 : 0); }
    vals.push(req.params.id, req.admin.id);
    db.prepare(`UPDATE admin_users SET ${updates.join(',')} WHERE id = ? AND admin_id = ?`).run(...vals);
    res.json({ ok: true });
  });

  app.delete('/api/admin/users/:id', auth, (req, res) => {
    if (req.params.id == req.admin.id) return res.status(400).json({ error: 'Cannot delete yourself' });
    db.prepare('DELETE FROM admin_users WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // Audit Logs
  app.get('/api/audit/logs', auth, (req, res) => {
    const { action, entity_type, user_id, limit = 100 } = req.query;
    let sql = 'SELECT l.*, u.name as user_name FROM audit_logs l LEFT JOIN admin_users u ON l.user_id = u.id WHERE l.admin_id = ?';
    const params = [req.admin.id];
    if (action) { sql += ' AND l.action = ?'; params.push(action); }
    if (entity_type) { sql += ' AND l.entity_type = ?'; params.push(entity_type); }
    if (user_id) { sql += ' AND l.user_id = ?'; params.push(user_id); }
    sql += ' ORDER BY l.created_at DESC LIMIT ?';
    params.push(Number(limit));
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/audit/logs', auth, (req, res) => {
    const { action, entity_type, entity_id, old_values, new_values } = req.body;
    try {
      const r = db.prepare('INSERT INTO audit_logs (admin_id, user_id, action, entity_type, entity_id, old_values, new_values, ip_address) VALUES (?,?,?,?,?,?,?,?)').run(req.admin.id, req.admin.id, action, entity_type || '', entity_id || null, old_values || null, new_values || null, req.ip);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  // Export/Import
  app.get('/api/admin/export', auth, (req, res) => {
    const { type } = req.query;
    const tables = {
      pages: 'SELECT * FROM pages WHERE admin_id = ?',
      leads: 'SELECT * FROM crm_leads WHERE admin_id = ?',
      contacts: 'SELECT * FROM crm_contacts WHERE admin_id = ?',
      bookings: `SELECT b.* FROM bookings b JOIN pages p ON b.page_id = p.id WHERE p.admin_id = ?`,
      blog_posts: 'SELECT * FROM blog_posts WHERE admin_id = ?',
      products: 'SELECT * FROM products WHERE admin_id = ?',
    };
    const sql = tables[type] || tables.pages;
    const rows = db.prepare(sql).all(req.admin.id);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${type || 'export'}-${Date.now()}.json"`);
    res.json(rows);
  });

  app.post('/api/admin/import', auth, (req, res) => {
    const { type, data } = req.body;
    if (!data || !Array.isArray(data)) return res.status(400).json({ error: 'Invalid data format' });
    const tableMap = { pages: 'pages', leads: 'crm_leads', contacts: 'crm_contacts', blog_posts: 'blog_posts', products: 'products' };
    const table = tableMap[type];
    if (!table) return res.status(400).json({ error: 'Invalid import type' });
    let imported = 0;
    data.forEach(row => {
      const cols = Object.keys(row).filter(k => k !== 'id' && k !== 'created_at' && k !== 'updated_at');
      const placeholders = cols.map(() => '?').join(',');
      const values = cols.map(c => row[c]);
      values.push(req.admin.id);
      try { db.prepare(`INSERT INTO ${table} (${cols.join(',')}, admin_id) VALUES (${placeholders}, ?)`).run(...values); imported++; } catch (e) {}
    });
    audit(req.admin.id, 'import', type, { count: imported });
    res.json({ imported });
  });

  // ─────────────────────────────────────────────
  // UTILITY HELPERS
  // ─────────────────────────────────────────────
}

function resolveWARecipients(db, adminId, query) {
  if (!query) return db.prepare('SELECT * FROM wa_contacts WHERE admin_id = ?').all(adminId);
  if (query.startsWith('tag:')) {
    const tag = query.replace('tag:', '').trim();
    return db.prepare('SELECT * FROM wa_contacts WHERE admin_id = ? AND tags LIKE ?').all(adminId, `%${tag}%`);
  }
  return db.prepare('SELECT * FROM wa_contacts WHERE admin_id = ?').all(adminId);
}

module.exports = { schema: ENHANCEMENT_SCHEMA, seed, init };
