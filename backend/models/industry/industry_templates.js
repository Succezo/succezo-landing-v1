module.exports = `
-- Industry Templates: Reusable page/form templates per industry
CREATE TABLE IF NOT EXISTS industry_templates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  industry      TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  template_type TEXT NOT NULL,
  content       TEXT NOT NULL DEFAULT '{}',
  preview_image TEXT,
  tags          TEXT DEFAULT '[]',
  is_default    INTEGER DEFAULT 0,
  usage_count   INTEGER DEFAULT 0,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_industry_templates_industry ON industry_templates(industry);
CREATE INDEX IF NOT EXISTS idx_industry_templates_type ON industry_templates(template_type);
CREATE INDEX IF NOT EXISTS idx_industry_templates_default ON industry_templates(is_default);
`;
