module.exports = `
-- Deals: Sales deals/opportunities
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
`;
