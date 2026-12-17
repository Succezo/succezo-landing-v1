/**
 * Pharma Domain Module — BookMe Landing Platform
 *
 * Adds full pharmacy/pharma business flows across all existing systems:
 * inventory, POS, CRM, booking, marketing, alerts, reports, etc.
 *
 * Vars in scope: app, db, uuidv4, auth, audit, sendEmail, sendWhatsApp, broadcast
 *
 * Usage:
 *   const pharma = require('./backend/patches/pharma-domain');
 *   await pharma.schema();
 *   await pharma.seed();
 *   pharma.init(app);
 */

const path = require('path');

// ──────────────────────────────────────────────────────────────────────
// Helper: resolve pageId
// ──────────────────────────────────────────────────────────────────────
function resolvePageId() {
  try {
    if (app && app.locals && app.locals.pageId) return app.locals.pageId;
    if (app && app.get && typeof app.get === 'function') {
      const pg = app.get('pageId');
      if (pg) return pg;
    }
  } catch (_) { /* noop */ }
  return 'default';
}

function uid(prefix) {
  return prefix + '-' + uuidv4().slice(0, 8);
}

// ──────────────────────────────────────────────────────────────────────
// Number generators
// ──────────────────────────────────────────────────────────────────────
function generatePrescriptionNumber() {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 900000) + 100000);
  return `RX-${yr}-${seq}`;
}

function generateEventNumber() {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 900000) + 100000);
  return `AE-${yr}-${seq}`;
}

function generateRecallNumber() {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 900000) + 100000);
  return `REC-${yr}-${seq}`;
}

// ──────────────────────────────────────────────────────────────────────
// Drug interaction checker
// ──────────────────────────────────────────────────────────────────────
function checkDrugInteractions(drugIds) {
  if (!Array.isArray(drugIds) || drugIds.length < 2) return [];
  const pageId = resolvePageId();
  const results = [];

  for (let i = 0; i < drugIds.length; i++) {
    for (let j = i + 1; j < drugIds.length; j++) {
      const a = drugIds[i];
      const b = drugIds[j];
      try {
        const rows = db.prepare(`
          SELECT * FROM drug_interactions
          WHERE page_id = ?
            AND ((drug_a_id = ? AND drug_b_id = ?) OR (drug_a_id = ? AND drug_b_id = ?))
            AND active = 1
        `).all(pageId, a, b, b, a);

        for (const row of rows) {
          results.push({
            drug_a_id: row.drug_a_id,
            drug_b_id: row.drug_b_id,
            severity: row.severity,
            description: row.description,
            management: row.management
          });
        }
      } catch (_) { /* table might not exist yet */ }
    }
  }
  return results;
}

// ──────────────────────────────────────────────────────────────────────
// Adherence rate calculator
// ──────────────────────────────────────────────────────────────────────
function calculateAdherenceRate(customerId, prescriptionId, dateRange) {
  const pageId = resolvePageId();
  const start = (dateRange && dateRange.start) || '1970-01-01';
  const end = (dateRange && dateRange.end) || new Date().toISOString();

  let sql = `
    SELECT
      COUNT(*) as total,
      SUM(taken) as taken,
      SUM(missed) as missed
    FROM medication_adherence
    WHERE page_id = ? AND customer_id = ? AND scheduled_date BETWEEN ? AND ?
  `;
  const params = [pageId, customerId, start, end];

  if (prescriptionId) {
    sql += ' AND prescription_id = ?';
    params.push(prescriptionId);
  }

  const row = db.prepare(sql).get(...params);
  if (!row || !row.total || row.total === 0) return { rate: 0, total: 0, taken: 0, missed: 0 };

  const rate = Math.round((row.taken / row.total) * 100);
  return { rate, total: row.total, taken: row.taken || 0, missed: row.missed || 0 };
}

// ──────────────────────────────────────────────────────────────────────
// Allergy cross-reference
// ──────────────────────────────────────────────────────────────────────
function detectAllergies(drug, patientAllergies) {
  if (!drug || !Array.isArray(patientAllergies) || patientAllergies.length === 0) return [];
  const alerts = [];
  const drugText = [
    drug.name, drug.generic_name, drug.brand_name, drug.drug_class,
    drug.therapeutic_class, drug.contraindications
  ].filter(Boolean).join(' ').toLowerCase();

  for (const allergy of patientAllergies) {
    const term = String(allergy).toLowerCase().trim();
    if (!term) continue;
    if (drugText.includes(term) || term.includes(drugText.split(' ')[0] || '')) {
      alerts.push({
        severity: 'high',
        drug_id: drug.id,
        drug_name: drug.name,
        allergen: term,
        message: `Potential allergy cross-reactivity: ${drug.name} with ${term}`
      });
    }
  }
  return alerts;
}

// ──────────────────────────────────────────────────────────────────────
// Refill eligibility
// ──────────────────────────────────────────────────────────────────────
function calculateRefillEligibility(prescriptionId) {
  const row = db.prepare(`SELECT * FROM prescriptions WHERE id = ?`).get(prescriptionId);

  if (!row) return { eligible: false, reason: 'Prescription not found' };
  if (row.status === 'cancelled') return { eligible: false, reason: 'Prescription cancelled' };
  if (row.status === 'expired') return { eligible: false, reason: 'Prescription expired' };

  const now = new Date();
  const expiry = row.expiry_date ? new Date(row.expiry_date) : null;
  if (expiry && now > expiry) {
    return { eligible: false, reason: 'Prescription expired', expires_at: row.expiry_date };
  }
  if (row.refills_remaining <= 0) {
    return { eligible: false, reason: 'No refills remaining', refills_remaining: 0 };
  }

  // Check if last fill was more than 25 days ago (typical 30-day supply)
  if (row.filled_at) {
    const lastFill = new Date(row.filled_at);
    const daysSince = Math.floor((now - lastFill) / (1000 * 60 * 60 * 24));
    if (daysSince < 25) {
      return { eligible: false, reason: 'Too soon for refill', days_remaining: 25 - daysSince };
    }
  }

  return { eligible: true, refills_remaining: row.refills_remaining };
}

// ──────────────────────────────────────────────────────────────────────
// Prescription validator
// ──────────────────────────────────────────────────────────────────────
function validatePrescription(prescription) {
  const warnings = [];
  const errors = [];

  if (!prescription.prescribing_doctor) warnings.push('No prescribing doctor specified');
  if (!prescription.patient_name) errors.push('Patient name is required');

  const items = db.prepare(`
    SELECT pi.*, d.controlled_substance, d.drug_class
    FROM prescription_items pi
    LEFT JOIN drugs d ON d.id = pi.drug_id
    WHERE pi.prescription_id = ?
  `).all(prescription.id);

  const drugIds = [];
  for (const item of items) {
    if (item.controlled_substance && !prescription.doctor_license) {
      warnings.push(`Controlled substance ${item.drug_name} requires prescriber DEA license`);
    }
    if (!item.dosage) warnings.push(`No dosage specified for ${item.drug_name}`);
    if (!item.frequency) warnings.push(`No frequency specified for ${item.drug_name}`);

    const interactions = checkDrugInteractions([...drugIds, item.drug_id]);
    for (const interaction of interactions) {
      warnings.push(`Interaction: ${interaction.description}`);
    }
    drugIds.push(item.drug_id);
  }

  return { valid: errors.length === 0, errors, warnings };
}

// ──────────────────────────────────────────────────────────────────────
// Cold chain compliance checker
// ──────────────────────────────────────────────────────────────────────
function checkColdChainCompliance(batchId) {
  const row = db.prepare(`
    SELECT d.storage_temp_min, d.storage_temp_max, d.name as drug_name, d.id as drug_id
    FROM drug_batches b
    JOIN drugs d ON d.id = b.drug_id
    WHERE b.id = ?
  `).get(batchId);

  if (!row) return { compliant: false, reason: 'Batch not found' };

  const logs = db.prepare(`
    SELECT * FROM cold_chain_logs WHERE batch_id = ? ORDER BY recorded_at ASC
  `).all(batchId);

  const violations = [];
  for (const log of logs) {
    if (log.temperature < row.storage_temp_min || log.temperature > row.storage_temp_max) {
      violations.push({
        timestamp: log.recorded_at,
        temperature: log.temperature,
        expected_min: row.storage_temp_min,
        expected_max: row.storage_temp_max,
        humidity: log.humidity
      });
    }
  }

  return {
    compliant: violations.length === 0,
    total_readings: logs.length,
    violations,
    violation_count: violations.length,
    drug_name: row.drug_name,
    storage_range: `${row.storage_temp_min}°C - ${row.storage_temp_max}°C`
  };
}

// ──────────────────────────────────────────────────────────────────────
// DEA report generator
// ──────────────────────────────────────────────────────────────────────
function generateDEReport(startDate, endDate) {
  const pageId = resolvePageId();
  const start = startDate || '2000-01-01';
  const end = endDate || new Date().toISOString();

  const rows = db.prepare(`
    SELECT csl.*, d.name as drug_name, d.controlled_schedule, d.ndc
    FROM controlled_substance_log csl
    JOIN drugs d ON d.id = csl.drug_id
    WHERE csl.page_id = ? AND csl.created_at BETWEEN ? AND ?
    ORDER BY csl.created_at ASC
  `).all(pageId, start, end);

  const summary = {};
  for (const row of rows) {
    const key = row.drug_id;
    if (!summary[key]) {
      summary[key] = {
        drug_name: row.drug_name,
        controlled_schedule: row.controlled_schedule,
        ndc: row.ndc,
        total_received: 0,
        total_dispensed: 0,
        total_wasted: 0,
        current_balance: row.balance_after,
        transactions: 0
      };
    }
    summary[key].transactions++;
    if (row.transaction_type === 'received') summary[key].total_received += row.quantity;
    else if (row.transaction_type === 'dispensed') summary[key].total_dispensed += row.quantity;
    else if (row.transaction_type === 'wasted') summary[key].total_wasted += row.quantity;
    summary[key].current_balance = row.balance_after;
  }

  return { report_period: { start, end }, entries: rows, summary: Object.values(summary) };
}

