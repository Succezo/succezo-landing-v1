module.exports = `
-- Industry POS: Point-of-sale transactions per industry
CREATE TABLE IF NOT EXISTS industry_pos_transactions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  industry      TEXT NOT NULL,
  transaction_code TEXT UNIQUE NOT NULL,
  items         TEXT NOT NULL DEFAULT '[]',
  subtotal      REAL NOT NULL,
  tax           REAL DEFAULT 0,
  discount      REAL DEFAULT 0,
  total         REAL NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT DEFAULT 'pending',
  cashier_id    INTEGER REFERENCES users(id),
  customer_name TEXT,
  customer_phone TEXT,
  notes         TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_industry_pos_industry ON industry_pos_transactions(industry);
CREATE INDEX IF NOT EXISTS idx_industry_pos_created ON industry_pos_transactions(created_at);
`;
