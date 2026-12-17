module.exports = `
-- Keywords: SEO keyword tracking
CREATE TABLE IF NOT EXISTS keywords (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  keyword       TEXT NOT NULL,
  page_id       INTEGER REFERENCES pages(id) ON DELETE CASCADE,
  search_volume INTEGER DEFAULT 0,
  difficulty    INTEGER DEFAULT 0,
  position      INTEGER,
  previous_position INTEGER,
  url           TEXT,
  clicks        INTEGER DEFAULT 0,
  impressions   INTEGER DEFAULT 0,
  ctr           REAL DEFAULT 0,
  last_checked  TEXT,
  target_position INTEGER,
  tags          TEXT DEFAULT '[]',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_keywords_page ON keywords(page_id);
CREATE INDEX IF NOT EXISTS idx_keywords_keyword ON keywords(keyword);
`;
