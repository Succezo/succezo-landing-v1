module.exports = `
-- Migration 004: E-commerce tables

-- Products
CREATE TABLE IF NOT EXISTS products (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sku           TEXT UNIQUE,
  name          TEXT NOT NULL,
  slug          TEXT UNIQUE NOT NULL,
  description   TEXT,
  short_description TEXT,
  price         REAL NOT NULL,
  compare_price REAL,
  cost_price    REAL,
  currency      TEXT DEFAULT 'USD',
  stock         INTEGER DEFAULT 0,
  track_inventory INTEGER DEFAULT 1,
  weight        REAL,
  dimensions    TEXT DEFAULT '{}',
  category_id   INTEGER,
  images        TEXT DEFAULT '[]',
  tags          TEXT DEFAULT '[]',
  attributes    TEXT DEFAULT '{}',
  variants      TEXT DEFAULT '[]',
  seo_data      TEXT DEFAULT '{}',
  status        TEXT DEFAULT 'draft',
  is_featured   INTEGER DEFAULT 0,
  vendor        TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);

-- Product Categories
CREATE TABLE IF NOT EXISTS product_categories (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT NOT NULL,
  slug            TEXT UNIQUE NOT NULL,
  description     TEXT,
  parent_id       INTEGER REFERENCES product_categories(id),
  image           TEXT,
  seo_data        TEXT DEFAULT '{}',
  sort_order      INTEGER DEFAULT 0,
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_product_categories_slug ON product_categories(slug);
CREATE INDEX IF NOT EXISTS idx_product_categories_parent ON product_categories(parent_id);

-- Orders
CREATE TABLE IF NOT EXISTS orders (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_number    TEXT UNIQUE NOT NULL,
  user_id         INTEGER REFERENCES users(id),
  customer_name   TEXT NOT NULL,
  customer_email  TEXT NOT NULL,
  customer_phone  TEXT,
  shipping_address TEXT DEFAULT '{}',
  billing_address  TEXT DEFAULT '{}',
  subtotal        REAL NOT NULL,
  tax_amount      REAL DEFAULT 0,
  shipping_amount REAL DEFAULT 0,
  discount_amount REAL DEFAULT 0,
  total           REAL NOT NULL,
  currency        TEXT DEFAULT 'USD',
  status          TEXT DEFAULT 'pending',
  payment_status  TEXT DEFAULT 'pending',
  fulfillment_status TEXT DEFAULT 'unfulfilled',
  payment_method  TEXT,
  payment_id      TEXT,
  coupon_code     TEXT,
  notes           TEXT,
  metadata        TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

-- Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id      INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id    INTEGER REFERENCES products(id),
  variant_id    TEXT,
  name          TEXT NOT NULL,
  sku           TEXT,
  price         REAL NOT NULL,
  quantity      INTEGER NOT NULL,
  tax_amount    REAL DEFAULT 0,
  discount      REAL DEFAULT 0,
  total         REAL NOT NULL,
  metadata      TEXT DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id        INTEGER REFERENCES orders(id),
  amount          REAL NOT NULL,
  currency        TEXT DEFAULT 'USD',
  method          TEXT NOT NULL,
  provider        TEXT NOT NULL,
  transaction_id  TEXT UNIQUE,
  status          TEXT DEFAULT 'pending',
  error           TEXT,
  metadata        TEXT DEFAULT '{}',
  refunded_at     TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON payments(provider);
CREATE INDEX IF NOT EXISTS idx_payments_transaction ON payments(transaction_id);

-- Payment Methods
CREATE TABLE IF NOT EXISTS payment_methods (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  type          TEXT NOT NULL,
  provider      TEXT NOT NULL,
  token         TEXT NOT NULL,
  last_four     TEXT,
  expiry_month  TEXT,
  expiry_year   TEXT,
  is_default    INTEGER DEFAULT 0,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payment_methods_user ON payment_methods(user_id);

-- Refunds
CREATE TABLE IF NOT EXISTS refunds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_id    INTEGER REFERENCES payments(id),
  order_id      INTEGER REFERENCES orders(id),
  amount        REAL NOT NULL,
  reason        TEXT,
  status        TEXT DEFAULT 'pending',
  refund_id     TEXT,
  processed_at  TEXT,
  error         TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_refunds_payment ON refunds(payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_order ON refunds(order_id);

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

-- Shipments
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
CREATE INDEX IF NOT EXISTS idx_tax_rules_active ON tax_rules(is_active);

-- Coupons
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
