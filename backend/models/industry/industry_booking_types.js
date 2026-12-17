module.exports = `
-- Industry Booking Types: Industry-specific booking categories
CREATE TABLE IF NOT EXISTS industry_booking_types (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  industry      TEXT NOT NULL,
  name          TEXT NOT NULL,
  description   TEXT,
  duration      INTEGER NOT NULL,
  buffer_time   INTEGER DEFAULT 0,
  price         REAL DEFAULT 0,
  currency      TEXT DEFAULT 'USD',
  is_available  INTEGER DEFAULT 1,
  requires_approval INTEGER DEFAULT 0,
  max_participants INTEGER DEFAULT 1,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_industry_booking_types_industry ON industry_booking_types(industry);
CREATE INDEX IF NOT EXISTS idx_industry_booking_types_available ON industry_booking_types(is_available);
`;
