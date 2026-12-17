module.exports = `
-- Social Campaigns: Social media campaigns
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
`;
