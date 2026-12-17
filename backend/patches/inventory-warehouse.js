// ============================================================
//  BOOKME BACKEND – Inventory & Warehouse Management
//  Patch loaded by server.js from backend/patches/
//  Variables in scope: app, db, uuidv4, auth, audit, sendEmail,
//                     sendWhatsApp, broadcast
// ============================================================

// ============================================================
//  SCHEMA
// ============================================================

const INVENTORY_SCHEMA = `
-- Warehouses
CREATE TABLE IF NOT EXISTS warehouses (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  code TEXT,
  type TEXT DEFAULT 'main',
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'US',
  postal_code TEXT,
  phone TEXT,
  email TEXT,
  manager_id TEXT,
  capacity INTEGER DEFAULT 10000,
  used_capacity REAL DEFAULT 0,
  unit TEXT DEFAULT 'sqft',
  timezone TEXT DEFAULT 'UTC',
  settings TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Warehouse zones / aisles / racks
CREATE TABLE IF NOT EXISTS warehouse_zones (
  id TEXT PRIMARY KEY,
  warehouse_id TEXT NOT NULL,
  name TEXT NOT NULL,
  code TEXT,
  type TEXT DEFAULT 'storage',
  parent_zone_id TEXT,
  capacity INTEGER DEFAULT 1000,
  temperature_min REAL,
  temperature_max REAL,
  settings TEXT DEFAULT '{}',
  sort_order INTEGER DEFAULT 0,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Inventory items (master catalog)
CREATE TABLE IF NOT EXISTS inventory_items (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  sku TEXT UNIQUE,
  barcode TEXT,
  qr_code TEXT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  short_description TEXT,
  category TEXT,
  subcategory TEXT,
  brand TEXT,
  supplier_id TEXT,
  cost_price REAL DEFAULT 0,
  selling_price REAL DEFAULT 0,
  compare_price REAL,
  tax_rate REAL DEFAULT 0,
  unit TEXT DEFAULT 'pcs',
  weight REAL,
  dimensions TEXT DEFAULT '{}',
  images TEXT DEFAULT '[]',
  attributes TEXT DEFAULT '{}',
  tags TEXT DEFAULT '[]',
  min_stock_level INTEGER DEFAULT 0,
  max_stock_level INTEGER DEFAULT 1000,
  reorder_point INTEGER DEFAULT 10,
  reorder_quantity INTEGER DEFAULT 50,
  track_inventory INTEGER DEFAULT 1,
  track_by_serial INTEGER DEFAULT 0,
  track_by_batch INTEGER DEFAULT 0,
  expiry_tracking INTEGER DEFAULT 0,
  shelf_life_days INTEGER,
  hazardous INTEGER DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Stock levels per warehouse
CREATE TABLE IF NOT EXISTS stock_levels (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  zone_id TEXT,
  quantity_on_hand REAL DEFAULT 0,
  quantity_reserved REAL DEFAULT 0,
  quantity_available REAL DEFAULT 0,
  quantity_inbound REAL DEFAULT 0,
  quantity_outbound REAL DEFAULT 0,
  reorder_point INTEGER DEFAULT 0,
  last_counted_at TEXT,
  average_cost REAL DEFAULT 0,
  total_value REAL DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  UNIQUE(item_id, warehouse_id)
);

-- Stock movements / transactions
CREATE TABLE IF NOT EXISTS stock_movements (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  warehouse_id TEXT NOT NULL,
  zone_id TEXT,
  movement_type TEXT NOT NULL,
  reference_type TEXT,
  reference_id TEXT,
  quantity REAL NOT NULL,
  unit_cost REAL DEFAULT 0,
  total_cost REAL DEFAULT 0,
  batch_number TEXT,
  serial_number TEXT,
  expiry_date TEXT,
  from_warehouse_id TEXT,
  to_warehouse_id TEXT,
  notes TEXT DEFAULT '',
  created_by TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Purchase orders
CREATE TABLE IF NOT EXISTS purchase_orders (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  po_number TEXT UNIQUE,
  supplier_id TEXT,
  warehouse_id TEXT,
  status TEXT DEFAULT 'draft',
  order_date TEXT DEFAULT (datetime('now')),
  expected_date TEXT,
  received_date TEXT,
  subtotal REAL DEFAULT 0,
  tax REAL DEFAULT 0,
  shipping REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  total REAL DEFAULT 0,
  notes TEXT DEFAULT '',
  approved_by TEXT,
  approved_at TEXT,
  cancelled_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Purchase order items
CREATE TABLE IF NOT EXISTS purchase_order_items (
  id TEXT PRIMARY KEY,
  po_id TEXT NOT NULL,
  item_id TEXT,
  description TEXT NOT NULL,
  sku TEXT,
  quantity REAL NOT NULL,
  received_quantity REAL DEFAULT 0,
  unit_cost REAL DEFAULT 0,
  tax_rate REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  total REAL DEFAULT 0,
  notes TEXT DEFAULT ''
);

-- Suppliers
CREATE TABLE IF NOT EXISTS suppliers (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  code TEXT,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT DEFAULT 'US',
  postal_code TEXT,
  tax_id TEXT,
  payment_terms TEXT DEFAULT 'Net 30',
  credit_limit REAL DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  rating REAL DEFAULT 0,
  notes TEXT DEFAULT '',
  settings TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Stock transfers between warehouses
CREATE TABLE IF NOT EXISTS stock_transfers (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  transfer_number TEXT UNIQUE,
  from_warehouse_id TEXT NOT NULL,
  to_warehouse_id TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  reason TEXT DEFAULT 'restock',
  notes TEXT DEFAULT '',
  shipped_at TEXT,
  received_at TEXT,
  created_by TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_transfer_items (
  id TEXT PRIMARY KEY,
  transfer_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  quantity REAL NOT NULL,
  shipped_quantity REAL DEFAULT 0,
  received_quantity REAL DEFAULT 0,
  unit_cost REAL DEFAULT 0,
  notes TEXT DEFAULT ''
);

-- Stock adjustments (shrinkage, damage, found)
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  adjustment_number TEXT UNIQUE,
  warehouse_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  notes TEXT DEFAULT '',
  status TEXT DEFAULT 'pending',
  approved_by TEXT,
  approved_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_adjustment_items (
  id TEXT PRIMARY KEY,
  adjustment_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  quantity REAL NOT NULL,
  reason TEXT,
  notes TEXT DEFAULT ''
);

-- Stock takes / physical counts
CREATE TABLE IF NOT EXISTS stock_takes (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  warehouse_id TEXT NOT NULL,
  status TEXT DEFAULT 'draft',
  type TEXT DEFAULT 'full',
  notes TEXT DEFAULT '',
  started_at TEXT,
  completed_at TEXT,
  created_by TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS stock_take_items (
  id TEXT PRIMARY KEY,
  stock_take_id TEXT NOT NULL,
  item_id TEXT NOT NULL,
  expected_quantity REAL NOT NULL,
  counted_quantity REAL DEFAULT 0,
  variance REAL DEFAULT 0,
  variance_value REAL DEFAULT 0,
  notes TEXT DEFAULT ''
);

-- Barcode / QR generation log
CREATE TABLE IF NOT EXISTS barcode_log (
  id TEXT PRIMARY KEY,
  item_id TEXT,
  type TEXT NOT NULL,
  code TEXT NOT NULL,
  format TEXT DEFAULT 'CODE128',
  generated_at TEXT DEFAULT (datetime('now'))
);

-- Inventory alerts
CREATE TABLE IF NOT EXISTS inventory_alerts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  item_id TEXT,
  warehouse_id TEXT,
  alert_type TEXT NOT NULL,
  severity TEXT DEFAULT 'medium',
  message TEXT NOT NULL,
  current_quantity REAL,
  threshold REAL,
  acknowledged INTEGER DEFAULT 0,
  acknowledged_by TEXT,
  acknowledged_at TEXT,
  resolved INTEGER DEFAULT 0,
  resolved_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Valuation snapshot
CREATE TABLE IF NOT EXISTS inventory_valuations (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  warehouse_id TEXT,
  total_items INTEGER DEFAULT 0,
  total_quantity REAL DEFAULT 0,
  total_value REAL DEFAULT 0,
  total_cost REAL DEFAULT 0,
  valuation_method TEXT DEFAULT 'weighted_average',
  snapshot_data TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_items_page   ON inventory_items(page_id);
CREATE INDEX IF NOT EXISTS idx_items_sku    ON inventory_items(sku);
CREATE INDEX IF NOT EXISTS idx_items_status ON inventory_items(status);
CREATE INDEX IF NOT EXISTS idx_items_cat    ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_stock_item   ON stock_levels(item_id);
CREATE INDEX IF NOT EXISTS idx_stock_wh     ON stock_levels(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_mov_item     ON stock_movements(item_id);
CREATE INDEX IF NOT EXISTS idx_mov_wh       ON stock_movements(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_mov_type     ON stock_movements(movement_type);
CREATE INDEX IF NOT EXISTS idx_mov_date     ON stock_movements(created_at);
CREATE INDEX IF NOT EXISTS idx_po_page      ON purchase_orders(page_id);
CREATE INDEX IF NOT EXISTS idx_po_supplier  ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_transfer_wh  ON stock_transfers(from_warehouse_id, to_warehouse_id);
CREATE INDEX IF NOT EXISTS idx_adjustment_wh ON stock_adjustments(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_alerts_page  ON inventory_alerts(page_id);
CREATE INDEX IF NOT EXISTS idx_alerts_resolved ON inventory_alerts(resolved);
`;

const INVENTORY_SCHEMA_INDUSTRY = `
CREATE TABLE IF NOT EXISTS industry_inventory_config (
  id TEXT PRIMARY KEY,
  industry_key TEXT NOT NULL,
  config_name TEXT NOT NULL,
  tracking_type TEXT DEFAULT 'batch',
  expiry_tracking INTEGER DEFAULT 0,
  cold_chain_required INTEGER DEFAULT 0,
  temperature_range TEXT DEFAULT '{}',
  hazardous_classification TEXT DEFAULT '',
  storage_requirements TEXT DEFAULT '{}',
  compliance_fields TEXT DEFAULT '[]',
  custom_fields TEXT DEFAULT '{}',
  unit_types TEXT DEFAULT '[]',
  reorder_calculation TEXT DEFAULT 'economic',
  valuation_method TEXT DEFAULT 'fifo',
  serial_number_format TEXT DEFAULT '',
  barcode_required INTEGER DEFAULT 0,
  image_required INTEGER DEFAULT 0,
  certificate_required INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS industry_inventory_serial_tracking (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  serial_number TEXT NOT NULL,
  manufacturing_date TEXT,
  warranty_expiry TEXT,
  status TEXT DEFAULT 'available',
  location TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS industry_inventory_perishable (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  batch_id TEXT,
  manufacturing_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  storage_temperature REAL,
  storage_conditions TEXT DEFAULT '{}',
  shelf_life_days INTEGER,
  alert_threshold_days INTEGER DEFAULT 7,
  status TEXT DEFAULT 'active',
  disposal_notes TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS industry_inventory_certificates (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL,
  certificate_type TEXT NOT NULL,
  certificate_number TEXT NOT NULL,
  issuing_authority TEXT,
  issue_date TEXT,
  expiry_date TEXT,
  document_url TEXT,
  verified INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);
`;

// ============================================================
//  MODULE EXPORT
// ============================================================

module.exports = {
  schema: INVENTORY_SCHEMA,
  schemaIndustry: INVENTORY_SCHEMA_INDUSTRY,
  pharma_integration: true,
  barcode_lookup: true,
  async seed(db) { INVENTORY_SEED(db); },
  init(app, db, auth, audit, uuidv4, sendEmail, sendWhatsApp, broadcast) {
    INVENTORY_ROUTES(app, db, auth, audit, uuidv4, sendEmail, sendWhatsApp, broadcast);
  }
};

// ============================================================
//  HELPER FUNCTIONS
// ============================================================

function parseJsonField(value, fallback) {
  try { return JSON.parse(value || fallback); }
  catch { return JSON.parse(fallback); }
}

function getInventorySettings(db) {
  return {};
}

function round2(n) { return Math.round((n || 0) * 100) / 100; }

function getNow() {
  return new Date().toISOString();
}

// Auto-generate unique SKU
function generateSKU(db, category, name) {
  const prefix = (category || 'GEN')
    .replace(/[^A-Z0-9]/gi, '')
    .substring(0, 3)
    .toUpperCase();
  const safeName = (name || 'ITEM')
    .replace(/[^A-Z0-9]/gi, '')
    .substring(0, 5)
    .toUpperCase();
  const timestamp = Date.now().toString(36).toUpperCase().slice(-4);
  return `${prefix}-${safeName}-${timestamp}`;
}

// Auto-generate PO number
function generatePONumber(db) {
  const row = db.prepare('SELECT COUNT(*) as c FROM purchase_orders').get();
  const seq = String(row.c + 1).padStart(5, '0');
  const yr = new Date().getFullYear();
  return `PO-${yr}-${seq}`;
}

// Auto-generate transfer number
function generateTransferNumber(db) {
  const row = db.prepare('SELECT COUNT(*) as c FROM stock_transfers').get();
  const seq = String(row.c + 1).padStart(5, '0');
  return `TRF-${seq}`;
}

// Auto-generate adjustment number
function generateAdjustmentNumber(db) {
  const row = db.prepare('SELECT COUNT(*) as c FROM stock_adjustments').get();
  const seq = String(row.c + 1).padStart(5, '0');
  return `ADJ-${seq}`;
}

// Calculate total stock value for a warehouse
function calculateStockValue(db, warehouseId) {
  const row = db.prepare(
    'SELECT SUM(total_value) as val, SUM(quantity_on_hand) as qty, COUNT(*) as count FROM stock_levels WHERE warehouse_id=?'
  ).get(warehouseId);
  return {
    totalValue: row?.val || 0,
    totalQuantity: row?.qty || 0,
    totalItems: row?.count || 0
  };
}

