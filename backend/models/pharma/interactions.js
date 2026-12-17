module.exports = `
-- Drug Interactions: Drug-drug interaction rules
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
