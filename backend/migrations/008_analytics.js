module.exports = `
-- Migration 008: Analytics tables

-- Events
CREATE TABLE IF NOT EXISTS events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type    TEXT NOT NULL,
  entity_type   TEXT,
  entity_id     INTEGER,
  user_id       INTEGER REFERENCES users(id),
  session_id    TEXT,
  ip_address    TEXT,
  user_agent    TEXT,
  url           TEXT,
  referrer      TEXT,
  country       TEXT,
  city          TEXT,
  device        TEXT,
  browser       TEXT,
  os           TEXT,
  properties    TEXT DEFAULT '{}',
  timestamp     TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_entity ON events(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp);

-- Reports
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

-- Pipelines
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

-- Heatmaps
CREATE TABLE IF NOT EXISTS heatmaps (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  page_id       INTEGER REFERENCES pages(id) ON DELETE CASCADE,
  session_id    TEXT NOT NULL,
  data_points   TEXT NOT NULL DEFAULT '[]',
  scroll_depth  INTEGER DEFAULT 0,
  viewport_w    INTEGER,
  viewport_h    INTEGER,
  device        TEXT,
  created_at    TEXT DEFAULT (datetime('now')),
  UNIQUE(page_id, session_id)
);

CREATE INDEX IF NOT EXISTS idx_heatmaps_page ON heatmaps(page_id);

-- KPIs
CREATE TABLE IF NOT EXISTS kpis (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  category      TEXT DEFAULT 'general',
  metric        TEXT NOT NULL,
  calculation   TEXT DEFAULT '{}',
  target        REAL,
  unit          TEXT,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_kpis_category ON kpis(category);
CREATE INDEX IF NOT EXISTS idx_kpis_active ON kpis(is_active);

-- KPI Values
CREATE TABLE IF NOT EXISTS kpi_values (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  kpi_id        INTEGER NOT NULL REFERENCES kpis(id) ON DELETE CASCADE,
  value         REAL NOT NULL,
  period_start  TEXT,
  period_end    TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_kpi_values_kpi ON kpi_values(kpi_id);
CREATE INDEX IF NOT EXISTS idx_kpi_values_period ON kpi_values(period_start, period_end);
`;
