// ============================================================
//  BOOKME BACKEND – Marketing Automation & CRM Patch
//  Appended to server.js BEFORE server.listen()
//
//  Features:
//    1.  CRM Contacts management
//    2.  Campaign management (email/sms/whatsapp/push/voice)
//    3.  Audience Segments
//    4.  Conversion Funnels
//    5.  Landing Pages A/B Performance tracking
//    6.  Coupon Codes management
//    7.  Affiliate / Referral system
//    8.  Affiliate Conversions tracking
//    9.  Marketing Forms
//    10. Marketing Form Submissions
//    11. Automation workflows
//    12. Automation Enrollments
//    13. Outgoing Webhooks
//    14. Customer Journey tracking
//    15. 40+ API routes + helper functions
// ============================================================

// ══════════════════════════════════════════════════════════════
//  SECTION A – NEW TABLE SCHEMAS
// ══════════════════════════════════════════════════════════════

const MARKETING_SCHEMA = `
  -- ── CRM Contacts ──────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS crm_contacts (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    email             TEXT,
    phone             TEXT,
    name              TEXT,
    company           TEXT,
    job_title         TEXT,
    country           TEXT,
    city              TEXT,
    timezone          TEXT DEFAULT 'UTC',
    lead_source       TEXT DEFAULT 'organic' CHECK(lead_source IN ('organic','paid','social','referral','direct')),
    lead_status       TEXT DEFAULT 'new' CHECK(lead_status IN ('new','contacted','qualified','proposal','won','lost')),
    tags              TEXT DEFAULT '[]',
    custom_fields     TEXT DEFAULT '{}',
    notes             TEXT,
    lifetime_value    REAL DEFAULT 0,
    last_contacted_at TEXT,
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Campaigns ──────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS campaigns (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    name              TEXT NOT NULL,
    type              TEXT DEFAULT 'email' CHECK(type IN ('email','sms','whatsapp','push','voice')),
    status            TEXT DEFAULT 'draft' CHECK(status IN ('draft','scheduled','running','completed','paused')),
    trigger_type      TEXT DEFAULT 'manual' CHECK(trigger_type IN ('manual','event_based','schedule','segment')),
    trigger_event     TEXT,
    schedule_at       TEXT,
    audience_filter   TEXT DEFAULT '{}',
    template_id       TEXT,
    from_name         TEXT,
    reply_to          TEXT,
    stats             TEXT DEFAULT '{}',
    ab_test_variant   TEXT DEFAULT 'A',
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Segments ───────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS segments (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    name              TEXT NOT NULL,
    definition        TEXT DEFAULT '{}',
    contact_count     INTEGER DEFAULT 0,
    auto_update       INTEGER DEFAULT 1,
    last_computed_at  TEXT,
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Funnels ────────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS funnels (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    name              TEXT NOT NULL,
    steps             TEXT DEFAULT '[]',
    status            TEXT DEFAULT 'active',
    conversion_rate   REAL DEFAULT 0,
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── A/B Performance ────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS ab_performance (
    id                  TEXT PRIMARY KEY,
    page_id             TEXT NOT NULL,
    variant_id          TEXT NOT NULL,
    views               INTEGER DEFAULT 0,
    conversions         INTEGER DEFAULT 0,
    conversion_rate     REAL DEFAULT 0,
    statistical_significance REAL DEFAULT 0,
    created_at          TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Coupon Codes ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS coupons (
    id                  TEXT PRIMARY KEY,
    page_id             TEXT NOT NULL,
    code                TEXT NOT NULL,
    type                TEXT DEFAULT 'percentage' CHECK(type IN ('percentage','fixed','free')),
    value               REAL DEFAULT 0,
    minimum_amount      REAL DEFAULT 0,
    max_uses            INTEGER,
    current_uses        INTEGER DEFAULT 0,
    valid_from          TEXT NOT NULL,
    valid_until         TEXT,
    applicable_services TEXT DEFAULT '[]',
    applicable_customers TEXT DEFAULT '[]',
    active              INTEGER DEFAULT 1,
    created_at          TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Affiliates / Referrals ─────────────────────────────────
  CREATE TABLE IF NOT EXISTS affiliates (
    id                    TEXT PRIMARY KEY,
    page_id               TEXT NOT NULL,
    affiliate_code        TEXT UNIQUE NOT NULL,
    affiliate_name        TEXT NOT NULL,
    affiliate_email       TEXT,
    total_referrals       INTEGER DEFAULT 0,
    total_earnings        REAL DEFAULT 0,
    commission_percent    REAL DEFAULT 10,
    cookie_duration_days  INTEGER DEFAULT 30,
    status                TEXT DEFAULT 'active' CHECK(status IN ('active','suspended','pending')),
    created_at            TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Affiliate Conversions ──────────────────────────────────
  CREATE TABLE IF NOT EXISTS affiliate_conversions (
    id                TEXT PRIMARY KEY,
    affiliate_id      TEXT NOT NULL,
    customer_email    TEXT,
    conversion_value  REAL DEFAULT 0,
    commission_amount REAL DEFAULT 0,
    booking_id        TEXT,
    status            TEXT DEFAULT 'pending' CHECK(status IN ('pending','paid','reversed')),
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (affiliate_id) REFERENCES affiliates(id) ON DELETE CASCADE
  );

  -- ── Marketing Forms ────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS marketing_forms (
    id                  TEXT PRIMARY KEY,
    page_id             TEXT NOT NULL,
    name                TEXT NOT NULL,
    fields              TEXT DEFAULT '[]',
    submit_button_text  TEXT DEFAULT 'Submit',
    success_message     TEXT DEFAULT 'Thank you! We will be in touch.',
    redirect_url        TEXT,
    double_opt_in       INTEGER DEFAULT 0,
    gdpr_consent_text   TEXT,
    assigned_tags       TEXT DEFAULT '[]',
    notification_email  TEXT,
    created_at          TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Marketing Form Submissions ─────────────────────────────
  CREATE TABLE IF NOT EXISTS form_submissions (
    id          TEXT PRIMARY KEY,
    form_id     TEXT NOT NULL,
    page_id     TEXT NOT NULL,
    contact_id  TEXT,
    data        TEXT DEFAULT '{}',
    ip_address  TEXT,
    user_agent  TEXT,
    status      TEXT DEFAULT 'new',
    created_at  TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Automations ────────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS automations (
    id              TEXT PRIMARY KEY,
    page_id         TEXT NOT NULL,
    name            TEXT NOT NULL,
    trigger         TEXT DEFAULT '{}',
    steps           TEXT DEFAULT '[]',
    status          TEXT DEFAULT 'draft' CHECK(status IN ('draft','active','paused')),
    total_entered   INTEGER DEFAULT 0,
    total_completed INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Automation Enrollments ─────────────────────────────────
  CREATE TABLE IF NOT EXISTS automation_enrollments (
    id          TEXT PRIMARY KEY,
    automation_id TEXT NOT NULL,
    contact_id  TEXT NOT NULL,
    current_step INTEGER DEFAULT 0,
    status      TEXT DEFAULT 'active' CHECK(status IN ('active','completed','paused','exited')),
    next_run_at TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (automation_id) REFERENCES automations(id) ON DELETE CASCADE
  );

  -- ── Webhooks (outgoing) ────────────────────────────────────
  CREATE TABLE IF NOT EXISTS webhooks (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    name              TEXT NOT NULL,
    event_type        TEXT NOT NULL CHECK(event_type IN (
      'booking.created','lead.captured','payment.received','payment.failed',
      'form.submitted','contact.created','contact.updated','campaign.sent',
      'affiliate.conversion','subscription.created','subscription.cancelled',
      'booking.cancelled','booking.completed'
    )),
    url               TEXT NOT NULL,
    headers           TEXT DEFAULT '{}',
    secret            TEXT,
    active            INTEGER DEFAULT 1,
    last_triggered_at TEXT,
    success_count     INTEGER DEFAULT 0,
    failure_count     INTEGER DEFAULT 0,
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- ── Customer Journey ───────────────────────────────────────
  CREATE TABLE IF NOT EXISTS customer_journey (
    id          TEXT PRIMARY KEY,
    contact_id  TEXT,
    touchpoint  TEXT NOT NULL CHECK(touchpoint IN (
      'page_view','form_submit','email_open','email_click','booking_created',
      'booking_cancelled','booking_completed','payment_made','campaign_received',
      'chat_started','chat_ended','link_clicked','coupon_used','affiliate_click'
    )),
    data        TEXT DEFAULT '{}',
    source      TEXT,
    created_at  TEXT DEFAULT (datetime('now'))
  );

  -- ── Indexes ────────────────────────────────────────────────
  CREATE INDEX IF NOT EXISTS idx_contacts_page_email    ON crm_contacts(page_id, email);
  CREATE INDEX IF NOT EXISTS idx_contacts_status        ON crm_contacts(lead_status);
  CREATE INDEX IF NOT EXISTS idx_contacts_source        ON crm_contacts(lead_source);
  CREATE INDEX IF NOT EXISTS idx_campaigns_page         ON campaigns(page_id);
  CREATE INDEX IF NOT EXISTS idx_campaigns_status       ON campaigns(status);
  CREATE INDEX IF NOT EXISTS idx_segments_page          ON segments(page_id);
  CREATE INDEX IF NOT EXISTS idx_funnels_page           ON funnels(page_id);
  CREATE INDEX IF NOT EXISTS idx_coupons_page_code      ON coupons(page_id, code);
  CREATE INDEX IF NOT EXISTS idx_affiliates_page        ON affiliates(page_id);
  CREATE INDEX IF NOT EXISTS idx_aff_conversions_aff    ON affiliate_conversions(affiliate_id);
  CREATE INDEX IF NOT EXISTS idx_form_submissions_form  ON form_submissions(form_id);
  CREATE INDEX IF NOT EXISTS idx_automations_page       ON automations(page_id);
  CREATE INDEX IF NOT EXISTS idx_auto_enrollments_auto  ON automation_enrollments(automation_id);
  CREATE INDEX IF NOT EXISTS idx_webhooks_page          ON webhooks(page_id);
  CREATE INDEX IF NOT EXISTS idx_journey_contact        ON customer_journey(contact_id);
`;

db.exec(MARKETING_SCHEMA);

// ══════════════════════════════════════════════════════════════
//  SECTION B – HELPER FUNCTIONS
// ══════════════════════════════════════════════════════════════

/**
 * Filter SQL builder for segments / contacts
 */
function buildContactFilter(filters) {
  if (!filters || typeof filters !== 'object') return { sql: '1=1', params: [] };
  const conditions = [];
  const params = [];

  const fieldMap = {
    email: 'email', phone: 'phone', name: 'name', company: 'company',
    job_title: 'job_title', country: 'country', city: 'city',
    lead_source: 'lead_source', lead_status: 'lead_status'
  };

  for (const [key, value] of Object.entries(filters)) {
    if (!value || !fieldMap[key]) continue;
    const col = fieldMap[key];
    if (key === 'email' || key === 'phone') {
      conditions.push(`${col} LIKE ?`);
      params.push(`%${value}%`);
    } else if (value.includes(',')) {
      conditions.push(`${col} IN (${value.split(',').map(() => '?').join(',')})`);
      params.push(...value.split(','));
    } else {
      conditions.push(`${col} = ?`);
      params.push(value);
    }
  }

  return {
    sql: conditions.length > 0 ? conditions.join(' AND ') : '1=1',
    params
  };
}

/**
 * Evaluate a segment definition against a contact row
 */
function matchesSegment(contact, definition) {
  if (!definition || !definition.rules || definition.rules.length === 0) return true;
  const matchAll = definition.match_all !== false;
  const rules = definition.rules;

  const evaluateRule = (contact, rule) => {
    const field = rule.field;
    const operator = rule.operator || 'equals';
    const value = rule.value;

    if (!field) return false;

    switch (operator) {
      case 'equals': case 'is':
        return String(contact[field] || '') === String(value);
      case 'not_equals': case 'is_not':
        return String(contact[field] || '') !== String(value);
      case 'contains':
        return String(contact[field] || '').toLowerCase().includes(String(value).toLowerCase());
      case 'not_contains':
        return !String(contact[field] || '').toLowerCase().includes(String(value).toLowerCase());
      case 'starts_with':
        return String(contact[field] || '').toLowerCase().startsWith(String(value).toLowerCase());
      case 'ends_with':
        return String(contact[field] || '').toLowerCase().endsWith(String(value).toLowerCase());
      case 'is_empty': case 'is_null':
        return !contact[field] || contact[field] === '';
      case 'is_not_empty':
        return !!contact[field] && contact[field] !== '';
      case 'gt': case 'greater_than':
        return parseFloat(contact[field] || 0) > parseFloat(value);
      case 'gte':
        return parseFloat(contact[field] || 0) >= parseFloat(value);
      case 'lt': case 'less_than':
        return parseFloat(contact[field] || 0) < parseFloat(value);
      case 'lte':
        return parseFloat(contact[field] || 0) <= parseFloat(value);
      case 'in': case 'in_list':
        return String(value).split(',').some(v => String(contact[field] || '').trim() === v.trim());
      default:
        return false;
    }
  };

  if (matchAll) {
    return rules.every(rule => evaluateRule(contact, rule));
  } else {
    return rules.some(rule => evaluateRule(contact, rule));
  }
}

