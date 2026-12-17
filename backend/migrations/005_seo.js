module.exports = `
-- Migration 005: SEO tables

-- Meta Tags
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

-- Keywords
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

-- Sitemaps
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

-- Backlinks
CREATE TABLE IF NOT EXISTS backlinks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  source_url    TEXT NOT NULL,
  source_domain TEXT,
  target_url    TEXT NOT NULL,
  target_domain TEXT,
  anchor_text   TEXT,
  link_type     TEXT DEFAULT 'dofollow',
  is_active     INTEGER DEFAULT 1,
  authority     INTEGER DEFAULT 0,
  first_seen    TEXT DEFAULT (datetime('now')),
  last_seen     TEXT DEFAULT (datetime('now')),
  lost_at       TEXT,
  metadata      TEXT DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_backlinks_target ON backlinks(target_domain);
CREATE INDEX IF NOT EXISTS idx_backlinks_source ON backlinks(source_domain);
CREATE INDEX IF NOT EXISTS idx_backlinks_active ON backlinks(is_active);

-- SEO Audits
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