// ══════════════════════════════════════════════════════════════════════
//  SCHEMA
// ══════════════════════════════════════════════════════════════════════
function schema() {
  const tables = [
    `CREATE TABLE IF NOT EXISTS pharma_manufacturers (
      id TEXT PRIMARY KEY, page_id TEXT, name TEXT NOT NULL,
      license_number TEXT UNIQUE, fda_registration TEXT, address TEXT,
      country TEXT DEFAULT 'US', contact_email TEXT, contact_phone TEXT,
      rating REAL DEFAULT 0, active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS drugs (
      id TEXT PRIMARY KEY, page_id TEXT, item_id TEXT UNIQUE, name TEXT NOT NULL,
      generic_name TEXT, brand_name TEXT, ndc TEXT UNIQUE, rxnorm_code TEXT,
      drug_class TEXT, therapeutic_class TEXT, dosage_form TEXT DEFAULT 'tablet',
      strength TEXT DEFAULT '', unit TEXT DEFAULT 'mg', route TEXT DEFAULT 'oral',
      controlled_substance INTEGER DEFAULT 0, controlled_schedule TEXT,
      requires_prescription INTEGER DEFAULT 1, otc_category TEXT,
      pregnancy_category TEXT, side_effects TEXT DEFAULT '[]',
      contraindications TEXT DEFAULT '[]', drug_interactions TEXT DEFAULT '[]',
      storage_conditions TEXT DEFAULT 'room_temperature',
      storage_temp_min REAL DEFAULT 15, storage_temp_max REAL DEFAULT 30,
      light_sensitive INTEGER DEFAULT 0, shelf_life_months INTEGER DEFAULT 24,
      manufacturer_id TEXT, active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS drug_batches (
      id TEXT PRIMARY KEY, page_id TEXT, drug_id TEXT NOT NULL,
      batch_number TEXT NOT NULL, lot_number TEXT, serial_number TEXT,
      manufacturer_id TEXT, quantity_received REAL NOT NULL,
      quantity_remaining REAL NOT NULL, manufacture_date TEXT,
      expiry_date TEXT NOT NULL, received_date TEXT DEFAULT (datetime('now')),
      received_by TEXT, warehouse_id TEXT, zone_id TEXT,
      storage_conditions TEXT DEFAULT '{}', temperature_log TEXT DEFAULT '[]',
      qc_status TEXT DEFAULT 'pending', qc_tested_by TEXT, qc_tested_at TEXT,
      qc_notes TEXT DEFAULT '', recall_status TEXT DEFAULT 'none',
      notes TEXT DEFAULT '', active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS prescriptions (
      id TEXT PRIMARY KEY, page_id TEXT, prescription_number TEXT UNIQUE,
      customer_id TEXT, patient_name TEXT NOT NULL, patient_dob TEXT,
      patient_gender TEXT, patient_weight REAL, patient_height REAL,
      patient_allergies TEXT DEFAULT '[]', patient_conditions TEXT DEFAULT '[]',
      patient_medications TEXT DEFAULT '[]', prescribing_doctor TEXT,
      doctor_license TEXT, doctor_phone TEXT, doctor_address TEXT,
      diagnosis TEXT DEFAULT '', prescription_date TEXT DEFAULT (datetime('now')),
      refills_authorized INTEGER DEFAULT 0, refills_remaining INTEGER DEFAULT 0,
      expiry_date TEXT, status TEXT DEFAULT 'pending', notes TEXT DEFAULT '',
      verified_by TEXT, verified_at TEXT, filled_by TEXT, filled_at TEXT,
      cancelled_at TEXT, created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS prescription_items (
      id TEXT PRIMARY KEY, prescription_id TEXT NOT NULL,
      drug_id TEXT NOT NULL, drug_name TEXT NOT NULL, dosage TEXT NOT NULL,
      frequency TEXT NOT NULL, route TEXT DEFAULT 'oral', quantity REAL NOT NULL,
      refills INTEGER DEFAULT 0, instructions TEXT DEFAULT '',
      substitution_allowed INTEGER DEFAULT 1, batch_id TEXT,
      warnings TEXT DEFAULT '[]', interactions_checked INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS drug_interactions (
      id TEXT PRIMARY KEY, page_id TEXT, drug_a_id TEXT NOT NULL,
      drug_b_id TEXT NOT NULL, severity TEXT DEFAULT 'moderate',
      description TEXT DEFAULT '', management TEXT DEFAULT '',
      active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS medication_adherence (
      id TEXT PRIMARY KEY, page_id TEXT, customer_id TEXT,
      prescription_id TEXT, drug_id TEXT, scheduled_date TEXT NOT NULL,
      scheduled_time TEXT, taken INTEGER DEFAULT 0, taken_at TEXT,
      missed INTEGER DEFAULT 0, notes TEXT DEFAULT '',
      reminder_sent INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS adverse_events (
      id TEXT PRIMARY KEY, page_id TEXT, event_number TEXT UNIQUE,
      customer_id TEXT, prescription_id TEXT, drug_id TEXT,
      event_type TEXT DEFAULT 'side_effect', severity TEXT DEFAULT 'mild',
      description TEXT NOT NULL, onset_date TEXT, resolved INTEGER DEFAULT 0,
      resolved_at TEXT, reported_by TEXT,
      reported_at TEXT DEFAULT (datetime('now')),
      action_taken TEXT DEFAULT '', follow_up_required INTEGER DEFAULT 0,
      status TEXT DEFAULT 'open', created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS drug_recalls (
      id TEXT PRIMARY KEY, page_id TEXT, recall_number TEXT UNIQUE,
      drug_id TEXT, batch_id TEXT, recall_type TEXT DEFAULT 'voluntary',
      severity TEXT DEFAULT 'class_2', reason TEXT NOT NULL,
      affected_quantity REAL DEFAULT 0, affected_batches TEXT DEFAULT '[]',
      affected_locations TEXT DEFAULT '[]', notification_sent INTEGER DEFAULT 0,
      customers_notified INTEGER DEFAULT 0, status TEXT DEFAULT 'active',
      initiated_at TEXT DEFAULT (datetime('now')), completed_at TEXT,
      created_by TEXT, created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS recall_notifications (
      id TEXT PRIMARY KEY, recall_id TEXT NOT NULL, customer_id TEXT,
      customer_name TEXT, customer_phone TEXT, customer_email TEXT,
      notification_method TEXT DEFAULT 'email', sent_at TEXT,
      acknowledged INTEGER DEFAULT 0, acknowledged_at TEXT,
      returned INTEGER DEFAULT 0, returned_at TEXT, notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS cold_chain_logs (
      id TEXT PRIMARY KEY, page_id TEXT, warehouse_id TEXT, zone_id TEXT,
      batch_id TEXT, temperature REAL NOT NULL, humidity REAL,
      recorded_at TEXT DEFAULT (datetime('now')), recorded_by TEXT,
      alert_triggered INTEGER DEFAULT 0, notes TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS controlled_substance_log (
      id TEXT PRIMARY KEY, page_id TEXT, drug_id TEXT NOT NULL,
      batch_id TEXT, transaction_type TEXT NOT NULL, quantity REAL NOT NULL,
      balance_after REAL NOT NULL, dea_form_used TEXT,
      reference_number TEXT, performed_by TEXT NOT NULL, witness_id TEXT,
      notes TEXT DEFAULT '', created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS vaccination_records (
      id TEXT PRIMARY KEY, page_id TEXT, customer_id TEXT,
      prescription_id TEXT, vaccine_name TEXT NOT NULL, manufacturer TEXT,
      lot_number TEXT, expiry_date TEXT, dose_number INTEGER DEFAULT 1,
      total_doses INTEGER DEFAULT 1,
      administered_at TEXT DEFAULT (datetime('now')),
      administered_by TEXT, site TEXT DEFAULT 'left_arm',
      route TEXT DEFAULT 'intramuscular', next_dose_due TEXT,
      adverse_reactions TEXT DEFAULT '', certificate_url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS dur_checks (
      id TEXT PRIMARY KEY, page_id TEXT, prescription_id TEXT,
      customer_id TEXT, check_type TEXT DEFAULT 'automated',
      findings TEXT DEFAULT '[]', recommendations TEXT DEFAULT '[]',
      overridden INTEGER DEFAULT 0, overridden_by TEXT,
      override_reason TEXT, passed INTEGER DEFAULT 1,
      checked_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS prior_authorizations (
      id TEXT PRIMARY KEY, page_id TEXT, prescription_id TEXT,
      customer_id TEXT, insurance_provider TEXT, policy_number TEXT,
      authorization_number TEXT, requested_drug TEXT,
      requested_quantity REAL, status TEXT DEFAULT 'pending',
      submitted_at TEXT, approved_at TEXT, denied_at TEXT,
      denial_reason TEXT, expires_at TEXT, notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS compounding_recipes (
      id TEXT PRIMARY KEY, page_id TEXT, name TEXT NOT NULL,
      description TEXT DEFAULT '', ingredients TEXT DEFAULT '[]',
      instructions TEXT DEFAULT '', yield_quantity REAL DEFAULT 1,
      yield_unit TEXT DEFAULT 'ml', shelf_life_days INTEGER DEFAULT 30,
      storage_conditions TEXT DEFAULT 'refrigerated', active INTEGER DEFAULT 1,
      created_by TEXT, created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS compounding_log (
      id TEXT PRIMARY KEY, page_id TEXT, recipe_id TEXT,
      prescription_id TEXT, prepared_by TEXT NOT NULL, verified_by TEXT,
      quantity_prepared REAL NOT NULL, lot_number TEXT, expiry_date TEXT,
      qc_passed INTEGER DEFAULT 0, notes TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS pharmacy_locations (
      id TEXT PRIMARY KEY, page_id TEXT, name TEXT NOT NULL,
      license_number TEXT UNIQUE, address TEXT, city TEXT, state TEXT,
      country TEXT DEFAULT 'US', postal_code TEXT, phone TEXT, email TEXT,
      pharmacist_in_charge TEXT, pharmacist_license TEXT,
      hours TEXT DEFAULT '{}', services TEXT DEFAULT '[]',
      delivery_available INTEGER DEFAULT 0, drive_through INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1, created_at TEXT DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS mtm_sessions (
      id TEXT PRIMARY KEY, page_id TEXT, customer_id TEXT,
      pharmacist_id TEXT, session_type TEXT DEFAULT 'comprehensive',
      medications_reviewed TEXT DEFAULT '[]', interventions TEXT DEFAULT '[]',
      recommendations TEXT DEFAULT '[]', patient_understanding TEXT DEFAULT 'good',
      follow_up_required INTEGER DEFAULT 0, follow_up_date TEXT,
      notes TEXT DEFAULT '', completed_at TEXT DEFAULT (datetime('now')),
      created_at TEXT DEFAULT (datetime('now'))
    )`
  ];

  const indexes = [
    'CREATE INDEX IF NOT EXISTS idx_drugs_page_id ON drugs(page_id)',
    'CREATE INDEX IF NOT EXISTS idx_drugs_ndc ON drugs(ndc)',
    'CREATE INDEX IF NOT EXISTS idx_drugs_class ON drugs(drug_class)',
    'CREATE INDEX IF NOT EXISTS idx_drugs_controlled ON drugs(controlled_substance)',
    'CREATE INDEX IF NOT EXISTS idx_batches_drug ON drug_batches(drug_id)',
    'CREATE INDEX IF NOT EXISTS idx_batches_expiry ON drug_batches(expiry_date)',
    'CREATE INDEX IF NOT EXISTS idx_batches_qc ON drug_batches(qc_status)',
    'CREATE INDEX IF NOT EXISTS idx_batches_recall ON drug_batches(recall_status)',
    'CREATE INDEX IF NOT EXISTS idx_prescriptions_customer ON prescriptions(customer_id)',
    'CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status)',
    'CREATE INDEX IF NOT EXISTS idx_prescriptions_number ON prescriptions(prescription_number)',
    'CREATE INDEX IF NOT EXISTS idx_adherence_customer ON medication_adherence(customer_id)',
    'CREATE INDEX IF NOT EXISTS idx_adherence_date ON medication_adherence(scheduled_date)',
    'CREATE INDEX IF NOT EXISTS idx_cold_chain_batch ON cold_chain_logs(batch_id)',
    'CREATE INDEX IF NOT EXISTS idx_controlled_drug ON controlled_substance_log(drug_id)',
    'CREATE INDEX IF NOT EXISTS idx_vaccinations_customer ON vaccination_records(customer_id)',
    'CREATE INDEX IF NOT EXISTS idx_vaccinations_due ON vaccination_records(next_dose_due)'
  ];

  for (const sql of tables) db.exec(sql);
  for (const sql of indexes) db.exec(sql);

  return { tables_created: tables.length, indexes_created: indexes.length };
}

