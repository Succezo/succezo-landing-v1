module.exports = `
-- Events: Generic analytics events (page views, clicks, custom)
CREATE TABLE IF NOT EXISTS events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type    TEXT NOT NULL,
  entity_type   TEXT,
  entity_id     INTEGER,
  user_id       INTEGER REFERENCES users(id),
  session_id    TEXT,
  ip_address    TEXT,
  user_agent    TEXT,
  url           TEXT,
  referrer      TEXT,
  country       TEXT,
  city          TEXT,
  device        TEXT,
  browser       TEXT,
  os           TEXT,
  properties    TEXT DEFAULT '{}',
  timestamp     TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
CREATE INDEX IF NOT EXISTS idx_events_entity ON events(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_id);
CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id);
CREATE INDEX IF NOT EXISTS idx_events_timestamp ON events(timestamp);
`;
