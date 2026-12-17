module.exports = `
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
`;
