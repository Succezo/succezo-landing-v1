// ============================================================
//  BOOKME BACKEND – E-Commerce Suite
//  Append-patch pattern (loaded by server.js from backend/patches/)
//
//  Tables:  15 (products, categories, tags, attributes, attr_values,
//            orders, order_items, cart, wishlists, reviews, shipping,
//            tax_rates, wallets, gift_cards, subscriptions)
//  Routes:  40+
// ============================================================

// ── TABLE SCHEMAS ────────────────────────────────────────────

const ECOMMERCE_SCHEMA = `
-- 1. Products
CREATE TABLE IF NOT EXISTS products (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  name                TEXT NOT NULL,
  slug                TEXT NOT NULL,
  description         TEXT DEFAULT '',
  short_description   TEXT DEFAULT '',
  sku                 TEXT,
  price               REAL DEFAULT 0,
  sale_price          REAL,
  cost_price          REAL,
  currency            TEXT DEFAULT 'USD',
  weight              REAL DEFAULT 0,
  dimensions          TEXT DEFAULT '{}',
  images              TEXT DEFAULT '[]',
  gallery             TEXT DEFAULT '[]',
  category_id         TEXT,
  brand               TEXT DEFAULT '',
  tags                TEXT DEFAULT '[]',
  inventory_quantity  INTEGER DEFAULT 0,
  manage_stock        INTEGER DEFAULT 1,
  stock_status        TEXT DEFAULT 'instock',
  tax_class           TEXT DEFAULT 'standard',
  shipping_required   INTEGER DEFAULT 1,
  download_url        TEXT,
  virtual             INTEGER DEFAULT 0,
  featured            INTEGER DEFAULT 0,
  catalog_visibility  TEXT DEFAULT 'visible',
  reviews_allowed     INTEGER DEFAULT 1,
  average_rating      REAL DEFAULT 0,
  rating_count        INTEGER DEFAULT 0,
  status              TEXT DEFAULT 'published',
  sold_count          INTEGER DEFAULT 0,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 2. Product Categories
CREATE TABLE IF NOT EXISTS product_categories (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL,
  description TEXT DEFAULT '',
  parent_id   TEXT,
  image       TEXT,
  count       INTEGER DEFAULT 0,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 3. Product Tags
CREATE TABLE IF NOT EXISTS product_tags (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL,
  count       INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 4. Product Attributes
CREATE TABLE IF NOT EXISTS product_attributes (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL,
  type        TEXT DEFAULT 'text' CHECK(type IN ('text','select','multiselect')),
  options     TEXT DEFAULT '[]',
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 5. Product Attribute Values (variations)
CREATE TABLE IF NOT EXISTS product_attribute_values (
  id              TEXT PRIMARY KEY,
  product_id      TEXT NOT NULL,
  attribute_id    TEXT,
  value           TEXT NOT NULL,
  price_modifier  REAL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- 6. Orders
CREATE TABLE IF NOT EXISTS orders (
  id                  TEXT PRIMARY KEY,
  order_number        TEXT NOT NULL,
  page_id             TEXT NOT NULL,
  customer_id         TEXT,
  customer_email      TEXT NOT NULL,
  customer_name       TEXT,
  customer_phone      TEXT,
  customer_address    TEXT DEFAULT '{}',
  status              TEXT DEFAULT 'pending' CHECK(status IN ('pending','processing','completed','cancelled','refunded','failed')),
  currency            TEXT DEFAULT 'USD',
  subtotal            REAL DEFAULT 0,
  tax_total           REAL DEFAULT 0,
  shipping_total      REAL DEFAULT 0,
  discount_total      REAL DEFAULT 0,
  total               REAL DEFAULT 0,
  payment_method      TEXT DEFAULT 'card',
  payment_status      TEXT DEFAULT 'unpaid' CHECK(payment_status IN ('paid','unpaid','refunded','partial')),
  paid_at             TEXT,
  billing_address     TEXT DEFAULT '{}',
  shipping_address    TEXT DEFAULT '{}',
  notes               TEXT,
  ip_address          TEXT,
  user_agent          TEXT,
  created_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 7. Order Items
CREATE TABLE IF NOT EXISTS order_items (
  id              TEXT PRIMARY KEY,
  order_id        TEXT NOT NULL,
  product_id      TEXT,
  product_name    TEXT NOT NULL,
  product_sku     TEXT,
  quantity        INTEGER DEFAULT 1,
  unit_price      REAL DEFAULT 0,
  line_subtotal   REAL DEFAULT 0,
  line_tax        REAL DEFAULT 0,
  line_discount   REAL DEFAULT 0,
  line_total      REAL DEFAULT 0,
  variation_data  TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

-- 8. Cart
CREATE TABLE IF NOT EXISTS cart (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  session_id      TEXT,
  customer_id     TEXT,
  items           TEXT DEFAULT '[]',
  subtotal        REAL DEFAULT 0,
  total           REAL DEFAULT 0,
  expires_at      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 9. Wishlists
CREATE TABLE IF NOT EXISTS wishlists (
  id          TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  product_id  TEXT NOT NULL,
  page_id     TEXT NOT NULL,
  created_at  TEXT DEFAULT (datetime('now'))
);

-- 10. Reviews
CREATE TABLE IF NOT EXISTS reviews (
  id              TEXT PRIMARY KEY,
  product_id      TEXT NOT NULL,
  customer_id     TEXT,
  page_id         TEXT NOT NULL,
  rating          INTEGER DEFAULT 5,
  title           TEXT,
  content         TEXT DEFAULT '',
  verified_purchase INTEGER DEFAULT 0,
  helpful_count   INTEGER DEFAULT 0,
  status          TEXT DEFAULT 'approved',
  created_at      TEXT DEFAULT (datetime('now'))
);

-- 11. Shipping Methods
CREATE TABLE IF NOT EXISTS shipping_methods (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  name            TEXT NOT NULL,
  cost            REAL DEFAULT 0,
  free_above      REAL,
  countries       TEXT DEFAULT '[]',
  estimated_days  TEXT DEFAULT '3-7',
  active          INTEGER DEFAULT 1,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 12. Tax Rates
CREATE TABLE IF NOT EXISTS tax_rates (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  name            TEXT NOT NULL,
  rate_percent    REAL DEFAULT 0,
  countries       TEXT DEFAULT '[]',
  postcode        TEXT DEFAULT '{}',
  priority        INTEGER DEFAULT 0,
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 13. Customer Wallet
CREATE TABLE IF NOT EXISTS wallets (
  id              TEXT PRIMARY KEY,
  customer_id     TEXT NOT NULL,
  page_id         TEXT NOT NULL,
  balance         REAL DEFAULT 0,
  transaction_id  TEXT,
  reason          TEXT,
  expires_at      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- 14. Gift Cards
CREATE TABLE IF NOT EXISTS gift_cards (
  id              TEXT PRIMARY KEY,
  code            TEXT UNIQUE NOT NULL,
  initial_balance REAL NOT NULL,
  current_balance REAL NOT NULL,
  sender_name     TEXT,
  recipient_email TEXT,
  message         TEXT DEFAULT '',
  template_id     TEXT,
  status          TEXT DEFAULT 'active',
  purchased_at    TEXT DEFAULT (datetime('now')),
  redeemed_at     TEXT
);

-- 15. Subscriptions (Recurring Orders)
CREATE TABLE IF NOT EXISTS subscriptions (
  id                      TEXT PRIMARY KEY,
  customer_id             TEXT NOT NULL,
  page_id                 TEXT NOT NULL,
  product_id              TEXT NOT NULL,
  interval                TEXT DEFAULT 'monthly',
  price                   REAL DEFAULT 0,
  status                  TEXT DEFAULT 'active',
  next_payment_at         TEXT,
  last_payment_at         TEXT,
  failed_payments_count   INTEGER DEFAULT 0,
  cancel_at_period_end    INTEGER DEFAULT 0,
  created_at              TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_page      ON products(page_id);
CREATE INDEX IF NOT EXISTS idx_products_status    ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category  ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_slug     ON products(slug);
CREATE INDEX IF NOT EXISTS idx_orders_page       ON orders(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_email      ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_status     ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_cart_page         ON cart(page_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product   ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_wishlists_cust    ON wishlists(customer_id);
`;

