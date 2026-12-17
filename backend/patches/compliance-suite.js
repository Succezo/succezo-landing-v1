// ============================================================
//  BOOKME BACKEND – Compliance, GDPR & Customer Privacy Suite
//  Appended to server.js BEFORE server.listen()
//
//  Features:
//    1.  Consent Records (granular per category)
//    2.  Cookie Preferences storage
//    3.  Data Subject Request workflow (access/rectification/erasure/portability/restriction/objection)
//    4.  Privacy Policy versioning per page
//    5.  Cookie Consent Banner endpoint
//    6.  Full GDPR routes (consent, withdraw, data-request, export, delete, cookie-preferences, privacy-policy, DPA, breach-report)
//    7.  Data Retention Policies
//    8.  Retention Scheduler (auto-delete / anonymize / archive)
//    9.  Consent middleware (blocks tracking without consent)
//   10.  Cookie banner HTML injection middleware
//   11.  Data minimization middleware (strips PII when not consented)
//   12.  Right-to-be-forgotten cascade-all-tables
//
//  Requires: express, better-sqlite3, uuid, crypto
// ============================================================

'use strict';

let _db = null;
try { ({ app: _app } = require('./server.js')); } catch {}
try { _db = require('./server.js').db; } catch {}
function getDb() {
  if (_db) return _db;
  const Database = require('better-sqlite3');
  const path = require('path');
  _db = new Database(path.join(__dirname, '..', 'data', 'bookme.db'));
  _db.pragma('journal_mode = WAL');
  return _db;
}

let _app = null;
try { _app = require('./server.js').app; } catch {}
function getApp() {
  if (_app) return _app;
  _app = require('./server.js').app;
  return _app;
}

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

// ============================================================
//  SECTION A – SCHEMA
// ============================================================
const COMPLIANCE_SCHEMA = `
  -- ── 1. Consent Records ────────────────────────────────────
  CREATE TABLE IF NOT EXISTS consent_records (
    id              TEXT PRIMARY KEY,
    page_id         TEXT,
    customer_id     TEXT,
    session_id      TEXT,
    consent_type    TEXT NOT NULL CHECK(consent_type IN ('marketing','analytics','necessary','functional','cookies')),
    consent_given   INTEGER DEFAULT 0,
    consent_text    TEXT,
    policy_version  TEXT,
    ip_address      TEXT,
    user_agent      TEXT,
    source          TEXT DEFAULT 'banner',
    withdrawn_at    TEXT,
    created_at      TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_consent_customer ON consent_records(customer_id);
  CREATE INDEX IF NOT EXISTS idx_consent_page ON consent_records(page_id);
  CREATE INDEX IF NOT EXISTS idx_consent_type ON consent_records(consent_type);

  -- ── 2. Cookie Preferences ─────────────────────────────────
  CREATE TABLE IF NOT EXISTS cookie_preferences (
    id            TEXT PRIMARY KEY,
    customer_id   TEXT,
    session_id    TEXT,
    page_id       TEXT,
    preferences   TEXT DEFAULT '{"necessary":true,"marketing":false,"analytics":false,"functional":true}',
    ip_address    TEXT,
    user_agent    TEXT,
    updated_at    TEXT DEFAULT (datetime('now')),
    created_at    TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_cookie_pref_customer ON cookie_preferences(customer_id);
  CREATE INDEX IF NOT EXISTS idx_cookie_pref_session ON cookie_preferences(session_id);

  -- ── 3. Data Subject Requests ──────────────────────────────
  CREATE TABLE IF NOT EXISTS data_subject_requests (
    id              TEXT PRIMARY KEY,
    page_id         TEXT,
    customer_id     TEXT NOT NULL,
    request_type    TEXT NOT NULL CHECK(request_type IN ('access','rectification','erasure','portability','restriction','objection')),
    status          TEXT DEFAULT 'pending' CHECK(status IN ('pending','processing','completed','rejected')),
    request_data    TEXT DEFAULT '{}',
    processed_data  TEXT DEFAULT '{}',
    rejection_reason TEXT,
    assigned_to     TEXT,
    completed_at    TEXT,
    due_at          TEXT,
    created_at      TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_dsr_customer ON data_subject_requests(customer_id);
  CREATE INDEX IF NOT EXISTS idx_dsr_status ON data_subject_requests(status);

  -- ── 4. Privacy Policies ───────────────────────────────────
  CREATE TABLE IF NOT EXISTS privacy_policies (
    id              TEXT PRIMARY KEY,
    page_id         TEXT,
    version         TEXT NOT NULL,
    title           TEXT,
    content         TEXT,
    effective_date  TEXT,
    language        TEXT DEFAULT 'en',
    is_current      INTEGER DEFAULT 0,
    created_at      TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_pp_page ON privacy_policies(page_id);

  -- ── 7. Data Retention Policies ────────────────────────────
  CREATE TABLE IF NOT EXISTS data_retention_policies (
    id              TEXT PRIMARY KEY,
    page_id         TEXT,
    data_type       TEXT NOT NULL,
    retention_days  INTEGER NOT NULL,
    action          TEXT DEFAULT 'delete' CHECK(action IN ('anonymize','delete','archive')),
    auto_execute    INTEGER DEFAULT 1,
    last_run_at     TEXT,
    enabled         INTEGER DEFAULT 1,
    created_at      TEXT DEFAULT (datetime('now')),
    updated_at      TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_retention_page ON data_retention_policies(page_id);

  -- ── Audit trail for compliance events ─────────────────────
  CREATE TABLE IF NOT EXISTS compliance_audit (
    id            TEXT PRIMARY KEY,
    event         TEXT NOT NULL,
    actor         TEXT,
    customer_id   TEXT,
    request_id    TEXT,
    details       TEXT DEFAULT '{}',
    ip_address    TEXT,
    created_at    TEXT DEFAULT (datetime('now'))
  );
`;

