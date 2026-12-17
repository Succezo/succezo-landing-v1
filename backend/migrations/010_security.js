module.exports = `
-- Migration 010: Security and compliance tables

-- Sessions
CREATE TABLE IF NOT EXISTS sessions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token         TEXT UNIQUE NOT NULL,
  ip_address    TEXT,
  user_agent    TEXT,
  expires_at    TEXT NOT NULL,
  is_revoked    INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);

-- Login Attempts
CREATE TABLE IF NOT EXISTS login_attempts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL,
  ip_address    TEXT,
  success       INTEGER DEFAULT 0,
  user_agent    TEXT,
  reason        TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_login_attempts_email ON login_attempts(email);
CREATE INDEX IF NOT EXISTS idx_login_attempts_ip ON login_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_login_attempts_created ON login_attempts(created_at);

-- Permissions
CREATE TABLE IF NOT EXISTS permissions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT UNIQUE NOT NULL,
  description   TEXT,
  resource      TEXT,
  action        TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Roles
CREATE TABLE IF NOT EXISTS roles (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT UNIQUE NOT NULL,
  description   TEXT,
  permissions   TEXT DEFAULT '[]',
  is_default    INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- User Roles (many-to-many)
CREATE TABLE IF NOT EXISTS user_roles (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id       INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  created_at    TEXT DEFAULT (datetime('now')),
  UNIQUE(user_id, role_id)
);

-- API Keys
CREATE TABLE IF NOT EXISTS api_keys (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  key_hash      TEXT NOT NULL,
  key_prefix    TEXT NOT NULL,
  scopes        TEXT DEFAULT '[]',
  last_used     TEXT,
  expires_at    TEXT,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_hash ON api_keys(key_hash);

-- Webhooks
CREATE TABLE IF NOT EXISTS webhooks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  service       TEXT NOT NULL,
  url           TEXT NOT NULL,
  events        TEXT DEFAULT '[]',
  secret        TEXT,
  is_active     INTEGER DEFAULT 1,
  last_triggered TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_webhooks_user ON webhooks(user_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_service ON webhooks(service);

-- Webhook Logs
CREATE TABLE IF NOT EXISTS webhook_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  webhook_id    INTEGER REFERENCES webhooks(id),
  event         TEXT NOT NULL,
  payload       TEXT,
  response_code INTEGER,
  response_body TEXT,
  error         TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_webhook_logs_webhook ON webhook_logs(webhook_id);

-- GDPR / Compliance - Data Subject Requests
CREATE TABLE IF NOT EXISTS data_requests (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  request_type  TEXT NOT NULL,
  status        TEXT DEFAULT 'pending',
  reason        TEXT,
  processed_at  TEXT,
  processed_by  INTEGER REFERENCES users(id),
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_data_requests_user ON data_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_data_requests_status ON data_requests(status);

-- Consent Records
CREATE TABLE IF NOT EXISTS consent_records (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  consent_type  TEXT NOT NULL,
  granted       INTEGER DEFAULT 0,
  ip_address    TEXT,
  user_agent    TEXT,
  evidence      TEXT DEFAULT '{}',
  granted_at    TEXT,
  revoked_at    TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_consent_records_user ON consent_records(user_id);
CREATE INDEX IF NOT EXISTS idx_consent_records_type ON consent_records(consent_type);

-- Encryption Keys (Metadata only — keys are in env)
CREATE TABLE IF NOT EXISTS encryption_metadata (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  key_name      TEXT UNIQUE NOT NULL,
  algorithm     TEXT NOT NULL,
  version       INTEGER DEFAULT 1,
  is_active     INTEGER DEFAULT 1,
  rotated_at    TEXT,
  created_at    TEXT DEFAULT (datetime('now'))
);

-- Backups
CREATE TABLE IF NOT EXISTS backups (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  filename      TEXT NOT NULL,
  size          INTEGER,
  type          TEXT DEFAULT 'full',
  status        TEXT DEFAULT 'pending',
  location      TEXT,
  created_by    INTEGER REFERENCES users(id),
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_backups_created ON backups(created_at);
CREATE INDEX IF NOT EXISTS idx_backups_status ON backups(status);
`;
