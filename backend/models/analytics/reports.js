module.exports = `
-- Reports: Saved analytics reports
CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  name          TEXT NOT NULL,
  description   TEXT,
  report_type   TEXT NOT NULL,
  query_config  TEXT NOT NULL DEFAULT '{}',
  schedule      TEXT DEFAULT '{}',
  is_public     INTEGER DEFAULT 0,
  last_run      TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reports_user ON reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_type ON reports(report_type);
CREATE INDEX IF NOT EXISTS idx_reports_public ON reports(is_public);
`;