function initSchema() {
  const db = getDb();
  db.exec(COMPLIANCE_SCHEMA);
  // Seed default retention policies if empty
  const count = db.prepare('SELECT COUNT(*) AS c FROM data_retention_policies').get().c;
  if (count === 0) {
    const ins = db.prepare(`INSERT INTO data_retention_policies
      (id, page_id, data_type, retention_days, action, auto_execute, enabled)
      VALUES (?, ?, ?, ?, ?, 1, 1)`);
    const defaults = [
      [null, 'bookings',           1095, 'anonymize'], // 3 years
      [null, 'analytics_events',   365,  'anonymize'], // 1 year
      [null, 'chat_messages',      730,  'archive'],   // 2 years
      [null, 'submissions',         730, 'anonymize'],
      [null, 'consent_records',    2555, 'delete'],     // 7 years for legal proof
      [null, 'communication_logs',  365, 'archive'],
      [null, 'crm_contacts',       1095, 'anonymize']
    ];
    for (const d of defaults) {
      ins.run(uuidv4(), ...d);
    }
  }
  // Seed default privacy policy if missing (global)
  const pp = db.prepare('SELECT COUNT(*) AS c FROM privacy_policies').get().c;
  if (pp === 0) {
    db.prepare(`INSERT INTO privacy_policies (id, page_id, version, title, content, effective_date, is_current)
      VALUES (?, NULL, ?, ?, ?, datetime('now'), 1)`).run(
        uuidv4(), '1.0.0', 'Default Privacy Policy',
        defaultPrivacyPolicyText()
      );
  }
}

function defaultPrivacyPolicyText() {
  return [
    '# Privacy Policy',
    '',
    '**Last updated:** ' + new Date().toISOString().slice(0, 10),
    '',
    '## 1. Who We Are',
    'We operate the website and services accessible through our booking platform ("Service"). ' +
    'This privacy policy explains how we collect, use, disclose, and safeguard your information when you visit our Service.',
    '',
    '## 2. Information We Collect',
    '### Personal Information You Disclose',
    '- Name, email address, phone number — provided when booking or contacting us',
    '- Payment information — processed by PCI-compliant third-party processors (we do not store card numbers)',
    '- Profile data you choose to provide',
    '',
    '### Information Collected Automatically',
    '- IP address, browser type, device identifiers',
    '- Pages visited, time spent, referring pages',
    '- Cookies and similar tracking technologies (see Cookie Preferences)',
    '',
    '## 3. How We Use Your Information',
    '- To provide and maintain the Service',
    '- To process bookings and transactions',
    '- To send transactional communications (confirmations, reminders)',
    '- To send marketing communications (only with your consent)',
    '- To comply with legal obligations',
    '',
    '## 4. Legal Bases (GDPR Art. 6)',
    '- **Consent** — for marketing, analytics, non-essential cookies',
    '- **Contract** — to fulfil a booking or purchase',
    '- **Legal obligation** — for tax, accounting, regulatory retention',
    '- **Legitimate interests** — for service security and fraud prevention',
    '',
    '## 5. Your Rights (GDPR)',
    'You have the right to access, rectify, erase, restrict processing of, object to processing of, and port your personal data. ' +
    'Contact us through the Privacy Center to exercise any of these rights. We respond within 30 days.',
    '',
    '## 6. Data Retention',
    'We retain personal data only as long as needed for the purposes described or as required by law. ' +
    'Detailed retention periods are listed in our Data Retention Policy.',
    '',
    '## 7. International Transfers',
    'Your data may be processed in countries outside your residence. Where required, we use Standard Contractual Clauses.',
    '',
    '## 8. Children',
    'Our Service is not directed to children under 16. We do not knowingly collect data from children.',
    '',
    '## 9. Security',
    'We use industry-standard measures (encryption in transit, hashed credentials, access controls) to protect your data.',
    '',
    '## 10. Contact',
    'For any privacy questions or to exercise your rights, use the Privacy Center in your customer portal or contact our Data Protection Officer.',
    ''
  ].join('\n');
}

