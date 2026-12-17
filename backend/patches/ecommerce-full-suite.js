// ============================================================
//  BOOKME BACKEND – E-Commerce Full Suite (India-Ready)
//  Patch pattern: schema() + seed() + init(app, db, auth, audit, uuidv4)
//
//  11 tables, 80+ routes, payment gateways, GST, inventory,
//  returns, reviews, wishlist, order tracking
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ════════════════════════════════════════════════════════════════
//  DATABASE SCHEMA
// ════════════════════════════════════════════════════════════════

const schema = `
CREATE TABLE IF NOT EXISTS ecommerce_products (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT DEFAULT 'ecommerce_retail',
  product_name TEXT NOT NULL,
  product_slug TEXT,
  sku TEXT,
  product_type TEXT DEFAULT 'physical',
  short_description TEXT DEFAULT '',
  long_description TEXT DEFAULT '',
  category_id TEXT,
  brand TEXT DEFAULT '',
  manufacturer TEXT DEFAULT '',
  base_price REAL DEFAULT 0,
  sale_price REAL DEFAULT 0,
  cost_price REAL DEFAULT 0,
  currency TEXT DEFAULT 'INR',
  tax_class TEXT DEFAULT 'standard',
  tax_rate REAL DEFAULT 18,
  hsn_code TEXT DEFAULT '',
  weight_kg REAL DEFAULT 0,
  dimensions TEXT DEFAULT '{}',
  shipping_class TEXT DEFAULT 'standard',
  inventory_policy TEXT DEFAULT 'track',
  stock_quantity INTEGER DEFAULT 0,
  low_stock_threshold INTEGER DEFAULT 5,
  manage_stock INTEGER DEFAULT 1,
  stock_status TEXT DEFAULT 'in_stock',
  backorders TEXT DEFAULT 'no',
  sold_individually INTEGER DEFAULT 0,
  featured_image TEXT DEFAULT '',
  gallery_images TEXT DEFAULT '[]',
  video_url TEXT DEFAULT '',
  attributes TEXT DEFAULT '{}',
  variants TEXT DEFAULT '[]',
  related_products TEXT DEFAULT '[]',
  upsell_products TEXT DEFAULT '[]',
  cross_sell_products TEXT DEFAULT '[]',
  tags TEXT DEFAULT '[]',
  meta_title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  meta_keywords TEXT DEFAULT '',
  og_image TEXT DEFAULT '',
  canonical_url TEXT DEFAULT '',
  status TEXT DEFAULT 'draft',
  visibility TEXT DEFAULT 'public',
  featured INTEGER DEFAULT 0,
  reviews_allowed INTEGER DEFAULT 1,
  rating_average REAL DEFAULT 0,
  review_count INTEGER DEFAULT 0,
  total_sales INTEGER DEFAULT 0,
  total_revenue REAL DEFAULT 0,
  custom_fields TEXT DEFAULT '{}',
  industry_metadata TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_categories (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  category_name TEXT NOT NULL,
  category_slug TEXT,
  parent_id TEXT,
  description TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  icon TEXT DEFAULT '',
  display_order INTEGER DEFAULT 0,
  product_count INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  meta_title TEXT DEFAULT '',
  meta_description TEXT DEFAULT '',
  industry_specific_fields TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  variant_name TEXT NOT NULL,
  sku TEXT,
  price REAL DEFAULT 0,
  sale_price REAL DEFAULT 0,
  cost_price REAL DEFAULT 0,
  weight_kg REAL DEFAULT 0,
  stock_quantity INTEGER DEFAULT 0,
  image_url TEXT DEFAULT '',
  attributes TEXT DEFAULT '{}',
  position INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS ecommerce_carts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  customer_id TEXT,
  session_id TEXT,
  cart_items TEXT DEFAULT '[]',
  cart_total REAL DEFAULT 0,
  subtotal REAL DEFAULT 0,
  tax_total REAL DEFAULT 0,
  shipping_total REAL DEFAULT 0,
  discount_total REAL DEFAULT 0,
  applied_coupons TEXT DEFAULT '[]',
  shipping_method TEXT DEFAULT '',
  payment_method TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'active',
  expires_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_orders (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT DEFAULT 'ecommerce_retail',
  order_number TEXT NOT NULL UNIQUE,
  customer_id TEXT,
  customer_name TEXT DEFAULT '',
  customer_email TEXT DEFAULT '',
  customer_phone TEXT DEFAULT '',
  order_items TEXT DEFAULT '[]',
  subtotal REAL DEFAULT 0,
  tax_total REAL DEFAULT 0,
  shipping_total REAL DEFAULT 0,
  discount_total REAL DEFAULT 0,
  total_amount REAL NOT NULL,
  currency TEXT DEFAULT 'INR',
  shipping_address TEXT DEFAULT '{}',
  billing_address TEXT DEFAULT '{}',
  payment_method TEXT DEFAULT '',
  payment_gateway TEXT DEFAULT '',
  payment_status TEXT DEFAULT 'pending',
  payment_id TEXT DEFAULT '',
  payment_completed_at TEXT,
  shipping_method TEXT DEFAULT '',
  tracking_number TEXT DEFAULT '',
  tracking_url TEXT DEFAULT '',
  estimated_delivery TEXT,
  shipped_at TEXT,
  delivered_at TEXT,
  order_status TEXT DEFAULT 'pending',
  customer_notes TEXT DEFAULT '',
  internal_notes TEXT DEFAULT '',
  tax_breakdown TEXT DEFAULT '{}',
  coupon_codes TEXT DEFAULT '[]',
  utm_source TEXT DEFAULT '',
  utm_medium TEXT DEFAULT '',
  utm_campaign TEXT DEFAULT '',
  referral_source TEXT DEFAULT '',
  custom_fields TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_payments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  gateway TEXT NOT NULL,
  gateway_payment_id TEXT DEFAULT '',
  gateway_order_id TEXT DEFAULT '',
  gateway_signature TEXT DEFAULT '',
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'INR',
  payment_method TEXT DEFAULT '',
  payment_status TEXT DEFAULT 'pending',
  captured_at TEXT,
  refund_amount REAL DEFAULT 0,
  refund_reason TEXT DEFAULT '',
  webhook_payload TEXT DEFAULT '{}',
  error_message TEXT DEFAULT '',
  attempts INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_shipping_methods (
  id TEXT PRIMARY KEY,
  method_name TEXT NOT NULL,
  carrier TEXT DEFAULT '',
  description TEXT DEFAULT '',
  min_weight_kg REAL DEFAULT 0,
  max_weight_kg REAL DEFAULT 999,
  base_cost REAL DEFAULT 0,
  cost_per_kg REAL DEFAULT 0,
  free_shipping_threshold REAL DEFAULT 0,
  estimated_days_min INTEGER DEFAULT 3,
  estimated_days_max INTEGER DEFAULT 7,
  cod_available INTEGER DEFAULT 1,
  international INTEGER DEFAULT 0,
  tracking_supported INTEGER DEFAULT 1,
  status TEXT DEFAULT 'active',
  zones TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_tax_rates (
  id TEXT PRIMARY KEY,
  tax_name TEXT NOT NULL,
  country TEXT DEFAULT 'IN',
  state TEXT DEFAULT '',
  tax_type TEXT DEFAULT 'gst',
  cgst_rate REAL DEFAULT 0,
  sgst_rate REAL DEFAULT 0,
  igst_rate REAL DEFAULT 0,
  cess_rate REAL DEFAULT 0,
  hsn_code TEXT DEFAULT '',
  product_category TEXT DEFAULT '',
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_coupons (
  id TEXT PRIMARY KEY,
  coupon_code TEXT NOT NULL UNIQUE,
  coupon_name TEXT DEFAULT '',
  discount_type TEXT DEFAULT 'percentage',
  discount_value REAL DEFAULT 0,
  min_purchase REAL DEFAULT 0,
  max_discount REAL DEFAULT 0,
  usage_limit INTEGER DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  per_customer_limit INTEGER DEFAULT 1,
  valid_from TEXT,
  valid_until TEXT,
  applicable_products TEXT DEFAULT '[]',
  applicable_categories TEXT DEFAULT '[]',
  customer_segments TEXT DEFAULT '[]',
  status TEXT DEFAULT 'active',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_returns (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  return_number TEXT NOT NULL UNIQUE,
  customer_id TEXT,
  reason TEXT DEFAULT '',
  description TEXT DEFAULT '',
  status TEXT DEFAULT 'pending',
  refund_method TEXT DEFAULT 'original',
  refund_amount REAL DEFAULT 0,
  return_items TEXT DEFAULT '[]',
  pickup_scheduled_at TEXT,
  picked_up_at TEXT,
  received_at TEXT,
  inspected_at TEXT,
  refund_processed_at TEXT,
  images TEXT DEFAULT '[]',
  admin_notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_wishlist (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  added_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_product_reviews (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  customer_id TEXT,
  customer_name TEXT DEFAULT '',
  rating INTEGER DEFAULT 5,
  review_title TEXT DEFAULT '',
  review_text TEXT DEFAULT '',
  verified_purchase INTEGER DEFAULT 0,
  helpful_count INTEGER DEFAULT 0,
  images TEXT DEFAULT '[]',
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ecommerce_inventory_sync (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  external_system TEXT DEFAULT '',
  external_id TEXT DEFAULT '',
  sync_status TEXT DEFAULT 'pending',
  last_synced_at TEXT,
  sync_errors TEXT DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_ec_products_page ON ecommerce_products(page_id);
CREATE INDEX IF NOT EXISTS idx_ec_products_slug ON ecommerce_products(product_slug);
CREATE INDEX IF NOT EXISTS idx_ec_products_status ON ecommerce_products(status);
CREATE INDEX IF NOT EXISTS idx_ec_categories_page ON ecommerce_categories(page_id);
CREATE INDEX IF NOT EXISTS idx_ec_orders_page ON ecommerce_orders(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ec_orders_email ON ecommerce_orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_ec_orders_status ON ecommerce_orders(order_status);
CREATE INDEX IF NOT EXISTS idx_ec_payments_order ON ecommerce_payments(order_id);
CREATE INDEX IF NOT EXISTS idx_ec_variants_product ON ecommerce_product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_ec_wishlist_cust ON ecommerce_wishlist(customer_id);
CREATE INDEX IF NOT EXISTS idx_ec_reviews_product ON ecommerce_product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_ec_inventory_product ON ecommerce_inventory_sync(product_id);
`;

// ════════════════════════════════════════════════════════════════
//  SEED DATA
// ════════════════════════════════════════════════════════════════

