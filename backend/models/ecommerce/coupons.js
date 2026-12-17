module.exports = `
-- Tax Rules
CREATE TABLE IF NOT EXISTS tax_rules (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  country       TEXT NOT NULL,
  state         TEXT,
  city          TEXT,
  rate          REAL NOT NULL,
  type          TEXT DEFAULT 'percentage',
  is_inclusive  INTEGER DEFAULT 0,
  priority      INTEGER DEFAULT 0,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tax_rules_country ON tax_rules(country);
CREATE INDEX IF NOT EXISTS idx_tax_rules_state ON tax_rules(state);
CREATE INDEX IF NOT EXISTS idx_tax_rules_active ON tax_rules(is_active);

-- Coupons: Discount codes
CREATE TABLE IF NOT EXISTS coupons (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  code          TEXT UNIQUE NOT NULL,
  name          TEXT,
  description   TEXT,
  type          TEXT NOT NULL,
  value         REAL NOT NULL,
  minimum_amount REAL DEFAULT 0,
  maximum_discount REAL,
  usage_limit   INTEGER,
  usage_count   INTEGER DEFAULT 0,
  per_user_limit INTEGER DEFAULT 1,
  applies_to    TEXT DEFAULT 'all',
  product_ids   TEXT DEFAULT '[]',
  category_ids  TEXT DEFAULT '[]',
  starts_at     TEXT,
  expires_at    TEXT,
  is_active     INTEGER DEFAULT 1,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(is_active);
CREATE INDEX IF NOT EXISTS idx_coupons_expires ON coupons(expires_at);
`;
