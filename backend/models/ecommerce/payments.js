module.exports = `
-- Payments: Payment transactions
CREATE TABLE IF NOT EXISTS payments (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id        INTEGER REFERENCES orders(id),
  amount          REAL NOT NULL,
  currency        TEXT DEFAULT 'USD',
  method          TEXT NOT NULL,
  provider        TEXT NOT NULL,
  transaction_id  TEXT UNIQUE,
  status          TEXT DEFAULT 'pending',
  error           TEXT,
  metadata        TEXT DEFAULT '{}',
  refunded_at     TEXT,
  created_at      TEXT DEFAULT (datetime('now')),
  updated_at      TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_provider ON payments(provider);
CREATE INDEX IF NOT EXISTS idx_payments_transaction ON payments(transaction_id);

-- Payment Methods: Saved payment methods
CREATE TABLE IF NOT EXISTS payment_methods (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER REFERENCES users(id),
  type          TEXT NOT NULL,
  provider      TEXT NOT NULL,
  token         TEXT NOT NULL,
  last_four     TEXT,
  expiry_month  TEXT,
  expiry_year   TEXT,
  is_default    INTEGER DEFAULT 0,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_payment_methods_user ON payment_methods(user_id);

-- Refunds: Payment refunds
CREATE TABLE IF NOT EXISTS refunds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  payment_id    INTEGER REFERENCES payments(id),
  order_id      INTEGER REFERENCES orders(id),
  amount        REAL NOT NULL,
  reason        TEXT,
  status        TEXT DEFAULT 'pending',
  refund_id     TEXT,
  processed_at  TEXT,
  error         TEXT,
  metadata      TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_refunds_payment ON refunds(payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_order ON refunds(order_id);
`;