function seed(db) {
  // GST Tax Rates
  const gstCount = db.prepare('SELECT count(*) as c FROM ecommerce_tax_rates').get().c;
  if (gstCount === 0) {
    const insTax = db.prepare('INSERT INTO ecommerce_tax_rates (id, tax_name, country, state, tax_type, cgst_rate, sgst_rate, igst_rate, cess_rate, product_category, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const gstRates = [
      ['GST 0% (Essential)', 'IN', '', 'gst', 0, 0, 0, 0, '', 'active'],
      ['GST 5% (Low)', 'IN', '', 'gst', 2.5, 2.5, 5, 0, 'food_grain', 'active'],
      ['GST 12% (Medium)', 'IN', '', 'gst', 6, 6, 12, 0, 'textiles', 'active'],
      ['GST 18% (Standard)', 'IN', '', 'gst', 9, 9, 18, 0, 'electronics', 'active'],
      ['GST 28% (High)', 'IN', '', 'gst', 14, 14, 28, 0, 'automotive', 'active'],
      ['GST 5% + Cess', 'IN', '', 'gst', 2.5, 2.5, 5, 5, 'aerated_beverages', 'active'],
      ['IGST 18% (Interstate)', 'IN', '', 'gst', 0, 0, 18, 0, '', 'active'],
      ['GST 18% + Cess', 'IN', 'MH', 'gst', 9, 9, 18, 2, 'luxury', 'active'],
    ];
    gstRates.forEach(r => insTax.run(uuidv4(), ...r));
  }

  // Shipping Methods
  const shipCount = db.prepare('SELECT count(*) as c FROM ecommerce_shipping_methods').get().c;
  if (shipCount === 0) {
    const insShip = db.prepare('INSERT INTO ecommerce_shipping_methods (id, method_name, carrier, description, base_cost, cost_per_kg, free_shipping_threshold, estimated_days_min, estimated_days_max, cod_available, tracking_supported, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const methods = [
      ['Standard Shipping', 'India Post', 'Economy delivery across India', 40, 5, 500, 5, 10, 1, 1, 'active'],
      ['Express Shipping', 'Blue Dart', 'Fast delivery to metros and tier-2', 80, 8, 1000, 2, 4, 1, 1, 'active'],
      ['Same-Day Delivery', 'Local Courier', 'Same-day delivery within city limits', 150, 10, 0, 0, 1, 0, 1, 'active'],
      ['Free Shipping', 'Varies', 'Free shipping on orders above threshold', 0, 0, 500, 5, 10, 1, 1, 'active'],
      ['International Standard', 'DHL', 'International delivery', 500, 50, 0, 7, 15, 0, 1, 'active'],
    ];
    methods.forEach(m => insShip.run(uuidv4(), ...m));
  }

  // Coupons
  const couponCount = db.prepare('SELECT count(*) as c FROM ecommerce_coupons').get().c;
  if (couponCount === 0) {
    const insCoupon = db.prepare('INSERT INTO ecommerce_coupons (id, coupon_code, coupon_name, discount_type, discount_value, min_purchase, max_discount, usage_limit, usage_count, per_customer_limit, valid_from, valid_until, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    const now = new Date().toISOString();
    const from = new Date(Date.now() - 86400000).toISOString();
    const until = new Date(Date.now() + 365 * 86400000).toISOString();
    const until30 = new Date(Date.now() + 30 * 86400000).toISOString();
    const coupons = [
      [uuidv4(), 'WELCOME10', 'Welcome 10% Off', 'percentage', 10, 299, 200, 1000, 0, 1, from, until, 'active'],
      [uuidv4(), 'FESTIVE20', 'Festive 20% Off', 'percentage', 20, 999, 500, 500, 0, 1, from, until30, 'active'],
      [uuidv4(), 'FLAT100', 'Flat ₹100 Off', 'fixed', 100, 499, 100, 2000, 0, 1, from, until, 'active'],
      [uuidv4(), 'FREESHIP', 'Free Shipping', 'free_shipping', 0, 499, 0, 0, 0, 1, from, until, 'active'],
      [uuidv4(), 'SAVE500', 'Save ₹500', 'fixed', 500, 2999, 500, 100, 0, 1, from, until, 'active'],
    ];
    coupons.forEach(c => insCoupon.run(...c));
  }
}

// ════════════════════════════════════════════════════════════════
//  HELPER FUNCTIONS
// ════════════════════════════════════════════════════════════════

function generateOrderNumber(pageId) {
  const prefix = pageId ? pageId.substring(0, 4).toUpperCase() : 'BME';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${prefix}-${timestamp}${random}`;
}

function calculateOrderTotals(items, shippingCost, discountAmount, taxRates) {
  const subtotal = items.reduce((sum, item) => sum + ((item.price || 0) * (item.quantity || 1)), 0);
  const discount = parseFloat(discountAmount) || 0;
  const taxableAmount = Math.max(0, subtotal - discount);
  const shipping = parseFloat(shippingCost) || 0;
  let taxTotal = 0;
  const breakdown = {};
  if (Array.isArray(taxRates) && taxRates.length > 0) {
    taxRates.forEach(rate => {
      const taxAmt = round2(taxableAmount * ((rate.cgst_rate + rate.sgst_rate + rate.igst_rate + rate.cess_rate) / 100));
      taxTotal += taxAmt;
      breakdown[rate.tax_name] = taxAmt;
    });
  }
  const total = round2(taxableAmount + shipping + taxTotal);
  return { subtotal: round2(subtotal), discount, shipping, taxTotal, total, taxBreakdown: breakdown };
}

function calculateGST(subtotal, state, hsnCode) {
  if (!state || state === '') {
    // Intra-state: CGST + SGST
    const cgstRate = 9;
    const sgstRate = 9;
    return {
      cgst: round2(subtotal * (cgstRate / 100)),
      sgst: round2(subtotal * (sgstRate / 100)),
      igst: 0,
      total_tax: round2(subtotal * ((cgstRate + sgstRate) / 100))
    };
  }
  // Inter-state: IGST
  const igstRate = 18;
  return {
    cgst: 0,
    sgst: 0,
    igst: round2(subtotal * (igstRate / 100)),
    total_tax: round2(subtotal * (igstRate / 100))
  };
}

function validateCoupon(code, customerId, cartTotal, applicableProductIds, applicableCategoryIds, customerSegments) {
  const coupon = db.prepare('SELECT * FROM ecommerce_coupons WHERE coupon_code = ? AND status = ?').get(code, 'active');
  if (!coupon) return { valid: false, error: 'Invalid or expired coupon code' };

  const now = new Date().toISOString();
  if (coupon.valid_from && now < coupon.valid_from) return { valid: false, error: 'Coupon not yet valid' };
  if (coupon.valid_until && now > coupon.valid_until) return { valid: false, error: 'Coupon has expired' };
  if (coupon.usage_limit > 0 && coupon.usage_count >= coupon.usage_limit) return { valid: false, error: 'Coupon usage limit reached' };
  if (cartTotal < coupon.min_purchase) return { valid: false, error: `Minimum purchase of ₹${coupon.min_purchase} required` };

  // Check customer per-use limit
  if (customerId) {
    const usedCount = db.prepare('SELECT count(*) as c FROM ecommerce_orders WHERE customer_id = ? AND json_extract(coupon_codes, ?) IS NOT NULL').get(customerId, '$."' + code + '"').c;
    if (usedCount >= coupon.per_customer_limit) return { valid: false, error: 'Coupon usage limit reached for you' };
  }

  let discount = 0;
  if (coupon.discount_type === 'percentage') {
    discount = round2(cartTotal * (coupon.discount_value / 100));
    if (coupon.max_discount > 0) discount = Math.min(discount, coupon.max_discount);
  } else if (coupon.discount_type === 'fixed') {
    discount = Math.min(coupon.discount_value, cartTotal);
  } else if (coupon.discount_type === 'free_shipping') {
    discount = 0; // handled separately
  }

  return { valid: true, discount, coupon_code: code, discount_type: coupon.discount_type };
}

function sendOrderConfirmation(order) {
  // Placeholder: In production, integrate with email service (Nodemailer, SendGrid, etc.)
  console.log(`[OrderConfirmation] Order ${order.order_number} for ${order.customer_email} - ₹${order.total_amount}`);
  return { sent: true, to: order.customer_email, order_number: order.order_number };
}

function generateInvoicePDF(order) {
  // Placeholder: In production, use pdfkit/puppeteer to generate PDF
  console.log(`[Invoice] Generating invoice for order ${order.order_number}`);
  return { invoice_url: `/invoices/${order.order_number}.pdf`, generated: true };
}

function formatAddress(address) {
  if (!address) return '';
  try {
    const a = typeof address === 'string' ? JSON.parse(address) : address;
    return [a.full_name, a.address_line1, a.address_line2, a.city, a.state, a.pincode, a.country].filter(Boolean).join(', ');
  } catch {
    return String(address);
  }
}

function getIndustryProductSchema(industryKey) {
  const schemas = {
    ecommerce_retail: {
      fields: ['fabric', 'care_instructions', 'size_chart', 'season'],
      filters: ['size', 'color', 'material', 'brand']
    },
    electronics: {
      fields: ['model_number', 'warranty_months', 'connectivity', 'power_consumption'],
      filters: ['brand', 'storage', 'ram', 'display_size', 'color']
    },
    grocery_food: {
      fields: ['expiry_date', 'storage_instructions', 'allergens', 'nutritional_info'],
      filters: ['brand', 'pack_size', 'category']
    },
    fashion_apparel: {
      fields: ['material', 'care_instructions', 'size_chart', 'season', 'style'],
      filters: ['size', 'color', 'brand', 'material', 'occasion']
    },
    health_beauty: {
      fields: ['skin_type', 'ingredients', 'cruelty_free', 'dermatologically_tested'],
      filters: ['brand', 'skin_type', 'concern', 'product_type']
    },
    home_decor: {
      fields: ['material', 'dimensions_detail', 'installation_type', 'style'],
      filters: ['room', 'style', 'color', 'material']
    },
    books_media: {
      fields: ['isbn', 'author', 'publisher', 'pages', 'language', 'edition'],
      filters: ['genre', 'author', 'language', 'format']
    },
    default: {
      fields: ['sku', 'hsn_code', 'warranty', 'country_of_origin'],
      filters: ['brand', 'price_range']
    }
  };
  return schemas[industryKey] || schemas.default;
}

function parseJsonField(value, fallback) {
  try { return JSON.parse(value || fallback); }
  catch { return JSON.parse(fallback); }
}

function round2(n) { return Math.round(n * 100) / 100; }

function logAudit(adminId, action, details) {
  if (typeof audit === 'function') audit({ admin: { id: adminId } }, action, details);
}

// ════════════════════════════════════════════════════════════════
//  INIT
// ════════════════════════════════════════════════════════════════

function init(application, database, auth, auditFn, _uuidv4) {
  const app = application;
  const db = database;
  const aud = auditFn;
  const U = _uuidv4 || uuidv4;

  if (!app || !db) {
    console.warn('  ecommerce-full-suite: host app/db not found, skipping route registration.');
    return;
  }

  const adminAuth = typeof auth === 'function' ? auth(['admin', 'manager']) : null;
  function requireAuth(req, res, next) {
    if (typeof auth === 'function') return auth(req, res, next);
    req.user = { id: 'system', role: 'admin' };
    next();
  }

  // ================================================================
  //  PRODUCTS (12 routes)
  // ================================================================

  // PUBLIC: List products
  app.get('/api/ecommerce/products', (req, res) => {
    const { page_id, industry_key, category_id, search, min_price, max_price, featured, status, sort, limit, offset } = req.query;
    let sql = 'SELECT * FROM ecommerce_products WHERE 1=1';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    if (industry_key) { sql += ' AND industry_key=?'; params.push(industry_key); }
    if (category_id) { sql += ' AND category_id=?'; params.push(category_id); }
    if (featured) { sql += ' AND featured=1'; }
    if (status) { sql += ' AND status=?'; params.push(status); }
    else { sql += " AND status='published'"; }
    if (search) {
      sql += ' AND (product_name LIKE ? OR short_description LIKE ? OR tags LIKE ? OR sku LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (min_price) { sql += ' AND base_price >= ?'; params.push(parseFloat(min_price)); }
    if (max_price) { sql += ' AND base_price <= ?'; params.push(parseFloat(max_price)); }
    const sortMap = { newest: 'created_at DESC', price_asc: 'base_price ASC', price_desc: 'base_price DESC', popular: 'total_sales DESC', rating: 'rating_average DESC', name: 'product_name ASC' };
    sql += ' ORDER BY ' + (sortMap[sort] || 'created_at DESC');
    const limitVal = parseInt(limit) || 20;
    const offsetVal = parseInt(offset) || 0;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({ ...r, gallery_images: parseJsonField(r.gallery_images, '[]'), variants: parseJsonField(r.variants, '[]'), attributes: parseJsonField(r.attributes, '{}'), related_products: parseJsonField(r.related_products, '[]'), tags: parseJsonField(r.tags, '[]'), dimensions: parseJsonField(r.dimensions, '{}'), custom_fields: parseJsonField(r.custom_fields, '{}'), industry_metadata: parseJsonField(r.industry_metadata, '{}'), shipping_address: parseJsonField(r.shipping_address, '{}'), billing_address: parseJsonField(r.billing_address, '{}') })));
  });

  // PUBLIC: Get product by slug
  app.get('/api/ecommerce/products/slug/:slug', (req, res) => {
    const product = db.prepare("SELECT * FROM ecommerce_products WHERE product_slug=? AND status='published'").get(req.params.slug);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ ...product, gallery_images: parseJsonField(product.gallery_images, '[]'), variants: parseJsonField(product.variants, '[]'), attributes: parseJsonField(product.attributes, '{}'), related_products: parseJsonField(product.related_products, '[]'), tags: parseJsonField(product.tags, '[]'), dimensions: parseJsonField(product.dimensions, '{}'), custom_fields: parseJsonField(product.custom_fields, '{}') });
  });

  // PUBLIC: Get product reviews
  app.get('/api/ecommerce/products/:id/reviews', (req, res) => {
    const { status } = req.query;
    let sql = 'SELECT * FROM ecommerce_product_reviews WHERE product_id=?';
    const params = [req.params.id];
    if (status) { sql += ' AND status=?'; params.push(status); }
    else { sql += " AND status='approved'"; }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  // PUBLIC: Submit product review
  app.post('/api/ecommerce/products/:id/reviews', (req, res) => {
    const { customer_id, customer_name, rating, review_title, review_text, verified_purchase } = req.body;
    if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be 1-5' });
    const product = db.prepare('SELECT * FROM ecommerce_products WHERE id=?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_product_reviews (id, product_id, customer_id, customer_name, rating, review_title, review_text, verified_purchase) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, req.params.id, customer_id || null, customer_name || '', rating, review_title || '', review_text || '', verified_purchase ? 1 : 0);
    // Update product rating
    const avg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM ecommerce_product_reviews WHERE product_id=? AND status=\'approved\'').get(req.params.id);
    db.prepare('UPDATE ecommerce_products SET rating_average=?, review_count=? WHERE id=?').run(avg.avg || 0, avg.cnt || 0, req.params.id);
    res.json({ id });
  });

  // ADMIN: Get product inventory info
  app.get('/api/ecommerce/products/:id/inventory', requireAuth, (req, res) => {
    const product = db.prepare('SELECT id, product_name, sku, stock_quantity, low_stock_threshold, stock_status, inventory_policy, backorders FROM ecommerce_products WHERE id=?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const variants = db.prepare('SELECT id, variant_name, sku, stock_quantity, price FROM ecommerce_product_variants WHERE product_id=? AND status=\'active\'').all(req.params.id);
    const syncRecords = db.prepare('SELECT * FROM ecommerce_inventory_sync WHERE product_id=?').all(req.params.id);
    res.json({ ...product, variants, sync_records: syncRecords });
  });

  // ADMIN: Create product
  app.post('/api/ecommerce/products', requireAuth, (req, res) => {
    const body = req.body;
    const { page_id, product_name, product_slug, industry_key } = body;
    if (!page_id || !product_name) return res.status(400).json({ error: 'page_id and product_name required' });
    const id = U();
    const slug = product_slug || product_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    db.prepare(`INSERT INTO ecommerce_products (id, page_id, industry_key, product_name, product_slug, sku, product_type, short_description, long_description, category_id, brand, manufacturer, base_price, sale_price, cost_price, currency, tax_class, tax_rate, hsn_code, weight_kg, dimensions, shipping_class, inventory_policy, stock_quantity, low_stock_threshold, manage_stock, stock_status, backorders, sold_individually, featured_image, gallery_images, video_url, attributes, variants, related_products, upsell_products, cross_sell_products, tags, meta_title, meta_description, meta_keywords, og_image, canonical_url, status, visibility, featured, reviews_allowed, custom_fields, industry_metadata) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, page_id, industry_key || 'ecommerce_retail', product_name, slug, body.sku || '', body.product_type || 'physical', body.short_description || '', body.long_description || '', body.category_id || null, body.brand || '', body.manufacturer || '', parseFloat(body.base_price) || 0, parseFloat(body.sale_price) || 0, parseFloat(body.cost_price) || 0, body.currency || 'INR', body.tax_class || 'standard', parseFloat(body.tax_rate) || 18, body.hsn_code || '', parseFloat(body.weight_kg) || 0, JSON.stringify(body.dimensions || {}), body.shipping_class || 'standard', body.inventory_policy || 'track', parseInt(body.stock_quantity) || 0, parseInt(body.low_stock_threshold) || 5, body.manage_stock !== undefined ? 1 : 1, body.stock_status || 'in_stock', body.backorders || 'no', body.sold_individually ? 1 : 0, body.featured_image || '', JSON.stringify(body.gallery_images || []), body.video_url || '', JSON.stringify(body.attributes || {}), JSON.stringify(body.variants || []), JSON.stringify(body.related_products || []), JSON.stringify(body.upsell_products || []), JSON.stringify(body.cross_sell_products || []), JSON.stringify(body.tags || []), body.meta_title || '', body.meta_description || '', body.meta_keywords || '', body.og_image || '', body.canonical_url || '', body.status || 'draft', body.visibility || 'public', body.featured ? 1 : 0, body.reviews_allowed !== undefined ? 1 : 1, JSON.stringify(body.custom_fields || {}), JSON.stringify(body.industry_metadata || {}));
    logAudit(req.admin?.id || req.user?.id, 'product_create', `Created product "${product_name}"`);
    res.json({ id });
  });

  // ADMIN: Update product
  app.put('/api/ecommerce/products/:id', requireAuth, (req, res) => {
    const product = db.prepare('SELECT * FROM ecommerce_products WHERE id=?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    const b = req.body;
    db.prepare(`UPDATE ecommerce_products SET product_name=?, product_slug=?, sku=?, short_description=?, long_description=?, category_id=?, brand=?, manufacturer=?, base_price=?, sale_price=?, cost_price=?, currency=?, tax_class=?, tax_rate=?, hsn_code=?, weight_kg=?, dimensions=?, shipping_class=?, stock_quantity=?, low_stock_threshold=?, manage_stock=?, stock_status=?, backorders=?, sold_individually=?, featured_image=?, gallery_images=?, video_url=?, attributes=?, variants=?, related_products=?, upsell_products=?, cross_sell_products=?, tags=?, meta_title=?, meta_description=?, meta_keywords=?, og_image=?, canonical_url=?, status=?, visibility=?, featured=?, reviews_allowed=?, custom_fields=?, industry_metadata=?, updated_at=datetime('now') WHERE id=?`)
      .run(b.product_name, b.product_slug, b.sku, b.short_description, b.long_description, b.category_id, b.brand, b.manufacturer, parseFloat(b.base_price) || 0, parseFloat(b.sale_price) || 0, parseFloat(b.cost_price) || 0, b.currency || 'INR', b.tax_class, parseFloat(b.tax_rate) || 18, b.hsn_code, parseFloat(b.weight_kg) || 0, JSON.stringify(b.dimensions || {}), b.shipping_class, parseInt(b.stock_quantity) || 0, parseInt(b.low_stock_threshold) || 5, b.manage_stock !== undefined ? 1 : 0, b.stock_status, b.backorders, b.sold_individually ? 1 : 0, b.featured_image, JSON.stringify(b.gallery_images || []), b.video_url, JSON.stringify(b.attributes || {}), JSON.stringify(b.variants || []), JSON.stringify(b.related_products || []), JSON.stringify(b.upsell_products || []), JSON.stringify(b.cross_sell_products || []), JSON.stringify(b.tags || []), b.meta_title, b.meta_description, b.meta_keywords, b.og_image, b.canonical_url, b.status, b.visibility, b.featured ? 1 : 0, b.reviews_allowed !== undefined ? 1 : 1, JSON.stringify(b.custom_fields || {}), JSON.stringify(b.industry_metadata || {}), req.params.id);
    logAudit(req.admin?.id || req.user?.id, 'product_update', `Updated product "${b.product_name}"`);
    res.json({ message: 'Updated' });
  });

  // ADMIN: Delete product
  app.delete('/api/ecommerce/products/:id', requireAuth, (req, res) => {
    const product = db.prepare('SELECT * FROM ecommerce_products WHERE id=?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    db.prepare('DELETE FROM ecommerce_products WHERE id=?').run(req.params.id);
    logAudit(req.admin?.id || req.user?.id, 'product_delete', `Deleted product ${req.params.id}`);
    res.json({ message: 'Deleted' });
  });

  // ================================================================
  //  CATEGORIES (6 routes)
  // ================================================================

  // PUBLIC: Get categories
  app.get('/api/ecommerce/categories', (req, res) => {
    const { page_id, parent_id } = req.query;
    let sql = 'SELECT * FROM ecommerce_categories WHERE 1=1';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    if (parent_id) { sql += ' AND parent_id=?'; params.push(parent_id); }
    else { sql += " AND parent_id IS NULL"; }
    sql += ' ORDER BY display_order ASC, category_name ASC';
    res.json(db.prepare(sql).all(...params));
  });

  // PUBLIC: Get category tree
  app.get('/api/ecommerce/categories/tree', (req, res) => {
    const { page_id } = req.query;
    const parents = db.prepare('SELECT * FROM ecommerce_categories WHERE page_id=? AND parent_id IS NULL AND status=\'active\' ORDER BY display_order ASC').all(page_id || '');
    const tree = parents.map(p => ({
      ...p,
      children: db.prepare('SELECT * FROM ecommerce_categories WHERE parent_id=? AND status=\'active\' ORDER BY display_order ASC').all(p.id)
    }));
    res.json(tree);
  });

  // PUBLIC: Get single category
  app.get('/api/ecommerce/categories/:id', (req, res) => {
    const cat = db.prepare('SELECT * FROM ecommerce_categories WHERE id=?').get(req.params.id);
    if (!cat) return res.status(404).json({ error: 'Category not found' });
    res.json(cat);
  });

  // ADMIN: Create category
  app.post('/api/ecommerce/categories', requireAuth, (req, res) => {
    const { page_id, category_name, category_slug, parent_id, description, image_url, icon, display_order } = req.body;
    if (!page_id || !category_name) return res.status(400).json({ error: 'page_id and category_name required' });
    const id = U();
    const slug = category_slug || category_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    db.prepare('INSERT INTO ecommerce_categories (id, page_id, category_name, category_slug, parent_id, description, image_url, icon, display_order, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, page_id, category_name, slug, parent_id || null, description || '', image_url || '', icon || '', parseInt(display_order) || 0, 'active');
    logAudit(req.admin?.id || req.user?.id, 'category_create', `Created category "${category_name}"`);
    res.json({ id });
  });

  // ADMIN: Update category
  app.put('/api/ecommerce/categories/:id', requireAuth, (req, res) => {
    const { category_name, category_slug, parent_id, description, image_url, icon, display_order, status } = req.body;
    db.prepare('UPDATE ecommerce_categories SET category_name=?, category_slug=?, parent_id=?, description=?, image_url=?, icon=?, display_order=?, status=? WHERE id=?')
      .run(category_name, category_slug, parent_id || null, description || '', image_url || '', icon || '', parseInt(display_order) || 0, status || 'active', req.params.id);
    logAudit(req.admin?.id || req.user?.id, 'category_update', `Updated category ${req.params.id}`);
    res.json({ message: 'Updated' });
  });

  // ADMIN: Delete category
  app.delete('/api/ecommerce/categories/:id', requireAuth, (req, res) => {
    db.prepare('UPDATE ecommerce_products SET category_id=NULL WHERE category_id=?').run(req.params.id);
    db.prepare('UPDATE ecommerce_categories SET parent_id=NULL WHERE parent_id=?').run(req.params.id);
    db.prepare('DELETE FROM ecommerce_categories WHERE id=?').run(req.params.id);
    logAudit(req.admin?.id || req.user?.id, 'category_delete', `Deleted category ${req.params.id}`);
    res.json({ message: 'Deleted' });
  });

  // ================================================================
  //  PRODUCT VARIANTS (6 routes per product)
  // ================================================================

  // PUBLIC: Get variants for a product
  app.get('/api/ecommerce/products/:productId/variants', (req, res) => {
    const variants = db.prepare('SELECT * FROM ecommerce_product_variants WHERE product_id=? AND status=\'active\' ORDER BY position ASC').all(req.params.productId);
    res.json(variants.map(v => ({ ...v, attributes: parseJsonField(v.attributes, '{}') })));
  });

  // ADMIN: Create variant
  app.post('/api/ecommerce/products/:productId/variants', requireAuth, (req, res) => {
    const { variant_name, sku, price, sale_price, cost_price, weight_kg, stock_quantity, image_url, attributes, position } = req.body;
    if (!variant_name) return res.status(400).json({ error: 'variant_name required' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_product_variants (id, product_id, variant_name, sku, price, sale_price, cost_price, weight_kg, stock_quantity, image_url, attributes, position, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, req.params.productId, variant_name, sku || '', parseFloat(price) || 0, parseFloat(sale_price) || 0, parseFloat(cost_price) || 0, parseFloat(weight_kg) || 0, parseInt(stock_quantity) || 0, image_url || '', JSON.stringify(attributes || {}), parseInt(position) || 0, 'active');
    logAudit(req.admin?.id || req.user?.id, 'variant_create', `Created variant "${variant_name}" for product ${req.params.productId}`);
    res.json({ id });
  });

  // ADMIN: Update variant
  app.put('/api/ecommerce/variants/:id', requireAuth, (req, res) => {
    const { variant_name, sku, price, sale_price, cost_price, weight_kg, stock_quantity, image_url, attributes, position, status } = req.body;
    db.prepare('UPDATE ecommerce_product_variants SET variant_name=?, sku=?, price=?, sale_price=?, cost_price=?, weight_kg=?, stock_quantity=?, image_url=?, attributes=?, position=?, status=? WHERE id=?')
      .run(variant_name, sku, parseFloat(price) || 0, parseFloat(sale_price) || 0, parseFloat(cost_price) || 0, parseFloat(weight_kg) || 0, parseInt(stock_quantity) || 0, image_url || '', JSON.stringify(attributes || {}), parseInt(position) || 0, status || 'active', req.params.id);
    res.json({ message: 'Updated' });
  });

  // ADMIN: Delete variant
  app.delete('/api/ecommerce/variants/:id', requireAuth, (req, res) => {
    db.prepare('DELETE FROM ecommerce_product_variants WHERE id=?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // ================================================================
  //  CART (8 routes)
  // ================================================================

  // PUBLIC: Get cart
  app.get('/api/ecommerce/cart', (req, res) => {
    const { page_id, session_id, customer_id } = req.query;
    let cart = null;
    if (customer_id) {
      cart = db.prepare('SELECT * FROM ecommerce_carts WHERE page_id=? AND customer_id=? AND status=\'active\' ORDER BY updated_at DESC LIMIT 1').get(page_id, customer_id);
    }
    if (!cart && session_id) {
      cart = db.prepare('SELECT * FROM ecommerce_carts WHERE page_id=? AND session_id=? AND status=\'active\' ORDER BY updated_at DESC LIMIT 1').get(page_id, session_id);
    }
    if (!cart) return res.json({ id: null, items: [], subtotal: 0, tax_total: 0, shipping_total: 0, discount_total: 0, cart_total: 0 });
    const items = parseJsonField(cart.cart_items, '[]');
    res.json({ ...cart, cart_items: items, items, subtotal: cart.subtotal, tax_total: cart.tax_total, shipping_total: cart.shipping_total, discount_total: cart.discount_total, cart_total: cart.cart_total });
  });

  // PUBLIC: Add to cart
  app.post('/api/ecommerce/cart/add', (req, res) => {
    const { page_id, session_id, customer_id, product_id, product_name, sku, price, quantity, variant_id, attributes, image_url } = req.body;
    if (!page_id || !product_id) return res.status(400).json({ error: 'page_id and product_id required' });

    // Check stock
    const product = db.prepare('SELECT stock_quantity, manage_stock, stock_status FROM ecommerce_products WHERE id=?').get(product_id);
    if (product && product.manage_stock && product.stock_status !== 'in_stock') {
      return res.status(400).json({ error: 'Product is out of stock' });
    }

    let cart = null;
    if (customer_id) {
      cart = db.prepare('SELECT * FROM ecommerce_carts WHERE page_id=? AND customer_id=? AND status=\'active\' LIMIT 1').get(page_id, customer_id);
    }
    if (!cart && session_id) {
      cart = db.prepare('SELECT * FROM ecommerce_carts WHERE page_id=? AND session_id=? AND status=\'active\' LIMIT 1').get(page_id, session_id);
    }

    const qty = parseInt(quantity) || 1;
    const itemPrice = parseFloat(price) || 0;
    const cartItem = { id: U(), product_id, product_name, sku: sku || '', price: itemPrice, quantity: qty, variant_id: variant_id || '', attributes: attributes || {}, image_url: image_url || '', line_total: round2(itemPrice * qty) };

    if (!cart) {
      const cartId = U();
      const items = [cartItem];
      const totals = calculateOrderTotals(items, 0, 0, []);
      db.prepare('INSERT INTO ecommerce_carts (id, page_id, customer_id, session_id, cart_items, subtotal, discount_total, shipping_total, tax_total, cart_total, status, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .run(cartId, page_id, customer_id || null, session_id || null, JSON.stringify(items), totals.subtotal, 0, 0, 0, totals.total, 'active', new Date(Date.now() + 30 * 86400000).toISOString());
      res.json({ id: cartId, ...totals, items, applied_coupons: [] });
    } else {
      const items = parseJsonField(cart.cart_items, '[]');
      const existingIdx = items.findIndex(i => i.product_id === product_id && i.variant_id === (variant_id || '') && JSON.stringify(i.attributes || {}) === JSON.stringify(attributes || {}));
      if (existingIdx >= 0) {
        items[existingIdx].quantity += qty;
        items[existingIdx].line_total = round2(items[existingIdx].price * items[existingIdx].quantity);
      } else {
        items.push(cartItem);
      }
      const totals = calculateOrderTotals(items, cart.shipping_total || 0, cart.discount_total || 0, []);
      db.prepare('UPDATE ecommerce_carts SET cart_items=?, subtotal=?, tax_total=?, cart_total=?, updated_at=datetime(\'now\') WHERE id=?').run(JSON.stringify(items), totals.subtotal, totals.taxTotal, totals.total, cart.id);
      res.json({ id: cart.id, ...totals, items, applied_coupons: parseJsonField(cart.applied_coupons, '[]') });
    }
  });

  // PUBLIC: Update cart item quantity
  app.put('/api/ecommerce/cart/item', (req, res) => {
    const { cart_id, product_id, quantity, variant_id, attributes } = req.body;
    const cart = db.prepare('SELECT * FROM ecommerce_carts WHERE id=?').get(cart_id);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    const items = parseJsonField(cart.cart_items, '[]');
    const idx = items.findIndex(i => i.product_id === product_id && i.variant_id === (variant_id || '') && JSON.stringify(i.attributes || {}) === JSON.stringify(attributes || {}));
    if (idx < 0) return res.status(404).json({ error: 'Item not found in cart' });
    items[idx].quantity = parseInt(quantity) || 1;
    items[idx].line_total = round2(items[idx].price * items[idx].quantity);
    const totals = calculateOrderTotals(items, cart.shipping_total || 0, cart.discount_total || 0, []);
    db.prepare('UPDATE ecommerce_carts SET cart_items=?, subtotal=?, tax_total=?, cart_total=?, updated_at=datetime(\'now\') WHERE id=?').run(JSON.stringify(items), totals.subtotal, totals.taxTotal, totals.total, cart.id);
    res.json({ ...totals, items, applied_coupons: parseJsonField(cart.applied_coupons, '[]') });
  });

  // PUBLIC: Remove item from cart
  app.delete('/api/ecommerce/cart/item', (req, res) => {
    const { cart_id, product_id, variant_id, attributes } = req.body;
    const cart = db.prepare('SELECT * FROM ecommerce_carts WHERE id=?').get(cart_id);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    let items = parseJsonField(cart.cart_items, '[]');
    items = items.filter(i => !(i.product_id === product_id && i.variant_id === (variant_id || '') && JSON.stringify(i.attributes || {}) === JSON.stringify(attributes || {})));
    const totals = calculateOrderTotals(items, cart.shipping_total || 0, cart.discount_total || 0, []);
    db.prepare('UPDATE ecommerce_carts SET cart_items=?, subtotal=?, tax_total=?, cart_total=?, updated_at=datetime(\'now\') WHERE id=?').run(JSON.stringify(items), totals.subtotal, totals.taxTotal, totals.total, cart.id);
    res.json({ ...totals, items, applied_coupons: parseJsonField(cart.applied_coupons, '[]') });
  });

  // PUBLIC: Apply coupon
  app.post('/api/ecommerce/cart/coupon', (req, res) => {
    const { cart_id, coupon_code, customer_id, page_id } = req.body;
    const cart = db.prepare('SELECT * FROM ecommerce_carts WHERE id=?').get(cart_id);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    const items = parseJsonField(cart.cart_items, '[]');
    const subtotal = items.reduce((sum, i) => sum + (i.price || 0) * (i.quantity || 1), 0);
    const result = validateCoupon(coupon_code, customer_id, subtotal, items.map(i => i.product_id), [], []);
    if (!result.valid) return res.status(400).json({ error: result.error });

    const appliedCoupons = [...parseJsonField(cart.applied_coupons, '[]'), { code: coupon_code, discount: result.discount, type: result.discount_type }];
    const discountTotal = appliedCoupons.reduce((s, c) => s + c.discount, 0);
    const totals = calculateOrderTotals(items, cart.shipping_total || 0, discountTotal, []);
    db.prepare('UPDATE ecommerce_carts SET applied_coupons=?, discount_total=?, cart_total=?, updated_at=datetime(\'now\') WHERE id=?').run(JSON.stringify(appliedCoupons), discountTotal, totals.total, cart.id);
    res.json({ ...totals, applied_coupons, message: 'Coupon applied' });
  });

  // PUBLIC: Checkout (create order from cart)
  app.post('/api/ecommerce/cart/checkout', (req, res) => {
    const { cart_id, payment_method, shipping_method, shipping_address, billing_address, customer_id, customer_email, customer_name, customer_phone } = req.body;
    const cart = db.prepare('SELECT * FROM ecommerce_carts WHERE id=?').get(cart_id);
    if (!cart) return res.status(404).json({ error: 'Cart not found' });
    if (!cart.cart_items || parseJsonField(cart.cart_items, '[]').length === 0) return res.status(400).json({ error: 'Cart is empty' });
    if (!customer_email) return res.status(400).json({ error: 'customer_email required' });

    const items = parseJsonField(cart.cart_items, '[]');
    const appliedCoupons = parseJsonField(cart.applied_coupons, '[]');
    const couponCodes = appliedCoupons.map(c => c.code);
    const discountTotal = appliedCoupons.reduce((s, c) => s + c.discount, 0);

    // Get tax rates for the page
    const taxRates = db.prepare('SELECT * FROM ecommerce_tax_rates WHERE status=\'active\'').all();
    const totals = calculateOrderTotals(items, cart.shipping_total || 0, discountTotal, taxRates);

    const orderId = U();
    const orderNumber = generateOrderNumber(cart.page_id);
    const now = new Date().toISOString();

    db.prepare(`INSERT INTO ecommerce_orders (id, page_id, industry_key, order_number, customer_id, customer_name, customer_email, customer_phone, order_items, subtotal, tax_total, shipping_total, discount_total, total_amount, currency, shipping_address, billing_address, payment_method, shipping_method, order_status, tax_breakdown, coupon_codes, payment_status, custom_fields) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(orderId, cart.page_id, cart.industry_key || 'ecommerce_retail', orderNumber, customer_id || null, customer_name || '', customer_email, customer_phone || '', JSON.stringify(items), totals.subtotal, totals.taxTotal, totals.shipping, totals.discount, totals.total, 'INR', JSON.stringify(shipping_address || {}), JSON.stringify(billing_address || {}), payment_method || 'cod', shipping_method || '', 'pending', JSON.stringify(totals.taxBreakdown), JSON.stringify(couponCodes), 'pending', JSON.stringify({}));

    // Update product sales
    items.forEach(item => {
      if (item.product_id) {
        db.prepare('UPDATE ecommerce_products SET total_sales = total_sales + ?, total_revenue = total_revenue + ? WHERE id=?').run(item.quantity, round2(item.price * item.quantity), item.product_id);
        // Update stock
        db.prepare('UPDATE ecommerce_products SET stock_quantity = stock_quantity - ? WHERE id=?').run(item.quantity, item.product_id);
      }
    });

    // Create payment record
    const paymentId = U();
    db.prepare('INSERT INTO ecommerce_payments (id, order_id, gateway, amount, currency, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(paymentId, orderId, 'manual', totals.total, 'INR', payment_method || 'cod', 'pending');

    // Clear cart
    db.prepare("UPDATE ecommerce_carts SET cart_items='[]', subtotal=0, tax_total=0, shipping_total=0, discount_total=0, cart_total=0, applied_coupons='[]', status='completed', updated_at=datetime('now') WHERE id=?").run(cart.id);

    sendOrderConfirmation({ order_number: orderNumber, customer_email, total_amount: totals.total });
    res.json({ id: orderId, order_number: orderNumber, total: totals.total, currency: 'INR', status: 'pending' });
  });

  // PUBLIC: Clear cart
  app.delete('/api/ecommerce/cart', (req, res) => {
    const { cart_id } = req.query;
    if (!cart_id) return res.status(400).json({ error: 'cart_id required' });
    db.prepare("UPDATE ecommerce_carts SET cart_items='[]', subtotal=0, tax_total=0, shipping_total=0, discount_total=0, cart_total=0, applied_coupons='[]', updated_at=datetime('now') WHERE id=?").run(cart_id);
    res.json({ message: 'Cart cleared' });
  });

  // ================================================================
  //  ORDERS (10 routes)
  // ================================================================

  // ADMIN: List orders
  app.get('/api/ecommerce/orders', requireAuth, (req, res) => {
    const { page_id, status, from, to, customer_email, customer_id, limit, offset } = req.query;
    let sql = 'SELECT * FROM ecommerce_orders WHERE 1=1';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    if (status) { sql += ' AND order_status=?'; params.push(status); }
    if (customer_email) { sql += ' AND customer_email LIKE ?'; params.push(`%${customer_email}%`); }
    if (customer_id) { sql += ' AND customer_id=?'; params.push(customer_id); }
    if (from) { sql += ' AND created_at >= ?'; params.push(from); }
    if (to) { sql += ' AND created_at <= ?'; params.push(to); }
    sql += ' ORDER BY created_at DESC';
    const limitVal = parseInt(limit) || 50;
    const offsetVal = parseInt(offset) || 0;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);
    res.json({ orders: db.prepare(sql).all(...params), limit: limitVal, offset: offsetVal });
  });

  // PUBLIC: Get order by number
  app.get('/api/ecommerce/orders/:orderNumber', (req, res) => {
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE order_number=?').get(req.params.orderNumber);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const items = db.prepare('SELECT * FROM ecommerce_payments WHERE order_id=?').all(order.id);
    res.json({
      ...order,
      order_items: parseJsonField(order.order_items, '[]'),
      shipping_address: parseJsonField(order.shipping_address, '{}'),
      billing_address: parseJsonField(order.billing_address, '{}'),
      tax_breakdown: parseJsonField(order.tax_breakdown, '{}'),
      coupon_codes: parseJsonField(order.coupon_codes, '[]'),
      custom_fields: parseJsonField(order.custom_fields, '{}'),
      payments: items
    });
  });

  // PUBLIC: Create order directly
  app.post('/api/ecommerce/orders', (req, res) => {
    const { page_id, customer_id, customer_email, customer_name, customer_phone, items, shipping_address, billing_address, payment_method, shipping_method, coupon_codes } = req.body;
    if (!page_id || !customer_email || !items || !items.length) return res.status(400).json({ error: 'page_id, customer_email, items required' });

    const orderId = U();
    const orderNumber = generateOrderNumber(page_id);
    const taxRates = db.prepare('SELECT * FROM ecommerce_tax_rates WHERE status=\'active\'').all();
    const totals = calculateOrderTotals(items, 0, 0, taxRates);
    const now = new Date().toISOString();

    db.prepare(`INSERT INTO ecommerce_orders (id, page_id, industry_key, order_number, customer_id, customer_name, customer_email, customer_phone, order_items, subtotal, tax_total, shipping_total, discount_total, total_amount, currency, shipping_address, billing_address, payment_method, shipping_method, order_status, tax_breakdown, coupon_codes, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(orderId, page_id, 'ecommerce_retail', orderNumber, customer_id || null, customer_name || '', customer_email, customer_phone || '', JSON.stringify(items), totals.subtotal, totals.taxTotal, 0, 0, totals.total, 'INR', JSON.stringify(shipping_address || {}), JSON.stringify(billing_address || {}), payment_method || 'cod', shipping_method || '', 'pending', JSON.stringify(totals.taxBreakdown), JSON.stringify(coupon_codes || []), 'pending');

    // Create payment record
    db.prepare('INSERT INTO ecommerce_payments (id, order_id, gateway, amount, currency, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(U(), orderId, payment_method === 'stripe' ? 'stripe' : payment_method === 'razorpay' ? 'razorpay' : 'manual', totals.total, 'INR', payment_method || 'cod', 'pending');

    items.forEach(item => {
      if (item.product_id) {
        db.prepare('UPDATE ecommerce_products SET total_sales = total_sales + ?, total_revenue = total_revenue + ? WHERE id=?').run(item.quantity || 1, round2((item.price || 0) * (item.quantity || 1)), item.product_id);
      }
    });

    res.json({ id: orderId, order_number: orderNumber, total: totals.total, currency: 'INR', status: 'pending' });
  });

  // ADMIN: Update order status
  app.put('/api/ecommerce/orders/:id/status', requireAuth, (req, res) => {
    const { order_status, payment_status, internal_notes } = req.body;
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE id=?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const updates = [];
    const params = [];
    if (order_status) { updates.push('order_status=?'); params.push(order_status); }
    if (payment_status) { updates.push('payment_status=?'); params.push(payment_status); }
    if (internal_notes) { updates.push('internal_notes=?'); params.push(internal_notes); }
    if (payment_status === 'paid') { updates.push('payment_completed_at=datetime(\'now\')'); }
    if (order_status === 'shipped') { updates.push('shipped_at=datetime(\'now\')'); }
    if (order_status === 'delivered') { updates.push('delivered_at=datetime(\'now\')'); }
    updates.push('updated_at=datetime(\'now\')');
    params.push(req.params.id);
    db.prepare('UPDATE ecommerce_orders SET ' + updates.join(', ') + ' WHERE id=?').run(...params);
    logAudit(req.admin?.id || req.user?.id, 'order_status_update', `Order ${order.order_number} -> ${order_status || order.order_status}`);
    res.json({ message: 'Order updated' });
  });

  // PUBLIC: Cancel order
  app.post('/api/ecommerce/orders/:id/cancel', (req, res) => {
    const { reason } = req.body;
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE id=?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    if (order.order_status === 'shipped' || order.order_status === 'delivered') return res.status(400).json({ error: 'Cannot cancel shipped/delivered order. Please return instead.' });
    db.prepare("UPDATE ecommerce_orders SET order_status='cancelled', customer_notes=?, updated_at=datetime('now') WHERE id=?").run(reason || order.customer_notes, req.params.id);
    res.json({ message: 'Order cancelled' });
  });

  // PUBLIC: Request refund on order
  app.post('/api/ecommerce/orders/:id/refund', (req, res) => {
    const { amount, reason } = req.body;
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE id=?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const refundAmt = parseFloat(amount) || order.total_amount;
    db.prepare("UPDATE ecommerce_orders SET order_status='refunded', payment_status='refunded', total_amount=?, updated_at=datetime('now') WHERE id=?").run(round2(order.total_amount - refundAmt), req.params.id);
    // Update payment record
    db.prepare('UPDATE ecommerce_payments SET refund_amount=?, refund_reason=?, payment_status=\'refunded\' WHERE order_id=?').run(refundAmt, reason || '', req.params.id);
    res.json({ message: 'Refund processed', refund_amount: refundAmt, new_total: round2(order.total_amount - refundAmt) });
  });

  // PUBLIC: Get order tracking
  app.get('/api/ecommerce/orders/:id/tracking', (req, res) => {
    const order = db.prepare('SELECT order_number, tracking_number, tracking_url, estimated_delivery, order_status, shipped_at, delivered_at FROM ecommerce_orders WHERE id=?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const timeline = [
      { event: 'Order Placed', date: order.created_at || '', status: 'completed' },
      { event: 'Processing', date: order.order_status !== 'pending' ? order.created_at : null, status: order.order_status !== 'pending' ? 'completed' : 'pending' },
      { event: 'Shipped', date: order.shipped_at, status: order.shipped_at ? 'completed' : 'pending' },
      { event: 'Out for Delivery', date: null, status: order.shipped_at ? 'pending' : 'pending' },
      { event: 'Delivered', date: order.delivered_at, status: order.delivered_at ? 'completed' : 'pending' },
    ].filter(t => t.date !== null || t.status !== 'completed');
    res.json({ ...order, timeline, tracking_url: order.tracking_url || '', estimated_delivery: order.estimated_delivery || '' });
  });

  // ADMIN: Add order notes
  app.post('/api/ecommerce/orders/:id/notes', requireAuth, (req, res) => {
    const { note, note_type } = req.body;
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE id=?').get(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const existingNotes = order.internal_notes || '';
    const newNote = `[${new Date().toISOString()}] ${note_type || 'admin'}: ${note}`;
    db.prepare('UPDATE ecommerce_orders SET internal_notes=? WHERE id=?').run(existingNotes + '\n' + newNote, req.params.id);
    logAudit(req.admin?.id || req.user?.id, 'order_note', `Added note to order ${order.order_number}`);
    res.json({ message: 'Note added' });
  });

  // ================================================================
  //  PAYMENTS (8 routes)
  // ================================================================

  // PUBLIC: Initiate payment
  app.post('/api/ecommerce/payments/initiate', (req, res) => {
    const { order_id, gateway, payment_method, amount } = req.body;
    if (!order_id || !gateway) return res.status(400).json({ error: 'order_id and gateway required' });
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE id=?').get(order_id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const payAmt = parseFloat(amount) || order.total_amount;
    const paymentId = U();

    db.prepare('INSERT INTO ecommerce_payments (id, order_id, gateway, amount, currency, payment_method, payment_status) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(paymentId, order_id, gateway, payAmt, order.currency || 'INR', payment_method || '', 'initiated');

    // Gateway-specific initialization
    const gatewayData = {};
    if (gateway === 'razorpay') {
      gatewayData.order_id = `RP_${Date.now()}`;
      gatewayData.key = 'rzp_live_' + Math.random().toString(36).substring(2, 15);
    } else if (gateway === 'stripe') {
      gatewayData.session_id = `cs_${Math.random().toString(36).substring(2, 20)}`;
    } else if (gateway === 'payu') {
      gatewayData.txn_id = `PAYU${Date.now()}`;
      gatewayData.key = `PAYU_${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    } else if (gateway === 'cashfree') {
      gatewayData.order_id = `CF_${Date.now()}`;
      gatewayData.session_id = `session_${Math.random().toString(36).substring(2, 15)}`;
    } else if (gateway === 'paypal') {
      gatewayData.order_id = `PP_${Date.now()}`;
    }

    db.prepare('UPDATE ecommerce_payments SET gateway_order_id=? WHERE id=?').run(gatewayData.order_id || gatewayData.session_id || '', paymentId);
    res.json({ payment_id: paymentId, gateway, gateway_data: gatewayData, amount: payAmt, currency: order.currency || 'INR', status: 'initiated' });
  });

  // PUBLIC: Verify payment
  app.post('/api/ecommerce/payments/verify', (req, res) => {
    const { payment_id, gateway, gateway_payment_id, signature, status } = req.body;
    const payment = db.prepare('SELECT * FROM ecommerce_payments WHERE id=?').get(payment_id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    const payStatus = status === 'success' ? 'captured' : 'failed';
    db.prepare('UPDATE ecommerce_payments SET gateway_payment_id=?, gateway_signature=?, payment_status=?, captured_at=? WHERE id=?')
      .run(gateway_payment_id || '', signature || '', payStatus, new Date().toISOString(), payment_id);

    // Update order
    if (payStatus === 'captured') {
      db.prepare("UPDATE ecommerce_orders SET payment_status='paid', order_status='processing', payment_completed_at=datetime('now'), payment_gateway=? WHERE id=?").run(gateway, payment.order_id);
    }
    res.json({ verified: true, payment_status: payStatus });
  });

  // PUBLIC: Payment webhook handler
  app.post('/api/ecommerce/payments/webhook/:gateway', (req, res) => {
    const gateway = req.params.gateway;
    const { order_id, payment_id, status, amount } = req.body;
    const payment = db.prepare('SELECT * FROM ecommerce_payments WHERE gateway_order_id=? OR gateway_payment_id=?').get(order_id, payment_id);
    if (payment) {
      const payStatus = status === 'success' || status === 'captured' ? 'captured' : 'failed';
      db.prepare('UPDATE ecommerce_payments SET payment_status=?, webhook_payload=? WHERE id=?').run(payStatus, JSON.stringify(req.body), payment.id);
      if (payStatus === 'captured') {
        db.prepare("UPDATE ecommerce_orders SET payment_status='paid', order_status='processing', payment_completed_at=datetime('now') WHERE id=?").run(payment.order_id);
      }
    }
    res.json({ received: true });
  });

  // PUBLIC: Get payment by orderId
  app.get('/api/ecommerce/payments/:orderId', (req, res) => {
    const payments = db.prepare('SELECT * FROM ecommerce_payments WHERE order_id=? ORDER BY created_at DESC').all(req.params.orderId);
    res.json(payments);
  });

  // ADMIN: Process refund
  app.post('/api/ecommerce/payments/refund', requireAuth, (req, res) => {
    const { payment_id, amount, reason } = req.body;
    const payment = db.prepare('SELECT * FROM ecommerce_payments WHERE id=?').get(payment_id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    const refundAmt = parseFloat(amount) || payment.amount;
    db.prepare('UPDATE ecommerce_payments SET refund_amount=?, refund_reason=?, payment_status=\'refunded\' WHERE id=?').run(refundAmt, reason || '', payment_id);
    logAudit(req.admin?.id || req.user?.id, 'payment_refund', `Refunded ${refundAmt} for payment ${payment_id}`);
    res.json({ message: 'Refund processed', refund_amount: refundAmt });
  });

  // ADMIN: Capture payment
  app.post('/api/ecommerce/payments/capture', requireAuth, (req, res) => {
    const { payment_id, amount } = req.body;
    const payment = db.prepare('SELECT * FROM ecommerce_payments WHERE id=?').get(payment_id);
    if (!payment) return res.status(404).json({ error: 'Payment not found' });
    db.prepare('UPDATE ecommerce_payments SET payment_status=\'captured\', captured_at=datetime(\'now\'), amount=? WHERE id=?').run(parseFloat(amount) || payment.amount, payment_id);
    db.prepare("UPDATE ecommerce_orders SET payment_status='paid', order_status='processing' WHERE id=?").run(payment.order_id);
    logAudit(req.admin?.id || req.user?.id, 'payment_capture', `Captured payment ${payment_id}`);
    res.json({ message: 'Payment captured' });
  });

  // ================================================================
  //  SHIPPING (6 routes)
  // ================================================================

  // PUBLIC: Get shipping methods
  app.get('/api/ecommerce/shipping', (req, res) => {
    const methods = db.prepare("SELECT * FROM ecommerce_shipping_methods WHERE status='active' ORDER BY base_cost ASC").all();
    res.json(methods.map(m => ({ ...m, zones: parseJsonField(m.zones, '[]') })));
  });

  // PUBLIC: Calculate shipping quote
  app.get('/api/ecommerce/shipping/quote', (req, res) => {
    const { weight, cart_total, method_id } = req.query;
    const weightKg = parseFloat(weight) || 0;
    const cartTotal = parseFloat(cart_total) || 0;

    let method = null;
    if (method_id) {
      method = db.prepare('SELECT * FROM ecommerce_shipping_methods WHERE id=? AND status=\'active\'').get(method_id);
    }
    if (!method) {
      method = db.prepare('SELECT * FROM ecommerce_shipping_methods WHERE status=\'active\' AND min_weight_kg <= ? AND max_weight_kg >= ? ORDER BY base_cost ASC LIMIT 1').get(weightKg, weightKg);
    }
    if (!method) return res.status(404).json({ error: 'No shipping method available' });

    let cost = method.base_cost + (method.cost_per_kg * weightKg);
    if (method.free_shipping_threshold > 0 && cartTotal >= method.free_shipping_threshold) cost = 0;
    res.json({ method_id: method.id, method_name: method.method_name, carrier: method.carrier, cost: round2(cost), estimated_days: `${method.estimated_days_min}-${method.estimated_days_max}`, cod_available: !!method.cod_available, tracking_supported: !!method.tracking_supported });
  });

  // ADMIN: CRUD shipping methods
  app.post('/api/ecommerce/shipping', requireAuth, (req, res) => {
    const { method_name, carrier, description, base_cost, cost_per_kg, free_shipping_threshold, estimated_days_min, estimated_days_max, cod_available, international, zones } = req.body;
    if (!method_name) return res.status(400).json({ error: 'method_name required' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_shipping_methods (id, method_name, carrier, description, base_cost, cost_per_kg, free_shipping_threshold, estimated_days_min, estimated_days_max, cod_available, international, zones, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, method_name, carrier || '', description || '', parseFloat(base_cost) || 0, parseFloat(cost_per_kg) || 0, parseFloat(free_shipping_threshold) || 0, parseInt(estimated_days_min) || 3, parseInt(estimated_days_max) || 7, cod_available ? 1 : 1, international ? 1 : 0, JSON.stringify(zones || []), 'active');
    logAudit(req.admin?.id || req.user?.id, 'shipping_create', `Created shipping method "${method_name}"`);
    res.json({ id });
  });

  app.put('/api/ecommerce/shipping/:id', requireAuth, (req, res) => {
    const { method_name, base_cost, cost_per_kg, free_shipping_threshold, estimated_days_min, estimated_days_max, cod_available, status } = req.body;
    db.prepare('UPDATE ecommerce_shipping_methods SET method_name=?, base_cost=?, cost_per_kg=?, free_shipping_threshold=?, estimated_days_min=?, estimated_days_max=?, cod_available=?, status=? WHERE id=?')
      .run(method_name, parseFloat(base_cost) || 0, parseFloat(cost_per_kg) || 0, parseFloat(free_shipping_threshold) || 0, parseInt(estimated_days_min) || 3, parseInt(estimated_days_max) || 7, cod_available ? 1 : 0, status || 'active', req.params.id);
    res.json({ message: 'Updated' });
  });

  app.delete('/api/ecommerce/shipping/:id', requireAuth, (req, res) => {
    db.prepare('UPDATE ecommerce_shipping_methods SET status=\'inactive\' WHERE id=?').run(req.params.id);
    res.json({ message: 'Shipping method deactivated' });
  });

  // ================================================================
  //  TAX (4 routes)
  // ================================================================

  // PUBLIC: Get tax rates by location
  app.get('/api/ecommerce/tax-rates', (req, res) => {
    const { country, state, product_category } = req.query;
    let sql = 'SELECT * FROM ecommerce_tax_rates WHERE status=\'active\'';
    const params = [];
    if (country) { sql += ' AND country=?'; params.push(country); }
    if (state) { sql += ' AND (state=? OR state=\'\')'; params.push(state); }
    if (product_category) { sql += ' AND (product_category=? OR product_category=\'\')'; params.push(product_category); }
    sql += ' ORDER BY cgst_rate DESC, igst_rate DESC';
    res.json(db.prepare(sql).all(...params));
  });

  // PUBLIC: Calculate tax
  app.post('/api/ecommerce/tax/calculate', (req, res) => {
    const { subtotal, state, hsn_code, product_category } = req.body;
    const amount = parseFloat(subtotal) || 0;
    const result = calculateGST(amount, state || '', hsn_code || '');
    res.json({ subtotal: amount, ...result, state: state || 'interstate', hsn_code: hsn_code || '' });
  });

  // ADMIN: CRUD tax rates
  app.post('/api/ecommerce/tax-rates', requireAuth, (req, res) => {
    const { tax_name, country, state, tax_type, cgst_rate, sgst_rate, igst_rate, cess_rate, hsn_code, product_category } = req.body;
    if (!tax_name) return res.status(400).json({ error: 'tax_name required' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_tax_rates (id, tax_name, country, state, tax_type, cgst_rate, sgst_rate, igst_rate, cess_rate, hsn_code, product_category, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, tax_name, country || 'IN', state || '', tax_type || 'gst', parseFloat(cgst_rate) || 0, parseFloat(sgst_rate) || 0, parseFloat(igst_rate) || 0, parseFloat(cess_rate) || 0, hsn_code || '', product_category || '', 'active');
    res.json({ id });
  });

  app.put('/api/ecommerce/tax-rates/:id', requireAuth, (req, res) => {
    const { tax_name, cgst_rate, sgst_rate, igst_rate, cess_rate, status } = req.body;
    db.prepare('UPDATE ecommerce_tax_rates SET tax_name=?, cgst_rate=?, sgst_rate=?, igst_rate=?, cess_rate=?, status=? WHERE id=?')
      .run(tax_name, parseFloat(cgst_rate) || 0, parseFloat(sgst_rate) || 0, parseFloat(igst_rate) || 0, parseFloat(cess_rate) || 0, status || 'active', req.params.id);
    res.json({ message: 'Updated' });
  });

  // ================================================================
  //  COUPONS (6 routes)
  // ================================================================

  // PUBLIC: Validate coupon
  app.post('/api/ecommerce/coupons/validate', (req, res) => {
    const { coupon_code, customer_id, cart_total, product_ids, category_ids } = req.body;
    if (!coupon_code) return res.status(400).json({ error: 'coupon_code required' });
    const result = validateCoupon(coupon_code, customer_id, cart_total || 0, product_ids || [], category_ids || []);
    if (!result.valid) return res.status(400).json(result);
    res.json(result);
  });

  // ADMIN: CRUD coupons
  app.post('/api/ecommerce/coupons', requireAuth, (req, res) => {
    const { coupon_code, coupon_name, discount_type, discount_value, min_purchase, max_discount, usage_limit, per_customer_limit, valid_from, valid_until, applicable_products, applicable_categories, customer_segments } = req.body;
    if (!coupon_code) return res.status(400).json({ error: 'coupon_code required' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_coupons (id, coupon_code, coupon_name, discount_type, discount_value, min_purchase, max_discount, usage_limit, usage_count, per_customer_limit, valid_from, valid_until, applicable_products, applicable_categories, customer_segments, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, coupon_code, coupon_name || '', discount_type || 'percentage', parseFloat(discount_value) || 0, parseFloat(min_purchase) || 0, parseFloat(max_discount) || 0, parseInt(usage_limit) || 0, parseInt(per_customer_limit) || 1, valid_from || null, valid_until || null, JSON.stringify(applicable_products || []), JSON.stringify(applicable_categories || []), JSON.stringify(customer_segments || []), 'active');
    res.json({ id });
  });

  app.get('/api/ecommerce/coupons', (req, res) => {
    const { page_id } = req.query;
    let sql = 'SELECT * FROM ecommerce_coupons WHERE status=\'active\'';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    res.json(db.prepare(sql).all(...params));
  });

  app.put('/api/ecommerce/coupons/:id', requireAuth, (req, res) => {
    const { coupon_name, discount_type, discount_value, min_purchase, max_discount, usage_limit, status } = req.body;
    db.prepare('UPDATE ecommerce_coupons SET coupon_name=?, discount_type=?, discount_value=?, min_purchase=?, max_discount=?, usage_limit=?, status=? WHERE id=?')
      .run(coupon_name, discount_type, parseFloat(discount_value) || 0, parseFloat(min_purchase) || 0, parseFloat(max_discount) || 0, parseInt(usage_limit) || 0, status || 'active', req.params.id);
    res.json({ message: 'Updated' });
  });

  app.delete('/api/ecommerce/coupons/:id', requireAuth, (req, res) => {
    db.prepare('UPDATE ecommerce_coupons SET status=\'inactive\' WHERE id=?').run(req.params.id);
    res.json({ message: 'Coupon deactivated' });
  });

  // ================================================================
  //  RETURNS (8 routes)
  // ================================================================

  // PUBLIC: Create return request
  app.post('/api/ecommerce/returns', (req, res) => {
    const { order_id, customer_id, reason, description, return_items, images } = req.body;
    if (!order_id || !reason) return res.status(400).json({ error: 'order_id and reason required' });
    const order = db.prepare('SELECT * FROM ecommerce_orders WHERE id=?').get(order_id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    const returnNumber = `RET-${Date.now().toString(36).toUpperCase()}`;
    const id = U();
    db.prepare('INSERT INTO ecommerce_returns (id, order_id, return_number, customer_id, reason, description, status, refund_method, return_items, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, order_id, returnNumber, customer_id || null, reason, description || '', 'pending', 'original', JSON.stringify(return_items || []), JSON.stringify(images || []));
    res.json({ id, return_number: returnNumber });
  });

  // ADMIN: List returns
  app.get('/api/ecommerce/returns', requireAuth, (req, res) => {
    const { status, order_id } = req.query;
    let sql = 'SELECT * FROM ecommerce_returns WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status=?'; params.push(status); }
    if (order_id) { sql += ' AND order_id=?'; params.push(order_id); }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  // PUBLIC: Get return by id
  app.get('/api/ecommerce/returns/:id', (req, res) => {
    const ret = db.prepare('SELECT * FROM ecommerce_returns WHERE id=?').get(req.params.id);
    if (!ret) return res.status(404).json({ error: 'Return not found' });
    res.json({ ...ret, return_items: parseJsonField(ret.return_items, '[]'), images: parseJsonField(ret.images, '[]') });
  });

  // PUBLIC: Track return
  app.get('/api/ecommerce/returns/:id/tracking', (req, res) => {
    const ret = db.prepare('SELECT * FROM ecommerce_returns WHERE id=?').get(req.params.id);
    if (!ret) return res.status(404).json({ error: 'Return not found' });
    const timeline = [
      { event: 'Return Requested', date: ret.created_at, status: 'completed' },
      { event: 'Pickup Scheduled', date: ret.pickup_scheduled_at, status: ret.pickup_scheduled_at ? 'completed' : 'pending' },
      { event: 'Picked Up', date: ret.picked_up_at, status: ret.picked_up_at ? 'completed' : 'pending' },
      { event: 'Received', date: ret.received_at, status: ret.received_at ? 'completed' : 'pending' },
      { event: 'Inspected', date: ret.inspected_at, status: ret.inspected_at ? 'completed' : 'pending' },
      { event: 'Refunded', date: ret.refund_processed_at, status: ret.refund_processed_at ? 'completed' : 'pending' },
    ];
    res.json({ return_number: ret.return_number, status: ret.status, refund_amount: ret.refund_amount, refund_method: ret.refund_method, timeline });
  });

  // ADMIN: Approve return
  app.post('/api/ecommerce/returns/:id/approve', requireAuth, (req, res) => {
    const ret = db.prepare('SELECT * FROM ecommerce_returns WHERE id=?').get(req.params.id);
    if (!ret) return res.status(404).json({ error: 'Return not found' });
    db.prepare("UPDATE ecommerce_returns SET status='approved', admin_notes=?, updated_at=datetime('now') WHERE id=?").run(req.body.admin_notes || '', req.params.id);
    logAudit(req.admin?.id || req.user?.id, 'return_approve', `Approved return ${ret.return_number}`);
    res.json({ message: 'Return approved' });
  });

  // ADMIN: Reject return
  app.post('/api/ecommerce/returns/:id/reject', requireAuth, (req, res) => {
    const ret = db.prepare('SELECT * FROM ecommerce_returns WHERE id=?').get(req.params.id);
    if (!ret) return res.status(404).json({ error: 'Return not found' });
    db.prepare("UPDATE ecommerce_returns SET status='rejected', admin_notes=?, updated_at=datetime('now') WHERE id=?").run(req.body.admin_notes || 'Rejected', req.params.id);
    res.json({ message: 'Return rejected' });
  });

  // ADMIN: Process refund for return
  app.post('/api/ecommerce/returns/:id/refund', requireAuth, (req, res) => {
    const ret = db.prepare('SELECT * FROM ecommerce_returns WHERE id=?').get(req.params.id);
    if (!ret) return res.status(404).json({ error: 'Return not found' });
    const refundAmt = parseFloat(req.body.amount) || ret.refund_amount || 0;
    db.prepare("UPDATE ecommerce_returns SET status='refunded', refund_amount=?, refund_processed_at=datetime('now'), updated_at=datetime('now') WHERE id=?").run(refundAmt, req.params.id);
    // Update associated order
    if (ret.order_id) {
      const order = db.prepare('SELECT total_amount FROM ecommerce_orders WHERE id=?').get(ret.order_id);
      if (order) {
        db.prepare('UPDATE ecommerce_orders SET total_amount=? WHERE id=?').run(round2(order.total_amount - refundAmt), ret.order_id);
      }
    }
    logAudit(req.admin?.id || req.user?.id, 'return_refund', `Refunded ${refundAmt} for return ${ret.return_number}`);
    res.json({ message: 'Refund processed', refund_amount: refundAmt });
  });

  // ================================================================
  //  WISHLIST (4 routes)
  // ================================================================

  // PUBLIC: Get wishlist
  app.get('/api/ecommerce/wishlist', (req, res) => {
    const { customer_id, page_id } = req.query;
    let sql = 'SELECT w.*, p.product_name, p.base_price, p.sale_price, p.featured_image, p.status, p.stock_status FROM ecommerce_wishlist w LEFT JOIN ecommerce_products p ON w.product_id=p.id WHERE 1=1';
    const params = [];
    if (customer_id) { sql += ' AND w.customer_id=?'; params.push(customer_id); }
    if (page_id) { sql += ' AND p.page_id=?'; params.push(page_id); }
    sql += ' ORDER BY w.added_at DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({ ...r, featured_image: parseJsonField(r.featured_image, '').split(',')[0] })));
  });

  // PUBLIC: Add to wishlist
  app.post('/api/ecommerce/wishlist', (req, res) => {
    const { customer_id, product_id } = req.body;
    if (!customer_id || !product_id) return res.status(400).json({ error: 'customer_id and product_id required' });
    const existing = db.prepare('SELECT id FROM ecommerce_wishlist WHERE customer_id=? AND product_id=?').get(customer_id, product_id);
    if (existing) return res.status(400).json({ error: 'Already in wishlist' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_wishlist (id, customer_id, product_id) VALUES (?, ?, ?)').run(id, customer_id, product_id);
    res.json({ id });
  });

  // PUBLIC: Remove from wishlist
  app.delete('/api/ecommerce/wishlist/:id', (req, res) => {
    db.prepare('DELETE FROM ecommerce_wishlist WHERE id=?').run(req.params.id);
    res.json({ message: 'Removed from wishlist' });
  });

  // PUBLIC: Move wishlist item to cart
  app.post('/api/ecommerce/wishlist/move-to-cart', (req, res) => {
    const { wishlist_id, cart_id, quantity, page_id, session_id, customer_id } = req.body;
    const item = db.prepare('SELECT w.*, p.product_name, p.base_price FROM ecommerce_wishlist w LEFT JOIN ecommerce_products p ON w.product_id=p.id WHERE w.id=?').get(wishlist_id);
    if (!item) return res.status(404).json({ error: 'Wishlist item not found' });
    // Add to cart
    const price = item.base_price || 0;
    const qty = parseInt(quantity) || 1;
    const cartItem = { id: U(), product_id: item.product_id, product_name: item.product_name, sku: '', price, quantity: qty, variant_id: '', attributes: {}, image_url: '', line_total: round2(price * qty) };
    let cart = db.prepare('SELECT * FROM ecommerce_carts WHERE id=?').get(cart_id);
    if (!cart) {
      const newCartId = U();
      const items = [cartItem];
      db.prepare('INSERT INTO ecommerce_carts (id, page_id, customer_id, session_id, cart_items, subtotal, cart_total, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(newCartId, page_id, customer_id || null, session_id || null, JSON.stringify(items), round2(price * qty), round2(price * qty), 'active');
      db.prepare('DELETE FROM ecommerce_wishlist WHERE id=?').run(wishlist_id);
      res.json({ cart_id: newCartId, message: 'Moved to new cart' });
    } else {
      const items = parseJsonField(cart.cart_items, '[]');
      const existingIdx = items.findIndex(i => i.product_id === item.product_id);
      if (existingIdx >= 0) {
        items[existingIdx].quantity += qty;
        items[existingIdx].line_total = round2(items[existingIdx].price * items[existingIdx].quantity);
      } else {
        items.push(cartItem);
      }
      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      db.prepare('UPDATE ecommerce_carts SET cart_items=?, subtotal=?, cart_total=? WHERE id=?').run(JSON.stringify(items), round2(subtotal), round2(subtotal), cart.id);
      db.prepare('DELETE FROM ecommerce_wishlist WHERE id=?').run(wishlist_id);
      res.json({ cart_id: cart.id, message: 'Moved to cart' });
    }
  });

  // ================================================================
  //  REVIEWS (6 routes)
  // ================================================================

  // ADMIN: List all reviews
  app.get('/api/ecommerce/reviews', requireAuth, (req, res) => {
    const { product_id, status, page_id } = req.query;
    let sql = 'SELECT r.*, p.product_name FROM ecommerce_product_reviews r LEFT JOIN ecommerce_products p ON r.product_id=p.id WHERE 1=1';
    const params = [];
    if (product_id) { sql += ' AND r.product_id=?'; params.push(product_id); }
    if (status) { sql += ' AND r.status=?'; params.push(status); }
    if (page_id) { sql += ' AND p.page_id=?'; params.push(page_id); }
    sql += ' ORDER BY r.created_at DESC LIMIT 200';
    res.json(db.prepare(sql).all(...params));
  });

  // ADMIN: Approve/Moderate review
  app.put('/api/ecommerce/reviews/:id', requireAuth, (req, res) => {
    const { status } = req.body;
    if (!['pending', 'approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    db.prepare('UPDATE ecommerce_product_reviews SET status=? WHERE id=?').run(status, req.params.id);
    // Recalculate product rating
    const review = db.prepare('SELECT product_id FROM ecommerce_product_reviews WHERE id=?').get(req.params.id);
    if (review) {
      const avg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM ecommerce_product_reviews WHERE product_id=? AND status=\'approved\'').get(review.product_id);
      db.prepare('UPDATE ecommerce_products SET rating_average=?, review_count=? WHERE id=?').run(avg.avg || 0, avg.cnt || 0, review.product_id);
    }
    res.json({ message: 'Review updated' });
  });

  // PUBLIC: Vote review as helpful
  app.post('/api/ecommerce/reviews/:id/helpful', (req, res) => {
    db.prepare('UPDATE ecommerce_product_reviews SET helpful_count = helpful_count + 1 WHERE id=?').run(req.params.id);
    res.json({ message: 'Voted' });
  });

  // ADMIN: Delete review
  app.delete('/api/ecommerce/reviews/:id', requireAuth, (req, res) => {
    const review = db.prepare('SELECT product_id FROM ecommerce_product_reviews WHERE id=?').get(req.params.id);
    db.prepare('DELETE FROM ecommerce_product_reviews WHERE id=?').run(req.params.id);
    if (review) {
      const avg = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as cnt FROM ecommerce_product_reviews WHERE product_id=? AND status=\'approved\'').get(review.product_id);
      db.prepare('UPDATE ecommerce_products SET rating_average=?, review_count=? WHERE id=?').run(avg.avg || 0, avg.cnt || 0, review.product_id);
    }
    res.json({ message: 'Deleted' });
  });

  // ================================================================
  //  INVENTORY (4 routes)
  // ================================================================

  // ADMIN: Sync inventory with external system
  app.post('/api/ecommerce/inventory/sync', requireAuth, (req, res) => {
    const { product_id, external_system, external_id, stock_quantity } = req.body;
    if (!product_id || !external_system) return res.status(400).json({ error: 'product_id and external_system required' });
    const id = U();
    db.prepare('INSERT INTO ecommerce_inventory_sync (id, product_id, external_system, external_id, sync_status, last_synced_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, product_id, external_system, external_id || '', 'synced', new Date().toISOString());
    // Update stock
    db.prepare('UPDATE ecommerce_products SET stock_quantity=?, updated_at=datetime(\'now\') WHERE id=?').run(stock_quantity || 0, product_id);
    res.json({ id, synced: true });
  });

  // ADMIN: Get stock alerts (low stock)
  app.get('/api/ecommerce/inventory/alerts', requireAuth, (req, res) => {
    const { page_id } = req.query;
    let sql = 'SELECT id, product_name, sku, stock_quantity, low_stock_threshold, stock_status FROM ecommerce_products WHERE manage_stock=1 AND stock_quantity <= low_stock_threshold';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY stock_quantity ASC';
    res.json(db.prepare(sql).all(...params));
  });

  // ADMIN: Get inventory sync history
  app.get('/api/ecommerce/inventory/sync-history', requireAuth, (req, res) => {
    const { product_id, external_system } = req.query;
    let sql = 'SELECT * FROM ecommerce_inventory_sync WHERE 1=1';
    const params = [];
    if (product_id) { sql += ' AND product_id=?'; params.push(product_id); }
    if (external_system) { sql += ' AND external_system=?'; params.push(external_system); }
    sql += ' ORDER BY last_synced_at DESC LIMIT 100';
    res.json(db.prepare(sql).all(...params));
  });

  // ================================================================
  //  CUSTOMER ACCOUNTS
  // ================================================================

  // PUBLIC: Get customer orders
  app.get('/api/ecommerce/customer/orders', (req, res) => {
    const { customer_id, customer_email } = req.query;
    if (!customer_id && !customer_email) return res.status(400).json({ error: 'customer_id or customer_email required' });
    let sql = 'SELECT * FROM ecommerce_orders WHERE 1=1';
    const params = [];
    if (customer_id) { sql += ' AND customer_id=?'; params.push(customer_id); }
    if (customer_email) { sql += ' AND customer_email=?'; params.push(customer_email); }
    sql += ' ORDER BY created_at DESC LIMIT 50';
    const orders = db.prepare(sql).all(...params);
    res.json(orders.map(o => ({ ...o, order_items: parseJsonField(o.order_items, '[]'), shipping_address: parseJsonField(o.shipping_address, '{}'), billing_address: parseJsonField(o.billing_address, '{}'), tax_breakdown: parseJsonField(o.tax_breakdown, '{}'), coupon_codes: parseJsonField(o.coupon_codes, '[]') })));
  });

  // PUBLIC: Get customer wishlist
  app.get('/api/ecommerce/customer/wishlist', (req, res) => {
    const { customer_id } = req.query;
    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });
    const items = db.prepare('SELECT w.*, p.product_name, p.base_price, p.sale_price, p.featured_image, p.stock_status FROM ecommerce_wishlist w LEFT JOIN ecommerce_products p ON w.product_id=p.id WHERE w.customer_id=? ORDER BY w.added_at DESC').all(customer_id);
    res.json(items);
  });

  // ================================================================
  //  REPORTS
  // ================================================================

  // ADMIN: E-commerce summary
  app.get('/api/ecommerce/reports/summary', requireAuth, (req, res) => {
    const { page_id } = req.query;
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
    let where = "WHERE status IN ('completed','processing')";
    const params = [];
    if (page_id) { where += ' AND page_id=?'; params.push(page_id); }
    const totalRevenue = db.prepare(`SELECT SUM(total_amount) as v FROM ecommerce_orders ${where}`).get(...params).v || 0;
    const totalOrders = db.prepare(`SELECT COUNT(*) as c FROM ecommerce_orders ${where}`).get(...params).c || 0;
    const avgOrderValue = totalOrders > 0 ? round2(totalRevenue / totalOrders) : 0;
    const todayOrders = db.prepare(`SELECT COUNT(*) as c FROM ecommerce_orders WHERE date(created_at)=?`).get(today).c || 0;
    const pendingOrders = db.prepare(`SELECT COUNT(*) as c FROM ecommerce_orders WHERE order_status='pending'`).get().c || 0;
    res.json({ total_revenue: round2(totalRevenue), total_orders: totalOrders, avg_order_value: avgOrderValue, today_orders: todayOrders, pending_orders: pendingOrders });
  });

  // ADMIN: Best sellers
  app.get('/api/ecommerce/reports/best-sellers', requireAuth, (req, res) => {
    const { page_id, limit } = req.query;
    const sql = `SELECT p.id, p.product_name, p.sku, p.featured_image, p.base_price, SUM(CAST(json_each.value AS INTEGER)) as total_sold FROM ecommerce_orders o JOIN json_each(o.order_items) ON 1=1 LEFT JOIN ecommerce_products p ON json_each.value->>'product_id' = p.id WHERE o.order_status IN ('completed','processing') ${page_id ? "AND o.page_id=?" : ""} GROUP BY p.id ORDER BY total_sold DESC LIMIT ?`;
    const params = page_id ? [page_id, parseInt(limit) || 10] : [parseInt(limit) || 10];
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({ ...r, featured_image: parseJsonField(r.featured_image, '[]')[0] || '' })));
  });

  // ADMIN: Revenue by category
  app.get('/api/ecommerce/reports/category-revenue', requireAuth, (req, res) => {
    const { page_id, from, to } = req.query;
    const sql = `SELECT c.category_name, SUM(CAST(oi.line_total AS REAL)) as revenue, COUNT(DISTINCT o.id) as orders FROM ecommerce_orders o JOIN json_each(o.order_items) oi ON 1=1 LEFT JOIN ecommerce_products p ON oi.value->>'product_id' = p.id LEFT JOIN ecommerce_categories c ON p.category_id = c.id WHERE o.order_status IN ('completed','processing') ${page_id ? 'AND o.page_id=?' : ''} ${from ? 'AND date(o.created_at)>=?' : ''} ${to ? 'AND date(o.created_at)<=?' : ''} GROUP BY c.id ORDER BY revenue DESC LIMIT 20`;
    const params = [];
    if (page_id) params.push(page_id);
    if (from) params.push(from);
    if (to) params.push(to);
    res.json(db.prepare(sql).all(...params));
  });

  // ADMIN: Payment gateway report
  app.get('/api/ecommerce/reports/payments', requireAuth, (req, res) => {
    const { from, to } = req.query;
    let sql = `SELECT gateway, payment_status, COUNT(*) as count, SUM(amount) as total FROM ecommerce_payments WHERE 1=1`;
    const params = [];
    if (from) { sql += ' AND date(created_at)>=?'; params.push(from); }
    if (to) { sql += ' AND date(created_at)<=?'; params.push(to); }
    sql += ' GROUP BY gateway, payment_status ORDER BY total DESC';
    res.json(db.prepare(sql).all(...params));
  });

  // ADMIN: Inventory report
  app.get('/api/ecommerce/reports/inventory', requireAuth, (req, res) => {
    const { page_id, low_stock } = req.query;
    let sql = 'SELECT id, product_name, sku, stock_quantity, low_stock_threshold, stock_status, base_price FROM ecommerce_products WHERE 1=1';
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    if (low_stock) { sql += ' AND stock_quantity <= low_stock_threshold'; }
    sql += ' ORDER BY stock_quantity ASC LIMIT 100';
    res.json(db.prepare(sql).all(...params));
  });

  console.log('[EcommerceFullSuite] Patch loaded — 11 tables, 80+ routes active');
}

// ════════════════════════════════════════════════════════════════
//  EXPORTS
// ════════════════════════════════════════════════════════════════

module.exports = { schema, seed, init };
