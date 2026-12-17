module.exports = `
-- Heatmaps: Page heatmap data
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
`;
