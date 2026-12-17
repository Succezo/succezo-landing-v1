module.exports = `
-- Backlinks: External backlink tracking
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
`;
