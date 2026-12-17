module.exports = `
-- Communications: Email/SMS/push communication records
CREATE TABLE IF NOT EXISTS communications (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  channel       TEXT NOT NULL,
  recipient     TEXT NOT NULL,
  subject       TEXT,
  body          TEXT,
  status        TEXT DEFAULT 'pending',
  template_id   INTEGER,
  metadata      TEXT DEFAULT '{}',
  sent_at       TEXT,
  opened_at     TEXT,
  clicked_at    TEXT,
  error         TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_communications_channel ON communications(channel);
CREATE INDEX IF NOT EXISTS idx_communications_status ON communications(status);
CREATE INDEX IF NOT EXISTS idx_communications_recipient ON communications(recipient);
`;
