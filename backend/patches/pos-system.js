// ============================================================
//  BOOKME BACKEND – POS (Point of Sale) System
//  Patch loaded by server.js from backend/patches/
//  Variables in scope: app, db, uuidv4, auth, audit, sendEmail,
//                     sendWhatsApp, broadcast
// ============================================================

// ============================================================
//  SCHEMA
// ============================================================

const POS_SCHEMA = `
-- POS Terminals / registers
CREATE TABLE IF NOT EXISTS pos_terminals (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  terminal_id TEXT UNIQUE,
  type TEXT DEFAULT 'full',
  location_id TEXT,
  warehouse_id TEXT,
  assigned_to TEXT,
  settings TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  last_used_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- POS Cashier sessions (shifts)
CREATE TABLE IF NOT EXISTS pos_sessions (
  id TEXT PRIMARY KEY,
  terminal_id TEXT NOT NULL,
  page_id TEXT,
  cashier_id TEXT,
  opened_at TEXT DEFAULT (datetime('now')),
  closed_at TEXT,
  opening_cash REAL DEFAULT 0,
  closing_cash REAL DEFAULT 0,
  cash_difference REAL DEFAULT 0,
  total_sales REAL DEFAULT 0,
  total_transactions INTEGER DEFAULT 0,
  total_refunds REAL DEFAULT 0,
  total_tax REAL DEFAULT 0,
  total_discount REAL DEFAULT 0,
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'open',
  created_at TEXT DEFAULT (datetime('now'))
);

-- POS Transactions (sales, refunds, layaways)
CREATE TABLE IF NOT EXISTS pos_transactions (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  terminal_id TEXT,
  page_id TEXT,
  transaction_number TEXT UNIQUE,
  type TEXT DEFAULT 'sale',
  status TEXT DEFAULT 'completed',
  customer_id TEXT,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  subtotal REAL DEFAULT 0,
  tax REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  discount_type TEXT DEFAULT 'fixed',
  discount_code TEXT,
  tip REAL DEFAULT 0,
  shipping REAL DEFAULT 0,
  total REAL DEFAULT 0,
  amount_paid REAL DEFAULT 0,
  change_due REAL DEFAULT 0,
  payment_method TEXT DEFAULT 'cash',
  payment_status TEXT DEFAULT 'paid',
  gateway_ref TEXT,
  gateway_data TEXT DEFAULT '{}',
  items TEXT DEFAULT '[]',
  notes TEXT DEFAULT '',
  metadata TEXT DEFAULT '{}',
  voided_at TEXT,
  voided_by TEXT,
  void_reason TEXT,
  parent_transaction_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- POS Payments (multi-payment per transaction)
CREATE TABLE IF NOT EXISTS pos_payments (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  method TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT DEFAULT 'USD',
  gateway_ref TEXT,
  gateway_data TEXT DEFAULT '{}',
  status TEXT DEFAULT 'completed',
  processed_at TEXT DEFAULT (datetime('now'))
);

-- POS Products (quick-access catalog)
CREATE TABLE IF NOT EXISTS pos_products (
  id TEXT PRIMARY KEY,
  item_id TEXT,
  page_id TEXT,
  name TEXT NOT NULL,
  sku TEXT,
  barcode TEXT,
  price REAL NOT NULL,
  compare_price REAL,
  cost_price REAL DEFAULT 0,
  tax_rate REAL DEFAULT 0,
  category TEXT,
  image TEXT,
  color TEXT,
  modifiers TEXT DEFAULT '[]',
  combos TEXT DEFAULT '[]',
  is_favorite INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1
);

-- POS Discounts / coupons
CREATE TABLE IF NOT EXISTS pos_discounts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  code TEXT UNIQUE,
  name TEXT NOT NULL,
  type TEXT DEFAULT 'percentage',
  value REAL NOT NULL,
  min_amount REAL DEFAULT 0,
  max_discount REAL,
  applies_to TEXT DEFAULT 'all',
  applicable_items TEXT DEFAULT '[]',
  applicable_categories TEXT DEFAULT '[]',
  usage_limit INTEGER,
  used_count INTEGER DEFAULT 0,
  per_customer_limit INTEGER DEFAULT 1,
  customer_groups TEXT DEFAULT '[]',
  valid_from TEXT DEFAULT (datetime('now')),
  valid_until TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- POS Tax rules
CREATE TABLE IF NOT EXISTS pos_tax_rules (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  rate REAL NOT NULL,
  type TEXT DEFAULT 'percentage',
  applies_to TEXT DEFAULT 'all',
  applicable_items TEXT DEFAULT '[]',
  applicable_categories TEXT DEFAULT '[]',
  compound INTEGER DEFAULT 0,
  priority INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Tables / Orders for restaurant POS
CREATE TABLE IF NOT EXISTS pos_tables (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  table_number TEXT,
  capacity INTEGER DEFAULT 4,
  zone TEXT,
  status TEXT DEFAULT 'available',
  current_order_id TEXT,
  assigned_to TEXT,
  settings TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Kitchen / bar orders
CREATE TABLE IF NOT EXISTS pos_kitchen_orders (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  table_id TEXT,
  order_type TEXT DEFAULT 'dine_in',
  status TEXT DEFAULT 'pending',
  priority TEXT DEFAULT 'normal',
  course_timings TEXT DEFAULT '{}',
  items TEXT DEFAULT '[]',
  notes TEXT DEFAULT '',
  started_at TEXT,
  completed_at TEXT,
  served_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Hold / layaway items
CREATE TABLE IF NOT EXISTS pos_holds (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  page_id TEXT,
  customer_id TEXT,
  customer_name TEXT,
  customer_phone TEXT,
  items TEXT DEFAULT '[]',
  subtotal REAL DEFAULT 0,
  deposit_paid REAL DEFAULT 0,
  hold_expires_at TEXT,
  status TEXT DEFAULT 'active',
  converted_to_sale TEXT,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

-- Gift card management
CREATE TABLE IF NOT EXISTS pos_gift_cards (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  code TEXT UNIQUE NOT NULL,
  initial_balance REAL NOT NULL,
  current_balance REAL NOT NULL,
  customer_id TEXT,
  customer_name TEXT,
  purchased_at TEXT DEFAULT (datetime('now')),
  expires_at TEXT,
  status TEXT DEFAULT 'active'
);

-- Gift card transactions
CREATE TABLE IF NOT EXISTS pos_gift_card_transactions (
  id TEXT PRIMARY KEY,
  gift_card_id TEXT NOT NULL,
  transaction_id TEXT,
  type TEXT NOT NULL,
  amount REAL NOT NULL,
  balance_after REAL NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Cash drawer management
CREATE TABLE IF NOT EXISTS pos_cash_drawers (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  action TEXT NOT NULL,
  amount REAL NOT NULL,
  reason TEXT,
  operator TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Return / exchange management
CREATE TABLE IF NOT EXISTS pos_returns (
  id TEXT PRIMARY KEY,
  original_transaction_id TEXT NOT NULL,
  return_number TEXT UNIQUE,
  customer_id TEXT,
  customer_name TEXT,
  reason TEXT,
  refund_method TEXT DEFAULT 'original',
  refund_amount REAL DEFAULT 0,
  store_credit REAL DEFAULT 0,
  items TEXT DEFAULT '[]',
  status TEXT DEFAULT 'processed',
  processed_by TEXT,
  processed_at TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);

-- POS device / printer configuration
CREATE TABLE IF NOT EXISTS pos_devices (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  terminal_id TEXT,
  device_type TEXT NOT NULL,
  name TEXT NOT NULL,
  connection_type TEXT DEFAULT 'usb',
  ip_address TEXT,
  port TEXT,
  driver TEXT,
  settings TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pos_terminals_page ON pos_terminals(page_id);
CREATE INDEX IF NOT EXISTS idx_pos_sessions_terminal ON pos_sessions(terminal_id);
CREATE INDEX IF NOT EXISTS idx_pos_sessions_status ON pos_sessions(status);
CREATE INDEX IF NOT EXISTS idx_pos_transactions_session ON pos_transactions(session_id);
CREATE INDEX IF NOT EXISTS idx_pos_transactions_page ON pos_transactions(page_id);
CREATE INDEX IF NOT EXISTS idx_pos_transactions_number ON pos_transactions(transaction_number);
CREATE INDEX IF NOT EXISTS idx_pos_payments_txn ON pos_payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_products_page ON pos_products(page_id);
CREATE INDEX IF NOT EXISTS idx_pos_products_category ON pos_products(category);
CREATE INDEX IF NOT EXISTS idx_pos_discounts_code ON pos_discounts(code);
CREATE INDEX IF NOT EXISTS idx_pos_tax_rules_page ON pos_tax_rules(page_id);
CREATE INDEX IF NOT EXISTS idx_pos_tables_page ON pos_tables(page_id);
CREATE INDEX IF NOT EXISTS idx_pos_kitchen_orders_txn ON pos_kitchen_orders(transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_holds_page ON pos_holds(page_id);
CREATE INDEX IF NOT EXISTS idx_pos_gift_cards_code ON pos_gift_cards(code);
CREATE INDEX IF NOT EXISTS idx_pos_gift_card_txn ON pos_gift_card_transactions(gift_card_id);
CREATE INDEX IF NOT EXISTS idx_pos_returns_original ON pos_returns(original_transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_devices_page ON pos_devices(page_id);
`;

// ============================================================
//  SEED
// ============================================================

function generateId() {
  return uuidv4 ? uuidv4() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

async function seed(db) {
  // ── Terminals ─────────────────────────────────────────────
  const terminals = [
    { name: 'Register 1', terminal_id: 'REG-001', type: 'full', location: 'Main Floor' },
    { name: 'Register 2', terminal_id: 'REG-002', type: 'full', location: 'Main Floor' },
    { name: 'Mobile Terminal', terminal_id: 'MOB-001', type: 'mobile', location: 'Pop-up Area' },
  ];

  const insTerm = db.prepare(
    'INSERT OR IGNORE INTO pos_terminals (id, name, terminal_id, type, settings, active) VALUES (?, ?, ?, ?, ?, 1)'
  );
  terminals.forEach(t => {
    insTerm.run(generateId(), t.name, t.terminal_id, t.type, JSON.stringify({ location: t.location }));
  });

  // ── Tax Rules ─────────────────────────────────────────────
  const taxRules = [
    { name: 'Standard Sales Tax', rate: 8.5, applies_to: 'all', priority: 1 },
    { name: 'Reduced Rate', rate: 4.0, applies_to: 'all', priority: 2 },
    { name: 'Exempt - Resale', rate: 0, applies_to: 'all', priority: 3 },
    { name: 'Food Tax', rate: 2.0, applies_to: 'categories', applicable_categories: JSON.stringify(['Food', 'Beverages']), priority: 4 },
    { name: 'Luxury Tax', rate: 10.0, applies_to: 'categories', applicable_categories: JSON.stringify(['Electronics', 'Jewelry']), priority: 5 },
  ];

  const insTax = db.prepare(
    'INSERT OR IGNORE INTO pos_tax_rules (id, name, rate, applies_to, applicable_categories, priority, active) VALUES (?, ?, ?, ?, ?, ?, 1)'
  );
  taxRules.forEach(t => {
    insTax.run(generateId(), t.name, t.rate, t.applies_to, t.applicable_categories || '[]', t.priority);
  });

  // ── Discounts ─────────────────────────────────────────────
  const discounts = [
    { code: 'WELCOME10', name: 'Welcome Discount', type: 'percentage', value: 10, min_amount: 20 },
    { code: 'SAVE20', name: 'Save $20', type: 'fixed', value: 20, min_amount: 100 },
    { code: 'VIP25', name: 'VIP 25% Off', type: 'percentage', value: 25, min_amount: 50, usage_limit: 100 },
  ];

  const insDisc = db.prepare(
    'INSERT OR IGNORE INTO pos_discounts (id, code, name, type, value, min_amount, usage_limit) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  discounts.forEach(d => {
    insDisc.run(generateId(), d.code, d.name, d.type, d.value, d.min_amount, d.usage_limit || null);
  });

  // ── Products (50 items) ───────────────────────────────────
  const productTemplates = [
    // Food & Beverages (15)
    { name: 'Espresso', price: 3.50, category: 'Beverages', barcode: '100001', sku: 'BEV-001' },
    { name: 'Americano', price: 4.00, category: 'Beverages', barcode: '100002', sku: 'BEV-002' },
    { name: 'Cappuccino', price: 4.50, category: 'Beverages', barcode: '100003', sku: 'BEV-003' },
    { name: 'Latte', price: 5.00, category: 'Beverages', barcode: '100004', sku: 'BEV-004' },
    { name: 'Mocha', price: 5.50, category: 'Beverages', barcode: '100005', sku: 'BEV-005' },
    { name: 'Iced Tea', price: 3.00, category: 'Beverages', barcode: '100006', sku: 'BEV-006' },
    { name: 'Fresh Lemonade', price: 4.00, category: 'Beverages', barcode: '100007', sku: 'BEV-007' },
    { name: 'Smoothie', price: 6.50, category: 'Beverages', barcode: '100008', sku: 'BEV-008' },
    { name: 'Hot Chocolate', price: 4.00, category: 'Beverages', barcode: '100009', sku: 'BEV-009' },
    { name: 'Green Tea', price: 3.00, category: 'Beverages', barcode: '100010', sku: 'BEV-010' },
    { name: 'Croissant', price: 3.00, category: 'Food', barcode: '100011', sku: 'FOD-001' },
    { name: 'Bagel', price: 2.50, category: 'Food', barcode: '100012', sku: 'FOD-002' },
    { name: 'Sandwich', price: 7.50, category: 'Food', barcode: '100013', sku: 'FOD-003' },
    { name: 'Caesar Salad', price: 9.00, category: 'Food', barcode: '100014', sku: 'FOD-004' },
    { name: 'Pasta Bowl', price: 12.00, category: 'Food', barcode: '100015', sku: 'FOD-005' },
    // Clothing & Apparel (10)
    { name: 'T-Shirt Basic', price: 19.99, category: 'Clothing', barcode: '100016', sku: 'CLO-001' },
    { name: 'Polo Shirt', price: 34.99, category: 'Clothing', barcode: '100017', sku: 'CLO-002' },
    { name: 'Denim Jeans', price: 59.99, category: 'Clothing', barcode: '100018', sku: 'CLO-003' },
    { name: 'Hoodie', price: 44.99, category: 'Clothing', barcode: '100019', sku: 'CLO-004' },
    { name: 'Sneakers', price: 89.99, category: 'Clothing', barcode: '100020', sku: 'CLO-005' },
    { name: 'Socks Pack', price: 12.99, category: 'Clothing', barcode: '100021', sku: 'CLO-006' },
    { name: 'Baseball Cap', price: 24.99, category: 'Clothing', barcode: '100022', sku: 'CLO-007' },
    { name: 'Winter Jacket', price: 129.99, category: 'Clothing', barcode: '100023', sku: 'CLO-008' },
    { name: 'Yoga Pants', price: 39.99, category: 'Clothing', barcode: '100024', sku: 'CLO-009' },
    { name: 'Dress Shirt', price: 49.99, category: 'Clothing', barcode: '100025', sku: 'CLO-010' },
    // Electronics (10)
    { name: 'USB Cable', price: 9.99, category: 'Electronics', barcode: '100026', sku: 'ELE-001' },
    { name: 'Phone Charger', price: 19.99, category: 'Electronics', barcode: '100027', sku: 'ELE-002' },
    { name: 'Wireless Mouse', price: 29.99, category: 'Electronics', barcode: '100028', sku: 'ELE-003' },
    { name: 'Keyboard', price: 49.99, category: 'Electronics', barcode: '100029', sku: 'ELE-004' },
    { name: 'Webcam HD', price: 79.99, category: 'Electronics', barcode: '100030', sku: 'ELE-005' },
    { name: 'Headphones', price: 99.99, category: 'Electronics', barcode: '100031', sku: 'ELE-006' },
    { name: 'Portable Speaker', price: 59.99, category: 'Electronics', barcode: '100032', sku: 'ELE-007' },
    { name: 'Power Bank', price: 34.99, category: 'Electronics', barcode: '100033', sku: 'ELE-008' },
    { name: 'Memory Card 64GB', price: 24.99, category: 'Electronics', barcode: '100034', sku: 'ELE-009' },
    { name: 'HDMI Cable', price: 14.99, category: 'Electronics', barcode: '100035', sku: 'ELE-010' },
    // Home & Garden (8)
    { name: 'Candle Set', price: 22.99, category: 'Home', barcode: '100036', sku: 'HOM-001' },
    { name: 'Throw Pillow', price: 18.99, category: 'Home', barcode: '100037', sku: 'HOM-002' },
    { name: 'Picture Frame', price: 15.99, category: 'Home', barcode: '100038', sku: 'HOM-003' },
    { name: 'Plant Pot', price: 12.99, category: 'Garden', barcode: '100039', sku: 'GAR-001' },
    { name: 'Garden Hose', price: 29.99, category: 'Garden', barcode: '100040', sku: 'GAR-002' },
    { name: 'LED Bulb Pack', price: 14.99, category: 'Home', barcode: '100041', sku: 'HOM-004' },
    { name: 'Bath Towel Set', price: 34.99, category: 'Home', barcode: '100042', sku: 'HOM-005' },
    { name: 'Door Mat', price: 19.99, category: 'Home', barcode: '100043', sku: 'HOM-006' },
    // Wellness & Beauty (7)
    { name: 'Face Cream', price: 24.99, category: 'Beauty', barcode: '100044', sku: 'BEA-001' },
    { name: 'Lip Balm', price: 5.99, category: 'Beauty', barcode: '100045', sku: 'BEA-002' },
    { name: 'Hand Lotion', price: 12.99, category: 'Beauty', barcode: '100046', sku: 'BEA-003' },
    { name: 'Sunscreen SPF50', price: 18.99, category: 'Beauty', barcode: '100047', sku: 'BEA-004' },
    { name: 'Yoga Mat', price: 39.99, category: 'Wellness', barcode: '100048', sku: 'WEL-001' },
    { name: 'Resistance Band', price: 14.99, category: 'Wellness', barcode: '100049', sku: 'WEL-002' },
    { name: 'Water Bottle', price: 19.99, category: 'Wellness', barcode: '100050', sku: 'WEL-003' },
  ];

  const insProd = db.prepare(
    'INSERT OR IGNORE INTO pos_products (id, name, sku, barcode, price, category, modifiers, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)'
  );
  productTemplates.forEach((p, i) => {
    insProd.run(
      generateId(),
      p.name,
      p.sku,
      p.barcode,
      p.price,
      p.category,
      JSON.stringify([])
    );
  });

  // ── Restaurant Tables (12) ────────────────────────────────
  const tableNames = [
    'Table 1', 'Table 2', 'Table 3', 'Table 4', 'Table 5', 'Table 6',
    'Table 7', 'Table 8', 'Table 9', 'Table 10', 'Table 11', 'Table 12'
  ];
  const zones = ['Main', 'Patio', 'Bar', 'Private'];
  const insTable = db.prepare(
    'INSERT OR IGNORE INTO pos_tables (id, name, table_number, capacity, zone, status) VALUES (?, ?, ?, ?, ?, ?)'
  );
  tableNames.forEach((name, i) => {
    insTable.run(
      generateId(),
      name,
      String(i + 1),
      (i % 3) + 2,
      zones[i % zones.length],
      'available'
    );
  });
}

