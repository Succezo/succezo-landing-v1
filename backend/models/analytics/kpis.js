module.exports = `
-- KPIs: Key performance indicator definitions and values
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

-- KPI Values: Time-series KPI readings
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