db.exec(ECOMMERCE_SCHEMA);

// ── HELPER FUNCTIONS ─────────────────────────────────────────

function generateOrderNumber(pageId) {
  const row = db.prepare('SELECT COUNT(*) as c FROM orders WHERE page_id=?').get(pageId);
  const seq = row.c + 1;
  return `ORD-${pageId.substring(0, 8).toUpperCase()}-${String(seq).padStart(6, '0')}`;
}

function generateGiftCardCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 16; i++) {
    if (i > 0 && i % 4 === 0) code += '-';
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function parseJsonField(value, fallback) {
  try { return JSON.parse(value || fallback); }
  catch { return JSON.parse(fallback); }
}

function round2(n) { return Math.round(n * 100) / 100; }

function calculateCartTotal(items) {
  let subtotal = 0;
  const parsed = parseJsonField(items, '[]');
  parsed.forEach(item => {
    subtotal += (item.price || 0) * (item.quantity || 1);
  });
  return round2(subtotal);
}

function getPageCurrency(pageId) {
  const page = db.prepare('SELECT settings FROM pages WHERE id=?').get(pageId);
  if (page) {
    try {
      const s = JSON.parse(page.settings || '{}');
      if (s.currency) return s.currency;
    } catch {}
  }
  return 'USD';
}

// ============================================================
//  PRODUCTS
// ============================================================

// PUBLIC: List products
app.get('/api/products', (req, res) => {
  const { page_id, category_id, tag, search, min_price, max_price, featured, status, sort, limit, offset } = req.query;

  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (page_id)    { sql += ' AND page_id=?'; params.push(page_id); }
  if (category_id){ sql += ' AND category_id=?'; params.push(category_id); }
  if (featured)   { sql += ' AND featured=1'; }
  if (status)     { sql += ' AND status=?'; params.push(status); }
  else            { sql += ' AND status=\'published\''; }
  if (search) {
    sql += ' AND (name LIKE ? OR short_description LIKE ? OR tags LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like);
  }
  if (min_price)  { sql += ' AND price >= ?'; params.push(parseFloat(min_price)); }
  if (max_price)  { sql += ' AND price <= ?'; params.push(parseFloat(max_price)); }

  // Tag filter (JSON contains)
  if (tag) {
    sql += ' AND tags LIKE ?';
    params.push(`%"${tag}"%`);
  }

  const sortMap = {
    'newest': 'created_at DESC',
    'price_asc': 'price ASC',
    'price_desc': 'price DESC',
    'popular': 'sold_count DESC',
    'rating': 'average_rating DESC',
    'name': 'name ASC'
  };
  sql += ' ORDER BY ' + (sortMap[sort] || 'created_at DESC');

  const limitVal = parseInt(limit) || 20;
  const offsetVal = parseInt(offset) || 0;
  sql += ' LIMIT ? OFFSET ?';
  params.push(limitVal, offsetVal);

  const rows = db.prepare(sql).all(...params);
  const parsed = rows.map(r => ({
    ...r,
    images: parseJsonField(r.images, '[]'),
    gallery: parseJsonField(r.gallery, '[]'),
    tags: parseJsonField(r.tags, '[]'),
    dimensions: parseJsonField(r.dimensions, '{}'),
    customer_address: parseJsonField(r.customer_address || '{}', '{}')
  }));
  res.json(parsed);
});

// PUBLIC: Get single product by slug
app.get('/api/products/slug/:slug', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE slug=? AND status=\'published\'').get(req.params.slug);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  res.json({
    ...product,
    images: parseJsonField(product.images, '[]'),
    gallery: parseJsonField(product.gallery, '[]'),
    tags: parseJsonField(product.tags, '[]'),
    dimensions: parseJsonField(product.dimensions, '{}')
  });
});

// PUBLIC: Get product by id
app.get('/api/products/id/:id', (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });
  const variations = db.prepare('SELECT pav.*, pa.name as attribute_name, pa.type as attribute_type FROM product_attribute_values pav LEFT JOIN product_attributes pa ON pav.attribute_id=pa.id WHERE pav.product_id=?').all(product.id);
  res.json({
    ...product,
    images: parseJsonField(product.images, '[]'),
    gallery: parseJsonField(product.gallery, '[]'),
    tags: parseJsonField(product.tags, '[]'),
    dimensions: parseJsonField(product.dimensions, '{}'),
    variations
  });
});

