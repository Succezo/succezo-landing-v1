module.exports = `
-- Companies: CRM company records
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
`;
