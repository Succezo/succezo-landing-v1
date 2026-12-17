module.exports = `
-- Form Submissions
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
`;
