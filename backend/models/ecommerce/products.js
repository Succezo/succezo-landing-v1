module.exports = `
-- Products: E-commerce products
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
`;
