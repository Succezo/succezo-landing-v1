/**
 * CRM Suite Patch — Full multi-user CRM with leads, deals, tasks, lifecycle management.
 * Tables: crm_users (extended team), teams, leads, lead_sources, lead_statuses,
 *   pipelines, pipeline_stages, deals, deal_activities, deal_history,
 *   tasks, task_assignments, task_comments,
 *   notes, activity_log, lifecycle_stages, lifecycle_rules,
 *   lead_distribution_rules, lead_assignment_history, dashboard_layouts,
 *   notifications (extended), email_reminders, sms_reminders,
 *   meeting_slots, calendar_blocks, recurring_tasks,
 *   webhooks_outbound (extended)
 */

const { v4: uuidv4 } = require('uuid');

module.exports = {
  schema: `
-- ============================================================
-- MULTI-USER CRM SUITE — TEAM, LEADS, DEALS, TASKS, LIFECYCLE
-- ============================================================

-- Extended team users (separate from primary admin login)
CREATE TABLE IF NOT EXISTS crm_users (
  id              TEXT PRIMARY KEY,
  email           TEXT UNIQUE NOT NULL,
  password        TEXT NOT NULL,
  name            TEXT NOT NULL,
  avatar_url      TEXT,
  phone           TEXT,
  job_title       TEXT,
  department      TEXT,
  role            TEXT NOT NULL DEFAULT 'agent',
  -- Roles: 'super_admin','admin','sales_manager','team_lead','sales_agent','marketing','support','readonly'
  permissions     TEXT DEFAULT '{}',
  team_id         TEXT,
  reporting_to    TEXT,
  timezone        TEXT DEFAULT 'UTC',
  locale          TEXT DEFAULT 'en',
  status          TEXT DEFAULT 'active', -- 'active','inactive','suspended','pending'
  last_login_at   TEXT,
  last_active_at  TEXT,
  working_hours   TEXT DEFAULT '{}',
  quota_target    INTEGER DEFAULT 0,
  quota_currency  TEXT DEFAULT 'USD',
  email_signature TEXT,
  notify_email    INTEGER DEFAULT 1,
  notify_sms      INTEGER DEFAULT 0,
  notify_inapp    INTEGER DEFAULT 1,
  two_fa_secret   TEXT,
  two_fa_enabled  INTEGER DEFAULT 0,
  created_by      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- Teams / Departments
CREATE TABLE IF NOT EXISTS crm_teams (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  color       TEXT DEFAULT '#6366f1',
  manager_id  TEXT,
  parent_id   TEXT,
  territory   TEXT,
  type        TEXT DEFAULT 'sales', -- 'sales','support','marketing','operations'
  active      INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Pipelines (Sales pipelines)
CREATE TABLE IF NOT EXISTS crm_pipelines (
  id           TEXT PRIMARY KEY,
  name         TEXT NOT NULL,
  description  TEXT,
  is_default   INTEGER DEFAULT 0,
  currency     TEXT DEFAULT 'USD',
  display_order INTEGER DEFAULT 0,
  active       INTEGER DEFAULT 1,
  created_by   TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);

-- Pipeline Stages
CREATE TABLE IF NOT EXISTS crm_pipeline_stages (
  id              TEXT PRIMARY KEY,
  pipeline_id     TEXT NOT NULL,
  name            TEXT NOT NULL,
  description     TEXT,
  probability     INTEGER DEFAULT 50,
  color           TEXT DEFAULT '#6366f1',
  display_order   INTEGER DEFAULT 0,
  is_won_stage    INTEGER DEFAULT 0,
  is_lost_stage   INTEGER DEFAULT 0,
  sla_hours       INTEGER DEFAULT 0,
  stuck_threshold_days INTEGER DEFAULT 7,
  FOREIGN KEY (pipeline_id) REFERENCES crm_pipelines(id) ON DELETE CASCADE
);

-- Lead Sources
CREATE TABLE IF NOT EXISTS crm_lead_sources (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  type          TEXT DEFAULT 'manual', -- 'manual','website','ads','referral','social','import','api','chat','booking'
  cost_per_lead REAL DEFAULT 0,
  utm_template  TEXT,
  campaign_meta TEXT DEFAULT '{}',
  active        INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Lead Statuses (customizable)
CREATE TABLE IF NOT EXISTS crm_lead_statuses (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  color           TEXT DEFAULT '#6366f1',
  display_order   INTEGER DEFAULT 0,
  is_converted    INTEGER DEFAULT 0,
  is_disqualified INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);

-- Lifecycle Stages (subscriber → lead → MQL → SQL → opportunity → customer → evangelist)
CREATE TABLE IF NOT EXISTS crm_lifecycle_stages (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  description   TEXT,
  color         TEXT DEFAULT '#6366f1',
  display_order INTEGER DEFAULT 0,
  score_min     INTEGER DEFAULT 0,
  score_max     INTEGER DEFAULT 100,
  auto_assign_team_id TEXT,
  active        INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Lifecycle Rules (auto-promote based on actions/scores)
CREATE TABLE IF NOT EXISTS crm_lifecycle_rules (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  from_stage_id   TEXT,
  to_stage_id     TEXT,
  trigger_event   TEXT, -- 'score_change','form_submit','booking_made','reply_received','meeting_held','payment_received'
  condition_json  TEXT,
  score_threshold INTEGER DEFAULT 0,
  active          INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);

-- Leads (primary table)
CREATE TABLE IF NOT EXISTS crm_leads (
  id                 TEXT PRIMARY KEY,
  first_name         TEXT,
  last_name          TEXT,
  full_name          TEXT,
  email              TEXT,
  phone              TEXT,
  company            TEXT,
  job_title          TEXT,
  website            TEXT,
  photo_url          TEXT,
  source_id          TEXT,
  source_detail      TEXT,
  utm_source         TEXT,
  utm_medium         TEXT,
  utm_campaign       TEXT,
  utm_term           TEXT,
  utm_content        TEXT,
  status_id          TEXT,
  lifecycle_stage_id TEXT,
  pipeline_id        TEXT,
  stage_id           TEXT,
  owner_user_id      TEXT,
  team_id            TEXT,
  score              INTEGER DEFAULT 0,
  score_grade        TEXT DEFAULT 'cold', -- 'cold','warm','hot','very_hot'
  estimated_value    REAL DEFAULT 0,
  currency           TEXT DEFAULT 'USD',
  address_json       TEXT,
  social_json        TEXT,
  tags_json          TEXT DEFAULT '[]',
  custom_fields_json TEXT DEFAULT '{}',
  do_not_contact     INTEGER DEFAULT 0,
  unsubscribed_at    TEXT,
  bant_budget        INTEGER DEFAULT 0,
  bant_authority     INTEGER DEFAULT 0,
  bant_need          INTEGER DEFAULT 0,
  bant_timeline      INTEGER DEFAULT 0,
  bant_score         INTEGER DEFAULT 0,
  last_contacted_at  TEXT,
  last_activity_at   TEXT,
  next_followup_at   TEXT,
  converted_at       TEXT,
  converted_to_deal_id TEXT,
  disqualified_at    TEXT,
  disqualify_reason  TEXT,
  page_id            TEXT,
  created_by         TEXT,
  created_at         TEXT DEFAULT (datetime('now')),
  updated_at         TEXT DEFAULT (datetime('now'))
);

-- Lead Assignment History
CREATE TABLE IF NOT EXISTS crm_lead_assignment_history (
  id         TEXT PRIMARY KEY,
  lead_id    TEXT NOT NULL,
  from_user  TEXT,
  to_user    TEXT NOT NULL,
  reason     TEXT,
  rule_id    TEXT,
  assigned_by TEXT,
  assigned_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE
);

-- Lead Distribution Rules (round-robin, weighted, by source)
CREATE TABLE IF NOT EXISTS crm_distribution_rules (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  active          INTEGER DEFAULT 1,
  strategy        TEXT NOT NULL, -- 'round_robin','weighted','load_balanced','by_score','by_source','by_geo','by_team'
  conditions_json TEXT DEFAULT '{}',
  -- For round_robin: user_ids array
  -- For weighted: {user_id: weight}
  -- For load_balanced: max_open_per_user
  -- For by_score: high_score_to_senior
  config_json     TEXT DEFAULT '{}',
  priority        INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);

-- Deals (Opportunities)
CREATE TABLE IF NOT EXISTS crm_deals (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  lead_id         TEXT,
  contact_id      TEXT,
  company_id      TEXT,
  pipeline_id     TEXT NOT NULL,
  stage_id        TEXT NOT NULL,
  status          TEXT DEFAULT 'open', -- 'open','won','lost','abandoned'
  amount          REAL DEFAULT 0,
  currency        TEXT DEFAULT 'USD',
  expected_close  TEXT,
  closed_at       TEXT,
  close_date      TEXT,
  probability     INTEGER DEFAULT 50,
  weighted_amount REAL DEFAULT 0,
  source          TEXT,
  description     TEXT,
  next_step       TEXT,
  competitor      TEXT,
  loss_reason     TEXT,
  win_reason      TEXT,
  priority        TEXT DEFAULT 'medium', -- 'low','medium','high','urgent'
  position        INTEGER DEFAULT 0,
  owner_user_id   TEXT,
  team_id         TEXT,
  collaborators_json TEXT DEFAULT '[]',
  tag_array       TEXT DEFAULT '[]',
  custom_fields_json TEXT DEFAULT '{}',
  forecast_category TEXT, -- 'pipeline','best_case','commit','omitted'
  stuck_days      INTEGER DEFAULT 0,
  last_stage_change TEXT,
  page_id         TEXT,
  created_by      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- Deal History (stage moves, amount changes)
CREATE TABLE IF NOT EXISTS crm_deal_history (
  id          TEXT PRIMARY KEY,
  deal_id     TEXT NOT NULL,
  event_type  TEXT NOT NULL, -- 'created','stage_changed','amount_changed','assigned','note','won','lost','reopened'
  from_value  TEXT,
  to_value    TEXT,
  description TEXT,
  actor_user_id TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (deal_id) REFERENCES crm_deals(id) ON DELETE CASCADE
);

-- Companies (B2B Accounts)
CREATE TABLE IF NOT EXISTS crm_companies (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  domain          TEXT,
  logo_url        TEXT,
  industry        TEXT,
  size            TEXT, -- '1-10','11-50','51-200','201-500','500-1000','1000+'
  annual_revenue  TEXT,
  phone           TEXT,
  email           TEXT,
  website         TEXT,
  description     TEXT,
  country         TEXT,
  state           TEXT,
  city            TEXT,
  postal_code     TEXT,
  address_json    TEXT,
  social_json     TEXT,
  parent_id       TEXT,
  owner_user_id   TEXT,
  team_id         TEXT,
  custom_fields_json TEXT DEFAULT '{}',
  tag_array       TEXT DEFAULT '[]',
  score           INTEGER DEFAULT 0,
  created_by      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- Contacts (deduplicated, can relate to leads/companies/deals)
CREATE TABLE IF NOT EXISTS crm_contacts (
  id              TEXT PRIMARY KEY,
  lead_id         TEXT,
  company_id      TEXT,
  first_name      TEXT,
  last_name       TEXT,
  full_name       TEXT,
  email           TEXT,
  phone           TEXT,
  mobile          TEXT,
  job_title       TEXT,
  department      TEXT,
  photo_url       TEXT,
  address_json    TEXT,
  social_json     TEXT,
  owner_user_id   TEXT,
  team_id         TEXT,
  notes           TEXT,
  tag_array       TEXT DEFAULT '[]',
  custom_fields_json TEXT DEFAULT '{}',
  preferred_channel TEXT, -- 'email','phone','whatsapp','sms'
  timezone        TEXT,
  do_not_contact  INTEGER DEFAULT 0,
  last_contacted_at TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- Activities (Calls, emails, meetings, demos, follow-ups, whatsapp msgs)
CREATE TABLE IF NOT EXISTS crm_activities (
  id              TEXT PRIMARY KEY,
  type            TEXT NOT NULL, -- 'call','email','meeting','task','note','whatsapp','sms','demo','follow_up','linkedin','stage_change','deal_created','lead_captured'
  subtype         TEXT, -- for emails: 'sent','received','opened','clicked','bounced','replied'; for calls: 'inbound','outbound'
  subject         TEXT,
  description     TEXT,
  lead_id         TEXT,
  contact_id      TEXT,
  deal_id         TEXT,
  company_id      TEXT,
  task_id         TEXT,
  meeting_id      TEXT,
  outcome         TEXT,
  duration_min    INTEGER,
  scheduled_at    TEXT,
  completed_at    TEXT,
  due_at          TEXT,
  status          TEXT DEFAULT 'completed', -- 'planned','scheduled','in_progress','completed','cancelled','overdue','no_show'
  priority        TEXT DEFAULT 'normal',
  assigned_to     TEXT,
  created_by      TEXT,
  attendee_json   TEXT DEFAULT '[]',
  attachments_json TEXT DEFAULT '[]',
  email_metadata  TEXT, -- open tracker, click tracker, thread ID
  phone_metadata  TEXT, -- call recording, transcript
  sentiment       TEXT, -- 'positive','neutral','negative'
  page_id         TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- Tasks (action items with full lifecycle)
CREATE TABLE IF NOT EXISTS crm_tasks (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT,
  type            TEXT DEFAULT 'general', -- 'general','call','email','follow_up','demo','send_proposal','contract_review','onboarding','training','custom'
  lead_id         TEXT,
  contact_id      TEXT,
  deal_id         TEXT,
  company_id      TEXT,
  meeting_id      TEXT,
  assigned_to     TEXT NOT NULL,
  created_by      TEXT,
  watchers_json   TEXT DEFAULT '[]',
  status          TEXT DEFAULT 'pending', -- 'pending','in_progress','completed','cancelled','overdue','deferred'
  priority        TEXT DEFAULT 'normal', -- 'low','normal','high','urgent'
  due_date        TEXT,
  due_time        TEXT,
  start_date      TEXT,
  reminder_at     TEXT,
  reminder_sent   INTEGER DEFAULT 0,
  completed_at    TEXT,
  completed_by    TEXT,
  estimated_hours REAL,
  actual_hours    REAL,
  parent_task_id  TEXT, -- subtasks
  is_subtask      INTEGER DEFAULT 0,
  tag_array       TEXT DEFAULT '[]',
  checklist_json  TEXT DEFAULT '[]',
  attachments_json TEXT DEFAULT '[]',
  recurrence_json TEXT,
  blocked_by_json TEXT DEFAULT '[]',
  blocking        INTEGER DEFAULT 0,
  score           INTEGER DEFAULT 0, -- for sort
  page_id         TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- Task Comments
CREATE TABLE IF NOT EXISTS crm_task_comments (
  id          TEXT PRIMARY KEY,
  task_id     TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  comment     TEXT NOT NULL,
  mentions_json TEXT DEFAULT '[]',
  attachments_json TEXT DEFAULT '[]',
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (task_id) REFERENCES crm_tasks(id) ON DELETE CASCADE
);

-- Notes (rich text on any entity)
CREATE TABLE IF NOT EXISTS crm_notes (
  id          TEXT PRIMARY KEY,
  content     TEXT NOT NULL,
  lead_id     TEXT,
  contact_id  TEXT,
  deal_id     TEXT,
  company_id  TEXT,
  activity_id TEXT,
  pinned      INTEGER DEFAULT 0,
  created_by  TEXT,
  mentions_json TEXT DEFAULT '[]',
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- Tags (label color tags)
CREATE TABLE IF NOT EXISTS crm_tags (
  id          TEXT PRIMARY KEY,
  name        TEXT UNIQUE NOT NULL,
  color       TEXT DEFAULT '#6366f1',
  category    TEXT, -- 'lead','deal','task','contact','company'
  description TEXT,
  usage_count INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Segments (saved filters)
CREATE TABLE IF NOT EXISTS crm_segments (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  entity_type TEXT NOT NULL, -- 'lead','deal','contact','company','task'
  filters_json TEXT NOT NULL,
  is_dynamic  INTEGER DEFAULT 1,
  last_count  INTEGER DEFAULT 0,
  last_refreshed_at TEXT,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Email templates (CRM-specific)
CREATE TABLE IF NOT EXISTS crm_email_templates (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  subject     TEXT NOT NULL,
  body_html   TEXT NOT NULL,
  body_text   TEXT,
  category    TEXT, -- 'introduction','follow_up','proposal','thank_you','win_back','reengagement','invoice','notification'
  variables_json TEXT DEFAULT '[]',
  is_shared   INTEGER DEFAULT 0,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- Email sequences (drip campaigns)
CREATE TABLE IF NOT EXISTS crm_email_sequences (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL,
  description     TEXT,
  status          TEXT DEFAULT 'draft', -- 'draft','active','paused','archived'
  trigger_event   TEXT,
  trigger_filter_json TEXT,
  steps_json      TEXT NOT NULL, -- [{template_id, delay_days, send_time, condition_json}]
  exit_conditions_json TEXT,
  stats_json      TEXT DEFAULT '{"enrolled":0,"active":0,"completed":0,"replied":0,"bounced":0}',
  created_by      TEXT,
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_sequence_enrollments (
  id          TEXT PRIMARY KEY,
  sequence_id TEXT NOT NULL,
  contact_id  TEXT NOT NULL,
  lead_id     TEXT,
  status      TEXT DEFAULT 'active', -- 'active','paused','completed','unsubscribed','bounced'
  current_step INTEGER DEFAULT 0,
  next_send_at TEXT,
  enrolled_by TEXT,
  enrolled_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT,
  UNIQUE (sequence_id, contact_id)
);

CREATE TABLE IF NOT EXISTS crm_sequence_steps_sent (
  id          TEXT PRIMARY KEY,
  enrollment_id TEXT NOT NULL,
  step_index  INTEGER NOT NULL,
  template_id TEXT,
  sent_at     TEXT DEFAULT (datetime('now')),
  opened_at   TEXT,
  clicked_at  TEXT,
  replied_at  TEXT,
  bounced_at  TEXT,
  status      TEXT DEFAULT 'sent' -- 'sent','opened','clicked','replied','bounced','failed'
);

-- Workflow automations
CREATE TABLE IF NOT EXISTS crm_workflows (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  trigger_type TEXT NOT NULL, -- 'lead_created','stage_changed','tag_added','field_updated','time_elapsed','score_changed','task_completed','incoming_email','crm_user_assigned'
  trigger_config_json TEXT,
  conditions_json TEXT,
  actions_json TEXT NOT NULL,
  active      INTEGER DEFAULT 1,
  is_template INTEGER DEFAULT 0,
  category    TEXT, -- 'lead_assignment','notification','enrichment','email','task_creation','stage_change','webhook'
  run_count   INTEGER DEFAULT 0,
  last_run_at TEXT,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_workflow_runs (
  id          TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  entity_type TEXT,
  entity_id   TEXT,
  status      TEXT DEFAULT 'pending',
  log_json    TEXT,
  started_at  TEXT DEFAULT (datetime('now')),
  completed_at TEXT
);

-- Custom Fields
CREATE TABLE IF NOT EXISTS crm_custom_fields (
  id          TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL, -- 'lead','contact','deal','company','task'
  name        TEXT NOT NULL, -- database-safe key
  label       TEXT NOT NULL,
  field_type  TEXT NOT NULL, -- 'text','textarea','number','currency','date','datetime','select','multiselect','checkbox','radio','url','email','phone','user_lookup'
  options_json TEXT, -- for select/multiselect/radio: ['Option 1', 'Option 2']
  default_value TEXT,
  placeholder TEXT,
  help_text   TEXT,
  is_required INTEGER DEFAULT 0,
  is_unique   INTEGER DEFAULT 0,
  show_in_list INTEGER DEFAULT 0,
  display_order INTEGER DEFAULT 0,
  active      INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Lead scoring rules
CREATE TABLE IF NOT EXISTS crm_lead_scoring_rules (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  trigger_event TEXT NOT NULL, -- 'email_open','email_click','email_reply','email_bounce','form_submit','page_visit','pricing_view','demo_request','meeting_booked','meeting_attended','payment_made','manual'
  condition_json TEXT,
  score_delta INTEGER NOT NULL, -- can be negative
  cooldown_hours INTEGER DEFAULT 0,
  max_per_lead INTEGER DEFAULT 0, -- 0 = unlimited
  active      INTEGER DEFAULT 1,
  applies_to_lifecycle_stage_id TEXT, -- null = all
  category    TEXT, -- 'engagement','fit','intent','demographic','behavior'
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_lead_score_history (
  id          TEXT PRIMARY KEY,
  lead_id     TEXT NOT NULL,
  rule_id     TEXT,
  score_delta INTEGER NOT NULL,
  previous_score INTEGER,
  new_score   INTEGER,
  reason      TEXT,
  metadata_json TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Sales targets (per user / team)
CREATE TABLE IF NOT EXISTS crm_targets (
  id          TEXT PRIMARY KEY,
  user_id     TEXT,
  team_id     TEXT,
  metric      TEXT NOT NULL, -- 'revenue','deals_won','leads','meetings_booked','activities'
  period      TEXT NOT NULL, -- 'monthly','quarterly','yearly','weekly'
  period_start TEXT NOT NULL,
  period_end  TEXT NOT NULL,
  target_value REAL NOT NULL,
  actual_value REAL DEFAULT 0,
  currency    TEXT DEFAULT 'USD',
  notes       TEXT,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Activity Log (unified timeline)
CREATE TABLE IF NOT EXISTS crm_activity_log (
  id          TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL, -- 'lead','deal','contact','company','task','note','activity'
  entity_id   TEXT NOT NULL,
  event_type  TEXT NOT NULL, -- see comprehensive list
  description TEXT,
  actor_user_id TEXT,
  metadata_json TEXT,
  page_id     TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Bookings extended for CRM (link booking ↔ lead/deal/contact)
CREATE TABLE IF NOT EXISTS crm_booking_links (
  id          TEXT PRIMARY KEY,
  booking_id  TEXT NOT NULL,
  lead_id     TEXT,
  contact_id  TEXT,
  deal_id     TEXT,
  link_type   TEXT, -- 'discovery','demo','closing','follow_up','kickoff','review'
  outcome     TEXT, -- 'won','lost','rescheduled','no_show'
  notes       TEXT,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Chat → CRM lead link
CREATE TABLE IF NOT EXISTS crm_chat_links (
  id          TEXT PRIMARY KEY,
  chat_id     TEXT NOT NULL,
  lead_id     TEXT,
  contact_id  TEXT,
  deal_id     TEXT,
  message_count INTEGER DEFAULT 0,
  intent_detected TEXT,
  qualified   INTEGER DEFAULT 0,
  last_message TEXT,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Saved views (per-user table layouts)
CREATE TABLE IF NOT EXISTS crm_saved_views (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  name        TEXT NOT NULL,
  filters_json TEXT NOT NULL,
  columns_json TEXT,
  sort_json   TEXT,
  is_default  INTEGER DEFAULT 0,
  is_shared   INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- In-app notifications (per-user)
CREATE TABLE IF NOT EXISTS crm_notifications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL,
  type        TEXT NOT NULL, -- 'assignment','mention','task_due','deal_won','lead_captured','stage_changed','comment','reminder','custom'
  title       TEXT NOT NULL,
  message     TEXT,
  link        TEXT,
  icon        TEXT,
  priority    TEXT DEFAULT 'normal',
  entity_type TEXT,
  entity_id   TEXT,
  read_at     TEXT,
  archived_at TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Reminders (for scheduled notifications)
CREATE TABLE IF NOT EXISTS crm_reminders (
  id          TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  remind_at   TEXT NOT NULL,
  channel     TEXT DEFAULT 'inapp', -- 'inapp','email','sms','whatsapp'
  message     TEXT,
  status      TEXT DEFAULT 'pending', -- 'pending','sent','cancelled','snoozed'
  sent_at     TEXT,
  snooze_until TEXT,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Calendar Events (meetings / appointments with attendees)
CREATE TABLE IF NOT EXISTS crm_calendar_events (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  description     TEXT,
  type            TEXT DEFAULT 'meeting', -- 'meeting','demo','call','task_block','reminder','event'
  start_at        TEXT NOT NULL,
  end_at          TEXT NOT NULL,
  timezone        TEXT DEFAULT 'UTC',
  all_day         INTEGER DEFAULT 0,
  location        TEXT,
  meeting_url     TEXT,
  meeting_provider TEXT, -- 'google_meet','zoom','teams','jitsi','inhouse'
  meeting_metadata TEXT,
  lead_id         TEXT,
  contact_id      TEXT,
  deal_id         TEXT,
  company_id      TEXT,
  task_id         TEXT,
  organizer_id    TEXT,
  attendees_json  TEXT DEFAULT '[]',
  response_status_json TEXT, -- {user_id: 'accepted'|'declined'|'tentative'|'pending'}
  visibility      TEXT DEFAULT 'private', -- 'private','team','public'
  recurrence_json TEXT,
  reminders_json  TEXT, -- [{minutes: 10, channel: 'email'}]
  status          TEXT DEFAULT 'scheduled', -- 'scheduled','confirmed','cancelled','completed','tentative'
  booking_id      TEXT,
  page_id         TEXT,
  created_by      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

-- File attachments
CREATE TABLE IF NOT EXISTS crm_attachments (
  id          TEXT PRIMARY KEY,
  filename    TEXT NOT NULL,
  original_name TEXT,
  mime_type   TEXT,
  size_bytes  INTEGER,
  url         TEXT,
  entity_type TEXT, -- 'lead','deal','task','activity','note','contact'
  entity_id   TEXT,
  uploaded_by TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Webhook subscriptions (outbound)
CREATE TABLE IF NOT EXISTS crm_webhooks (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  url         TEXT NOT NULL,
  secret      TEXT,
  events      TEXT DEFAULT '[]',
  active      INTEGER DEFAULT 1,
  headers_json TEXT,
  retry_count INTEGER DEFAULT 3,
  timeout_ms  INTEGER DEFAULT 30000,
  last_triggered_at TEXT,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS crm_webhook_deliveries (
  id          TEXT PRIMARY KEY,
  webhook_id  TEXT NOT NULL,
  event       TEXT NOT NULL,
  payload     TEXT,
  status_code INTEGER,
  response_body TEXT,
  attempt     INTEGER DEFAULT 1,
  error       TEXT,
  duration_ms INTEGER,
  delivered_at TEXT DEFAULT (datetime('now'))
);

-- Audit log extension for CRM actions
CREATE TABLE IF NOT EXISTS crm_audit_log (
  id          TEXT PRIMARY KEY,
  actor_user_id TEXT,
  action      TEXT NOT NULL,
  entity_type TEXT,
  entity_id   TEXT,
  details     TEXT,
  ip_address  TEXT,
  user_agent  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Dashboards (per-user layout)
CREATE TABLE IF NOT EXISTS crm_dashboards (
  id          TEXT PRIMARY KEY,
  user_id     TEXT,
  team_id     TEXT,
  name        TEXT DEFAULT 'My Dashboard',
  layout_json TEXT NOT NULL,
  is_default  INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

-- Saved Reports
CREATE TABLE IF NOT EXISTS crm_reports (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  description TEXT,
  entity_type TEXT NOT NULL,
  config_json TEXT NOT NULL,
  chart_type  TEXT DEFAULT 'table',
  schedule    TEXT, -- 'daily','weekly','monthly'
  recipients_json TEXT,
  last_run_at TEXT,
  next_run_at TEXT,
  is_public   INTEGER DEFAULT 0,
  created_by  TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Mailbox (linked email → CRM)
CREATE TABLE IF NOT EXISTS crm_email_threads (
  id          TEXT PRIMARY KEY,
  thread_id   TEXT, -- external provider thread ID
  subject     TEXT NOT NULL,
  participants_json TEXT,
  messages_json TEXT DEFAULT '[]',
  lead_id     TEXT,
  contact_id  TEXT,
  deal_id     TEXT,
  status      TEXT DEFAULT 'open', -- 'open','closed','spam','archived'
  assigned_to TEXT,
  last_message_at TEXT,
  unread_count INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- Inbound leads from landing pages (router endpoint)
CREATE TABLE IF NOT EXISTS crm_web_leads (
  id          TEXT PRIMARY KEY,
  page_id     TEXT,
  visitor_id  TEXT,
  first_name  TEXT,
  last_name   TEXT,
  email       TEXT,
  phone       TEXT,
  company     TEXT,
  job_title   TEXT,
  message     TEXT,
  form_data_json TEXT,
  utm_json    TEXT,
  ip_address  TEXT,
  user_agent  TEXT,
  referrer    TEXT,
  landing_url TEXT,
  processed   INTEGER DEFAULT 0,
  lead_id     TEXT,
  created_at  TEXT DEFAULT (datetime('now'))
);
`,

  // ── Seed default data ────────────────────────────────────────
  async seed(db) {
    const tenantSeed = (count, sql) => {
      const r = count === 0;
      if (!r) return false;
      sql();
      return true;
    };

    // Default lifecycle stages
    const lcStages = [
      { name: 'Subscriber', color: '#94a3b8', scoreMin: 0, scoreMax: 19 },
      { name: 'Lead', color: '#64748b', scoreMin: 20, scoreMax: 39 },
      { name: 'MQL', color: '#3b82f6', scoreMin: 40, scoreMax: 59 },
      { name: 'SQL', color: '#6366f1', scoreMin: 60, scoreMax: 79 },
      { name: 'Opportunity', color: '#8b5cf6', scoreMin: 80, scoreMax: 89 },
      { name: 'Customer', color: '#10b981', scoreMin: 90, scoreMax: 100 },
      { name: 'Evangelist', color: '#f59e0b', scoreMin: 100, scoreMax: 100 },
    ];
    const lcCount = db.prepare('SELECT count(*) as c FROM crm_lifecycle_stages').get().c;
    if (lcCount === 0) {
      const ins = db.prepare('INSERT INTO crm_lifecycle_stages (id,name,color,display_order,score_min,score_max) VALUES (?,?,?,?,?,?)');
      lcStages.forEach((s, i) => ins.run(uuidv4(), s.name, s.color, i, s.scoreMin, s.scoreMax));
    }

    // Default lead statuses
    const leadStatuses = [
      { name: 'New',          color: '#94a3b8', order: 0 },
      { name: 'Contacted',    color: '#3b82f6', order: 1 },
      { name: 'Working',      color: '#6366f1', order: 2 },
      { name: 'Qualified',    color: '#8b5cf6', order: 3 },
      { name: 'Unqualified',  color: '#64748b', order: 4, disq: 1 },
      { name: 'Converted',    color: '#10b981', order: 5, conv: 1 },
    ];
    const lsCount = db.prepare('SELECT count(*) as c FROM crm_lead_statuses').get().c;
    if (lsCount === 0) {
      const ins = db.prepare('INSERT INTO crm_lead_statuses (id,name,color,display_order,is_disqualified,is_converted) VALUES (?,?,?,?,?,?)');
      leadStatuses.forEach(s => ins.run(uuidv4(), s.name, s.color, s.order, s.disq || 0, s.conv || 0));
    }

    // Default lead sources
    const sources = ['Website','Referral','Paid Ads','Organic Search','Social Media','Direct','Email Campaign','Trade Show','Partner','Cold Outreach','Chat','Booking Form','Import'];
    const srcCount = db.prepare('SELECT count(*) as c FROM crm_lead_sources').get().c;
    if (srcCount === 0) {
      const ins = db.prepare('INSERT INTO crm_lead_sources (id,name,type,active) VALUES (?,?,?,1)');
      sources.forEach(name => ins.run(uuidv4(), name, 'manual'));
    }

    // Default pipeline with stages
    const pipeCount = db.prepare('SELECT count(*) as c FROM crm_pipelines').get().c;
    if (pipeCount === 0) {
      const pipelineId = uuidv4();
      db.prepare('INSERT INTO crm_pipelines (id,name,description,is_default) VALUES (?,?,?,1)').run(pipelineId, 'Sales Pipeline', 'Default sales pipeline');
      const stages = [
        { name: 'New',          prob: 10,  color: '#94a3b8', sla: 24 },
        { name: 'Contacted',    prob: 25,  color: '#3b82f6', sla: 48 },
        { name: 'Qualified',    prob: 50,  color: '#6366f1', sla: 72 },
        { name: 'Proposal',     prob: 75,  color: '#f59e0b', sla: 168 },
        { name: 'Negotiation',  prob: 85,  color: '#ec4899', sla: 72 },
        { name: 'Won',          prob: 100, color: '#10b981', won: 1 },
        { name: 'Lost',         prob: 0,   color: '#ef4444', lost: 1 },
      ];
      const ins = db.prepare('INSERT INTO crm_pipeline_stages (id,pipeline_id,name,probability,color,display_order,sla_hours,is_won_stage,is_lost_stage) VALUES (?,?,?,?,?,?,?,?,?)');
      stages.forEach((s, i) => ins.run(uuidv4(), pipelineId, s.name, s.prob, s.color, i, s.sla, s.won || 0, s.lost || 0));
    }

    // Default lead scoring rules
    const rules = [
      { name: 'Visited Pricing Page',    event: 'pricing_view',       score: 25, category: 'intent' },
      { name: 'Submitted Form',          event: 'form_submit',        score: 20, category: 'engagement' },
      { name: 'Opened Email',            event: 'email_open',         score: 5,  category: 'engagement' },
      { name: 'Clicked Email Link',      event: 'email_click',        score: 10, category: 'engagement' },
      { name: 'Replied to Email',        event: 'email_reply',        score: 30, category: 'engagement' },
      { name: 'Booked a Meeting',        event: 'meeting_booked',     score: 40, category: 'engagement' },
      { name: 'Attended Demo',           event: 'meeting_attended',   score: 30, category: 'engagement' },
      { name: 'Requested Demo',          event: 'demo_request',       score: 50, category: 'intent' },
      { name: 'Made Payment',            event: 'payment_made',       score: 60, category: 'fit' },
      { name: 'Downloaded Resource',     event: 'page_visit',         score: 15, category: 'engagement' },
      { name: 'Phone Number Provided',   event: 'manual',             score: 20, category: 'fit' },
      { name: 'Company Name Provided',   event: 'manual',             score: 10, category: 'fit' },
      { name: 'Job Title Provided',      event: 'manual',             score: 15, category: 'fit' },
      { name: 'Long Email Reply',        event: 'email_reply',        score: 15, category: 'engagement' },
      { name: 'Email Bounced',           event: 'email_bounce',       score: -10, category: 'demographic' },
    ];
    const srCount = db.prepare('SELECT count(*) as c FROM crm_lead_scoring_rules').get().c;
    if (srCount === 0) {
      const ins = db.prepare('INSERT INTO crm_lead_scoring_rules (id,name,trigger_event,score_delta,category,active) VALUES (?,?,?,?,?,1)');
      rules.forEach(r => ins.run(uuidv4(), r.name, r.event, r.score, r.category));
    }

    // Default tags
    const tags = [
      { name: 'VIP', color: '#ec4899' },
      { name: 'Enterprise', color: '#6366f1' },
      { name: 'SMB', color: '#10b981' },
      { name: 'Hot Lead', color: '#f59e0b' },
      { name: 'Cold Lead', color: '#94a3b8' },
      { name: 'Referral', color: '#06b6d4' },
      { name: 'Priority', color: '#ef4444' },
      { name: 'Decision Maker', color: '#8b5cf6' },
      { name: 'Influencer', color: '#3b82f6' },
      { name: 'Champion', color: '#10b981' },
      { name: 'Budget Approved', color: '#22c55e' },
      { name: 'Decision Pending', color: '#eab308' },
      { name: 'Do Not Contact', color: '#dc2626' },
    ];
    const tagCount = db.prepare('SELECT count(*) as c FROM crm_tags').get().c;
    if (tagCount === 0) {
      const ins = db.prepare('INSERT INTO crm_tags (id,name,color) VALUES (?,?,?)');
      tags.forEach(t => ins.run(uuidv4(), t.name, t.color));
    }

    // Default distribution rule (round-robin)
    const distCount = db.prepare('SELECT count(*) as c FROM crm_distribution_rules').get().c;
    if (distCount === 0) {
      db.prepare('INSERT INTO crm_distribution_rules (id,name,strategy,config_json,active,priority) VALUES (?,?,?,?,1,0)')
        .run(uuidv4(), 'Default Round Robin', 'round_robin', JSON.stringify({ user_ids: [] }));
    }

    // Default email templates
    const templates = [
      { name: 'Welcome',           subject: 'Welcome to {{company}}!',          category: 'introduction' },
      { name: 'First Follow-up',   subject: 'Following up on your inquiry',      category: 'follow_up' },
      { name: 'Second Follow-up',  subject: 'Did you get a chance to review?',   category: 'follow_up' },
      { name: 'Demo Confirmation', subject: 'Demo confirmed for {{date}}',       category: 'introduction' },
      { name: 'Proposal Sent',     subject: 'Your proposal is ready',            category: 'proposal' },
      { name: 'Quote',             subject: 'Your custom quote',                 category: 'proposal' },
      { name: 'Thank You',         subject: 'Thank you for your business',       category: 'thank_you' },
      { name: 'Win-back',          subject: 'We miss you - special offer inside',category: 'reengagement' },
      { name: 'Reactivation',      subject: "Let's reconnect",                   category: 'reengagement' },
      { name: 'Trial Ending',      subject: 'Your trial ends in {{days}} days',  category: 'notification' },
      { name: 'Invoice',           subject: 'Invoice {{number}}',                category: 'invoice' },
      { name: 'Quote Reminder',    subject: 'Quote expires {{date}}',            category: 'reengagement' },
    ];
    const tplCount = db.prepare('SELECT count(*) as c FROM crm_email_templates').get().c;
    if (tplCount === 0) {
      const ins = db.prepare('INSERT INTO crm_email_templates (id,name,subject,body_html,category,is_shared,created_by) VALUES (?,?,?,?,?,0,NULL)');
      templates.forEach(t => ins.run(uuidv4(), t.name, t.subject, `<p>{{first_name}},</p><p>${t.name} template</p>`, t.category));
    }

    return true;
  }
};
