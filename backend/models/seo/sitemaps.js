module.exports = `
-- Sitemaps: XML sitemap records
CREATE TABLE IF NOT EXISTS sitemaps (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  page_id       INTEGER REFERENCES pages(id),
  url           TEXT NOT NULL,
  changefreq    TEXT DEFAULT 'weekly',
  priority      REAL DEFAULT 0.5,
  lastmod       TEXT DEFAULT (datetime('now')),
  is_indexed    INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sitemaps_url ON sitemaps(url);
CREATE INDEX IF NOT EXISTS idx_sitemaps_page ON sitemaps(page_id);
`;
