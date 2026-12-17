module.exports = `
-- Custom Fields: Dynamic fields for contacts, deals, companies
CREATE TABLE IF NOT EXISTS custom_fields (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  label       TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  field_type  TEXT NOT NULL,
  options     TEXT DEFAULT '[]',
  is_required INTEGER DEFAULT 0,
  sort_order  INTEGER DEFAULT 0,
  is_active   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  updated_at  TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_custom_fields_entity ON custom_fields(entity_type);
CREATE INDEX IF NOT EXISTS idx_custom_fields_active ON custom_fields(is_active);
`;
