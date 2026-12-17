module.exports = `
-- Migration 002: CRM tables (contacts, deals, tasks, companies, custom_fields)

-- Contacts
CREATE TABLE IF NOT EXISTS contacts (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name      TEXT,
  last_name       TEXT,
  email           TEXT UNIQUE,
  phone           TEXT,
  company         TEXT,
  job_title       TEXT,
  lead_source     TEXT DEFAULT 'web',
  lead_status     TEXT DEFAULT 'new',
  lead_score      INTEGER DEFAULT 0,
  is_verified     INTEGER DEFAULT 0,
  is_do_not_contact INTEGER DEFAULT 0,
  tags            TEXT DEFAULT '[]',
  custom_fields   TEXT DEFAULT '{}',
  address_line1   TEXT,
  address_line2   TEXT,
  city            TEXT,
  state           TEXT,
  country         TEXT,
  postal_code     TEXT,
  last_contacted  TEXT,
  owner_id        INTEGER REFERENCES users(id),
  company_id      INTEGER REFERENCES companies(id),
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);
CREATE INDEX IF NOT EXISTS idx_contacts_phone ON contacts(phone);
CREATE INDEX IF NOT EXISTS idx_contacts_status ON contacts(lead_status);
CREATE INDEX IF NOT EXISTS idx_contacts_owner ON contacts(owner_id);
CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company_id);

-- Duplicate Groups
CREATE TABLE IF NOT EXISTS duplicate_groups (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  primary_id  INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  duplicate_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  confidence  REAL DEFAULT 0,
  status      TEXT DEFAULT 'pending',
  merged_at   TEXT,
  merged_by   INTEGER REFERENCES users(id),
  created_at  TEXT DEFAULT (datetime('now')),
  UNIQUE(primary_id, duplicate_id)
);

CREATE INDEX IF NOT EXISTS idx_duplicate_groups_primary ON duplicate_groups(primary_id);
CREATE INDEX IF NOT EXISTS idx_duplicate_groups_duplicate ON duplicate_groups(duplicate_id);
CREATE INDEX IF NOT EXISTS idx_duplicate_groups_status ON duplicate_groups(status);

-- Contact Activities
CREATE TABLE IF NOT EXISTS contact_activities (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id  INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,
  subject     TEXT,
  notes       TEXT,
  duration    INTEGER,
  created_by  INTEGER REFERENCES users(id),
  metadata    TEXT DEFAULT '{}',
  created_at  TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_contact_activities_contact ON contact_activities(contact_id);
CREATE INDEX IF NOT EXISTS idx_contact_activities_type ON contact_activities(type);

-- Deals
CREATE TABLE IF NOT EXISTS deals (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  title           TEXT NOT NULL,
  description     TEXT,
  value           REAL DEFAULT 0,
  currency        TEXT DEFAULT 'USD',
  stage           TEXT DEFAULT 'lead',
  probability     INTEGER DEFAULT 10,
  expected_close  TEXT,
  actual_close    TEXT,
  contact_id      INTEGER REFERENCES contacts(id),
  company_id      INTEGER REFERENCES companies(id),
  owner_id        INTEGER REFERENCES users(id),
  pipeline_id     INTEGER,
  lost_reason     TEXT,
  tags            TEXT DEFAULT '[]',
  custom_fields   TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage);
CREATE INDEX IF NOT EXISTS idx_deals_owner ON deals(owner_id);
CREATE INDEX IF NOT EXISTS idx_deals_contact ON deals(contact_id);
CREATE INDEX IF NOT EXISTS idx_deals_company ON deals(company_id);
CREATE INDEX IF NOT EXISTS idx_deals_pipeline ON deals(pipeline_id);

-- Tasks
CREATE TABLE IF NOT EXISTS tasks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT NOT NULL,
  description   TEXT,
  status        TEXT DEFAULT 'pending',
  priority      TEXT DEFAULT 'medium',
  type          TEXT DEFAULT 'task',
  due_date      TEXT,
  completed_at  TEXT,
  contact_id    INTEGER REFERENCES contacts(id),
  deal_id       INTEGER REFERENCES deals(id),
  assigned_to   INTEGER REFERENCES users(id),
  created_by    INTEGER REFERENCES users(id),
  tags          TEXT DEFAULT '[]',
  custom_fields TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_contact ON tasks(contact_id);

-- Companies
CREATE TABLE IF NOT EXISTS companies (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT NOT NULL,
  domain          TEXT UNIQUE,
  industry        TEXT,
  size            TEXT,
  revenue         REAL,
  phone           TEXT,
  email           TEXT,
  website         TEXT,
  address_line1   TEXT,
  address_line2   TEXT,
  city            TEXT,
  state           TEXT,
  country         TEXT,
  postal_code     TEXT,
  logo_url        TEXT,
  description     TEXT,
  tags            TEXT DEFAULT '[]',
  custom_fields   TEXT DEFAULT '{}',
  owner_id        INTEGER REFERENCES users(id),
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_companies_domain ON companies(domain);
CREATE INDEX IF NOT EXISTS idx_companies_owner ON companies(owner_id);
CREATE INDEX IF NOT EXISTS idx_companies_industry ON companies(industry);

-- Custom Fields
CREATE TABLE IF NOT EXISTS custom_fields (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  label       TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  field_type  TEXT NOT NULL,
  options     TEXT DEFAULT '[]',
  is_required INTEGER DEFAULT 0,
  sort_order  INTEGER DEFAULT 0,
  is_active   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_custom_fields_entity ON custom_fields(entity_type);
CREATE INDEX IF NOT EXISTS idx_custom_fields_active ON custom_fields(is_active);
`;
