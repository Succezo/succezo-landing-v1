module.exports = `
-- Prescriptions: Pharma prescription records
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
`;
