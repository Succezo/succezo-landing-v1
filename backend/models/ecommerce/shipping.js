module.exports = `
-- Shipping Addresses
CREATE TABLE IF NOT EXISTS shipping_addresses (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER REFERENCES users(id),
  order_id        INTEGER REFERENCES orders(id),
  name            TEXT NOT NULL,
  phone           TEXT,
  address_line1   TEXT NOT NULL,
  address_line2   TEXT,
  city            TEXT NOT NULL,
  state           TEXT NOT NULL,
  country         TEXT NOT NULL,
  postal_code     TEXT NOT NULL,
  is_default      INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_shipping_addresses_user ON shipping_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_shipping_addresses_order ON shipping_addresses(order_id);

-- Shipments: Shipping tracking records
CREATE TABLE IF NOT EXISTS shipments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id        INTEGER REFERENCES orders(id),
  carrier         TEXT NOT NULL,
  tracking_number TEXT,
  status          TEXT DEFAULT 'pending',
  estimated_delivery TEXT,
  actual_delivery TEXT,
  weight          REAL,
  cost            REAL DEFAULT 0,
  metadata        TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_shipments_order ON shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_number);
`;
