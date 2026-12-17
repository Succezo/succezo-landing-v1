module.exports = `
-- Industry Inventory: Inventory items for industry-specific operations
CREATE TABLE IF NOT EXISTS industry_inventory (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  industry      TEXT NOT NULL,
  name          TEXT NOT NULL,
  sku           TEXT UNIQUE,
  category      TEXT,
  stock         INTEGER DEFAULT 0,
  unit          TEXT DEFAULT 'pcs',
  reorder_level INTEGER DEFAULT 0,
  unit_price    REAL DEFAULT 0,
  expiry_date   TEXT,
  batch_number  TEXT,
  location      TEXT,
  status        TEXT DEFAULT 'active',
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_industry_inventory_industry ON industry_inventory(industry);
CREATE INDEX IF NOT EXISTS idx_industry_inventory_sku ON industry_inventory(sku);
CREATE INDEX IF NOT EXISTS idx_industry_inventory_status ON industry_inventory(status);
`;
