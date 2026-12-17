module.exports = `
-- SEO Audits: Periodic SEO audit results
CREATE TABLE IF NOT EXISTS seo_audits (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  url           TEXT NOT NULL,
  audit_type    TEXT DEFAULT 'full',
  score         INTEGER DEFAULT 0,
  issues        TEXT DEFAULT '[]',
  suggestions   TEXT DEFAULT '[]',
  performed_by  INTEGER REFERENCES users(id),
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_seo_audits_url ON seo_audits(url);
CREATE INDEX IF NOT EXISTS idx_seo_audits_created ON seo_audits(created_at);
`;
