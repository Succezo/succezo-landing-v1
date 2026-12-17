module.exports = `
-- Social Analytics: Daily analytics aggregates per account
CREATE TABLE IF NOT EXISTS social_analytics (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id      INTEGER NOT NULL REFERENCES social_accounts(id) ON DELETE CASCADE,
  date            TEXT NOT NULL,
  followers       INTEGER DEFAULT 0,
  followers_gained INTEGER DEFAULT 0,
  posts           INTEGER DEFAULT 0,
  reach           INTEGER DEFAULT 0,
  impressions     INTEGER DEFAULT 0,
  engagements     INTEGER DEFAULT 0,
  clicks          INTEGER DEFAULT 0,
  shares          INTEGER DEFAULT 0,
  comments        INTEGER DEFAULT 0,
  likes           INTEGER DEFAULT 0,
  video_views     INTEGER DEFAULT 0,
  metadata        TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  UNIQUE(account_id, date)
);

CREATE INDEX IF NOT EXISTS idx_social_analytics_account ON social_analytics(account_id);
CREATE INDEX IF NOT EXISTS idx_social_analytics_date ON social_analytics(date);

-- Social Listening: Mentions and keywords tracked
CREATE TABLE IF NOT EXISTS social_listening (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  keyword       TEXT NOT NULL,
  platform_id   INTEGER REFERENCES social_platforms(id),
  post_id       TEXT,
  author        TEXT,
  content       TEXT NOT NULL,
  sentiment     TEXT,
  reach         INTEGER DEFAULT 0,
  engagement    INTEGER DEFAULT 0,
  url           TEXT,
  mentioned_at  TEXT NOT NULL,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_social_listening_keyword ON social_listening(keyword);
CREATE INDEX IF NOT EXISTS idx_social_listening_platform ON social_listening(platform_id);
CREATE INDEX IF NOT EXISTS idx_social_listening_mentioned ON social_listening(mentioned_at);
`;
