module.exports = `
-- Tasks: CRM tasks
CREATE TABLE IF NOT EXISTS tasks (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  title         TEXT NOT NULL,
  description   TEXT,
  status        TEXT DEFAULT 'pending',
  priority      TEXT DEFAULT 'medium',
  type          TEXT DEFAULT 'task',
  due_date      TEXT,
  completed_at  TEXT,
  contact_id    INTEGER REFERENCES contacts(id),
  deal_id       INTEGER REFERENCES deals(id),
  assigned_to   INTEGER REFERENCES users(id),
  created_by    INTEGER REFERENCES users(id),
  tags          TEXT DEFAULT '[]',
  custom_fields TEXT DEFAULT '{}',
  created_at    TEXT DEFAULT (datetime('now')),
  updated_at    TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_due_date ON tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_tasks_contact ON tasks(contact_id);
`;
