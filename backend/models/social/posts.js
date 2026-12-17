module.exports = `
-- Social Posts: Scheduled and published posts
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
`;