// ============================================================
//  HELPERS
// ============================================================

function generateTransactionNumber(db) {
  const year = new Date().getFullYear();
  const row = db.prepare(
    'SELECT COUNT(*) as cnt FROM pos_transactions WHERE transaction_number LIKE ?'
  ).get(`POS-${year}-%`);
  const seq = String((row.cnt || 0) + 1).padStart(6, '0');
  return `POS-${year}-${seq}`;
}

function validateStock(db, items) {
  const errors = [];
  for (const item of items) {
    if (item.item_id) {
      const stockRow = db.prepare(
        'SELECT quantity_on_hand, quantity_available FROM stock_levels WHERE item_id = ? LIMIT 1'
      ).get(item.item_id);
      if (!stockRow) {
        errors.push({ sku: item.sku, name: item.name, available: 0, requested: item.quantity });
      } else if (stockRow.quantity_available < item.quantity) {
        errors.push({ sku: item.sku, name: item.name, available: stockRow.quantity_available, requested: item.quantity });
      }
    }
  }
  return errors;
}

function applyStockMovement(db, transaction, movementType) {
  const stmt = db.prepare(
    'INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, reference_type, reference_id, quantity, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );
  const updStock = db.prepare(
    'UPDATE stock_levels SET quantity_on_hand = quantity_on_hand + ?, quantity_available = quantity_available + ?, updated_at = datetime("now") WHERE item_id = ?'
  );
  const insStock = db.prepare(
    'INSERT OR IGNORE INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available) VALUES (?, ?, ?, ?, ?)'
  );

  const items = JSON.parse(transaction.items || '[]');
  const qtySign = movementType === 'sale' || movementType === 'refund' ? -1 : 1;

  for (const item of items) {
    if (!item.item_id) continue;
    const moveId = generateId();
    const qty = qtySign * item.quantity;
    stmt.run(moveId, item.item_id, '', movementType, 'pos_transaction', transaction.id, qty, `POS ${movementType}`);
    const count = updStock.run(qty, qty, item.item_id).changes;
    if (count === 0) {
      insStock.run(generateId(), item.item_id, '', qty, qty);
    }
  }
}

function closeSessionWithReconciliation(db, session, closingCash) {
  const openingCash = parseFloat(session.opening_cash || 0);
  const totalSales = parseFloat(session.total_sales || 0);
  const totalRefunds = parseFloat(session.total_refunds || 0);
  const expectedCash = openingCash + totalSales - totalRefunds;
  const difference = parseFloat(closingCash) - expectedCash;

  db.prepare(
    'UPDATE pos_sessions SET closing_cash = ?, cash_difference = ?, status = "closed", closed_at = datetime("now") WHERE id = ?'
  ).run(closingCash, difference, session.id);

  return { expectedCash, difference };
}

function syncTerminalProducts(db, terminalId) {
  const terminal = db.prepare('SELECT * FROM pos_terminals WHERE id = ?').get(terminalId);
  if (!terminal) return 0;
  // In a real implementation, this would sync products from the main catalog
  // to the terminal's local cache. For now we just update the last_used_at.
  db.prepare('UPDATE pos_terminals SET last_used_at = datetime("now") WHERE id = ?').run(terminalId);
  return 1;
}

function calculateDiscount(db, discount, cart) {
  if (!discount) return 0;

  const subtotal = cart.reduce((sum, i) => sum + (i.unit_price * i.quantity), 0);

  // Check minimum amount
  if (subtotal < discount.min_amount) {
    return { valid: false, amount: 0, message: `Minimum order amount is $${discount.min_amount.toFixed(2)}` };
  }

  let discountAmount = 0;
  if (discount.type === 'percentage') {
    discountAmount = subtotal * (discount.value / 100);
  } else {
    discountAmount = discount.value;
  }

  // Check max discount cap
  if (discount.max_discount && discountAmount > discount.max_discount) {
    discountAmount = discount.max_discount;
  }

  // Check usage limit
  if (discount.usage_limit && discount.used_count >= discount.usage_limit) {
    return { valid: false, amount: 0, message: 'Discount code has reached its usage limit' };
  }

  return { valid: true, amount: Math.round(discountAmount * 100) / 100 };
}

function calculateCartTotals(db, items, taxRules, discounts) {
  let subtotal = 0;
  let totalTax = 0;

  // Sort tax rules by priority (lowest first for compounding)
  const sortedRules = (taxRules || []).sort((a, b) => a.priority - b.priority);

  // Calculate subtotal per item and per-taxable-base
  let taxableBases = {}; // ruleId -> base amount

  for (const item of items) {
    const lineSubtotal = item.unit_price * item.quantity - (item.discount || 0);
    subtotal += lineSubtotal;

    // Apply taxes
    for (const rule of sortedRules) {
      const applies = rule.applies_to === 'all' ||
        (rule.applicable_items && rule.applicable_items.includes(item.pos_product_id)) ||
        (rule.applicable_categories && rule.applicable_categories.includes(item.category || ''));
      if (!applies) continue;

      if (!taxableBases[rule.id]) taxableBases[rule.id] = 0;
      const base = rule.compound ? (lineSubtotal + taxableBases[rule.id]) : lineSubtotal;
      const tax = base * (rule.rate / 100);
      totalTax += tax;
      taxableBases[rule.id] = (taxableBases[rule.id] || 0) + tax;
    }
  }

  // Apply discounts
  let totalDiscount = 0;
  const discountResults = [];
  if (discounts && discounts.length > 0) {
    for (const disc of discounts) {
      const result = calculateDiscount(db, disc, items);
      discountResults.push(result);
      if (result.valid) {
        totalDiscount += result.amount;
      }
    }
  }

  totalDiscount = Math.round(totalDiscount * 100) / 100;
  totalTax = Math.round(totalTax * 100) / 100;

  const total = Math.max(0, subtotal + totalTax - totalDiscount);

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    tax: totalTax,
    discount: totalDiscount,
    total: Math.round(total * 100) / 100,
    discountResults
  };
}

