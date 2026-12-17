module.exports = `
-- Contacts: CRM contact records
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

-- Duplicate Groups: For deduplication tracking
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

-- Contact Activities: Interaction history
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
`;
