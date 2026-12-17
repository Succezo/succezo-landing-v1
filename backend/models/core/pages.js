module.exports = `
-- Pages: Landing pages
CREATE TABLE IF NOT EXISTS pages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT UNIQUE NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT,
  content       TEXT DEFAULT '{}',
  seo_data      TEXT DEFAULT '{}',
  status        TEXT DEFAULT 'draft',
  is_published  INTEGER DEFAULT 0,
  published_at  TEXT,
  author_id     INTEGER REFERENCES users(id),
  views         INTEGER DEFAULT 0,
  conversions   INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pages_slug ON pages(slug);
CREATE INDEX IF NOT EXISTS idx_pages_status ON pages(status);
CREATE INDEX IF NOT EXISTS idx_pages_author ON pages(author_id);
`;
