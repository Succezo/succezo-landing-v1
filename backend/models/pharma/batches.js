module.exports = `
-- Drug Batches: Batch manufacturing / expiry tracking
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
`;