function requirePosAuth(requiredRoles) {
  const roles = requiredRoles || ['admin', 'manager', 'cashier'];
  return function(req, res, next) {
    const header = req.headers.authorization;
    if (!header) return res.status(401).json({ error: 'Unauthorized' });
    try {
      const decoded = jwt.verify(header.replace('Bearer ', ''), JWT_SECRET);
      if (!roles.includes(decoded.role)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      req.user = decoded;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid token' });
    }
  };
}

function getPageId(req) {
  return req.body.page_id || req.query.page_id || req.user?.page_id || '';
}

// ============================================================
//  INIT
// ============================================================

function init(app, db, auth, audit, uuidv4) {
  const idGen = () => generateId();
  const posAuth = requirePosAuth;
  const anyAuth = posAuth(['admin', 'manager', 'cashier']);
  const adminAuth = posAuth(['admin', 'manager']);

  // ── Helper: get page_id from request ─────────────────────
  function resolvePageId(req) {
    return req.body.page_id || req.query.page_id || req.user?.page_id || '';
  }

  // ── Helper: parse JSON safely ────────────────────────────
  function safeParse(str, fallback) {
    try { return JSON.parse(str || fallback); } catch { return JSON.parse(fallback); }
  }

  // ── Helper: auth middleware (delegates to auth if available) ──
  function requireAuth(req, res, next) {
    if (typeof auth === 'function') return auth(req, res, next);
    req.user = { id: 'system', role: 'admin' };
    next();
  }

  // ── Helper: register route (framework-agnostic) ──────────
  function registerRoute(method, urlPattern, handler) {
    try {
      if (typeof app[method] === 'function') {
        app[method](urlPattern, handler);
      }
    } catch (_) { /* route registration may fail if framework differs */ }
  }

  // ── Helper: JSON response shortcut ───────────────────────
  function json(res, data, status) {
    if (status) res.status(status).json(data);
    else res.json(data);
  }

  // ══════════════════════════════════════════════════════════
  //  TERMINAL & SESSION MANAGEMENT
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/terminals
  app.get('/api/pos/terminals', anyAuth, (req, res) => {
    const pageId = resolvePageId(req);
    let rows;
    if (pageId) {
      rows = db.prepare('SELECT * FROM pos_terminals WHERE page_id = ? ORDER BY name').all(pageId);
    } else {
      rows = db.prepare('SELECT * FROM pos_terminals ORDER BY name').all();
    }
    res.json(rows.map(r => ({ ...r, settings: safeParse(r.settings, '{}') })));
  });

  // POST /api/pos/terminals
  app.post('/api/pos/terminals', adminAuth, (req, res) => {
    const id = idGen();
    const { name, terminal_id, type, location_id, warehouse_id, assigned_to, settings } = req.body;
    db.prepare(
      'INSERT INTO pos_terminals (id, page_id, name, terminal_id, type, location_id, warehouse_id, assigned_to, settings) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, resolvePageId(req), name, terminal_id || '', type || 'full', location_id || '', warehouse_id || '', assigned_to || '', JSON.stringify(settings || {}));
    audit(req, 'pos_terminal_created', { terminalId: id, name });
    res.json({ id });
  });

  // PUT /api/pos/terminals/:id
  app.put('/api/pos/terminals/:id', adminAuth, (req, res) => {
    const { name, terminal_id, type, location_id, warehouse_id, assigned_to, active, settings } = req.body;
    db.prepare(
      'UPDATE pos_terminals SET name=?, terminal_id=?, type=?, location_id=?, warehouse_id=?, assigned_to=?, active=?, settings=? WHERE id=?'
    ).run(name, terminal_id || '', type || 'full', location_id || '', warehouse_id || '', assigned_to || '', active !== undefined ? (active ? 1 : 0) : 1, JSON.stringify(settings || {}), req.params.id);
    res.json({ message: 'Terminal updated' });
  });

  // DELETE /api/pos/terminals/:id
  app.delete('/api/pos/terminals/:id', adminAuth, (req, res) => {
    db.prepare('DELETE FROM pos_terminals WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // POST /api/pos/sessions/open
  app.post('/api/pos/sessions/open', anyAuth, (req, res) => {
    const { terminal_id, opening_cash, cashier_id } = req.body;
    const terminal = db.prepare('SELECT * FROM pos_terminals WHERE id = ?').get(terminal_id);
    if (!terminal) return res.status(404).json({ error: 'Terminal not found' });

    // Check for existing open session
    const existing = db.prepare(
      'SELECT * FROM pos_sessions WHERE terminal_id = ? AND status = "open"'
    ).get(terminal_id);
    if (existing) {
      return res.json({ session: existing, message: 'Session already open' });
    }

    const sessionId = idGen();
    db.prepare(
      'INSERT INTO pos_sessions (id, terminal_id, page_id, cashier_id, opening_cash) VALUES (?, ?, ?, ?, ?)'
    ).run(sessionId, terminal_id, terminal.page_id, cashier_id || req.user?.id || '', parseFloat(opening_cash) || 0);

    db.prepare('UPDATE pos_terminals SET last_used_at = datetime("now") WHERE id = ?').run(terminal_id);

    const session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(sessionId);
    audit(req, 'pos_session_opened', { sessionId, terminalId: terminal_id });
    res.json({ session });
  });

  // POST /api/pos/sessions/:id/close
  app.post('/api/pos/sessions/:id/close', anyAuth, (req, res) => {
    const { closing_cash, notes } = req.body;
    const session = db.prepare('SELECT * FROM pos_sessions WHERE id = ? AND status = "open"').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Open session not found' });

    const result = closeSessionWithReconciliation(db, session, closing_cash || 0);
    audit(req, 'pos_session_closed', { sessionId: session.id, difference: result.difference });
    const updated = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(session.id);
    res.json({ session: updated, reconciliation: result });
  });

  // GET /api/pos/sessions
  app.get('/api/pos/sessions', anyAuth, (req, res) => {
    const { status, terminal_id, date_from, date_to, page_id } = req.query;
    let sql = 'SELECT * FROM pos_sessions WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (terminal_id) { sql += ' AND terminal_id = ?'; params.push(terminal_id); }
    if (date_from) { sql += ' AND opened_at >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND opened_at <= ?'; params.push(date_to + ' 23:59:59'); }
    const pid = page_id || req.user?.page_id;
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' ORDER BY opened_at DESC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/sessions/:id
  app.get('/api/pos/sessions/:id', anyAuth, (req, res) => {
    const session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Not found' });

    const transactions = db.prepare(
      'SELECT * FROM pos_transactions WHERE session_id = ? ORDER BY created_at DESC'
    ).all(req.params.id);

    const payments = db.prepare(
      'SELECT * FROM pos_payments WHERE transaction_id IN (SELECT id FROM pos_transactions WHERE session_id = ?)'
    ).all(req.params.id);

    const cashDrawer = db.prepare(
      'SELECT * FROM pos_cash_drawers WHERE session_id = ? ORDER BY created_at DESC'
    ).all(req.params.id);

    res.json({
      ...session,
      transactions,
      payments,
      cash_drawer: cashDrawer,
      transaction_count: transactions.length,
    });
  });

  // GET /api/pos/sessions/current
  app.get('/api/pos/sessions/current', anyAuth, (req, res) => {
    const { terminal_id } = req.query;
    if (!terminal_id) return res.status(400).json({ error: 'terminal_id required' });
    const session = db.prepare(
      'SELECT * FROM pos_sessions WHERE terminal_id = ? AND status = "open" ORDER BY opened_at DESC LIMIT 1'
    ).get(terminal_id);
    if (!session) return res.status(404).json({ error: 'No open session' });
    res.json(session);
  });

  // ══════════════════════════════════════════════════════════
  //  TRANSACTIONS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/transactions
  app.get('/api/pos/transactions', anyAuth, (req, res) => {
    const { session_id, terminal_id, type, status, customer_id, date_from, date_to, page_id } = req.query;
    let sql = 'SELECT * FROM pos_transactions WHERE 1=1';
    const params = [];
    if (session_id) { sql += ' AND session_id = ?'; params.push(session_id); }
    if (terminal_id) { sql += ' AND terminal_id = ?'; params.push(terminal_id); }
    if (type) { sql += ' AND type = ?'; params.push(type); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    if (date_from) { sql += ' AND created_at >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND created_at <= ?'; params.push(date_to + ' 23:59:59'); }
    const pid = page_id || req.user?.page_id;
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' ORDER BY created_at DESC LIMIT 200';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      items: safeParse(r.items, '[]'),
      gateway_data: safeParse(r.gateway_data, '{}'),
      metadata: safeParse(r.metadata, '{}'),
    })));
  });

  // POST /api/pos/transactions
  app.post('/api/pos/transactions', anyAuth, (req, res) => {
    const { session_id, terminal_id, customer_id, customer_name, customer_email, customer_phone,
      items, subtotal, tax, discount, discount_type, discount_code, tip, shipping, total,
      payment_method, amount_paid, payment_methods, notes, metadata } = req.body;

    if (!items || !items.length) return res.status(400).json({ error: 'No items in transaction' });
    if (!session_id) return res.status(400).json({ error: 'session_id is required' });

    const session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(session_id);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    // Validate stock
    const stockErrors = validateStock(db, items);
    if (stockErrors.length > 0) {
      return res.status(400).json({ error: 'Insufficient stock', details: stockErrors });
    }

    const pageId = session.page_id || resolvePageId(req);
    const txnId = idGen();
    const txnNumber = generateTransactionNumber(db);

    const t = db.transaction(() => {
      // Insert transaction
      db.prepare(
        `INSERT INTO pos_transactions
        (id, session_id, terminal_id, page_id, transaction_number, type, customer_id, customer_name, customer_email, customer_phone,
         subtotal, tax, discount, discount_type, discount_code, tip, shipping, total, amount_paid, change_due,
         payment_method, payment_status, items, notes, metadata)
        VALUES (?, ?, ?, ?, ?, 'sale', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?)`
      ).run(txnId, session_id, terminal_id, pageId, txnNumber, customer_id || '', customer_name || '', customer_email || '', customer_phone || '',
        parseFloat(subtotal) || 0, parseFloat(tax) || 0, parseFloat(discount) || 0, discount_type || 'fixed', discount_code || '',
        parseFloat(tip) || 0, parseFloat(shipping) || 0, parseFloat(total) || 0, parseFloat(amount_paid) || 0,
        Math.max(0, (parseFloat(amount_paid) || 0) - (parseFloat(total) || 0)),
        payment_method || 'cash', JSON.stringify(items || []), notes || '', JSON.stringify(metadata || {}));

      // Insert multi-payments
      if (payment_methods && payment_methods.length > 0) {
        const insPay = db.prepare(
          'INSERT INTO pos_payments (id, transaction_id, method, amount, currency, gateway_ref, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        payment_methods.forEach(pm => {
          insPay.run(idGen(), txnId, pm.method || 'cash', parseFloat(pm.amount) || 0, pm.currency || 'USD', pm.gateway_ref || '', 'completed');
        });
      }

      // Apply stock movements
      applyStockMovement(db, { id: txnId, items }, 'sale');

      // Update session totals
      db.prepare(
        'UPDATE pos_sessions SET total_sales = total_sales + ?, total_transactions = total_transactions + 1, total_tax = total_tax + ?, total_discount = total_discount + ? WHERE id = ?'
      ).run(parseFloat(total) || 0, parseFloat(tax) || 0, parseFloat(discount) || 0, session_id);

      // Update discount usage
      if (discount_code) {
        db.prepare('UPDATE pos_discounts SET used_count = used_count + 1 WHERE code = ?').run(discount_code);
      }

      // Create kitchen order if applicable (food items)
      const hasFoodItems = items.some(i => ['Food', 'Beverages', 'Wellness'].includes(i.category || ''));
      if (hasFoodItems) {
        const koId = idGen();
        db.prepare(
          'INSERT INTO pos_kitchen_orders (id, transaction_id, order_type, items) VALUES (?, ?, "dine_in", ?)'
        ).run(koId, txnId, JSON.stringify(items.filter(i => ['Food', 'Beverages'].includes(i.category || '')).map(i => ({
          ...i, kitchen_status: 'pending'
        }))));
      }

      // Update discount usage counter
      if (discount_code) {
        db.prepare('UPDATE pos_discounts SET used_count = COALESCE(used_count, 0) + 1 WHERE code = ?').run(discount_code);
      }

      return txnId;
    });

    const createdId = t();
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(createdId);
    audit(req, 'pos_transaction_created', { transactionId: createdId, number: txn.transaction_number, total });
    res.json({ transaction: { ...txn, items: safeParse(txn.items, '[]'), gateway_data: safeParse(txn.gateway_data, '{}') } });
  });

  // GET /api/pos/transactions/:id
  app.get('/api/pos/transactions/:id', anyAuth, (req, res) => {
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(req.params.id);
    if (!txn) return res.status(404).json({ error: 'Not found' });
    const payments = db.prepare('SELECT * FROM pos_payments WHERE transaction_id = ?').all(req.params.id);
    res.json({
      ...txn,
      items: safeParse(txn.items, '[]'),
      gateway_data: safeParse(txn.gateway_data, '{}'),
      metadata: safeParse(txn.metadata, '{}'),
      payments,
    });
  });

  // POST /api/pos/transactions/:id/void
  app.post('/api/pos/transactions/:id/void', anyAuth, (req, res) => {
    const { void_reason } = req.body;
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ? AND status != "voided"').get(req.params.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found or already voided' });

    const t = db.transaction(() => {
      // Reverse stock
      applyStockMovement(db, txn, 'return');
      // Mark voided
      db.prepare(
        'UPDATE pos_transactions SET status = "voided", voided_at = datetime("now"), voided_by = ?, void_reason = ? WHERE id = ?'
      ).run(req.user?.id || '', void_reason || '', txn.id);
      // Update session totals
      db.prepare(
        'UPDATE pos_sessions SET total_refunds = total_refunds + ?, total_transactions = total_transactions - 1 WHERE id = ?'
      ).run(parseFloat(txn.total) || 0, txn.session_id);
    });

    t();
    audit(req, 'pos_transaction_voided', { transactionId: txn.id, number: txn.transaction_number });
    res.json({ message: 'Transaction voided', transaction_id: txn.id });
  });

  // POST /api/pos/transactions/:id/refund
  app.post('/api/pos/transactions/:id/refund', anyAuth, (req, res) => {
    const { amount, reason, refund_method, items } = req.body;
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ? AND status = "completed"').get(req.params.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });

    const refundAmount = parseFloat(amount) || parseFloat(txn.total);
    if (refundAmount > parseFloat(txn.total)) {
      return res.status(400).json({ error: 'Refund amount exceeds transaction total' });
    }

    const t = db.transaction(() => {
      // Reverse stock for refunded items
      if (items && items.length > 0) {
        applyStockMovement(db, { id: txn.id, items }, 'refund');
      }

      // Create return record
      const returnId = idGen();
      const returnNumber = `RET-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      db.prepare(
        'INSERT INTO pos_returns (id, original_transaction_id, return_number, customer_id, customer_name, reason, refund_method, refund_amount, items, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(returnId, txn.id, returnNumber, txn.customer_id || '', txn.customer_name || '', reason || '', refund_method || 'original', refundAmount, JSON.stringify(items || txn.items), 'processed');

      // Update session
      db.prepare(
        'UPDATE pos_sessions SET total_refunds = total_refunds + ? WHERE id = ?'
      ).run(refundAmount, txn.session_id);

      return returnId;
    });

    const returnId = t();
    audit(req, 'pos_transaction_refunded', { transactionId: txn.id, returnId, amount: refundAmount });
    res.json({ message: 'Refund processed', return_id: returnId, amount: refundAmount });
  });

  // POST /api/pos/transactions/:id/return
  app.post('/api/pos/transactions/:id/return', anyAuth, (req, res) => {
    const { items, reason, refund_method, store_credit } = req.body;
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(req.params.id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });

    const t = db.transaction(() => {
      const returnId = idGen();
      const returnNumber = `RET-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      let refundAmount = 0;

      const returnItems = (items || []).map(item => {
        const txnItem = (safeParse(txn.items, '[]') || []).find(i => i.item_id === item.item_id || i.sku === item.sku);
        if (txnItem) {
          refundAmount += (txnItem.unit_price || 0) * (item.quantity || 1);
        }
        return { ...item, unit_price: txnItem?.unit_price || item.unit_price };
      });

      db.prepare(
        'INSERT INTO pos_returns (id, original_transaction_id, return_number, customer_id, customer_name, reason, refund_method, refund_amount, store_credit, items, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(returnId, txn.id, returnNumber, txn.customer_id || '', txn.customer_name || '', reason || '', refund_method || 'original', refundAmount, store_credit || 0, JSON.stringify(returnItems), 'processed');

      // Reverse stock
      applyStockMovement(db, { id: txn.id, items: returnItems }, 'refund');

      return { returnId, returnNumber, refundAmount };
    });

    const result = t();
    audit(req, 'pos_return_created', { transactionId: txn.id, returnId: result.returnId });
    res.json(result);
  });

  // ══════════════════════════════════════════════════════════
  //  PAYMENTS
  // ══════════════════════════════════════════════════════════

  // POST /api/pos/payments
  app.post('/api/pos/payments', anyAuth, (req, res) => {
    const { transaction_id, method, amount, currency, gateway_ref, gateway_data } = req.body;
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(transaction_id);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });

    const id = idGen();
    db.prepare(
      'INSERT INTO pos_payments (id, transaction_id, method, amount, currency, gateway_ref, gateway_data) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, transaction_id, method || 'cash', parseFloat(amount) || 0, currency || 'USD', gateway_ref || '', JSON.stringify(gateway_data || {}));
    audit(req, 'pos_payment_recorded', { paymentId: id, transactionId: transaction_id });
    res.json({ id });
  });

  // GET /api/pos/transactions/:id/payments
  app.get('/api/pos/transactions/:id/payments', anyAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM pos_payments WHERE transaction_id = ?').all(req.params.id);
    res.json(rows.map(r => ({ ...r, gateway_data: safeParse(r.gateway_data, '{}') })));
  });

  // ══════════════════════════════════════════════════════════
  //  PRODUCTS (POS CATALOG)
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/products
  app.get('/api/pos/products', anyAuth, (req, res) => {
    const { q, category, page_id, active } = req.query;
    let sql = 'SELECT * FROM pos_products WHERE 1=1';
    const params = [];
    if (q) {
      sql += ' AND (name LIKE ? OR sku LIKE ? OR barcode LIKE ?)';
      const like = `%${q}%`;
      params.push(like, like, like);
    }
    if (category) { sql += ' AND category = ?'; params.push(category); }
    const pid = page_id || req.user?.page_id;
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    if (active !== undefined) { sql += ' AND active = ?'; params.push(active ? 1 : 0); }
    sql += ' ORDER BY sort_order ASC, name ASC LIMIT 200';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      modifiers: safeParse(r.modifiers, '[]'),
      combos: safeParse(r.combos, '[]'),
    })));
  });

  // POST /api/pos/products
  app.post('/api/pos/products', adminAuth, (req, res) => {
    const id = idGen();
    const { item_id, name, sku, barcode, price, compare_price, cost_price, tax_rate, category, image, color, modifiers, combos } = req.body;
    db.prepare(
      'INSERT INTO pos_products (id, item_id, page_id, name, sku, barcode, price, compare_price, cost_price, tax_rate, category, image, color, modifiers, combos) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, item_id || '', resolvePageId(req), name, sku || '', barcode || '', parseFloat(price) || 0, compare_price ? parseFloat(compare_price) : null,
      parseFloat(cost_price) || 0, parseFloat(tax_rate) || 0, category || '', image || '', color || '',
      JSON.stringify(modifiers || []), JSON.stringify(combos || []));
    audit(req, 'pos_product_created', { productId: id, name });
    res.json({ id });
  });

  // PUT /api/pos/products/:id
  app.put('/api/pos/products/:id', adminAuth, (req, res) => {
    const { name, sku, barcode, price, compare_price, cost_price, tax_rate, category, image, color, modifiers, combos, active, is_favorite, sort_order } = req.body;
    db.prepare(
      'UPDATE pos_products SET name=?, sku=?, barcode=?, price=?, compare_price=?, cost_price=?, tax_rate=?, category=?, image=?, color=?, modifiers=?, combos=?, active=?, is_favorite=?, sort_order=? WHERE id=?'
    ).run(name, sku || '', barcode || '', parseFloat(price) || 0, compare_price ? parseFloat(compare_price) : null, parseFloat(cost_price) || 0, parseFloat(tax_rate) || 0, category || '',
      image || '', color || '', JSON.stringify(modifiers || []), JSON.stringify(combos || []), active !== undefined ? (active ? 1 : 0) : 1, is_favorite ? 1 : 0, sort_order || 0, req.params.id);
    res.json({ message: 'Product updated' });
  });

  // DELETE /api/pos/products/:id
  app.delete('/api/pos/products/:id', adminAuth, (req, res) => {
    db.prepare('DELETE FROM pos_products WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // POST /api/pos/products/bulk
  app.post('/api/pos/products/bulk', adminAuth, (req, res) => {
    const { products } = req.body;
    if (!Array.isArray(products)) return res.status(400).json({ error: 'products array required' });
    const pageId = resolvePageId(req);
    const ins = db.prepare(
      'INSERT OR REPLACE INTO pos_products (id, page_id, name, sku, barcode, price, category, modifiers, combos, active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    let imported = 0;
    products.forEach(p => {
      ins.run(idGen(), pageId, p.name, p.sku || '', p.barcode || '', parseFloat(p.price) || 0, p.category || '', JSON.stringify(p.modifiers || []), JSON.stringify(p.combos || []), 1);
      imported++;
    });
    audit(req, 'pos_products_bulk_imported', { count: imported });
    res.json({ imported });
  });

  // GET /api/pos/products/categories
  app.get('/api/pos/products/categories', anyAuth, (req, res) => {
    const pid = resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT DISTINCT category FROM pos_products WHERE page_id = ? AND category IS NOT NULL AND category != "" ORDER BY category').all(pid);
    } else {
      rows = db.prepare('SELECT DISTINCT category FROM pos_products WHERE category IS NOT NULL AND category != "" ORDER BY category').all();
    }
    res.json(rows.map(r => r.category));
  });

  // POST /api/pos/products/:id/favorite
  app.post('/api/pos/products/:id/favorite', anyAuth, (req, res) => {
    const { is_favorite } = req.body;
    db.prepare('UPDATE pos_products SET is_favorite = ? WHERE id = ?').run(is_favorite ? 1 : 0, req.params.id);
    res.json({ message: 'Updated' });
  });

  // GET /api/pos/products/search
  app.get('/api/pos/products/search', anyAuth, (req, res) => {
    const q = (req.query.q || '').trim();
    if (!q) return res.json([]);
    const like = `%${q}%`;
    const pid = resolvePageId(req);
    let sql = 'SELECT * FROM pos_products WHERE (name LIKE ? OR sku LIKE ? OR barcode LIKE ?) AND active = 1';
    const params = [like, like, like];
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' ORDER BY is_favorite DESC, name ASC LIMIT 20';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      modifiers: safeParse(r.modifiers, '[]'),
      combos: safeParse(r.combos, '[]'),
    })));
  });

  // ══════════════════════════════════════════════════════════
  //  DISCOUNTS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/discounts
  app.get('/api/pos/discounts', adminAuth, (req, res) => {
    const pid = resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT * FROM pos_discounts WHERE page_id = ? ORDER BY created_at DESC').all(pid);
    } else {
      rows = db.prepare('SELECT * FROM pos_discounts ORDER BY created_at DESC').all();
    }
    res.json(rows.map(r => ({ ...r, applicable_items: safeParse(r.applicable_items, '[]'), applicable_categories: safeParse(r.applicable_categories, '[]'), customer_groups: safeParse(r.customer_groups, '[]') })));
  });

  // POST /api/pos/discounts
  app.post('/api/pos/discounts', adminAuth, (req, res) => {
    const id = idGen();
    const { code, name, type, value, min_amount, max_discount, applies_to, applicable_items, applicable_categories, usage_limit, per_customer_limit, customer_groups, valid_until } = req.body;
    db.prepare(
      'INSERT INTO pos_discounts (id, page_id, code, name, type, value, min_amount, max_discount, applies_to, applicable_items, applicable_categories, usage_limit, per_customer_limit, customer_groups, valid_until) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, resolvePageId(req), code || '', name, type || 'percentage', parseFloat(value) || 0, parseFloat(min_amount) || 0, max_discount ? parseFloat(max_discount) : null,
      applies_to || 'all', JSON.stringify(applicable_items || []), JSON.stringify(applicable_categories || []), usage_limit || null,
      per_customer_limit || 1, JSON.stringify(customer_groups || []), valid_until || null);
    audit(req, 'pos_discount_created', { discountId: id, code });
    res.json({ id });
  });

  // PUT /api/pos/discounts/:id
  app.put('/api/pos/discounts/:id', adminAuth, (req, res) => {
    const { name, type, value, min_amount, max_discount, active, usage_limit } = req.body;
    db.prepare(
      'UPDATE pos_discounts SET name=?, type=?, value=?, min_amount=?, max_discount=?, active=?, usage_limit=? WHERE id=?'
    ).run(name, type || 'percentage', parseFloat(value) || 0, parseFloat(min_amount) || 0, max_discount ? parseFloat(max_discount) : null, active !== undefined ? (active ? 1 : 0) : 1, usage_limit || null, req.params.id);
    res.json({ message: 'Updated' });
  });

  // DELETE /api/pos/discounts/:id
  app.delete('/api/pos/discounts/:id', adminAuth, (req, res) => {
    db.prepare('DELETE FROM pos_discounts WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // POST /api/pos/discounts/validate
  app.post('/api/pos/discounts/validate', anyAuth, (req, res) => {
    const { code, cart_items, subtotal, customer_id } = req.body;
    const discount = db.prepare('SELECT * FROM pos_discounts WHERE code = ? AND active = 1').get(code);
    if (!discount) return res.json({ valid: false, discount_amount: 0, message: 'Invalid discount code' });

    const now = new Date().toISOString();
    if (discount.valid_from && now < discount.valid_from) {
      return res.json({ valid: false, discount_amount: 0, message: 'Discount not yet valid' });
    }
    if (discount.valid_until && now > discount.valid_until) {
      return res.json({ valid: false, discount_amount: 0, message: 'Discount has expired' });
    }

    const result = calculateDiscount(db, discount, cart_items || []);
    if (result.valid) {
      res.json({ valid: true, discount_amount: result.amount, discount_type: discount.type, message: 'Discount applied' });
    } else {
      res.json({ valid: false, discount_amount: 0, message: result.message });
    }
  });

  // ══════════════════════════════════════════════════════════
  //  TAX RULES
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/tax-rules
  app.get('/api/pos/tax-rules', adminAuth, (req, res) => {
    const pid = resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT * FROM pos_tax_rules WHERE page_id = ? ORDER BY priority ASC').all(pid);
    } else {
      rows = db.prepare('SELECT * FROM pos_tax_rules ORDER BY priority ASC').all();
    }
    res.json(rows.map(r => ({ ...r, applicable_items: safeParse(r.applicable_items, '[]'), applicable_categories: safeParse(r.applicable_categories, '[]') })));
  });

  // POST /api/pos/tax-rules
  app.post('/api/pos/tax-rules', adminAuth, (req, res) => {
    const id = idGen();
    const { name, rate, type, applies_to, applicable_items, applicable_categories, compound, priority } = req.body;
    db.prepare(
      'INSERT INTO pos_tax_rules (id, page_id, name, rate, type, applies_to, applicable_items, applicable_categories, compound, priority) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, resolvePageId(req), name, parseFloat(rate) || 0, type || 'percentage', applies_to || 'all', JSON.stringify(applicable_items || []), JSON.stringify(applicable_categories || []), compound ? 1 : 0, priority || 0);
    audit(req, 'pos_tax_rule_created', { taxRuleId: id, name });
    res.json({ id });
  });

  // PUT /api/pos/tax-rules/:id
  app.put('/api/pos/tax-rules/:id', adminAuth, (req, res) => {
    const { name, rate, type, applies_to, applicable_items, applicable_categories, compound, priority, active } = req.body;
    db.prepare(
      'UPDATE pos_tax_rules SET name=?, rate=?, type=?, applies_to=?, applicable_items=?, applicable_categories=?, compound=?, priority=?, active=? WHERE id=?'
    ).run(name, parseFloat(rate) || 0, type || 'percentage', applies_to || 'all', JSON.stringify(applicable_items || []), JSON.stringify(applicable_categories || []), compound ? 1 : 0, priority || 0, active !== undefined ? (active ? 1 : 0) : 1, req.params.id);
    res.json({ message: 'Updated' });
  });

  // DELETE /api/pos/tax-rules/:id
  app.delete('/api/pos/tax-rules/:id', adminAuth, (req, res) => {
    db.prepare('DELETE FROM pos_tax_rules WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // POST /api/pos/calculate-tax
  app.post('/api/pos/calculate-tax', anyAuth, (req, res) => {
    const { items, tax_rules } = req.body;
    if (!items || !items.length) return res.json({ subtotal: 0, taxes: [], total_tax: 0 });

    let subtotal = 0;
    const taxes = [];
    const sortedRules = (tax_rules || []).sort((a, b) => a.priority - b.priority);
    const taxableBases = {};

    for (const item of items) {
      const lineSub = item.unit_price * item.quantity;
      subtotal += lineSub;
      for (const rule of sortedRules) {
        const applies = rule.applies_to === 'all' ||
          (rule.applicable_items && rule.applicable_items.includes(item.pos_product_id)) ||
          (rule.applicable_categories && rule.applicable_categories.includes(item.category || ''));
        if (!applies) continue;
        if (!taxableBases[rule.id]) taxableBases[rule.id] = 0;
        const base = rule.compound ? (lineSub + taxableBases[rule.id]) : lineSub;
        const tax = base * (rule.rate / 100);
        taxes.push({ rule_id: rule.id, name: rule.name, rate: rule.rate, taxable_base: Math.round(base * 100) / 100, tax: Math.round(tax * 100) / 100 });
        taxableBases[rule.id] = (taxableBases[rule.id] || 0) + tax;
      }
    }

    const totalTax = Math.round(taxes.reduce((s, t) => s + t.tax, 0) * 100) / 100;
    res.json({ subtotal: Math.round(subtotal * 100) / 100, taxes, total_tax: totalTax });
  });

  // ══════════════════════════════════════════════════════════
  //  TABLES (Restaurant)
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/tables
  app.get('/api/pos/tables', anyAuth, (req, res) => {
    const pid = resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT * FROM pos_tables WHERE page_id = ? ORDER BY table_number').all(pid);
    } else {
      rows = db.prepare('SELECT * FROM pos_tables ORDER BY table_number').all();
    }
    res.json(rows.map(r => ({ ...r, settings: safeParse(r.settings, '{}') })));
  });

  // POST /api/pos/tables
  app.post('/api/pos/tables', adminAuth, (req, res) => {
    const id = idGen();
    const { name, table_number, capacity, zone, settings } = req.body;
    db.prepare(
      'INSERT INTO pos_tables (id, page_id, name, table_number, capacity, zone, settings) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, resolvePageId(req), name, table_number || '', parseInt(capacity) || 4, zone || '', JSON.stringify(settings || {}));
    res.json({ id });
  });

  // PUT /api/pos/tables/:id
  app.put('/api/pos/tables/:id', anyAuth, (req, res) => {
    const { name, table_number, capacity, zone, status, current_order_id, assigned_to, active, settings } = req.body;
    db.prepare(
      'UPDATE pos_tables SET name=?, table_number=?, capacity=?, zone=?, status=?, current_order_id=?, assigned_to=?, active=?, settings=? WHERE id=?'
    ).run(name, table_number || '', parseInt(capacity) || 4, zone || '', status || 'available', current_order_id || '', assigned_to || '', active !== undefined ? (active ? 1 : 0) : 1, JSON.stringify(settings || {}), req.params.id);
    res.json({ message: 'Updated' });
  });

  // DELETE /api/pos/tables/:id
  app.delete('/api/pos/tables/:id', adminAuth, (req, res) => {
    db.prepare('DELETE FROM pos_tables WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // POST /api/pos/tables/:id/merge
  app.post('/api/pos/tables/:id/merge', anyAuth, (req, res) => {
    const { merge_with } = req.body;
    const table = db.prepare('SELECT * FROM pos_tables WHERE id = ?').get(req.params.id);
    const mergeTable = db.prepare('SELECT * FROM pos_tables WHERE id = ?').get(merge_with);
    if (!table || !mergeTable) return res.status(404).json({ error: 'Table not found' });
    db.prepare('UPDATE pos_tables SET status = "merged", current_order_id = ? WHERE id = ?').run(mergeTable.current_order_id || '', req.params.id);
    audit(req, 'pos_tables_merged', { tableId: req.params.id, mergedWith: merge_with });
    res.json({ message: 'Tables merged' });
  });

  // POST /api/pos/tables/:id/split
  app.post('/api/pos/tables/:id/split', anyAuth, (req, res) => {
    const table = db.prepare('SELECT * FROM pos_tables WHERE id = ?').get(req.params.id);
    if (!table) return res.status(404).json({ error: 'Table not found' });
    db.prepare('UPDATE pos_tables SET status = "available", current_order_id = NULL WHERE id = ?').run(req.params.id);
    audit(req, 'pos_table_split', { tableId: req.params.id });
    res.json({ message: 'Table split and cleared' });
  });

  // ══════════════════════════════════════════════════════════
  //  KITCHEN ORDERS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/kitchen-orders
  app.get('/api/pos/kitchen-orders', anyAuth, (req, res) => {
    const { status, table_id } = req.query;
    let sql = 'SELECT * FROM pos_kitchen_orders WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (table_id) { sql += ' AND table_id = ?'; params.push(table_id); }
    sql += ' ORDER BY created_at ASC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]'), course_timings: safeParse(r.course_timings, '{}') })));
  });

  // POST /api/pos/kitchen-orders
  app.post('/api/pos/kitchen-orders', anyAuth, (req, res) => {
    const { transaction_id, table_id, order_type, items, priority, notes } = req.body;
    const id = idGen();
    db.prepare(
      'INSERT INTO pos_kitchen_orders (id, transaction_id, table_id, order_type, items, priority, notes) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, transaction_id, table_id || '', order_type || 'dine_in', JSON.stringify(items || []), priority || 'normal', notes || '');
    audit(req, 'pos_kitchen_order_created', { kitchenOrderId: id });
    res.json({ id });
  });

  // PUT /api/pos/kitchen-orders/:id
  app.put('/api/pos/kitchen-orders/:id', anyAuth, (req, res) => {
    const { status, priority, notes } = req.body;
    db.prepare('UPDATE pos_kitchen_orders SET status=?, priority=?, notes=? WHERE id=?').run(status || 'pending', priority || 'normal', notes || '', req.params.id);
    res.json({ message: 'Updated' });
  });

  // POST /api/pos/kitchen-orders/:id/start
  app.post('/api/pos/kitchen-orders/:id/start', anyAuth, (req, res) => {
    db.prepare('UPDATE pos_kitchen_orders SET status = "preparing", started_at = datetime("now") WHERE id = ?').run(req.params.id);
    broadcast({ type: 'kitchen_order_update', orderId: req.params.id, status: 'preparing' }, '');
    res.json({ message: 'Order started' });
  });

  // POST /api/pos/kitchen-orders/:id/complete
  app.post('/api/pos/kitchen-orders/:id/complete', anyAuth, (req, res) => {
    db.prepare('UPDATE pos_kitchen_orders SET status = "ready", completed_at = datetime("now") WHERE id = ?').run(req.params.id);
    broadcast({ type: 'kitchen_order_update', orderId: req.params.id, status: 'ready' }, '');
    res.json({ message: 'Order ready' });
  });

  // POST /api/pos/kitchen-orders/:id/serve
  app.post('/api/pos/kitchen-orders/:id/serve', anyAuth, (req, res) => {
    db.prepare('UPDATE pos_kitchen_orders SET status = "served", served_at = datetime("now") WHERE id = ?').run(req.params.id);
    res.json({ message: 'Order served' });
  });

  // GET /api/pos/kitchen-orders/pending
  app.get('/api/pos/kitchen-orders/pending', anyAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM pos_kitchen_orders WHERE status IN ("pending", "preparing") ORDER BY created_at ASC').all();
    res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]'), course_timings: safeParse(r.course_timings, '{}') })));
  });

  // ══════════════════════════════════════════════════════════
  //  HOLDS / LAYAWAYS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/holds
  app.get('/api/pos/holds', anyAuth, (req, res) => {
    const { status, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT * FROM pos_holds WHERE page_id = ? ORDER BY created_at DESC').all(pid);
    } else {
      rows = db.prepare('SELECT * FROM pos_holds ORDER BY created_at DESC').all();
    }
    if (status) {
      const s = String(status);
      rows = rows.filter(r => r.status === s);
    }
    res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]') })));
  });

  // POST /api/pos/holds
  app.post('/api/pos/holds', anyAuth, (req, res) => {
    const { session_id, customer_id, customer_name, customer_phone, items, subtotal, deposit_paid, hold_expires_at, notes } = req.body;
    const id = idGen();
    const pageId = resolvePageId(req);
    db.prepare(
      'INSERT INTO pos_holds (id, session_id, page_id, customer_id, customer_name, customer_phone, items, subtotal, deposit_paid, hold_expires_at, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, session_id || '', pageId, customer_id || '', customer_name || '', customer_phone || '', JSON.stringify(items || []), parseFloat(subtotal) || 0, parseFloat(deposit_paid) || 0, hold_expires_at || '', notes || '');
    audit(req, 'pos_hold_created', { holdId: id });
    res.json({ id });
  });

  // PUT /api/pos/holds/:id
  app.put('/api/pos/holds/:id', anyAuth, (req, res) => {
    const { items, notes, hold_expires_at } = req.body;
    db.prepare(
      'UPDATE pos_holds SET items = ?, notes = ?, hold_expires_at = ? WHERE id = ?'
    ).run(JSON.stringify(items || []), notes || '', hold_expires_at || '', req.params.id);
    res.json({ message: 'Updated' });
  });

  // POST /api/pos/holds/:id/convert
  app.post('/api/pos/holds/:id/convert', anyAuth, (req, res) => {
    const hold = db.prepare('SELECT * FROM pos_holds WHERE id = ? AND status = "active"').get(req.params.id);
    if (!hold) return res.status(404).json({ error: 'Hold not found or already converted' });

    const t = db.transaction(() => {
      db.prepare('UPDATE pos_holds SET status = "converted", converted_to_sale = datetime("now") WHERE id = ?').run(req.params.id);
      // Stock would be reduced when the sale transaction is created
      return hold;
    });

    const h = t();
    audit(req, 'pos_hold_converted', { holdId: h.id });
    res.json({ message: 'Hold converted', hold });
  });

  // POST /api/pos/holds/:id/cancel
  app.post('/api/pos/holds/:id/cancel', anyAuth, (req, res) => {
    const hold = db.prepare('SELECT * FROM pos_holds WHERE id = ? AND status = "active"').get(req.params.id);
    if (!hold) return res.status(404).json({ error: 'Hold not found' });

    db.prepare('UPDATE pos_holds SET status = "cancelled" WHERE id = ?').run(req.params.id);
    audit(req, 'pos_hold_cancelled', { holdId: hold.id });
    res.json({ message: 'Hold cancelled' });
  });

  // ══════════════════════════════════════════════════════════
  //  GIFT CARDS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/gift-cards
  app.get('/api/pos/gift-cards', adminAuth, (req, res) => {
    const pid = resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT * FROM pos_gift_cards WHERE page_id = ? ORDER BY created_at DESC').all(pid);
    } else {
      rows = db.prepare('SELECT * FROM pos_gift_cards ORDER BY created_at DESC').all();
    }
    res.json(rows);
  });

  // POST /api/pos/gift-cards
  app.post('/api/pos/gift-cards', adminAuth, (req, res) => {
    const id = idGen();
    const { code, initial_balance, customer_id, customer_name, expires_at } = req.body;
    const balance = parseFloat(initial_balance) || 0;
    db.prepare(
      'INSERT INTO pos_gift_cards (id, page_id, code, initial_balance, current_balance, customer_id, customer_name, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, resolvePageId(req), code || `GC-${Date.now().toString(36).toUpperCase()}`, balance, balance, customer_id || '', customer_name || '', expires_at || null);
    audit(req, 'pos_gift_card_created', { giftCardId: id, code, balance });
    res.json({ id });
  });

  // PUT /api/pos/gift-cards/:id
  app.put('/api/pos/gift-cards/:id', adminAuth, (req, res) => {
    const { current_balance, status } = req.body;
    db.prepare('UPDATE pos_gift_cards SET current_balance = ?, status = ? WHERE id = ?').run(parseFloat(current_balance) || 0, status || 'active', req.params.id);
    res.json({ message: 'Updated' });
  });

  // POST /api/pos/gift-cards/:id/redeem
  app.post('/api/pos/gift-cards/:id/redeem', anyAuth, (req, res) => {
    const { amount, transaction_id } = req.body;
    const card = db.prepare('SELECT * FROM pos_gift_cards WHERE id = ? AND status = "active"').get(req.params.id);
    if (!card) return res.status(404).json({ error: 'Gift card not found or inactive' });
    if (card.current_balance < parseFloat(amount)) {
      return res.status(400).json({ error: 'Insufficient balance', available: card.current_balance });
    }

    const newBalance = card.current_balance - parseFloat(amount);
    const t = db.transaction(() => {
      db.prepare('UPDATE pos_gift_cards SET current_balance = ? WHERE id = ?').run(newBalance, req.params.id);
      if (newBalance === 0) {
        db.prepare("UPDATE pos_gift_cards SET status = 'redeemed' WHERE id = ?").run(req.params.id);
      }
      const txnId = idGen();
      db.prepare(
        'INSERT INTO pos_gift_card_transactions (id, gift_card_id, transaction_id, type, amount, balance_after) VALUES (?, ?, ?, "redemption", ?, ?)'
      ).run(txnId, req.params.id, transaction_id || '', parseFloat(amount), newBalance);
      return newBalance;
    });

    const balance = t();
    audit(req, 'pos_gift_card_redeemed', { giftCardId: card.id, amount, balance_after: balance });
    res.json({ balance, message: 'Redeemed successfully' });
  });

  // GET /api/pos/gift-cards/:id/transactions
  app.get('/api/pos/gift-cards/:id/transactions', anyAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM pos_gift_card_transactions WHERE gift_card_id = ? ORDER BY created_at DESC').all(req.params.id);
    res.json(rows);
  });

  // POST /api/pos/gift-cards/lookup
  app.get('/api/pos/gift-cards/lookup', anyAuth, (req, res) => {
    const { code } = req.query;
    if (!code) return res.status(400).json({ error: 'code is required' });
    const card = db.prepare('SELECT * FROM pos_gift_cards WHERE code = ?').get(code);
    if (!card) return res.status(404).json({ error: 'Gift card not found' });
    res.json({ id: card.id, code: card.code, initial_balance: card.initial_balance, current_balance: card.current_balance, status: card.status, expires_at: card.expires_at });
  });

  // ══════════════════════════════════════════════════════════
  //  RETURNS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/returns
  app.get('/api/pos/returns', adminAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM pos_returns ORDER BY created_at DESC LIMIT 100').all();
    res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]') })));
  });

  // POST /api/pos/returns
  app.post('/api/pos/returns', anyAuth, (req, res) => {
    const { original_transaction_id, customer_id, customer_name, reason, refund_method, refund_amount, store_credit, items } = req.body;
    const id = idGen();
    const returnNumber = `RET-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
    db.prepare(
      'INSERT INTO pos_returns (id, original_transaction_id, return_number, customer_id, customer_name, reason, refund_method, refund_amount, store_credit, items, status, processed_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, original_transaction_id, returnNumber, customer_id || '', customer_name || '', reason || '', refund_method || 'original', parseFloat(refund_amount) || 0, parseFloat(store_credit) || 0, JSON.stringify(items || []), 'processed', req.user?.id || '');
    audit(req, 'pos_return_created', { returnId: id, returnNumber });
    res.json({ id, return_number: returnNumber });
  });

  // GET /api/pos/returns/:id
  app.get('/api/pos/returns/:id', anyAuth, (req, res) => {
    const ret = db.prepare('SELECT * FROM pos_returns WHERE id = ?').get(req.params.id);
    if (!ret) return res.status(404).json({ error: 'Not found' });
    res.json({ ...ret, items: safeParse(ret.items, '[]') });
  });

  // ══════════════════════════════════════════════════════════
  //  CASH DRAWER
  // ══════════════════════════════════════════════════════════

  // POST /api/pos/sessions/:id/cash-in
  app.post('/api/pos/sessions/:id/cash-in', anyAuth, (req, res) => {
    const { amount, reason } = req.body;
    const session = db.prepare('SELECT * FROM pos_sessions WHERE id = ? AND status = "open"').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    const id = idGen();
    db.prepare('INSERT INTO pos_cash_drawers (id, session_id, action, amount, reason, operator) VALUES (?, ?, "cash_in", ?, ?, ?)')
      .run(id, req.params.id, parseFloat(amount) || 0, reason || 'Cash in', req.user?.id || '');
    res.json({ id, message: 'Cash in recorded' });
  });

  // POST /api/pos/sessions/:id/cash-out
  app.post('/api/pos/sessions/:id/cash-out', anyAuth, (req, res) => {
    const { amount, reason } = req.body;
    const session = db.prepare('SELECT * FROM pos_sessions WHERE id = ? AND status = "open"').get(req.params.id);
    if (!session) return res.status(404).json({ error: 'Session not found' });
    const id = idGen();
    db.prepare('INSERT INTO pos_cash_drawers (id, session_id, action, amount, reason, operator) VALUES (?, ?, "cash_out", ?, ?, ?)')
      .run(id, req.params.id, parseFloat(amount) || 0, reason || 'Cash out', req.user?.id || '');
    res.json({ id, message: 'Cash out recorded' });
  });

  // GET /api/pos/sessions/:id/cash-drawer
  app.get('/api/pos/sessions/:id/cash-drawer', anyAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM pos_cash_drawers WHERE session_id = ? ORDER BY created_at DESC').all(req.params.id);
    const totalIn = rows.filter(r => r.action === 'cash_in').reduce((s, r) => s + r.amount, 0);
    const totalOut = rows.filter(r => r.action === 'cash_out').reduce((s, r) => s + r.amount, 0);
    res.json({ entries: rows, total_in: Math.round(totalIn * 100) / 100, total_out: Math.round(totalOut * 100) / 100, net: Math.round((totalIn - totalOut) * 100) / 100 });
  });

  // ══════════════════════════════════════════════════════════
  //  DEVICES
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/devices
  app.get('/api/pos/devices', adminAuth, (req, res) => {
    const pid = resolvePageId(req);
    let rows;
    if (pid) {
      rows = db.prepare('SELECT * FROM pos_devices WHERE page_id = ? ORDER BY created_at DESC').all(pid);
    } else {
      rows = db.prepare('SELECT * FROM pos_devices ORDER BY created_at DESC').all();
    }
    res.json(rows.map(r => ({ ...r, settings: safeParse(r.settings, '{}') })));
  });

  // POST /api/pos/devices
  app.post('/api/pos/devices', adminAuth, (req, res) => {
    const id = idGen();
    const { terminal_id, device_type, name, connection_type, ip_address, port, driver, settings } = req.body;
    db.prepare(
      'INSERT INTO pos_devices (id, page_id, terminal_id, device_type, name, connection_type, ip_address, port, driver, settings) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, resolvePageId(req), terminal_id || '', device_type, name, connection_type || 'usb', ip_address || '', port || '', driver || '', JSON.stringify(settings || {}));
    audit(req, 'pos_device_registered', { deviceId: id, name, type: device_type });
    res.json({ id });
  });

  // PUT /api/pos/devices/:id
  app.put('/api/pos/devices/:id', adminAuth, (req, res) => {
    const { name, connection_type, ip_address, port, driver, active, settings } = req.body;
    db.prepare(
      'UPDATE pos_devices SET name=?, connection_type=?, ip_address=?, port=?, driver=?, active=?, settings=? WHERE id=?'
    ).run(name, connection_type || 'usb', ip_address || '', port || '', driver || '', active !== undefined ? (active ? 1 : 0) : 1, JSON.stringify(settings || {}), req.params.id);
    res.json({ message: 'Updated' });
  });

  // DELETE /api/pos/devices/:id
  app.delete('/api/pos/devices/:id', adminAuth, (req, res) => {
    db.prepare('DELETE FROM pos_devices WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // ══════════════════════════════════════════════════════════
  //  REPORTS
  // ══════════════════════════════════════════════════════════

  // GET /api/pos/reports/sales-summary
  app.get('/api/pos/reports/sales-summary', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = 'SELECT date(created_at) as date, SUM(total) as total_sales, COUNT(*) as transaction_count, SUM(tax) as total_tax, SUM(discount) as total_discount FROM pos_transactions WHERE status = "completed" AND type = "sale"';
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY date(created_at) ORDER BY date DESC LIMIT 90';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/reports/sales-by-product
  app.get('/api/pos/reports/sales-by-product', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = `SELECT json_each.value as product_name, SUM(json_each.value->>'quantity') * 1 as qty_sold,
      SUM(json_each.value->>'unit_price') * SUM(json_each.value->>'quantity') as revenue
      FROM pos_transactions, json_each(pos_transactions.items)
      WHERE status = 'completed' AND type = 'sale'`;
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY json_each.value->>\'name\' ORDER BY revenue DESC LIMIT 50';
    try {
      const rows = db.prepare(sql).all(...params);
      res.json(rows);
    } catch {
      res.json([]);
    }
  });

  // GET /api/pos/reports/sales-by-category
  app.get('/api/pos/reports/sales-by-category', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = `SELECT json_each.value->>'category' as category, SUM(json_each.value->>'unit_price') * SUM(json_each.value->>'quantity') as revenue,
      COUNT(DISTINCT pos_transactions.id) as transactions
      FROM pos_transactions, json_each(pos_transactions.items)
      WHERE status = 'completed' AND type = 'sale'`;
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY category ORDER BY revenue DESC';
    try {
      const rows = db.prepare(sql).all(...params);
      res.json(rows);
    } catch {
      res.json([]);
    }
  });

  // GET /api/pos/reports/sales-by-payment
  app.get('/api/pos/reports/sales-by-payment', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = 'SELECT payment_method, SUM(total) as total, COUNT(*) as count FROM pos_transactions WHERE status = "completed" AND type = "sale"';
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY payment_method ORDER BY total DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/reports/sales-by-terminal
  app.get('/api/pos/reports/sales-by-terminal', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = 'SELECT terminal_id, SUM(total) as total_sales, COUNT(*) as transactions FROM pos_transactions WHERE status = "completed" AND type = "sale"';
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY terminal_id ORDER BY total_sales DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/reports/hourly
  app.get('/api/pos/reports/hourly', adminAuth, (req, res) => {
    const { date, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    const targetDate = date || new Date().toISOString().slice(0, 10);
    let sql = "SELECT strftime('%H', created_at) as hour, SUM(total) as total, COUNT(*) as count FROM pos_transactions WHERE date(created_at) = ? AND status = 'completed' AND type = 'sale'";
    const params = [targetDate];
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY hour ORDER BY hour';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/reports/transactions
  app.get('/api/pos/reports/transactions', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    let sql = 'SELECT * FROM pos_transactions WHERE status = "completed" AND type = "sale"';
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    const pid = page_id || resolvePageId(req);
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' ORDER BY created_at DESC LIMIT 500';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]') })));
  });

  // GET /api/pos/reports/sessions
  app.get('/api/pos/reports/sessions', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    let sql = 'SELECT * FROM pos_sessions WHERE 1=1';
    const params = [];
    if (date_from) { sql += ' AND date(opened_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(opened_at) <= ?'; params.push(date_to); }
    const pid = page_id || resolvePageId(req);
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' ORDER BY opened_at DESC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/reports/discounts
  app.get('/api/pos/reports/discounts', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = 'SELECT discount_code, COUNT(*) as uses, SUM(discount) as total_discount, SUM(total) as total_sales FROM pos_transactions WHERE status = "completed" AND type = "sale" AND discount_code IS NOT NULL AND discount_code != ""';
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' GROUP BY discount_code ORDER BY uses DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  // GET /api/pos/reports/taxes
  app.get('/api/pos/reports/taxes', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = 'SELECT SUM(tax) as total_tax, SUM(subtotal) as taxable_amount, COUNT(*) as transactions FROM pos_transactions WHERE status = "completed" AND type = "sale"';
    const params = [];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    const row = db.prepare(sql).get(...params);
    res.json({ total_tax: row.total_tax || 0, taxable_amount: row.taxable_amount || 0, transactions: row.transactions || 0 });
  });

  // GET /api/pos/reports/cash-drawer
  app.get('/api/pos/reports/cash-drawer', adminAuth, (req, res) => {
    const { date_from, date_to, page_id } = req.query;
    const pid = page_id || resolvePageId(req);
    let sql = 'SELECT * FROM pos_sessions WHERE status = "closed"';
    const params = [];
    if (date_from) { sql += ' AND date(closed_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(closed_at) <= ?'; params.push(date_to); }
    if (pid) { sql += ' AND page_id = ?'; params.push(pid); }
    sql += ' ORDER BY closed_at DESC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    const totalExpected = rows.reduce((s, r) => s + (parseFloat(r.opening_cash) + parseFloat(r.total_sales) - parseFloat(r.total_refunds) - parseFloat(r.closing_cash)), 0);
    res.json({ sessions: rows, total_variance: Math.round(totalExpected * 100) / 100 });
  });

  // Broadcast helper for kitchen updates
  function broadcastWs(msg, pageId) {
    if (typeof broadcast === 'function') {
      broadcast(msg, pageId);
    }
  }

  // ──────────────────────────────────────────────────────────────────────
  // PHARMA INTEGRATION: Prescription-POS Bridge
  // ──────────────────────────────────────────────────────────────────────

  // POST /api/pos/pharma/rx-sale — Create a POS transaction linked to a prescription
  registerRoute('post', '/api/pos/pharma/rx-sale', requireAuth, (req, res) => {
  try {
    const { prescription_id, customer_id, customer_name, customer_phone, payment_method, items, session_id, terminal_id, notes } = req.body;
    if (!prescription_id) return res.status(400).json({ error: 'prescription_id is required' });
    if (!items || !Array.isArray(items) || items.length === 0) return res.status(400).json({ error: 'items array is required' });

    // Fetch prescription
    const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(prescription_id);
    if (!rx) return res.status(404).json({ error: 'Prescription not found' });
    if (rx.status === 'filled') return res.status(400).json({ error: 'Prescription already filled' });
    if (rx.status === 'cancelled') return res.status(400).json({ error: 'Prescription is cancelled' });

    // Resolve session
    let session = null;
    if (session_id) {
      session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(session_id);
    }
    if (!session) {
      const tRow = terminal_id ? db.prepare('SELECT * FROM pos_terminals WHERE id = ?').get(terminal_id) : null;
      const tid = terminal_id || '';
      const pid = tRow ? tRow.page_id : (req.user?.page_id || '');
      const openSess = db.prepare('SELECT * FROM pos_sessions WHERE terminal_id = ? AND status = "open" ORDER BY opened_at DESC LIMIT 1').get(tid);
      if (openSess) {
        session = openSess;
      } else {
        const sid = uuidv4 ? uuidv4() : require('crypto').randomUUID();
        db.prepare('INSERT INTO pos_sessions (id, terminal_id, page_id, cashier_id, opening_cash, status) VALUES (?, ?, ?, ?, 0, "open")')
          .run(sid, tid, pid, req.user?.id || '');
        session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(sid);
      }
    }

    const pageId = session.page_id || req.user?.page_id || '';
    const txnId = generateId();
    const txnNumber = generateTransactionNumber(db);
    const now = new Date().toISOString();

    // Build transaction items (enrich with unit_price, drug references)
    const txnItems = items.map(it => ({
      item_id: it.drug_id || it.item_id || '',
      sku: it.sku || '',
      name: it.drug_name || it.name || '',
      quantity: parseInt(it.quantity) || 1,
      unit_price: parseFloat(it.price) || 0,
      drug_id: it.drug_id || '',
      batch_id: it.batch_id || '',
      category: it.category || 'Pharmacy'
    }));

    // Calculate totals
    const subtotal = txnItems.reduce((s, i) => s + (i.quantity * i.unit_price), 0);
    const taxRate = 0;
    const tax = 0;
    const discount = 0;
    const total = subtotal;

    const t = db.transaction(() => {
      // Insert POS transaction (type = "rx_sale")
      db.prepare(
        `INSERT INTO pos_transactions
        (id, session_id, terminal_id, page_id, transaction_number, type, status,
         customer_id, customer_name, customer_phone, subtotal, tax, discount, total,
         amount_paid, change_due, payment_method, payment_status, items, notes, metadata)
        VALUES (?, ?, ?, ?, ?, 'rx_sale', 'completed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?)`
      ).run(txnId, session.id, terminal_id || '', pageId, txnNumber,
        customer_id || rx.customer_id || '', customer_name || rx.patient_name || '', customer_phone || rx.patient_phone || '',
        subtotal, tax, discount, total, total, 0, payment_method || 'cash',
        JSON.stringify(txnItems), notes || 'Prescription POS sale', JSON.stringify({ prescription_id, rx_number: rx.rx_number || rx.prescription_number }));

      // Deduct stock from drug_batches (FIFO)
      for (const item of txnItems) {
        if (!item.drug_id) continue;
        let remaining = item.quantity;
        const batches = db.prepare(
          'SELECT * FROM drug_batches WHERE drug_id = ? AND quantity_available > 0 ORDER BY expiry_date ASC, created_at ASC'
        ).all(item.drug_id);
        for (const batch of batches) {
          if (remaining <= 0) break;
          const take = Math.min(remaining, batch.quantity_available);
          const newQty = batch.quantity_available - take;
          db.prepare('UPDATE drug_batches SET quantity_available = ? WHERE id = ?').run(newQty, batch.id);
          // Log stock movement
          const moveId = generateId();
          db.prepare(
            'INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, reference_type, reference_id, quantity, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
          ).run(moveId, item.drug_id, '', 'sale', 'rx_sale', txnId, -take, `Prescription dispensed: ${txnNumber}`);
          remaining -= take;
        }
        if (remaining > 0) {
          console.warn(`[pharma] Insufficient stock for drug ${item.drug_id}: needed ${item.quantity}, fulfilled ${item.quantity - remaining}`);
        }
      }

      // Mark prescription as filled
      db.prepare('UPDATE prescriptions SET status = "filled", filled_at = ?, filled_by = ? WHERE id = ?')
        .run(now, req.user?.id || '', prescription_id);

      // Update session totals
      db.prepare(
        'UPDATE pos_sessions SET total_sales = total_sales + ?, total_transactions = total_transactions + 1 WHERE id = ?'
      ).run(total, session.id);

      return txnId;
    });

    const createdId = t();
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(createdId);

    // Audit
    try { audit(req, 'pharma_rx_sale', { transactionId: createdId, prescription_id, total }); } catch (_) {}

    // Send WhatsApp notification if enabled
    try {
      if (rx.patient_phone && typeof sendWhatsApp === 'function') {
        sendWhatsApp(rx.patient_phone, `Your prescription ${rx.rx_number || rx.prescription_number || ''} has been filled. Total: $${total.toFixed(2)}. Thank you.`);
      }
    } catch (_) { /* notification failure is non-critical */ }

    res.json({ transaction: { ...txn, items: safeParse(txn.items, '[]') }, prescription_id, filled: true });
  } catch (err) {
    console.error('[pharma] rx-sale error:', err.message);
    res.status(500).json({ error: 'Failed to process prescription sale', detail: err.message });
  }
});

