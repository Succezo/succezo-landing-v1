module.exports = `
-- Social Platforms: Available social platforms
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
`;