// ══════════════════════════════════════════════════════════════════════
//  SEED DATA
// ══════════════════════════════════════════════════════════════════════
function seed() {
  const pageId = 'default';
  const now = new Date().toISOString();

  function ins(table, obj) {
    const keys = Object.keys(obj);
    const vals = Object.values(obj);
    const placeholders = keys.map(() => '?').join(',');
    try {
      db.prepare(`INSERT OR IGNORE INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`).run(...vals);
    } catch (_) { /* skip */ }
  }

  const manufacturers = [
    { name: 'Pfizer Inc.', license_number: 'MFG-001', fda_registration: 'FDA-PFE-1989', address: '235 East 42nd Street, New York, NY 10017', country: 'US', contact_email: 'manufacturing@pfizer.com', contact_phone: '+1-212-733-2323', rating: 4.8 },
    { name: 'Johnson & Johnson', license_number: 'MFG-002', fda_registration: 'FDA-JNJ-1953', address: 'One Johnson & Johnson Plaza, New Brunswick, NJ 08933', country: 'US', contact_email: 'supply@jnj.com', contact_phone: '+1-732-524-0400', rating: 4.7 },
    { name: 'Novartis AG', license_number: 'MFG-003', fda_registration: 'FDA-NVS-1996', address: '4005 West Cypress Creek Road, Fort Lauderdale, FL 33319', country: 'US', contact_email: 'pharma.info@novartis.com', contact_phone: '+1-954-998-6000', rating: 4.6 },
    { name: 'Roche Pharmaceuticals', license_number: 'MFG-004', fda_registration: 'FDA-ROC-1982', address: '9401 West Grand Avenue, South Branch, IL 60565', country: 'US', contact_email: 'roche.pharma@roche.com', contact_phone: '+1-630-842-5500', rating: 4.5 },
    { name: 'Merck & Co.', license_number: 'MFG-005', fda_registration: 'FDA-MRK-1957', address: '2000 Galloping Hill Road, Kenilworth, NJ 07033', country: 'US', contact_email: 'msd@merck.com', contact_phone: '+1-908-740-4000', rating: 4.7 },
    { name: 'GlaxoSmithKline', license_number: 'MFG-006', fda_registration: 'FDA-GSK-1961', address: 'Five Moore Drive, Research Triangle Park, NC 27709', country: 'US', contact_email: 'gsk.contact@gsk.com', contact_phone: '+1-919-483-5000', rating: 4.4 },
    { name: 'AstraZeneca Pharmaceuticals', license_number: 'MFG-007', fda_registration: 'FDA-AZ-1980', address: '1800 Concord Pike, Wilmington, DE 19803', country: 'US', contact_email: 'astrazeneca@astrazeneca.com', contact_phone: '+1-302-886-3000', rating: 4.6 },
    { name: 'Sanofi-Aventis', license_number: 'MFG-008', fda_registration: 'FDA-SNY-1987', address: '55 Corporate Drive, Bridgewater, NJ 08807', country: 'US', contact_email: 'sanofi.usa@sanofi.com', contact_phone: '+1-908-980-5000', rating: 4.3 }
  ];

  for (const m of manufacturers) {
    ins('pharma_manufacturers', { id: uid('mfr'), page_id: pageId, ...m, created_at: now });
  }

  // ── Drugs (30) ────────────────────────────────────────────────────
  const drugs = [
    { name: 'Amoxicillin', generic_name: 'Amoxicillin', brand_name: 'Amoxil', ndc: '0009-0075-01', drug_class: 'Penicillin Antibiotic', therapeutic_class: 'Antibiotic', dosage_form: 'capsule', strength: '500', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-a1b2c3d4' },
    { name: 'Amoxicillin/Clavulanate', generic_name: 'Amoxicillin/Clavulanate', brand_name: 'Augmentin', ndc: '0009-0076-01', drug_class: 'Penicillin/Beta-lactamase Inhibitor', therapeutic_class: 'Antibiotic', dosage_form: 'tablet', strength: '875', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-a1b2c3d4' },
    { name: 'Ciprofloxacin', generic_name: 'Ciprofloxacin', brand_name: 'Cipro', ndc: '0006-0357-01', drug_class: 'Fluoroquinolone', therapeutic_class: 'Antibiotic', dosage_form: 'tablet', strength: '500', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-e5f6g7h8' },
    { name: 'Ibuprofen', generic_name: 'Ibuprofen', brand_name: 'Advil/Motrin', ndc: '0056-0170-01', drug_class: 'NSAID', therapeutic_class: 'Pain Reliever', dosage_form: 'tablet', strength: '200', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 0, otc_category: 'pain_relief', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-i9j0k1l2' },
    { name: 'Acetaminophen', generic_name: 'Acetaminophen', brand_name: 'Tylenol', ndc: '50580-128-01', drug_class: 'Analgesic/Antipyretic', therapeutic_class: 'Pain Reliever', dosage_form: 'tablet', strength: '500', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 0, otc_category: 'pain_relief', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-i9j0k1l2' },
    { name: 'Hydrocodone/Acetaminophen', generic_name: 'Hydrocodone/Acetaminophen', brand_name: 'Norco/Vicodin', ndc: '0054-0087-01', drug_class: 'Opioid Analgesic', therapeutic_class: 'Pain Reliever', dosage_form: 'tablet', strength: '5/325', unit: 'mg', route: 'oral', controlled_substance: 1, controlled_schedule: 'C-II', requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-m3n4o5p6' },
    { name: 'Lisinopril', generic_name: 'Lisinopril', brand_name: 'Zestril/Prinivil', ndc: '0006-0142-31', drug_class: 'ACE Inhibitor', therapeutic_class: 'Cardiovascular', dosage_form: 'tablet', strength: '10', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, pregnancy_category: 'D', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-q7r8s9t0' },
    { name: 'Atorvastatin', generic_name: 'Atorvastatin Calcium', brand_name: 'Lipitor', ndc: '0006-0202-01', drug_class: 'Statin (HMG-CoA Reductase Inhibitor)', therapeutic_class: 'Cardiovascular', dosage_form: 'tablet', strength: '20', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-q7r8s9t0' },
    { name: 'Metformin', generic_name: 'Metformin HCl', brand_name: 'Glucophage', ndc: '0006-0116-31', drug_class: 'Biguanide', therapeutic_class: 'Diabetes', dosage_form: 'tablet', strength: '500', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, contraindications: '["renal impairment", "metabolic acidosis"]', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-u1v2w3x4' },
    { name: 'Insulin Glargine', generic_name: 'Insulin Glargine', brand_name: 'Lantus', ndc: '0088-2220-01', drug_class: 'Long-acting Insulin Analog', therapeutic_class: 'Diabetes', dosage_form: 'injection', strength: '100', unit: 'U/mL', route: 'subcutaneous', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'refrigerated', storage_temp_min: 2, storage_temp_max: 8, light_sensitive: 1, manufacturer_id: 'mfr-u1v2w3x4' },
    { name: 'Albuterol Inhaler', generic_name: 'Albuterol Sulfate', brand_name: 'ProAir HFA', ndc: '0085-1800-01', drug_class: 'Beta-2 Agonist (Short-acting)', therapeutic_class: 'Respiratory', dosage_form: 'inhaler', strength: '90', unit: 'mcg', route: 'inhalation', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, light_sensitive: 1, manufacturer_id: 'mfr-y5z6a7b8' },
    { name: 'Fluticasone Nasal Spray', generic_name: 'Fluticasone Propionate', brand_name: 'Flonase', ndc: '0085-1100-01', drug_class: 'Corticosteroid (Nasal)', therapeutic_class: 'Respiratory', dosage_form: 'spray', strength: '50', unit: 'mcg', route: 'intranasal', controlled_substance: 0, requires_prescription: 0, otc_category: 'allergy_relief', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-y5z6a7b8' },
    { name: 'Omeprazole', generic_name: 'Omeprazole', brand_name: 'Prilosec', ndc: '0054-0098-01', drug_class: 'Proton Pump Inhibitor', therapeutic_class: 'GI', dosage_form: 'capsule', strength: '20', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-c9d0e1f2' },
    { name: 'Pantoprazole', generic_name: 'Pantoprazole Sodium', brand_name: 'Protonix', ndc: '0013-6905-01', drug_class: 'Proton Pump Inhibitor', therapeutic_class: 'GI', dosage_form: 'tablet', strength: '40', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-c9d0e1f2' },
    { name: 'Sertraline', generic_name: 'Sertraline HCl', brand_name: 'Zoloft', ndc: '0006-0353-31', drug_class: 'SSRI', therapeutic_class: 'CNS', dosage_form: 'tablet', strength: '50', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-g3h4i5j6' },
    { name: 'Escitalopram', generic_name: 'Escitalopram Oxalate', brand_name: 'Lexapro', ndc: '0006-0589-31', drug_class: 'SSRI', therapeutic_class: 'CNS', dosage_form: 'tablet', strength: '10', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-g3h4i5j6' },
    { name: 'Gabapentin', generic_name: 'Gabapentin', brand_name: 'Neurontin', ndc: '0006-0149-31', drug_class: 'Anticonvulsant/GABA Analog', therapeutic_class: 'CNS', dosage_form: 'capsule', strength: '300', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-k7l8m9n0' },
    { name: 'Methylprednisolone', generic_name: 'Methylprednisolone', brand_name: 'Medrol', ndc: '0006-0231-31', drug_class: 'Corticosteroid (Systemic)', therapeutic_class: 'Anti-inflammatory', dosage_form: 'tablet', strength: '4', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-o1p2q3r4' },
    { name: 'Clobetasol Cream', generic_name: 'Clobetasol Propionate', brand_name: 'Temovate', ndc: '45802-026-01', drug_class: 'Topical Corticosteroid (Super Potent)', therapeutic_class: 'Dermatology', dosage_form: 'cream', strength: '0.05', unit: '%', route: 'topical', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-s5t6u7v8' },
    { name: 'Tretinoin Cream', generic_name: 'Tretinoin', brand_name: 'Retin-A', ndc: '45802-036-01', drug_class: 'Retinoid (Topical)', therapeutic_class: 'Dermatology', dosage_form: 'cream', strength: '0.025', unit: '%', route: 'topical', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 25, light_sensitive: 1, manufacturer_id: 'mfr-s5t6u7v8' },
    { name: 'COVID-19 Vaccine (mRNA)', generic_name: 'SARS-CoV-2 mRNA Vaccine', brand_name: 'Comirnaty', ndc: '59267-1000-01', drug_class: 'mRNA Vaccine', therapeutic_class: 'Vaccine', dosage_form: 'injection', strength: '30', unit: 'mcg', route: 'intramuscular', controlled_substance: 0, requires_prescription: 0, storage_conditions: 'ultra_cold', storage_temp_min: -80, storage_temp_max: -60, light_sensitive: 1, manufacturer_id: 'mfr-w9x0y1z2' },
    { name: 'Insulin Aspart', generic_name: 'Insulin Aspart', brand_name: 'Novolog', ndc: '0088-2203-01', drug_class: 'Rapid-acting Insulin Analog', therapeutic_class: 'Diabetes', dosage_form: 'injection', strength: '100', unit: 'U/mL', route: 'subcutaneous', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'refrigerated', storage_temp_min: 2, storage_temp_max: 8, light_sensitive: 1, manufacturer_id: 'mfr-a3b4c5d6' },
    { name: 'Levothyroxine', generic_name: 'Levothyroxine Sodium', brand_name: 'Synthroid', ndc: '0006-0143-31', drug_class: 'Thyroid Hormone', therapeutic_class: 'Endocrine', dosage_form: 'tablet', strength: '50', unit: 'mcg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, light_sensitive: 1, manufacturer_id: 'mfr-e7f8g9h0' },
    { name: 'Prednisone', generic_name: 'Prednisone', brand_name: 'Deltasone', ndc: '0006-0248-31', drug_class: 'Corticosteroid (Systemic)', therapeutic_class: 'Anti-inflammatory', dosage_form: 'tablet', strength: '10', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-i1j2k3l4' },
    { name: 'Diazepam', generic_name: 'Diazepam', brand_name: 'Valium', ndc: '0006-0073-31', drug_class: 'Benzodiazepine', therapeutic_class: 'CNS', dosage_form: 'tablet', strength: '5', unit: 'mg', route: 'oral', controlled_substance: 1, controlled_schedule: 'C-IV', requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, light_sensitive: 1, manufacturer_id: 'mfr-m5n6o7p8' },
    { name: 'Hydrocortisone Cream', generic_name: 'Hydrocortisone', brand_name: 'Cortizone-10', ndc: '45802-013-01', drug_class: 'Topical Corticosteroid (Low Potency)', therapeutic_class: 'Dermatology', dosage_form: 'cream', strength: '1', unit: '%', route: 'topical', controlled_substance: 0, requires_prescription: 0, otc_category: 'dermatology', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-q9r0s1t2' },
    { name: 'Ondansetron', generic_name: 'Ondansetron HCl', brand_name: 'Zofran', ndc: '0006-0346-01', drug_class: '5-HT3 Antagonist', therapeutic_class: 'GI', dosage_form: 'tablet', strength: '4', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-u3v4w5x6' },
    { name: 'Vaccine: Influenza (Quadrivalent)', generic_name: 'Influenza Vaccine', brand_name: 'Fluzone', ndc: '49281-0251-10', drug_class: 'Inactivated Virus Vaccine', therapeutic_class: 'Vaccine', dosage_form: 'injection', strength: '0.5', unit: 'mL', route: 'intramuscular', controlled_substance: 0, requires_prescription: 0, storage_conditions: 'refrigerated', storage_temp_min: 2, storage_temp_max: 8, light_sensitive: 1, manufacturer_id: 'mfr-y7z8a9b0' },
    { name: 'Montelukast', generic_name: 'Montelukast Sodium', brand_name: 'Singulair', ndc: '0006-0761-31', drug_class: 'Leukotriene Receptor Antagonist', therapeutic_class: 'Respiratory', dosage_form: 'tablet', strength: '10', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-c1d2e3f4' },
    { name: 'Cetirizine', generic_name: 'Cetirizine HCl', brand_name: 'Zyrtec', ndc: '0069-2100-01', drug_class: 'Second-generation Antihistamine', therapeutic_class: 'Respiratory', dosage_form: 'tablet', strength: '10', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 0, otc_category: 'allergy_relief', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-g5h6i7j8' },
    { name: 'Amlodipine', generic_name: 'Amlodipine Besylate', brand_name: 'Norvasc', ndc: '0006-0225-31', drug_class: 'Calcium Channel Blocker', therapeutic_class: 'Cardiovascular', dosage_form: 'tablet', strength: '5', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-k9l0m1n2' },
    { name: 'Azithromycin', generic_name: 'Azithromycin Dihydrate', brand_name: 'Z-Pak', ndc: '0006-0413-01', drug_class: 'Macrolide Antibiotic', therapeutic_class: 'Antibiotic', dosage_form: 'tablet', strength: '250', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-o3p4q5r6' },
    { name: 'Methotrexate', generic_name: 'Methotrexate', brand_name: 'Rheumatrex', ndc: '0006-0124-01', drug_class: 'Antimetabolite/DMARD', therapeutic_class: 'Oncology/Immunology', dosage_form: 'tablet', strength: '2.5', unit: 'mg', route: 'oral', controlled_substance: 0, requires_prescription: 1, pregnancy_category: 'X', storage_conditions: 'room_temperature', storage_temp_min: 15, storage_temp_max: 30, manufacturer_id: 'mfr-s7t8u9v0' }
  ];

  const drugMap = {};
  for (let i = 0; i < drugs.length; i++) {
    const id = uid('drug');
    drugMap[i + 1] = { id, ...drugs[i] };
    ins('drugs', { id, page_id: pageId, item_id: 'ITEM-' + String(i + 1).padStart(4, '0'), ...drugs[i], created_at: now });
  }

  // ── Batches (50) ─────────────────────────────────────────────────
  const today = new Date();
  function addDays(d, days) {
    const r = new Date(d);
    r.setDate(r.getDate() + days);
    return r.toISOString().split('T')[0];
  }

  const batchDefs = [
    [0,5000,730,'passed'],[0,3000,365,'passed'],[1,2000,180,'passed'],[1,1500,90,'pending'],
    [2,1000,540,'passed'],[2,800,30,'passed'],[3,10000,1095,'passed'],[3,5000,600,'passed'],
    [4,8000,1095,'passed'],[4,5000,600,'passed'],[5,500,730,'passed'],[5,300,400,'passed'],
    [6,2000,900,'passed'],[6,1500,150,'passed'],[7,3000,800,'passed'],[7,2000,300,'passed'],
    [8,4000,600,'passed'],[8,2500,60,'passed'],[9,200,180,'pending'],[9,100,20,'passed'],
    [10,500,730,'passed'],[10,300,10,'passed'],[11,800,365,'passed'],[12,1500,800,'passed'],
    [12,1000,45,'passed'],[13,2000,700,'passed'],[14,2500,600,'passed'],[14,1500,200,'passed'],
    [15,1500,400,'passed'],[16,2000,900,'passed'],[16,1000,120,'passed'],[17,3000,540,'passed'],
    [17,2000,180,'passed'],[18,100,25,'passed'],[19,1500,365,'passed'],[19,800,15,'passed'],
    [20,3000,1095,'passed'],[20,2000,365,'passed'],[21,100,730,'passed'],[21,50,365,'pending'],
    [22,2000,600,'passed'],[23,5000,900,'passed'],[23,3000,300,'passed'],[24,300,400,'passed'],
    [25,200,10,'passed'],[26,1500,730,'passed'],[26,1000,300,'passed'],[27,4000,800,'passed'],
    [28,150,5,'passed'],[29,2500,600,'passed'],[29,1200,50,'passed'],[30,500,7,'passed'],
    [31,1000,700,'passed'],[32,200,400,'passed'],[33,600,3,'passed']
  ];

  for (let i = 0; i < batchDefs.length; i++) {
    const [drugIdx, qty, dte, qc] = batchDefs[i];
    const drug = drugMap[drugIdx + 1];
    const id = uid('batch');
    const mfgDate = addDays(today, -dte + 180);
    const remaining = Math.round(qty * (0.3 + Math.random() * 0.5));
    ins('drug_batches', {
      id, page_id: pageId, drug_id: drug.id,
      batch_number: 'BTH-' + String(today.getFullYear()).slice(2) + '-' + String(i + 1).padStart(4, '0'),
      lot_number: 'LOT-' + uuidv4().slice(0, 6).toUpperCase(),
      manufacturer_id: drug.manufacturer_id,
      quantity_received: qty, quantity_remaining: remaining,
      manufacture_date: mfgDate, expiry_date: addDays(today, dte),
      received_date: mfgDate,
      qc_status: qc, qc_tested_by: qc === 'passed' ? 'qc-officer-1' : null,
      qc_tested_at: qc === 'passed' ? addDays(mfgDate, 2) : null,
      recall_status: 'none', active: 1, created_at: now
    });
  }

  // ── Prescriptions (10) ────────────────────────────────────────────
  const customerIds = ['cust-101','cust-102','cust-103','cust-104','cust-105',
    'cust-106','cust-107','cust-108','cust-109','cust-110'];

  const rxTemplates = [
    { patient_name: 'John Smith', doctor: 'Dr. Sarah Johnson', status: 'filled', filled_by: 'pharmacist-1', days_ago: 2 },
    { patient_name: 'Maria Garcia', doctor: 'Dr. James Wilson', status: 'filled', filled_by: 'pharmacist-2', days_ago: 5 },
    { patient_name: 'Robert Chen', doctor: 'Dr. Emily Brown', status: 'verified', days_ago: 1 },
    { patient_name: 'Patricia Davis', doctor: 'Dr. Sarah Johnson', status: 'pending', days_ago: 0 },
    { patient_name: 'Michael Brown', doctor: 'Dr. James Wilson', status: 'pending', days_ago: 0 },
    { patient_name: 'Linda Wilson', doctor: 'Dr. Emily Brown', status: 'filled', filled_by: 'pharmacist-1', days_ago: 10 },
    { patient_name: 'David Martinez', doctor: 'Dr. Robert Taylor', status: 'filled', filled_by: 'pharmacist-2', days_ago: 15 },
    { patient_name: 'Jennifer Anderson', doctor: 'Dr. Sarah Johnson', status: 'pending', days_ago: 0 },
    { patient_name: 'James Taylor', doctor: 'Dr. James Wilson', status: 'verified', days_ago: 1 },
    { patient_name: 'Susan Thomas', doctor: 'Dr. Robert Taylor', status: 'filled', filled_by: 'pharmacist-1', days_ago: 20 }
  ];

  const prescriptionMap = {};
  for (let i = 0; i < rxTemplates.length; i++) {
    const t = rxTemplates[i];
    const id = uid('rx');
    const rxNum = generatePrescriptionNumber();
    const rxDate = addDays(today, -t.days_ago);
    const customerId = customerIds[i];
    prescriptionMap[i + 1] = { id, rxNum, customerId, patientName: t.patient_name, status: t.status };
    const filledAt = t.status === 'filled' ? addDays(today, -t.days_ago + 1) : null;
    ins('prescriptions', {
      id, page_id: pageId, prescription_number: rxNum, customer_id: customerId,
      patient_name: t.patient_name,
      patient_dob: addDays(today, -20000 - Math.floor(Math.random() * 15000)),
      patient_gender: Math.random() > 0.5 ? 'M' : 'F',
      patient_weight: Math.round(50 + Math.random() * 100),
      patient_height: Math.round(150 + Math.random() * 40),
      patient_allergies: JSON.stringify(Math.random() > 0.5 ? ['penicillin'] : ['none']),
      patient_conditions: JSON.stringify(Math.random() > 0.3 ? ['hypertension'] : []),
      patient_medications: JSON.stringify([]),
      prescribing_doctor: t.doctor,
      doctor_phone: '+1-555-' + String(Math.floor(Math.random() * 9000) + 1000),
      prescription_date: rxDate,
      refills_authorized: Math.floor(Math.random() * 5),
      refills_remaining: Math.floor(Math.random() * 5),
      expiry_date: addDays(today, 365 - t.days_ago),
      status: t.status, filled_by: t.filled_by || null, filled_at: filledAt,
      created_at: rxDate
    });
  }

  // ── Prescription items ────────────────────────────────────────────
  const rxItemDefs = [
    [1,0,'1 capsule','3 times daily',30],[2,1,'1 tablet','2 times daily',20],[2,3,'1 tablet','as needed',30],
    [3,6,'1 tablet','once daily',30],[4,7,'1 tablet','once daily at bedtime',30],
    [5,8,'1 tablet','2 times daily with meals',60],[6,5,'1 tablet','every 6 hours as needed',20],
    [6,4,'1 tablet','every 6 hours',40],[7,10,'2 puffs','every 4-6 hours as needed',1],
    [7,12,'1 tablet','once daily before breakfast',30],[8,13,'1 tablet','once daily',30],
    [8,14,'1 tablet','once daily in morning',30],[9,15,'1 tablet','once daily',30],
    [10,9,'5 units','twice daily before meals',3],[1,23,'1 tablet','once daily',30],
    [5,19,'1 injection','once weekly',4],[3,26,'1 tablet','3 times daily',21],
    [7,27,'10 mg','twice daily',60]
  ];

  for (const [rxIdx, drugIdx, dosage, frequency, qty] of rxItemDefs) {
    const rx = prescriptionMap[rxIdx];
    const drug = drugMap[drugIdx + 1];
    if (!rx || !drug) continue;
    ins('prescription_items', {
      id: uid('rxi'), page_id: pageId, prescription_id: rx.id, drug_id: drug.id,
      drug_name: drug.name, dosage, frequency, route: drug.route, quantity: qty,
      refills: Math.floor(Math.random() * 4),
      instructions: 'Take as directed by physician.',
      substitution_allowed: Math.random() > 0.3 ? 1 : 0,
      interactions_checked: 1, warnings: JSON.stringify([]), created_at: now
    });
  }

  // ── Drug interactions (5) ────────────────────────────────────────
  const interactionDefs = [
    [5,24,'major','Concurrent use may increase CNS depressant effects. Monitor for respiratory depression, sedation, and impaired coordination.','Consider alternative therapy. If co-administration necessary, use lowest effective doses and monitor closely.'],
    [7,15,'moderate','SSRIs may inhibit CYP2C19, potentially increasing levels of drugs metabolized by this pathway.','Monitor for increased side effects. Dose adjustment may be needed.'],
    [9,20,'major','Beta-agonists may temporarily increase blood glucose. Patients on insulin may need dose adjustment.','Monitor blood glucose closely. Adjust insulin dosage as needed.'],
    [6,12,'moderate','ACE inhibitors may enhance hypotensive effects. Monitor blood pressure.','Monitor BP and adjust doses. Warn patient about orthostatic hypotension.'],
    [15,24,'moderate','Concurrent use may increase risk of serotonin syndrome when combined with other serotonergic drugs.','Monitor for serotonin syndrome symptoms: agitation, hyperthermia, hyperreflexia. Avoid in patients on MAOIs.']
  ];

  for (const [aIdx, bIdx, severity, desc, mgmt] of interactionDefs) {
    const a = drugMap[aIdx + 1];
    const b = drugMap[bIdx + 1];
    if (!a || !b) continue;
    ins('drug_interactions', {
      id: uid('int'), page_id: pageId, drug_a_id: a.id, drug_b_id: b.id,
      severity, description: desc, management: mgmt, active: 1, created_at: now
    });
  }

  // ── Adherence records (20) ────────────────────────────────────────
  for (let d = 0; d < 20; d++) {
    const custId = customerIds[Math.floor(Math.random() * customerIds.length)];
    const rxKeys = Object.keys(prescriptionMap);
    const rxKey = rxKeys[Math.floor(Math.random() * rxKeys.length)];
    const rx = prescriptionMap[rxKey];
    const rxItems = rxItemDefs.filter(it => it[0] === parseInt(rxKey));
    if (rxItems.length === 0) continue;
    const item = rxItems[Math.floor(Math.random() * rxItems.length)];
    const drug = drugMap[item[1] + 1];
    const scheduledDate = addDays(today, -Math.floor(Math.random() * 30));
    const taken = Math.random() > 0.25 ? 1 : 0;
    ins('medication_adherence', {
      id: uid('adh'), page_id: pageId, customer_id: custId, prescription_id: rx.id,
      drug_id: drug.id, scheduled_date: scheduledDate, scheduled_time: '08:00',
      taken, missed: taken ? 0 : 1,
      taken_at: taken ? scheduledDate + 'T08:15:00' : null,
      reminder_sent: 1, created_at: now
    });
  }

  // ── Adverse events (3) ────────────────────────────────────────────
  const aeDefs = [
    { custIdx: 0, drugIdx: 0, event_type: 'side_effect', severity: 'mild', description: 'Mild gastrointestinal upset reported after first dose of Amoxicillin.', resolved: true },
    { custIdx: 3, drugIdx: 4, event_type: 'allergic_reaction', severity: 'moderate', description: 'Patient experienced mild rash after taking Acetaminophen. Possible hypersensitivity.', resolved: false },
    { custIdx: 7, drugIdx: 9, event_type: 'side_effect', severity: 'mild', description: 'Injection site redness and swelling reported after Insulin Glargine administration.', resolved: true }
  ];
  for (const ae of aeDefs) {
    const custId = customerIds[ae.custIdx];
    const drug = drugMap[ae.drugIdx + 1];
    const rx = prescriptionMap[Math.floor(Math.random() * 10) + 1];
    ins('adverse_events', {
      id: uid('ae'), page_id: pageId, event_number: generateEventNumber(),
      customer_id: custId, prescription_id: rx ? rx.id : null, drug_id: drug.id,
      event_type: ae.event_type, severity: ae.severity, description: ae.description,
      onset_date: addDays(today, -Math.floor(Math.random() * 14)),
      resolved: ae.resolved ? 1 : 0, resolved_at: ae.resolved ? addDays(today, -Math.floor(Math.random() * 5)) : null,
      reported_by: 'pharmacist-1', status: ae.resolved ? 'resolved' : 'open', created_at: now
    });
  }

  // ── Recalls (2) ──────────────────────────────────────────────────
  const recallDefs = [
    { drugIdx: 4, reason: 'Potential particulate matter detected in selected batches. Risk of embolic event if administered.', recall_type: 'voluntary', severity: 'class_1', affectedQty: 100 },
    { drugIdx: 34, reason: 'Labeling error: incorrect dosage instructions printed. Risk of medication error.', recall_type: 'mandatory', severity: 'class_2', affectedQty: 600 }
  ];

  const recallMap = {};
  for (let i = 0; i < recallDefs.length; i++) {
    const r = recallDefs[i];
    const drug = drugMap[r.drugIdx + 1];
    const id = uid('rec');
    ins('drug_recalls', {
      id, page_id: pageId, recall_number: generateRecallNumber(), drug_id: drug.id,
      batch_id: null, recall_type: r.recall_type, severity: r.severity,
      reason: r.reason, affected_quantity: r.affectedQty,
      affected_batches: JSON.stringify(['BTH-TMP-001']),
      affected_locations: JSON.stringify(['WH-NYC-01', 'WH-LAX-01']),
      notification_sent: 0, customers_notified: 0, status: 'active',
      created_by: 'admin-1', initiated_at: addDays(today, -3), created_at: addDays(today, -3)
    });
    recallMap[i + 1] = { id, drugId: drug.id };
    db.prepare(`UPDATE drug_batches SET recall_status = 'active' WHERE drug_id = ? AND active = 1 LIMIT 1`).run(drug.id);
  }

  for (let i = 0; i < 3; i++) {
    const r = recallMap[1];
    ins('recall_notifications', {
      id: uid('rnot'), recall_id: r.id, customer_id: customerIds[i],
      customer_name: 'Customer ' + (i + 1), customer_phone: '+1-555-' + String(Math.floor(Math.random() * 9000) + 1000),
      customer_email: `customer${i + 1}@example.com`,
      notification_method: i % 2 === 0 ? 'email' : 'sms',
      sent_at: i < 2 ? addDays(today, -2) : null,
      acknowledged: i < 2 ? 1 : 0, acknowledged_at: i < 2 ? addDays(today, -1) : null,
      returned: 0, created_at: now
    });
  }

  // ── Cold chain logs ───────────────────────────────────────────────
  const coldBatches = db.prepare(`SELECT id, drug_id FROM drug_batches WHERE active = 1 LIMIT 10`).all();
  for (const cb of coldBatches) {
    const drugEntry = drugs.find(d => d.id === cb.drug_id) || drugs[9];
    const minT = drugEntry.storage_temp_min || 2;
    const maxT = drugEntry.storage_temp_max || 8;
    for (let r = 0; r < 5 + Math.floor(Math.random() * 10); r++) {
      const temp = parseFloat((minT + Math.random() * (maxT - minT + 2) - 1).toFixed(1));
      const alert = temp < minT || temp > maxT ? 1 : 0;
      ins('cold_chain_logs', {
        id: uid('ccl'), page_id: pageId, warehouse_id: 'WH-NYC-01', zone_id: 'ZONE-A',
        batch_id: cb.id, temperature: temp,
        humidity: Math.round(30 + Math.random() * 40),
        recorded_at: addDays(today, -r), recorded_by: 'cold-chain-monitor',
        alert_triggered: alert, notes: alert ? 'Temperature deviation detected' : ''
      });
    }
  }

  // ── Controlled substance log ─────────────────────────────────────
  const csDrug = drugMap[10 + 1];
  if (csDrug) {
    const csBatches = db.prepare(`SELECT * FROM drug_batches WHERE drug_id = ? AND active = 1`).all(csDrug.id);
    let balance = 0;
    for (const batch of csBatches.slice(0, 3)) {
      ins('controlled_substance_log', {
        id: uid('csl'), page_id: pageId, drug_id: csDrug.id, batch_id: batch.id,
        transaction_type: 'received', quantity: batch.quantity_received,
        balance_after: balance + batch.quantity_received,
        dea_form_used: 'DEA Form 222', reference_number: 'DEA-' + uuidv4().slice(0, 8).toUpperCase(),
        performed_by: 'pharmacist-1', witness_id: 'witness-1',
        notes: 'Initial stock receipt', created_at: batch.received_date || now
      });
      balance += batch.quantity_received;
    }
    for (let d = 0; d < 5; d++) {
      const dispensed = Math.round(10 + Math.random() * 40);
      balance = Math.max(0, balance - dispensed);
      ins('controlled_substance_log', {
        id: uid('csl'), page_id: pageId, drug_id: csDrug.id,
        batch_id: csBatches[0]?.id || null, transaction_type: 'dispensed',
        quantity: dispensed, balance_after: balance,
        dea_form_used: 'DEA Form 41', reference_number: 'REF-' + uuidv4().slice(0, 8).toUpperCase(),
        performed_by: 'pharmacist-1', witness_id: 'witness-1',
        notes: `Dispensed for prescription ${prescriptionMap[(d % 10) + 1]?.prescription_number || 'N/A'}`,
        created_at: addDays(today, -d * 3)
      });
    }
  }

  // ── Vaccination records (8) ──────────────────────────────────────
  const vaxDefs = [
    { custIdx: 0, vaccine: 'COVID-19 Vaccine (mRNA)', dose: 1, total: 2, daysAgo: 90 },
    { custIdx: 0, vaccine: 'COVID-19 Vaccine (mRNA)', dose: 2, total: 2, daysAgo: 60 },
    { custIdx: 2, vaccine: 'COVID-19 Vaccine (mRNA)', dose: 1, total: 2, daysAgo: 120 },
    { custIdx: 4, vaccine: 'Vaccine: Influenza (Quadrivalent)', dose: 1, total: 1, daysAgo: 30 },
    { custIdx: 5, vaccine: 'COVID-19 Vaccine (mRNA)', dose: 1, total: 2, daysAgo: 75 },
    { custIdx: 5, vaccine: 'COVID-19 Vaccine (mRNA)', dose: 2, total: 2, daysAgo: 50 },
    { custIdx: 7, vaccine: 'Vaccine: Influenza (Quadrivalent)', dose: 1, total: 1, daysAgo: 15 },
    { custIdx: 8, vaccine: 'COVID-19 Vaccine (mRNA)', dose: 1, total: 2, daysAgo: 45 }
  ];
  for (const v of vaxDefs) {
    const custId = customerIds[v.custIdx];
    ins('vaccination_records', {
      id: uid('vax'), page_id: pageId, customer_id: custId, vaccine_name: v.vaccine,
      manufacturer: 'Various', lot_number: 'LOT-' + uuidv4().slice(0, 8).toUpperCase(),
      expiry_date: addDays(today, 365), dose_number: v.dose, total_doses: v.total,
      administered_at: addDays(today, -v.daysAgo), administered_by: 'pharmacist-1',
      site: v.dose === 1 ? 'left_deltoid' : 'right_deltoid', route: 'intramuscular',
      next_dose_due: v.dose < v.total ? addDays(today, 28) : null,
      created_at: addDays(today, -v.daysAgo)
    });
  }

  // ── DUR checks (5) ───────────────────────────────────────────────
  for (let i = 1; i <= 5; i++) {
    const rx = prescriptionMap[i];
    if (!rx) continue;
    const passed = Math.random() > 0.2;
    ins('dur_checks', {
      id: uid('dur'), page_id: pageId, prescription_id: rx.id, customer_id: rx.customerId,
      check_type: 'automated',
      findings: JSON.stringify(passed ? [] : ['Potential drug interaction detected']),
      recommendations: JSON.stringify(passed ? ['No issues found'] : ['Review with pharmacist before dispensing']),
      passed: passed ? 1 : 0,
      overridden: passed ? 0 : (Math.random() > 0.5 ? 1 : 0),
      overridden_by: passed ? null : 'pharmacist-1',
      override_reason: passed ? null : 'Clinical judgment applied',
      checked_at: addDays(today, -Math.floor(Math.random() * 5)), created_at: now
    });
  }

  // ── Prior authorizations (3) ─────────────────────────────────────
  const paDefs = [
    { rxIdx: 4, provider: 'Blue Cross Blue Shield', drug: 'Amlodipine', qty: 30, status: 'pending' },
    { rxIdx: 7, provider: 'Aetna', drug: 'Albuterol Inhaler', qty: 1, status: 'approved' },
    { rxIdx: 9, provider: 'UnitedHealthcare', drug: 'Insulin Glargine', qty: 3, status: 'pending' }
  ];
  for (const pa of paDefs) {
    const rx = prescriptionMap[pa.rxIdx];
    ins('prior_authorizations', {
      id: uid('pa'), page_id: pageId, prescription_id: rx.id, customer_id: rx.customerId,
      insurance_provider: pa.provider, policy_number: 'POL-' + uuidv4().slice(0, 8).toUpperCase(),
      requested_drug: pa.drug, requested_quantity: pa.qty, status: pa.status,
      submitted_at: addDays(today, -7),
      approved_at: pa.status === 'approved' ? addDays(today, -5) : null,
      denied_at: null, expires_at: addDays(today, 180), created_at: addDays(today, -7)
    });
  }

  // ── Compounding recipes (3) ──────────────────────────────────────
  const recipeDefs = [
    { name: 'Custom Anti-Itch Cream', desc: 'Compounded anti-itch cream with menthol and pramoxine', ingredients: JSON.stringify([{name:'Pramoxine HCl',strength:'1%',quantity:'10g'},{name:'Menthol',strength:'0.5%',quantity:'5g'},{name:'Cream Base',strength:'',quantity:'985g'}]), yieldQty: 1000, yieldUnit: 'g', shelfLife: 60, storage: 'room_temperature' },
    { name: 'Pediatric Omeprazole Suspension', desc: 'Sugar-free omeprazole suspension for pediatric patients', ingredients: JSON.stringify([{name:'Omeprazole powder',strength:'2mg/mL',quantity:'100mg'},{name:'Sodium Bicarbonate',strength:'',quantity:'50mg'},{name:'Oral Suspension Base',strength:'',quantity:'50mL'}]), yieldQty: 50, yieldUnit: 'mL', shelfLife: 30, storage: 'refrigerated' },
    { name: 'Hormone Replacement Cream', desc: 'Custom bioidentical hormone replacement formulation', ingredients: JSON.stringify([{name:'Estriol',strength:'0.5mg/g',quantity:'50mg'},{name:'Progesterone',strength:'1%',quantity:'100mg'},{name:'Transdermal Cream Base',strength:'',quantity:'10g'}]), yieldQty: 100, yieldUnit: 'g', shelfLife: 90, storage: 'refrigerated' }
  ];

  const recipeMap = {};
  for (const rc of recipeDefs) {
    const id = uid('rcp');
    recipeMap[rc.name] = id;
    ins('compounding_recipes', {
      id, page_id: pageId, name: rc.name, description: rc.desc,
      ingredients: rc.ingredients, instructions: 'Compounded by licensed pharmacist per USP <795> standards.',
      yield_quantity: rc.yieldQty, yield_unit: rc.yieldUnit, shelf_life_days: rc.shelfLife,
      storage_conditions: rc.storage, active: 1, created_by: 'pharmacist-1', created_at: now
    });
  }

  for (const [rName, qty, rxIdx] of [['Custom Anti-Itch Cream', 200, 6], ['Pediatric Omeprazole Suspension', 50, 3], ['Hormone Replacement Cream', 30, null]]) {
    ins('compounding_log', {
      id: uid('clog'), page_id: pageId, recipe_id: recipeMap[rName],
      prescription_id: rxIdx ? prescriptionMap[rxIdx]?.id : null,
      prepared_by: 'pharmacist-1', verified_by: 'pharmacist-in-charge',
      quantity_prepared: qty, lot_number: 'LOT-' + uuidv4().slice(0, 6).toUpperCase(),
      expiry_date: addDays(today, 30), qc_passed: 1,
      notes: 'Compounded per prescription. QC passed.', created_at: now
    });
  }

  // ── Pharmacy locations (4) ───────────────────────────────────────
  const locationDefs = [
    { name: 'BookMe Pharmacy - Downtown', license_number: 'PHARM-NYC-001', address: '123 Main Street, Suite 100', city: 'New York', state: 'NY', postal_code: '10001', phone: '+1-212-555-0100', email: 'downtown@bookmepharma.com', pharmacist_in_charge: 'Dr. Sarah Johnson', pharmacist_license: 'RPH-NY-12345', delivery_available: 1, drive_through: 0 },
    { name: 'BookMe Pharmacy - Uptown', license_number: 'PHARM-NYC-002', address: '456 Park Avenue', city: 'New York', state: 'NY', postal_code: '10022', phone: '+1-212-555-0200', email: 'uptown@bookmepharma.com', pharmacist_in_charge: 'Dr. James Wilson', pharmacist_license: 'RPH-NY-12346', delivery_available: 1, drive_through: 0 },
    { name: 'BookMe Pharmacy - Brooklyn', license_number: 'PHARM-BKN-001', address: '789 Atlantic Avenue', city: 'Brooklyn', state: 'NY', postal_code: '11201', phone: '+1-718-555-0300', email: 'brooklyn@bookmepharma.com', pharmacist_in_charge: 'Dr. Emily Brown', pharmacist_license: 'RPH-NY-12347', delivery_available: 1, drive_through: 1 },
    { name: 'BookMe Pharmacy - Queens', license_number: 'PHARM-QNS-001', address: '321 Queens Boulevard', city: 'Queens', state: 'NY', postal_code: '11375', phone: '+1-718-555-0400', email: 'queens@bookmepharma.com', pharmacist_in_charge: 'Dr. Robert Taylor', pharmacist_license: 'RPH-NY-12348', delivery_available: 0, drive_through: 0 }
  ];

  for (const loc of locationDefs) {
    ins('pharmacy_locations', {
      id: uid('loc'), page_id: pageId, ...loc,
      hours: JSON.stringify({ mon_fri: '08:00-22:00', sat: '09:00-21:00', sun: '10:00-18:00' }),
      services: JSON.stringify(['prescription_filling','immunizations','medication_therapy_management','compounding','drug_info']),
      active: 1, country: 'US', created_at: now
    });
  }

  // ── MTM sessions (3) ─────────────────────────────────────────────
  const mtmDefs = [
    { custIdx: 0, pharmacistId: 'pharmacist-1', sessionType: 'comprehensive', interventions: JSON.stringify(['Identified potential drug-drug interaction between Lisinopril and NSAIDs','Recommended spacing of doses']), recommendations: JSON.stringify(['Switch to acetaminophen for pain relief','Monitor BP weekly']) },
    { custIdx: 3, pharmacistId: 'pharmacist-2', sessionType: 'targeted', interventions: JSON.stringify(['Patient expressed confusion about inhaler technique','Demonstrated proper use']), recommendations: JSON.stringify(['Continue current regimen','Schedule follow-up in 3 months']) },
    { custIdx: 5, pharmacistId: 'pharmacist-1', sessionType: 'comprehensive', interventions: JSON.stringify(['High pill burden identified (12 medications)','Deprescribing opportunity with PCP']), recommendations: JSON.stringify(['Coordinate with PCP for medication review','Use blister packs for adherence']) }
  ];
  for (const mtm of mtmDefs) {
    ins('mtm_sessions', {
      id: uid('mtm'), page_id: pageId, customer_id: customerIds[mtm.custIdx],
      pharmacist_id: mtm.pharmacistId, session_type: mtm.sessionType,
      medications_reviewed: JSON.stringify(['Lisinopril','Atorvastatin','Metformin','Aspirin']),
      interventions: mtm.interventions, recommendations: mtm.recommendations,
      patient_understanding: 'good', follow_up_required: 1,
      follow_up_date: addDays(today, 90),
      notes: 'Comprehensive MTM session conducted. Patient engaged and receptive.',
      completed_at: addDays(today, -Math.floor(Math.random() * 30)), created_at: now
    });
  }

  return {
    manufacturers: manufacturers.length, drugs: drugs.length, batches: batchDefs.length,
    prescriptions: rxTemplates.length, interactions: interactionDefs.length,
    adherenceRecords: 20, adverseEvents: aeDefs.length, recalls: recallDefs.length,
    compoundingRecipes: recipeDefs.length, locations: locationDefs.length, mtmSessions: mtmDefs.length
  };
}

// ══════════════════════════════════════════════════════════════════════
//  ROUTE REGISTRATION
// ══════════════════════════════════════════════════════════════════════
function init(application) {
  app = application;

  function getPageId(req) {
    return (req.body && req.body.page_id) ||
           (req.query && req.query.page_id) ||
           (req.app && req.app.locals && req.app.locals.pageId) ||
           'default';
  }

  function json(res, data, statusCode = 200) {
    res.status(statusCode).json(data);
  }

  function errorJson(res, message, statusCode = 400) {
    res.status(statusCode).json({ error: message });
  }

  function logAudit(req, action, targetType, targetId, details) {
    try { if (typeof audit === 'function') audit(req, action, targetType, targetId, details || {}); } catch (_) {}
  }

  function sendMail(to, subject, body) {
    try { if (typeof sendEmail === 'function') sendEmail(to, subject, body); } catch (_) {}
  }

  function sendWA(to, message) {
    try { if (typeof sendWhatsApp === 'function') sendWhatsApp(to, message); } catch (_) {}
  }

  function requireAuth(req, res, next) {
    if (typeof auth === 'function') return auth(req, res, next);
    req.user = { id: 'system', role: 'admin' };
    next();
  }

  function registerRoute(method, urlPattern, handler) {
    try {
      if (typeof app[method] === 'function') {
        app[method](urlPattern, handler);
      }
    } catch (_) { /* route registration may fail if framework differs */ }
  }

  // ──────────────────────────────────────────────────────────────────
  // PHARMA MANUFACTURERS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/manufacturers', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare('SELECT * FROM pharma_manufacturers WHERE page_id = ? ORDER BY name').all(pid));
  });

  registerRoute('post', '/api/pharma/manufacturers', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.name) return errorJson(res, 'name is required');
    const id = uid('mfr');
    db.prepare(`
      INSERT INTO pharma_manufacturers (id, page_id, name, license_number, fda_registration,
        address, contact_email, contact_phone, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.name, data.license_number || null, data.fda_registration || null,
      data.address || null, data.contact_email || null, data.contact_phone || null, new Date().toISOString());
    logAudit(req, 'create_manufacturer', 'pharma_manufacturer', id, { name: data.name });
    json(res, { id, ...data }, 201);
  });

  registerRoute('get', '/api/pharma/manufacturers/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM pharma_manufacturers WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Manufacturer not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/manufacturers/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE pharma_manufacturers SET name = COALESCE(?, name),
        license_number = COALESCE(?, license_number),
        fda_registration = COALESCE(?, fda_registration),
        address = COALESCE(?, address), contact_email = COALESCE(?, contact_email),
        contact_phone = COALESCE(?, contact_phone), rating = COALESCE(?, rating),
        active = COALESCE(?, active) WHERE id = ? AND page_id = ?
    `).run(data.name, data.license_number, data.fda_registration, data.address,
      data.contact_email, data.contact_phone, data.rating, data.active, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Manufacturer not found', 404);
    logAudit(req, 'update_manufacturer', 'pharma_manufacturer', req.params.id);
    json(res, { updated: true });
  });

  registerRoute('delete', '/api/pharma/manufacturers/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const result = db.prepare('DELETE FROM pharma_manufacturers WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Manufacturer not found', 404);
    logAudit(req, 'delete_manufacturer', 'pharma_manufacturer', req.params.id);
    json(res, { deleted: true });
  });

  // ──────────────────────────────────────────────────────────────────
  // DRUGS MASTER
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/drugs', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { q, drug_class, dosage_form, controlled, page = 1, limit = 50 } = req.query || {};
    let sql = 'SELECT * FROM drugs WHERE page_id = ?';
    const params = [pid];
    if (q) {
      sql += ' AND (name LIKE ? OR generic_name LIKE ? OR brand_name LIKE ? OR ndc LIKE ?)';
      const s = `%${q}%`;
      params.push(s, s, s, s);
    }
    if (drug_class) { sql += ' AND drug_class = ?'; params.push(drug_class); }
    if (dosage_form) { sql += ' AND dosage_form = ?'; params.push(dosage_form); }
    if (controlled !== undefined) { sql += ' AND controlled_substance = ?'; params.push(parseInt(controlled)); }
    sql += ' ORDER BY name LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/drugs', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.name) return errorJson(res, 'name is required');
    if (data.ndc) {
      const existing = db.prepare('SELECT id FROM drugs WHERE ndc = ?').get(data.ndc);
      if (existing) return errorJson(res, 'A drug with this NDC already exists');
    }
    const id = uid('drug');
    const itemId = data.item_id || 'ITEM-' + String(Date.now()).slice(-4);
    db.prepare(`
      INSERT INTO drugs (id, page_id, item_id, name, generic_name, brand_name, ndc, rxnorm_code,
        drug_class, therapeutic_class, dosage_form, strength, unit, route,
        controlled_substance, controlled_schedule, requires_prescription, otc_category,
        pregnancy_category, side_effects, contraindications, drug_interactions,
        storage_conditions, storage_temp_min, storage_temp_max, light_sensitive,
        shelf_life_months, manufacturer_id, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, itemId, data.name, data.generic_name || null, data.brand_name || null,
      data.ndc || null, data.rxnorm_code || null, data.drug_class || null,
      data.therapeutic_class || null, data.dosage_form || 'tablet', data.strength || '',
      data.unit || 'mg', data.route || 'oral', data.controlled_substance || 0,
      data.controlled_schedule || null, data.requires_prescription ?? 1,
      data.otc_category || null, data.pregnancy_category || null,
      data.side_effects || '[]', data.contraindications || '[]', data.drug_interactions || '[]',
      data.storage_conditions || 'room_temperature', data.storage_temp_min || 15,
      data.storage_temp_max || 30, data.light_sensitive || 0, data.shelf_life_months || 24,
      data.manufacturer_id || null, data.active ?? 1, new Date().toISOString());
    logAudit(req, 'create_drug', 'drug', id, { name: data.name });
    json(res, { id, ...data }, 201);
  });

  registerRoute('get', '/api/pharma/drugs/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const drug = db.prepare('SELECT * FROM drugs WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!drug) return errorJson(res, 'Drug not found', 404);
    const batches = db.prepare('SELECT * FROM drug_batches WHERE drug_id = ? AND active = 1').all(req.params.id);
    json(res, { ...drug, batches });
  });

  registerRoute('put', '/api/pharma/drugs/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE drugs SET name = COALESCE(?, name), generic_name = COALESCE(?, generic_name),
        brand_name = COALESCE(?, brand_name), drug_class = COALESCE(?, drug_class),
        dosage_form = COALESCE(?, dosage_form), strength = COALESCE(?, strength),
        controlled_substance = COALESCE(?, controlled_substance),
        requires_prescription = COALESCE(?, requires_prescription),
        storage_conditions = COALESCE(?, storage_conditions), active = COALESCE(?, active)
      WHERE id = ? AND page_id = ?
    `).run(data.name, data.generic_name, data.brand_name, data.drug_class,
      data.dosage_form, data.strength, data.controlled_substance, data.requires_prescription,
      data.storage_conditions, data.active, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Drug not found', 404);
    logAudit(req, 'update_drug', 'drug', req.params.id);
    json(res, { updated: true });
  });

  registerRoute('delete', '/api/pharma/drugs/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const result = db.prepare('UPDATE drugs SET active = 0 WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Drug not found', 404);
    logAudit(req, 'delete_drug', 'drug', req.params.id);
    json(res, { deleted: true });
  });

  registerRoute('get', '/api/pharma/drugs/search', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const q = (req.query && req.query.q) || '';
    const rows = db.prepare(`
      SELECT * FROM drugs WHERE page_id = ? AND active = 1
        AND (name LIKE ? OR generic_name LIKE ? OR brand_name LIKE ? OR ndc LIKE ?)
      LIMIT 20
    `).all(pid, `%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`);
    json(res, rows);
  });

  registerRoute('get', '/api/pharma/drugs/interactions/:drugId', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const rows = db.prepare(`
      SELECT di.*, d2.name as drug_b_name, d2.generic_name as drug_b_generic
      FROM drug_interactions di
      JOIN drugs d1 ON d1.id = di.drug_a_id
      LEFT JOIN drugs d2 ON d2.id = di.drug_b_id
      WHERE di.page_id = ? AND (di.drug_a_id = ? OR di.drug_b_id = ?) AND di.active = 1
    `).all(pid, req.params.drugId, req.params.drugId);
    json(res, rows);
  });

  registerRoute('post', '/api/pharma/drugs/check-interactions', requireAuth, (req, res) => {
    const { drug_ids } = req.body || {};
    if (!Array.isArray(drug_ids) || drug_ids.length < 2) return errorJson(res, 'Please provide at least 2 drug_ids');
    const results = checkDrugInteractions(drug_ids);
    json(res, { interactions: results, total: results.length });
  });

  // ──────────────────────────────────────────────────────────────────
  // DRUG BATCHES
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/batches', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { drug_id, expiry_before, qc_status, recall_status, page = 1, limit = 50 } = req.query || {};
    let sql = `SELECT b.*, d.name as drug_name, d.dosage_form, d.strength
      FROM drug_batches b JOIN drugs d ON d.id = b.drug_id WHERE b.page_id = ?`;
    const params = [pid];
    if (drug_id) { sql += ' AND b.drug_id = ?'; params.push(drug_id); }
    if (expiry_before) { sql += ' AND b.expiry_date <= ?'; params.push(expiry_before); }
    if (qc_status) { sql += ' AND b.qc_status = ?'; params.push(qc_status); }
    if (recall_status) { sql += ' AND b.recall_status = ?'; params.push(recall_status); }
    sql += ' ORDER BY b.expiry_date ASC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/batches', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.drug_id || !data.quantity_received || !data.expiry_date) {
      return errorJson(res, 'drug_id, quantity_received, and expiry_date are required');
    }
    const id = uid('batch');
    const batchNumber = data.batch_number || 'BTH-' + String(new Date().getFullYear()).slice(2) + '-' + String(Math.floor(Math.random() * 9000) + 1000);
    db.prepare(`
      INSERT INTO drug_batches (id, page_id, drug_id, batch_number, lot_number, serial_number,
        manufacturer_id, quantity_received, quantity_remaining, manufacture_date, expiry_date,
        received_by, warehouse_id, zone_id, storage_conditions, qc_status, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.drug_id, batchNumber, data.lot_number || null, data.serial_number || null,
      data.manufacturer_id || null, data.quantity_received, data.quantity_remaining ?? data.quantity_received,
      data.manufacture_date || new Date().toISOString().split('T')[0], data.expiry_date,
      (req.user && req.user.id) || 'system', data.warehouse_id || null, data.zone_id || null,
      JSON.stringify(data.storage_conditions || {}), data.qc_status || 'pending', data.notes || '',
      new Date().toISOString());
    logAudit(req, 'create_batch', 'drug_batch', id, { batch_number: batchNumber });
    json(res, { id, batch_number: batchNumber }, 201);
  });

  registerRoute('get', '/api/pharma/batches/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM drug_batches WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Batch not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/batches/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE drug_batches SET qc_status = COALESCE(?, qc_status), qc_notes = COALESCE(?, qc_notes),
        notes = COALESCE(?, notes), recall_status = COALESCE(?, recall_status), active = COALESCE(?, active)
      WHERE id = ? AND page_id = ?
    `).run(data.qc_status, data.qc_notes, data.notes, data.recall_status, data.active, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Batch not found', 404);
    json(res, { updated: true });
  });

  registerRoute('post', '/api/pharma/batches/:id/qc', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { passed, notes, tested_by } = req.body || {};
    const result = db.prepare(`
      UPDATE drug_batches SET qc_status = ?, qc_tested_by = ?, qc_tested_at = ?, qc_notes = ?
      WHERE id = ? AND page_id = ?
    `).run(passed ? 'passed' : 'failed', tested_by || (req.user && req.user.id) || 'system',
      new Date().toISOString(), notes || '', req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Batch not found', 404);
    logAudit(req, 'qc_test', 'drug_batch', req.params.id, { passed });
    json(res, { id: req.params.id, qc_status: passed ? 'passed' : 'failed', tested_at: new Date().toISOString() });
  });

  registerRoute('post', '/api/pharma/batches/:id/recall', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { reason, recall_type, severity } = req.body || {};
    const recallNumber = generateRecallNumber();
    db.prepare(`UPDATE drug_batches SET recall_status = 'active' WHERE id = ? AND page_id = ?`).run(req.params.id, pid);
    db.prepare(`
      INSERT INTO drug_recalls (id, page_id, recall_number, batch_id, recall_type, severity, reason,
        status, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `).run(uid('rec'), pid, recallNumber, req.params.id, recall_type || 'voluntary',
      severity || 'class_2', reason || 'Batch recalled',
      (req.user && req.user.id) || 'system', new Date().toISOString());
    logAudit(req, 'initiate_recall', 'drug_batch', req.params.id, { recall_number: recallNumber });
    json(res, { recall_number, batch_id: req.params.id, status: 'active' }, 201);
  });

  registerRoute('get', '/api/pharma/batches/expiring', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const days = parseInt(req.query.days) || 90;
    const cutoff = new Date(Date.now() + days * 86400000).toISOString().split('T')[0];
    const rows = db.prepare(`
      SELECT b.*, d.name as drug_name FROM drug_batches b
      JOIN drugs d ON d.id = b.drug_id
      WHERE b.page_id = ? AND b.expiry_date <= ? AND b.active = 1 AND b.recall_status = 'none'
      ORDER BY b.expiry_date ASC
    `).all(pid, cutoff);
    json(res, { expiring: rows, total: rows.length, within_days: days });
  });

  registerRoute('get', '/api/pharma/batches/low-stock', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const threshold = parseInt(req.query.threshold) || 100;
    const rows = db.prepare(`
      SELECT b.*, d.name as drug_name FROM drug_batches b
      JOIN drugs d ON d.id = b.drug_id
      WHERE b.page_id = ? AND b.quantity_remaining <= ? AND b.active = 1
      ORDER BY b.quantity_remaining ASC
    `).all(pid, threshold);
    json(res, { low_stock: rows, total: rows.length, threshold });
  });

  // ──────────────────────────────────────────────────────────────────
  // PRESCRIPTIONS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/prescriptions', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { status, customer_id, doctor, start_date, end_date, page = 1, limit = 50 } = req.query || {};
    let sql = 'SELECT * FROM prescriptions WHERE page_id = ?';
    const params = [pid];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    if (doctor) { sql += ' AND prescribing_doctor LIKE ?'; params.push(`%${doctor}%`); }
    if (start_date) { sql += ' AND prescription_date >= ?'; params.push(start_date); }
    if (end_date) { sql += ' AND prescription_date <= ?'; params.push(end_date); }
    sql += ' ORDER BY prescription_date DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/prescriptions', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.patient_name || !data.prescribing_doctor) {
      return errorJson(res, 'patient_name and prescribing_doctor are required');
    }
    const id = uid('rx');
    const rxNum = generatePrescriptionNumber();
    const expiryDate = new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0];
    db.prepare(`
      INSERT INTO prescriptions (id, page_id, prescription_number, customer_id, patient_name,
        patient_dob, patient_gender, patient_weight, patient_height, patient_allergies,
        patient_conditions, patient_medications, prescribing_doctor, doctor_license,
        doctor_phone, doctor_address, diagnosis, prescription_date, refills_authorized,
        refills_remaining, expiry_date, status, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, rxNum, data.customer_id || null, data.patient_name,
      data.patient_dob || null, data.patient_gender || null, data.patient_weight || null,
      data.patient_height || null, JSON.stringify(data.patient_allergies || []),
      JSON.stringify(data.patient_conditions || []), JSON.stringify(data.patient_medications || []),
      data.prescribing_doctor, data.doctor_license || null, data.doctor_phone || null,
      data.doctor_address || null, data.diagnosis || '', new Date().toISOString(),
      data.refills_authorized || 0, data.refills_authorized || 0, expiryDate, 'pending',
      data.notes || '', new Date().toISOString());

    try {
      const dur = validatePrescription({ id, ...data });
      db.prepare(`
        INSERT INTO dur_checks (id, page_id, prescription_id, customer_id, check_type,
          findings, recommendations, passed, checked_at)
        VALUES (?, ?, ?, ?, 'automated', ?, ?, ?, ?)
      `).run(uid('dur'), pid, id, data.customer_id || 'unknown',
        JSON.stringify(dur.warnings), JSON.stringify(dur.warnings),
        dur.warnings.length === 0 ? 1 : 0, new Date().toISOString());
    } catch (_) {}

    logAudit(req, 'create_prescription', 'prescription', id, { rx_number: rxNum });
    json(res, { id, prescription_number: rxNum, status: 'pending' }, 201);
  });

  registerRoute('get', '/api/pharma/prescriptions/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!rx) return errorJson(res, 'Prescription not found', 404);
    const items = db.prepare('SELECT * FROM prescription_items WHERE prescription_id = ?').all(req.params.id);
    json(res, { ...rx, items });
  });

  registerRoute('put', '/api/pharma/prescriptions/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE prescriptions SET status = COALESCE(?, status), notes = COALESCE(?, notes),
        refills_authorized = COALESCE(?, refills_authorized), refills_remaining = COALESCE(?, refills_remaining)
      WHERE id = ? AND page_id = ?
    `).run(data.status, data.notes, data.refills_authorized, data.refills_remaining, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Prescription not found', 404);
    logAudit(req, 'update_prescription', 'prescription', req.params.id);
    json(res, { updated: true });
  });

  registerRoute('post', '/api/pharma/prescriptions/:id/verify', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const userId = (req.user && req.user.id) || 'system';
    const result = db.prepare(`
      UPDATE prescriptions SET status = 'verified', verified_by = ?, verified_at = ?
      WHERE id = ? AND page_id = ?
    `).run(userId, new Date().toISOString(), req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Prescription not found', 404);
    logAudit(req, 'verify_prescription', 'prescription', req.params.id);
    json(res, { id: req.params.id, status: 'verified', verified_at: new Date().toISOString() });
  });

  registerRoute('post', '/api/pharma/prescriptions/:id/fill', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const userId = (req.user && req.user.id) || 'system';
    const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!rx) return errorJson(res, 'Prescription not found', 404);
    if (rx.status === 'cancelled') return errorJson(res, 'Prescription has been cancelled');
    if (rx.status === 'filled') return errorJson(res, 'Prescription already filled');

    const items = db.prepare('SELECT * FROM prescription_items WHERE prescription_id = ?').all(req.params.id);
    for (const item of items) {
      const batches = db.prepare(`
        SELECT * FROM drug_batches WHERE drug_id = ? AND active = 1 AND recall_status = 'none'
          AND qc_status = 'passed' AND quantity_remaining > 0 ORDER BY expiry_date ASC
      `).all(item.drug_id);
      let remaining = item.quantity;
      for (const batch of batches) {
        if (remaining <= 0) break;
        const deduct = Math.min(remaining, batch.quantity_remaining);
        db.prepare('UPDATE drug_batches SET quantity_remaining = quantity_remaining - ? WHERE id = ?').run(deduct, batch.id);
        remaining -= deduct;
      }
      if (remaining > 0) {
        logAudit(req, 'fill_partial', 'prescription', req.params.id, { drug_id: item.drug_id, shortfall: remaining });
      }
    }

    db.prepare(`UPDATE prescriptions SET status = 'filled', filled_by = ?, filled_at = ? WHERE id = ? AND page_id = ?`)
      .run(userId, new Date().toISOString(), req.params.id, pid);
    logAudit(req, 'fill_prescription', 'prescription', req.params.id);
    json(res, { id: req.params.id, status: 'filled', filled_at: new Date().toISOString(), items_dispensed: items.length });
  });

  registerRoute('post', '/api/pharma/prescriptions/:id/cancel', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const result = db.prepare(`
      UPDATE prescriptions SET status = 'cancelled', cancelled_at = ?
      WHERE id = ? AND page_id = ? AND status != 'filled'
    `).run(new Date().toISOString(), req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Cannot cancel — not found or already filled');
    logAudit(req, 'cancel_prescription', 'prescription', req.params.id);
    json(res, { id: req.params.id, status: 'cancelled', cancelled_at: new Date().toISOString() });
  });

  registerRoute('post', '/api/pharma/prescriptions/:id/refill', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const eligibility = calculateRefillEligibility(req.params.id);
    if (!eligibility.eligible) return errorJson(res, eligibility.reason, 403);
    const result = db.prepare(`
      UPDATE prescriptions SET refills_remaining = refills_remaining - 1, filled_at = ?, status = 'filled'
      WHERE id = ? AND page_id = ?
    `).run(new Date().toISOString(), req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Prescription not found', 404);
    logAudit(req, 'refill_prescription', 'prescription', req.params.id);
    json(res, { id: req.params.id, status: 'filled', refills_remaining: eligibility.refills_remaining - 1 });
  });

  registerRoute('get', '/api/pharma/prescriptions/:id/dur', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare('SELECT * FROM dur_checks WHERE prescription_id = ? AND page_id = ?').all(req.params.id, pid));
  });

  // ──────────────────────────────────────────────────────────────────
  // PRESCRIPTION ITEMS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('post', '/api/pharma/prescriptions/:id/items', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const { drug_id, drug_name, dosage, frequency, quantity } = data;
    if (!drug_id || !drug_name || !dosage || !frequency || !quantity) {
      return errorJson(res, 'drug_id, drug_name, dosage, frequency, quantity are required');
    }
    const id = uid('rxi');
    db.prepare(`
      INSERT INTO prescription_items (id, page_id, prescription_id, drug_id, drug_name, dosage, frequency, route, quantity, refills, instructions, substitution_allowed, interactions_checked, warnings)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, req.params.id, drug_id, drug_name, dosage, frequency,
      data.route || 'oral', quantity, data.refills || 0, data.instructions || '',
      data.substitution_allowed ?? 1, 0, JSON.stringify([]));
    logAudit(req, 'add_prescription_item', 'prescription_item', id);
    json(res, { id, ...data }, 201);
  });

  registerRoute('put', '/api/pharma/prescriptions/items/:itemId', requireAuth, (req, res) => {
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE prescription_items SET dosage = COALESCE(?, dosage), frequency = COALESCE(?, frequency),
        quantity = COALESCE(?, quantity), instructions = COALESCE(?, instructions),
        substitution_allowed = COALESCE(?, substitution_allowed), warnings = COALESCE(?, warnings)
      WHERE id = ?
    `).run(data.dosage, data.frequency, data.quantity, data.instructions, data.substitution_allowed, data.warnings, req.params.itemId);
    if (result.changes === 0) return errorJson(res, 'Item not found', 404);
    json(res, { updated: true });
  });

  registerRoute('delete', '/api/pharma/prescriptions/items/:itemId', requireAuth, (req, res) => {
    const result = db.prepare('DELETE FROM prescription_items WHERE id = ?').run(req.params.itemId);
    if (result.changes === 0) return errorJson(res, 'Item not found', 404);
    json(res, { deleted: true });
  });

  registerRoute('post', '/api/pharma/prescriptions/items/:itemId/check-interactions', requireAuth, (req, res) => {
    const item = db.prepare('SELECT * FROM prescription_items WHERE id = ?').get(req.params.itemId);
    if (!item) return errorJson(res, 'Item not found', 404);
    const rxItems = db.prepare('SELECT drug_id FROM prescription_items WHERE prescription_id = ?').all(item.prescription_id);
    const drugIds = rxItems.map(r => r.drug_id).filter(id => id !== item.drug_id);
    drugIds.push(item.drug_id);
    const interactions = checkDrugInteractions(drugIds);
    db.prepare('UPDATE prescription_items SET interactions_checked = 1, warnings = ? WHERE id = ?')
      .run(JSON.stringify(interactions.map(i => i.description)), req.params.itemId);
    json(res, { interactions, total: interactions.length });
  });

  // ──────────────────────────────────────────────────────────────────
  // DRUG INTERACTIONS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/interactions', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare('SELECT * FROM drug_interactions WHERE page_id = ? AND active = 1').all(pid));
  });

  registerRoute('post', '/api/pharma/interactions', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.drug_a_id || !data.drug_b_id) return errorJson(res, 'drug_a_id and drug_b_id are required');
    const id = uid('int');
    db.prepare(`
      INSERT INTO drug_interactions (id, page_id, drug_a_id, drug_b_id, severity, description, management, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, pid, data.drug_a_id, data.drug_b_id, data.severity || 'moderate', data.description || '', data.management || '', new Date().toISOString());
    logAudit(req, 'create_interaction', 'drug_interaction', id);
    json(res, { id, ...data }, 201);
  });

  registerRoute('get', '/api/pharma/interactions/check', requireAuth, (req, res) => {
    const ids = (req.query && req.query.drug_ids) ? req.query.drug_ids.split(',') : [];
    if (ids.length < 2) return errorJson(res, 'Provide at least 2 drug_ids as comma-separated values');
    const results = checkDrugInteractions(ids);
    json(res, { interactions: results, total: results.length });
  });

  registerRoute('delete', '/api/pharma/interactions/:id', requireAuth, (req, res) => {
    const result = db.prepare('UPDATE drug_interactions SET active = 0 WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return errorJson(res, 'Interaction not found', 404);
    json(res, { deactivated: true });
  });

  // ──────────────────────────────────────────────────────────────────
  // MEDICATION ADHERENCE
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/adherence', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { customer_id, prescription_id, start_date, end_date } = req.query || {};
    let sql = 'SELECT * FROM medication_adherence WHERE page_id = ?';
    const params = [pid];
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    if (prescription_id) { sql += ' AND prescription_id = ?'; params.push(prescription_id); }
    if (start_date) { sql += ' AND scheduled_date >= ?'; params.push(start_date); }
    if (end_date) { sql += ' AND scheduled_date <= ?'; params.push(end_date); }
    sql += ' ORDER BY scheduled_date DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/adherence', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.customer_id || !data.scheduled_date) return errorJson(res, 'customer_id and scheduled_date are required');
    const id = uid('adh');
    const taken = data.taken ? 1 : 0;
    db.prepare(`
      INSERT INTO medication_adherence (id, page_id, customer_id, prescription_id, drug_id, scheduled_date, scheduled_time, taken, taken_at, missed, notes, reminder_sent, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.customer_id, data.prescription_id || null, data.drug_id || null,
      data.scheduled_date, data.scheduled_time || null, taken,
      taken ? new Date().toISOString() : null, taken ? 0 : 1,
      data.notes || '', 1, new Date().toISOString());
    json(res, { id, taken, scheduled_date: data.scheduled_date }, 201);
  });

  registerRoute('get', '/api/pharma/adherence/customer/:customerId', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { prescription_id, days = 30 } = req.query || {};
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - parseInt(days) * 86400000).toISOString().split('T')[0];
    const rate = calculateAdherenceRate(req.params.customerId, prescription_id || null, { start: startDate, end: endDate });
    json(res, { customer_id: req.params.customerId, ...rate, period_days: parseInt(days) });
  });

  registerRoute('get', '/api/pharma/adherence/report', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { customer_id, days = 30 } = req.query || {};
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - parseInt(days) * 86400000).toISOString().split('T')[0];
    let sql = `
      SELECT customer_id,
        COUNT(*) as total_doses, SUM(taken) as doses_taken, SUM(missed) as doses_missed,
        ROUND(CAST(SUM(taken) AS REAL) / COUNT(*) * 100, 1) as adherence_rate
      FROM medication_adherence WHERE page_id = ? AND scheduled_date BETWEEN ? AND ?
    `;
    const params = [pid, startDate, endDate];
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    sql += ' GROUP BY customer_id ORDER BY adherence_rate DESC';
    json(res, { report: db.prepare(sql).all(...params), period: { start: startDate, end: endDate } });
  });

  // ──────────────────────────────────────────────────────────────────
  // ADVERSE EVENTS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/adverse-events', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { status, severity, drug_id, customer_id } = req.query || {};
    let sql = 'SELECT * FROM adverse_events WHERE page_id = ?';
    const params = [pid];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (severity) { sql += ' AND severity = ?'; params.push(severity); }
    if (drug_id) { sql += ' AND drug_id = ?'; params.push(drug_id); }
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    sql += ' ORDER BY reported_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/adverse-events', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.description) return errorJson(res, 'description is required');
    const id = uid('ae');
    db.prepare(`
      INSERT INTO adverse_events (id, page_id, event_number, customer_id, prescription_id, drug_id,
        event_type, severity, description, onset_date, reported_by, reported_at,
        action_taken, follow_up_required, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, generateEventNumber(), data.customer_id || null, data.prescription_id || null,
      data.drug_id || null, data.event_type || 'side_effect', data.severity || 'mild',
      data.description, data.onset_date || new Date().toISOString().split('T')[0],
      (req.user && req.user.id) || 'system', new Date().toISOString(), data.action_taken || '',
      data.follow_up_required ?? 0, 'open', new Date().toISOString());
    json(res, { id, event_number: generateEventNumber(), status: 'open' }, 201);
  });

  registerRoute('get', '/api/pharma/adverse-events/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM adverse_events WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Adverse event not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/adverse-events/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE adverse_events SET severity = COALESCE(?, severity), action_taken = COALESCE(?, action_taken),
        follow_up_required = COALESCE(?, follow_up_required), status = COALESCE(?, status)
      WHERE id = ? AND page_id = ?
    `).run(data.severity, data.action_taken, data.follow_up_required, data.status, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Adverse event not found', 404);
    json(res, { updated: true });
  });

  registerRoute('post', '/api/pharma/adverse-events/:id/resolve', requireAuth, (req, res) => {
    const result = db.prepare(`
      UPDATE adverse_events SET resolved = 1, resolved_at = ?, status = 'resolved' WHERE id = ?
    `).run(new Date().toISOString(), req.params.id);
    if (result.changes === 0) return errorJson(res, 'Adverse event not found', 404);
    json(res, { id: req.params.id, resolved: true, resolved_at: new Date().toISOString() });
  });

  // ──────────────────────────────────────────────────────────────────
  // RECALLS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/recalls', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { status } = req.query || {};
    let sql = 'SELECT * FROM drug_recalls WHERE page_id = ?';
    const params = [pid];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY initiated_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/recalls', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.reason) return errorJson(res, 'reason is required');
    const id = uid('rec');
    db.prepare(`
      INSERT INTO drug_recalls (id, page_id, recall_number, drug_id, batch_id, recall_type, severity,
        reason, affected_quantity, affected_batches, affected_locations, status, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
    `).run(id, pid, generateRecallNumber(), data.drug_id || null, data.batch_id || null,
      data.recall_type || 'voluntary', data.severity || 'class_2', data.reason,
      data.affected_quantity || 0, JSON.stringify(data.affected_batches || []),
      JSON.stringify(data.affected_locations || []),
      (req.user && req.user.id) || 'system', new Date().toISOString());
    logAudit(req, 'create_recall', 'drug_recall', id);
    json(res, { id, recall_number: generateRecallNumber() }, 201);
  });

  registerRoute('get', '/api/pharma/recalls/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM drug_recalls WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Recall not found', 404);
    json(res, row);
  });

  registerRoute('post', '/api/pharma/recalls/:id/notify', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const recall = db.prepare('SELECT * FROM drug_recalls WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!recall) return errorJson(res, 'Recall not found', 404);

    // Find affected customers via prescription history for the drug
    const affectedCustomers = db.prepare(`
      SELECT DISTINCT p.customer_id, p.patient_name, c.phone, c.email
      FROM prescriptions p
      LEFT JOIN customers c ON c.id = p.customer_id
      JOIN prescription_items pi ON pi.prescription_id = p.id
      WHERE pi.drug_id = ? AND p.page_id = ?
      LIMIT 1000
    `).all(recall.drug_id, pid);

    let notified = 0;
    for (const cust of affectedCustomers) {
      if (!cust.customer_id) continue;
      const notifId = uid('rnot');
      db.prepare(`
        INSERT INTO recall_notifications (id, recall_id, customer_id, customer_name, customer_phone, customer_email, notification_method, sent_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'email', ?, ?)
      `).run(notifId, recall.id, cust.customer_id, cust.patient_name || 'Patient',
        cust.phone || '', cust.email || '', new Date().toISOString(), new Date().toISOString());

      // Send notification
      if (cust.email) sendMail(cust.email, 'URGENT: Drug Recall Notice',
        `Dear ${cust.patient_name || 'Patient'},\n\nA recall has been initiated for a medication you received. Please contact us immediately.\n\nRecall #: ${recall.recall_number}\nReason: ${recall.reason}`);
      notified++;
    }

    db.prepare('UPDATE drug_recalls SET notification_sent = 1, customers_notified = ? WHERE id = ?').run(notified, recall.id);
    json(res, { recall_id: recall.id, customers_notified: notified });
  });

  registerRoute('post', '/api/pharma/recalls/:id/complete', requireAuth, (req, res) => {
    const result = db.prepare(`
      UPDATE drug_recalls SET status = 'completed', completed_at = ? WHERE id = ?
    `).run(new Date().toISOString(), req.params.id);
    if (result.changes === 0) return errorJson(res, 'Recall not found', 404);
    json(res, { id: req.params.id, status: 'completed', completed_at: new Date().toISOString() });
  });

  // ──────────────────────────────────────────────────────────────────
  // COLD CHAIN MONITORING
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/cold-chain', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { batch_id, warehouse_id, limit = 100 } = req.query || {};
    let sql = 'SELECT * FROM cold_chain_logs WHERE page_id = ?';
    const params = [pid];
    if (batch_id) { sql += ' AND batch_id = ?'; params.push(batch_id); }
    if (warehouse_id) { sql += ' AND warehouse_id = ?'; params.push(warehouse_id); }
    sql += ' ORDER BY recorded_at DESC LIMIT ?';
    params.push(parseInt(limit));
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/cold-chain', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (data.temperature === undefined) return errorJson(res, 'temperature is required');
    const id = uid('ccl');
    db.prepare(`
      INSERT INTO cold_chain_logs (id, page_id, warehouse_id, zone_id, batch_id, temperature, humidity, recorded_by, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.warehouse_id || null, data.zone_id || null, data.batch_id || null,
      data.temperature, data.humidity || null,
      (req.user && req.user.id) || 'system', data.notes || '');

    // Check for alert
    const compliance = data.batch_id ? checkColdChainCompliance(data.batch_id) : null;
    if (compliance && !compliance.compliant) {
      db.prepare('UPDATE cold_chain_logs SET alert_triggered = 1 WHERE id = ?').run(id);
      // Broadcast alert if broadcast is available
      try {
        if (typeof broadcast === 'function') {
          broadcast('cold_chain_alert', { batch_id: data.batch_id, temperature: data.temperature, compliance });
        }
      } catch (_) {}
    }
    json(res, { id, alert_triggered: compliance && !compliance.compliant ? 1 : 0 }, 201);
  });

  registerRoute('get', '/api/pharma/cold-chain/alerts', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare('SELECT * FROM cold_chain_logs WHERE page_id = ? AND alert_triggered = 1 ORDER BY recorded_at DESC').all(pid));
  });

  registerRoute('get', '/api/pharma/cold-chain/batch/:batchId', requireAuth, (req, res) => {
    json(res, db.prepare('SELECT * FROM cold_chain_logs WHERE batch_id = ? ORDER BY recorded_at ASC').all(req.params.batchId));
  });

  // ──────────────────────────────────────────────────────────────────
  // CONTROLLED SUBSTANCES
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/controlled-substances', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { drug_id, start_date, end_date } = req.query || {};
    let sql = 'SELECT csl.*, d.name as drug_name, d.controlled_schedule FROM controlled_substance_log csl JOIN drugs d ON d.id = csl.drug_id WHERE csl.page_id = ?';
    const params = [pid];
    if (drug_id) { sql += ' AND csl.drug_id = ?'; params.push(drug_id); }
    if (start_date) { sql += ' AND csl.created_at >= ?'; params.push(start_date); }
    if (end_date) { sql += ' AND csl.created_at <= ?'; params.push(end_date); }
    sql += ' ORDER BY csl.created_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/controlled-substances', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.drug_id || !data.transaction_type || !data.quantity) {
      return errorJson(res, 'drug_id, transaction_type, and quantity are required');
    }
    const id = uid('csl');
    const balanceRow = db.prepare(`
      SELECT balance_after FROM controlled_substance_log WHERE drug_id = ? ORDER BY created_at DESC LIMIT 1
    `).get(data.drug_id);
    const lastBalance = balanceRow ? balanceRow.balance_after : 0;
    const balanceAfter = data.transaction_type === 'received' ? lastBalance + data.quantity : Math.max(0, lastBalance - data.quantity);

    db.prepare(`
      INSERT INTO controlled_substance_log (id, page_id, drug_id, batch_id, transaction_type, quantity,
        balance_after, dea_form_used, reference_number, performed_by, witness_id, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.drug_id, data.batch_id || null, data.transaction_type, data.quantity,
      balanceAfter, data.dea_form_used || null, data.reference_number || null,
      (req.user && req.user.id) || 'system', data.witness_id || null, data.notes || '',
      new Date().toISOString());
    logAudit(req, 'controlled_substance_transaction', 'controlled_substance_log', id, data);
    json(res, { id, balance_after: balanceAfter }, 201);
  });

  registerRoute('get', '/api/pharma/controlled-substances/balance/:drugId', requireAuth, (req, res) => {
    const row = db.prepare(`
      SELECT balance_after FROM controlled_substance_log WHERE drug_id = ?
        ORDER BY created_at DESC LIMIT 1
    `).get(req.params.drugId);
    json(res, { drug_id: req.params.drugId, balance: row ? row.balance_after : 0 });
  });

  registerRoute('get', '/api/pharma/controlled-substances/report', requireAuth, (req, res) => {
    const { start_date, end_date } = req.query || {};
    const report = generateDEReport(start_date, end_date);
    json(res, report);
  });

  // ──────────────────────────────────────────────────────────────────
  // VACCINATIONS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/vaccinations', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { customer_id, dose_number } = req.query || {};
    let sql = 'SELECT * FROM vaccination_records WHERE page_id = ?';
    const params = [pid];
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    if (dose_number) { sql += ' AND dose_number = ?'; params.push(dose_number); }
    sql += ' ORDER BY administered_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/vaccinations', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.vaccine_name) return errorJson(res, 'vaccine_name is required');
    const id = uid('vax');
    db.prepare(`
      INSERT INTO vaccination_records (id, page_id, customer_id, prescription_id, vaccine_name,
        manufacturer, lot_number, expiry_date, dose_number, total_doses, administered_at,
        administered_by, site, route, next_dose_due, adverse_reactions, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.customer_id || null, data.prescription_id || null, data.vaccine_name,
      data.manufacturer || null, data.lot_number || null, data.expiry_date || null,
      data.dose_number || 1, data.total_doses || 1,
      data.administered_at || new Date().toISOString(), (req.user && req.user.id) || 'system',
      data.site || 'left_arm', data.route || 'intramuscular', data.next_dose_due || null,
      data.adverse_reactions || '', new Date().toISOString());
    logAudit(req, 'administer_vaccine', 'vaccination_record', id);
    json(res, { id, vaccine_name: data.vaccine_name }, 201);
  });

  registerRoute('get', '/api/pharma/vaccinations/customer/:customerId', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const rows = db.prepare('SELECT * FROM vaccination_records WHERE page_id = ? AND customer_id = ? ORDER BY administered_at DESC').all(pid, req.params.customerId);
    json(res, { customer_id: req.params.customerId, vaccinations: rows, total: rows.length });
  });

  registerRoute('get', '/api/pharma/vaccinations/upcoming', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare(`
      SELECT * FROM vaccination_records WHERE page_id = ? AND next_dose_due IS NOT NULL
        AND next_dose_due >= date('now') ORDER BY next_dose_due ASC
    `).all(pid));
  });

  // ──────────────────────────────────────────────────────────────────
  // DUR CHECKS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/dur', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { prescription_id, passed } = req.query || {};
    let sql = 'SELECT * FROM dur_checks WHERE page_id = ?';
    const params = [pid];
    if (prescription_id) { sql += ' AND prescription_id = ?'; params.push(prescription_id); }
    if (passed !== undefined) { sql += ' AND passed = ?'; params.push(parseInt(passed)); }
    sql += ' ORDER BY checked_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/dur', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.prescription_id) return errorJson(res, 'prescription_id is required');
    const rx = db.prepare('SELECT * FROM prescriptions WHERE id = ? AND page_id = ?').get(data.prescription_id, pid);
    if (!rx) return errorJson(res, 'Prescription not found', 404);

    const validation = validatePrescription(rx);
    const interactions = checkDrugInteractions(
      db.prepare('SELECT drug_id FROM prescription_items WHERE prescription_id = ?').all(rx.id).map(r => r.drug_id)
    );

    const id = uid('dur');
    db.prepare(`
      INSERT INTO dur_checks (id, page_id, prescription_id, customer_id, check_type, findings, recommendations, passed, checked_at)
      VALUES (?, ?, ?, ?, 'manual', ?, ?, ?, ?)
    `).run(id, pid, rx.id, rx.customer_id, JSON.stringify(validation.warnings),
      JSON.stringify(validation.warnings), validation.warnings.length === 0 ? 1 : 0,
      new Date().toISOString());
    logAudit(req, 'run_dur_check', 'dur_check', id, { passed: validation.warnings.length === 0 });
    json(res, { id, ...validation, interactions, passed: validation.warnings.length === 0 });
  });

  registerRoute('get', '/api/pharma/dur/prescription/:prescriptionId', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare('SELECT * FROM dur_checks WHERE prescription_id = ? AND page_id = ?').all(req.params.prescriptionId, pid));
  });

  // ──────────────────────────────────────────────────────────────────
  // PRIOR AUTHORIZATIONS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/prior-auths', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { status, prescription_id } = req.query || {};
    let sql = 'SELECT * FROM prior_authorizations WHERE page_id = ?';
    const params = [pid];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (prescription_id) { sql += ' AND prescription_id = ?'; params.push(prescription_id); }
    sql += ' ORDER BY submitted_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/prior-auths', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.prescription_id || !data.requested_drug) return errorJson(res, 'prescription_id and requested_drug are required');
    const id = uid('pa');
    db.prepare(`
      INSERT INTO prior_authorizations (id, page_id, prescription_id, customer_id, insurance_provider,
        policy_number, requested_drug, requested_quantity, status, submitted_at, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?)
    `).run(id, pid, data.prescription_id, data.customer_id || null, data.insurance_provider || null,
      data.policy_number || null, data.requested_drug, data.requested_quantity || 0,
      new Date().toISOString(), new Date(Date.now() + 180 * 86400000).toISOString(), new Date().toISOString());
    logAudit(req, 'create_prior_auth', 'prior_authorization', id);
    json(res, { id, status: 'pending' }, 201);
  });

  registerRoute('get', '/api/pharma/prior-auths/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM prior_authorizations WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Prior authorization not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/prior-auths/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE prior_authorizations SET status = COALESCE(?, status), notes = COALESCE(?, notes),
        insurance_provider = COALESCE(?, insurance_provider), authorization_number = COALESCE(?, authorization_number)
      WHERE id = ? AND page_id = ?
    `).run(data.status, data.notes, data.insurance_provider, data.authorization_number, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Prior authorization not found', 404);
    json(res, { updated: true });
  });

  registerRoute('post', '/api/pharma/prior-auths/:id/approve', requireAuth, (req, res) => {
    const authNum = 'AUTH-' + uuidv4().slice(0, 8).toUpperCase();
    const result = db.prepare(`
      UPDATE prior_authorizations SET status = 'approved', authorization_number = ?, approved_at = ?
      WHERE id = ?
    `).run(authNum, new Date().toISOString(), req.params.id);
    if (result.changes === 0) return errorJson(res, 'Prior authorization not found', 404);
    logAudit(req, 'approve_prior_auth', 'prior_authorization', req.params.id);
    json(res, { id: req.params.id, status: 'approved', authorization_number: authNum });
  });

  registerRoute('post', '/api/pharma/prior-auths/:id/deny', requireAuth, (req, res) => {
    const { reason } = req.body || {};
    const result = db.prepare(`
      UPDATE prior_authorizations SET status = 'denied', denial_reason = ?, denied_at = ?
      WHERE id = ?
    `).run(reason || 'Not medically necessary per plan criteria', new Date().toISOString(), req.params.id);
    if (result.changes === 0) return errorJson(res, 'Prior authorization not found', 404);
    json(res, { id: req.params.id, status: 'denied', denial_reason: reason || 'Not medically necessary per plan criteria' });
  });

  // ──────────────────────────────────────────────────────────────────
  // COMPOUNDING
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/compounding/recipes', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { active } = req.query || {};
    let sql = 'SELECT * FROM compounding_recipes WHERE page_id = ?';
    const params = [pid];
    if (active !== undefined) { sql += ' AND active = ?'; params.push(parseInt(active)); }
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/compounding/recipes', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.name) return errorJson(res, 'name is required');
    const id = uid('rcp');
    db.prepare(`
      INSERT INTO compounding_recipes (id, page_id, name, description, ingredients, instructions,
        yield_quantity, yield_unit, shelf_life_days, storage_conditions, active, created_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `).run(id, pid, data.name, data.description || '', JSON.stringify(data.ingredients || []),
      data.instructions || '', data.yield_quantity || 1, data.yield_unit || 'ml',
      data.shelf_life_days || 30, data.storage_conditions || 'refrigerated',
      (req.user && req.user.id) || 'system', new Date().toISOString());
    json(res, { id, ...data }, 201);
  });

  registerRoute('get', '/api/pharma/compounding/recipes/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM compounding_recipes WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Recipe not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/compounding/recipes/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE compounding_recipes SET name = COALESCE(?, name), description = COALESCE(?, description),
        instructions = COALESCE(?, instructions), shelf_life_days = COALESCE(?, shelf_life_days),
        storage_conditions = COALESCE(?, storage_conditions), active = COALESCE(?, active)
      WHERE id = ? AND page_id = ?
    `).run(data.name, data.description, data.instructions, data.shelf_life_days,
      data.storage_conditions, data.active, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Recipe not found', 404);
    json(res, { updated: true });
  });

  registerRoute('post', '/api/pharma/compounding/log', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.recipe_id || !data.quantity_prepared) return errorJson(res, 'recipe_id and quantity_prepared are required');
    const id = uid('clog');
    db.prepare(`
      INSERT INTO compounding_log (id, page_id, recipe_id, prescription_id, prepared_by, verified_by,
        quantity_prepared, lot_number, expiry_date, qc_passed, notes, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.recipe_id, data.prescription_id || null, (req.user && req.user.id) || 'system',
      data.verified_by || null, data.quantity_prepared,
      data.lot_number || 'LOT-' + uuidv4().slice(0, 6).toUpperCase(),
      data.expiry_date || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      data.qc_passed ?? 0, data.notes || '', new Date().toISOString());
    logAudit(req, 'compound_preparation', 'compounding_log', id);
    json(res, { id, lot_number: data.lot_number }, 201);
  });

  // ──────────────────────────────────────────────────────────────────
  // PHARMACY LOCATIONS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/locations', requireAuth, (req, res) => {
    const pid = getPageId(req);
    json(res, db.prepare('SELECT * FROM pharmacy_locations WHERE page_id = ? AND active = 1').all(pid));
  });

  registerRoute('post', '/api/pharma/locations', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.name) return errorJson(res, 'name is required');
    const id = uid('loc');
    db.prepare(`
      INSERT INTO pharmacy_locations (id, page_id, name, license_number, address, city, state, country,
        postal_code, phone, email, pharmacist_in_charge, pharmacist_license, hours, services,
        delivery_available, drive_through, active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, pid, data.name, data.license_number || null, data.address || null,
      data.city || null, data.state || null, data.country || 'US', data.postal_code || null,
      data.phone || null, data.email || null, data.pharmacist_in_charge || null,
      data.pharmacist_license || null, JSON.stringify(data.hours || {}),
      JSON.stringify(data.services || []), data.delivery_available ? 1 : 0,
      data.drive_through ? 1 : 0, new Date().toISOString());
    json(res, { id, ...data }, 201);
  });

  registerRoute('get', '/api/pharma/locations/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM pharmacy_locations WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Location not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/locations/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE pharmacy_locations SET name = COALESCE(?, name), phone = COALESCE(?, phone),
        email = COALESCE(?, email), pharmacist_in_charge = COALESCE(?, pharmacist_in_charge),
        delivery_available = COALESCE(?, delivery_available), drive_through = COALESCE(?, drive_through),
        active = COALESCE(?, active)
      WHERE id = ? AND page_id = ?
    `).run(data.name, data.phone, data.email, data.pharmacist_in_charge,
      data.delivery_available, data.drive_through, data.active, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Location not found', 404);
    json(res, { updated: true });
  });

  registerRoute('delete', '/api/pharma/locations/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const result = db.prepare('UPDATE pharmacy_locations SET active = 0 WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Location not found', 404);
    json(res, { deleted: true });
  });

  // ──────────────────────────────────────────────────────────────────
  // MTM SESSIONS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/mtm', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { customer_id, pharmacist_id } = req.query || {};
    let sql = 'SELECT * FROM mtm_sessions WHERE page_id = ?';
    const params = [pid];
    if (customer_id) { sql += ' AND customer_id = ?'; params.push(customer_id); }
    if (pharmacist_id) { sql += ' AND pharmacist_id = ?'; params.push(pharmacist_id); }
    sql += ' ORDER BY completed_at DESC';
    json(res, db.prepare(sql).all(...params));
  });

  registerRoute('post', '/api/pharma/mtm', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    if (!data.customer_id || !data.pharmacist_id) return errorJson(res, 'customer_id and pharmacist_id are required');
    const id = uid('mtm');
    db.prepare(`
      INSERT INTO mtm_sessions (id, page_id, customer_id, pharmacist_id, session_type,
        medications_reviewed, interventions, recommendations, patient_understanding,
        follow_up_required, follow_up_date, notes, completed_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, data.customer_id, data.pharmacist_id, data.session_type || 'comprehensive',
      JSON.stringify(data.medications_reviewed || []), JSON.stringify(data.interventions || []),
      JSON.stringify(data.recommendations || []), data.patient_understanding || 'good',
      data.follow_up_required ?? 0, data.follow_up_date || null, data.notes || '',
      new Date().toISOString(), new Date().toISOString());
    logAudit(req, 'create_mtm_session', 'mtm_session', id);
    json(res, { id, ...data }, 201);
  });

  registerRoute('get', '/api/pharma/mtm/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const row = db.prepare('SELECT * FROM mtm_sessions WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'MTM session not found', 404);
    json(res, row);
  });

  registerRoute('put', '/api/pharma/mtm/:id', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE mtm_sessions SET notes = COALESCE(?, notes), follow_up_required = COALESCE(?, follow_up_required),
        follow_up_date = COALESCE(?, follow_up_date)
      WHERE id = ? AND page_id = ?
    `).run(data.notes, data.follow_up_required, data.follow_up_date, req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'MTM session not found', 404);
    json(res, { updated: true });
  });

  // ──────────────────────────────────────────────────────────────────
  // ALERTS & REPORTS
  // ──────────────────────────────────────────────────────────────────
  registerRoute('get', '/api/pharma/alerts', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const alerts = {};

    // Expiring batches
    const cutoff = new Date(Date.now() + 90 * 86400000).toISOString().split('T')[0];
    alerts.expiring_batches = db.prepare(`
      SELECT b.*, d.name as drug_name FROM drug_batches b
      JOIN drugs d ON d.id = b.drug_id WHERE b.page_id = ? AND b.expiry_date <= ?
        AND b.active = 1 AND b.recall_status = 'none'
    `).all(pid, cutoff);

    // Active recalls
    alerts.active_recalls = db.prepare(`
      SELECT * FROM drug_recalls WHERE page_id = ? AND status = 'active'
    `).all(pid);

    // Cold chain violations
    alerts.temp_violations = db.prepare(`
      SELECT * FROM cold_chain_logs WHERE page_id = ? AND alert_triggered = 1
        AND recorded_at >= datetime('now', '-7 days')
    `).all(pid);

    // Low stock
    alerts.low_stock = db.prepare(`
      SELECT b.*, d.name as drug_name FROM drug_batches b
      JOIN drugs d ON d.id = b.drug_id WHERE b.page_id = ? AND b.quantity_remaining <= 100
        AND b.active = 1 ORDER BY b.quantity_remaining ASC LIMIT 20
    `).all(pid);

    // Pending QC batches
    alerts.pending_qc = db.prepare(`
      SELECT b.*, d.name as drug_name FROM drug_batches b
      JOIN drugs d ON d.id = b.drug_id WHERE b.page_id = ? AND b.qc_status = 'pending'
    `).all(pid);

    const totalAlerts = alerts.expiring_batches.length + alerts.active_recalls.length +
      alerts.temp_violations.length + alerts.low_stock.length + alerts.pending_qc.length;
    json(res, { ...alerts, total_alerts: totalAlerts });
  });

  registerRoute('get', '/api/pharma/reports/inventory', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const report = db.prepare(`
      SELECT d.id, d.name, d.generic_name, d.drug_class, d.controlled_substance,
        SUM(b.quantity_received) as total_received,
        SUM(b.quantity_remaining) as total_remaining,
        COUNT(b.id) as batch_count,
        MIN(b.expiry_date) as earliest_expiry
      FROM drugs d
      LEFT JOIN drug_batches b ON b.drug_id = d.id AND b.active = 1
      WHERE d.page_id = ? AND d.active = 1
      GROUP BY d.id ORDER BY d.name
    `).all(pid);
    json(res, { report, generated_at: new Date().toISOString() });
  });

  registerRoute('get', '/api/pharma/reports/prescriptions', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { start_date, end_date } = req.query || {};
    const start = start_date || '2000-01-01';
    const end = end_date || new Date().toISOString();
    const volume = db.prepare(`
      SELECT status, COUNT(*) as count, DATE(prescription_date) as date
      FROM prescriptions WHERE page_id = ? AND prescription_date BETWEEN ? AND ?
      GROUP BY status, DATE(prescription_date) ORDER BY date DESC
    `).all(pid, start, end);
    const summary = db.prepare(`
      SELECT status, COUNT(*) as count FROM prescriptions
      WHERE page_id = ? AND prescription_date BETWEEN ? AND ?
      GROUP BY status
    `).all(pid, start, end);
    json(res, { volume, summary, period: { start, end } });
  });

  registerRoute('get', '/api/pharma/reports/adherence', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { days = 30 } = req.query || {};
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - parseInt(days) * 86400000).toISOString().split('T')[0];
    const report = db.prepare(`
      SELECT customer_id,
        COUNT(*) as total_doses, SUM(taken) as taken, SUM(missed) as missed,
        ROUND(CAST(SUM(taken) AS REAL) / COUNT(*) * 100, 1) as adherence_rate
      FROM medication_adherence WHERE page_id = ? AND scheduled_date BETWEEN ? AND ?
      GROUP BY customer_id ORDER BY adherence_rate ASC
    `).all(pid, startDate, endDate);
    const overall = db.prepare(`
      SELECT COUNT(*) as total, SUM(taken) as taken, SUM(missed) as missed,
        ROUND(CAST(SUM(taken) AS REAL) / COUNT(*) * 100, 1) as rate
      FROM medication_adherence WHERE page_id = ? AND scheduled_date BETWEEN ? AND ?
    `).get(pid, startDate, endDate);
    json(res, { report, overall, period: { start: startDate, end: endDate } });
  });

  registerRoute('get', '/api/pharma/reports/adverse-events', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { start_date, end_date } = req.query || {};
    const start = start_date || '2000-01-01';
    const end = end_date || new Date().toISOString();
    const summary = db.prepare(`
      SELECT severity, event_type, status, COUNT(*) as count
      FROM adverse_events WHERE page_id = ? AND created_at BETWEEN ? AND ?
      GROUP BY severity, event_type, status
    `).all(pid, start, end);
    const byDrug = db.prepare(`
      SELECT drug_id, COUNT(*) as event_count, severity
      FROM adverse_events WHERE page_id = ? AND created_at BETWEEN ? AND ?
      GROUP BY drug_id, severity ORDER BY event_count DESC
    `).all(pid, start, end);
    json(res, { summary, by_drug: byDrug, period: { start, end } });
  });

  registerRoute('get', '/api/pharma/reports/controlled-substances', requireAuth, (req, res) => {
    const { start_date, end_date } = req.query || {};
    json(res, generateDEReport(start_date, end_date));
  });

  registerRoute('get', '/api/pharma/reports/cold-chain', requireAuth, (req, res) => {
    const pid = getPageId(req);
    const { batch_id, days = 30 } = req.query || {};
    const startDate = new Date(Date.now() - parseInt(days) * 86400000).toISOString().split('T')[0];
    let sql = `SELECT ccl.*, d.name as drug_name, d.storage_temp_min, d.storage_temp_max
      FROM cold_chain_logs ccl
      JOIN drug_batches b ON b.id = ccl.batch_id
      JOIN drugs d ON d.id = b.drug_id
      WHERE ccl.page_id = ? AND ccl.recorded_at >= ?`;
    const params = [pid, startDate];
    if (batch_id) { sql += ' AND ccl.batch_id = ?'; params.push(batch_id); }
    sql += ' ORDER BY ccl.recorded_at DESC';
    const logs = db.prepare(sql).all(...params);
    const violations = logs.filter(l => l.alert_triggered === 1);
    json(res, { logs, violations: violations.length, period_days: parseInt(days) });
  });
}

module.exports = { schema, seed, init,
  generatePrescriptionNumber, generateEventNumber, generateRecallNumber,
  checkDrugInteractions, calculateAdherenceRate, detectAllergies,
  calculateRefillEligibility, validatePrescription, checkColdChainCompliance,
  generateDEReport, resolvePageId };