// GET /api/pos/pharma/pending-rx — List prescriptions ready for POS fill
registerRoute('get', '/api/pos/pharma/pending-rx', requireAuth, (req, res) => {
  try {
    const pid = req.user?.page_id || '';
    let sql = `SELECT p.*, c.name as customer_name, c.phone as customer_phone,
                GROUP_CONCAT(json_object(
                  'drug_id', pd.drug_id,
                  'drug_name', d.name,
                  'dosage', pd.dosage,
                  'quantity', pd.quantity,
                  'instructions', pd.instructions
                )) as drugs
                FROM prescriptions p
                LEFT JOIN customers c ON c.id = p.customer_id
                LEFT JOIN prescription_drugs pd ON pd.prescription_id = p.id
                LEFT JOIN drugs d ON d.id = pd.drug_id
                WHERE p.status = 'verified'`;
    const params = [];
    if (pid) { sql += ' AND p.page_id = ?'; params.push(pid); }
    sql += ' GROUP BY p.id ORDER BY p.prescribed_at ASC LIMIT 100';

    const rows = db.prepare(sql).all(...params);
    const result = rows.map(r => ({
      ...r,
      drugs: safeParse(r.drugs || '[]', '[]')
    }));
    json(res, result);
  } catch (err) {
    console.error('[pharma] pending-rx error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pos/pharma/rx-return — Process a prescription-based return
registerRoute('post', '/api/pos/pharma/rx-return', requireAuth, (req, res) => {
  try {
    const { prescription_id, transaction_id, reason, restock } = req.body;
    if (!prescription_id) return res.status(400).json({ error: 'prescription_id is required' });

    const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(prescription_id);
    if (!rx) return res.status(404).json({ error: 'Prescription not found' });

    const txn = transaction_id ? db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(transaction_id) : null;
    if (transaction_id && !txn) return res.status(404).json({ error: 'Transaction not found' });

    const returnId = generateId();
    const returnNumber = `RX-RET-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;

    const t = db.transaction(() => {
      db.prepare(
        'INSERT INTO pos_returns (id, original_transaction_id, return_number, customer_id, customer_name, reason, refund_method, refund_amount, items, status, processed_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(returnId, transaction_id || '', returnNumber, rx.customer_id || '', rx.patient_name || '', reason || '', 'original', 0, JSON.stringify([]), 'processed', req.user?.id || '');

      // Re-mark prescription as verified (restocked if requested)
      if (restock) {
        db.prepare("UPDATE prescriptions SET status = 'verified', filled_at = NULL, filled_by = NULL WHERE id = ?").run(prescription_id);
      } else {
        db.prepare("UPDATE prescriptions SET status = 'returned', return_reason = ? WHERE id = ?").run(reason || '', prescription_id);
      }

      // Log adverse event if reason flagged
      if (reason && (reason.toLowerCase().includes('adverse') || reason.toLowerCase().includes('side effect'))) {
        const aeId = generateId();
        const aeNumber = generateEventNumber();
        db.prepare(
          'INSERT INTO adverse_events (id, page_id, prescription_id, event_number, severity, description, reported_by, reported_at) VALUES (?, ?, ?, ?, ?, ?, ?, datetime("now"))'
        ).run(aeId, req.user?.page_id || '', prescription_id, aeNumber, 'moderate', reason, req.user?.id || '');
      }
    });

    t();
    try { audit(req, 'pharma_rx_return', { returnId, prescription_id, transaction_id, restock }); } catch (_) {}
    res.json({ return_id: returnId, return_number: returnNumber, restocked: !!restock });
  } catch (err) {
    console.error('[pharma] rx-return error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/pharma/dispensing-log — Today's prescription dispensing log
registerRoute('get', '/api/pos/pharma/dispensing-log', requireAuth, (req, res) => {
  try {
    const pid = req.user?.page_id || '';
    const today = new Date().toISOString().slice(0, 10);
    let sql = `SELECT p.id as prescription_id, p.rx_number, p.prescription_number, p.prescribed_at, p.filled_at,
                p.status, p.patient_name, p.patient_phone, c.name as customer_name,
                pt.transaction_number, pt.total, pt.payment_method,
                json_group_array(
                  json_object(
                    'drug_id', pd.drug_id,
                    'drug_name', d.name,
                    'quantity', pd.quantity
                  )
                ) as drugs
                FROM prescriptions p
                LEFT JOIN customers c ON c.id = p.customer_id
                LEFT JOIN pos_transactions pt ON json_extract(pt.metadata, '$.prescription_id') = p.id AND pt.type = 'rx_sale'
                LEFT JOIN prescription_drugs pd ON pd.prescription_id = p.id
                LEFT JOIN drugs d ON d.id = pd.drug_id
                WHERE date(p.filled_at) = ? AND p.status = 'filled'`;
    const params = [today];
    if (pid) { sql += ' AND p.page_id = ?'; params.push(pid); }
    sql += ' GROUP BY p.id ORDER BY p.filled_at DESC LIMIT 200';

    try {
      const rows = db.prepare(sql).all(...params);
      res.json(rows.map(r => ({ ...r, drugs: safeParse(r.drugs || '[]', '[]') })));
    } catch (_) {
      // Fallback if JSON functions or tables are not available
      const rows = db.prepare(
        'SELECT * FROM prescriptions WHERE date(filled_at) = ? AND status = "filled" ORDER BY filled_at DESC LIMIT 200',
        [today]
      ).all();
      res.json(rows);
    }
  } catch (err) {
    console.error('[pharma] dispensing-log error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
  }



// ============================================================
//  INDUSTRY-INTEGRATED POS SECTION
// ============================================================

// ── Industry config tables ──────────────────────────────────
db.exec(`
CREATE TABLE IF NOT EXISTS industry_pos_config (
  id TEXT PRIMARY KEY,
  industry_key TEXT NOT NULL UNIQUE,
  receipt_format TEXT DEFAULT 'standard',
  show_tax_breakdown INTEGER DEFAULT 1,
  tax_type TEXT DEFAULT 'gst',
  show_discount INTEGER DEFAULT 1,
  show_loyalty INTEGER DEFAULT 0,
  tip_enabled INTEGER DEFAULT 0,
  custom_fields TEXT DEFAULT '[]',
  payment_methods TEXT DEFAULT '[]',
  bill_template TEXT DEFAULT 'standard',
  signature_required INTEGER DEFAULT 0,
  gst_inclusive INTEGER DEFAULT 1,
  hsn_code_required INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pos_industry_transactions (
  id TEXT PRIMARY KEY,
  industry_key TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  customer_id TEXT,
  amount REAL NOT NULL,
  tax_amount REAL DEFAULT 0,
  discount_amount REAL DEFAULT 0,
  total_amount REAL NOT NULL,
  currency TEXT DEFAULT 'INR',
  payment_split TEXT DEFAULT '{}',
  industry_metadata TEXT DEFAULT '{}',
  status TEXT DEFAULT 'pending',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pos_payment_methods (
  id TEXT PRIMARY KEY,
  industry_key TEXT NOT NULL,
  method_name TEXT NOT NULL,
  method_type TEXT NOT NULL,
  icon TEXT DEFAULT '',
  enabled INTEGER DEFAULT 1,
  surcharge_pct REAL DEFAULT 0,
  processing_fee REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pos_receipts (
  id TEXT PRIMARY KEY,
  transaction_id TEXT NOT NULL,
  receipt_format TEXT DEFAULT 'standard',
  template_data TEXT DEFAULT '{}',
  qr_code_data TEXT DEFAULT '',
  email_sent INTEGER DEFAULT 0,
  sms_sent INTEGER DEFAULT 0,
  printed INTEGER DEFAULT 0,
  print_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pos_table_management (
  id TEXT PRIMARY KEY,
  industry_key TEXT NOT NULL,
  table_number TEXT,
  capacity INTEGER,
  floor_number INTEGER,
  status TEXT DEFAULT 'available',
  server_id TEXT,
  order_id TEXT,
  occupied_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pos_kitchen_tickets (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  station TEXT NOT NULL,
  status TEXT DEFAULT 'new',
  priority INTEGER DEFAULT 0,
  estimated_completion_at TEXT,
  completed_at TEXT,
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_pos_industry_txn_key ON pos_industry_transactions(industry_key);
CREATE INDEX IF NOT EXISTS idx_pos_payment_methods_key ON pos_payment_methods(industry_key);
CREATE INDEX IF NOT EXISTS idx_pos_receipts_txn ON pos_receipts(transaction_id);
CREATE INDEX IF NOT EXISTS idx_pos_table_mgmt_key ON pos_table_management(industry_key);
CREATE INDEX IF NOT EXISTS idx_pos_kitchen_tickets_order ON pos_kitchen_tickets(order_id);
`);

// ── Helpers: industry payment methods ────────────────────────
function getIndustryPaymentMethods(industryKey) {
  const methods = {
    ecommerce_retail: ['Cash','UPI','Debit Card','Credit Card','Net Banking','EMI','COD','Wallet','Gift Card'],
    hospitality_hotels: ['Cash','Credit Card','Debit Card','UPI','Corporate','BNPL','Wallet'],
    healthcare_pharma: ['Cash','Insurance TPA','UPI','Card','Pay at Hospital'],
    automotive: ['Cash','Loan/Finance','Credit Card','Debit Card','UPI','Insurance Claim','Cashback'],
    restaurant_food: ['Cash','UPI','Card','Paytm','Swiggy Money','Zomato Pay'],
    education_edtech: ['Online Transfer','EMI','UPI','Card','Loan','Scholarship Credit'],
    real_estate: ['Bank Transfer','Cheque','Demand Draft','Home Loan','RTGS','NEFT','UPI'],
    government_digital: ['Net Banking','Card','UPI','BHIM','Demand Draft','Challan'],
    ngo_social: ['UPI','Card','Net Banking','NEFT','Cheque','Cash','Paytm','Google Pay','Cash Pickup','80G'],
    insurance: ['UPI','Card','Net Banking','NEFT','Cheque','Auto-Debit','EMI','Paytm']
  };
  return methods[industryKey] || ['Cash','Card','UPI','Net Banking'];
}

function getIndustryReceiptTemplate(industryKey) {
  const templates = {
    pharmacy: { showBatchNumber: true, showExpiry: true, showNDC: true, showPrescriber: true, showPatientDOB: true, gst_label: 'GST', showSignature: true },
    ecommerce: { showHSN: true, showDiscount: true, showSubtotal: true, showDelivery: true, gst_label: 'GST', showSignature: false },
    automotive: { showVIN: true, showModel: true, showServiceType: true, showWarranty: true, gst_label: 'GST', showSignature: true, showStamp: true },
    restaurant: { showTableNumber: true, showServerName: true, showTip: true, gst_label: 'GST', showSignature: false },
    healthcare: { showPatientInfo: true, showDiagnosis: true, showInsurance: true, showTPA: true, gst_label: 'GST', showSignature: true, showStamp: true },
    jewelry: { showHallmark: true, showCarat: true, showCertNumber: true, showMakingCharges: true, gst_label: 'GST', showSignature: true },
    education: { showStudentName: true, showCourse: true, showInstallment: true, showScholarship: true, gst_label: 'GST', showSignature: false },
    real_estate: { showProjectName: true, showUnitNumber: true, showAgreementValue: true, showToken: true, showStampDuty: true, gst_label: 'GST', showSignature: true },
    hospitality: { showRoomNumber: true, showGuestName: true, showCheckInOut: true, showRoomService: true, gst_label: 'GST', showSignature: false },
    manufacturing: { showPONumber: true, showBatchNumber: true, showItemCode: true, showHSN: true, gst_label: 'GST', showSignature: false }
  };
  return templates[industryKey] || { gst_label: 'GST', showSignature: false };
}

function getIndustryFields(industryKey) {
  const fields = {
    ecommerce_retail: [
      { key: 'order_id', label: 'Order ID', type: 'text', required: true },
      { key: 'coupon_code', label: 'Coupon Code', type: 'text' },
      { key: 'delivery_type', label: 'Delivery Type', type: 'select', options: ['Home Delivery','Store Pickup','Same-Day','Express'] },
      { key: 'gift_wrap', label: 'Gift Wrap', type: 'checkbox' },
      { key: 'loyalty_points_used', label: 'Loyalty Points Used', type: 'number' },
      { key: 'shipping_address', label: 'Shipping Address', type: 'textarea' }
    ],
    restaurant_food: [
      { key: 'table_number', label: 'Table Number', type: 'text' },
      { key: 'server_name', label: 'Server', type: 'text' },
      { key: 'dietary_preferences', label: 'Dietary Preferences', type: 'multiselect', options: ['Vegetarian','Vegan','Gluten-Free','Halal','Jain'] },
      { key: 'tip_amount', label: 'Tip Amount', type: 'number' },
      { key: 'spice_level', label: 'Spice Level', type: 'select', options: ['Mild','Medium','Hot','Extra Hot'] }
    ],
    healthcare_pharma: [
      { key: 'patient_id', label: 'Patient ID', type: 'text', required: true },
      { key: 'patient_name', label: 'Patient Name', type: 'text', required: true },
      { key: 'prescription_id', label: 'Prescription ID', type: 'text' },
      { key: 'doctor_name', label: 'Doctor', type: 'text' },
      { key: 'insurance_provider', label: 'Insurance Provider', type: 'select', options: [] },
      { key: 'claim_number', label: 'Claim Number', type: 'text' },
      { key: 'tpa_share', label: 'TPA Share', type: 'number' },
      { key: 'patient_share', label: 'Patient Share', type: 'number' }
    ],
    automotive: [
      { key: 'vin', label: 'VIN / Chassis', type: 'text' },
      { key: 'vehicle_model', label: 'Model', type: 'text' },
      { key: 'service_type', label: 'Service Type', type: 'select', options: ['Periodic','Repair','Accidental','Warranty','Free Service'] },
      { key: 'odometer_reading', label: 'Odometer (km)', type: 'number' },
      { key: 'advisor_name', label: 'Service Advisor', type: 'text' },
      { key: 'next_service_due', label: 'Next Service Due', type: 'date' }
    ],
    gems_jewelry: [
      { key: 'item_sku', label: 'Item SKU', type: 'text', required: true },
      { key: 'hallmark_id', label: 'BIS Hallmark', type: 'text' },
      { key: 'carat_weight', label: 'Carat Weight', type: 'number' },
      { key: 'metal_type', label: 'Metal Type', type: 'select', options: ['Gold','Silver','Platinum','Rose Gold','White Gold'] },
      { key: 'making_charges', label: 'Making Charges', type: 'number' },
      { key: 'certificate_no', label: 'Certificate Number', type: 'text' }
    ],
    education_edtech: [
      { key: 'student_id', label: 'Student ID', type: 'text' },
      { key: 'student_name', label: 'Student Name', type: 'text', required: true },
      { key: 'course_name', label: 'Course', type: 'select', options: [] },
      { key: 'installment_number', label: 'Installment #', type: 'number' },
      { key: 'scholarship_credit', label: 'Scholarship Credit', type: 'number' },
      { key: 'parent_name', label: 'Parent Name', type: 'text' }
    ],
    real_estate: [
      { key: 'project_name', label: 'Project', type: 'select', options: [] },
      { key: 'unit_number', label: 'Unit / Flat', type: 'text', required: true },
      { key: 'buyer_name', label: 'Buyer', type: 'text', required: true },
      { key: 'agreement_value', label: 'Agreement Value', type: 'number', required: true },
      { key: 'token_amount', label: 'Token Amount', type: 'number' },
      { key: 'stamp_duty', label: 'Stamp Duty', type: 'number' },
      { key: 'rera_registration', label: 'RERA Reg No.', type: 'text' }
    ]
  };
  return fields[industryKey] || [];
}

// ══════════════════════════════════════════════════════════
//  INDUSTRY POS CONFIG
// ══════════════════════════════════════════════════════════

// GET /api/pos/industries/:key/config
registerRoute('get', '/api/pos/industries/:key/config', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    let row = db.prepare('SELECT * FROM industry_pos_config WHERE industry_key = ?').get(key);
    if (!row) {
      const id = idGen();
      db.prepare(
        'INSERT INTO industry_pos_config (id, industry_key, payment_methods) VALUES (?, ?, ?)'
      ).run(id, key, JSON.stringify(getIndustryPaymentMethods(key)));
      row = db.prepare('SELECT * FROM industry_pos_config WHERE industry_key = ?').get(key);
    }
    res.json({
      ...row,
      custom_fields: safeParse(row.custom_fields, '[]'),
      payment_methods: safeParse(row.payment_methods, '[]')
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/pos/industries/:key/config
registerRoute('put', '/api/pos/industries/:key/config', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const existing = db.prepare('SELECT * FROM industry_pos_config WHERE industry_key = ?').get(key);
    const {
      receipt_format, show_tax_breakdown, tax_type, show_discount, show_loyalty,
      tip_enabled, custom_fields, payment_methods, bill_template,
      signature_required, gst_inclusive, hsn_code_required
    } = req.body;

    if (!existing) {
      const id = idGen();
      db.prepare(
        `INSERT INTO industry_pos_config (id, industry_key, receipt_format, show_tax_breakdown, tax_type,
         show_discount, show_loyalty, tip_enabled, custom_fields, payment_methods, bill_template,
         signature_required, gst_inclusive, hsn_code_required)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(id, key, receipt_format || 'standard', show_tax_breakdown !== undefined ? (show_tax_breakdown ? 1 : 0) : 1,
        tax_type || 'gst', show_discount !== undefined ? (show_discount ? 1 : 0) : 1,
        show_loyalty ? 1 : 0, tip_enabled ? 1 : 0,
        JSON.stringify(custom_fields || []), JSON.stringify(payment_methods || []),
        bill_template || 'standard', signature_required ? 1 : 0,
        gst_inclusive !== undefined ? (gst_inclusive ? 1 : 0) : 1, hsn_code_required ? 1 : 0);
    } else {
      db.prepare(
        `UPDATE industry_pos_config SET receipt_format=?, show_tax_breakdown=?, tax_type=?,
         show_discount=?, show_loyalty=?, tip_enabled=?, custom_fields=?, payment_methods=?,
         bill_template=?, signature_required=?, gst_inclusive=?, hsn_code_required=?
         WHERE industry_key=?`
      ).run(receipt_format || existing.receipt_format, show_tax_breakdown !== undefined ? (show_tax_breakdown ? 1 : 0) : existing.show_tax_breakdown,
        tax_type || existing.tax_type, show_discount !== undefined ? (show_discount ? 1 : 0) : existing.show_discount,
        show_loyalty !== undefined ? (show_loyalty ? 1 : 0) : existing.show_loyalty,
        tip_enabled !== undefined ? (tip_enabled ? 1 : 0) : existing.tip_enabled,
        JSON.stringify(custom_fields !== undefined ? custom_fields : safeParse(existing.custom_fields, '[]')),
        JSON.stringify(payment_methods !== undefined ? payment_methods : safeParse(existing.payment_methods, '[]')),
        bill_template || existing.bill_template,
        signature_required !== undefined ? (signature_required ? 1 : 0) : existing.signature_required,
        gst_inclusive !== undefined ? (gst_inclusive ? 1 : 0) : existing.gst_inclusive,
        hsn_code_required !== undefined ? (hsn_code_required ? 1 : 0) : existing.hsn_code_required,
        key);
    }
    res.json({ message: 'Config saved' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/industries/:key/fields
registerRoute('get', '/api/pos/industries/:key/fields', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const cfg = db.prepare('SELECT custom_fields FROM industry_pos_config WHERE industry_key = ?').get(key);
    const dynamicFields = cfg ? safeParse(cfg.custom_fields, '[]') : [];
    const staticFields = getIndustryFields(key);
    res.json({ dynamicFields, staticFields, all: [...staticFields, ...dynamicFields] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/industries/:key/payment-methods
registerRoute('get', '/api/pos/industries/:key/payment-methods', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const cfg = db.prepare('SELECT payment_methods FROM industry_pos_config WHERE industry_key = ?').get(key);
    const configured = cfg ? safeParse(cfg.payment_methods, '[]') : [];
    if (configured.length > 0) {
      res.json({ payment_methods: configured, source: 'config' });
    } else {
      const defaults = getIndustryPaymentMethods(key);
      res.json({ payment_methods: defaults, source: 'default' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pos/payment-methods
registerRoute('post', '/api/pos/payment-methods', requireAuth, (req, res) => {
  try {
    const { industry_key, method_name, method_type, icon, enabled, surcharge_pct, processing_fee } = req.body;
    if (!industry_key || !method_name) return res.status(400).json({ error: 'industry_key and method_name are required' });
    const id = idGen();
    db.prepare(
      'INSERT INTO pos_payment_methods (id, industry_key, method_name, method_type, icon, enabled, surcharge_pct, processing_fee) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(id, industry_key, method_name, method_type || 'custom', icon || '', enabled !== undefined ? (enabled ? 1 : 0) : 1, parseFloat(surcharge_pct) || 0, parseFloat(processing_fee) || 0);
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/pos/payment-methods/:id
registerRoute('put', '/api/pos/payment-methods/:id', requireAuth, (req, res) => {
  try {
    const { method_name, method_type, icon, enabled, surcharge_pct, processing_fee } = req.body;
    db.prepare(
      'UPDATE pos_payment_methods SET method_name=?, method_type=?, icon=?, enabled=?, surcharge_pct=?, processing_fee=? WHERE id=?'
    ).run(method_name, method_type || 'custom', icon || '', enabled !== undefined ? (enabled ? 1 : 0) : 1, parseFloat(surcharge_pct) || 0, parseFloat(processing_fee) || 0, req.params.id);
    res.json({ message: 'Updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/pos/payment-methods/:id
registerRoute('delete', '/api/pos/payment-methods/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM pos_payment_methods WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════════
//  INDUSTRY TRANSACTION TYPES
// ══════════════════════════════════════════════════════════

const INDUSTRY_TRANSACTION_TYPES = {
  ecommerce_retail: ['retail','wholesale','b2b'],
  hospitality_hotels: ['check-in','check-out','room-service','spa','laundry'],
  healthcare_pharma: ['retail','wholesale','b2b','service','donation'],
  automotive: ['retail','service','b2b','commission'],
  restaurant_food: ['dine-in','takeaway','delivery','bar-tab'],
  education_edtech: ['retail','service','wholesale','b2b'],
  real_estate: ['retail','service','commission','b2b'],
  government_digital: ['retail','service','wholesale','b2b'],
  ngo_social: ['donation','retail','service','commission'],
  insurance: ['retail','service','wholesale','commission','b2b']
};

// GET /api/pos/industries/:key/transaction-types
registerRoute('get', '/api/pos/industries/:key/transaction-types', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const types = INDUSTRY_TRANSACTION_TYPES[key] || ['retail','service','wholesale'];
    res.json({ transaction_types: types });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/industries/:key/receipt-template
registerRoute('get', '/api/pos/industries/:key/receipt-template', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const template = getIndustryReceiptTemplate(key);
    const cfg = db.prepare('SELECT receipt_format, bill_template FROM industry_pos_config WHERE industry_key = ?').get(key);
    res.json({ ...template, receipt_format: cfg?.receipt_format || 'standard', bill_template: cfg?.bill_template || 'standard' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════════
//  INDUSTRY-SPECIFIC OPERATIONS
// ══════════════════════════════════════════════════════════

// GET /api/pos/restaurant/tables
registerRoute('get', '/api/pos/restaurant/tables', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const industryKey = key || 'restaurant_food';
    const rows = db.prepare(
      'SELECT * FROM pos_table_management WHERE industry_key = ? ORDER BY floor_number, table_number'
    ).all(industryKey);
    res.json(rows.map(r => ({
      ...r,
      occupied_at: r.occupied_at ? new Date(r.occupied_at).toISOString() : null,
      created_at: r.created_at ? new Date(r.created_at).toISOString() : null
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/pos/restaurant/tables/:id
registerRoute('put', '/api/pos/restaurant/tables/:id', requireAuth, (req, res) => {
  try {
    const { status, server_id, order_id, table_number, capacity, floor_number } = req.body;
    const table = db.prepare('SELECT * FROM pos_table_management WHERE id = ?').get(req.params.id);
    if (!table) return res.status(404).json({ error: 'Table not found' });
    const updates = { status, server_id, order_id, table_number, capacity, floor_number };
    const setClauses = [];
    const values = [];
    for (const [col, val] of Object.entries(updates)) {
      if (val !== undefined) { setClauses.push(`${col} = ?`); values.push(val); }
    }
    if (status === 'occupied' && !table.occupied_at) setClauses.push('occupied_at = datetime("now")');
    if (status === 'available' && table.occupied_at) setClauses.push('occupied_at = NULL');
    values.push(req.params.id);
    db.prepare(`UPDATE pos_table_management SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);
    res.json({ message: 'Table updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/restaurant/kitchen-tickets
registerRoute('get', '/api/pos/restaurant/kitchen-tickets', requireAuth, (req, res) => {
  try {
    const { status, station } = req.query;
    let sql = 'SELECT * FROM pos_kitchen_tickets WHERE 1=1';
    const params = [];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (station) { sql += ' AND station = ?'; params.push(station); }
    sql += ' ORDER BY priority DESC, created_at ASC LIMIT 100';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pos/restaurant/kitchen-tickets
registerRoute('post', '/api/pos/restaurant/kitchen-tickets', requireAuth, (req, res) => {
  try {
    const { order_id, station, priority, notes, items } = req.body;
    if (!order_id) return res.status(400).json({ error: 'order_id is required' });
    const id = idGen();
    db.prepare(
      'INSERT INTO pos_kitchen_tickets (id, order_id, station, priority, notes) VALUES (?, ?, ?, ?, ?)'
    ).run(id, order_id, station || 'kitchen', priority || 0, notes || '');
    res.json({ id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/pos/kitchen-tickets/:id
registerRoute('put', '/api/pos/kitchen-tickets/:id', requireAuth, (req, res) => {
  try {
    const { status, priority, notes, estimated_completion_at, completed_at } = req.body;
    const updates = { status, priority, notes, estimated_completion_at, completed_at };
    const setClauses = [];
    const values = [];
    for (const [col, val] of Object.entries(updates)) {
      if (val !== undefined) { setClauses.push(`${col} = ?`); values.push(val); }
    }
    if (status === 'ready' || status === 'served') setClauses.push('completed_at = datetime("now")');
    values.push(req.params.id);
    db.prepare(`UPDATE pos_kitchen_tickets SET ${setClauses.join(', ')} WHERE id = ?`).run(...values);
    res.json({ message: 'Kitchen ticket updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/healthcare/patient-bill
registerRoute('get', '/api/pos/healthcare/patient-bill', requireAuth, (req, res) => {
  try {
    const { patient_id, prescription_id } = req.query;
    let sql = `SELECT pt.*, p.patient_name, p.patient_phone, p.prescription_number, p.rx_number,
                json_group_array(
                  json_object(
                    'drug_id', pd.drug_id,
                    'drug_name', d.name,
                    'dosage', pd.dosage,
                    'quantity', pd.quantity,
                    'unit_price', (SELECT price FROM drugs WHERE id = pd.drug_id),
                    'instructions', pd.instructions
                  )
                ) as line_items
                FROM pos_transactions pt
                LEFT JOIN prescriptions p ON json_extract(pt.metadata, '$.prescription_id') = p.id
                LEFT JOIN prescription_drugs pd ON pd.prescription_id = p.id
                LEFT JOIN drugs d ON d.id = pd.drug_id
                WHERE pt.type = 'rx_sale'`;
    const params = [];
    if (patient_id) { sql += ' AND pt.customer_id = ?'; params.push(patient_id); }
    if (prescription_id) { sql += ' AND json_extract(pt.metadata, "$.prescription_id") = ?'; params.push(prescription_id); }
    sql += ' GROUP BY pt.id ORDER BY pt.created_at DESC LIMIT 50';
    try {
      const rows = db.prepare(sql).all(...params);
      res.json(rows.map(r => ({ ...r, line_items: safeParse(r.line_items || '[]', '[]') })));
    } catch (_) {
      const rows = db.prepare('SELECT * FROM pos_transactions WHERE type = "rx_sale" ORDER BY created_at DESC LIMIT 50').all();
      res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]') })));
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/automotive/service-invoice
registerRoute('get', '/api/pos/automotive/service-invoice', requireAuth, (req, res) => {
  try {
    const { transaction_id, vin } = req.query;
    let sql = `SELECT pt.*, json_extract(pt.metadata, '$.vin') as vin,
                json_extract(pt.metadata, '$.vehicle_model') as vehicle_model,
                json_extract(pt.metadata, '$.service_type') as service_type,
                json_extract(pt.metadata, '$.odometer_reading') as odometer_reading,
                json_extract(pt.metadata, '$.advisor_name') as advisor_name
                FROM pos_transactions pt WHERE pt.type IN ('service','sale')`;
    const params = [];
    if (transaction_id) { sql += ' AND pt.id = ?'; params.push(transaction_id); }
    if (vin) { sql += ' AND json_extract(pt.metadata, "$.vin") = ?'; params.push(vin); }
    sql += ' ORDER BY pt.created_at DESC LIMIT 50';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({ ...r, items: safeParse(r.items, '[]'), metadata: safeParse(r.metadata, '{}') })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════════
//  INDUSTRY CHECKOUT
// ══════════════════════════════════════════════════════════

// POST /api/pos/checkout
registerRoute('post', '/api/pos/checkout', requireAuth, (req, res) => {
  try {
    const {
      industry_key, transaction_type, session_id, terminal_id,
      customer_id, customer_name, customer_email, customer_phone,
      items, amount, tax_amount, discount_amount, total_amount,
      currency, payment_split, industry_metadata, notes
    } = req.body;

    if (!industry_key) return res.status(400).json({ error: 'industry_key is required' });
    if (!transaction_type) return res.status(400).json({ error: 'transaction_type is required' });
    if (!total_amount && total_amount !== 0) return res.status(400).json({ error: 'total_amount is required' });

    // Resolve session
    let session = null;
    if (session_id) {
      session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(session_id);
    }
    if (!session) {
      const tid = terminal_id || '';
      const tRow = terminal_id ? db.prepare('SELECT * FROM pos_terminals WHERE id = ?').get(terminal_id) : null;
      const pid = tRow ? tRow.page_id : (req.user?.page_id || '');
      const openSess = db.prepare(
        'SELECT * FROM pos_sessions WHERE terminal_id = ? AND status = "open" ORDER BY opened_at DESC LIMIT 1'
      ).get(tid);
      if (openSess) { session = openSess; } else {
        const sid = idGen();
        db.prepare('INSERT INTO pos_sessions (id, terminal_id, page_id, cashier_id, opening_cash, status) VALUES (?, ?, ?, ?, 0, "open")')
          .run(sid, tid, pid, req.user?.id || '');
        session = db.prepare('SELECT * FROM pos_sessions WHERE id = ?').get(sid);
      }
    }

    const pageId = session.page_id || req.user?.page_id || '';
    const txnId = idGen();
    const subtotal = parseFloat(amount) || 0;
    const tax = parseFloat(tax_amount) || 0;
    const discount = parseFloat(discount_amount) || 0;
    const total = parseFloat(total_amount) || subtotal + tax - discount;

    const t = db.transaction(() => {
      // Insert into industry transactions table
      db.prepare(
        `INSERT INTO pos_industry_transactions
        (id, industry_key, transaction_type, customer_id, amount, tax_amount, discount_amount,
         total_amount, currency, payment_split, industry_metadata, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'completed')`
      ).run(txnId, industry_key, transaction_type, customer_id || '', subtotal, tax, discount, total,
        currency || 'INR', JSON.stringify(payment_split || {}), JSON.stringify(industry_metadata || {}));

      // Also insert into main pos_transactions for unified reporting
      const txnNumber = generateTransactionNumber(db);
      db.prepare(
        `INSERT INTO pos_transactions
        (id, session_id, terminal_id, page_id, transaction_number, type, status,
         customer_id, customer_name, customer_email, customer_phone,
         subtotal, tax, discount, total, amount_paid, change_due,
         payment_method, payment_status, items, notes, metadata)
         VALUES (?, ?, ?, ?, ?, 'sale', 'completed', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'paid', ?, ?, ?)`
      ).run(txnId, session.id, terminal_id || '', pageId, txnNumber,
        customer_id || '', customer_name || '', customer_email || '', customer_phone || '',
        subtotal, tax, discount, total, total, 0, 'industry_checkout',
        JSON.stringify(items || []), notes || '', JSON.stringify({ industry_key, transaction_type, industry_metadata }));

      // Generate receipt
      const receiptId = idGen();
      const template = getIndustryReceiptTemplate(industry_key);
      const qrPayload = JSON.stringify({ txn_id: txnId, txn_number: txnNumber, total, currency: currency || 'INR' });
      db.prepare(
        'INSERT INTO pos_receipts (id, transaction_id, receipt_format, template_data, qr_code_data) VALUES (?, ?, ?, ?, ?)'
      ).run(receiptId, txnId, template.receipt_format || 'standard', JSON.stringify(template), qrPayload);

      // Update session totals
      db.prepare(
        'UPDATE pos_sessions SET total_sales = total_sales + ?, total_transactions = total_transactions + 1 WHERE id = ?'
      ).run(total, session.id);

      return { txnId, txnNumber, receiptId };
    });

    const result = t();
    try { audit(req, 'pos_industry_checkout', { txnId: result.txnId, industry_key, transaction_type, total }); } catch (_) {}

    res.json({
      message: 'Checkout completed',
      transaction_id: result.txnId,
      transaction_number: result.txnNumber,
      receipt_id: result.receiptId
    });
  } catch (err) {
    console.error('[pos/industry/checkout]', err.message);
    res.status(500).json({ error: 'Checkout failed', detail: err.message });
  }
});

// GET /api/pos/receipt/:transactionId
registerRoute('get', '/api/pos/receipt/:transactionId', requireAuth, (req, res) => {
  try {
    const { transactionId } = req.params;
    const receipt = db.prepare('SELECT * FROM pos_receipts WHERE transaction_id = ?').get(transactionId);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });

    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(transactionId);
    if (!txn) return res.status(404).json({ error: 'Transaction not found' });

    const industryTxn = db.prepare('SELECT * FROM pos_industry_transactions WHERE id = ?').get(transactionId);
    const industryKey = industryTxn?.industry_key || (safeParse(txn.metadata, '{}').industry_key || '');

    res.json({
      receipt: {
        ...receipt,
        template_data: safeParse(receipt.template_data, '{}')
      },
      transaction: {
        ...txn,
        items: safeParse(txn.items, '[]'),
        metadata: safeParse(txn.metadata, '{}')
      },
      industry_transaction: industryTxn || null,
      industry_key: industryKey
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════════
//  INDUSTRY RECEIPTS
// ══════════════════════════════════════════════════════════

// POST /api/pos/receipts/:id/print
registerRoute('post', '/api/pos/receipts/:id/print', requireAuth, (req, res) => {
  try {
    const receipt = db.prepare('SELECT * FROM pos_receipts WHERE id = ?').get(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    const newCount = (receipt.print_count || 0) + 1;
    db.prepare('UPDATE pos_receipts SET printed = 1, print_count = ? WHERE id = ?').run(newCount, req.params.id);
    res.json({ message: 'Printed', print_count: newCount });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pos/receipts/:id/email
registerRoute('post', '/api/pos/receipts/:id/email', requireAuth, (req, res) => {
  try {
    const receipt = db.prepare('SELECT * FROM pos_receipts WHERE transaction_id = ?').get(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(receipt.transaction_id);
    if (!txn || !txn.customer_email) return res.status(400).json({ error: 'No email on record' });
    db.prepare('UPDATE pos_receipts SET email_sent = 1 WHERE id = ?').run(receipt.id);
    try { if (typeof sendEmail === 'function') { sendEmail(txn.customer_email, `Receipt ${txn.transaction_number}`, JSON.stringify(safeParse(receipt.template_data, '{}'))); } } catch (_) {}
    res.json({ message: 'Email queued', sent_to: txn.customer_email });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pos/receipts/:id/sms
registerRoute('post', '/api/pos/receipts/:id/sms', requireAuth, (req, res) => {
  try {
    const receipt = db.prepare('SELECT * FROM pos_receipts WHERE transaction_id = ?').get(req.params.id);
    if (!receipt) return res.status(404).json({ error: 'Receipt not found' });
    const txn = db.prepare('SELECT * FROM pos_transactions WHERE id = ?').get(receipt.transaction_id);
    if (!txn || !txn.customer_phone) return res.status(400).json({ error: 'No phone on record' });
    db.prepare('UPDATE pos_receipts SET sms_sent = 1 WHERE id = ?').run(receipt.id);
    try { if (typeof sendWhatsApp === 'function') { sendWhatsApp(txn.customer_phone, `Receipt for ${txn.transaction_number}: Total $${txn.total.toFixed(2)}`); } } catch (_) {}
    res.json({ message: 'SMS queued', sent_to: txn.customer_phone });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════════════════
//  INDUSTRY REPORTS
// ══════════════════════════════════════════════════════════

// GET /api/pos/industries/:key/reports/summary
registerRoute('get', '/api/pos/industries/:key/reports/summary', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const { date_from, date_to } = req.query;
    let sql = `SELECT date(created_at) as date, SUM(total_amount) as total_sales, COUNT(*) as transaction_count,
                SUM(tax_amount) as total_tax, SUM(discount_amount) as total_discount
                FROM pos_industry_transactions WHERE industry_key = ? AND status = 'completed'`;
    const params = [key];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    sql += ' GROUP BY date(created_at) ORDER BY date DESC LIMIT 90';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/industries/:key/reports/by-type
registerRoute('get', '/api/pos/industries/:key/reports/by-type', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const { date_from, date_to } = req.query;
    let sql = `SELECT transaction_type, SUM(total_amount) as total_sales, COUNT(*) as count
                FROM pos_industry_transactions WHERE industry_key = ? AND status = 'completed'`;
    const params = [key];
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    sql += ' GROUP BY transaction_type ORDER BY total_sales DESC';
    res.json(db.prepare(sql).all(...params));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/pos/industries/:key/transactions
registerRoute('get', '/api/pos/industries/:key/transactions', requireAuth, (req, res) => {
  try {
    const { key } = req.params;
    const { transaction_type, status, customer_id, date_from, date_to } = req.query;
    let sql = 'SELECT * FROM pos_industry_transactions WHERE industry_key = ?';
    const params = [key];
    if (transaction_type) { sql += ' AND transaction_type = ?'; params.push(transaction_type); }
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    if (date_from) { sql += ' AND date(created_at) >= ?'; params.push(date_from); }
    if (date_to) { sql += ' AND date(created_at) <= ?'; params.push(date_to); }
    sql += ' ORDER BY created_at DESC LIMIT 200';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      payment_split: safeParse(r.payment_split, '{}'),
      industry_metadata: safeParse(r.industry_metadata, '{}')
    })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// ============================================================
//  EXPORT
// ============================================================

module.exports = {
  schema: POS_SCHEMA,
  seed: async function(db) {
    try {
      await seed(db);
    } catch (err) {
      console.error('POS seed error:', err.message);
    }
  },
  init: init
};