// Scan all items and create alerts for below-reorder items
async function checkLowStock(db, pageId) {
  let sql = `
    SELECT sl.*, i.name, i.reorder_point, i.reorder_quantity, w.name as warehouse_name
    FROM stock_levels sl
    JOIN inventory_items i ON i.id = sl.item_id
    LEFT JOIN warehouses w ON w.id = sl.warehouse_id
    WHERE sl.quantity_on_hand <= sl.reorder_point AND i.status = 'active'
  `;
  const params = [];
  if (pageId) { sql += ' AND i.page_id = ?'; params.push(pageId); }
  const rows = db.prepare(sql).all(...params);

  for (const r of rows) {
    const existing = db.prepare(
      'SELECT id FROM inventory_alerts WHERE item_id=? AND warehouse_id=? AND resolved=0 AND alert_type=\'low_stock\''
    ).get(r.item_id, r.warehouse_id);
    if (!existing) {
      const id = uuidv4();
      db.prepare(`INSERT INTO inventory_alerts (id, page_id, item_id, warehouse_id, alert_type, severity, message, current_quantity, threshold)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(
          id, r.page_id || null, r.item_id, r.warehouse_id, 'low_stock',
          r.quantity_on_hand <= 0 ? 'high' : 'medium',
          `Low stock: ${r.name} in ${r.warehouse_name || 'warehouse'} (${r.quantity_on_hand} left, reorder at ${r.reorder_point})`,
          r.quantity_on_hand, r.reorder_point
        );
    }
  }
}

// Scan items approaching expiry
async function checkExpiringItems(db, pageId) {
  const rows = db.prepare(`
    SELECT DISTINCT sm.item_id, sm.expiry_date, i.name, sm.warehouse_id, w.name as warehouse_name
    FROM stock_movements sm
    JOIN inventory_items i ON i.id = sm.item_id
    LEFT JOIN warehouses w ON w.id = sm.warehouse_id
    WHERE sm.expiry_date IS NOT NULL
      AND i.expiry_tracking = 1
      AND i.status = 'active'
      AND date(sm.expiry_date) <= date('now', '+' || COALESCE(i.shelf_life_days, 30) || ' days')
  `).all();

  for (const r of rows) {
    const existing = db.prepare(
      'SELECT id FROM inventory_alerts WHERE item_id=? AND warehouse_id=? AND resolved=0 AND alert_type=\'expiry\''
    ).get(r.item_id, r.warehouse_id);
    if (!existing) {
      const id = uuidv4();
      db.prepare(`INSERT INTO inventory_alerts (id, page_id, item_id, warehouse_id, alert_type, severity, message, current_quantity, threshold)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(
          id, null, r.item_id, r.warehouse_id, 'expiry',
          'medium',
          `Expiry warning: ${r.name} expires on ${r.expiry_date}`,
          0, r.expiry_date
        );
    }
  }
}

// Recalculate stock levels from movements
async function recalculateStockLevels(db, warehouseId) {
  let whFilter = warehouseId ? 'AND warehouse_id = ?' : '';
  const params = warehouseId ? [warehouseId] : [];

  const items = db.prepare(`
    SELECT item_id, warehouse_id, zone_id,
      SUM(CASE WHEN movement_type IN ('purchase','transfer_in','return','found') THEN quantity ELSE 0 END) as inbound,
      SUM(CASE WHEN movement_type IN ('sale','transfer_out','adjustment','damage') THEN quantity ELSE 0 END) as outbound
    FROM stock_movements
    WHERE 1=1 ${whFilter}
    GROUP BY item_id, warehouse_id
  `).all(...params);

  for (const item of items) {
    const onHand = (item.inbound || 0) - (item.outbound || 0);
    let level = db.prepare(
      'SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?'
    ).get(item.item_id, item.warehouse_id);

    if (level) {
      db.prepare(`
        UPDATE stock_levels SET quantity_on_hand=?,
          quantity_available = GREATEST(0, ? - quantity_reserved),
          updated_at=datetime('now') WHERE id=?
      `).run(onHand, onHand, level.id);
    } else {
      const id = uuidv4();
      db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, zone_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(id, item.item_id, item.warehouse_id, item.zone_id, onHand, Math.max(0, onHand), 0, 0, 0);
    }
  }
}

// Generate barcode string (visual representation)
function generateBarcode(type, code) {
  if (type === 'qrcode') return `[QR] ${code}`;
  if (type === 'ean13') return `[EAN-13] ${code}`;
  return `[CODE128] ${code}`;
}

// ============================================================
//  INDUSTRY-SPECIFIC INVENTORY HELPERS
// ============================================================

function getDefaultIndustryConfig(industryKey) {
  const configs = {
    pharma_life_sciences: {
      tracking_type: 'batch', expiry_tracking: 1, cold_chain_required: 1,
      temperature_range: { min: 2, max: 8, unit: 'celsius' },
      compliance_fields: ['batch_number','expiry_date','manufacturer','storage_conditions'],
      unit_types: ['tablets','capsules','ml','vials','packs'],
      valuation_method: 'fifo', barcode_required: 1, certificate_required: 1
    },
    food_beverage: {
      tracking_type: 'batch', expiry_tracking: 1,
      compliance_fields: ['manufacturing_date','expiry_date','batch_number','fssai_license'],
      unit_types: ['pieces','kg','liters','packets'],
      alert_threshold_days: 7, valuation_method: 'fifo', barcode_required: 1
    },
    manufacturing: {
      tracking_type: 'serial', expiry_tracking: 0,
      compliance_fields: ['serial_number','warranty','manufacturing_date'],
      unit_types: ['pieces','sets','units','kg'],
      valuation_method: 'weighted_average', barcode_required: 1, certificate_required: 1
    },
    ecommerce_retail: {
      tracking_type: 'batch', expiry_tracking: 0,
      compliance_fields: ['sku','barcode','size','color','brand'],
      unit_types: ['pieces','pairs','sets','boxes'],
      valuation_method: 'weighted_average', barcode_required: 1
    },
    automotive: {
      tracking_type: 'serial', expiry_tracking: 0,
      compliance_fields: ['vin','engine_number','part_number','manufacturer','warranty'],
      unit_types: ['pieces','sets','units','liters'],
      valuation_method: 'weighted_average', barcode_required: 1, certificate_required: 1
    },
    gems_jewelry: {
      tracking_type: 'serial', expiry_tracking: 0,
      compliance_fields: ['hallmark','carat','certificate_number','gem_type','setting_type'],
      unit_types: ['pieces','grams','carats'],
      valuation_method: 'specific_identification', certificate_required: 1
    },
    renewable_energy: {
      tracking_type: 'serial', expiry_tracking: 0,
      compliance_fields: ['serial_number','wattage','model','installation_date','warranty_years'],
      unit_types: ['pieces','watts','kilowatts','sets'],
      valuation_method: 'weighted_average', certificate_required: 1
    },
    textiles_fashion: {
      tracking_type: 'batch', expiry_tracking: 0,
      compliance_fields: ['sku','size','color','fabric_type','season'],
      unit_types: ['pieces','meters','rolls','sets'],
      valuation_method: 'weighted_average'
    },
    agriculture_agritech: {
      tracking_type: 'batch', expiry_tracking: 1,
      compliance_fields: ['batch_number','manufacturing_date','expiry_date','fertilizer_grade'],
      unit_types: ['kg','liters','packets','tons'],
      alert_threshold_days: 14, valuation_method: 'fifo'
    },
    healthcare_pharma: {
      tracking_type: 'batch', expiry_tracking: 1, cold_chain_required: 1,
      temperature_range: { min: 2, max: 8, unit: 'celsius' },
      compliance_fields: ['batch_number','expiry_date','manufacturer','storage_conditions','ndc'],
      unit_types: ['tablets','capsules','ml','vials','packs'],
      valuation_method: 'fifo', barcode_required: 1, certificate_required: 1
    }
  };
  return configs[industryKey] || configs.ecommerce_retail;
}

function getIndustryFields(industryKey) {
  const allFields = {
    pharma_life_sciences: [
      { key: 'batch_number', label: 'Batch Number', type: 'text', required: true },
      { key: 'expiry_date', label: 'Expiry Date', type: 'date', required: true },
      { key: 'manufacturer', label: 'Manufacturer', type: 'select', options: [] },
      { key: 'ndc', label: 'NDC Code', type: 'text', required: false },
      { key: 'storage_conditions', label: 'Storage Conditions', type: 'select', options: ['Room Temp','Refrigerated (2-8C)','Frozen (-20C)','Controlled'] },
      { key: 'controlled_substance', label: 'Controlled Substance', type: 'checkbox' },
      { key: 'prescription_required', label: 'Prescription Required', type: 'checkbox' }
    ],
    food_beverage: [
      { key: 'batch_number', label: 'Batch Number', type: 'text', required: true },
      { key: 'expiry_date', label: 'Expiry / Best Before', type: 'date', required: true },
      { key: 'manufacturing_date', label: 'Manufacturing Date', type: 'date' },
      { key: 'fssai_license', label: 'FSSAI License No.', type: 'text' },
      { key: 'storage_conditions', label: 'Storage Conditions', type: 'select', options: ['Dry','Cool & Dry','Refrigerated','Frozen'] },
      { key: 'allergens', label: 'Allergens', type: 'multiselect', options: ['Nuts','Dairy','Gluten','Soy','Egg','None'] }
    ],
    manufacturing: [
      { key: 'serial_number', label: 'Serial Number', type: 'text', required: true },
      { key: 'warranty_period', label: 'Warranty (months)', type: 'number' },
      { key: 'manufacturing_date', label: 'Manufacturing Date', type: 'date' },
      { key: 'iso_certified', label: 'ISO Certified', type: 'checkbox' },
      { key: 'spec_sheet_url', label: 'Spec Sheet URL', type: 'url' }
    ],
    ecommerce_retail: [
      { key: 'sku', label: 'SKU', type: 'text', required: true },
      { key: 'barcode', label: 'Barcode/EAN', type: 'text' },
      { key: 'size', label: 'Size/Variant', type: 'select', options: [] },
      { key: 'color', label: 'Color', type: 'select', options: [] },
      { key: 'brand', label: 'Brand', type: 'text' },
      { key: 'season', label: 'Season/Collection', type: 'text' }
    ],
    automotive: [
      { key: 'vin', label: 'VIN', type: 'text' },
      { key: 'engine_number', label: 'Engine Number', type: 'text' },
      { key: 'part_number', label: 'Part Number', type: 'text' },
      { key: 'warranty', label: 'Warranty (km/years)', type: 'text' },
      { key: 'Bharat_NCAP_rating', label: 'Bharat NCAP Rating', type: 'select', options: ['1 Star','2 Stars','3 Stars','4 Stars','5 Stars','Not Rated'] }
    ],
    gems_jewelry: [
      { key: 'hallmark_id', label: 'BIS Hallmark ID', type: 'text' },
      { key: 'carat', label: 'Carat/Karat', type: 'number' },
      { key: 'gem_type', label: 'Gemstone Type', type: 'select', options: ['Diamond','Gold','Silver','Platinum','Pearl','Ruby','Emerald','None'] },
      { key: 'certificate_number', label: 'Certificate Number', type: 'text' },
      { key: 'setting_type', label: 'Setting Type', type: 'select', options: ['Prong','Bezel','Pavé','Channel','Tension'] }
    ],
    renewable_energy: [
      { key: 'wattage', label: 'Wattage (W/kW)', type: 'number' },
      { key: 'model_number', label: 'Model Number', type: 'text' },
      { key: 'installation_type', label: 'Installation Type', type: 'select', options: ['Rooftop','Ground Mount','Floating','Portable'] },
      { key: 'warranty_years', label: 'Warranty (Years)', type: 'number' },
      { key: 'efficiency_rating', label: 'Efficiency Rating (%)', type: 'number' }
    ],
    agriculture_agritech: [
      { key: 'fertilizer_grade', label: 'Grade/Quality', type: 'select', options: ['A','B','C','Organic','Hybrid'] },
      { key: 'crop_compatibility', label: 'Crop Compatibility', type: 'multiselect', options: ['Rice','Wheat','Cotton','Sugarcane','Vegetables','Fruits'] },
      { key: 'application_season', label: 'Application Season', type: 'multiselect', options: ['Kharif','Rabi','Zaid','Year-round'] }
    ],
    textiles_fashion: [
      { key: 'fabric_type', label: 'Fabric Type', type: 'select', options: ['Cotton','Silk','Linen','Polyester','Khadi','Denim','Wool'] },
      { key: 'fabric_origin', label: 'Fabric Origin', type: 'text' },
      { key: 'care_instructions', label: 'Care Instructions', type: 'textarea' },
      { key: 'sustainability_tag', label: 'Sustainability Tag', type: 'multiselect', options: ['Organic','Recycled','Handloom','Fair Trade','Eco-friendly'] }
    ]
  };
  return allFields[industryKey] || [
    { key: 'sku', label: 'SKU', type: 'text', required: true },
    { key: 'brand', label: 'Brand', type: 'text' },
    { key: 'category', label: 'Category', type: 'select', options: [] }
  ];
}

// ============================================================
//  SEED DATA
// ============================================================

function INVENTORY_SEED(db) {
  // ── Default Warehouses ─────────────────────────────────────
  if (!db.prepare('SELECT COUNT(*) as c FROM warehouses').get().c) {
    const wh1 = uuidv4();
    const wh2 = uuidv4();
    const now = getNow();

    db.prepare(`INSERT INTO warehouses (id,name,code,type,address,city,state,country,phone,timezone,active,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        wh1, 'Main Warehouse', 'WH-MAIN', 'main',
        '100 Industrial Blvd', 'Los Angeles', 'CA', 'US', '+1-555-0100', 'America/Los_Angeles', 1, now
      );

    db.prepare(`INSERT INTO warehouses (id,name,code,type,address,city,state,country,phone,timezone,active,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        wh2, 'Retail Store', 'WH-RETAIL', 'retail',
        '500 Shopping Center Dr', 'Los Angeles', 'CA', 'US', '+1-555-0200', 'America/Los_Angeles', 1, now
      );

    // ── Warehouse Zones ──────────────────────────────────────
    const mainWhZones = [
      { name: 'Receiving', code: 'REC', type: 'receiving', capacity: 500 },
      { name: 'Storage A', code: 'STO-A', type: 'storage', capacity: 2000 },
      { name: 'Storage B', code: 'STO-B', type: 'storage', capacity: 2000 },
      { name: 'Picking', code: 'PICK', type: 'picking', capacity: 500 },
      { name: 'Shipping', code: 'SHIP', type: 'shipping', capacity: 300 },
    ];

    for (const z of mainWhZones) {
      db.prepare(`INSERT INTO warehouse_zones (id, warehouse_id, name, code, type, capacity, sort_order, active, created_at)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(uuidv4(), wh1, z.name, z.code, z.type, z.capacity, 0, 1, now);
    }

    // ── Suppliers ────────────────────────────────────────────
    const suppliers = [
      { name: 'Global Electronics Supply', code: 'SUP-001', contact: 'James Chen', email: 'james@globalelec.com', phone: '+1-555-1001', city: 'Shenzhen', state: 'GD', country: 'CN', paymentTerms: 'Net 30' },
      { name: 'Premier Textiles Inc', code: 'SUP-002', contact: 'Sarah Miller', email: 'sarah@premtex.com', phone: '+1-555-1002', city: 'New York', state: 'NY', country: 'US', paymentTerms: 'Net 45' },
      { name: 'Fresh Foods Distributors', code: 'SUP-003', contact: 'Carlos Ruiz', email: 'carlos@freshfood.com', phone: '+1-555-1003', city: 'Miami', state: 'FL', country: 'US', paymentTerms: 'Net 15' },
      { name: 'Beauty Essentials Co', code: 'SUP-004', contact: 'Lisa Park', email: 'lisa@beautyess.com', phone: '+1-555-1004', city: 'Seoul', state: ' ', country: 'KR', paymentTerms: 'Net 30' },
      { name: 'Home & Garden Supplies', code: 'SUP-005', contact: 'Mike Johnson', email: 'mike@homegarden.com', phone: '+1-555-1005', city: 'Chicago', state: 'IL', country: 'US', paymentTerms: 'Net 30' },
    ];

    const supplierIds = [];
    for (const s of suppliers) {
      const id = uuidv4();
      supplierIds.push(id);
      db.prepare(`INSERT INTO suppliers (id,name,code,contact_person,email,phone,city,state,country,payment_terms,active,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          id, s.name, s.code, s.contact, s.email, s.phone,
          s.city, s.state, s.country, s.paymentTerms, 1, now
        );
    }

    // ── Sample Inventory Items ───────────────────────────────
    const items = [
      { name: 'Wireless Bluetooth Headphones', sku: 'ELEC-WB-001', barcode: '5901234123457', category: 'Electronics', supplier: 0, cost: 45.00, price: 89.99, minStock: 10, maxStock: 200, reorder: 15, qty: 85 },
      { name: 'USB-C Fast Charging Cable', sku: 'ELEC-UC-002', barcode: '5901234123458', category: 'Electronics', supplier: 0, cost: 3.50, price: 12.99, minStock: 50, maxStock: 1000, reorder: 100, qty: 450 },
      { name: 'Portable Power Bank 20000mAh', sku: 'ELEC-PB-003', barcode: '5901234123459', category: 'Electronics', supplier: 0, cost: 18.00, price: 34.99, minStock: 20, maxStock: 300, reorder: 30, qty: 120 },
      { name: 'Wireless Mouse Ergonomic', sku: 'ELEC-WM-004', barcode: '5901234123460', category: 'Electronics', supplier: 0, cost: 12.00, price: 24.99, minStock: 25, maxStock: 200, reorder: 25, qty: 60 },
      { name: 'LED Desk Lamp', sku: 'ELEC-DL-005', barcode: '5901234123461', category: 'Electronics', supplier: 0, cost: 22.00, price: 44.99, minStock: 15, maxStock: 150, reorder: 20, qty: 35 },
      { name: 'Men\'s Cotton T-Shirt', sku: 'CLTH-MT-006', barcode: '7701234567891', category: 'Clothing', supplier: 1, cost: 8.00, price: 24.99, minStock: 30, maxStock: 500, reorder: 50, qty: 200 },
      { name: 'Women\'s Yoga Leggings', sku: 'CLTH-WL-007', barcode: '7701234567892', category: 'Clothing', supplier: 1, cost: 14.00, price: 39.99, minStock: 20, maxStock: 300, reorder: 30, qty: 85 },
      { name: 'Unisex Hoodie Sweatshirt', sku: 'CLTH-UH-008', barcode: '7701234567893', category: 'Clothing', supplier: 1, cost: 16.00, price: 44.99, minStock: 15, maxStock: 200, reorder: 25, qty: 55 },
      { name: 'Denim Jacket Classic', sku: 'CLTH-DJ-009', barcode: '7701234567894', category: 'Clothing', supplier: 1, cost: 25.00, price: 69.99, minStock: 10, maxStock: 100, reorder: 15, qty: 22 },
      { name: 'Running Shoes Lightweight', sku: 'CLTH-RS-010', barcode: '7701234567895', category: 'Clothing', supplier: 1, cost: 30.00, price: 79.99, minStock: 10, maxStock: 150, reorder: 15, qty: 40 },
      { name: 'Organic Granola 500g', sku: 'FOOD-OG-011', barcode: '3012345678901', category: 'Food', supplier: 2, cost: 3.50, price: 6.99, minStock: 40, maxStock: 800, reorder: 80, qty: 320 },
      { name: 'Extra Virgin Olive Oil 750ml', sku: 'FOOD-EO-012', barcode: '3012345678902', category: 'Food', supplier: 2, cost: 7.00, price: 14.99, minStock: 25, maxStock: 300, reorder: 40, qty: 110 },
      { name: 'Premium Coffee Beans 1kg', sku: 'FOOD-CB-013', barcode: '3012345678903', category: 'Food', supplier: 2, cost: 9.00, price: 18.99, minStock: 30, maxStock: 400, reorder: 50, qty: 95 },
      { name: 'Raw Honey 500g Jar', sku: 'FOOD-RH-014', barcode: '3012345678904', category: 'Food', supplier: 2, cost: 5.50, price: 11.99, minStock: 20, maxStock: 250, reorder: 35, qty: 60 },
      { name: 'Dried Mixed Nuts 1kg', sku: 'FOOD-MN-015', barcode: '3012345678905', category: 'Food', supplier: 2, cost: 8.00, price: 16.99, minStock: 20, maxStock: 200, reorder: 30, qty: 45 },
      { name: 'Vitamin C Serum 30ml', sku: 'BEAU-VC-016', barcode: '4012345678901', category: 'Beauty', supplier: 3, cost: 6.00, price: 19.99, minStock: 25, maxStock: 300, reorder: 40, qty: 75 },
      { name: 'Moisturizing Face Cream 50ml', sku: 'BEAU-MF-017', barcode: '4012345678902', category: 'Beauty', supplier: 3, cost: 8.50, price: 24.99, minStock: 20, maxStock: 250, reorder: 30, qty: 50 },
      { name: 'Natural Lip Balm Set', sku: 'BEAU-LB-018', barcode: '4012345678903', category: 'Beauty', supplier: 3, cost: 2.50, price: 8.99, minStock: 50, maxStock: 600, reorder: 60, qty: 180 },
      { name: 'Sunscreen SPF50 100ml', sku: 'BEAU-SS-019', barcode: '4012345678904', category: 'Beauty', supplier: 3, cost: 5.00, price: 15.99, minStock: 30, maxStock: 350, reorder: 45, qty: 90 },
      { name: 'Essential Oil Diffuser', sku: 'HOME-ED-020', barcode: '5012345678901', category: 'Home & Garden', supplier: 4, cost: 12.00, price: 29.99, minStock: 15, maxStock: 150, reorder: 20, qty: 48 },
    ];

    const pageId = null;
    for (const item of items) {
      const id = uuidv4();
      const supplierId = supplierIds[item.supplier];
      db.prepare(`INSERT INTO inventory_items (id, sku, barcode, name, category, supplier_id, cost_price, selling_price,
        min_stock_level, max_stock_level, reorder_point, reorder_quantity, unit, track_inventory, status, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          id, item.sku, item.barcode, item.name, item.category, supplierId,
          item.cost, item.price, item.minStock, item.maxStock, item.reorder, item.reorder,
          'pcs', 1, 'active', now
        );

      // Create stock level for main warehouse
      const slId = uuidv4();
      const avgCost = item.cost;
      const totalValue = round2(item.qty * avgCost);
      db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          slId, id, wh1, item.qty, Math.max(0, item.qty), 0, 0, 0, item.reorder, avgCost, totalValue, now, now
        );

      // Create stock level for retail store with lower quantity
      const sl2Id = uuidv4();
      const retailQty = Math.max(1, Math.floor(item.qty * 0.15));
      const retailVal = round2(retailQty * avgCost);
      db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          sl2Id, id, wh2, retailQty, Math.max(0, retailQty), 0, 0, 0, item.reorder, avgCost, retailVal, now, now
        );

      // Record initial stock movement
      db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, notes, created_at)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(
          uuidv4(), id, wh1, 'purchase', item.qty, avgCost, totalValue, 'Initial stock', now
        );
      db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, notes, created_at)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(
          uuidv4(), id, wh2, 'purchase', retailQty, avgCost, retailVal, 'Initial stock', now
        );
    }
  }
}

// ============================================================
//  ROUTES
// ============================================================

function INVENTORY_ROUTES(app, db, auth, audit, uuidv4, sendEmail, sendWhatsApp, broadcast) {

  // ============================================================
  //  WAREHOUSES
  // ============================================================

  // PUBLIC: List warehouses
  app.get('/api/inventory/warehouses', (req, res) => {
    const { active } = req.query;
    let sql = 'SELECT * FROM warehouses WHERE 1=1';
    const params = [];
    if (active !== undefined) { sql += ' AND active=?'; params.push(active === 'true' ? 1 : 0); }
    sql += ' ORDER BY name ASC';
    res.json(db.prepare(sql).all(...params));
  });

  // ADMIN: Create warehouse
  app.post('/api/admin/inventory/warehouses', auth, (req, res) => {
    const { page_id, name, code, type, address, city, state, country, postal_code, phone, email, manager_id, capacity, unit, timezone } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const id = uuidv4();
    const now = getNow();
    db.prepare(`INSERT INTO warehouses (id, page_id, name, code, type, address, city, state, country, postal_code, phone, email, manager_id, capacity, unit, timezone, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, name, code || null, type || 'main',
        address || null, city || null, state || null, country || 'US', postal_code || null,
        phone || null, email || null, manager_id || null, capacity || 10000,
        unit || 'sqft', timezone || 'UTC', now
      );

    audit(req, 'warehouse_create', { id, name });
    res.json({ id });
  });

  // PUBLIC: Warehouse detail with zones
  app.get('/api/inventory/warehouses/:id', (req, res) => {
    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id=?').get(req.params.id);
    if (!warehouse) return res.status(404).json({ error: 'Warehouse not found' });

    const zones = db.prepare('SELECT * FROM warehouse_zones WHERE warehouse_id=? ORDER BY sort_order ASC, name ASC').all(req.params.id);
    const stock = calculateStockValue(db, req.params.id);

    res.json({ ...warehouse, zones, stock_summary: stock });
  });

  // ADMIN: Update warehouse
  app.put('/api/admin/inventory/warehouses/:id', auth, (req, res) => {
    const wh = db.prepare('SELECT * FROM warehouses WHERE id=?').get(req.params.id);
    if (!wh) return res.status(404).json({ error: 'Warehouse not found' });

    const fields = ['name', 'code', 'type', 'address', 'city', 'state', 'country', 'postal_code', 'phone', 'email', 'manager_id', 'capacity', 'unit', 'timezone', 'active'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f}=?`);
        values.push(req.body[f]);
      }
    }
    updates.push('updated_at=datetime("now")');

    if (updates.length > 1) {
      values.push(req.params.id);
      db.prepare(`UPDATE warehouses SET ${updates.join(',')} WHERE id=?`).run(...values);
    }

    audit(req, 'warehouse_update', { id: req.params.id, changes: req.body });
    res.json({ message: 'Updated' });
  });

  // ADMIN: Delete warehouse
  app.delete('/api/admin/inventory/warehouses/:id', auth, (req, res) => {
    const wh = db.prepare('SELECT * FROM warehouses WHERE id=?').get(req.params.id);
    if (!wh) return res.status(404).json({ error: 'Warehouse not found' });
    if (wh.type === 'main') return res.status(400).json({ error: 'Cannot delete main warehouse' });

    db.prepare('DELETE FROM warehouse_zones WHERE warehouse_id=?').run(req.params.id);
    db.prepare('DELETE FROM warehouses WHERE id=?').run(req.params.id);
    audit(req, 'warehouse_delete', { id: req.params.id, name: wh.name });
    res.json({ message: 'Deleted' });
  });

  // ============================================================
  //  WAREHOUSE ZONES
  // ============================================================

  app.get('/api/inventory/warehouses/:warehouseId/zones', (req, res) => {
    const zones = db.prepare('SELECT * FROM warehouse_zones WHERE warehouse_id=? ORDER BY sort_order ASC, name ASC').all(req.params.warehouseId);
    res.json(zones);
  });

  app.post('/api/admin/inventory/warehouses/:warehouseId/zones', auth, (req, res) => {
    const { name, code, type, parent_zone_id, capacity, temperature_min, temperature_max } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const id = uuidv4();
    db.prepare(`INSERT INTO warehouse_zones (id, warehouse_id, name, code, type, parent_zone_id, capacity, temperature_min, temperature_max, active, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, req.params.warehouseId, name, code || null, type || 'storage',
        parent_zone_id || null, capacity || 1000,
        temperature_min || null, temperature_max || null, 1, getNow()
      );

    audit(req, 'zone_create', { id, warehouse_id: req.params.warehouseId, name });
    res.json({ id });
  });

  app.put('/api/admin/inventory/zones/:id', auth, (req, res) => {
    const zone = db.prepare('SELECT * FROM warehouse_zones WHERE id=?').get(req.params.id);
    if (!zone) return res.status(404).json({ error: 'Zone not found' });

    const fields = ['name', 'code', 'type', 'parent_zone_id', 'capacity', 'temperature_min', 'temperature_max', 'sort_order', 'active'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        updates.push(`${f}=?`);
        values.push(req.body[f]);
      }
    }
    if (updates.length) {
      values.push(req.params.id);
      db.prepare(`UPDATE warehouse_zones SET ${updates.join(',')} WHERE id=?`).run(...values);
    }
    audit(req, 'zone_update', { id: req.params.id });
    res.json({ message: 'Updated' });
  });

  app.delete('/api/admin/inventory/zones/:id', auth, (req, res) => {
    db.prepare('UPDATE warehouse_zones SET active=0 WHERE id=?').run(req.params.id);
    audit(req, 'zone_delete', { id: req.params.id });
    res.json({ message: 'Deleted' });
  });

  // ============================================================
  //  INVENTORY ITEMS
  // ============================================================

  app.get('/api/inventory/items', (req, res) => {
    const { category, supplier_id, status, search, page_id, sort, limit, offset } = req.query;

    let sql = 'SELECT * FROM inventory_items WHERE 1=1';
    const params = [];

    if (category)      { sql += ' AND category=?'; params.push(category); }
    if (supplier_id)   { sql += ' AND supplier_id=?'; params.push(supplier_id); }
    if (status)        { sql += ' AND status=?'; params.push(status); }
    else               { sql += ' AND status=\'active\''; }
    if (page_id)       { sql += ' AND page_id=?'; params.push(page_id); }
    if (search) {
      sql += ' AND (name LIKE ? OR sku LIKE ? OR barcode LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like);
    }

    const sortMap = {
      'newest': 'created_at DESC',
      'name': 'name ASC',
      'price_asc': 'selling_price ASC',
      'price_desc': 'selling_price DESC',
      'stock': 'min_stock_level ASC',
    };
    sql += ' ORDER BY ' + (sortMap[sort] || 'name ASC');

    const limitVal = parseInt(limit) || 20;
    const offsetVal = parseInt(offset) || 0;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);

    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      dimensions: parseJsonField(r.dimensions, '{}'),
      images: parseJsonField(r.images, '[]'),
      attributes: parseJsonField(r.attributes, '{}'),
      tags: parseJsonField(r.tags, '[]'),
    })));
  });

  app.post('/api/admin/inventory/items', auth, (req, res) => {
    const { page_id, name, sku, barcode, category, subcategory, brand, supplier_id,
            cost_price, selling_price, compare_price, tax_rate, unit, weight,
            dimensions, images, attributes, tags, min_stock_level, max_stock_level,
            reorder_point, reorder_quantity, description, short_description,
            track_inventory, track_by_serial, track_by_batch, expiry_tracking,
            shelf_life_days, hazardous } = req.body;

    if (!name) return res.status(400).json({ error: 'Name is required' });

    const id = uuidv4();
    const finalSku = sku || generateSKU(db, category, name);

    // Check SKU uniqueness
    const existing = db.prepare('SELECT id FROM inventory_items WHERE sku=?').get(finalSku);
    if (existing) return res.status(409).json({ error: `SKU ${finalSku} already exists` });

    const now = getNow();
    db.prepare(`INSERT INTO inventory_items (id, page_id, sku, barcode, name, description, short_description,
      category, subcategory, brand, supplier_id, cost_price, selling_price, compare_price, tax_rate, unit,
      weight, dimensions, images, attributes, tags, min_stock_level, max_stock_level, reorder_point,
      reorder_quantity, track_inventory, track_by_serial, track_by_batch, expiry_tracking,
      shelf_life_days, hazardous, status, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, finalSku, barcode || null, name, description || '', short_description || null,
        category || null, subcategory || null, brand || null, supplier_id || null,
        cost_price || 0, selling_price || 0, compare_price || null, tax_rate || 0, unit || 'pcs',
        weight || null, JSON.stringify(dimensions || {}), JSON.stringify(images || []),
        JSON.stringify(attributes || {}), JSON.stringify(tags || []),
        min_stock_level || 0, max_stock_level || 1000, reorder_point || 10, reorder_quantity || 50,
        track_inventory !== false ? 1 : 0, track_by_serial ? 1 : 0, track_by_batch ? 1 : 0,
        expiry_tracking ? 1 : 0, shelf_life_days || null, hazardous ? 1 : 0, 'active', now, now
      );

    audit(req, 'item_create', { id, sku: finalSku, name });
    res.json({ id, sku: finalSku });
  });

  app.get('/api/inventory/items/:id', (req, res) => {
    const item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const stockLevels = db.prepare(`
      SELECT sl.*, w.name as warehouse_name, w.code as warehouse_code, wz.name as zone_name
      FROM stock_levels sl
      LEFT JOIN warehouses w ON w.id = sl.warehouse_id
      LEFT JOIN warehouse_zones wz ON wz.id = sl.zone_id
      WHERE sl.item_id = ?
    `).all(req.params.id);

    res.json({
      ...item,
      dimensions: parseJsonField(item.dimensions, '{}'),
      images: parseJsonField(item.images, '[]'),
      attributes: parseJsonField(item.attributes, '{}'),
      tags: parseJsonField(item.tags, '[]'),
      stock_levels
    });
  });

  app.put('/api/admin/inventory/items/:id', auth, (req, res) => {
    const item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const fields = ['name', 'sku', 'barcode', 'category', 'subcategory', 'brand', 'supplier_id',
      'cost_price', 'selling_price', 'compare_price', 'tax_rate', 'unit', 'weight',
      'min_stock_level', 'max_stock_level', 'reorder_point', 'reorder_quantity',
      'track_inventory', 'track_by_serial', 'track_by_batch', 'expiry_tracking',
      'shelf_life_days', 'hazardous', 'status', 'short_description', 'description'];
    const updates = ['updated_at=datetime(\'now\')'];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        let val = req.body[f];
        if (['dimensions', 'images', 'attributes', 'tags'].includes(f)) val = JSON.stringify(val);
        updates.push(`${f}=?`);
        values.push(val);
      }
    }

    if (updates.length > 1) {
      values.push(req.params.id);
      db.prepare(`UPDATE inventory_items SET ${updates.join(',')} WHERE id=?`).run(...values);
    }
    audit(req, 'item_update', { id: req.params.id });
    res.json({ message: 'Updated' });
  });

  app.delete('/api/admin/inventory/items/:id', auth, (req, res) => {
    const item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    db.prepare('UPDATE inventory_items SET status=\'archived\' WHERE id=?').run(req.params.id);
    audit(req, 'item_delete', { id: req.params.id, name: item.name });
    res.json({ message: 'Archived' });
  });

  // Low stock items
  app.get('/api/inventory/items/low-stock', (req, res) => {
    const rows = db.prepare(`
      SELECT sl.*, i.name, i.sku, i.category, w.name as warehouse_name
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      LEFT JOIN warehouses w ON w.id = sl.warehouse_id
      WHERE sl.quantity_on_hand <= sl.reorder_point AND i.status = 'active'
      ORDER BY sl.quantity_on_hand ASC
    `).all();
    res.json(rows);
  });

  // Expiring items
  app.get('/api/inventory/items/expiring', (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const rows = db.prepare(`
      SELECT DISTINCT sm.item_id, sm.expiry_date, sm.warehouse_id,
        i.name, i.sku, i.shelf_life_days, w.name as warehouse_name
      FROM stock_movements sm
      JOIN inventory_items i ON i.id = sm.item_id
      LEFT JOIN warehouses w ON w.id = sm.warehouse_id
      WHERE sm.expiry_date IS NOT NULL
        AND i.expiry_tracking = 1
        AND i.status = 'active'
        AND date(sm.expiry_date) <= date('now', '+' || ? || ' days')
      ORDER BY sm.expiry_date ASC
    `).all(days);
    res.json(rows);
  });

  // Bulk import items
  app.post('/api/admin/inventory/items/bulk', auth, (req, res) => {
    const { items, csv } = req.body;
    let parsed = [];
    if (csv) {
      const lines = csv.trim().split('\n');
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map(v => v.trim());
        const obj = {};
        headers.forEach((h, idx) => obj[h] = vals[idx] || '');
        parsed.push(obj);
      }
    } else {
      parsed = Array.isArray(items) ? items : [];
    }

    const results = { imported: 0, skipped: 0, errors: [] };
    for (const item of parsed) {
      try {
        if (!item.name) { results.skipped++; continue; }
        const id = uuidv4();
        const sku = item.sku || generateSKU(db, item.category, item.name);
        const existing = db.prepare('SELECT id FROM inventory_items WHERE sku=?').get(sku);
        if (existing) { results.skipped++; continue; }

        db.prepare(`INSERT INTO inventory_items (id, sku, barcode, name, category, subcategory, brand,
          cost_price, selling_price, compare_price, unit, description, min_stock_level, max_stock_level,
          reorder_point, reorder_quantity, track_inventory, status, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
            id, sku, item.barcode || null, item.name, item.category || null, item.subcategory || null,
            item.brand || null, parseFloat(item.cost_price) || 0, parseFloat(item.selling_price) || 0,
            item.compare_price ? parseFloat(item.compare_price) : null, item.unit || 'pcs',
            item.description || '', parseInt(item.min_stock_level) || 0, parseInt(item.max_stock_level) || 1000,
            parseInt(item.reorder_point) || 10, parseInt(item.reorder_quantity) || 50,
            1, 'active', getNow(), getNow()
          );
        results.imported++;
      } catch (e) {
        results.errors.push({ item: item.name || 'unknown', error: e.message });
        results.skipped++;
      }
    }
    audit(req, 'bulk_import', results);
    res.json(results);
  });

  // Generate barcode/QR
  app.post('/api/admin/inventory/items/:id/barcode', auth, (req, res) => {
    const item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const { type, format } = req.body;
    const codeType = type || 'barcode';
    const barcodeFormat = format || 'CODE128';
    const codeValue = codeType === 'qrcode' ? (item.qr_code || item.sku) : (item.barcode || item.sku);

    const id = uuidv4();
    db.prepare('INSERT INTO barcode_log (id, item_id, type, code, format, generated_at) VALUES (?,?,?,?,?,?)')
      .run(id, item.id, codeType, codeValue, barcodeFormat, getNow());

    res.json({
      id,
      type: codeType,
      format: barcodeFormat,
      code: codeValue,
      visual: generateBarcode(codeType, codeValue)
    });
  });

  // Item movement history
  app.get('/api/inventory/items/:id/movements', (req, res) => {
    const { limit, offset, type } = req.query;
    let sql = 'SELECT * FROM stock_movements WHERE item_id=?';
    const params = [req.params.id];
    if (type) { sql += ' AND movement_type=?'; params.push(type); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  // ============================================================
  //  STOCK LEVELS
  // ============================================================

  app.get('/api/inventory/stock', (req, res) => {
    const { warehouse_id, item_id, page_id } = req.query;
    let sql = `
      SELECT sl.*, i.name as item_name, i.sku, i.category, i.cost_price, i.selling_price,
        w.name as warehouse_name, w.code as warehouse_code
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      LEFT JOIN warehouses w ON w.id = sl.warehouse_id
      WHERE 1=1
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND sl.warehouse_id=?'; params.push(warehouse_id); }
    if (item_id)      { sql += ' AND sl.item_id=?'; params.push(item_id); }
    if (page_id)      { sql += ' AND i.page_id=?'; params.push(page_id); }
    sql += ' ORDER BY i.name ASC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/inventory/stock/:itemId', (req, res) => {
    const levels = db.prepare(`
      SELECT sl.*, w.name as warehouse_name, w.code as warehouse_code, wz.name as zone_name
      FROM stock_levels sl
      LEFT JOIN warehouses w ON w.id = sl.warehouse_id
      LEFT JOIN warehouse_zones wz ON wz.id = sl.zone_id
      WHERE sl.item_id = ?
    `).all(req.params.itemId);
    res.json(levels);
  });

  app.get('/api/inventory/stock/warehouse/:warehouseId', (req, res) => {
    const levels = db.prepare(`
      SELECT sl.*, i.name as item_name, i.sku, i.category, i.cost_price, i.selling_price,
        wz.name as zone_name
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      LEFT JOIN warehouse_zones wz ON wz.id = sl.zone_id
      WHERE sl.warehouse_id = ?
      ORDER BY i.name ASC
    `).all(req.params.warehouseId);
    res.json(levels);
  });

  app.put('/api/admin/inventory/stock/:itemId/warehouse/:warehouseId', auth, (req, res) => {
    const level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
      .get(req.params.itemId, req.params.warehouseId);

    if (!level) {
      const id = uuidv4();
      const qty = parseFloat(req.body.quantity_on_hand) || 0;
      db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, zone_id, quantity_on_hand, quantity_available, quantity_reserved, reorder_point, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
          id, req.params.itemId, req.params.warehouseId, req.body.zone_id || null,
          qty, Math.max(0, qty), 0, parseInt(req.body.reorder_point) || 0, getNow(), getNow()
        );
    } else {
      const qty = parseFloat(req.body.quantity_on_hand) !== undefined ? parseFloat(req.body.quantity_on_hand) : level.quantity_on_hand;
      const reserved = parseFloat(req.body.quantity_reserved) !== undefined ? parseFloat(req.body.quantity_reserved) : level.quantity_reserved;
      const available = Math.max(0, qty - reserved);
      db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=?, quantity_reserved=?, reorder_point=?, zone_id=?, updated_at=datetime('now') WHERE id=?`)
        .run(qty, available, reserved, parseInt(req.body.reorder_point) || level.reorder_point, req.body.zone_id || level.zone_id, level.id);
    }

    audit(req, 'stock_update', { item_id: req.params.itemId, warehouse_id: req.params.warehouseId, body: req.body });
    res.json({ message: 'Stock updated' });
  });

  // ============================================================
  //  STOCK MOVEMENTS
  // ============================================================

  app.get('/api/inventory/movements', (req, res) => {
    const { item_id, warehouse_id, movement_type, from_date, to_date, limit, offset } = req.query;

    let sql = 'SELECT * FROM stock_movements WHERE 1=1';
    const params = [];
    if (item_id)          { sql += ' AND item_id=?'; params.push(item_id); }
    if (warehouse_id)     { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    if (movement_type)    { sql += ' AND movement_type=?'; params.push(movement_type); }
    if (from_date)        { sql += ' AND date(created_at) >= date(?)'; params.push(from_date); }
    if (to_date)          { sql += ' AND date(created_at) <= date(?)'; params.push(to_date); }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 100, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/movements', auth, (req, res) => {
    const { item_id, warehouse_id, zone_id, movement_type, quantity, unit_cost,
            batch_number, serial_number, expiry_date, from_warehouse_id, to_warehouse_id,
            notes, reference_type, reference_id } = req.body;

    if (!item_id || !warehouse_id || !movement_type || !quantity) {
      return res.status(400).json({ error: 'item_id, warehouse_id, movement_type, quantity required' });
    }

    const item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(item_id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const warehouse = db.prepare('SELECT * FROM warehouses WHERE id=?').get(warehouse_id);
    if (!warehouse) return res.status(404).json({ error: 'Warehouse not found' });

    const qty = parseFloat(quantity);
    const unitCost = parseFloat(unit_cost) || 0;
    const totalCost = round2(qty * unitCost);
    const now = getNow();

    // Validate stock availability for outgoing movements
    if (['sale', 'transfer_out', 'adjustment', 'damage'].includes(movement_type)) {
      const level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
        .get(item_id, warehouse_id);
      const available = level ? level.quantity_available : 0;
      if (qty > available) {
        return res.status(400).json({ error: `Insufficient stock. Available: ${available}, Requested: ${qty}` });
      }
    }

    // Record movement
    const movementId = uuidv4();
    db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, zone_id, movement_type, reference_type,
      reference_id, quantity, unit_cost, total_cost, batch_number, serial_number, expiry_date,
      from_warehouse_id, to_warehouse_id, notes, created_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        movementId, item_id, warehouse_id, zone_id || null, movement_type, reference_type || null,
        reference_id || null, qty, unitCost, totalCost,
        batch_number || null, serial_number || null, expiry_date || null,
        from_warehouse_id || null, to_warehouse_id || null, notes || '', req.user?.admin_id || null, now
      );

    // Update or create stock level
    let level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
      .get(item_id, warehouse_id);

    if (level) {
      let onHand = level.quantity_on_hand;
      let inbound = level.quantity_inbound;
      let outbound = level.quantity_outbound;

      switch (movement_type) {
        case 'purchase': case 'return': case 'found': case 'transfer_in':
          onHand += qty; inbound += qty; break;
        case 'sale': case 'transfer_out': case 'adjustment': case 'damage':
          onHand = Math.max(0, onHand - qty); outbound += qty; break;
      }

      const available = Math.max(0, onHand - (level.quantity_reserved || 0));
      const totalValue = round2(onHand * level.average_cost);
      db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=?, quantity_inbound=?, quantity_outbound=?, total_value=?, updated_at=datetime('now') WHERE id=?`)
        .run(onHand, available, inbound, outbound, totalValue, level.id);
    } else {
      let onHand = 0;
      if (['purchase', 'return', 'found', 'transfer_in'].includes(movement_type)) onHand = qty;
      const id = uuidv4();
      db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, zone_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          id, item_id, warehouse_id, zone_id || null, onHand, Math.max(0, onHand), 0,
          movement_type === 'purchase' || movement_type === 'transfer_in' ? qty : 0,
          movement_type === 'sale' || movement_type === 'transfer_out' ? qty : 0,
          item.reorder_point || 0, unitCost, round2(onHand * unitCost), now, now
        );
    }

    // Handle transfer: deduct from source warehouse
    if (movement_type === 'transfer_out' && from_warehouse_id) {
      const srcLevel = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
        .get(item_id, from_warehouse_id);
      if (srcLevel) {
        const newOnHand = Math.max(0, srcLevel.quantity_on_hand - qty);
        const newAvailable = Math.max(0, newOnHand - (srcLevel.quantity_reserved || 0));
        db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=?, quantity_outbound=quantity_outbound+?, updated_at=datetime('now') WHERE id=?`)
          .run(newOnHand, newAvailable, qty, srcLevel.id);
      }
    }

    audit(req, 'movement_create', { id: movementId, type: movement_type, item_id, warehouse_id, quantity: qty });
    res.json({ id: movementId, message: 'Movement recorded' });
  });

  app.get('/api/inventory/movements/summary', (req, res) => {
    const { warehouse_id, from_date, to_date } = req.query;
    let sql = `
      SELECT movement_type,
        COUNT(*) as count,
        SUM(quantity) as total_quantity,
        SUM(total_cost) as total_cost,
        SUM(CASE WHEN quantity > 0 THEN quantity ELSE 0 END) as inbound_qty,
        SUM(CASE WHEN quantity < 0 THEN ABS(quantity) ELSE 0 END) as outbound_qty
      FROM stock_movements WHERE 1=1
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    if (from_date)    { sql += ' AND date(created_at) >= date(?)'; params.push(from_date); }
    if (to_date)      { sql += ' AND date(created_at) <= date(?)'; params.push(to_date); }
    sql += ' GROUP BY movement_type ORDER BY movement_type';
    res.json(db.prepare(sql).all(...params));
  });

  // ============================================================
  //  PURCHASE ORDERS
  // ============================================================

  app.get('/api/inventory/purchase-orders', (req, res) => {
    const { status, supplier_id, page_id, limit, offset } = req.query;
    let sql = 'SELECT * FROM purchase_orders WHERE 1=1';
    const params = [];
    if (status)        { sql += ' AND status=?'; params.push(status); }
    if (supplier_id)   { sql += ' AND supplier_id=?'; params.push(supplier_id); }
    if (page_id)       { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/purchase-orders', auth, (req, res) => {
    const { page_id, supplier_id, warehouse_id, notes } = req.body;
    if (!supplier_id) return res.status(400).json({ error: 'supplier_id is required' });

    const id = uuidv4();
    const poNumber = generatePONumber(db);
    const now = getNow();

    db.prepare(`INSERT INTO purchase_orders (id, page_id, po_number, supplier_id, warehouse_id, notes, order_date, status, created_at)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, poNumber, supplier_id, warehouse_id || null,
        notes || '', now, 'draft', now
      );

    audit(req, 'po_create', { id, po_number: poNumber });
    res.json({ id, po_number: poNumber });
  });

  app.get('/api/inventory/purchase-orders/:id', (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });

    const items = db.prepare('SELECT * FROM purchase_order_items WHERE po_id=?').all(req.params.id);
    const supplier = po.supplier_id ? db.prepare('SELECT * FROM suppliers WHERE id=?').get(po.supplier_id) : null;

    res.json({ ...po, items, supplier });
  });

  app.put('/api/admin/inventory/purchase-orders/:id', auth, (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });
    if (po.status !== 'draft') return res.status(400).json({ error: 'Cannot edit non-draft PO' });

    const fields = ['supplier_id', 'warehouse_id', 'notes'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=?`); values.push(req.body[f]); }
    }
    if (updates.length) {
      values.push(req.params.id);
      db.prepare(`UPDATE purchase_orders SET ${updates.join(',')} WHERE id=?`).run(...values);
    }
    audit(req, 'po_update', { id: req.params.id });
    res.json({ message: 'Updated' });
  });

  app.delete('/api/admin/inventory/purchase-orders/:id', auth, (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });
    if (po.status !== 'draft') return res.status(400).json({ error: 'Cannot delete non-draft PO' });

    db.prepare('DELETE FROM purchase_order_items WHERE po_id=?').run(req.params.id);
    db.prepare('DELETE FROM purchase_orders WHERE id=?').run(req.params.id);
    audit(req, 'po_delete', { id: req.params.id, po_number: po.po_number });
    res.json({ message: 'Deleted' });
  });

  app.post('/api/admin/inventory/purchase-orders/:id/submit', auth, (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });
    if (po.status !== 'draft') return res.status(400).json({ error: 'Already submitted' });

    db.prepare("UPDATE purchase_orders SET status='submitted' WHERE id=?").run(req.params.id);
    audit(req, 'po_submit', { id: req.params.id });
    res.json({ message: 'Submitted for approval' });
  });

  app.post('/api/admin/inventory/purchase-orders/:id/approve', auth, (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });
    if (po.status !== 'submitted') return res.status(400).json({ error: 'Cannot approve in current status' });

    db.prepare(`UPDATE purchase_orders SET status='approved', approved_by=?, approved_at=datetime('now') WHERE id=?`).run(req.user.admin_id, req.params.id);
    audit(req, 'po_approve', { id: req.params.id });
    res.json({ message: 'Approved' });
  });

  app.post('/api/admin/inventory/purchase-orders/:id/receive', auth, (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });

    const items = db.prepare('SELECT * FROM purchase_order_items WHERE po_id=?').all(req.params.id);
    if (!items.length) return res.status(400).json({ error: 'No items to receive' });

    const now = getNow();
    for (const poi of items) {
      const qtyToReceive = parseFloat(req.body.received_quantities?.[poi.id] || poi.quantity - poi.received_quantity);
      if (qtyToReceive <= 0) continue;

      // Update PO item
      db.prepare('UPDATE purchase_order_items SET received_quantity=received_quantity+? WHERE id=?')
        .run(qtyToReceive, poi.id);

      // Record stock movement
      const movementId = uuidv4();
      db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, batch_number, reference_type, reference_id, notes, created_by, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          movementId, poi.item_id, po.warehouse_id, 'purchase', qtyToReceive,
          poi.unit_cost, round2(qtyToReceive * poi.unit_cost),
          poi.batch_number || null, 'purchase_order', po.id,
          `Received from PO ${po.po_number}`, req.user?.admin_id || null, now
        );

      // Update stock level
      let level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
        .get(poi.item_id, po.warehouse_id);
      if (level) {
        const newOnHand = level.quantity_on_hand + qtyToReceive;
        db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=quantity_available+?, quantity_inbound=quantity_inbound+?, total_value=?, updated_at=datetime('now') WHERE id=?`)
          .run(newOnHand, qtyToReceive, qtyToReceive, round2(newOnHand * level.average_cost), level.id);
      } else {
        const id = uuidv4();
        db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
            id, poi.item_id, po.warehouse_id, qtyToReceive, qtyToReceive, 0, qtyToReceive, 0,
            0, poi.unit_cost, round2(qtyToReceive * poi.unit_cost), now, now
          );
      }
    }

    // Check if all items fully received
    const allReceived = items.every(oi => oi.received_quantity >= oi.quantity);
    const newStatus = allReceived ? 'received' : 'partially_received';
    db.prepare(`UPDATE purchase_orders SET status='${newStatus}', received_date=? WHERE id=?`)
      .run(now, req.params.id);

    audit(req, 'po_receive', { id: req.params.id, status: newStatus });
    res.json({ message: `PO marked as ${newStatus}`, status: newStatus });
  });

  app.post('/api/admin/inventory/purchase-orders/:id/cancel', auth, (req, res) => {
    const po = db.prepare('SELECT * FROM purchase_orders WHERE id=?').get(req.params.id);
    if (!po) return res.status(404).json({ error: 'Purchase order not found' });
    if (['received', 'cancelled'].includes(po.status)) {
      return res.status(400).json({ error: 'Cannot cancel in current status' });
    }
    db.prepare("UPDATE purchase_orders SET status='cancelled', cancelled_at=datetime('now') WHERE id=?").run(req.params.id);
    audit(req, 'po_cancel', { id: req.params.id });
    res.json({ message: 'Cancelled' });
  });

  // ============================================================
  //  STOCK TRANSFERS
  // ============================================================

  app.get('/api/inventory/transfers', (req, res) => {
    const { status, page_id, limit, offset } = req.query;
    let sql = 'SELECT * FROM stock_transfers WHERE 1=1';
    const params = [];
    if (status)    { sql += ' AND status=?'; params.push(status); }
    if (page_id)   { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/transfers', auth, (req, res) => {
    const { page_id, from_warehouse_id, to_warehouse_id, reason, notes, items } = req.body;
    if (!from_warehouse_id || !to_warehouse_id) {
      return res.status(400).json({ error: 'from_warehouse_id and to_warehouse_id required' });
    }
    if (from_warehouse_id === to_warehouse_id) {
      return res.status(400).json({ error: 'Source and destination must differ' });
    }

    const id = uuidv4();
    const transferNumber = generateTransferNumber(db);
    const now = getNow();

    db.prepare(`INSERT INTO stock_transfers (id, page_id, transfer_number, from_warehouse_id, to_warehouse_id, reason, notes, status, created_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, transferNumber, from_warehouse_id, to_warehouse_id,
        reason || 'restock', notes || '', 'pending', req.user?.admin_id || null, now
      );

    // Insert transfer items
    if (Array.isArray(items)) {
      for (const item of items) {
        db.prepare('INSERT INTO stock_transfer_items (id, transfer_id, item_id, quantity, unit_cost, notes) VALUES (?,?,?,?,?,?)')
          .run(uuidv4(), id, item.item_id, parseFloat(item.quantity) || 0, parseFloat(item.unit_cost) || 0, item.notes || '');
      }
    }

    audit(req, 'transfer_create', { id, transfer_number: transferNumber });
    res.json({ id, transfer_number: transferNumber });
  });

  app.get('/api/inventory/transfers/:id', (req, res) => {
    const transfer = db.prepare('SELECT * FROM stock_transfers WHERE id=?').get(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    const items = db.prepare('SELECT * FROM stock_transfer_items WHERE transfer_id=?').all(req.params.id);
    res.json({ ...transfer, items });
  });

  app.put('/api/admin/inventory/transfers/:id', auth, (req, res) => {
    const transfer = db.prepare('SELECT * FROM stock_transfers WHERE id=?').get(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'pending') return res.status(400).json({ error: 'Can only edit pending transfers' });

    const fields = ['reason', 'notes'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=?`); values.push(req.body[f]); }
    }
    if (updates.length) { values.push(req.params.id); db.prepare(`UPDATE stock_transfers SET ${updates.join(',')} WHERE id=?`).run(...values); }
    res.json({ message: 'Updated' });
  });

  app.post('/api/admin/inventory/transfers/:id/ship', auth, (req, res) => {
    const transfer = db.prepare('SELECT * FROM stock_transfers WHERE id=?').get(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'pending') return res.status(400).json({ error: 'Cannot ship in current status' });

    const items = db.prepare('SELECT * FROM stock_transfer_items WHERE transfer_id=?').all(req.params.id);
    const now = getNow();

    for (const item of items) {
      const qty = parseFloat(item.quantity) || 0;
      // Create stock_movements for transfer_out from source
      const mId = uuidv4();
      db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, zone_id, movement_type, quantity, unit_cost, total_cost, from_warehouse_id, to_warehouse_id, reference_type, reference_id, notes, created_by, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          mId, item.item_id, transfer.from_warehouse_id, null, 'transfer_out', qty, item.unit_cost, round2(qty * item.unit_cost),
          transfer.from_warehouse_id, transfer.to_warehouse_id, 'transfer', transfer.id,
          `Transfer ${transfer.transfer_number}`, req.user?.admin_id || null, now
        );

      // Deduct from source stock
      const srcLevel = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
        .get(item.item_id, transfer.from_warehouse_id);
      if (srcLevel) {
        const newOnHand = Math.max(0, srcLevel.quantity_on_hand - qty);
        db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=GREATEST(0,?-quantity_reserved), quantity_outbound=quantity_outbound+?, updated_at=datetime('now') WHERE id=?`)
          .run(newOnHand, newOnHand, qty, srcLevel.id);
      }

      // Update transfer item shipped quantity
      db.prepare('UPDATE stock_transfer_items SET shipped_quantity=shipped_quantity+? WHERE id=?').run(qty, item.id);
    }

    db.prepare("UPDATE stock_transfers SET status='in_transit', shipped_at=? WHERE id=?").run(now, req.params.id);
    audit(req, 'transfer_ship', { id: req.params.id });
    res.json({ message: 'Transfer shipped' });
  });

  app.post('/api/admin/inventory/transfers/:id/receive', auth, (req, res) => {
    const transfer = db.prepare('SELECT * FROM stock_transfers WHERE id=?').get(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'in_transit') return res.status(400).json({ error: 'Cannot receive in current status' });

    const items = db.prepare('SELECT * FROM stock_transfer_items WHERE transfer_id=?').all(req.params.id);
    const now = getNow();

    for (const item of items) {
      const qty = parseFloat(item.quantity) || 0;
      const mId = uuidv4();
      db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, from_warehouse_id, to_warehouse_id, reference_type, reference_id, notes, created_by, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          mId, item.item_id, transfer.to_warehouse_id, 'transfer_in', qty, item.unit_cost, round2(qty * item.unit_cost),
          transfer.from_warehouse_id, transfer.to_warehouse_id, 'transfer', transfer.id,
          `Receive from transfer ${transfer.transfer_number}`, req.user?.admin_id || null, now
        );

      let level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
        .get(item.item_id, transfer.to_warehouse_id);
      if (level) {
        const newOnHand = level.quantity_on_hand + qty;
        db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=quantity_available+?, quantity_inbound=quantity_inbound+?, total_value=?, updated_at=datetime('now') WHERE id=?`)
          .run(newOnHand, qty, qty, round2(newOnHand * level.average_cost), level.id);
      } else {
        db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
            uuidv4(), item.item_id, transfer.to_warehouse_id, qty, qty, 0, qty, 0,
            0, item.unit_cost, round2(qty * item.unit_cost), now, now
          );
      }

      db.prepare('UPDATE stock_transfer_items SET received_quantity=received_quantity+? WHERE id=?').run(qty, item.id);
    }

    db.prepare("UPDATE stock_transfers SET status='received', received_at=? WHERE id=?").run(now, req.params.id);
    audit(req, 'transfer_receive', { id: req.params.id });
    res.json({ message: 'Transfer received' });
  });

  app.post('/api/admin/inventory/transfers/:id/cancel', auth, (req, res) => {
    const transfer = db.prepare('SELECT * FROM stock_transfers WHERE id=?').get(req.params.id);
    if (!transfer) return res.status(404).json({ error: 'Transfer not found' });
    if (transfer.status !== 'pending') return res.status(400).json({ error: 'Cannot cancel in current status' });
    db.prepare("UPDATE stock_transfers SET status='cancelled' WHERE id=?").run(req.params.id);
    audit(req, 'transfer_cancel', { id: req.params.id });
    res.json({ message: 'Cancelled' });
  });

  // ============================================================
  //  STOCK ADJUSTMENTS
  // ============================================================

  app.get('/api/inventory/adjustments', (req, res) => {
    const { status, warehouse_id, limit, offset } = req.query;
    let sql = 'SELECT * FROM stock_adjustments WHERE 1=1';
    const params = [];
    if (status)      { sql += ' AND status=?'; params.push(status); }
    if (warehouse_id) { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/adjustments', auth, (req, res) => {
    const { page_id, warehouse_id, reason, notes, items } = req.body;
    if (!warehouse_id || !reason) return res.status(400).json({ error: 'warehouse_id and reason required' });

    const id = uuidv4();
    const adjustmentNumber = generateAdjustmentNumber(db);
    const now = getNow();

    db.prepare(`INSERT INTO stock_adjustments (id, page_id, adjustment_number, warehouse_id, reason, notes, status, created_at)
      VALUES (?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, adjustmentNumber, warehouse_id, reason, notes || '', 'pending', now
      );

    if (Array.isArray(items)) {
      for (const item of items) {
        db.prepare('INSERT INTO stock_adjustment_items (id, adjustment_id, item_id, quantity, reason, notes) VALUES (?,?,?,?,?,?)')
          .run(uuidv4(), id, item.item_id, parseFloat(item.quantity) || 0, item.reason || null, item.notes || '');
      }
    }

    audit(req, 'adjustment_create', { id, adjustment_number: adjustmentNumber });
    res.json({ id, adjustment_number: adjustmentNumber });
  });

  app.get('/api/inventory/adjustments/:id', (req, res) => {
    const adj = db.prepare('SELECT * FROM stock_adjustments WHERE id=?').get(req.params.id);
    if (!adj) return res.status(404).json({ error: 'Adjustment not found' });
    const items = db.prepare('SELECT * FROM stock_adjustment_items WHERE adjustment_id=?').all(req.params.id);
    res.json({ ...adj, items });
  });

  app.post('/api/admin/inventory/adjustments/:id/approve', auth, (req, res) => {
    const adj = db.prepare('SELECT * FROM stock_adjustments WHERE id=?').get(req.params.id);
    if (!adj) return res.status(404).json({ error: 'Adjustment not found' });
    if (adj.status !== 'pending') return res.status(400).json({ error: 'Already processed' });

    const items = db.prepare('SELECT * FROM stock_adjustment_items WHERE adjustment_id=?').all(req.params.id);
    const now = getNow();

    for (const ai of items) {
      const qty = parseFloat(ai.quantity) || 0;
      const movementId = uuidv4();
      const mType = qty > 0 ? 'adjustment' : 'adjustment';

      db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, quantity, unit_cost, total_cost, reference_type, reference_id, notes, created_by, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          movementId, ai.item_id, adj.warehouse_id, mType, qty, 0, 0,
          'adjustment', adj.id, ai.reason || ai.notes || 'Adjustment', req.user?.admin_id || null, now
        );

      let level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
        .get(ai.item_id, adj.warehouse_id);
      if (level) {
        const newOnHand = Math.max(0, level.quantity_on_hand + qty);
        const newAvailable = Math.max(0, newOnHand - (level.quantity_reserved || 0));
        db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=?, updated_at=datetime('now') WHERE id=?`)
          .run(newOnHand, newAvailable, level.id);
      } else {
        db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available, quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
            uuidv4(), ai.item_id, adj.warehouse_id, Math.max(0, qty), Math.max(0, qty), 0, 0, 0,
            0, 0, 0, now, now
          );
      }
    }

    db.prepare(`UPDATE stock_adjustments SET status='approved', approved_by=?, approved_at=datetime('now') WHERE id=?`)
      .run(req.user.admin_id, req.params.id);

    audit(req, 'adjustment_approve', { id: req.params.id });
    res.json({ message: 'Adjustment approved and applied' });
  });

  app.post('/api/admin/inventory/adjustments/:id/reject', auth, (req, res) => {
    const adj = db.prepare('SELECT * FROM stock_adjustments WHERE id=?').get(req.params.id);
    if (!adj) return res.status(404).json({ error: 'Adjustment not found' });
    db.prepare(`UPDATE stock_adjustments SET status='rejected', approved_by=?, approved_at=datetime('now') WHERE id=?`)
      .run(req.user.admin_id, req.params.id);
    audit(req, 'adjustment_reject', { id: req.params.id });
    res.json({ message: 'Adjustment rejected' });
  });

  // ============================================================
  //  STOCK TAKES
  // ============================================================

  app.get('/api/inventory/stock-takes', (req, res) => {
    const { warehouse_id, status, limit, offset } = req.query;
    let sql = 'SELECT * FROM stock_takes WHERE 1=1';
    const params = [];
    if (warehouse_id) { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    if (status)       { sql += ' AND status=?'; params.push(status); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/stock-takes', auth, (req, res) => {
    const { page_id, warehouse_id, type, notes } = req.body;
    if (!warehouse_id) return res.status(400).json({ error: 'warehouse_id is required' });

    const id = uuidv4();
    const now = getNow();
    db.prepare(`INSERT INTO stock_takes (id, page_id, warehouse_id, status, type, notes, started_at, created_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, warehouse_id, 'in_progress', type || 'full', notes || '', now, req.user?.admin_id || null, now
      );

    // Snapshot current stock levels
    const levels = db.prepare('SELECT * FROM stock_levels WHERE warehouse_id=?').all(warehouse_id);
    for (const l of levels) {
      db.prepare('INSERT INTO stock_take_items (id, stock_take_id, item_id, expected_quantity, counted_quantity, variance, variance_value) VALUES (?,?,?,?,?,?,?)')
        .run(uuidv4(), id, l.item_id, l.quantity_on_hand, 0, 0, 0);
    }

    audit(req, 'stock_take_start', { id, warehouse_id });
    res.json({ id });
  });

  app.get('/api/inventory/stock-takes/:id', (req, res) => {
    const st = db.prepare('SELECT * FROM stock_takes WHERE id=?').get(req.params.id);
    if (!st) return res.status(404).json({ error: 'Stock take not found' });
    const items = db.prepare('SELECT * FROM stock_take_items WHERE stock_take_id=?').all(req.params.id);
    res.json({ ...st, items });
  });

  app.put('/api/admin/inventory/stock-takes/:id', auth, (req, res) => {
    const { items } = req.body;
    if (!Array.isArray(items)) return res.status(400).json({ error: 'items array required' });

    for (const item of items) {
      const sti = db.prepare('SELECT * FROM stock_take_items WHERE id=?').get(item.id);
      if (!sti) continue;

      const counted = parseFloat(item.counted_quantity) || 0;
      const variance = round2(counted - sti.expected_quantity);
      const varianceValue = round2(variance * (item.unit_cost || 0));

      db.prepare('UPDATE stock_take_items SET counted_quantity=?, variance=?, variance_value=?, notes=? WHERE id=?')
        .run(counted, variance, varianceValue, item.notes || null, item.id);
    }

    audit(req, 'stock_take_update', { id: req.params.id });
    res.json({ message: 'Counts updated' });
  });

  app.post('/api/admin/inventory/stock-takes/:id/complete', auth, (req, res) => {
    const st = db.prepare('SELECT * FROM stock_takes WHERE id=?').get(req.params.id);
    if (!st) return res.status(404).json({ error: 'Stock take not found' });
    if (st.status === 'completed') return res.status(400).json({ error: 'Already completed' });

    const items = db.prepare('SELECT * FROM stock_take_items WHERE stock_take_id=?').all(req.params.id);
    const now = getNow();

    for (const item of items) {
      if (item.counted_quantity > 0 && item.variance !== 0) {
        const adjustmentId = uuidv4();
        db.prepare(`INSERT INTO stock_adjustments (id, page_id, adjustment_number, warehouse_id, reason, notes, status, created_at)
          VALUES (?,?,?,?,?,?,?,?)`).run(
            adjustmentId, st.page_id, `ADJ-${st.id.substring(0, 8).toUpperCase()}`, st.warehouse_id,
            'stock_take', 'Physical count variance', 'pending', now
          );
        db.prepare('INSERT INTO stock_adjustment_items (id, adjustment_id, item_id, quantity, reason) VALUES (?,?,?,?,?)')
          .run(uuidv4(), adjustmentId, item.item_id, item.variance, 'Stock take count');
      }
    }

    db.prepare(`UPDATE stock_takes SET status='completed', completed_at=datetime('now') WHERE id=?`).run(req.params.id);
    audit(req, 'stock_take_complete', { id: req.params.id });
    res.json({ message: 'Stock take completed' });
  });

  app.post('/api/admin/inventory/stock-takes/:id/cancel', auth, (req, res) => {
    db.prepare("UPDATE stock_takes SET status='cancelled' WHERE id=?").run(req.params.id);
    audit(req, 'stock_take_cancel', { id: req.params.id });
    res.json({ message: 'Cancelled' });
  });

  // ============================================================
  //  SUPPLIERS
  // ============================================================

  app.get('/api/inventory/suppliers', (req, res) => {
    const { active, page_id, limit, offset } = req.query;
    let sql = 'SELECT * FROM suppliers WHERE 1=1';
    const params = [];
    if (active !== undefined) { sql += ' AND active=?'; params.push(active === 'true' ? 1 : 0); }
    if (page_id)   { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY name ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/suppliers', auth, (req, res) => {
    const { page_id, name, code, contact_person, email, phone, address, city, state, country, postal_code, tax_id, payment_terms, credit_limit, currency, notes } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });

    const id = uuidv4();
    db.prepare(`INSERT INTO suppliers (id, page_id, name, code, contact_person, email, phone, address, city, state, country, postal_code, tax_id, payment_terms, credit_limit, currency, notes, active, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, name, code || null, contact_person || null, email || null, phone || null,
        address || null, city || null, state || null, country || 'US', postal_code || null,
        tax_id || null, payment_terms || 'Net 30', credit_limit || 0, currency || 'USD', notes || '', 1, getNow()
      );

    audit(req, 'supplier_create', { id, name });
    res.json({ id });
  });

  app.get('/api/inventory/suppliers/:id', (req, res) => {
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id=?').get(req.params.id);
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' });

    const poCount = db.prepare('SELECT COUNT(*) as c FROM purchase_orders WHERE supplier_id=?').get(req.params.id).c;
    const lastPo = db.prepare('SELECT * FROM purchase_orders WHERE supplier_id=? ORDER BY created_at DESC LIMIT 1').get(req.params.id);

    res.json({ ...supplier, po_count: poCount, last_po: lastPo || null });
  });

  app.put('/api/admin/inventory/suppliers/:id', auth, (req, res) => {
    const supplier = db.prepare('SELECT * FROM suppliers WHERE id=?').get(req.params.id);
    if (!supplier) return res.status(404).json({ error: 'Supplier not found' });

    const fields = ['name', 'code', 'contact_person', 'email', 'phone', 'address', 'city', 'state',
      'country', 'postal_code', 'tax_id', 'payment_terms', 'credit_limit', 'currency', 'rating', 'notes', 'active'];
    const updates = [];
    const values = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) { updates.push(`${f}=?`); values.push(req.body[f]); }
    }
    if (updates.length) { values.push(req.params.id); db.prepare(`UPDATE suppliers SET ${updates.join(',')} WHERE id=?`).run(...values); }
    res.json({ message: 'Updated' });
  });

  app.delete('/api/admin/inventory/suppliers/:id', auth, (req, res) => {
    const hasPO = db.prepare('SELECT COUNT(*) as c FROM purchase_orders WHERE supplier_id=?').get(req.params.id).c;
    if (hasPO > 0) return res.status(400).json({ error: 'Cannot delete supplier with purchase orders' });

    db.prepare('UPDATE suppliers SET active=0 WHERE id=?').run(req.params.id);
    audit(req, 'supplier_delete', { id: req.params.id });
    res.json({ message: 'Deactivated' });
  });

  app.get('/api/inventory/suppliers/:id/purchase-orders', (req, res) => {
    const pos = db.prepare('SELECT * FROM purchase_orders WHERE supplier_id=? ORDER BY created_at DESC LIMIT 100').all(req.params.id);
    res.json(pos);
  });

  // ============================================================
  //  ALERTS
  // ============================================================

  app.get('/api/inventory/alerts', (req, res) => {
    const { resolved, page_id, severity, limit, offset } = req.query;
    let sql = 'SELECT * FROM inventory_alerts WHERE 1=1';
    const params = [];
    if (resolved !== undefined) { sql += ' AND resolved=?'; params.push(resolved === 'true' ? 1 : 0); }
    else                         { sql += ' AND resolved=0'; }
    if (page_id)    { sql += ' AND page_id=?'; params.push(page_id); }
    if (severity)   { sql += ' AND severity=?'; params.push(severity); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/admin/inventory/alerts/:id/acknowledge', auth, (req, res) => {
    db.prepare(`UPDATE inventory_alerts SET acknowledged=1, acknowledged_by=?, acknowledged_at=datetime('now') WHERE id=?`)
      .run(req.user.admin_id, req.params.id);
    audit(req, 'alert_acknowledge', { id: req.params.id });
    res.json({ message: 'Acknowledged' });
  });

  app.post('/api/admin/inventory/alerts/:id/resolve', auth, (req, res) => {
    db.prepare(`UPDATE inventory_alerts SET resolved=1, resolved_at=datetime('now') WHERE id=?`).run(req.params.id);
    audit(req, 'alert_resolve', { id: req.params.id });
    res.json({ message: 'Resolved' });
  });

  // ============================================================
  //  VALUATIONS
  // ============================================================

  app.get('/api/inventory/valuations', (req, res) => {
    const { page_id, warehouse_id, limit, offset } = req.query;
    let sql = 'SELECT * FROM inventory_valuations WHERE 1=1';
    const params = [];
    if (page_id)       { sql += ' AND page_id=?'; params.push(page_id); }
    if (warehouse_id)  { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 50, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/inventory/valuations/latest', (req, res) => {
    const { warehouse_id } = req.query;
    let sql = 'SELECT * FROM inventory_valuations WHERE 1=1';
    const params = [];
    if (warehouse_id) { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    sql += ' ORDER BY created_at DESC LIMIT 1';
    const row = db.prepare(sql).all(...params);
    res.json(row.length ? row[0] : null);
  });

  app.post('/api/admin/inventory/valuations/calculate', auth, (req, res) => {
    const { warehouse_id, page_id } = req.body;
    let sql = `
      SELECT SUM(sl.total_value) as total_value, SUM(sl.quantity_on_hand) as total_quantity,
        COUNT(*) as total_items, SUM(sl.average_cost * sl.quantity_on_hand) as total_cost
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      WHERE i.status = 'active'
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND sl.warehouse_id=?'; params.push(warehouse_id); }
    if (page_id)      { sql += ' AND i.page_id=?'; params.push(page_id); }
    const row = db.prepare(sql).get(...params);

    const id = uuidv4();
    db.prepare(`INSERT INTO inventory_valuations (id, page_id, warehouse_id, total_items, total_quantity, total_value, total_cost, valuation_method, snapshot_data, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
        id, page_id || null, warehouse_id || null,
        row?.total_items || 0, row?.total_quantity || 0, row?.total_value || 0, row?.total_cost || 0,
        'weighted_average', JSON.stringify({ breakdown: row || {} }), getNow()
      );

    audit(req, 'valuation_calculate', { id, warehouse_id });
    res.json({ id, total_value: row?.total_value || 0, total_cost: row?.total_cost || 0, total_items: row?.total_items || 0 });
  });

  // ============================================================
  //  REPORTS
  // ============================================================

  app.get('/api/inventory/reports/stock-summary', (req, res) => {
    const { warehouse_id } = req.query;
    let sql = `
      SELECT i.category,
        COUNT(DISTINCT i.id) as item_count,
        SUM(sl.quantity_on_hand) as total_qty,
        SUM(sl.total_value) as total_value,
        SUM(CASE WHEN sl.quantity_on_hand <= i.reorder_point THEN 1 ELSE 0 END) as low_stock_count
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      WHERE i.status = 'active'
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND sl.warehouse_id=?'; params.push(warehouse_id); }
    sql += ' GROUP BY i.category ORDER BY total_value DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/inventory/reports/movements', (req, res) => {
    const { from_date, to_date, warehouse_id } = req.query;
    let sql = `
      SELECT date(created_at) as date, movement_type,
        SUM(quantity) as total_qty, SUM(total_cost) as total_cost, COUNT(*) as count
      FROM stock_movements WHERE 1=1
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND warehouse_id=?'; params.push(warehouse_id); }
    if (from_date)    { sql += ' AND date(created_at) >= date(?)'; params.push(from_date); }
    if (to_date)      { sql += ' AND date(created_at) <= date(?)'; params.push(to_date); }
    sql += ' GROUP BY date(created_at), movement_type ORDER BY date DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/inventory/reports/valuation', (req, res) => {
    const { warehouse_id } = req.query;
    let sql = `
      SELECT i.category, i.cost_price, sl.quantity_on_hand,
        sl.average_cost, (sl.quantity_on_hand * sl.average_cost) as line_value
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      WHERE i.status = 'active'
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND sl.warehouse_id=?'; params.push(warehouse_id); }
    sql += ' ORDER BY line_value DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/inventory/reports/slow-moving', (req, res) => {
    const { days } = req.query;
    const thresholdDays = parseInt(days) || 90;
    const rows = db.prepare(`
      SELECT i.*, sl.quantity_on_hand,
        (SELECT COUNT(*) FROM stock_movements sm WHERE sm.item_id = i.id AND sm.movement_type IN ('sale','transfer_out') AND date(sm.created_at) >= date('now', '-' || ? || ' days')) as movement_count,
        sl.quantity_on_hand * i.cost_price as carrying_value
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      WHERE i.status = 'active' AND sl.quantity_on_hand > 0
      ORDER BY movement_count ASC, carrying_value DESC
    `).all(thresholdDays);
    res.json(rows);
  });

  app.get('/api/inventory/reports/abc-analysis', (req, res) => {
    const { warehouse_id } = req.query;
    let sql = `
      SELECT i.id, i.name, i.sku, i.cost_price,
        sl.quantity_on_hand,
        (sl.quantity_on_hand * i.cost_price) as annual_usage_value
      FROM stock_levels sl
      JOIN inventory_items i ON i.id = sl.item_id
      WHERE i.status = 'active' AND sl.quantity_on_hand > 0
    `;
    const params = [];
    if (warehouse_id) { sql += ' AND sl.warehouse_id=?'; params.push(warehouse_id); }
    sql += ' ORDER BY annual_usage_value DESC';

    const items = db.prepare(sql).all(...params);
    const totalValue = items.reduce((sum, i) => sum + (i.annual_usage_value || 0), 0);
    let cumulative = 0;
    const classified = items.map(item => {
      cumulative += item.annual_usage_value || 0;
      const pct = totalValue > 0 ? (cumulative / totalValue) * 100 : 0;
      let cls = 'C';
      if (pct <= 80) cls = 'A';
      else if (pct <= 95) cls = 'B';
      return { ...item, abc_class: cls, cumulative_pct: round2(pct) };
    });
    res.json(classified);
  });

  app.get('/api/inventory/reports/purchase-orders', (req, res) => {
    const { from_date, to_date, status, supplier_id } = req.query;
    let sql = `
      SELECT po.*, s.name as supplier_name, s.code as supplier_code,
        (SELECT COUNT(*) FROM purchase_order_items WHERE po_id=po.id) as item_count
      FROM purchase_orders po
      LEFT JOIN suppliers s ON s.id = po.supplier_id
      WHERE 1=1
    `;
    const params = [];
    if (status)      { sql += ' AND po.status=?'; params.push(status); }
    if (supplier_id) { sql += ' AND po.supplier_id=?'; params.push(supplier_id); }
    if (from_date)   { sql += ' AND date(po.created_at) >= date(?)'; params.push(from_date); }
    if (to_date)     { sql += ' AND date(po.created_at) <= date(?)'; params.push(to_date); }
    sql += ' ORDER BY po.created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  // ============================================================
  //  SYSTEM UTILITIES
  // ============================================================

  // Periodic check triggers (can be called from a cron-like route)
  app.post('/api/admin/inventory/run-checks', auth, (req, res) => {
    const pageId = req.body.page_id || null;
    const result = { low_stock: 0, expiring: 0 };
    checkLowStock(db, pageId).then(() => { result.low_stock++; }).catch(() => {});
    checkExpiringItems(db, pageId).then(() => { result.expiring++; }).catch(() => {});
    res.json({ message: 'Checks initiated', result });
  });

  app.post('/api/admin/inventory/recalculate/:warehouseId', auth, (req, res) => {
    recalculateStockLevels(db, req.params.warehouseId).then(() => {
      audit(req, 'stock_recalculate', { warehouse_id: req.params.warehouseId });
      res.json({ message: 'Stock levels recalculated', warehouse_id: req.params.warehouseId });
    }).catch(err => res.status(500).json({ error: err.message }));
  });

  // ============================================================
  //  PHARMA INTEGRATION: Drug-Enhanced Inventory
  // ============================================================

  // GET /api/inventory/pharma/items — List items with drug metadata
  app.get('/api/inventory/pharma/items', auth, (req, res) => {
    const { category, search, limit, offset } = req.query;
    let sql = `
      SELECT i.*,
        d.id as drug_id, d.ndc_code, d.brand_name, d.generic_name, d.dosage_form,
        d.strength, d.route, d.drug_class, d.controlled_schedule, d.narcotic_class,
        d.requires_prescription, d.storage_requirements, d.dangerous_good_class,
        d.temperature_controlled, d.min_storage_temp, d.max_storage_temp,
        d.cold_chain_required, d.manufacturer, d.fda_approval_date,
        sl.quantity_on_hand, sl.warehouse_id, w.name as warehouse_name,
        (SELECT MIN(expiry_date) FROM stock_movements sm
          WHERE sm.item_id = i.id AND sm.expiry_date IS NOT NULL
          AND sm.movement_type IN ('purchase','transfer_in')) as earliest_expiry
      FROM inventory_items i
      LEFT JOIN drugs d ON d.inventory_item_id = i.id
      LEFT JOIN stock_levels sl ON sl.item_id = i.id
      LEFT JOIN warehouses w ON w.id = sl.warehouse_id
      WHERE i.status = 'active'
    `;
    const params = [];
    if (category) { sql += ' AND i.category=?'; params.push(category); }
    if (search) {
      sql += ' AND (i.name LIKE ? OR i.sku LIKE ? OR i.barcode LIKE ? OR d.brand_name LIKE ? OR d.generic_name LIKE ? OR d.ndc_code LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like, like, like);
    }
    sql += ' ORDER BY i.name ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit) || 100, parseInt(offset) || 0);
    res.json(db.prepare(sql).all(...params));
  });

  // GET /api/inventory/pharma/batches/:batchId — Batch detail with cold chain
  app.get('/api/inventory/pharma/batches/:batchId', auth, (req, res) => {
    const batch = db.prepare(`
      SELECT
        d.id as drug_id, d.brand_name, d.generic_name, d.ndc_code, d.dosage_form, d.strength,
        i.id as item_id, i.sku, i.name as item_name,
        sm.batch_number, sm.expiry_date, sm.warehouse_id, w.name as warehouse_name,
        wz.temperature_min, wz.temperature_max, wz.name as zone_name
      FROM stock_movements sm
      JOIN inventory_items i ON i.id = sm.item_id
      LEFT JOIN drugs d ON d.inventory_item_id = i.id
      LEFT JOIN warehouses w ON w.id = sm.warehouse_id
      LEFT JOIN warehouse_zones wz ON wz.id = sm.zone_id
      WHERE sm.batch_number = ? AND sm.movement_type IN ('purchase','transfer_in')
      ORDER BY sm.created_at DESC LIMIT 1
    `).get(req.params.batchId);
    if (!batch) return res.status(404).json({ error: 'Batch not found' });

    // Get all movements for this batch
    const movements = db.prepare(`
      SELECT * FROM stock_movements WHERE batch_number=? ORDER BY created_at DESC
    `).all(req.params.batchId);

    // Calculate current quantity for this batch
    const balance = db.prepare(`
      SELECT
        SUM(CASE WHEN movement_type IN ('purchase','transfer_in','return','found') THEN quantity ELSE 0 END) as inbound,
        SUM(CASE WHEN movement_type IN ('sale','transfer_out','adjustment','damage','dispense') THEN quantity ELSE 0 END) as outbound
      FROM stock_movements WHERE batch_number=?
    `).get(req.params.batchId);

    // Cold chain temperature log (if table exists)
    let tempLogs = [];
    try {
      tempLogs = db.prepare(`
        SELECT * FROM cold_chain_temperatures
        WHERE batch_number=?
        ORDER BY recorded_at DESC
        LIMIT 50
      `).all(req.params.batchId);
    } catch (e) { /* table may not exist */ }

    // Storage conditions
    const storageConditions = {
      temperature_controlled: !!(batch.drug_id && (batch.min_storage_temp != null || batch.max_storage_temp != null)),
      min_temp: batch.temperature_min || null,
      max_temp: batch.temperature_max || null,
      cold_chain_required: !!(batch.drug_id && batch.temperature_min != null),
      storage_zone: batch.zone_name || null,
    };

    res.json({
      batch,
      movements,
      current_quantity: round2((balance?.inbound || 0) - (balance?.outbound || 0)),
      inbound_qty: round2(balance?.inbound || 0),
      outbound_qty: round2(balance?.outbound || 0),
      storage_conditions: storageConditions,
      temperature_logs: tempLogs,
      expires_in_days: batch.expiry_date ?
        Math.floor((new Date(batch.expiry_date) - new Date()) / (1000 * 60 * 60 * 24)) : null,
    });
  });

  // POST /api/inventory/pharma/stock/adjust — Adjust stock with pharma reason codes
  app.post('/api/inventory/pharma/stock/adjust', auth, (req, res) => {
    const { drug_id, batch_id, batch_number, warehouse_id, quantity_change, reason, notes, expiry_date } = req.body;
    if (!reason) return res.status(400).json({ error: 'reason is required' });

    const validReasons = ['dispensed', 'expired', 'recalled', 'damaged', 'returned', 'wastage', 'count_variance', 'transfer'];
    if (!validReasons.includes(reason)) {
      return res.status(400).json({ error: `Invalid reason. Must be one of: ${validReasons.join(', ')}` });
    }

    let itemId = drug_id;
    let item = null;

    // If drug_id provided, resolve to inventory_item
    if (drug_id) {
      const drug = db.prepare('SELECT inventory_item_id, brand_name, controlled_schedule FROM drugs WHERE id=?').get(drug_id);
      if (!drug) return res.status(404).json({ error: 'Drug not found' });
      if (!drug.inventory_item_id) return res.status(400).json({ error: 'Drug is not linked to an inventory item' });
      itemId = drug.inventory_item_id;
      item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(itemId);
      if (!item) return res.status(404).json({ error: 'Inventory item not found' });
    }

    if (!itemId) return res.status(400).json({ error: 'drug_id or item_id required' });
    if (quantity_change === undefined || quantity_change === null) {
      return res.status(400).json({ error: 'quantity_change is required' });
    }

    if (!item) item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(itemId);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const qty = parseFloat(quantity_change);
    if (isNaN(qty) || qty === 0) return res.status(400).json({ error: 'quantity_change must be non-zero' });

    const targetWarehouse = warehouse_id || (db.prepare(
      'SELECT warehouse_id FROM stock_levels WHERE item_id=? ORDER BY quantity_on_hand DESC LIMIT 1'
    ).get(itemId)?.warehouse_id);

    if (!targetWarehouse) return res.status(400).json({ error: 'warehouse_id required or no stock location' });

    const movementId = uuidv4();
    const now = getNow();
    const movementType = qty > 0 ? 'return' : 'dispense';

    // Record stock movement
    db.prepare(`INSERT INTO stock_movements (id, item_id, warehouse_id, movement_type, quantity, unit_cost,
      total_cost, batch_number, expiry_date, reference_type, reference_id, notes, created_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        movementId, itemId, targetWarehouse, movementType, qty,
        item.cost_price || 0, round2(Math.abs(qty) * (item.cost_price || 0)),
        batch_number || batch_id || null, expiry_date || null,
        'pharma_adjustment', reason, notes || `Pharma adjustment: ${reason}`,
        req.user?.admin_id || null, now
      );

    // Update stock level
    const level = db.prepare('SELECT * FROM stock_levels WHERE item_id=? AND warehouse_id=?')
      .get(itemId, targetWarehouse);
    if (level) {
      const newOnHand = Math.max(0, level.quantity_on_hand + qty);
      const newAvailable = Math.max(0, newOnHand - (level.quantity_reserved || 0));
      db.prepare(`UPDATE stock_levels SET quantity_on_hand=?, quantity_available=?,
        quantity_outbound = quantity_outbound + ?, updated_at=datetime('now') WHERE id=?`)
        .run(newOnHand, newAvailable, Math.abs(qty), level.id);
    } else if (qty > 0) {
      db.prepare(`INSERT INTO stock_levels (id, item_id, warehouse_id, quantity_on_hand, quantity_available,
        quantity_reserved, quantity_inbound, quantity_outbound, reorder_point, average_cost, total_value, created_at, updated_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(
          uuidv4(), itemId, targetWarehouse, qty, qty, 0, qty, 0, 0,
          item.cost_price || 0, round2(qty * (item.cost_price || 0)), now, now
        );
    }

    // If controlled substance, log it
    let controlledLogId = null;
    try {
      const drugRecord = drug_id ?
        db.prepare('SELECT * FROM drugs WHERE id=?').get(drug_id) : null;
      if (drugRecord && drugRecord.controlled_schedule) {
        controlledLogId = uuidv4();
        db.prepare(`INSERT INTO controlled_substance_log (id, drug_id, item_id, batch_number, transaction_type,
          quantity_change, reason, performed_by, witness_id, notes, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
            controlledLogId, drug_id || null, itemId, batch_number || batch_id || null,
            reason, qty, reason, req.user?.admin_id || null, req.body.witness_id || null,
            notes || '', now
          );
      }
    } catch (e) {
      // controlled_substance_log table may not exist; ignore
    }

    audit(req, 'pharma_stock_adjust', {
      movement_id: movementId, drug_id, batch_id, quantity_change: qty,
      reason, controlled_log_id: controlledLogId,
    });

    res.json({
      movement_id: movementId,
      controlled_substance_log_id: controlledLogId,
      item_id: itemId,
      warehouse_id: targetWarehouse,
      quantity_change: qty,
      reason,
      adjusted_at: now,
    });
  });

  // GET /api/inventory/pharma/expiry-report — Full expiry analysis
  app.get('/api/inventory/pharma/expiry-report', auth, (req, res) => {
    // Get batches with their current balance and expiry dates
    const rows = db.prepare(`
      SELECT
        sm.item_id, sm.batch_number, sm.expiry_date, sm.warehouse_id,
        i.name as item_name, i.sku, i.cost_price,
        d.brand_name, d.generic_name, d.ndc_code,
        w.name as warehouse_name,
        SUM(CASE WHEN sm.movement_type IN ('purchase','transfer_in','return','found') THEN sm.quantity ELSE 0 END) -
          COALESCE((
            SELECT SUM(sm2.quantity) FROM stock_movements sm2
            WHERE sm2.item_id = sm.item_id AND sm2.batch_number = sm.batch_number
            AND sm2.movement_type IN ('sale','transfer_out','adjustment','damage','dispense')
          ), 0) as current_qty
      FROM stock_movements sm
      JOIN inventory_items i ON i.id = sm.item_id
      LEFT JOIN drugs d ON d.inventory_item_id = i.id
      LEFT JOIN warehouses w ON w.id = sm.warehouse_id
      WHERE sm.expiry_date IS NOT NULL
        AND sm.batch_number IS NOT NULL
        AND i.expiry_tracking = 1
      GROUP BY sm.item_id, sm.batch_number, sm.expiry_date, sm.warehouse_id
    `).all();

    const now = new Date();
    const day30 = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const day60 = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000);
    const day90 = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

    const buckets = {
      already_expired: [],
      expiring_30d: [],
      expiring_60d: [],
      expiring_90d: [],
      later: [],
    };

    let near_expiry_value = 0;

    for (const r of rows) {
      const expiry = new Date(r.expiry_date);
      const currentQty = Math.max(0, parseFloat(r.current_qty) || 0);
      if (currentQty <= 0) continue;

      const lineValue = currentQty * (r.cost_price || 0);
      const enriched = { ...r, current_qty: currentQty, line_value: round2(lineValue) };

      if (expiry < now) {
        buckets.already_expired.push(enriched);
      } else if (expiry <= day30) {
        buckets.expiring_30d.push(enriched);
        near_expiry_value += lineValue;
      } else if (expiry <= day60) {
        buckets.expiring_60d.push(enriched);
        near_expiry_value += lineValue;
      } else if (expiry <= day90) {
        buckets.expiring_90d.push(enriched);
        near_expiry_value += lineValue;
      } else {
        buckets.later.push(enriched);
      }
    }

    // Sort by expiry date ascending (most urgent first)
    for (const key of Object.keys(buckets)) {
      buckets[key].sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date));
    }

    res.json({
      generated_at: getNow(),
      summary: {
        already_expired_count: buckets.already_expired.length,
        expiring_30d_count: buckets.expiring_30d.length,
        expiring_60d_count: buckets.expiring_60d.length,
        expiring_90d_count: buckets.expiring_90d.length,
        near_expiry_value: round2(near_expiry_value),
      },
      ...buckets,
    });
  });

  // POST /api/inventory/pharma/barcode/lookup — Lookup drug by NDC/barcode
  app.post('/api/inventory/pharma/barcode/lookup', auth, (req, res) => {
    const { barcode, ndc } = req.body;
    if (!barcode && !ndc) return res.status(400).json({ error: 'barcode or ndc required' });

    let item = null;
    let drug = null;

    if (ndc) {
      drug = db.prepare(`
        SELECT d.*, i.name as item_name, i.sku, i.barcode, i.cost_price, i.selling_price,
          i.min_stock_level, i.reorder_point
        FROM drugs d
        LEFT JOIN inventory_items i ON i.id = d.inventory_item_id
        WHERE d.ndc_code = ?
      `).get(ndc);
      if (drug) item = db.prepare('SELECT * FROM inventory_items WHERE id=?').get(drug.inventory_item_id);
    }

    if (!item && barcode) {
      item = db.prepare('SELECT * FROM inventory_items WHERE barcode=? OR sku=?').get(barcode, barcode);
      if (item) {
        drug = db.prepare('SELECT * FROM drugs WHERE inventory_item_id=?').get(item.id);
      }
    }

    if (!item && !drug) {
      return res.status(404).json({ error: 'Drug or item not found', searched: { barcode, ndc } });
    }

    // Get batches with stock for this item
    let batches = [];
    let currentStock = 0;
    if (item) {
      const stockRows = db.prepare(`
        SELECT sl.warehouse_id, sl.quantity_on_hand, w.name as warehouse_name
        FROM stock_levels sl LEFT JOIN warehouses w ON w.id = sl.warehouse_id
        WHERE sl.item_id=?
      `).all(item.id);
      currentStock = stockRows.reduce((sum, s) => sum + (s.quantity_on_hand || 0), 0);

      batches = db.prepare(`
        SELECT sm.batch_number, sm.expiry_date, sm.warehouse_id,
          w.name as warehouse_name,
          SUM(CASE WHEN sm.movement_type IN ('purchase','transfer_in','return','found') THEN sm.quantity ELSE 0 END) -
          COALESCE((SELECT SUM(sm2.quantity) FROM stock_movements sm2
            WHERE sm2.item_id = sm.item_id AND sm2.batch_number = sm.batch_number
            AND sm2.movement_type IN ('sale','transfer_out','adjustment','damage','dispense')), 0) as quantity
        FROM stock_movements sm
        LEFT JOIN warehouses w ON w.id = sm.warehouse_id
        WHERE sm.item_id=? AND sm.batch_number IS NOT NULL
        GROUP BY sm.batch_number, sm.expiry_date, sm.warehouse_id
        HAVING quantity > 0
        ORDER BY sm.expiry_date ASC
      `).all(item.id);
    }

    // Log the lookup
    try {
      db.prepare(`INSERT INTO barcode_scan_log (id, scanned_code, scan_type, drug_id, item_id, scanned_by, scanned_at)
        VALUES (?,?,?,?,?,?,?)`).run(
          uuidv4(), barcode || ndc, ndc ? 'ndc' : 'barcode',
          drug?.id || null, item?.id || null,
          req.user?.admin_id || null, getNow()
        );
    } catch (e) { /* table may not exist */ }

    res.json({
      found: true,
      drug: drug || null,
      item: item || null,
      current_stock: round2(currentStock),
      warehouses: item ? db.prepare(`
        SELECT sl.warehouse_id, sl.quantity_on_hand, w.name as warehouse_name
        FROM stock_levels sl LEFT JOIN warehouses w ON w.id = sl.warehouse_id
        WHERE sl.item_id=?
      `).all(item.id) : [],
      batches: batches.map(b => ({ ...b, quantity: round2(b.quantity) })),
      requires_prescription: !!(drug && drug.requires_prescription),
      is_controlled: !!(drug && drug.controlled_schedule),
      drug_class: drug?.drug_class || null,
    });
  });

  // GET /api/inventory/pharma/controlled/balance — Controlled substance balances
  app.get('/api/inventory/pharma/controlled/balance', auth, (req, res) => {
    const drugs = db.prepare(`
      SELECT d.*, i.sku, i.cost_price
      FROM drugs d
      LEFT JOIN inventory_items i ON i.id = d.inventory_item_id
      WHERE d.controlled_schedule IS NOT NULL AND d.controlled_schedule != ''
        AND d.controlled_schedule != 'non_controlled'
      ORDER BY d.controlled_schedule, d.brand_name ASC
    `).all();

    const results = [];
    for (const drug of drugs) {
      if (!drug.inventory_item_id) continue;

      // Compute current balance across all warehouses
      const stockRows = db.prepare(
        'SELECT SUM(quantity_on_hand) as total, COUNT(*) as locations FROM stock_levels WHERE item_id=?'
      ).get(drug.inventory_item_id);
      const currentBalance = stockRows?.total || 0;

      // Last transaction
      const lastTx = drug.inventory_item_id ? db.prepare(`
        SELECT sm.*, d.brand_name FROM stock_movements sm
        LEFT JOIN inventory_items i ON i.id = sm.item_id
        LEFT JOIN drugs d ON d.inventory_item_id = i.id
        WHERE i.id=? ORDER BY sm.created_at DESC LIMIT 1
      `).get(drug.inventory_item_id) : null;

      // Recent controlled substance log entries (if available)
      let recentLog = [];
      try {
        recentLog = db.prepare(`
          SELECT * FROM controlled_substance_log WHERE drug_id=?
          ORDER BY created_at DESC LIMIT 10
        `).all(drug.id);
      } catch (e) { /* table may not exist */ }

      // Compliance status determination
      let complianceStatus = 'compliant';
      if (currentBalance < 0) complianceStatus = 'critical';
      else if (lastTx && lastTx.reference_type === 'pharma_adjustment' &&
               lastTx.notes && lastTx.notes.toLowerCase().includes('recalled') &&
               Date.now() - new Date(lastTx.created_at).getTime() < 30 * 24 * 60 * 60 * 1000) {
        complianceStatus = 'recalled_recent';
      } else if (recentLog.length > 0) {
        const last30 = recentLog.filter(l =>
          Date.now() - new Date(l.created_at).getTime() < 30 * 24 * 60 * 60 * 1000
        );
        if (last30.length === 0) complianceStatus = 'review_pending';
      }

      results.push({
        drug_id: drug.id,
        item_id: drug.inventory_item_id,
        sku: drug.sku,
        brand_name: drug.brand_name,
        generic_name: drug.generic_name,
        ndc_code: drug.ndc_code,
        strength: drug.strength,
        dosage_form: drug.dosage_form,
        controlled_schedule: drug.controlled_schedule,
        narcotic_class: drug.narcotic_class,
        current_balance: round2(currentBalance),
        warehouse_locations: stockRows?.locations || 0,
        last_transaction: lastTx ? {
          id: lastTx.id,
          type: lastTx.movement_type,
          quantity: lastTx.quantity,
          date: lastTx.created_at,
          reason: lastTx.notes,
        } : null,
        compliance_status: complianceStatus,
        recent_log_count: recentLog.length,
      });
    }

    res.json({
      generated_at: getNow(),
      count: results.length,
      controlled_substances: results,
    });
  });

  // ============================================================
  //  INDUSTRY INTEGRATIONS
  // ============================================================

  // GET /api/inventory/industries — List all industry configs
  app.get('/api/inventory/industries', auth, (req, res) => {
    res.json(db.prepare('SELECT industry_key, config_name, tracking_type, expiry_tracking FROM industry_inventory_config').all());
  });

  // GET /api/inventory/industries/:key/config — Get industry config
  app.get('/api/inventory/industries/:key/config', auth, (req, res) => {
    const { key } = req.params;
    const config = db.prepare('SELECT * FROM industry_inventory_config WHERE industry_key = ?').get(key);
    res.json(config || getDefaultIndustryConfig(key));
  });

  // PUT /api/inventory/industries/:key/config — Update industry config
  app.put('/api/inventory/industries/:key/config', auth, (req, res) => {
    const { key } = req.params;
    const data = { ...req.body, industry_key: key };
    const existing = db.prepare('SELECT id FROM industry_inventory_config WHERE industry_key = ?').get(key);

    const fields = ['config_name','tracking_type','expiry_tracking','cold_chain_required',
      'temperature_range','hazardous_classification','storage_requirements','compliance_fields',
      'custom_fields','unit_types','reorder_calculation','valuation_method','serial_number_format',
      'barcode_required','image_required','certificate_required'];
    const updates = [];
    const values = [];

    for (const f of fields) {
      if (data[f] !== undefined) {
        let val = data[f];
        if (['temperature_range','storage_requirements','compliance_fields','custom_fields','unit_types'].includes(f)) {
          val = JSON.stringify(val);
        }
        updates.push(`${f}=?`);
        values.push(val);
      }
    }

    if (existing) {
      values.push(key);
      db.prepare(`UPDATE industry_inventory_config SET ${updates.join(',')} WHERE industry_key=?`).run(...values);
    } else {
      const id = uuidv4();
      const rowFields = ['id','industry_key','config_name','tracking_type','expiry_tracking','cold_chain_required',
        'temperature_range','hazardous_classification','storage_requirements','compliance_fields',
        'custom_fields','unit_types','reorder_calculation','valuation_method','serial_number_format',
        'barcode_required','image_required','certificate_required'];
      const rowValues = [id, key];
      for (const f of rowFields.slice(2)) {
        let val = data[f];
        if (['temperature_range','storage_requirements','compliance_fields','custom_fields','unit_types'].includes(f)) {
          val = val !== undefined ? JSON.stringify(val) : '[]';
        }
        rowValues.push(val !== undefined ? val : (f.includes('_required') || f === 'expiry_tracking' ? 0 : ''));
      }
      const placeholders = rowFields.map(() => '?').join(',');
      db.prepare(`INSERT INTO industry_inventory_config (${rowFields.join(',')}) VALUES (${placeholders})`).run(...rowValues);
    }

    audit(req, 'industry_config_update', { industry_key: key });
    res.json({ message: 'Config updated' });
  });

  // GET /api/inventory/industries/:key/fields — Get required fields for industry
  app.get('/api/inventory/industries/:key/fields', auth, (req, res) => {
    res.json(getIndustryFields(req.params.key));
  });

  // POST /api/inventory/serial — Add serial tracking entry
  app.post('/api/inventory/serial', auth, (req, res) => {
    const { item_id, serial_number, manufacturing_date, warranty_expiry, status, location, notes } = req.body;
    if (!item_id || !serial_number) return res.status(400).json({ error: 'item_id and serial_number required' });

    const id = uuidv4();
    db.prepare(`INSERT INTO industry_inventory_serial_tracking (id, item_id, serial_number, manufacturing_date, warranty_expiry, status, location, notes, created_at)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(
        id, item_id, serial_number, manufacturing_date || null, warranty_expiry || null,
        status || 'available', location || '', notes || '', getNow()
      );

    audit(req, 'serial_tracking_create', { id, item_id, serial_number });
    res.json({ id });
  });

  // GET /api/inventory/serial/:itemId — Get all serials for item
  app.get('/api/inventory/serial/:itemId', auth, (req, res) => {
    const rows = db.prepare('SELECT * FROM industry_inventory_serial_tracking WHERE item_id=? ORDER BY created_at DESC').all(req.params.itemId);
    res.json(rows);
  });

  // POST /api/inventory/perishable — Add perishable item
  app.post('/api/inventory/perishable', auth, (req, res) => {
    const { item_id, batch_id, manufacturing_date, expiry_date, storage_temperature, storage_conditions, shelf_life_days, alert_threshold_days, status, disposal_notes } = req.body;
    if (!item_id || !manufacturing_date || !expiry_date) {
      return res.status(400).json({ error: 'item_id, manufacturing_date, expiry_date required' });
    }

    const id = uuidv4();
    db.prepare(`INSERT INTO industry_inventory_perishable (id, item_id, batch_id, manufacturing_date, expiry_date, storage_temperature, storage_conditions, shelf_life_days, alert_threshold_days, status, disposal_notes, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, item_id, batch_id || null, manufacturing_date, expiry_date,
        storage_temperature || null, JSON.stringify(storage_conditions || {}),
        shelf_life_days || null, alert_threshold_days || 7, status || 'active',
        disposal_notes || '', getNow()
      );

    audit(req, 'perishable_create', { id, item_id });
    res.json({ id });
  });

  // GET /api/inventory/perishable/alerts — Get expiring perishables
  app.get('/api/inventory/perishable/alerts', auth, (req, res) => {
    const rows = db.prepare(`
      SELECT p.*, i.name as item_name, i.sku, i.cost_price,
        ROUND((JULIANDAY(p.expiry_date) - JULIANDAY('now'))) as days_until_expiry
      FROM industry_inventory_perishable p
      JOIN inventory_items i ON i.id = p.item_id
      WHERE p.status = 'active'
        AND date(p.expiry_date) <= date('now', '+' || COALESCE(p.alert_threshold_days, 7) || ' days')
      ORDER BY days_until_expiry ASC
    `).all();
    res.json(rows);
  });

  // POST /api/inventory/certificate — Add certificate
  app.post('/api/inventory/certificate', auth, (req, res) => {
    const { item_id, certificate_type, certificate_number, issuing_authority, issue_date, expiry_date, document_url } = req.body;
    if (!item_id || !certificate_type || !certificate_number) {
      return res.status(400).json({ error: 'item_id, certificate_type, certificate_number required' });
    }

    const id = uuidv4();
    db.prepare(`INSERT INTO industry_inventory_certificates (id, item_id, certificate_type, certificate_number, issuing_authority, issue_date, expiry_date, document_url, verified, created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(
        id, item_id, certificate_type, certificate_number, issuing_authority || null,
        issue_date || null, expiry_date || null, document_url || null, 0, getNow()
      );

    audit(req, 'certificate_create', { id, item_id, certificate_type, certificate_number });
    res.json({ id });
  });

  // GET /api/inventory/certificates/:itemId — Get certificates for item
  app.get('/api/inventory/certificates/:itemId', auth, (req, res) => {
    const rows = db.prepare(`
      SELECT c.*,
        CASE WHEN c.expiry_date IS NOT NULL AND date(c.expiry_date) < date('now') THEN 1 ELSE 0 END as is_expired,
        CASE WHEN c.expiry_date IS NOT NULL AND date(c.expiry_date) < date('now', '+30 days') THEN 1 ELSE 0 END as expiring_soon
      FROM industry_inventory_certificates c
      WHERE c.item_id=?
      ORDER BY c.expiry_date ASC
    `).all(req.params.itemId);
    res.json(rows);
  });
}
