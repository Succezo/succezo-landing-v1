module.exports = `
-- Social Accounts: Connected social media accounts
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
`;