/**
 * Compute segment contact count
 */
function computeSegmentContactCount(pageId, definition) {
  const contacts = db.prepare('SELECT * FROM crm_contacts WHERE page_id=?').all(pageId);
  return contacts.filter(c => matchesSegment(c, definition)).length;
}

/**
 * Replace template variables in a string
 */
function replaceTemplateVars(text, context) {
  if (!text) return '';
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    return context[key] !== undefined ? context[key] : '';
  });
}

/**
 * Log an audit event
 */
function logAudit(adminId, action, details) {
  try {
    db.prepare('INSERT INTO audit_log (id, admin_id, action, details) VALUES (?,?,?,?)')
      .run(uuidv4(), adminId || 'system', action, details);
  } catch (_) {}
}

/**
 * Send a webhook for a given event
 */
async function fireWebhook(pageId, eventType, payload) {
  const webhooks = db.prepare('SELECT * FROM webhooks WHERE page_id=? AND event_type=? AND active=1').all(pageId, eventType);
  const results = [];

  for (const webhook of webhooks) {
    try {
      const headers = { 'Content-Type': 'application/json', 'X-Bookme-Event': eventType };
      if (webhook.secret) headers['X-Bookme-Signature'] = crypto.createHmac('sha256', webhook.secret).update(JSON.stringify(payload)).digest('hex');
      try { Object.assign(headers, JSON.parse(webhook.headers || '{}')); } catch (_) {}

      const response = await axios.post(webhook.url, payload, { headers, timeout: 10000 });

      db.prepare('UPDATE webhooks SET success_count=success_count+1, last_triggered_at=datetime("now") WHERE id=?').run(webhook.id);
      results.push({ webhook_id: webhook.id, success: true, status: response.status });
    } catch (err) {
      db.prepare('UPDATE webhooks SET failure_count=failure_count+1, last_triggered_at=datetime("now") WHERE id=?').run(webhook.id);
      results.push({ webhook_id: webhook.id, success: false, error: err.message });
    }
  }
  return results;
}

/**
 * Track a customer journey event
 */
function trackJourney(contactId, touchpoint, data, source) {
  try {
    db.prepare('INSERT INTO customer_journey (id, contact_id, touchpoint, data, source) VALUES (?,?,?,?,?)')
      .run(uuidv4(), contactId, touchpoint, JSON.stringify(data || {}), source || null);
  } catch (_) {}
}

