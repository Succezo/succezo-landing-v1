module.exports = `
-- Forms: Form definitions
CREATE TABLE IF NOT EXISTS forms (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  fields        TEXT NOT NULL DEFAULT '[]',
  settings      TEXT DEFAULT '{}',
  success_message TEXT DEFAULT 'Thank you!',
  redirect_url  TEXT,
  page_id       INTEGER REFERENCES pages(id) ON DELETE CASCADE,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_forms_page ON forms(page_id);
`;
