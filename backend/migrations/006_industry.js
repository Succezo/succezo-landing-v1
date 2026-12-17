module.exports = `
-- Migration 006: Industry template tables

-- Industry Templates
CREATE TABLE IF NOT EXISTS industry_templates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  industry      TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  template_type TEXT NOT NULL,
  content       TEXT NOT NULL DEFAULT '{}',
  preview_image TEXT,
  tags          TEXT DEFAULT '[]',
  is_default    INTEGER DEFAULT 0,
  usage_count   INTEGER DEFAULT 0,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_industry_templates_industry ON industry_templates(industry);
CREATE INDEX IF NOT EXISTS idx_industry_templates_type ON industry_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_industry_templates_default ON industry_templates(is_default);

-- Industry Inventory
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

-- Industry POS Transactions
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

-- Industry Booking Types
CREATE TABLE IF NOT EXISTS industry_booking_types (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  industry      TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  duration      INTEGER NOT NULL,
  buffer_time   INTEGER DEFAULT 0,
  price         REAL DEFAULT 0,
  currency      TEXT DEFAULT 'USD',
  is_available  INTEGER DEFAULT 1,
  requires_approval INTEGER DEFAULT 0,
  max_participants INTEGER DEFAULT 1,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_industry_booking_types_industry ON industry_booking_types(industry);
CREATE INDEX IF NOT EXISTS idx_industry_booking_types_available ON industry_booking_types(is_available);
`;
