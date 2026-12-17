module.exports = `
-- Migration 007: Pharma domain tables

-- Drugs
CREATE TABLE IF NOT EXISTS drugs (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT NOT NULL,
  generic_name    TEXT,
  manufacturer    TEXT,
  drug_class      TEXT,
  schedule        TEXT DEFAULT 'OTC',
  rx_required     INTEGER DEFAULT 0,
  strength        TEXT,
  form            TEXT,
  pack_size       TEXT,
  price           REAL DEFAULT 0,
  stock           INTEGER DEFAULT 0,
  description     TEXT,
  side_effects    TEXT,
  indications     TEXT,
  contraindications TEXT,
  interactions_summary TEXT,
  metadata        TEXT DEFAULT '{}',
  is_active       INTEGER DEFAULT 1,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_drugs_name ON drugs(name);
CREATE INDEX IF NOT EXISTS idx_drugs_generic ON drugs(generic_name);
CREATE INDEX IF NOT EXISTS idx_drugs_class ON drugs(drug_class);
CREATE INDEX IF NOT EXISTS idx_drugs_active ON drugs(is_active);

-- Prescriptions
CREATE TABLE IF NOT EXISTS prescriptions (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  rx_number       TEXT UNIQUE NOT NULL,
  patient_name    TEXT NOT NULL,
  patient_phone   TEXT,
  patient_email   TEXT,
  doctor_name     TEXT NOT NULL,
  doctor_id       INTEGER REFERENCES users(id),
  doctor_license  TEXT,
  drug_id         INTEGER REFERENCES drugs(id),
  drug_name       TEXT,
  dosage          TEXT,
  frequency       TEXT,
  duration        TEXT,
  quantity        INTEGER,
  refills         INTEGER DEFAULT 0,
  status          TEXT DEFAULT 'active',
  notes           TEXT,
  pharmacy_id     INTEGER,
  metadata        TEXT DEFAULT '{}',
  issued_at       TEXT DEFAULT (datetime('now')),
  expires_at      TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_prescriptions_rx ON prescriptions(rx_number);
CREATE INDEX IF NOT EXISTS idx_prescriptions_doctor ON prescriptions(doctor_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_drug ON prescriptions(drug_id);
CREATE INDEX IF NOT EXISTS idx_prescriptions_status ON prescriptions(status);

-- Drug Batches
CREATE TABLE IF NOT EXISTS drug_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  drug_id       INTEGER NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  batch_number  TEXT UNIQUE NOT NULL,
  manufacture_date TEXT,
  expiry_date   TEXT NOT NULL,
  quantity      INTEGER NOT NULL,
  remaining     INTEGER NOT NULL,
  supplier      TEXT,
  quality_status TEXT DEFAULT 'approved',
  notes         TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_drug_batches_drug ON drug_batches(drug_id);
CREATE INDEX IF NOT EXISTS idx_drug_batches_expiry ON drug_batches(expiry_date);
CREATE INDEX IF NOT EXISTS idx_drug_batches_quality ON drug_batches(quality_status);

-- Drug Interactions
CREATE TABLE IF NOT EXISTS drug_interactions (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  drug_a_id       INTEGER NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  drug_b_id       INTEGER NOT NULL REFERENCES drugs(id) ON DELETE CASCADE,
  severity        TEXT NOT NULL,
  description     TEXT,
  mechanism       TEXT,
  recommendation  TEXT,
  evidence_level  TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  UNIQUE(drug_a_id, drug_b_id)
);

CREATE INDEX IF NOT EXISTS idx_drug_interactions_a ON drug_interactions(drug_a_id);
CREATE INDEX IF NOT EXISTS idx_drug_interactions_b ON drug_interactions(drug_b_id);
CREATE INDEX IF NOT EXISTS idx_drug_interactions_severity ON drug_interactions(severity);
`;