// ============================================================
//  SECTION B – UTILITIES
// ============================================================
function ipFromReq(req) {
  return (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim()
    || req.socket?.remoteAddress
    || '';
}
function uaFromReq(req) { return (req.headers['user-agent'] || '').slice(0, 500); }
function nowIso() { return new Date().toISOString(); }
function parseJSON(s, fb) { try { return JSON.parse(s); } catch { return fb; } }

function auditEvent(event, { actor = null, customer_id = null, request_id = null, details = {}, ip = '' } = {}) {
  try {
    getDb().prepare(`INSERT INTO compliance_audit (id,event,actor,customer_id,request_id,details,ip_address)
      VALUES (?,?,?,?,?,?,?)`).run(uuidv4(), event, actor, customer_id, request_id, JSON.stringify(details), ip);
  } catch (e) {
    // Audit must never break the request
    console.error('[compliance] audit failed:', e.message);
  }
}

function hashIdentifier(id) {
  if (!id) return null;
  return crypto.createHash('sha256').update(String(id)).digest('hex').slice(0, 32);
}

// Extract a stable customer ID from a request — checks common headers, query, body
function extractCustomerId(req) {
  return (
    req.headers['x-customer-id'] ||
    req.body?.customer_id ||
    req.query?.customer_id ||
    req.session?.customer_id ||
    null
  );
}

// Cascade-delete every trace of a customer across known tables
function eraseCustomerData(customer_id, { anonymize = false } = {}) {
  const db = getDb();
  const tx = db.transaction(() => {
    const anon = anonymize
      ? { visitor_name: 'Deleted', visitor_email: null, visitor_phone: null, notes: null }
      : null;

    // Direct customer_id columns
    const direct = [
      'submissions', 'bookings', 'chat_messages', 'chats', 'blackouts', 'crm_contacts',
      'consent_records', 'cookie_preferences', 'data_subject_requests'
    ];
    for (const t of direct) {
      try {
        if (anon && t === 'bookings') {
          db.prepare(`UPDATE bookings SET visitor_name=?, visitor_email=?, visitor_phone=?, notes=? WHERE visitor_email IN (SELECT email FROM crm_contacts WHERE id=?)`)
            .run('Deleted', null, null, null, customer_id);
        } else {
          db.prepare(`DELETE FROM ${t} WHERE customer_id = ?`).run(customer_id);
        }
      } catch (e) { /* column may not exist */ }
    }

    // Email-keyed sweeps (most PII lives in submissions/bookings by email)
    const emailRows = db.prepare('SELECT email FROM crm_contacts WHERE id=?').all(customer_id);
    const emails = emailRows.map(r => r.email).filter(Boolean);

    // PII tables that hold email without a customer_id FK
    const piiSweep = [
      { tbl: 'submissions', col: 'data', fmt: 'json' },
      { tbl: 'bookings', col: 'visitor_email' },
      { tbl: 'chats', col: 'visitor_email' },
      { tbl: 'notifications', col: 'payload' }
    ];
    for (const t of piiSweep) {
      try {
        if (t.fmt === 'json') {
          for (const email of emails) {
            db.prepare(`UPDATE ${t.tbl} SET ${t.col} = json_replace(${t.col}, '$.email', NULL, '$.email_address', NULL) WHERE json_extract(${t.col}, '$.email') = ?`)
              .run(email);
          }
        } else if (emails.length) {
          const placeholders = emails.map(() => '?').join(',');
          if (anon) {
            db.prepare(`UPDATE ${t.tbl} SET ${t.col}=NULL WHERE ${t.col} IN (${placeholders})`).run(...emails);
          } else {
            db.prepare(`DELETE FROM ${t.tbl} WHERE ${t.col} IN (${placeholders})`).run(...emails);
          }
        }
      } catch (e) { /* table or column may not exist */ }
    }
  });
  tx();
}

// ============================================================
//  SECTION C – MIDDLEWARES
// ============================================================

/** 9. Consent middleware — populates req.consent */
function consentMiddleware() {
  return (req, res, next) => {
    const db = getDb();
    const cid = extractCustomerId(req);
    const sid = req.headers['x-session-id'] || req.query?.sid || null;

    let prefs = { necessary: true, marketing: false, analytics: false, functional: true };

    if (cid) {
      const row = db.prepare(`SELECT preferences FROM cookie_preferences WHERE customer_id = ? ORDER BY updated_at DESC LIMIT 1`).get(cid);
      if (row) prefs = { ...prefs, ...parseJSON(row.preferences, prefs) };
    } else if (sid) {
      const row = db.prepare(`SELECT preferences FROM cookie_preferences WHERE session_id = ? ORDER BY updated_at DESC LIMIT 1`).get(sid);
      if (row) prefs = { ...prefs, ...parseJSON(row.preferences, prefs) };
    } else if (req.headers.cookie) {
      // Try a known consent cookie
      const m = req.headers.cookie.match(/(?:^|;\s*)bookme_consent=([^;]+)/);
      if (m) {
        try { prefs = { ...prefs, ...JSON.parse(decodeURIComponent(m[1])) }; } catch {}
      }
    }

    req.consent = prefs;
    res.locals.consent = prefs;
    next();
  };
}

/** 11. Data-minimization middleware — strips PII if consent missing */
function dataMinimizationMiddleware() {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = function patchedJson(body) {
      try {
        const consent = res.locals.consent || req.consent || { analytics: false, marketing: false };
        body = scrubPII(body, consent);
      } catch {}
      return originalJson(body);
    };
    next();
  };
}
function scrubPII(value, consent) {
  if (!consent) return value;
  const stripEmail = !consent.marketing && !consent.analytics;
  const stripIp    = !consent.analytics;
  const stripPhone = !consent.marketing;

  function walk(v) {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out = {};
      for (const [k, val] of Object.entries(v)) {
        const lk = k.toLowerCase();
        if (stripEmail && (lk === 'email' || lk === 'email_address' || lk === 'visitor_email')) {
          out[k] = '[redacted]';
        } else if (stripPhone && (lk === 'phone' || lk === 'visitor_phone' || lk === 'phone_number')) {
          out[k] = '[redacted]';
        } else if (stripIp && (lk === 'ip' || lk === 'ip_address')) {
          out[k] = '[redacted]';
        } else {
          out[k] = walk(val);
        }
      }
      return out;
    }
    return v;
  }
  return walk(value);
}