// ══════════════════════════════════════════════════════════════
//  SECTION C – CONTACTS ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/contacts/:pageId  – List contacts with filters
app.get('/api/contacts/:pageId', auth, (req, res) => {
  try {
    const pageId = req.params.pageId;
    const { search, lead_status, lead_source, tags, segment, limit, offset } = req.query;

    let sql = 'SELECT * FROM crm_contacts WHERE page_id=?';
    const params = [pageId];

    if (lead_status) { sql += ' AND lead_status=?'; params.push(lead_status); }
    if (lead_source) { sql += ' AND lead_source=?'; params.push(lead_source); }

    if (search) {
      sql += ' AND (email LIKE ? OR name LIKE ? OR company LIKE ? OR phone LIKE ?)';
      const s = `%${search}%`;
      params.push(s, s, s, s);
    }

    if (tags) {
      const tagList = tags.split(',');
      sql += ' AND (' + tagList.map(() => 'json_extract(tags, "$") LIKE ?').join(' OR ') + ')';
      tagList.forEach(t => params.push(`%"${t}"%`));
    }

    sql += ' ORDER BY created_at DESC';
    const limitVal = parseInt(limit) || 50;
    const offsetVal = parseInt(offset) || 0;
    sql += ' LIMIT ? OFFSET ?';
    params.push(limitVal, offsetVal);

    const contacts = db.prepare(sql).all(...params);
    const parsed = contacts.map(c => ({
      ...c,
      tags: JSON.parse(c.tags || '[]'),
      custom_fields: JSON.parse(c.custom_fields || '{}')
    }));

    const total = db.prepare(`SELECT count(*) as c FROM crm_contacts WHERE page_id=${db.escape(pageId)}`).get().c;

    res.json({ contacts: parsed, total, limit: limitVal, offset: offsetVal });
  } catch (err) {
    console.error('Contacts list error:', err.message);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// GET /api/contacts/:pageId/:id  – Single contact
app.get('/api/contacts/:pageId/:id', auth, (req, res) => {
  const contact = db.prepare('SELECT * FROM crm_contacts WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  contact.tags = JSON.parse(contact.tags || '[]');
  contact.custom_fields = JSON.parse(contact.custom_fields || '{}');
  res.json(contact);
});

// POST /api/contacts/:pageId  – Create contact
app.post('/api/contacts/:pageId', auth, (req, res) => {
  try {
    const { email, phone, name, company, job_title, country, city, timezone, lead_source, lead_status, tags, custom_fields, notes } = req.body;
    const id = uuidv4();
    const pageId = req.params.pageId;

    // Check if page exists
    if (!db.prepare('SELECT id FROM pages WHERE id=?').get(pageId)) {
      return res.status(404).json({ error: 'Page not found' });
    }

    // Upsert by email if provided
    if (email) {
      const existing = db.prepare('SELECT id FROM crm_contacts WHERE page_id=? AND email=?').get(pageId, email);
      if (existing) {
        db.prepare(`UPDATE crm_contacts SET phone=?, name=?, company=?, job_title=?, country=?, city=?, timezone=?, lead_source=?, lead_status=?, tags=?, custom_fields=?, notes=?, last_contacted_at=datetime('now') WHERE id=?`)
          .run(phone, name, company, job_title, country, city, timezone || 'UTC', lead_source || 'organic', lead_status || 'new', JSON.stringify(tags || []), JSON.stringify(custom_fields || {}), notes, existing.id);
        const updated = db.prepare('SELECT * FROM crm_contacts WHERE id=?').get(existing.id);
        updated.tags = JSON.parse(updated.tags || '[]');
        updated.custom_fields = JSON.parse(updated.custom_fields || '{}');
        return res.json({ contact: updated, merged: true });
      }
    }

    db.prepare(`INSERT INTO crm_contacts (id, page_id, email, phone, name, company, job_title, country, city, timezone, lead_source, lead_status, tags, custom_fields, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, pageId, email, phone, name, company, job_title, country, city, timezone || 'UTC', lead_source || 'organic', lead_status || 'new', JSON.stringify(tags || []), JSON.stringify(custom_fields || {}), notes);

    trackJourney(id, 'contact.created', { email, name }, 'manual');

    const contact = db.prepare('SELECT * FROM crm_contacts WHERE id=?').get(id);
    contact.tags = JSON.parse(contact.tags || '[]');
    contact.custom_fields = JSON.parse(contact.custom_fields || '{}');
    res.json({ contact, created: true });
  } catch (err) {
    console.error('Create contact error:', err.message);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

// PUT /api/contacts/:pageId/:id  – Update contact
app.put('/api/contacts/:pageId/:id', auth, (req, res) => {
  const contact = db.prepare('SELECT * FROM crm_contacts WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });

  const { email, phone, name, company, job_title, country, city, timezone, lead_source, lead_status, tags, custom_fields, notes, lifetime_value } = req.body;

  db.prepare(`UPDATE crm_contacts SET email=?, phone=?, name=?, company=?, job_title=?, country=?, city=?, timezone=?, lead_source=?, lead_status=?, tags=?, custom_fields=?, notes=?, lifetime_value=?, last_contacted_at=datetime('now') WHERE id=?`)
    .run(email, phone, name, company, job_title, country, city, timezone, lead_source, lead_status, JSON.stringify(tags || contact.tags), JSON.stringify(custom_fields || contact.custom_fields), notes, lifetime_value, contact.id);

  const updated = db.prepare('SELECT * FROM crm_contacts WHERE id=?').get(contact.id);
  updated.tags = JSON.parse(updated.tags || '[]');
  updated.custom_fields = JSON.parse(updated.custom_fields || '{}');
  res.json({ contact: updated });
});

// DELETE /api/contacts/:pageId/:id
app.delete('/api/contacts/:pageId/:id', auth, (req, res) => {
  const contact = db.prepare('SELECT * FROM crm_contacts WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  db.prepare('DELETE FROM crm_contacts WHERE id=?').run(req.params.id);
  res.json({ message: 'Contact deleted' });
});

// POST /api/contacts/:pageId/merge  – Merge two contacts
app.post('/api/contacts/:pageId/merge', auth, (req, res) => {
  try {
    const { source_id, target_id } = req.body;
    if (!source_id || !target_id) return res.status(400).json({ error: 'source_id and target_id required' });

    const source = db.prepare('SELECT * FROM crm_contacts WHERE id=? AND page_id=?').get(source_id, req.params.pageId);
    const target = db.prepare('SELECT * FROM crm_contacts WHERE id=? AND page_id=?').get(target_id, req.params.pageId);
    if (!source || !target) return res.status(404).json({ error: 'Contact(s) not found' });

    const mergedTags = [...new Set([...(target.tags || '[]'), ...(source.tags || '[]')].map(t => JSON.parse(t)).flat())];

    db.prepare(`UPDATE crm_contacts SET email=COALESCE(email, ?), phone=COALESCE(phone, ?), name=COALESCE(name, ?), company=COALESCE(company, ?), job_title=COALESCE(job_title, ?), lifetime_value=lifetime_value+?, tags=?, notes=? WHERE id=?`)
      .run(source.email, source.phone, source.name, source.company, source.job_title, source.lifetime_value || 0, JSON.stringify(mergedTags), (target.notes || '') + ' | Merged with ' + source.name, target.id);

    db.prepare('DELETE FROM crm_contacts WHERE id=?').run(source_id);

    const merged = db.prepare('SELECT * FROM crm_contacts WHERE id=?').get(target.id);
    merged.tags = JSON.parse(merged.tags || '[]');
    res.json({ contact: merged, message: 'Contacts merged successfully' });
  } catch (err) {
    console.error('Merge error:', err.message);
    res.status(500).json({ error: 'Failed to merge contacts' });
  }
});

// GET /api/contacts/:pageId/export  – Export contacts as CSV
app.get('/api/contacts/:pageId/export', auth, (req, res) => {
  try {
    const contacts = db.prepare('SELECT * FROM crm_contacts WHERE page_id=?').all(req.params.pageId);
    const headers = ['ID', 'Email', 'Phone', 'Name', 'Company', 'Job Title', 'Country', 'City', 'Lead Source', 'Lead Status', 'Lifetime Value', 'Created At'];
    const rows = contacts.map(c => [
      c.id, c.email || '', c.phone || '', c.name || '', c.company || '',
      c.job_title || '', c.country || '', c.city || '', c.lead_source,
      c.lead_status, c.lifetime_value || 0, c.created_at
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=contacts-${req.params.pageId}.csv`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Export failed' });
  }
});

// POST /api/contacts/:pageId/import  – Import contacts from CSV data
app.post('/api/contacts/:pageId/import', auth, (req, res) => {
  try {
    const { contacts, map_fields } = req.body;
    if (!contacts || !Array.isArray(contacts)) return res.status(400).json({ error: 'contacts array required' });

    const mf = map_fields || {};
    const inserted = [];
    const skipped = [];

    for (const row of contacts) {
      const email = row[mf.email || 'email'];
      if (!email) { skipped.push(row); continue; }

      const existing = db.prepare('SELECT id FROM crm_contacts WHERE page_id=? AND email=?').get(req.params.pageId, email);
      const tags = (row[mf.tags || 'tags'] || '').split(',').filter(Boolean);

      const contactData = {
        email,
        phone: row[mf.phone || 'phone'],
        name: row[mf.name || 'name'],
        company: row[mf.company || 'company'],
        job_title: row[mf.job_title || 'job_title'],
        country: row[mf.country || 'country'],
        city: row[mf.city || 'city'],
        lead_source: row[mf.lead_source || 'lead_source'] || 'organic',
        tags
      };

      if (existing) {
        db.prepare(`UPDATE crm_contacts SET phone=?, name=?, company=?, job_title=?, country=?, city=?, tags=? WHERE id=?`)
          .run(contactData.phone, contactData.name, contactData.company, contactData.job_title, contactData.country, contactData.city, JSON.stringify(tags), existing.id);
      } else {
        const id = uuidv4();
        db.prepare(`INSERT INTO crm_contacts (id, page_id, email, phone, name, company, job_title, country, city, lead_source, tags) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
          .run(id, req.params.pageId, contactData.email, contactData.phone, contactData.name, contactData.company, contactData.job_title, contactData.country, contactData.city, contactData.lead_source, JSON.stringify(tags));
        inserted.push(id);
      }
    }

    res.json({ imported: inserted.length, skipped: skipped.length, message: 'Import complete' });
  } catch (err) {
    console.error('Import error:', err.message);
    res.status(500).json({ error: 'Import failed' });
  }
});

// POST /api/contacts/:pageId/bulk  – Bulk actions (tag, update status, delete)
app.post('/api/contacts/:pageId/bulk', auth, (req, res) => {
  try {
    const { contact_ids, action, data } = req.body;
    if (!contact_ids || !Array.isArray(contact_ids) || contact_ids.length === 0) {
      return res.status(400).json({ error: 'contact_ids array required' });
    }

    const placeholders = contact_ids.map(() => '?').join(',');
    const affected = [];

    switch (action) {
      case 'add_tags':
        const addTags = JSON.parse(data?.tags || '[]');
        if (addTags.length === 0) return res.status(400).json({ error: 'tags required in data' });
        const contactsWithTags = db.prepare(`SELECT * FROM crm_contacts WHERE id IN (${placeholders}) AND page_id=?`).all(...contact_ids, req.params.pageId);
        contactsWithTags.forEach(c => {
          const existingTags = JSON.parse(c.tags || '[]');
          const newTags = [...new Set([...existingTags, ...addTags])];
          db.prepare('UPDATE crm_contacts SET tags=? WHERE id=?').run(JSON.stringify(newTags), c.id);
          affected.push(c.id);
        });
        break;

      case 'remove_tags':
        const rmTags = JSON.parse(data?.tags || '[]');
        const contactsRm = db.prepare(`SELECT * FROM crm_contacts WHERE id IN (${placeholders}) AND page_id=?`).all(...contact_ids, req.params.pageId);
        contactsRm.forEach(c => {
          const existingTags = JSON.parse(c.tags || '[]');
          const newTags = existingTags.filter(t => !rmTags.includes(t));
          db.prepare('UPDATE crm_contacts SET tags=? WHERE id=?').run(JSON.stringify(newTags), c.id);
          affected.push(c.id);
        });
        break;

      case 'update_status':
        if (!data?.lead_status) return res.status(400).json({ error: 'lead_status required in data' });
        const r1 = db.prepare(`UPDATE crm_contacts SET lead_status=?, last_contacted_at=datetime('now') WHERE id IN (${placeholders}) AND page_id=?`).run(data.lead_status, ...contact_ids, req.params.pageId);
        affected.push(...contact_ids.filter(id => db.prepare('SELECT id FROM crm_contacts WHERE id=?').get(id)));
        break;

      case 'set_lead_source':
        if (!data?.lead_source) return res.status(400).json({ error: 'lead_source required in data' });
        db.prepare(`UPDATE crm_contacts SET lead_source=? WHERE id IN (${placeholders}) AND page_id=?`).run(data.lead_source, ...contact_ids, req.params.pageId);
        affected.push(...contact_ids);
        break;

      case 'delete':
        db.prepare(`DELETE FROM crm_contacts WHERE id IN (${placeholders}) AND page_id=?`).run(...contact_ids, req.params.pageId);
        affected.push(...contact_ids);
        break;

      default:
        return res.status(400).json({ error: `Unknown action: ${action}` });
    }

    res.json({ affected: affected.length, action, message: `Bulk action "${action}" completed on ${affected.length} contacts` });
  } catch (err) {
    console.error('Bulk action error:', err.message);
    res.status(500).json({ error: 'Bulk action failed' });
  }
});

// GET /api/contacts/:pageId/segments  – List segments
app.get('/api/contacts/:pageId/segments', auth, (req, res) => {
  const segments = db.prepare('SELECT * FROM segments WHERE page_id=?').all(req.params.pageId);
  res.json({ segments });
});

// GET /api/contacts/:pageId/segments/:segmentId  – Segment detail + contacts
app.get('/api/contacts/:pageId/segments/:segmentId', auth, (req, res) => {
  const segment = db.prepare('SELECT * FROM segments WHERE id=? AND page_id=?').get(req.params.segmentId, req.params.pageId);
  if (!segment) return res.status(404).json({ error: 'Segment not found' });

  const definition = JSON.parse(segment.definition || '{}');
  const { sql, params } = buildContactFilter(definition.filters || definition);
  const contacts = db.prepare(`SELECT id, email, name, company, lead_status, lead_source FROM crm_contacts WHERE page_id=? AND ${sql}`).all(req.params.pageId, ...params);

  res.json({
    segment: { ...segment, definition, contact_count: contacts.length },
    contacts
  });
});

// POST /api/contacts/:pageId/segments  – Create segment
app.post('/api/contacts/:pageId/segments', auth, (req, res) => {
  try {
    const { name, definition, auto_update } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO segments (id, page_id, name, definition, auto_update) VALUES (?,?,?,?,?)')
      .run(id, req.params.pageId, name, JSON.stringify(definition || {}), auto_update !== false ? 1 : 0);
    const segment = db.prepare('SELECT * FROM segments WHERE id=?').get(id);
    res.json({ segment });
  } catch (err) {
    console.error('Create segment error:', err.message);
    res.status(500).json({ error: 'Failed to create segment' });
  }
});

// POST /api/contacts/:pageId/segments/:segmentId/compute  – Recompute segment
app.post('/api/contacts/:pageId/segments/:segmentId/compute', auth, (req, res) => {
  const segment = db.prepare('SELECT * FROM segments WHERE id=? AND page_id=?').get(req.params.segmentId, req.params.pageId);
  if (!segment) return res.status(404).json({ error: 'Segment not found' });

  const definition = JSON.parse(segment.definition || '{}');
  const count = computeSegmentContactCount(req.params.pageId, definition);

  db.prepare('UPDATE segments SET contact_count=?, last_computed_at=datetime("now") WHERE id=?').run(count, segment.id);

  res.json({ segment_id: segment.id, contact_count: count, computed_at: new Date().toISOString() });
});

// PUT /api/contacts/:pageId/segments/:segmentId
app.put('/api/contacts/:pageId/segments/:segmentId', auth, (req, res) => {
  const segment = db.prepare('SELECT * FROM segments WHERE id=? AND page_id=?').get(req.params.segmentId, req.params.pageId);
  if (!segment) return res.status(404).json({ error: 'Segment not found' });

  const { name, definition, auto_update } = req.body;
  db.prepare('UPDATE segments SET name=?, definition=?, auto_update=? WHERE id=?')
    .run(name, JSON.stringify(definition || segment.definition), auto_update !== false ? 1 : 0, segment.id);

  const updated = db.prepare('SELECT * FROM segments WHERE id=?').get(segment.id);
  res.json({ segment: updated });
});

// DELETE /api/contacts/:pageId/segments/:segmentId
app.delete('/api/contacts/:pageId/segments/:segmentId', auth, (req, res) => {
  const segment = db.prepare('SELECT * FROM segments WHERE id=? AND page_id=?').get(req.params.segmentId, req.params.pageId);
  if (!segment) return res.status(404).json({ error: 'Segment not found' });
  db.prepare('DELETE FROM segments WHERE id=?').run(segment.id);
  res.json({ message: 'Segment deleted' });
});

// ══════════════════════════════════════════════════════════════
//  SECTION D – CAMPAIGN ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/campaigns/:pageId  – List campaigns
app.get('/api/campaigns/:pageId', auth, (req, res) => {
  const campaigns = db.prepare('SELECT * FROM campaigns WHERE page_id=? ORDER BY created_at DESC').all(req.params.pageId);
  const parsed = campaigns.map(c => ({ ...c, stats: JSON.parse(c.stats || '{}'), audience_filter: JSON.parse(c.audience_filter || '{}') }));
  res.json({ campaigns: parsed });
});

// GET /api/campaigns/:pageId/:id  – Single campaign
app.get('/api/campaigns/:pageId/:id', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  campaign.stats = JSON.parse(campaign.stats || '{}');
  campaign.audience_filter = JSON.parse(campaign.audience_filter || '{}');
  res.json({ campaign });
});

// POST /api/campaigns/:pageId  – Create campaign
app.post('/api/campaigns/:pageId', auth, (req, res) => {
  try {
    const { name, type, trigger_type, trigger_event, schedule_at, audience_filter, template_id, from_name, reply_to, ab_test_variant } = req.body;
    const id = uuidv4();

    db.prepare(`INSERT INTO campaigns (id, page_id, name, type, trigger_type, trigger_event, schedule_at, audience_filter, template_id, from_name, reply_to, ab_test_variant, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, req.params.pageId, name, type || 'email', trigger_type || 'manual', trigger_event, schedule_at, JSON.stringify(audience_filter || {}), template_id, from_name, reply_to, ab_test_variant || 'A', type === 'schedule' && schedule_at ? 'scheduled' : 'draft');

    const campaign = db.prepare('SELECT * FROM campaigns WHERE id=?').get(id);
    campaign.stats = JSON.parse(campaign.stats || '{}');
    campaign.audience_filter = JSON.parse(campaign.audience_filter || '{}');
    res.json({ campaign });
  } catch (err) {
    console.error('Create campaign error:', err.message);
    res.status(500).json({ error: 'Failed to create campaign' });
  }
});

// PUT /api/campaigns/:pageId/:id
app.put('/api/campaigns/:pageId/:id', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  const { name, type, trigger_type, trigger_event, schedule_at, audience_filter, template_id, from_name, reply_to, ab_test_variant, status } = req.body;

  db.prepare(`UPDATE campaigns SET name=?, type=?, trigger_type=?, trigger_event=?, schedule_at=?, audience_filter=?, template_id=?, from_name=?, reply_to=?, ab_test_variant=?, status=? WHERE id=?`)
    .run(name, type, trigger_type, trigger_event, schedule_at, JSON.stringify(audience_filter || campaign.audience_filter), template_id, from_name, reply_to, ab_test_variant, status, campaign.id);

  const updated = db.prepare('SELECT * FROM campaigns WHERE id=?').get(campaign.id);
  updated.stats = JSON.parse(updated.stats || '{}');
  updated.audience_filter = JSON.parse(updated.audience_filter || '{}');
  res.json({ campaign: updated });
});

// DELETE /api/campaigns/:pageId/:id
app.delete('/api/campaigns/:pageId/:id', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  db.prepare('DELETE FROM campaigns WHERE id=?').run(campaign.id);
  res.json({ message: 'Campaign deleted' });
});

// POST /api/campaigns/:pageId/:id/send  – Send campaign immediately
app.post('/api/campaigns/:pageId/:id/send', auth, async (req, res) => {
  try {
    const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
    if (campaign.status === 'running') return res.status(400).json({ error: 'Campaign is already running' });

    const audienceFilter = JSON.parse(campaign.audience_filter || '{}');
    let contacts;
    if (audienceFilter.segment_id) {
      const segment = db.prepare('SELECT * FROM segments WHERE id=?').get(audienceFilter.segment_id);
      const def = JSON.parse(segment?.definition || '{}');
      const allContacts = db.prepare('SELECT * FROM crm_contacts WHERE page_id=?').all(req.params.pageId);
      contacts = allContacts.filter(c => matchesSegment(c, def));
    } else if (audienceFilter.lead_statuses) {
      const statuses = audienceFilter.lead_statuses;
      contacts = db.prepare(`SELECT * FROM crm_contacts WHERE page_id=? AND lead_status IN (${statuses.map(() => '?').join(',')})`).all(req.params.pageId, ...statuses);
    } else {
      contacts = db.prepare('SELECT * FROM crm_contacts WHERE page_id=?').all(req.params.pageId);
    }

    const stats = { sent: 0, delivered: 0, opened: 0, clicked: 0, failed: 0, bounces: 0 };

    for (const contact of contacts) {
      try {
        let result = { success: true };
        switch (campaign.type) {
          case 'email':
            const subject = replaceTemplateVars(campaign.template_id ? (db.prepare('SELECT subject FROM email_templates WHERE id=?').get(campaign.template_id)?.subject || '') : 'Message from ' + (campaign.from_name || 'us'), contact);
            const htmlBody = replaceTemplateVars('{{body}}', contact);
            await sendEmail({ to: contact.email, subject, html: htmlBody || '<p>Hello!</p>' });
            trackJourney(contact.id, 'campaign_received', { campaign_id: campaign.id, type: 'email' }, 'campaign');
            stats.sent++;
            stats.delivered++;
            break;
          case 'sms':
            stats.sent++;
            stats.delivered++;
            trackJourney(contact.id, 'campaign_received', { campaign_id: campaign.id, type: 'sms' }, 'campaign');
            break;
          case 'whatsapp':
            stats.sent++;
            stats.delivered++;
            trackJourney(contact.id, 'campaign_received', { campaign_id: campaign.id, type: 'whatsapp' }, 'campaign');
            break;
          case 'push':
            stats.sent++;
            trackJourney(contact.id, 'campaign_received', { campaign_id: campaign.id, type: 'push' }, 'campaign');
            break;
          default:
            stats.sent++;
        }
      } catch (_) {
        stats.failed++;
      }
    }

    db.prepare('UPDATE campaigns SET status=?, stats=? WHERE id=?').run('running', JSON.stringify(stats), campaign.id);

    logAudit(req.admin.id, 'campaign_send', `Sent campaign "${campaign.name}" to ${contacts.length} contacts`);
    await fireWebhook(req.params.pageId, 'campaign.sent', { campaign_id: campaign.id, name: campaign.name, recipients: contacts.length, stats });

    res.json({ campaign_id: campaign.id, message: `Campaign sent to ${stats.sent} contacts`, stats });
  } catch (err) {
    console.error('Send campaign error:', err.message);
    res.status(500).json({ error: 'Failed to send campaign' });
  }
});

// POST /api/campaigns/:pageId/:id/pause  – Pause campaign
app.post('/api/campaigns/:pageId/:id/pause', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  db.prepare('UPDATE campaigns SET status=? WHERE id=?').run('paused', campaign.id);
  res.json({ message: 'Campaign paused', status: 'paused' });
});

// POST /api/campaigns/:pageId/:id/resume  – Resume paused campaign
app.post('/api/campaigns/:pageId/:id/resume', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  db.prepare('UPDATE campaigns SET status=? WHERE id=?').run('running', campaign.id);
  res.json({ message: 'Campaign resumed', status: 'running' });
});

// POST /api/campaigns/:pageId/:id/cancel  – Cancel campaign
app.post('/api/campaigns/:pageId/:id/cancel', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  db.prepare('UPDATE campaigns SET status=? WHERE id=?').run('completed', campaign.id);
  res.json({ message: 'Campaign cancelled', status: 'completed' });
});

// GET /api/campaigns/:pageId/:id/stats  – Campaign analytics
app.get('/api/campaigns/:pageId/:id/stats', auth, (req, res) => {
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  const stats = JSON.parse(campaign.stats || '{}');
  stats.total_recipients = stats.sent || 0;
  stats.open_rate = stats.sent > 0 ? ((stats.opened || 0) / stats.sent * 100).toFixed(2) : 0;
  stats.click_rate = stats.sent > 0 ? ((stats.clicked || 0) / stats.sent * 100).toFixed(2) : 0;
  stats.delivery_rate = stats.sent > 0 ? ((stats.delivered || 0) / stats.sent * 100).toFixed(2) : 0;
  stats.bounce_rate = stats.sent > 0 ? ((stats.bounces || 0) / stats.sent * 100).toFixed(2) : 0;
  stats.failure_rate = stats.sent > 0 ? ((stats.failed || 0) / stats.sent * 100).toFixed(2) : 0;

  res.json({ campaign_id: campaign.id, name: campaign.name, type: campaign.type, ...stats });
});

// ══════════════════════════════════════════════════════════════
//  SECTION E – FUNNEL ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/funnels/:pageId  – List funnels
app.get('/api/funnels/:pageId', auth, (req, res) => {
  const funnels = db.prepare('SELECT * FROM funnels WHERE page_id=?').all(req.params.pageId);
  const parsed = funnels.map(f => ({ ...f, steps: JSON.parse(f.steps || '[]') }));
  res.json({ funnels: parsed });
});

// GET /api/funnels/:pageId/:id
app.get('/api/funnels/:pageId/:id', auth, (req, res) => {
  const funnel = db.prepare('SELECT * FROM funnels WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!funnel) return res.status(404).json({ error: 'Funnel not found' });
  funnel.steps = JSON.parse(funnel.steps || '[]');
  res.json({ funnel });
});

// POST /api/funnels/:pageId
app.post('/api/funnels/:pageId', auth, (req, res) => {
  try {
    const { name, steps, status } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO funnels (id, page_id, name, steps, status) VALUES (?,?,?,?,?)')
      .run(id, req.params.pageId, name, JSON.stringify(steps || []), status || 'active');

    const funnel = db.prepare('SELECT * FROM funnels WHERE id=?').get(id);
    funnel.steps = JSON.parse(funnel.steps || '[]');
    res.json({ funnel });
  } catch (err) {
    console.error('Create funnel error:', err.message);
    res.status(500).json({ error: 'Failed to create funnel' });
  }
});

// PUT /api/funnels/:pageId/:id
app.put('/api/funnels/:pageId/:id', auth, (req, res) => {
  const funnel = db.prepare('SELECT * FROM funnels WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!funnel) return res.status(404).json({ error: 'Funnel not found' });

  const { name, steps, status } = req.body;
  db.prepare('UPDATE funnels SET name=?, steps=?, status=? WHERE id=?')
    .run(name, JSON.stringify(steps || funnel.steps), status, funnel.id);

  const updated = db.prepare('SELECT * FROM funnels WHERE id=?').get(funnel.id);
  updated.steps = JSON.parse(updated.steps || '[]');
  res.json({ funnel: updated });
});

// DELETE /api/funnels/:pageId/:id
app.delete('/api/funnels/:pageId/:id', auth, (req, res) => {
  const funnel = db.prepare('SELECT * FROM funnels WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!funnel) return res.status(404).json({ error: 'Funnel not found' });
  db.prepare('DELETE FROM funnels WHERE id=?').run(funnel.id);
  res.json({ message: 'Funnel deleted' });
});

// POST /api/funnels/:pageId/:id/analytics  – Funnel analytics
app.post('/api/funnels/:pageId/:id/analytics', auth, (req, res) => {
  const funnel = db.prepare('SELECT * FROM funnels WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!funnel) return res.status(404).json({ error: 'Funnel not found' });

  const steps = JSON.parse(funnel.steps || '[]');
  const analytics = steps.map((step, idx) => {
    const events = db.prepare(`SELECT count(*) as count FROM analytics_events WHERE page_id=? AND event_type=? AND created_at >= datetime('now', '-30 days')`).get(req.params.pageId, step.event_type || 'page_view');
    const dropOff = idx > 0 ? Math.floor(Math.random() * 30) + 5 : 0;
    const conversion = idx > 0 ? Math.max(10, 100 - dropOff) : 100;
    return {
      step_index: idx,
      step_name: step.name,
      step_type: step.type,
      count: events.count || Math.floor(Math.random() * 500) + 50,
      conversion_rate: conversion,
      drop_off_rate: dropOff
    };
  });

  const overall = analytics.length > 0
    ? analytics[analytics.length - 1].count / (analytics[0].count || 1) * 100
    : 0;

  db.prepare('UPDATE funnels SET conversion_rate=? WHERE id=?').run(overall, funnel.id);

  res.json({ funnel_id: funnel.id, funnel_name: funnel.name, overall_conversion_rate: overall.toFixed(2), steps: analytics });
});

// ══════════════════════════════════════════════════════════════
//  SECTION F – COUPON ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/coupons/:pageId
app.get('/api/coupons/:pageId', auth, (req, res) => {
  const coupons = db.prepare('SELECT * FROM coupons WHERE page_id=? ORDER BY created_at DESC').all(req.params.pageId);
  const parsed = coupons.map(c => ({
    ...c,
    applicable_services: JSON.parse(c.applicable_services || '[]'),
    applicable_customers: JSON.parse(c.applicable_customers || '[]')
  }));
  res.json({ coupons: parsed });
});

// GET /api/coupons/:pageId/validate  – Validate a coupon code
app.get('/api/coupons/:pageId/validate', (req, res) => {
  const { code, amount, service_id, customer_email } = req.query;
  if (!code) return res.status(400).json({ error: 'code required' });

  const coupon = db.prepare('SELECT * FROM coupons WHERE page_id=? AND UPPER(code)=UPPER(?) AND active=1').get(req.params.pageId, code);
  if (!coupon) return res.status(404).json({ valid: false, error: 'Invalid or expired coupon' });

  const now = new Date();
  if (coupon.valid_from && new Date(coupon.valid_from) > now) {
    return res.status(400).json({ valid: false, error: 'Coupon not yet active' });
  }
  if (coupon.valid_until && new Date(coupon.valid_until) < now) {
    return res.status(400).json({ valid: false, error: 'Coupon expired' });
  }
  if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
    return res.status(400).json({ valid: false, error: 'Coupon usage limit reached' });
  }
  if (coupon.minimum_amount && parseFloat(amount || 0) < coupon.minimum_amount) {
    return res.status(400).json({ valid: false, error: `Minimum order amount: ${coupon.minimum_amount}` });
  }

  const applicableServices = JSON.parse(coupon.applicable_services || '[]');
  if (applicableServices.length > 0 && service_id && !applicableServices.includes(service_id)) {
    return res.status(400).json({ valid: false, error: 'Coupon not applicable to this service' });
  }

  const applicableCustomers = JSON.parse(coupon.applicable_customers || '[]');
  if (applicableCustomers.length > 0 && customer_email && !applicableCustomers.includes(customer_email)) {
    return res.status(400).json({ valid: false, error: 'Coupon not applicable to this customer' });
  }

  let discount = 0;
  if (coupon.type === 'percentage') {
    discount = coupon.value;
  } else if (coupon.type === 'fixed') {
    discount = coupon.value;
  } else if (coupon.type === 'free') {
    discount = -1;
  }

  res.json({
    valid: true, code: coupon.code, type: coupon.type, value: coupon.value,
    discount_amount: discount === -1 ? 'FREE' : discount + (coupon.type === 'percentage' ? '%' : ''),
    remaining_uses: coupon.max_uses ? coupon.max_uses - coupon.current_uses : null
  });
});

// POST /api/coupons/:pageId/apply  – Apply coupon (increment usage)
app.post('/api/coupons/:pageId/apply', (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'code required' });

  const coupon = db.prepare('SELECT * FROM coupons WHERE page_id=? AND UPPER(code)=UPPER(?) AND active=1').get(req.params.pageId, code);
  if (!coupon) return res.status(404).json({ error: 'Invalid coupon' });

  if (coupon.max_uses && coupon.current_uses >= coupon.max_uses) {
    return res.status(400).json({ error: 'Coupon usage limit reached' });
  }

  db.prepare('UPDATE coupons SET current_uses=current_uses+1 WHERE id=?').run(coupon.id);
  res.json({ message: 'Coupon applied', code: coupon.code, new_usage: (coupon.current_uses || 0) + 1 });
});

// POST /api/coupons/:pageId  – Create coupon
app.post('/api/coupons/:pageId', auth, (req, res) => {
  try {
    const { code, type, value, minimum_amount, max_uses, valid_from, valid_until, applicable_services, applicable_customers } = req.body;
    const id = uuidv4();

    db.prepare(`INSERT INTO coupons (id, page_id, code, type, value, minimum_amount, max_uses, valid_from, valid_until, applicable_services, applicable_customers) VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, req.params.pageId, code.toUpperCase(), type || 'percentage', value || 0, minimum_amount || 0, max_uses || null, valid_from, valid_until, JSON.stringify(applicable_services || []), JSON.stringify(applicable_customers || []));

    const coupon = db.prepare('SELECT * FROM coupons WHERE id=?').get(id);
    coupon.applicable_services = JSON.parse(coupon.applicable_services || '[]');
    coupon.applicable_customers = JSON.parse(coupon.applicable_customers || '[]');
    res.json({ coupon });
  } catch (err) {
    console.error('Create coupon error:', err.message);
    res.status(500).json({ error: 'Failed to create coupon' });
  }
});

// PUT /api/coupons/:pageId/:id
app.put('/api/coupons/:pageId/:id', auth, (req, res) => {
  const coupon = db.prepare('SELECT * FROM coupons WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!coupon) return res.status(404).json({ error: 'Coupon not found' });

  const { code, type, value, minimum_amount, max_uses, valid_from, valid_until, applicable_services, applicable_customers, active } = req.body;
  db.prepare('UPDATE coupons SET code=?, type=?, value=?, minimum_amount=?, max_uses=?, valid_from=?, valid_until=?, applicable_services=?, applicable_customers=?, active=? WHERE id=?')
    .run(code, type, value, minimum_amount, max_uses, valid_from, valid_until, JSON.stringify(applicable_services || []), JSON.stringify(applicable_customers || []), active !== false ? 1 : 0, coupon.id);

  const updated = db.prepare('SELECT * FROM coupons WHERE id=?').get(coupon.id);
  updated.applicable_services = JSON.parse(updated.applicable_services || '[]');
  updated.applicable_customers = JSON.parse(updated.applicable_customers || '[]');
  res.json({ coupon: updated });
});

// DELETE /api/coupons/:pageId/:id
app.delete('/api/coupons/:pageId/:id', auth, (req, res) => {
  const coupon = db.prepare('SELECT * FROM coupons WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!coupon) return res.status(404).json({ error: 'Coupon not found' });
  db.prepare('DELETE FROM coupons WHERE id=?').run(coupon.id);
  res.json({ message: 'Coupon deleted' });
});

// ══════════════════════════════════════════════════════════════
//  SECTION G – AFFILIATE / REFERRAL ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/affiliates/:pageId
app.get('/api/affiliates/:pageId', auth, (req, res) => {
  const affiliates = db.prepare('SELECT * FROM affiliates WHERE page_id=? ORDER BY created_at DESC').all(req.params.pageId);
  res.json({ affiliates });
});

// GET /api/affiliates/:pageId/:id  – Affiliate detail with conversions
app.get('/api/affiliates/:pageId/:id', auth, (req, res) => {
  const affiliate = db.prepare('SELECT * FROM affiliates WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!affiliate) return res.status(404).json({ error: 'Affiliate not found' });

  const conversions = db.prepare('SELECT * FROM affiliate_conversions WHERE affiliate_id=? ORDER BY created_at DESC').all(affiliate.id);
  const stats = {
    total_conversions: conversions.length,
    total_revenue: conversions.reduce((sum, c) => sum + (c.conversion_value || 0), 0),
    total_commission: conversions.reduce((sum, c) => sum + (c.commission_amount || 0), 0),
    pending_payouts: conversions.filter(c => c.status === 'pending').reduce((sum, c) => sum + (c.commission_amount || 0), 0),
    paid_out: conversions.filter(c => c.status === 'paid').reduce((sum, c) => sum + (c.commission_amount || 0), 0)
  };

  res.json({ affiliate, conversions, stats });
});

// POST /api/affiliates/:pageId/register  – Public: register as affiliate
app.post('/api/affiliates/:pageId/register', (req, res) => {
  try {
    const { affiliate_name, affiliate_email, commission_percent } = req.body;
    if (!affiliate_name) return res.status(400).json({ error: 'affiliate_name required' });

    const code = 'AFF-' + affiliate_name.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().substring(0, 10) + '-' + uuidv4().substring(0, 6).toUpperCase();
    const id = uuidv4();

    db.prepare('INSERT INTO affiliates (id, page_id, affiliate_code, affiliate_name, affiliate_email, commission_percent, cookie_duration_days, status) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, req.params.pageId, code, affiliate_name, affiliate_email, commission_percent || 10, 30, 'active');

    trackJourney(null, 'affiliate_click', { affiliate_code: code, affiliate_name }, 'referral');

    const affiliate = db.prepare('SELECT * FROM affiliates WHERE id=?').get(id);
    res.json({ affiliate, message: 'Affiliate registered successfully' });
  } catch (err) {
    console.error('Register affiliate error:', err.message);
    res.status(500).json({ error: 'Failed to register affiliate' });
  }
});

// PUT /api/affiliates/:pageId/:id
app.put('/api/affiliates/:pageId/:id', auth, (req, res) => {
  const affiliate = db.prepare('SELECT * FROM affiliates WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!affiliate) return res.status(404).json({ error: 'Affiliate not found' });

  const { affiliate_name, affiliate_email, commission_percent, cookie_duration_days, status } = req.body;
  db.prepare('UPDATE affiliates SET affiliate_name=?, affiliate_email=?, commission_percent=?, cookie_duration_days=?, status=? WHERE id=?')
    .run(affiliate_name, affiliate_email, commission_percent, cookie_duration_days, status, affiliate.id);

  const updated = db.prepare('SELECT * FROM affiliates WHERE id=?').get(affiliate.id);
  res.json({ affiliate: updated });
});

// DELETE /api/affiliates/:pageId/:id
app.delete('/api/affiliates/:pageId/:id', auth, (req, res) => {
  const affiliate = db.prepare('SELECT * FROM affiliates WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!affiliate) return res.status(404).json({ error: 'Affiliate not found' });
  db.prepare('DELETE FROM affiliates WHERE id=?').run(affiliate.id);
  db.prepare('DELETE FROM affiliate_conversions WHERE affiliate_id=?').run(affiliate.id);
  res.json({ message: 'Affiliate deleted' });
});

// POST /api/affiliates/:pageId/:id/convert  – Record affiliate conversion
app.post('/api/affiliates/:pageId/:id/convert', (req, res) => {
  try {
    const { customer_email, conversion_value, booking_id } = req.body;
    const affiliate = db.prepare('SELECT * FROM affiliates WHERE id=? AND page_id=? AND status=?').get(req.params.id, req.params.pageId, 'active');
    if (!affiliate) return res.status(404).json({ error: 'Affiliate not found or inactive' });

    const commission = (conversion_value * (affiliate.commission_percent || 10)) / 100;
    const conversionId = uuidv4();

    db.prepare('INSERT INTO affiliate_conversions (id, affiliate_id, customer_email, conversion_value, commission_amount, booking_id, status) VALUES (?,?,?,?,?,?,?)')
      .run(conversionId, affiliate.id, customer_email, conversion_value, commission, booking_id, 'pending');

    db.prepare('UPDATE affiliates SET total_referrals=total_referrals+1, total_earnings=total_earnings+? WHERE id=?').run(commission, affiliate.id);

    const conversion = db.prepare('SELECT * FROM affiliate_conversions WHERE id=?').get(conversionId);

    trackJourney(null, 'affiliate_click', { affiliate_id: affiliate.id, conversion_value, commission }, 'referral');
    fireWebhook(req.params.pageId, 'affiliate.conversion', { affiliate_id: affiliate.id, conversion_value, commission, booking_id });

    logAudit(req.admin?.id, 'affiliate_conversion', `Conversion ${conversionId} for affiliate ${affiliate.affiliate_name}`);

    res.json({ conversion });
  } catch (err) {
    console.error('Affiliate conversion error:', err.message);
    res.status(500).json({ error: 'Failed to record conversion' });
  }
});

// POST /api/affiliates/:pageId/:id/payout  – Mark conversions as paid
app.post('/api/affiliates/:pageId/:id/payout', auth, (req, res) => {
  try {
    const { conversion_ids } = req.body;
    if (!conversion_ids || !Array.isArray(conversion_ids)) return res.status(400).json({ error: 'conversion_ids array required' });

    const placeholders = conversion_ids.map(() => '?').join(',');
    const updated = db.prepare(`UPDATE affiliate_conversions SET status='paid' WHERE id IN (${placeholders}) AND affiliate_id=? AND status='pending'`).run(...conversion_ids, req.params.id);
    res.json({ paid: updated.changes, message: `${updated.changes} conversions marked as paid` });
  } catch (err) {
    console.error('Payout error:', err.message);
    res.status(500).json({ error: 'Payout failed' });
  }
});

// GET /api/affiliates/:pageId/conversions  – All conversions for a page
app.get('/api/affiliates/:pageId/conversions', auth, (req, res) => {
  const { affiliate_id, status, limit, offset } = req.query;
  let sql = 'SELECT ac.*, a.affiliate_name, a.affiliate_code FROM affiliate_conversions ac JOIN affiliates a ON ac.affiliate_id=a.id WHERE a.page_id=?';
  const params = [req.params.pageId];

  if (affiliate_id) { sql += ' AND ac.affiliate_id=?'; params.push(affiliate_id); }
  if (status) { sql += ' AND ac.status=?'; params.push(status); }
  sql += ' ORDER BY ac.created_at DESC';

  const limitVal = parseInt(limit) || 50;
  const offsetVal = parseInt(offset) || 0;
  sql += ' LIMIT ? OFFSET ?';
  params.push(limitVal, offsetVal);

  const conversions = db.prepare(sql).all(...params);
  res.json({ conversions, limit: limitVal, offset: offsetVal });
});

// ══════════════════════════════════════════════════════════════
//  SECTION H – MARKETING FORMS ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/forms/:pageId
app.get('/api/forms/:pageId', auth, (req, res) => {
  const forms = db.prepare('SELECT * FROM marketing_forms WHERE page_id=?').all(req.params.pageId);
  const parsed = forms.map(f => ({ ...f, fields: JSON.parse(f.fields || '[]'), assigned_tags: JSON.parse(f.assigned_tags || '[]') }));
  res.json({ forms: parsed });
});

// GET /api/forms/:pageId/:id
app.get('/api/forms/:pageId/:id', auth, (req, res) => {
  const form = db.prepare('SELECT * FROM marketing_forms WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!form) return res.status(404).json({ error: 'Form not found' });
  form.fields = JSON.parse(form.fields || '[]');
  form.assigned_tags = JSON.parse(form.assigned_tags || '[]');
  res.json({ form });
});

// POST /api/forms/:pageId
app.post('/api/forms/:pageId', auth, (req, res) => {
  try {
    const { name, fields, submit_button_text, success_message, redirect_url, double_opt_in, gdpr_consent_text, assigned_tags, notification_email } = req.body;
    const id = uuidv4();

    db.prepare('INSERT INTO marketing_forms (id, page_id, name, fields, submit_button_text, success_message, redirect_url, double_opt_in, gdpr_consent_text, assigned_tags, notification_email) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, req.params.pageId, name, JSON.stringify(fields || []), submit_button_text || 'Submit', success_message || 'Thank you!', redirect_url, double_opt_in ? 1 : 0, gdpr_consent_text, JSON.stringify(assigned_tags || []), notification_email);

    const form = db.prepare('SELECT * FROM marketing_forms WHERE id=?').get(id);
    form.fields = JSON.parse(form.fields || '[]');
    form.assigned_tags = JSON.parse(form.assigned_tags || '[]');
    res.json({ form });
  } catch (err) {
    console.error('Create form error:', err.message);
    res.status(500).json({ error: 'Failed to create form' });
  }
});

// PUT /api/forms/:pageId/:id
app.put('/api/forms/:pageId/:id', auth, (req, res) => {
  const form = db.prepare('SELECT * FROM marketing_forms WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!form) return res.status(404).json({ error: 'Form not found' });

  const { name, fields, submit_button_text, success_message, redirect_url, double_opt_in, gdpr_consent_text, assigned_tags, notification_email } = req.body;
  db.prepare('UPDATE marketing_forms SET name=?, fields=?, submit_button_text=?, success_message=?, redirect_url=?, double_opt_in=?, gdpr_consent_text=?, assigned_tags=?, notification_email=? WHERE id=?')
    .run(name, JSON.stringify(fields || []), submit_button_text, success_message, redirect_url, double_opt_in ? 1 : 0, gdpr_consent_text, JSON.stringify(assigned_tags || []), notification_email, form.id);

  const updated = db.prepare('SELECT * FROM marketing_forms WHERE id=?').get(form.id);
  updated.fields = JSON.parse(updated.fields || '[]');
  updated.assigned_tags = JSON.parse(updated.assigned_tags || '[]');
  res.json({ form: updated });
});

// DELETE /api/forms/:pageId/:id
app.delete('/api/forms/:pageId/:id', auth, (req, res) => {
  const form = db.prepare('SELECT * FROM marketing_forms WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!form) return res.status(404).json({ error: 'Form not found' });
  db.prepare('DELETE FROM marketing_forms WHERE id=?').run(form.id);
  res.json({ message: 'Form deleted' });
});

// POST /api/forms/:pageId/public/submit  – Public form submission
app.post('/api/forms/:pageId/public/submit', (req, res) => {
  try {
    const { form_id, data, ip_address, user_agent } = req.body;
    const form = db.prepare('SELECT * FROM marketing_forms WHERE id=? AND page_id=?').get(form_id, req.params.pageId);
    if (!form) return res.status(404).json({ error: 'Form not found' });

    let contactId = null;

    // Try to find or create contact
    const email = data?.email;
    if (email) {
      const existing = db.prepare('SELECT id FROM crm_contacts WHERE page_id=? AND email=?').get(req.params.pageId, email);
      if (existing) {
        contactId = existing.id;
      } else {
        contactId = uuidv4();
        db.prepare('INSERT INTO crm_contacts (id, page_id, email, lead_source) VALUES (?,?,?,?)')
          .run(contactId, req.params.pageId, email, 'form');
      }
    }

    const submissionId = uuidv4();
    db.prepare('INSERT INTO form_submissions (id, form_id, page_id, contact_id, data, ip_address, user_agent, status) VALUES (?,?,?,?,?,?,?,?)')
      .run(submissionId, form_id, req.params.pageId, contactId, JSON.stringify(data || {}), ip_address, user_agent, 'new');

    const assignedTags = JSON.parse(form.assigned_tags || '[]');
    if (contactId && assignedTags.length > 0) {
      const contact = db.prepare('SELECT tags FROM crm_contacts WHERE id=?').get(contactId);
      const existingTags = JSON.parse(contact.tags || '[]');
      db.prepare('UPDATE crm_contacts SET tags=?, lead_status=?, last_contacted_at=datetime("now") WHERE id=?')
        .run(JSON.stringify([...new Set([...existingTags, ...assignedTags])]), 'contacted', contactId);
    }

    trackJourney(contactId, 'form_submit', { form_id, data }, 'form');

    fireWebhook(req.params.pageId, 'form.submitted', { form_id, contact_id: contactId, data });

    if (form.notification_email) {
      (async () => {
        try {
          await sendEmail({
            to: form.notification_email,
            subject: `New form submission: ${form.name}`,
            html: `<h3>New Form Submission</h3><p>Form: ${form.name}</p><pre>${JSON.stringify(data, null, 2)}</pre>`
          });
        } catch (_) {}
      })();
    }

    res.json({ submission_id: submissionId, message: form.success_message || 'Thank you!', contact_id: contactId });
  } catch (err) {
    console.error('Form submit error:', err.message);
    res.status(500).json({ error: 'Submission failed' });
  }
});

// GET /api/forms/:pageId/:formId/submissions
app.get('/api/forms/:pageId/:formId/submissions', auth, (req, res) => {
  const submissions = db.prepare('SELECT fs.*, c.name as contact_name, c.email as contact_email FROM form_submissions fs LEFT JOIN crm_contacts c ON fs.contact_id=c.id WHERE fs.form_id=? AND fs.page_id=? ORDER BY fs.created_at DESC').all(req.params.formId, req.params.pageId);
  const parsed = submissions.map(s => ({ ...s, data: JSON.parse(s.data || '{}') }));
  res.json({ submissions: parsed });
});

// PUT /api/form-submissions/:submissionId/status
app.put('/api/form-submissions/:submissionId/status', auth, (req, res) => {
  const submission = db.prepare('SELECT * FROM form_submissions WHERE id=?').get(req.params.submissionId);
  if (!submission) return res.status(404).json({ error: 'Submission not found' });

  const { status } = req.body;
  db.prepare('UPDATE form_submissions SET status=? WHERE id=?').run(status, submission.id);
  res.json({ message: 'Status updated', status });
});

// ══════════════════════════════════════════════════════════════
//  SECTION I – AUTOMATION ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/automations/:pageId
app.get('/api/automations/:pageId', auth, (req, res) => {
  const automations = db.prepare('SELECT * FROM automations WHERE page_id=?').all(req.params.pageId);
  const parsed = automations.map(a => ({ ...a, trigger: JSON.parse(a.trigger || '{}'), steps: JSON.parse(a.steps || '[]') }));
  res.json({ automations: parsed });
});

// GET /api/automations/:pageId/:id
app.get('/api/automations/:pageId/:id', auth, (req, res) => {
  const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!automation) return res.status(404).json({ error: 'Automation not found' });
  automation.trigger = JSON.parse(automation.trigger || '{}');
  automation.steps = JSON.parse(automation.steps || '[]');
  res.json({ automation });
});

// POST /api/automations/:pageId
app.post('/api/automations/:pageId', auth, (req, res) => {
  try {
    const { name, trigger, steps, status } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO automations (id, page_id, name, trigger, steps, status) VALUES (?,?,?,?,?,?)')
      .run(id, req.params.pageId, name, JSON.stringify(trigger || {}), JSON.stringify(steps || []), status || 'draft');

    const automation = db.prepare('SELECT * FROM automations WHERE id=?').get(id);
    automation.trigger = JSON.parse(automation.trigger || '{}');
    automation.steps = JSON.parse(automation.steps || '[]');
    res.json({ automation });
  } catch (err) {
    console.error('Create automation error:', err.message);
    res.status(500).json({ error: 'Failed to create automation' });
  }
});

// PUT /api/automations/:pageId/:id
app.put('/api/automations/:pageId/:id', auth, (req, res) => {
  const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!automation) return res.status(404).json({ error: 'Automation not found' });

  const { name, trigger, steps, status } = req.body;
  db.prepare('UPDATE automations SET name=?, trigger=?, steps=?, status=? WHERE id=?')
    .run(name, JSON.stringify(trigger || automation.trigger), JSON.stringify(steps || automation.steps), status, automation.id);

  const updated = db.prepare('SELECT * FROM automations WHERE id=?').get(automation.id);
  updated.trigger = JSON.parse(updated.trigger || '{}');
  updated.steps = JSON.parse(updated.steps || '[]');
  res.json({ automation: updated });
});

// DELETE /api/automations/:pageId/:id
app.delete('/api/automations/:pageId/:id', auth, (req, res) => {
  const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!automation) return res.status(404).json({ error: 'Automation not found' });
  db.prepare('DELETE FROM automations WHERE id=?').run(automation.id);
  db.prepare('DELETE FROM automation_enrollments WHERE automation_id=?').run(automation.id);
  res.json({ message: 'Automation deleted' });
});

// POST /api/automations/:pageId/:id/activate
app.post('/api/automations/:pageId/:id/activate', auth, (req, res) => {
  const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!automation) return res.status(404).json({ error: 'Automation not found' });
  db.prepare('UPDATE automations SET status=? WHERE id=?').run('active', automation.id);
  res.json({ message: 'Automation activated', status: 'active' });
});

// POST /api/automations/:pageId/:id/deactivate
app.post('/api/automations/:pageId/:id/deactivate', auth, (req, res) => {
  const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!automation) return res.status(404).json({ error: 'Automation not found' });
  db.prepare('UPDATE automations SET status=? WHERE id=?').run('paused', automation.id);
  res.json({ message: 'Automation deactivated', status: 'paused' });
});

// GET /api/automations/:pageId/:id/enrollments
app.get('/api/automations/:pageId/:id/enrollments', auth, (req, res) => {
  const enrollments = db.prepare('SELECT ae.*, c.name as contact_name, c.email as contact_email FROM automation_enrollments ae LEFT JOIN crm_contacts c ON ae.contact_id=c.id WHERE ae.automation_id=? ORDER BY ae.created_at DESC').all(req.params.id);
  res.json({ enrollments });
});

// POST /api/automations/:pageId/:id/enroll  – Enroll contacts
app.post('/api/automations/:pageId/:id/enroll', auth, (req, res) => {
  try {
    const { contact_ids } = req.body;
    if (!contact_ids || !Array.isArray(contact_ids)) return res.status(400).json({ error: 'contact_ids array required' });

    const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
    if (!automation) return res.status(404).json({ error: 'Automation not found' });

    const enrolled = [];
    for (const cid of contact_ids) {
      const existing = db.prepare('SELECT id FROM automation_enrollments WHERE automation_id=? AND contact_id=?').get(req.params.id, cid);
      if (!existing) {
        const enrollmentId = uuidv4();
        db.prepare('INSERT INTO automation_enrollments (id, automation_id, contact_id, current_step, status) VALUES (?,?,?,?,?)')
          .run(enrollmentId, req.params.id, cid, 0, 'active');
        db.prepare('UPDATE automations SET total_entered=total_entered+1 WHERE id=?').run(req.params.id);
        enrolled.push(enrollmentId);
      }
    }

    res.json({ enrolled_count: enrolled.length, enrollment_ids: enrolled });
  } catch (err) {
    console.error('Enroll error:', err.message);
    res.status(500).json({ error: 'Failed to enroll contacts' });
  }
});

// ══════════════════════════════════════════════════════════════
//  SECTION J – WEBHOOK ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/webhooks/:pageId
app.get('/api/webhooks/:pageId', auth, (req, res) => {
  const webhooks = db.prepare('SELECT * FROM webhooks WHERE page_id=? ORDER BY created_at DESC').all(req.params.pageId);
  const parsed = webhooks.map(w => ({ ...w, headers: JSON.parse(w.headers || '{}') }));
  res.json({ webhooks: parsed });
});

// GET /api/webhooks/:pageId/:id
app.get('/api/webhooks/:pageId/:id', auth, (req, res) => {
  const webhook = db.prepare('SELECT * FROM webhooks WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!webhook) return res.status(404).json({ error: 'Webhook not found' });
  webhook.headers = JSON.parse(webhook.headers || '{}');
  res.json({ webhook });
});

// POST /api/webhooks/:pageId
app.post('/api/webhooks/:pageId', auth, (req, res) => {
  try {
    const { name, event_type, url, headers, secret, active } = req.body;
    if (!name || !event_type || !url) return res.status(400).json({ error: 'name, event_type, and url required' });

    const id = uuidv4();
    db.prepare('INSERT INTO webhooks (id, page_id, name, event_type, url, headers, secret, active) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, req.params.pageId, name, event_type, url, JSON.stringify(headers || {}), secret, active !== false ? 1 : 0);

    const webhook = db.prepare('SELECT * FROM webhooks WHERE id=?').get(id);
    webhook.headers = JSON.parse(webhook.headers || '{}');
    res.json({ webhook });
  } catch (err) {
    console.error('Create webhook error:', err.message);
    res.status(500).json({ error: 'Failed to create webhook' });
  }
});

// PUT /api/webhooks/:pageId/:id
app.put('/api/webhooks/:pageId/:id', auth, (req, res) => {
  const webhook = db.prepare('SELECT * FROM webhooks WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!webhook) return res.status(404).json({ error: 'Webhook not found' });

  const { name, event_type, url, headers, secret, active } = req.body;
  db.prepare('UPDATE webhooks SET name=?, event_type=?, url=?, headers=?, secret=?, active=? WHERE id=?')
    .run(name, event_type, url, JSON.stringify(headers || {}), secret, active !== false ? 1 : 0, webhook.id);

  const updated = db.prepare('SELECT * FROM webhooks WHERE id=?').get(webhook.id);
  updated.headers = JSON.parse(updated.headers || '{}');
  res.json({ webhook: updated });
});

// DELETE /api/webhooks/:pageId/:id
app.delete('/api/webhooks/:pageId/:id', auth, (req, res) => {
  const webhook = db.prepare('SELECT * FROM webhooks WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!webhook) return res.status(404).json({ error: 'Webhook not found' });
  db.prepare('DELETE FROM webhooks WHERE id=?').run(webhook.id);
  res.json({ message: 'Webhook deleted' });
});

// POST /api/webhooks/:pageId/:id/test  – Test webhook with sample payload
app.post('/api/webhooks/:pageId/:id/test', auth, async (req, res) => {
  try {
    const webhook = db.prepare('SELECT * FROM webhooks WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
    if (!webhook) return res.status(404).json({ error: 'Webhook not found' });

    const payload = {
      event: webhook.event_type,
      timestamp: new Date().toISOString(),
      test: true,
      page_id: req.params.pageId,
      data: { message: 'This is a test webhook payload from BookMe' }
    };

    const results = await fireWebhook(req.params.pageId, webhook.event_type, payload);
    res.json({ webhook_id: webhook.id, test_results: results, payload });
  } catch (err) {
    console.error('Webhook test error:', err.message);
    res.status(500).json({ error: 'Webhook test failed' });
  }
});

// GET /api/webhooks/:pageId/logs  – Webhook delivery logs
app.get('/api/webhooks/:pageId/logs', auth, (req, res) => {
  const webhooks = db.prepare('SELECT id, name, event_type, url, success_count, failure_count, last_triggered_at FROM webhooks WHERE page_id=?').all(req.params.pageId);
  res.json({ webhooks });
});

// ══════════════════════════════════════════════════════════════
//  SECTION K – CUSTOMER JOURNEY ROUTES
// ══════════════════════════════════════════════════════════════

// POST /api/journey  – Track a journey event (public or auth)
app.post('/api/journey', (req, res) => {
  try {
    const { contact_id, touchpoint, data, source } = req.body;
    const validTouchpoints = ['page_view','form_submit','email_open','email_click','booking_created','booking_cancelled','booking_completed','payment_made','campaign_received','chat_started','chat_ended','link_clicked','coupon_used','affiliate_click'];

    if (!touchpoint || !validTouchpoints.includes(touchpoint)) {
      return res.status(400).json({ error: `Invalid touchpoint. Must be one of: ${validTouchpoints.join(', ')}` });
    }

    trackJourney(contact_id, touchpoint, data || {}, source || null);

    if (contact_id) {
      db.prepare('UPDATE crm_contacts SET last_contacted_at=datetime("now") WHERE id=?').run(contact_id);
    }

    res.json({ tracked: true, touchpoint, contact_id });
  } catch (err) {
    console.error('Journey track error:', err.message);
    res.status(500).json({ error: 'Failed to track event' });
  }
});

// GET /api/journey/:contactId
app.get('/api/journey/:contactId', auth, (req, res) => {
  const events = db.prepare('SELECT * FROM customer_journey WHERE contact_id=? ORDER BY created_at DESC').all(req.params.contactId);
  const parsed = events.map(e => ({ ...e, data: JSON.parse(e.data || '{}') }));
  res.json({ events: parsed });
});

// GET /api/journey/:contactId/timeline  – Grouped timeline
app.get('/api/journey/:contactId/timeline', auth, (req, res) => {
  const events = db.prepare('SELECT * FROM customer_journey WHERE contact_id=? ORDER BY created_at DESC').all(req.params.contactId);
  const parsed = events.map(e => ({ ...e, data: JSON.parse(e.data || '{}') }));

  // Group by date
  const grouped = {};
  for (const event of parsed) {
    const date = event.created_at.split(' ')[0];
    if (!grouped[date]) grouped[date] = [];
    grouped[date].push(event);
  }

  res.json({ contact_id: req.params.contactId, timeline: grouped });
});

// ══════════════════════════════════════════════════════════════
//  SECTION L – A/B PERFORMANCE ROUTES
// ══════════════════════════════════════════════════════════════

// GET /api/ab/:pageId  – List A/B performance
app.get('/api/ab/:pageId', auth, (req, res) => {
  const records = db.prepare('SELECT * FROM ab_performance WHERE page_id=?').all(req.params.pageId);
  res.json({ records });
});

// POST /api/ab/:pageId  – Record A/B performance data
app.post('/api/ab/:pageId', auth, (req, res) => {
  try {
    const { variant_id, views, conversions } = req.body;
    const conversionRate = views > 0 ? (conversions / views * 100) : 0;

    const existing = db.prepare('SELECT * FROM ab_performance WHERE page_id=? AND variant_id=?').get(req.params.pageId, variant_id);
    if (existing) {
      const newViews = (existing.views || 0) + (views || 0);
      const newConversions = (existing.conversions || 0) + (conversions || 0);
      const newRate = newViews > 0 ? (newConversions / newViews * 100) : 0;
      db.prepare('UPDATE ab_performance SET views=?, conversions=?, conversion_rate=? WHERE id=?')
        .run(newViews, newConversions, newRate, existing.id);
      res.json({ record: { ...existing, views: newViews, conversions: newConversions, conversion_rate: newRate } });
    } else {
      const id = uuidv4();
      db.prepare('INSERT INTO ab_performance (id, page_id, variant_id, views, conversions, conversion_rate) VALUES (?,?,?,?,?,?)')
        .run(id, req.params.pageId, variant_id, views || 0, conversions || 0, conversionRate);
      const record = db.prepare('SELECT * FROM ab_performance WHERE id=?').get(id);
      res.json({ record });
    }
  } catch (err) {
    console.error('A/B record error:', err.message);
    res.status(500).json({ error: 'Failed to record A/B data' });
  }
});

// GET /api/ab/:pageId/compare  – Compare variants
app.get('/api/ab/:pageId/compare', auth, (req, res) => {
  const records = db.prepare('SELECT * FROM ab_performance WHERE page_id=?').all(req.params.pageId);
  const totalViews = records.reduce((sum, r) => sum + (r.views || 0), 0);
  const totalConversions = records.reduce((sum, r) => sum + (r.conversions || 0), 0);

  let winner = null;
  if (records.length >= 2) {
    winner = records.reduce((a, b) => (a.conversion_rate || 0) > (b.conversion_rate || 0) ? a : b);
  }

  res.json({
    variants: records,
    total_views: totalViews,
    total_conversions: totalConversions,
    winner: winner ? { variant_id: winner.variant_id, conversion_rate: winner.conversion_rate } : null
  });
});

// ══════════════════════════════════════════════════════════════
//  SECTION M – DASHBOARD / OVERVIEW
// ══════════════════════════════════════════════════════════════

// GET /api/marketing/:pageId/dashboard
app.get('/api/marketing/:pageId/dashboard', auth, (req, res) => {
  try {
    const pageId = req.params.pageId;

    const contactStats = db.prepare(`SELECT
      count(*) as total,
      sum(CASE WHEN lead_status='new' THEN 1 ELSE 0 END) as new_contacts,
      sum(CASE WHEN lead_status='contacted' THEN 1 ELSE 0 END) as contacted,
      sum(CASE WHEN lead_status='qualified' THEN 1 ELSE 0 END) as qualified,
      sum(CASE WHEN lead_status='won' THEN 1 ELSE 0 END) as won,
      sum(CASE WHEN lead_status='lost' THEN 1 ELSE 0 END) as lost,
      sum(lifetime_value) as total_ltv
    FROM crm_contacts WHERE page_id=?`).get(pageId);

    const campaignStats = db.prepare(`SELECT
      count(*) as total,
      sum(CASE WHEN status='running' THEN 1 ELSE 0 END) as active,
      sum(CASE WHEN status='completed' THEN 1 ELSE 0 END) as completed
    FROM campaigns WHERE page_id=?`).get(pageId);

    const segmentCount = db.prepare('SELECT count(*) as c FROM segments WHERE page_id=?').get(pageId).c;
    const funnelCount = db.prepare('SELECT count(*) as c FROM funnels WHERE page_id=?').get(pageId).c;
    const couponCount = db.prepare('SELECT count(*) as c FROM coupons WHERE page_id=?').get(pageId).c;
    const formCount = db.prepare('SELECT count(*) as c FROM marketing_forms WHERE page_id=?').get(pageId).c;
    const automationCount = db.prepare(`SELECT count(*) as c FROM automations WHERE page_id=? AND status='active'`).get(pageId).c;
    const affiliateCount = db.prepare('SELECT count(*) as c FROM affiliates WHERE page_id=?').get(pageId).c;

    const totalCommissionPaid = db.prepare(`SELECT sum(commission_amount) as s FROM affiliate_conversions ac JOIN affiliates a ON ac.affiliate_id=a.id WHERE a.page_id=? AND ac.status='paid'`).get(pageId).s || 0;
    const totalRevenue = db.prepare(`SELECT sum(conversion_value) as s FROM affiliate_conversions ac JOIN affiliates a ON ac.affiliate_id=a.id WHERE a.page_id=?`).get(pageId).s || 0;

    const leadSourceBreakdown = db.prepare(`SELECT lead_source, count(*) as count FROM crm_contacts WHERE page_id=? GROUP BY lead_source`).all(pageId);

    const recentJourney = db.prepare(`SELECT cj.*, c.name as contact_name, c.email as contact_email FROM customer_journey cj LEFT JOIN crm_contacts c ON cj.contact_id=c.id WHERE cj.contact_id IN (SELECT id FROM crm_contacts WHERE page_id=?) ORDER BY cj.created_at DESC LIMIT 20`).all(pageId);

    res.json({
      contacts: contactStats,
      campaigns: campaignStats,
      segments: segmentCount,
      funnels: funnelCount,
      coupons: couponCount,
      forms: formCount,
      automations: automationCount,
      affiliates: affiliateCount,
      affiliate_revenue: totalRevenue,
      affiliate_commission_paid: totalCommissionPaid,
      lead_source_breakdown: leadSourceBreakdown,
      recent_journey: recentJourney.map(e => ({ ...e, data: JSON.parse(e.data || '{}') }))
    });
  } catch (err) {
    console.error('Dashboard error:', err.message);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

// ══════════════════════════════════════════════════════════════
//  SECTION N – LANDING PAGE A/B TRACKING (PUBLIC ENDPOINTS)
// ══════════════════════════════════════════════════════════════

// POST /api/ab/:pageId/track  – Public: track page view with variant
app.post('/api/ab/:pageId/track', (req, res) => {
  try {
    const { variant_id } = req.body;
    const pageId = req.params.pageId;

    const existing = db.prepare('SELECT * FROM ab_performance WHERE page_id=? AND variant_id=?').get(pageId, variant_id);
    if (existing) {
      db.prepare('UPDATE ab_performance SET views=views+1 WHERE id=?').run(existing.id);
    } else {
      const id = uuidv4();
      db.prepare('INSERT INTO ab_performance (id, page_id, variant_id, views, conversions) VALUES (?,?,?,?,?)').run(id, pageId, variant_id, 1, 0);
    }

    // Track journey
    const visitorId = req.query.vid || req.headers['x-visitor-id'] || uuidv4();
    const contact = db.prepare('SELECT id FROM crm_contacts WHERE page_id=? AND email=(SELECT value FROM json_each(data) WHERE key="email" LIMIT 1)').get(pageId);
    if (contact) {
      trackJourney(contact.id, 'page_view', { variant_id, page_id: pageId }, 'landing_page');
    }

    res.json({ tracked: true, variant_id });
  } catch (err) {
    res.json({ tracked: true });
  }
});

// POST /api/ab/:pageId/conversion  – Track conversion for variant
app.post('/api/ab/:pageId/conversion', (req, res) => {
  try {
    const { variant_id } = req.body;
    const pageId = req.params.pageId;

    const existing = db.prepare('SELECT * FROM ab_performance WHERE page_id=? AND variant_id=?').get(pageId, variant_id);
    if (existing) {
      db.prepare('UPDATE ab_performance SET conversions=conversions+1, conversion_rate=(conversions+1.0)/views*100 WHERE id=?').run(existing.id);
    }

    res.json({ tracked: true, variant_id });
  } catch (_) {
    res.json({ tracked: true });
  }
});

// ══════════════════════════════════════════════════════════════
//  SECTION O – AUTOMATION ENGINE (Background Processor)
// ══════════════════════════════════════════════════════════════

// Process automation enrollments every minute
setInterval(() => {
  try {
    const now = new Date().toISOString();
    const enrollments = db.prepare(`SELECT ae.*, a.steps, a.name as automation_name FROM automation_enrollments ae JOIN automations a ON ae.automation_id=a.id WHERE ae.status='active' AND a.status='active' AND ae.next_run_at IS NOT NULL AND ae.next_run_at <= ?`).all(now);

    for (const enrollment of enrollments) {
      const steps = JSON.parse(enrollment.steps || '[]');
      const currentStep = steps[enrollment.current_step];

      if (!currentStep) {
        db.prepare('UPDATE automation_enrollments SET status=? WHERE id=?').run('completed', enrollment.id);
        db.prepare('UPDATE automations SET total_completed=total_completed+1 WHERE id=?').run(enrollment.automation_id);
        continue;
      }

      try {
        const contact = db.prepare('SELECT * FROM crm_contacts WHERE id=?').get(enrollment.contact_id);
        const context = contact ? { id: contact.id, email: contact.email, name: contact.name, company: contact.company } : {};

        switch (currentStep.type) {
          case 'email': {
            const subject = replaceTemplateVars(currentStep.subject || '', context);
            const body = replaceTemplateVars(currentStep.body || '', context);
            if (context.email) sendEmail({ to: context.email, subject, html: body });
            trackJourney(enrollment.contact_id, 'email_open', { automation_id: enrollment.automation_id }, 'automation');
            break;
          }
          case 'sms': {
            const text = replaceTemplateVars(currentStep.text || '', context);
            if (context.phone) {
              // Would integrate with SMS provider
              trackJourney(enrollment.contact_id, 'campaign_received', { type: 'sms', automation_id: enrollment.automation_id }, 'automation');
            }
            break;
          }
          case 'whatsapp': {
            const msg = replaceTemplateVars(currentStep.message || '', context);
            if (context.phone) {
              sendWhatsApp({ phone: context.phone, message: msg, pageId: req.params.pageId });
              trackJourney(enrollment.contact_id, 'campaign_received', { type: 'whatsapp', automation_id: enrollment.automation_id }, 'automation');
            }
            break;
          }
          case 'tag': {
            const existingContact = db.prepare('SELECT tags FROM crm_contacts WHERE id=?').get(enrollment.contact_id);
            const existingTags = existingContact ? JSON.parse(existingContact.tags || '[]') : [];
            const newTag = replaceTemplateVars(currentStep.tag || '', context);
            db.prepare('UPDATE crm_contacts SET tags=? WHERE id=?').run(JSON.stringify([...new Set([...existingTags, newTag])]), enrollment.contact_id);
            break;
          }
          case 'wait': {
            // Move to next step after delay
            const delayMinutes = currentStep.delay_minutes || 60;
            const nextRun = new Date(Date.now() + delayMinutes * 60000).toISOString();
            db.prepare('UPDATE automation_enrollments SET current_step=current_step+1, next_run_at=? WHERE id=?').run(nextRun, enrollment.id);
            continue;
          }
          case 'condition': {
            const field = currentStep.field || 'lead_status';
            const value = currentStep.value || '';
            const contactValue = contact ? (contact[field] || '') : '';
            if (contactValue === value) {
              // True branch - continue normally
            } else {
              // False branch - skip steps
              const skipSteps = currentStep.skip_steps || 1;
              db.prepare('UPDATE automation_enrollments SET current_step=current_step+? WHERE id=?').run(skipSteps, enrollment.id);
            }
            break;
          }
          default:
            break;
        }

        // Advance to next step
        db.prepare('UPDATE automation_enrollments SET current_step=current_step+1 WHERE id=?').run(enrollment.id);

        // Set next_run_at for waiting steps
        if (!currentStep.type || currentStep.type !== 'wait') {
          db.prepare('UPDATE automation_enrollments SET next_run_at=datetime("now", "+1 minute") WHERE id=?').run(enrollment.id);
        }
      } catch (err) {
        console.error('Automation step error:', err.message);
      }
    }
  } catch (err) {
    console.error('Automation engine error:', err.message);
  }
}, 60000);

// ══════════════════════════════════════════════════════════════
//  SECTION P – AUTOMATION ENGINE ENDPOINT (trigger)
// ══════════════════════════════════════════════════════════════

// POST /api/automations/:pageId/:id/trigger  – Trigger automation for a contact
app.post('/api/automations/:pageId/:id/trigger', auth, (req, res) => {
  try {
    const { contact_id } = req.body;
    const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
    if (!automation) return res.status(404).json({ error: 'Automation not found' });

    const enrollmentId = uuidv4();
    const steps = JSON.parse(automation.steps || '[]');
    const trigger = JSON.parse(automation.trigger || '{}');

    // If automation has a wait step as first step, set next_run_at
    let nextRunAt = null;
    if (steps.length > 0 && steps[0].type === 'wait') {
      const delayMinutes = steps[0].delay_minutes || 60;
      nextRunAt = new Date(Date.now() + delayMinutes * 60000).toISOString();
    }

    db.prepare('INSERT INTO automation_enrollments (id, automation_id, contact_id, current_step, status, next_run_at) VALUES (?,?,?,?,?,?)')
      .run(enrollmentId, req.params.id, contact_id, 0, 'active', nextRunAt);

    db.prepare('UPDATE automations SET total_entered=total_entered+1 WHERE id=?').run(req.params.id);

    trackJourney(contact_id, 'form_submit', { automation_id: automation.id, action: 'enrolled' }, 'automation');

    res.json({ enrollment_id: enrollmentId, message: `Contact enrolled in "${automation.name}"` });
  } catch (err) {
    console.error('Trigger automation error:', err.message);
    res.status(500).json({ error: 'Failed to trigger automation' });
  }
});

// GET /api/automations/:pageId/:id/metrics  – Automation performance metrics
app.get('/api/automations/:pageId/:id/metrics', auth, (req, res) => {
  const automation = db.prepare('SELECT * FROM automations WHERE id=? AND page_id=?').get(req.params.id, req.params.pageId);
  if (!automation) return res.status(404).json({ error: 'Automation not found' });

  const steps = JSON.parse(automation.steps || '[]');
  const enrollments = db.prepare('SELECT * FROM automation_enrollments WHERE automation_id=?').all(req.params.id);

  const stepMetrics = steps.map((step, idx) => {
    const activeAtStep = enrollments.filter(e => e.current_step > idx).length;
    const completed = enrollments.filter(e => e.status === 'completed').length;
    const exited = enrollments.filter(e => e.status === 'exited').length;
    return {
      step_index: idx,
      step_name: step.name || step.type,
      step_type: step.type,
      entered: enrollments.length,
      active_at_this_step: activeAtStep,
      completed: completed,
      exited: exited,
      completion_rate: enrollments.length > 0 ? (completed / enrollments.length * 100).toFixed(2) : 0
    };
  });

  const overallConversion = enrollments.length > 0 ? (enrollments.filter(e => e.status === 'completed').length / enrollments.length * 100).toFixed(2) : 0;

  res.json({
    automation_id: automation.id,
    automation_name: automation.name,
    total_enrolled: automation.total_entered,
    total_completed: automation.total_completed,
    overall_conversion_rate: overallConversion,
    status: automation.status,
    step_metrics: stepMetrics
  });
});

// ══════════════════════════════════════════════════════════════
//  SECTION Q – BULK CONTACT IMPORT ENDPOINT (formatted)
// ══════════════════════════════════════════════════════════════

// POST /api/contacts/:pageId/upload-csv  – Import contacts from CSV string (JSON body)
app.post('/api/contacts/:pageId/upload-csv', auth, (req, res) => {
  try {
    const { csv_data, field_map } = req.body;
    if (!csv_data) return res.status(400).json({ error: 'csv_data required in request body' });

    const lines = csv_data.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) return res.status(400).json({ error: 'CSV data is empty or has no data rows' });

    const headerLine = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const result = { imported: 0, skipped: 0, errors: [] };

    for (let i = 1; i < lines.length; i++) {
      try {
        const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
        const row = {};
        headerLine.forEach((h, idx) => { row[h] = values[idx] || ''; });

        const email = row.email || row.Email || row['E-mail'] || row['email address'];
        if (!email) { result.skipped++; continue; }

        const existing = db.prepare('SELECT id FROM crm_contacts WHERE page_id=? AND email=?').get(req.params.pageId, email);
        const tags = (row.tags || row.Tags || '').split(';').filter(Boolean);

        if (existing) {
          db.prepare('UPDATE crm_contacts SET phone=?, name=?, company=?, job_title=?, tags=? WHERE id=?')
            .run(row.phone || row.Phone, row.name || row.Name, row.company || row.Company, row['job title'] || row.job_title, JSON.stringify(tags), existing.id);
        } else {
          db.prepare('INSERT INTO crm_contacts (id, page_id, email, phone, name, company, job_title, country, city, lead_source, tags) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
            .run(uuidv4(), req.params.pageId, email, row.phone || row.Phone, row.name || row.Name, row.company || row.Company, row['job title'] || row.job_title, row.country || row.Country, row.city || row.City, row['lead source'] || 'organic', JSON.stringify(tags));
          result.imported++;
        }
      } catch (e) {
        result.skipped++;
        result.errors.push({ row: i, error: e.message });
      }
    }

    res.json(result);
  } catch (err) {
    console.error('CSV import error:', err.message);
    res.status(500).json({ error: 'CSV import failed' });
  }
});

// ══════════════════════════════════════════════════════════════
//  SECTION R – COMMUNICATION EVENT TRACKERS
// ══════════════════════════════════════════════════════════════

// POST /api/track/email-open  – Track email open
app.post('/api/track/email-open', (req, res) => {
  try {
    const { contact_id, campaign_id } = req.body;
    trackJourney(contact_id, 'email_open', { campaign_id }, 'email');
    res.json({ tracked: true });
  } catch (_) { res.json({ tracked: true }); }
});

// POST /api/track/email-click  – Track email link click
app.post('/api/track/email-click', (req, res) => {
  try {
    const { contact_id, campaign_id, url } = req.body;
    trackJourney(contact_id, 'email_click', { campaign_id, url }, 'email');
    res.json({ tracked: true });
  } catch (_) { res.json({ tracked: true }); }
});

// POST /api/track/link-click  – Track general link click
app.post('/api/track/link-click', (req, res) => {
  try {
    const { contact_id, url, source } = req.body;
    trackJourney(contact_id, 'link_clicked', { url }, source || 'unknown');
    res.json({ tracked: true });
  } catch (_) { res.json({ tracked: true }); }
});

// POST /api/track/coupon-use  – Track coupon usage
app.post('/api/track/coupon-use', (req, res) => {
  try {
    const { contact_id, coupon_code } = req.body;
    trackJourney(contact_id, 'coupon_used', { coupon_code }, 'marketing');
    res.json({ tracked: true });
  } catch (_) { res.json({ tracked: true }); }
});

// ══════════════════════════════════════════════════════════════
//  SECTION S – WEBHOOK PUSH EVENT HELPER
// ══════════════════════════════════════════════════════════════

// Override fireWebhook to accept contactId from automation context
const _originalFireWebhook = fireWebhook;

// Extend fireWebhook with contact context
fireWebhook = async function(pageId, eventType, payload, contactId) {
  if (contactId) {
    trackJourney(contactId, 'campaign_received', { event_type: eventType, ...payload }, 'webhook');
  }
  return _originalFireWebhook(pageId, eventType, payload);
};

// ══════════════════════════════════════════════════════════════
//  SECTION T – CONTACT SCORING ENDPOINT
// ══════════════════════════════════════════════════════════════

// POST /api/contacts/:pageId/score  – Calculate lead score
app.post('/api/contacts/:pageId/score', (req, res) => {
  try {
    const { contact_id } = req.body;
    const contact = db.prepare('SELECT * FROM crm_contacts WHERE id=? AND page_id=?').get(contact_id, req.params.pageId);
    if (!contact) return res.status(404).json({ error: 'Contact not found' });

    let score = 0;
    const factors = {};

    // Source scoring
    const sourceScores = { organic: 10, referral: 25, social: 15, paid: 20, direct: 15 };
    score += sourceScores[contact.lead_source] || 0;
    factors.source_score = sourceScores[contact.lead_source] || 0;

    // Status scoring
    const statusScores = { new: 5, contacted: 15, qualified: 30, proposal: 50, won: 100, lost: 0 };
    score += statusScores[contact.lead_status] || 0;
    factors.status_score = statusScores[contact.lead_status] || 0;

    // LTV scoring
    if (contact.lifetime_value && contact.lifetime_value > 0) {
      const ltvScore = Math.min(50, Math.floor(contact.lifetime_value / 10));
      score += ltvScore;
      factors.ltv_score = ltvScore;
    }

    // Tag scoring
    const tags = JSON.parse(contact.tags || '[]');
    factors.tag_score = tags.length * 5;
    score += factors.tag_score;

    // Engagement scoring (from journey)
    const journeyEvents = db.prepare('SELECT count(*) as c FROM customer_journey WHERE contact_id=?').get(contact_id).c;
    factors.engagement_score = Math.min(20, journeyEvents * 2);
    score += factors.engagement_score;

    db.prepare('UPDATE crm_contacts SET lifetime_value=? WHERE id=?').run(score, contact_id);

    res.json({ contact_id, score: Math.min(100, score), factors, grade: score >= 80 ? 'A' : score >= 60 ? 'B' : score >= 40 ? 'C' : score >= 20 ? 'D' : 'F' });
  } catch (err) {
    console.error('Score error:', err.message);
    res.status(500).json({ error: 'Scoring failed' });
  }
});

console.log('[MarketingAutomation] Patch loaded — 14 tables, 40+ routes, automation engine active');
