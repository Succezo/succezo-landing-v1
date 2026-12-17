module.exports = `
-- Meta Tags: Per-page SEO meta tags
CREATE TABLE IF NOT EXISTS meta_tags (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  page_id       INTEGER REFERENCES pages(id) ON DELETE CASCADE,
  url_slug      TEXT,
  title         TEXT,
  description   TEXT,
  canonical_url TEXT,
  robots        TEXT DEFAULT 'index,follow',
  og_title      TEXT,
  og_description TEXT,
  og_image      TEXT,
  og_type       TEXT DEFAULT 'website',
  twitter_card  TEXT DEFAULT 'summary_large_image',
  twitter_title TEXT,
  twitter_description TEXT,
  twitter_image TEXT,
  schema_markup TEXT DEFAULT '{}',
  no_index      INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_meta_tags_page ON meta_tags(page_id);
CREATE INDEX IF NOT EXISTS idx_meta_tags_slug ON meta_tags(url_slug);
`;