/** 10. Cookie banner HTML injection — only for HTML page responses */
function cookieBannerInjectionMiddleware() {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    const accepts = (req.headers.accept || '').toLowerCase();
    if (!accepts.includes('text/html')) return next();

    const originalSend = res.send.bind(res);
    res.send = function patchedSend(body) {
      try {
        if (typeof body === 'string' && body.includes('</body>') && res.statusCode === 200) {
          const banner = renderCookieBannerHTML(req);
          body = body.replace('</body>', banner + '\n</body>');
        }
      } catch (e) { /* never break the response */ }
      return originalSend(body);
    };
    next();
  };
}
function renderCookieBannerHTML(req) {
  return `
<div id="bookme-cookie-banner" data-page-id="${req.params?.pageId || req.query?.pageId || ''}" style="display:none"></div>
<script src="/bookme-cookie-banner.js" defer></script>
`.trim();
}

// ============================================================
//  SECTION D – RETENTION SCHEDULER
// ============================================================

/** Run every policy whose retention period has elapsed for its data_type */
function runRetentionPolicies() {
  const db = getDb();
  const policies = db.prepare(`SELECT * FROM data_retention_policies WHERE enabled = 1 AND auto_execute = 1`).all();
  const summary = [];

  for (const p of policies) {
    try {
      const cutoff = new Date(Date.now() - p.retention_days * 86400 * 1000).toISOString();
      let affected = 0;

      switch (p.data_type) {
        case 'bookings': {
          if (p.action === 'delete') {
            const r = db.prepare(`DELETE FROM bookings WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          } else if (p.action === 'anonymize') {
            const r = db.prepare(`UPDATE bookings SET visitor_name='Anonymized', visitor_email=NULL, visitor_phone=NULL, notes=NULL WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          } else if (p.action === 'archive') {
            // Move to bookings_archive if it exists; else skip
            affected = archiveRows('bookings', cutoff);
          }
          break;
        }
        case 'analytics_events': {
          if (p.action === 'anonymize') {
            const r = db.prepare(`UPDATE analytics_events SET visitor_id = NULL, ip_address = NULL, user_agent = NULL WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          } else if (p.action === 'delete') {
            const r = db.prepare(`DELETE FROM analytics_events WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          }
          break;
        }
        case 'chat_messages':
        case 'communication_logs': {
          if (p.action === 'archive') affected = archiveRows('chat_messages', cutoff);
          else if (p.action === 'delete') {
            const r = db.prepare(`DELETE FROM chat_messages WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          }
          break;
        }
        case 'submissions': {
          if (p.action === 'anonymize') {
            const r = db.prepare(`UPDATE submissions SET data = json_set(data, '$.email', NULL, '$.phone', NULL, '$.name', NULL) WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          } else {
            const r = db.prepare(`DELETE FROM submissions WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          }
          break;
        }
        case 'consent_records': {
          if (p.action === 'delete') {
            const r = db.prepare(`DELETE FROM consent_records WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          }
          break;
        }
        case 'crm_contacts': {
          if (p.action === 'anonymize') {
            const r = db.prepare(`UPDATE crm_contacts SET name='Anonymized', email=NULL, phone=NULL, company=NULL, job_title=NULL, notes=NULL WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          } else {
            const r = db.prepare(`DELETE FROM crm_contacts WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          }
          break;
        }
        default: {
          // Generic: attempt best-effort delete on a table with matching name
          try {
            const r = db.prepare(`DELETE FROM ${p.data_type} WHERE datetime(created_at) < datetime(?)`).run(cutoff);
            affected = r.changes;
          } catch {}
        }
      }

      db.prepare(`UPDATE data_retention_policies SET last_run_at = datetime('now') WHERE id = ?`).run(p.id);
      auditEvent('retention.run', { details: { policy_id: p.id, data_type: p.data_type, action: p.action, affected } });
      summary.push({ policy_id: p.id, data_type: p.data_type, action: p.action, affected });
    } catch (e) {
      summary.push({ policy_id: p.id, error: e.message });
    }
  }
  return summary;
}

function archiveRows(table, cutoffIso) {
  const db = getDb();
  try {
    const archiveName = `${table}_archive`;
    db.exec(`CREATE TABLE IF NOT EXISTS ${archiveName} AS SELECT * FROM ${table} WHERE 0`);
    const cols = db.prepare(`PRAGMA table_info(${table})`).all().map(c => c.name);
    const colList = cols.join(', ');
    const insert = db.prepare(`INSERT INTO ${archiveName} (${colList}) SELECT ${colList} FROM ${table} WHERE datetime(created_at) < datetime(?)`);
    const tx = db.transaction(() => {
      insert.run(cutoffIso);
      return db.prepare(`DELETE FROM ${table} WHERE datetime(created_at) < datetime(?)`).run(cutoffIso);
    });
    return tx().changes;
  } catch (e) {
    return 0;
  }
}

let retentionTimer = null;
function startRetentionScheduler(intervalHours = 24) {
  if (retentionTimer) return;
  const tick = () => {
    try {
      const summary = runRetentionPolicies();
      if (summary.length) console.log('[compliance] retention run:', summary);
    } catch (e) {
      console.error('[compliance] retention error:', e.message);
    }
  };
  // Run once at boot, then on interval
  setTimeout(tick, 10_000);
  retentionTimer = setInterval(tick, intervalHours * 3600 * 1000);
}

// ============================================================
//  SECTION E – ROUTES
// ============================================================
function registerRoutes() {
  const app = getApp();
  const router = express.Router();

  // ── Cookie Consent Banner ───────────────────────────────────
  router.get('/cookie-consent/:pageId', (req, res) => {
    const db = getDb();
    const { pageId } = req.params;
    const policy = db.prepare(`SELECT version, content FROM privacy_policies
      WHERE (page_id = ? OR page_id IS NULL) AND is_current = 1
      ORDER BY page_id DESC LIMIT 1`).get(pageId);
    res.json({
      banner: {
        title: 'We value your privacy',
        body: 'We use cookies to enhance your experience, analyse traffic, and personalise content. ' +
              'You can accept all, reject non-essential, or customise preferences.',
        policy_link: '/privacy',
        policy_version: policy?.version || '1.0.0'
      },
      categories: [
        { id: 'necessary', label: 'Strictly Necessary', required: true,
          description: 'Required for core site functionality such as security, session, and accessibility.' },
        { id: 'functional', label: 'Functional', required: false,
          description: 'Remembers choices you make such as language, region, and chat widget state.' },
        { id: 'analytics', label: 'Analytics', required: false,
          description: 'Helps us understand how visitors interact with the site so we can improve it.' },
        { id: 'marketing', label: 'Marketing', required: false,
          description: 'Used to deliver personalised advertisements and measure campaign performance.' }
      ],
      buttons: { accept_all: 'Accept All', reject_all: 'Reject All', customize: 'Customize' }
    });
  });

  // ── GDPR Consent ───────────────────────────────────────────
  router.post('/gdpr/consent', (req, res) => {
    const db = getDb();
    const { customer_id = null, session_id = null, page_id = null,
            consent_type, consent_given, consent_text = null,
            policy_version = null, source = 'banner' } = req.body || {};

    if (!['marketing','analytics','necessary','functional','cookies'].includes(consent_type)) {
      return res.status(400).json({ error: 'Invalid consent_type' });
    }
    const id = uuidv4();
    db.prepare(`INSERT INTO consent_records
      (id, page_id, customer_id, session_id, consent_type, consent_given, consent_text, policy_version, ip_address, user_agent, source)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(
        id, page_id, customer_id, session_id,
        consent_type, consent_given ? 1 : 0, consent_text, policy_version,
        ipFromReq(req), uaFromReq(req), source
      );
    auditEvent('consent.recorded', { customer_id, details: { consent_type, consent_given: !!consent_given } });
    res.json({ success: true, id });
  });

  router.post('/gdpr/consent/withdraw', (req, res) => {
    const db = getDb();
    const { customer_id, consent_type } = req.body || {};
    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });

    db.prepare(`UPDATE consent_records SET withdrawn_at = datetime('now')
      WHERE customer_id = ? AND consent_type = ? AND withdrawn_at IS NULL`)
      .run(customer_id, consent_type);

    // Also reflect in current cookie preferences
    if (consent_type) {
      const cur = db.prepare(`SELECT preferences FROM cookie_preferences WHERE customer_id = ?`).get(customer_id);
      if (cur) {
        const prefs = { ...parseJSON(cur.preferences, {}), [consent_type]: false };
        db.prepare(`UPDATE cookie_preferences SET preferences = ?, updated_at = datetime('now') WHERE customer_id = ?`)
          .run(JSON.stringify(prefs), customer_id);
      }
    }
    auditEvent('consent.withdrawn', { customer_id, details: { consent_type } });
    res.json({ success: true });
  });

  router.get('/gdpr/consent/:customerId', (req, res) => {
    const db = getDb();
    const rows = db.prepare(`SELECT consent_type, MAX(created_at) AS last_at, consent_given, withdrawn_at
      FROM consent_records WHERE customer_id = ?
      GROUP BY consent_type`).all(req.params.customerId);
    const status = {};
    for (const r of rows) {
      status[r.consent_type] = {
        given: !!r.consent_given && !r.withdrawn_at,
        last_updated: r.last_at,
        withdrawn_at: r.withdrawn_at
      };
    }
    res.json({ customer_id: req.params.customerId, consents: status });
  });

  // ── Data Subject Request ───────────────────────────────────
  router.post('/gdpr/data-request', (req, res) => {
    const db = getDb();
    const { customer_id, page_id = null, request_type, request_data = {}, customer_email = null } = req.body || {};
    if (!customer_id) return res.status(400).json({ error: 'customer_id required' });
    if (!['access','rectification','erasure','portability','restriction','objection'].includes(request_type)) {
      return res.status(400).json({ error: 'Invalid request_type' });
    }
    const id = uuidv4();
    // GDPR mandates response within 30 days
    const due = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
    db.prepare(`INSERT INTO data_subject_requests (id, page_id, customer_id, request_type, request_data, status, due_at)
      VALUES (?,?,?,?,?, 'pending', ?)`).run(id, page_id, customer_id, request_type, JSON.stringify(request_data), due);

    auditEvent('dsr.created', { customer_id, request_id: id, details: { request_type, customer_email } });

    // For 'access' or 'portability', process immediately
    if (['access','portability'].includes(request_type)) {
      try {
        const exportData = exportCustomerData(customer_id);
        db.prepare(`UPDATE data_subject_requests SET status='completed', processed_data=?, completed_at=datetime('now') WHERE id=?`)
          .run(JSON.stringify(exportData), id);
        auditEvent('dsr.completed', { customer_id, request_id: id });
      } catch (e) {
        db.prepare(`UPDATE data_subject_requests SET status='processing' WHERE id=?`).run(id);
      }
    }
    // For 'erasure', process immediately
    if (request_type === 'erasure') {
      try {
        eraseCustomerData(customer_id, { anonymize: false });
        const exportData = exportCustomerData(customer_id);
        db.prepare(`UPDATE data_subject_requests SET status='completed', processed_data=?, completed_at=datetime('now') WHERE id=?`)
          .run(JSON.stringify({ erased: true, remaining: exportData }), id);
        auditEvent('dsr.completed', { customer_id, request_id: id, details: { action: 'erasure' } });
      } catch (e) {
        db.prepare(`UPDATE data_subject_requests SET status='processing' WHERE id=?`).run(id);
      }
    }
    res.json({ success: true, id, status: db.prepare('SELECT status FROM data_subject_requests WHERE id=?').get(id)?.status, due_at: due });
  });

  router.get('/gdpr/data-request/:id', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM data_subject_requests WHERE id = ?`).get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    row.request_data = parseJSON(row.request_data, {});
    row.processed_data = parseJSON(row.processed_data, {});
    res.json(row);
  });

  // ── Data Export ────────────────────────────────────────────
  router.post('/gdpr/data-export/:customerId', (req, res) => {
    try {
      const data = exportCustomerData(req.params.customerId);
      auditEvent('gdpr.export', { customer_id: req.params.customerId });
      res.json(data);
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // ── Data Delete (right to be forgotten) ───────────────────
  router.post('/gdpr/data-delete/:customerId', (req, res) => {
    try {
      const before = exportCustomerData(req.params.customerId);
      eraseCustomerData(req.params.customerId, { anonymize: false });
      const after = exportCustomerData(req.params.customerId);
      auditEvent('gdpr.delete', { customer_id: req.params.customerId, details: { before_records: countRecords(before), after_records: countRecords(after) } });
      res.json({ success: true, deleted: true, remaining: after });
    } catch (e) {
      res.status(500).json({ error: e.message });
    }
  });

  // ── Cookie Preferences ─────────────────────────────────────
  router.post('/gdpr/cookie-preferences', (req, res) => {
    const db = getDb();
    const { customer_id = null, session_id = null, page_id = null, preferences } = req.body || {};
    if (!customer_id && !session_id) return res.status(400).json({ error: 'customer_id or session_id required' });

    const safe = sanitizeCookiePrefs(preferences || {});
    const id = uuidv4();

    // Upsert: keep latest per identifier
    if (customer_id) {
      const existing = db.prepare('SELECT id FROM cookie_preferences WHERE customer_id = ?').get(customer_id);
      if (existing) {
        db.prepare(`UPDATE cookie_preferences SET preferences=?, page_id=?, ip_address=?, user_agent=?, updated_at=datetime('now') WHERE id=?`)
          .run(JSON.stringify(safe), page_id, ipFromReq(req), uaFromReq(req), existing.id);
      } else {
        db.prepare(`INSERT INTO cookie_preferences (id,customer_id,session_id,page_id,preferences,ip_address,user_agent) VALUES (?,?,?,?,?,?,?)`)
          .run(id, customer_id, session_id, page_id, JSON.stringify(safe), ipFromReq(req), uaFromReq(req));
      }
    } else {
      db.prepare(`INSERT INTO cookie_preferences (id,session_id,page_id,preferences,ip_address,user_agent) VALUES (?,?,?,?,?,?)`)
        .run(id, session_id, page_id, JSON.stringify(safe), ipFromReq(req), uaFromReq(req));
    }

    // Mirror into consent_records for each non-necessary category
    const consentMap = {
      necessary:  true,   // always
      functional: !!safe.functional,
      analytics:  !!safe.analytics,
      marketing:  !!safe.marketing
    };
    for (const [type, given] of Object.entries(consentMap)) {
      db.prepare(`INSERT INTO consent_records (id,page_id,customer_id,session_id,consent_type,consent_given,ip_address,user_agent,source)
        VALUES (?,?,?,?,?,?,?,?,?)`).run(uuidv4(), page_id, customer_id, session_id, type, given ? 1 : 0, ipFromReq(req), uaFromReq(req), 'cookie-banner');
    }
    auditEvent('cookie.preferences_saved', { customer_id, details: safe });
    res.json({ success: true, preferences: safe });
  });

  router.get('/gdpr/cookie-preferences/:customerId', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM cookie_preferences WHERE customer_id = ? ORDER BY updated_at DESC LIMIT 1`).get(req.params.customerId);
    if (!row) return res.json({ customer_id: req.params.customerId, preferences: { necessary: true, marketing: false, analytics: false, functional: true } });
    row.preferences = parseJSON(row.preferences, {});
    res.json(row);
  });

  // ── Privacy Policy ─────────────────────────────────────────
  router.get('/gdpr/privacy-policy/:pageId', (req, res) => {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM privacy_policies
      WHERE (page_id = ? OR page_id IS NULL) AND is_current = 1
      ORDER BY page_id DESC LIMIT 1`).get(req.params.pageId);
    res.json(row || { content: defaultPrivacyPolicyText(), version: '1.0.0' });
  });

  router.post('/gdpr/privacy-policy', (req, res) => {
    const db = getDb();
    const { page_id = null, version, title = 'Privacy Policy', content, effective_date = null } = req.body || {};
    if (!version || !content) return res.status(400).json({ error: 'version and content required' });

    const tx = db.transaction(() => {
      // Mark previous current as 0
      db.prepare(`UPDATE privacy_policies SET is_current = 0 WHERE (page_id IS ? OR page_id = ?) AND is_current = 1`).run(page_id, page_id);
      const id = uuidv4();
      db.prepare(`INSERT INTO privacy_policies (id,page_id,version,title,content,effective_date,is_current) VALUES (?,?,?,?,?,?,1)`)
        .run(id, page_id, version, title, content, effective_date || nowIso());
      return id;
    });
    const id = tx();
    auditEvent('privacy_policy.updated', { details: { page_id, version } });
    res.json({ success: true, id });
  });

  // ── Data Processing Agreement template ─────────────────────
  router.get('/gdpr/data-processing-agreement', (req, res) => {
    res.json({
      title: 'Data Processing Agreement (DPA) — Template',
      version: '1.0.0',
      effective: nowIso(),
      parties: {
        controller: 'Customer (Data Controller)',
        processor: 'BookMe (Data Processor)'
      },
      sections: {
        subject: 'This DPA governs the processing of personal data on behalf of the Controller by the Processor in connection with the BookMe Service.',
        scope: [
          'Booking and scheduling data',
          'Customer relationship data',
          'Communications (chat, email, SMS)',
          'Analytics and marketing (where consented)'
        ],
        obligations: [
          'Process personal data only on documented instructions of the Controller',
          'Ensure confidentiality of personnel authorised to process the data',
          'Implement appropriate technical and organisational measures (Art. 32)',
          'Engage sub-processors only with prior written consent',
          'Assist the Controller in fulfilling data subject rights',
          'Notify the Controller of any personal data breach within 72 hours',
          'Delete or return all personal data at the end of services'
        ],
        sub_processors: [
          { name: 'Cloud hosting provider', purpose: 'Hosting and storage', location: 'EEA / Adequate jurisdiction' },
          { name: 'Email delivery provider', purpose: 'Transactional & marketing email', location: 'United States — SCC in place' },
          { name: 'SMS provider', purpose: 'Transactional SMS', location: 'EEA' }
        ],
        technical_measures: [
          'TLS 1.2+ for all data in transit',
          'AES-256 encryption at rest for sensitive data',
          'Role-based access controls with audit logging',
          'Regular penetration testing and vulnerability scanning',
          'Data minimisation and purpose limitation enforced at API layer'
        ],
        breach_notification: 'Processor will notify Controller without undue delay and in any case within 72 hours of becoming aware of a personal data breach.'
      }
    });
  });

  // ── Breach Report ──────────────────────────────────────────
  router.post('/gdpr/breach-report', (req, res) => {
    const db = getDb();
    const { title, description, affected_count = 0, data_categories = [],
            severity = 'medium', contact_email = null, discovered_at = null } = req.body || {};
    if (!title || !description) return res.status(400).json({ error: 'title and description required' });

    const id = uuidv4();
    const report = {
      id, title, description, affected_count, data_categories,
      severity, contact_email, discovered_at: discovered_at || nowIso(),
      reported_at: nowIso(),
      reporter_ip: ipFromReq(req)
    };
    // Persist in audit log + a dedicated JSON record on the latest audit
    auditEvent('breach.reported', { details: report });
    console.error('[COMPLIANCE-BREACH]', JSON.stringify(report));

    // Notify admin via DB settings (used by notification subsystem if active)
    try {
      const upsert = db.prepare(`INSERT INTO settings (key,value) VALUES ('last_breach_report', ?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value`);
      upsert.run(JSON.stringify(report));
    } catch {}

    res.json({ success: true, id, message: 'Breach report recorded. Authorities must be notified within 72 hours per Art. 33.' });
  });

  // ── Retention Policy CRUD (admin) ──────────────────────────
  router.get('/gdpr/retention-policies', (req, res) => {
    const db = getDb();
    res.json(db.prepare(`SELECT * FROM data_retention_policies ORDER BY data_type`).all());
  });
  router.post('/gdpr/retention-policies', (req, res) => {
    const db = getDb();
    const { page_id = null, data_type, retention_days, action = 'delete', auto_execute = 1, enabled = 1 } = req.body || {};
    if (!data_type || !retention_days) return res.status(400).json({ error: 'data_type and retention_days required' });
    const id = uuidv4();
    db.prepare(`INSERT INTO data_retention_policies (id,page_id,data_type,retention_days,action,auto_execute,enabled) VALUES (?,?,?,?,?,?,?)`)
      .run(id, page_id, data_type, +retention_days, action, auto_execute ? 1 : 0, enabled ? 1 : 0);
    auditEvent('retention.policy_created', { details: { id, data_type, retention_days, action } });
    res.json({ success: true, id });
  });
  router.put('/gdpr/retention-policies/:id', (req, res) => {
    const db = getDb();
    const row = db.prepare('SELECT * FROM data_retention_policies WHERE id=?').get(req.params.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const merged = { ...row, ...req.body, updated_at: nowIso() };
    db.prepare(`UPDATE data_retention_policies SET retention_days=?, action=?, auto_execute=?, enabled=?, updated_at=datetime('now') WHERE id=?`)
      .run(merged.retention_days, merged.action, merged.auto_execute ? 1 : 0, merged.enabled ? 1 : 0, row.id);
    res.json({ success: true });
  });
  router.delete('/gdpr/retention-policies/:id', (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM data_retention_policies WHERE id=?').run(req.params.id);
    res.json({ success: true });
  });
  router.post('/gdpr/retention/run', (req, res) => {
    const summary = runRetentionPolicies();
    res.json({ success: true, ran: summary });
  });

  // ── Compliance Audit Log ────────────────────────────────────
  router.get('/gdpr/audit-log', (req, res) => {
    const db = getDb();
    const limit = Math.min(parseInt(req.query.limit || '100', 10), 500);
    const rows = db.prepare(`SELECT * FROM compliance_audit ORDER BY created_at DESC LIMIT ?`).all(limit);
    res.json(rows.map(r => ({ ...r, details: parseJSON(r.details, {}) })));
  });

  // Mount under /api
  app.use('/api', router);
}

// ============================================================
//  Helpers used inside the router
// ============================================================
function sanitizeCookiePrefs(p) {
  return {
    necessary: true, // always true
    functional: !!p.functional,
    analytics:  !!p.analytics,
    marketing:  !!p.marketing
  };
}

function exportCustomerData(customer_id) {
  const db = getDb();
  const data = { customer_id, exported_at: nowIso(), sections: {} };
  const tables = [
    'crm_contacts', 'bookings', 'submissions', 'chats', 'chat_messages',
    'consent_records', 'cookie_preferences', 'data_subject_requests', 'whatsapp_accounts'
  ];
  for (const t of tables) {
    try {
      const rows = db.prepare(`SELECT * FROM ${t} WHERE customer_id = ?`).all(customer_id);
      if (rows.length) data.sections[t] = rows;
    } catch {}
  }
  // Email-keyed sweeps
  const emails = ((data.sections.crm_contacts || []).map(r => r.email).filter(Boolean));
  if (emails.length) {
    const placeholders = emails.map(() => '?').join(',');
    const sweepTables = [
      { t: 'submissions', c: 'data', json: true },
      { t: 'bookings', c: 'visitor_email' },
      { t: 'chats', c: 'visitor_email' }
    ];
    for (const s of sweepTables) {
      try {
        let rows;
        if (s.json) {
          rows = db.prepare(`SELECT * FROM ${s.t}`).all().filter(r => {
            try { return emails.includes(JSON.parse(r.data || '{}').email); } catch { return false; }
          });
        } else {
          rows = db.prepare(`SELECT * FROM ${s.t} WHERE ${s.c} IN (${placeholders})`).all(...emails);
        }
        if (rows.length) (data.sections[s.t] = data.sections[s.t] || []).push(...rows);
      } catch {}
    }
  }
  return data;
}
function countRecords(data) {
  if (!data?.sections) return 0;
  return Object.values(data.sections).reduce((sum, arr) => sum + (arr?.length || 0), 0);
}

// ============================================================
//  BOOTSTRAP
// ============================================================
try {
  initSchema();
  registerRoutes();
  const app = getApp();
  app.use(consentMiddleware());
  app.use(dataMinimizationMiddleware());
  app.use(cookieBannerInjectionMiddleware());
  startRetentionScheduler(24);
  console.log('  ✅ Compliance, GDPR & Privacy Suite loaded');
} catch (e) {
  console.error('  ⚠️  Compliance suite failed to initialise:', e.message);
}