// ADMIN: Get all products (any status)
app.get('/api/admin/products', auth, (req, res) => {
  const { page_id, status, search, category_id } = req.query;
  let sql = 'SELECT * FROM products WHERE 1=1';
  const params = [];
  if (page_id)   { sql += ' AND page_id=?'; params.push(page_id); }
  if (status)    { sql += ' AND status=?'; params.push(status); }
  if (category_id){ sql += ' AND category_id=?'; params.push(category_id); }
  if (search) {
    sql += ' AND (name LIKE ? OR sku LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like);
  }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

// ADMIN: Create product
app.post('/api/admin/products', auth, (req, res) => {
  const { page_id, name, slug, description, short_description, sku, price, sale_price, cost_price, currency, weight, dimensions, images, gallery, category_id, brand, tags, inventory_quantity, manage_stock, stock_status, tax_class, shipping_required, download_url, virtual, featured, catalog_visibility, reviews_allowed, status } = req.body;

  if (!page_id || !name || !slug) return res.status(400).json({ error: 'page_id, name, slug required' });

  const id = uuidv4();
  db.prepare(`INSERT INTO products (id,page_id,name,slug,description,short_description,sku,price,sale_price,cost_price,currency,weight,dimensions,images,gallery,category_id,brand,tags,inventory_quantity,manage_stock,stock_status,tax_class,shipping_required,download_url,virtual,featured,catalog_visibility,reviews_allowed,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(id, page_id, name, slug, description || '', short_description || '', sku || null, price || 0, sale_price || null, cost_price || 0, currency || getPageCurrency(page_id),
      weight || 0, JSON.stringify(dimensions || {}), JSON.stringify(images || []), JSON.stringify(gallery || []), category_id || null, brand || '', JSON.stringify(tags || []),
      inventory_quantity || 0, manage_stock ? 1 : 0, stock_status || 'instock', tax_class || 'standard', shipping_required ? 1 : 1,
      download_url || null, virtual ? 1 : 0, featured ? 1 : 0, catalog_visibility || 'visible', reviews_allowed ? 1 : 1, status || 'published');

  logAudit(req.admin.id, 'product_create', `Created product "${name}" (${id})`);
  res.json({ id });
});

// ADMIN: Update product
app.put('/api/admin/products/:id', auth, (req, res) => {
  const product = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const { name, slug, description, short_description, sku, price, sale_price, cost_price, currency, weight, dimensions, images, gallery, category_id, brand, tags, inventory_quantity, manage_stock, stock_status, tax_class, shipping_required, download_url, virtual, featured, catalog_visibility, reviews_allowed, status } = req.body;

  db.prepare(`UPDATE products SET name=?,slug=?,description=?,short_description=?,sku=?,price=?,sale_price=?,cost_price=?,currency=?,weight=?,dimensions=?,images=?,gallery=?,category_id=?,brand=?,tags=?,inventory_quantity=?,manage_stock=?,stock_status=?,tax_class=?,shipping_required=?,download_url=?,virtual=?,featured=?,catalog_visibility=?,reviews_allowed=?,status=? WHERE id=?`)
    .run(name, slug, description, short_description, sku, price, sale_price, cost_price, currency, weight, JSON.stringify(dimensions || {}), JSON.stringify(images || []), JSON.stringify(gallery || []), category_id, brand, JSON.stringify(tags || []), inventory_quantity, manage_stock ? 1 : 0, stock_status, tax_class, shipping_required ? 1 : 1, download_url, virtual ? 1 : 0, featured ? 1 : 0, catalog_visibility, reviews_allowed ? 1 : 1, status, req.params.id);

  logAudit(req.admin.id, 'product_update', `Updated product "${name}" (${req.params.id})`);
  res.json({ message: 'Updated' });
});

// ADMIN: Delete product
app.delete('/api/admin/products/:id', auth, (req, res) => {
  db.prepare('DELETE FROM products WHERE id=?').run(req.params.id);
  logAudit(req.admin.id, 'product_delete', `Deleted product ${req.params.id}`);
  res.json({ message: 'Deleted' });
});

// PUBLIC: Featured products
app.get('/api/products/featured/:pageId', (req, res) => {
  const products = db.prepare('SELECT * FROM products WHERE page_id=? AND featured=1 AND status=\'published\' LIMIT ?').all(req.params.pageId, parseInt(req.query.limit) || 8);
  res.json(products.map(p => ({ ...p, images: parseJsonField(p.images, '[]'), gallery: parseJsonField(p.gallery, '[]'), tags: parseJsonField(p.tags, '[]') })));
});

// ============================================================
//  CATEGORIES
// ============================================================

app.get('/api/products/categories', (req, res) => {
  const { page_id, parent_id } = req.query;
  let sql = 'SELECT * FROM product_categories WHERE 1=1';
  const params = [];
  if (page_id)    { sql += ' AND page_id=?'; params.push(page_id); }
  if (parent_id)  { sql += ' AND parent_id=?'; params.push(parent_id); }
  sql += ' ORDER BY name ASC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/products/categories/:id', (req, res) => {
  const cat = db.prepare('SELECT * FROM product_categories WHERE id=?').get(req.params.id);
  if (!cat) return res.status(404).json({ error: 'Category not found' });
  res.json(cat);
});

app.post('/api/admin/categories', auth, (req, res) => {
  const { page_id, name, slug, description, parent_id, image } = req.body;
  if (!page_id || !name || !slug) return res.status(400).json({ error: 'page_id, name, slug required' });
  const id = uuidv4();
  db.prepare('INSERT INTO product_categories (id,page_id,name,slug,description,parent_id,image) VALUES (?,?,?,?,?,?,?)')
    .run(id, page_id, name, slug, description || '', parent_id || null, image || null);
  res.json({ id });
});

app.put('/api/admin/categories/:id', auth, (req, res) => {
  const { name, slug, description, parent_id, image } = req.body;
  db.prepare('UPDATE product_categories SET name=?,slug=?,description=?,parent_id=?,image=? WHERE id=?')
    .run(name, slug, description, parent_id || null, image || null, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/categories/:id', auth, (req, res) => {
  db.prepare('UPDATE products SET category_id=NULL WHERE category_id=?').run(req.params.id);
  db.prepare('DELETE FROM product_categories WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  TAGS
// ============================================================

app.get('/api/products/tags', (req, res) => {
  const { page_id } = req.query;
  let sql = 'SELECT * FROM product_tags';
  const params = [];
  if (page_id) { sql += ' WHERE page_id=?'; params.push(page_id); }
  sql += ' ORDER BY name ASC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/tags', auth, (req, res) => {
  const { page_id, name } = req.body;
  if (!page_id || !name) return res.status(400).json({ error: 'page_id, name required' });
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = uuidv4();
  db.prepare('INSERT INTO product_tags (id,page_id,name,slug) VALUES (?,?,?,?)').run(id, page_id, name, slug);
  res.json({ id });
});

app.delete('/api/admin/tags/:id', auth, (req, res) => {
  db.prepare('DELETE FROM product_tags WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  ATTRIBUTES & VARIATIONS
// ============================================================

app.get('/api/products/attributes', (req, res) => {
  const { page_id } = req.query;
  let sql = 'SELECT * FROM product_attributes';
  const params = [];
  if (page_id) { sql += ' WHERE page_id=?'; params.push(page_id); }
  sql += ' ORDER BY name ASC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/attributes', auth, (req, res) => {
  const { page_id, name, type, options } = req.body;
  if (!page_id || !name) return res.status(400).json({ error: 'page_id, name required' });
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = uuidv4();
  db.prepare('INSERT INTO product_attributes (id,page_id,name,slug,type,options) VALUES (?,?,?,?,?,?)')
    .run(id, page_id, name, slug, type || 'text', JSON.stringify(options || []));
  res.json({ id });
});

app.put('/api/admin/attributes/:id', auth, (req, res) => {
  const { name, type, options } = req.body;
  db.prepare('UPDATE product_attributes SET name=?,type=?,options=? WHERE id=?')
    .run(name, type, JSON.stringify(options || []), req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/attributes/:id', auth, (req, res) => {
  db.prepare('DELETE FROM product_attribute_values WHERE attribute_id=?').run(req.params.id);
  db.prepare('DELETE FROM product_attributes WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// Variations / attribute values
app.get('/api/admin/products/:productId/variations', auth, (req, res) => {
  const variations = db.prepare('SELECT * FROM product_attribute_values WHERE product_id=?').all(req.params.productId);
  res.json(variations);
});

app.post('/api/admin/variations', auth, (req, res) => {
  const { product_id, attribute_id, value, price_modifier } = req.body;
  if (!product_id || !value) return res.status(400).json({ error: 'product_id, value required' });
  const id = uuidv4();
  db.prepare('INSERT INTO product_attribute_values (id,product_id,attribute_id,value,price_modifier) VALUES (?,?,?,?,?)')
    .run(id, product_id, attribute_id || null, value, price_modifier || 0);
  res.json({ id });
});

app.put('/api/admin/variations/:id', auth, (req, res) => {
  db.prepare('UPDATE product_attribute_values SET value=?,price_modifier=? WHERE id=?')
    .run(req.body.value, req.body.price_modifier || 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/variations/:id', auth, (req, res) => {
  db.prepare('DELETE FROM product_attribute_values WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  CART
// ============================================================

// PUBLIC: Get current cart (by session or customer)
app.get('/api/cart', (req, res) => {
  const { page_id, session_id, customer_id } = req.query;
  let cart = null;
  if (customer_id) {
    cart = db.prepare('SELECT * FROM cart WHERE page_id=? AND customer_id=? AND (expires_at IS NULL OR expires_at > datetime("now")) ORDER BY created_at DESC LIMIT 1').get(page_id, customer_id);
  }
  if (!cart && session_id) {
    cart = db.prepare('SELECT * FROM cart WHERE page_id=? AND session_id=? AND (expires_at IS NULL OR expires_at > datetime("now")) ORDER BY created_at DESC LIMIT 1').get(page_id, session_id);
  }
  if (!cart) return res.json(null);
  res.json({ ...cart, items: parseJsonField(cart.items, '[]') });
});

// PUBLIC: Add to cart
app.post('/api/cart/add', (req, res) => {
  const { page_id, session_id, customer_id, product_id, product_name, product_sku, price, quantity, variation_data, image } = req.body;
  if (!page_id || !product_id) return res.status(400).json({ error: 'page_id, product_id required' });

  let cart = null;
  if (customer_id) {
    cart = db.prepare('SELECT * FROM cart WHERE page_id=? AND customer_id=? AND (expires_at IS NULL OR expires_at > datetime("now")) LIMIT 1').get(page_id, customer_id);
  }
  if (!cart && session_id) {
    cart = db.prepare('SELECT * FROM cart WHERE page_id=? AND session_id=? AND (expires_at IS NULL OR expires_at > datetime("now")) LIMIT 1').get(page_id, session_id);
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

  if (!cart) {
    const cartId = uuidv4();
    const items = [{ id: uuidv4(), product_id, product_name, product_sku, price, quantity: quantity || 1, variation_data: variation_data || {}, image: image || '', subtotal: round2((price || 0) * (quantity || 1)) }];
    const total = calculateCartTotal(items);
    db.prepare('INSERT INTO cart (id,page_id,session_id,customer_id,items,subtotal,total,expires_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(cartId, page_id, session_id || null, customer_id || null, JSON.stringify(items), total, total, expiresAt);
    res.json({ id: cartId, items, subtotal: total, total });
  } else {
    const items = parseJsonField(cart.items, '[]');
    const existingIdx = items.findIndex(i => i.product_id === product_id && JSON.stringify(i.variation_data || {}) === JSON.stringify(variation_data || {}));
    if (existingIdx >= 0) {
      items[existingIdx].quantity += (quantity || 1);
      items[existingIdx].subtotal = round2(items[existingIdx].price * items[existingIdx].quantity);
    } else {
      items.push({ id: uuidv4(), product_id, product_name, product_sku, price, quantity: quantity || 1, variation_data: variation_data || {}, image: image || '', subtotal: round2((price || 0) * (quantity || 1)) });
    }
    const total = calculateCartTotal(items);
    db.prepare('UPDATE cart SET items=?,subtotal=?,total=? WHERE id=?').run(JSON.stringify(items), total, total, cart.id);
    res.json({ id: cart.id, items, subtotal: total, total });
  }
});

// PUBLIC: Update cart item quantity
app.put('/api/cart/item', (req, res) => {
  const { cart_id, product_id, quantity, variation_data } = req.body;
  const cart = db.prepare('SELECT * FROM cart WHERE id=?').get(cart_id);
  if (!cart) return res.status(404).json({ error: 'Cart not found' });

  const items = parseJsonField(cart.items, '[]');
  const idx = items.findIndex(i => i.product_id === product_id && JSON.stringify(i.variation_data || {}) === JSON.stringify(variation_data || {}));
  if (idx >= 0) {
    items[idx].quantity = quantity;
    items[idx].subtotal = round2(items[idx].price * quantity);
  }
  const total = calculateCartTotal(items);
  db.prepare('UPDATE cart SET items=?,subtotal=?,total=? WHERE id=?').run(JSON.stringify(items), total, total, cart_id);
  res.json({ items, subtotal: total, total });
});

// PUBLIC: Remove from cart
app.delete('/api/cart/item', (req, res) => {
  const { cart_id, product_id, variation_data } = req.body;
  const cart = db.prepare('SELECT * FROM cart WHERE id=?').get(cart_id);
  if (!cart) return res.status(404).json({ error: 'Cart not found' });

  let items = parseJsonField(cart.items, '[]');
  items = items.filter(i => !(i.product_id === product_id && JSON.stringify(i.variation_data || {}) === JSON.stringify(variation_data || {})));
  const total = calculateCartTotal(items);
  db.prepare('UPDATE cart SET items=?,subtotal=?,total=? WHERE id=?').run(JSON.stringify(items), total, total, cart_id);
  res.json({ items, subtotal: total, total });
});

// PUBLIC: Clear cart
app.delete('/api/cart', (req, res) => {
  const { cart_id } = req.query;
  db.prepare('UPDATE cart SET items=\'[]\',subtotal=0,total=0 WHERE id=?').run(cart_id);
  res.json({ message: 'Cart cleared' });
});

// ============================================================
//  WISHLIST
// ============================================================

app.get('/api/wishlist', (req, res) => {
  const { customer_id, page_id } = req.query;
  let sql = 'SELECT w.*, p.name, p.price, p.sale_price, p.images, p.status FROM wishlists w LEFT JOIN products p ON w.product_id=p.id WHERE 1=1';
  const params = [];
  if (customer_id) { sql += ' AND w.customer_id=?'; params.push(customer_id); }
  if (page_id)     { sql += ' AND w.page_id=?'; params.push(page_id); }
  sql += ' ORDER BY w.created_at DESC';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(r => ({ ...r, images: parseJsonField(r.images, '[]') })));
});

app.post('/api/wishlist', (req, res) => {
  const { customer_id, product_id, page_id } = req.body;
  if (!customer_id || !product_id) return res.status(400).json({ error: 'customer_id, product_id required' });
  const page = db.prepare('SELECT page_id FROM products WHERE id=?').get(product_id);
  const pid = page_id || page?.page_id;
  const existing = db.prepare('SELECT id FROM wishlists WHERE customer_id=? AND product_id=?').get(customer_id, product_id);
  if (existing) return res.status(400).json({ error: 'Already in wishlist' });
  const id = uuidv4();
  db.prepare('INSERT INTO wishlists (id,customer_id,product_id,page_id) VALUES (?,?,?,?)').run(id, customer_id, product_id, pid);
  res.json({ id });
});

app.delete('/api/wishlist/:id', (req, res) => {
  db.prepare('DELETE FROM wishlists WHERE id=?').run(req.params.id);
  res.json({ message: 'Removed from wishlist' });
});

// ============================================================
//  REVIEWS
// ============================================================

app.get('/api/products/:productId/reviews', (req, res) => {
  const reviews = db.prepare('SELECT * FROM reviews WHERE product_id=? AND status=\'approved\' ORDER BY created_at DESC').all(req.params.productId);
  res.json(reviews);
});

app.post('/api/products/:productId/reviews', (req, res) => {
  const { customer_id, customer_name, rating, title, content, verified_purchase } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
  const product = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.productId);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const id = uuidv4();
  db.prepare('INSERT INTO reviews (id,product_id,customer_id,page_id,rating,title,content,verified_purchase) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, req.params.productId, customer_id || null, product.page_id, rating, title || '', content || '', verified_purchase ? 1 : 0);

  // Update product rating
  const avg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM reviews WHERE product_id=? AND status=\'approved\'').get(req.params.productId);
  db.prepare('UPDATE products SET average_rating=?, rating_count=? WHERE id=?').run(avg.avg || 0, avg.cnt || 0, req.params.productId);

  res.json({ id });
});

app.post('/api/reviews/:id/helpful', (req, res) => {
  db.prepare('UPDATE reviews SET helpful_count = helpful_count + 1 WHERE id=?').run(req.params.id);
  res.json({ message: 'Voted' });
});

// ADMIN: List all reviews
app.get('/api/admin/reviews', auth, (req, res) => {
  const { page_id, status } = req.query;
  let sql = 'SELECT r.*, p.name as product_name FROM reviews r LEFT JOIN products p ON r.product_id=p.id WHERE 1=1';
  const params = [];
  if (page_id) { sql += ' AND r.page_id=?'; params.push(page_id); }
  if (status)  { sql += ' AND r.status=?'; params.push(status); }
  sql += ' ORDER BY r.created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.put('/api/admin/reviews/:id', auth, (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE reviews SET status=? WHERE id=?').run(status, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/reviews/:id', auth, (req, res) => {
  db.prepare('DELETE FROM reviews WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  SHIPPING METHODS
// ============================================================

app.get('/api/shipping', (req, res) => {
  const { page_id } = req.query;
  if (!page_id) return res.status(400).json({ error: 'page_id required' });
  const methods = db.prepare('SELECT * FROM shipping_methods WHERE page_id=? AND active=1').all(page_id);
  res.json(methods);
});

app.post('/api/admin/shipping', auth, (req, res) => {
  const { page_id, name, cost, free_above, countries, estimated_days } = req.body;
  if (!page_id || !name) return res.status(400).json({ error: 'page_id, name required' });
  const id = uuidv4();
  db.prepare('INSERT INTO shipping_methods (id,page_id,name,cost,free_above,countries,estimated_days) VALUES (?,?,?,?,?,?,?)')
    .run(id, page_id, name, parseFloat(cost) || 0, free_above || null, JSON.stringify(countries || []), estimated_days || '3-7');
  res.json({ id });
});

app.put('/api/admin/shipping/:id', auth, (req, res) => {
  const { name, cost, free_above, countries, estimated_days, active } = req.body;
  db.prepare('UPDATE shipping_methods SET name=?,cost=?,free_above=?,countries=?,estimated_days=?,active=? WHERE id=?')
    .run(name, cost, free_above || null, JSON.stringify(countries || []), estimated_days || '3-7', active ? 1 : 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/shipping/:id', auth, (req, res) => {
  db.prepare('DELETE FROM shipping_methods WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  TAX RATES
// ============================================================

app.get('/api/tax', (req, res) => {
  const { page_id, country } = req.query;
  let sql = 'SELECT * FROM tax_rates WHERE page_id=?';
  const params = [page_id];
  if (country) { sql += ' AND (countries=\'[]\' OR countries LIKE ?)'; params.push(`%"${country}"%`); }
  sql += ' ORDER BY priority ASC';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/tax', auth, (req, res) => {
  const { page_id, name, rate_percent, countries, postcode } = req.body;
  if (!page_id || !name) return res.status(400).json({ error: 'page_id, name required' });
  const id = uuidv4();
  db.prepare('INSERT INTO tax_rates (id,page_id,name,rate_percent,countries,postcode) VALUES (?,?,?,?,?,?)')
    .run(id, page_id, name, parseFloat(rate_percent) || 0, JSON.stringify(countries || []), JSON.stringify(postcode || {}));
  res.json({ id });
});

app.put('/api/admin/tax/:id', auth, (req, res) => {
  const { name, rate_percent, countries, postcode, priority } = req.body;
  db.prepare('UPDATE tax_rates SET name=?,rate_percent=?,countries=?,postcode=?,priority=? WHERE id=?')
    .run(name, parseFloat(rate_percent), JSON.stringify(countries || []), JSON.stringify(postcode || {}), priority || 0, req.params.id);
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/tax/:id', auth, (req, res) => {
  db.prepare('DELETE FROM tax_rates WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  ORDERS
// ============================================================

app.get('/api/admin/orders', auth, (req, res) => {
  const { page_id, status, from, to, customer_email, limit, offset } = req.query;
  let sql = 'SELECT * FROM orders WHERE 1=1';
  const params = [];
  if (page_id)      { sql += ' AND page_id=?'; params.push(page_id); }
  if (status)        { sql += ' AND status=?'; params.push(status); }
  if (customer_email){ sql += ' AND customer_email LIKE ?'; params.push(`%${customer_email}%`); }
  if (from)          { sql += ' AND created_at >= ?'; params.push(from); }
  if (to)            { sql += ' AND created_at <= ?'; params.push(to); }
  sql += ' ORDER BY created_at DESC';
  const limitVal = parseInt(limit) || 50;
  const offsetVal = parseInt(offset) || 0;
  sql += ' LIMIT ? OFFSET ?';
  params.push(limitVal, offsetVal);
  res.json({ orders: db.prepare(sql).all(...params), limit: limitVal, offset: offsetVal });
});

app.get('/api/admin/orders/:id', auth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(req.params.id);
  const parsedItems = items.map(i => ({ ...i, variation_data: parseJsonField(i.variation_data, '{}') }));
  res.json({ ...order, billing_address: parseJsonField(order.billing_address, '{}'), shipping_address: parseJsonField(order.shipping_address, '{}'), items: parsedItems });
});

// PUBLIC: Create order
app.post('/api/orders', (req, res) => {
  try {
    const { page_id, customer_id, customer_email, customer_name, customer_phone, customer_address, items, payment_method, billing_address, shipping_address, notes } = req.body;

    if (!page_id || !customer_email || !items || !items.length) {
      return res.status(400).json({ error: 'page_id, customer_email, items required' });
    }

    const orderId = uuidv4();
    const orderNumber = generateOrderNumber(page_id);
    const now = new Date().toISOString();

    // Calculate totals
    let subtotal = 0, total = 0;
    const parsedItems = items.map(item => {
      const qty = item.quantity || 1;
      const unit = item.unit_price || item.price || 0;
      const lineSub = round2(unit * qty);
      const lineDiscount = round2(item.line_discount || 0);
      const lineTax = round2(item.line_tax || 0);
      const lineTotal = round2(lineSub - lineDiscount + lineTax);
      subtotal += lineSub;
      total += lineTotal;
      return { ...item, unit_price: unit, quantity: qty, line_subtotal: lineSub, line_discount: lineDiscount, line_tax: lineTax, line_total: lineTotal, variation_data: item.variation_data || {} };
    });

    const currency = getPageCurrency(page_id);
    const ip_address = req.ip || req.connection?.remoteAddress || '';
    const user_agent = req.headers['user-agent'] || '';

    db.prepare(`INSERT INTO orders (id,order_number,page_id,customer_id,customer_email,customer_name,customer_phone,customer_address,status,currency,subtotal,tax_total,shipping_total,discount_total,total,payment_method,payment_status,billing_address,shipping_address,notes,ip_address,user_agent)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(orderId, orderNumber, page_id, customer_id || null, customer_email, customer_name || '', customer_phone || '', JSON.stringify(customer_address || {}),
        'pending', currency, subtotal, 0, 0, 0, total, payment_method || 'card', 'unpaid',
        JSON.stringify(billing_address || {}), JSON.stringify(shipping_address || {}), notes || '', ip_address, user_agent);

    // Insert order items
    const itemIns = db.prepare('INSERT INTO order_items (id,order_id,product_id,product_name,product_sku,quantity,unit_price,line_subtotal,line_tax,line_discount,line_total,variation_data) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
    parsedItems.forEach(item => {
      itemIns.run(uuidv4(), orderId, item.product_id, item.product_name, item.product_sku || '', item.quantity, item.unit_price, item.line_subtotal, item.line_tax, item.line_discount, item.line_total, JSON.stringify(item.variation_data));
    });

    // Update sold_count
    parsedItems.forEach(item => {
      if (item.product_id) {
        db.prepare('UPDATE products SET sold_count = sold_count + ? WHERE id=?').run(item.quantity, item.product_id);
      }
    });

    res.json({ id: orderId, order_number: orderNumber, total, currency });
  } catch (err) {
    console.error('Create order error:', err.message);
    res.status(500).json({ error: 'Failed to create order' });
  }
});

app.put('/api/admin/orders/:id', auth, (req, res) => {
  const { status, payment_status, notes, subtotal, tax_total, shipping_total, discount_total, total } = req.body;
  db.prepare('UPDATE orders SET status=?,payment_status=?,notes=?,subtotal=?,tax_total=?,shipping_total=?,discount_total=?,total=?,paid_at=COALESCE(?,paid_at) WHERE id=?')
    .run(status, payment_status, notes, subtotal, tax_total, shipping_total, discount_total, total, payment_status === 'paid' ? new Date().toISOString() : null, req.params.id);
  logAudit(req.admin.id, 'order_update', `Order ${req.params.id} status → ${status}`);
  res.json({ message: 'Updated' });
});

// Refund order
app.post('/api/admin/orders/:id/refund', auth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const refundAmount = parseFloat(req.body.amount) || order.total;
  db.prepare('UPDATE orders SET status=?, payment_status=?, total=? WHERE id=?')
    .run('refunded', 'refunded', round2(order.total - refundAmount), req.params.id);

  logAudit(req.admin.id, 'order_refund', `Refunded ${refundAmount} on order ${order.order_number}`);
  res.json({ message: 'Refunded', refund_amount: refundAmount, new_total: round2(order.total - refundAmount) });
});

// ============================================================
//  WALLET / STORE CREDIT
// ============================================================

app.get('/api/wallet', (req, res) => {
  const { customer_id, page_id } = req.query;
  if (!customer_id || !page_id) return res.status(400).json({ error: 'customer_id, page_id required' });
  const wallet = db.prepare('SELECT * FROM wallets WHERE customer_id=? AND page_id=?').get(customer_id, page_id);
  res.json(wallet || { customer_id, page_id, balance: 0 });
});

app.post('/api/admin/wallet', auth, (req, res) => {
  const { customer_id, page_id, amount, reason, expires_at } = req.body;
  if (!customer_id || !page_id || !amount) return res.status(400).json({ error: 'customer_id, page_id, amount required' });

  const wallet = db.prepare('SELECT * FROM wallets WHERE customer_id=? AND page_id=?').get(customer_id, page_id);
  if (wallet) {
    db.prepare('UPDATE wallets SET balance = balance + ? WHERE id=?').run(parseFloat(amount), wallet.id);
  } else {
    const id = uuidv4();
    db.prepare('INSERT INTO wallets (id,customer_id,page_id,balance,reason,expires_at) VALUES (?,?,?,?,?,?)')
      .run(id, customer_id, page_id, parseFloat(amount), reason || '', expires_at || null);
  }
  logAudit(req.admin.id, 'wallet_add', `Added ${amount} credit to wallet for ${customer_id}`);
  res.json({ message: 'Credit added' });
});

app.post('/api/admin/wallet/deduct', auth, (req, res) => {
  const { customer_id, page_id, amount, reason } = req.body;
  const wallet = db.prepare('SELECT * FROM wallets WHERE customer_id=? AND page_id=?').get(customer_id, page_id);
  if (!wallet || wallet.balance < parseFloat(amount)) return res.status(400).json({ error: 'Insufficient balance' });
  db.prepare('UPDATE wallets SET balance = balance - ? WHERE id=?').run(parseFloat(amount), wallet.id);
  res.json({ message: 'Deducted', new_balance: wallet.balance - parseFloat(amount) });
});

app.get('/api/admin/wallet/transactions', auth, (req, res) => {
  const { customer_id, page_id } = req.query;
  let sql = 'SELECT * FROM wallets WHERE 1=1';
  const params = [];
  if (customer_id) { sql += ' AND customer_id=?'; params.push(customer_id); }
  if (page_id)     { sql += ' AND page_id=?'; params.push(page_id); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

// ============================================================
//  GIFT CARDS
// ============================================================

app.get('/api/admin/gift-cards', auth, (req, res) => {
  const { status } = req.query;
  let sql = 'SELECT * FROM gift_cards WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY purchased_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.post('/api/admin/gift-cards', auth, (req, res) => {
  const { initial_balance, sender_name, recipient_email, message } = req.body;
  if (!initial_balance || initial_balance <= 0) return res.status(400).json({ error: 'Valid initial_balance required' });
  const code = generateGiftCardCode();
  const id = uuidv4();
  db.prepare('INSERT INTO gift_cards (id,code,initial_balance,current_balance,sender_name,recipient_email,message) VALUES (?,?,?,?,?,?,?)')
    .run(id, code, parseFloat(initial_balance), parseFloat(initial_balance), sender_name || '', recipient_email || '', message || '');
  res.json({ id, code });
});

app.post('/api/gift-cards/redeem', (req, res) => {
  const { code } = req.body;
  const card = db.prepare('SELECT * FROM gift_cards WHERE code=?').get(code);
  if (!card) return res.status(404).json({ error: 'Gift card not found' });
  if (card.status !== 'active') return res.status(400).json({ error: 'Gift card is not active' });
  res.json({ id: card.id, current_balance: card.current_balance, initial_balance: card.initial_balance });
});

app.post('/api/admin/gift-cards/redeem', auth, (req, res) => {
  const { code, amount, order_id } = req.body;
  const card = db.prepare('SELECT * FROM gift_cards WHERE code=?').get(code);
  if (!card) return res.status(404).json({ error: 'Gift card not found' });
  if (card.status !== 'active') return res.status(400).json({ error: 'Gift card not active' });
  if (parseFloat(amount) > card.current_balance) return res.status(400).json({ error: 'Amount exceeds balance' });

  const newBalance = round2(card.current_balance - parseFloat(amount));
  db.prepare('UPDATE gift_cards SET current_balance=?, status=?, redeemed_at=? WHERE id=?')
    .run(newBalance, newBalance <= 0 ? 'redeemed' : 'active', new Date().toISOString(), card.id);
  res.json({ message: 'Redeemed', new_balance: newBalance });
});

app.delete('/api/admin/gift-cards/:id', auth, (req, res) => {
  db.prepare('DELETE FROM gift_cards WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ============================================================
//  SUBSCRIPTIONS
// ============================================================

app.get('/api/admin/subscriptions', auth, (req, res) => {
  const { page_id, customer_id, status } = req.query;
  let sql = 'SELECT * FROM subscriptions WHERE 1=1';
  const params = [];
  if (page_id)     { sql += ' AND page_id=?'; params.push(page_id); }
  if (customer_id) { sql += ' AND customer_id=?'; params.push(customer_id); }
  if (status)      { sql += ' AND status=?'; params.push(status); }
  sql += ' ORDER BY created_at DESC LIMIT 200';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/subscriptions/:id', (req, res) => {
  const sub = db.prepare('SELECT * FROM subscriptions WHERE id=?').get(req.params.id);
  if (!sub) return res.status(404).json({ error: 'Subscription not found' });
  res.json(sub);
});

app.post('/api/subscriptions', (req, res) => {
  const { customer_id, page_id, product_id, interval, price } = req.body;
  if (!customer_id || !page_id || !product_id) return res.status(400).json({ error: 'customer_id, page_id, product_id required' });

  const id = uuidv4();
  const intervalMap = { daily: 1, weekly: 7, monthly: 30, yearly: 365 };
  const days = intervalMap[interval] || 30;
  const nextPayment = new Date(Date.now() + days * 86400000).toISOString();
  const priceVal = parseFloat(price) || 0;

  db.prepare('INSERT INTO subscriptions (id,customer_id,page_id,product_id,interval,price,status,next_payment_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, customer_id, page_id, product_id, interval || 'monthly', priceVal, 'active', nextPayment);

  res.json({ id, status: 'active', next_payment_at: nextPayment, interval: interval || 'monthly', price: priceVal });
});

app.put('/api/admin/subscriptions/:id', auth, (req, res) => {
  const { status, cancel_at_period_end } = req.body;
  const sub = db.prepare('SELECT * FROM subscriptions WHERE id=?').get(req.params.id);
  if (!sub) return res.status(404).json({ error: 'Subscription not found' });

  if (cancel_at_period_end !== undefined) {
    db.prepare('UPDATE subscriptions SET cancel_at_period_end=? WHERE id=?').run(cancel_at_period_end ? 1 : 0, req.params.id);
  }
  if (status) {
    db.prepare('UPDATE subscriptions SET status=? WHERE id=?').run(status, req.params.id);
  }
  res.json({ message: 'Updated' });
});

app.post('/api/admin/subscriptions/:id/cancel', auth, (req, res) => {
  db.prepare('UPDATE subscriptions SET status=\'cancelled\', cancel_at_period_end=1 WHERE id=?').run(req.params.id);
  res.json({ message: 'Subscription cancelled' });
});

app.post('/api/admin/subscriptions/:id/pause', auth, (req, res) => {
  db.prepare('UPDATE subscriptions SET status=\'paused\' WHERE id=?').run(req.params.id);
  res.json({ message: 'Subscription paused' });
});

app.post('/api/admin/subscriptions/:id/reactivate', auth, (req, res) => {
  const sub = db.prepare('SELECT * FROM subscriptions WHERE id=?').get(req.params.id);
  if (!sub) return res.status(404).json({ error: 'Subscription not found' });
  const nextPayment = new Date(Date.now() + 30 * 86400000).toISOString();
  db.prepare('UPDATE subscriptions SET status=\'active\', next_payment_at=?, cancel_at_period_end=0 WHERE id=?').run(nextPayment, req.params.id);
  res.json({ message: 'Subscription reactivated', next_payment_at: nextPayment });
});

// ============================================================
//  CHECKOUT – Calculate Totals
// ============================================================

app.get('/api/checkout/rates', (req, res) => {
  const { page_id, items, country } = req.query;

  const itemsParsed = parseJsonField(items, '[]');
  const shippingMethods = db.prepare('SELECT * FROM shipping_methods WHERE page_id=? AND active=1').all(page_id).map(m => ({
    ...m,
    countries: parseJsonField(m.countries, '[]')
  }));

  // Calculate shipping cost
  const shippingMethodsCalculated = shippingMethods.map(m => {
    let cost = parseFloat(m.cost) || 0;
    if (m.free_above) {
      const subtotal = itemsParsed.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
      if (subtotal >= parseFloat(m.free_above)) cost = 0;
    }
    return { ...m, calculated_cost: cost };
  });

  // Calculate tax
  const taxRates = db.prepare('SELECT * FROM tax_rates WHERE page_id=?').all(page_id).map(t => ({
    ...t, countries: parseJsonField(t.countries, '[]'), postcode: parseJsonField(t.postcode, '{}')
  }));
  const applicableTaxes = taxRates.filter(t => {
    if (t.countries.length === 0) return true;
    return !country || t.countries.includes(country);
  });

  res.json({ shipping_methods: shippingMethodsCalculated, tax_rates: applicableTaxes });
});

app.post('/api/checkout/calculate', (req, res) => {
  const { page_id, items, shipping_method_id, tax_rate_id, discount } = req.body;
  const itemsParsed = parseJsonField(items, '[]');

  let subtotal = itemsParsed.reduce((s, i) => s + round2((i.price || 0) * (i.quantity || 1)), 0);

  let shippingCost = 0;
  if (shipping_method_id) {
    const method = db.prepare('SELECT * FROM shipping_methods WHERE id=?').get(shipping_method_id);
    if (method) {
      shippingCost = parseFloat(method.cost) || 0;
      if (method.free_above && subtotal >= parseFloat(method.free_above)) shippingCost = 0;
    }
  }

  let taxTotal = 0;
  if (tax_rate_id) {
    const rate = db.prepare('SELECT * FROM tax_rates WHERE id=?').get(tax_rate_id);
    if (rate) {
      taxTotal = round2(subtotal * (parseFloat(rate.rate_percent) / 100));
    }
  }

  const discountTotal = parseFloat(discount) || 0;
  const total = round2(subtotal + shippingCost + taxTotal - discountTotal);

  res.json({ subtotal, shipping_total: shippingCost, tax_total: taxTotal, discount_total: discountTotal, total });
});

// ============================================================
//  REPORTS / ANALYTICS
// ============================================================

app.get('/api/admin/ecommerce/reports/best-sellers', auth, (req, res) => {
  const { page_id, from, to, limit } = req.query;
  let sql = `SELECT oi.product_id, p.name, p.sku, p.images, SUM(oi.quantity) as total_sold, SUM(oi.line_total) as revenue
    FROM order_items oi JOIN orders o ON oi.order_id=o.id LEFT JOIN products p ON oi.product_id=p.id
    WHERE o.status IN ('completed','processing')`;
  const params = [];
  if (page_id)  { sql += ' AND o.page_id=?'; params.push(page_id); }
  if (from)     { sql += ' AND o.created_at >= ?'; params.push(from); }
  if (to)       { sql += ' AND o.created_at <= ?'; params.push(to); }
  sql += ' GROUP BY oi.product_id ORDER BY total_sold DESC';
  sql += ' LIMIT ' + (parseInt(limit) || 10);
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map(r => ({ ...r, images: parseJsonField(r.images, '[]') })));
});

app.get('/api/admin/ecommerce/reports/revenue', auth, (req, res) => {
  const { page_id, from, to, group_by } = req.query;
  let sql = `SELECT date(created_at) as period, SUM(total) as revenue, COUNT(*) as order_count FROM orders WHERE status IN ('completed','processing')`;
  const params = [];
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  if (from)     { sql += ' AND created_at >= ?'; params.push(from); }
  if (to)       { sql += ' AND created_at <= ?'; params.push(to); }

  if (group_by === 'week') {
    sql = `SELECT strftime('%Y-%W', created_at) as period, SUM(total) as revenue, COUNT(*) as order_count FROM orders WHERE status IN ('completed','processing')`;
  } else if (group_by === 'month') {
    sql = `SELECT strftime('%Y-%m', created_at) as period, SUM(total) as revenue, COUNT(*) as order_count FROM orders WHERE status IN ('completed','processing')`;
  }
  sql += ' GROUP BY period ORDER BY period DESC LIMIT 60';
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

app.get('/api/admin/ecommerce/reports/category', auth, (req, res) => {
  const { page_id, from, to } = req.query;
  const sql = `SELECT pc.name, SUM(oi.line_total) as revenue, COUNT(DISTINCT oi.order_id) as orders, SUM(oi.quantity) as units
    FROM order_items oi
    JOIN orders o ON oi.order_id=o.id
    LEFT JOIN products p ON oi.product_id=p.id
    LEFT JOIN product_categories pc ON p.category_id=pc.id
    WHERE o.status IN ('completed','processing')
    ${page_id ? 'AND o.page_id=?' : ''}
    ${from ? 'AND o.created_at>=?' : ''}
    ${to ? 'AND o.created_at<=?' : ''}
    GROUP BY pc.id ORDER BY revenue DESC LIMIT 20`;
  const params = [];
  if (page_id) params.push(page_id);
  if (from) params.push(from);
  if (to) params.push(to);
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/admin/ecommerce/reports/ltv', auth, (req, res) => {
  const { page_id } = req.query;
  let sql = `SELECT customer_email, customer_name, COUNT(*) as order_count, SUM(total) as lifetime_value, AVG(total) as avg_order_value, MAX(created_at) as last_order
    FROM orders WHERE status IN ('completed','processing') AND customer_email IS NOT NULL AND customer_email!=''`;
  const params = [];
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  sql += ' GROUP BY customer_email ORDER BY lifetime_value DESC LIMIT 50';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/admin/ecommerce/reports/conversion', auth, (req, res) => {
  const { page_id, from, to } = req.query;
  const params = [];
  let sql = `SELECT status, COUNT(*) as count FROM orders WHERE 1=1`;
  if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
  if (from)     { sql += ' AND created_at >= ?'; params.push(from); }
  if (to)       { sql += ' AND created_at <= ?'; params.push(to); }
  sql += ' GROUP BY status';
  const rows = db.prepare(sql).all(...params);
  const total = rows.reduce((s, r) => s + r.count, 0);
  res.json({ funnel: rows, total, conversion_rate: total > 0 ? round2((rows.find(r => r.status === 'completed')?.count || 0) / total * 100) : 0 });
});

app.get('/api/admin/ecommerce/reports/summary', auth, (req, res) => {
  const { page_id } = req.query;
  let where = 'WHERE status IN (\'completed\',\'processing\')';
  const params = [];
  if (page_id) { where += ' AND page_id=?'; params.push(page_id); }

  const totalRevenue = db.prepare(`SELECT SUM(total) as v FROM orders ${where}`).get(...params).v || 0;
  const totalOrders = db.prepare(`SELECT COUNT(*) as c FROM orders ${where}`).get(...params).c || 0;
  const totalProducts = db.prepare('SELECT COUNT(*) as c FROM products' + (page_id ? ' WHERE page_id=?' : '')).get(...(page_id ? [page_id] : [])).c || 0;
  const avgOrderValue = totalOrders > 0 ? round2(totalRevenue / totalOrders) : 0;

  res.json({ total_revenue: round2(totalRevenue), total_orders: totalOrders, total_products: totalProducts, avg_order_value: avgOrderValue });
});

// ============================================================
//  CHECKOUT – Order status webhook / payment simulation
// ============================================================

// Simulate payment (for demo / non-Stripe flows)
app.post('/api/checkout/pay', async (req, res) => {
  try {
    const { order_id } = req.body;
    const order = db.prepare('SELECT * FROM orders WHERE id=?').get(order_id);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    db.prepare("UPDATE orders SET status='processing', payment_status='paid', paid_at=datetime('now') WHERE id=?").run(order_id);
    res.json({ message: 'Payment processed', status: 'processing' });
  } catch (err) {
    res.status(500).json({ error: 'Payment failed' });
  }
});

// ============================================================
//  SUBSCRIPTION REMINDER JOB (runs every hour)
// ============================================================

setInterval(() => {
  const now = new Date().toISOString();
  const dueSubs = db.prepare("SELECT * FROM subscriptions WHERE status='active' AND next_payment_at <= ? AND cancel_at_period_end=0").all(now);
  dueSubs.forEach(sub => {
    db.prepare('UPDATE subscriptions SET failed_payments_count = failed_payments_count + 1 WHERE id=?').run(sub.id);
    if (sub.failed_payments_count >= 3) {
      db.prepare("UPDATE subscriptions SET status='cancelled' WHERE id=?").run(sub.id);
    }
  });
}, 3600000);

console.log('[EcommerceSuite] Patch loaded — 15 tables, 40+ routes active');
