module.exports = `
-- Migration 009: Advanced features (inventory, POS, marketing, booking)

-- Scheduled Jobs
CREATE TABLE IF NOT EXISTS scheduled_jobs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  type          TEXT NOT NULL,
  payload       TEXT DEFAULT '{}',
  status        TEXT DEFAULT 'scheduled',
  run_at        TEXT,
  cron          TEXT,
  retries       INTEGER DEFAULT 3,
  timeout       INTEGER DEFAULT 300000,
  priority      INTEGER DEFAULT 5,
  attempts      INTEGER DEFAULT 0,
  last_attempt  TEXT,
  last_error    TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_status ON scheduled_jobs(status);
CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_run_at ON scheduled_jobs(run_at);
CREATE INDEX IF NOT EXISTS idx_scheduled_jobs_type ON scheduled_jobs(type);

-- Workflow Runs
CREATE TABLE IF NOT EXISTS workflow_runs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  workflow_name TEXT NOT NULL,
  status        TEXT DEFAULT 'success',
  steps         TEXT DEFAULT '[]',
  context       TEXT DEFAULT '{}',
  error         TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_workflow_runs_name ON workflow_runs(workflow_name);
CREATE INDEX IF NOT EXISTS idx_workflow_runs_status ON workflow_runs(status);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  message       TEXT,
  type          TEXT DEFAULT 'info',
  data          TEXT DEFAULT '{}',
  is_read       INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

-- Segments
CREATE TABLE IF NOT EXISTS segments (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  filters       TEXT NOT NULL DEFAULT '{}',
  contact_count INTEGER DEFAULT 0,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_segments_active ON segments(is_active);

-- Segment Contacts
CREATE TABLE IF NOT EXISTS segment_contacts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  segment_id    INTEGER NOT NULL REFERENCES segments(id) ON DELETE CASCADE,
  contact_id    INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  added_at      TEXT DEFAULT (datetime('now')),
  UNIQUE(segment_id, contact_id)
);

CREATE INDEX IF NOT EXISTS idx_segment_contacts_segment ON segment_contacts(segment_id);
CREATE INDEX IF NOT EXISTS idx_segment_contacts_contact ON segment_contacts(contact_id);

-- Automation Rules
CREATE TABLE IF NOT EXISTS automation_rules (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  trigger_type  TEXT NOT NULL,
  trigger_config TEXT DEFAULT '{}',
  conditions    TEXT DEFAULT '{}',
  actions       TEXT DEFAULT '[]',
  status        TEXT DEFAULT 'active',
  is_active     INTEGER DEFAULT 1,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_automation_rules_active ON automation_rules(is_active);
CREATE INDEX IF NOT EXISTS idx_automation_rules_trigger ON automation_rules(trigger_type);

-- Marketing Campaigns
CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  type          TEXT DEFAULT 'email',
  status        TEXT DEFAULT 'draft',
  segment_id    INTEGER REFERENCES segments(id),
  content       TEXT DEFAULT '{}',
  schedule      TEXT DEFAULT '{}',
  metrics       TEXT DEFAULT '{}',
  sent_count    INTEGER DEFAULT 0,
  opened_count  INTEGER DEFAULT 0,
  clicked_count INTEGER DEFAULT 0,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_status ON marketing_campaigns(status);
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns_type ON marketing_campaigns(type);

-- Pipelines (CRM Pipelines)
CREATE TABLE IF NOT EXISTS crm_pipelines (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  stages        TEXT NOT NULL DEFAULT '[]',
  is_default    INTEGER DEFAULT 0,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_crm_pipelines_active ON crm_pipelines(is_active);

-- Audit Log
CREATE TABLE IF NOT EXISTS audit_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  action        TEXT NOT NULL,
  entity_type   TEXT,
  entity_id     INTEGER,
  changes       TEXT DEFAULT '{}',
  ip_address    TEXT,
  user_agent    TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);

-- Subscriptions / Memberships
CREATE TABLE IF NOT EXISTS subscriptions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan          TEXT NOT NULL,
  status        TEXT DEFAULT 'active',
  starts_at     TEXT NOT NULL,
  ends_at       TEXT,
  billing_cycle TEXT DEFAULT 'monthly',
  amount        REAL DEFAULT 0,
  currency      TEXT DEFAULT 'USD',
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);
`;
