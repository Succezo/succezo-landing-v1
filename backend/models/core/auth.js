module.exports = `
-- Users: Application user accounts
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  first_name    TEXT,
  last_name     TEXT,
  phone         TEXT,
  avatar_url    TEXT,
  role          TEXT DEFAULT 'user',
  is_active     INTEGER DEFAULT 1,
  is_verified   INTEGER DEFAULT 0,
  last_login    TEXT,
  preferences   TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- Auth: Authentication tokens and sessions
CREATE TABLE IF NOT EXISTS auth_tokens (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token         TEXT UNIQUE NOT NULL,
  type          TEXT DEFAULT 'refresh',
  expires_at    TEXT NOT NULL,
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_auth_tokens_user ON auth_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_tokens_token ON auth_tokens(token);

-- OAuth: OAuth provider links
CREATE TABLE IF NOT EXISTS oauth_accounts (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL,
  provider_user_id TEXT NOT NULL,
  access_token    TEXT,
  refresh_token   TEXT,
  expires_at      TEXT,
  scope           TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now')),
  UNIQUE(provider, provider_user_id)
);

-- Pages: Landing pages
CREATE TABLE IF NOT EXISTS pages (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  slug          TEXT UNIQUE NOT NULL,
  title         TEXT NOT NULL,
  description   TEXT,
  content       TEXT DEFAULT '{}',
  seo_data      TEXT DEFAULT '{}',
  status        TEXT DEFAULT 'draft',
  is_published  INTEGER DEFAULT 0,
  published_at  TEXT,
  author_id     INTEGER REFERENCES users(id),
  views         INTEGER DEFAULT 0,
  conversions   INTEGER DEFAULT 0,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_pages_slug ON pages(slug);
CREATE INDEX IF NOT EXISTS idx_pages_status ON pages(status);
CREATE INDEX IF NOT EXISTS idx_pages_author ON pages(author_id);

-- Forms: Form definitions
CREATE TABLE IF NOT EXISTS forms (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  description   TEXT,
  fields        TEXT NOT NULL DEFAULT '[]',
  settings      TEXT DEFAULT '{}',
  success_message TEXT DEFAULT 'Thank you!',
  redirect_url  TEXT,
  page_id       INTEGER REFERENCES pages(id) ON DELETE CASCADE,
  is_active     INTEGER DEFAULT 1,
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_forms_page ON forms(page_id);

-- Form Submissions: Individual form submission records
CREATE TABLE IF NOT EXISTS form_submissions (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  form_id       INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  data          TEXT NOT NULL DEFAULT '{}',
  ip_address    TEXT,
  user_agent    TEXT,
  referrer      TEXT,
  utm_source    TEXT,
  utm_medium    TEXT,
  utm_campaign  TEXT,
  page_id       INTEGER REFERENCES pages(id),
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_submissions_form ON form_submissions(form_id);
CREATE INDEX IF NOT EXISTS idx_submissions_page ON form_submissions(page_id);
CREATE INDEX IF NOT EXISTS idx_submissions_created ON form_submissions(created_at);

-- Bookings: Appointment/reservation bookings
CREATE TABLE IF NOT EXISTS bookings (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_code  TEXT UNIQUE NOT NULL,
  user_id       INTEGER REFERENCES users(id),
  name          TEXT NOT NULL,
  email         TEXT NOT NULL,
  phone         TEXT,
  service_id    INTEGER,
  service_name  TEXT,
  date          TEXT NOT NULL,
  start_time    TEXT NOT NULL,
  end_time      TEXT NOT NULL,
  timezone      TEXT DEFAULT 'UTC',
  status        TEXT DEFAULT 'confirmed',
  notes         TEXT,
  metadata      TEXT DEFAULT '{}',
  source        TEXT DEFAULT 'web',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(date);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_code ON bookings(booking_code);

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
