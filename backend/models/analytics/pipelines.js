module.exports = `
-- Pipelines: Analytics data pipelines
CREATE TABLE IF NOT EXISTS pipelines (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  source        TEXT NOT NULL DEFAULT '{}',
  transforms    TEXT DEFAULT '[]',
  destination   TEXT DEFAULT '{}',
  schedule      TEXT,
  status        TEXT DEFAULT 'active',
  last_run      TEXT,
  run_count     INTEGER DEFAULT 0,
  error_count   INTEGER DEFAULT 0,
  last_error    TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pipelines_status ON pipelines(status);
`;
