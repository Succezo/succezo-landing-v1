module.exports = `
-- Drugs: Pharmaceutical product catalog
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
`;
