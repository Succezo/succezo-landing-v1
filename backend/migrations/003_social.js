module.exports = `
-- Migration 003: Social media tables

-- Social Platforms
CREATE TABLE IF NOT EXISTS social_platforms (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT UNIQUE NOT NULL,
  display_name  TEXT NOT NULL,
  icon          TEXT,
  api_config    TEXT DEFAULT '{}',
  is_active     INTEGER DEFAULT 1,
  supported_features TEXT DEFAULT '[]',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_social_platforms_active ON social_platforms(is_active);

-- Social Accounts
CREATE TABLE IF NOT EXISTS social_accounts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  platform_id   INTEGER NOT NULL REFERENCES social_platforms(id),
  account_name  TEXT NOT NULL,
  account_id    TEXT NOT NULL,
  access_token  TEXT,
  refresh_token TEXT,
  expires_at    TEXT,
  metadata      TEXT DEFAULT '{}',
  is_active     INTEGER DEFAULT 1,
  last_synced   TEXT,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now')),
  UNIQUE(platform_id, account_id)
);

CREATE INDEX IF NOT EXISTS idx_social_accounts_user ON social_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_platform ON social_accounts(platform_id);

-- Social Posts
CREATE TABLE IF NOT EXISTS social_posts (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER REFERENCES users(id),
  account_id      INTEGER REFERENCES social_accounts(id),
  campaign_id     INTEGER REFERENCES social_campaigns(id),
  content         TEXT NOT NULL,
  media_urls      TEXT DEFAULT '[]',
  platforms       TEXT DEFAULT '[]',
  status          TEXT DEFAULT 'draft',
  scheduled_at    TEXT,
  published_at    TEXT,
  publish_results TEXT DEFAULT '{}',
  error           TEXT,
  tags            TEXT DEFAULT '[]',
  metadata        TEXT DEFAULT '{}',
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_social_posts_user ON social_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_status ON social_posts(status);
CREATE INDEX IF NOT EXISTS idx_social_posts_scheduled ON social_posts(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_social_posts_campaign ON social_posts(campaign_id);

-- Social Campaigns
CREATE TABLE IF NOT EXISTS social_campaigns (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  name          TEXT NOT NULL,
  description   TEXT,
  goals         TEXT DEFAULT '[]',
  start_date    TEXT,
  end_date      TEXT,
  status        TEXT DEFAULT 'draft',
  budget        REAL DEFAULT 0,
  target_audience TEXT DEFAULT '{}',
  metrics       TEXT DEFAULT '{}',
  tags          TEXT DEFAULT '[]',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_social_campaigns_user ON social_campaigns(user_id);
CREATE INDEX IF NOT EXISTS idx_social_campaigns_status ON social_campaigns(status);

-- Social Analytics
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

-- Social Listening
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
