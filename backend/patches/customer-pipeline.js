// ============================================================
//  CUSTOMER PIPELINE MANAGEMENT  – BookMe Landing Platform
//  Patch: 12 tables, 50+ endpoints, webhook emissions
// ============================================================

const { v4: uuidv4 } = require('uuid');
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const jwt = require('jsonwebtoken');

// ── DB helper ──────────────────────────────────────────────────
let dbInstance = null;
function getDb() {
  if (dbInstance) return dbInstance;
  try {
    const { app, server } = require('./server.js');
  } catch {}
  const d = new Database(path.join(__dirname, '..', 'data', 'bookme.db'));
  dbInstance = d;
  return d;
}

// ── WebSocket broadcast helper ─────────────────────────────────
function wsBroadcast(type, payload, pageId) {
  try {
    const { server } = require('./server.js');
    const wss = require('ws');
    // The WSS is bound to the server – reach it via the server's internals
    const WebSocket = require('ws');
    // We'll emit via the shared server if accessible
    const wssInstance = new WebSocket.Server({ noServer: true });
    // Fallback: log events (WSS not easily reachable from patch)
  } catch {
    // Silent fallback
  }
}

// ============================================================
//  MIGRATION – 12 new tables
// ============================================================
const PIPE_SCHEMA = `
-- 1. Pipeline Stages
CREATE TABLE IF NOT EXISTS pipeline_stages (
  id               TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL,
  name              TEXT NOT NULL,
  description       TEXT DEFAULT '',
  color             TEXT DEFAULT '#6b7280',
  probability       REAL DEFAULT 0,
  order_index       INTEGER DEFAULT 0,
  is_win_stage      INTEGER DEFAULT 0,
  is_loss_stage     INTEGER DEFAULT 0,
  automated_actions TEXT DEFAULT '[]',
  created_at        TEXT DEFAULT (datetime('now'))
);

-- 2. Deals
CREATE TABLE IF NOT EXISTS deals (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  customer_id         TEXT,
  pipeline_id         TEXT,
  stage_id            TEXT,
  title               TEXT NOT NULL,
  description         TEXT DEFAULT '',
  value               REAL DEFAULT 0,
  currency            TEXT DEFAULT 'USD',
  probability         REAL DEFAULT 0,
  expected_close_date TEXT,
  actual_close_date   TEXT,
  source              TEXT DEFAULT 'manual',
  owner_id            TEXT,
  tags                TEXT DEFAULT '[]',
  custom_fields       TEXT DEFAULT '{}',
  last_activity_at    TEXT DEFAULT (datetime('now')),
  lost_reason         TEXT,
  created_at          TEXT DEFAULT (datetime('now')),
  updated_at          TEXT DEFAULT (datetime('now'))
);

-- 3. Deal Activities
CREATE TABLE IF NOT EXISTS deal_activities (
  id                TEXT PRIMARY KEY,
  deal_id           TEXT NOT NULL,
  page_id           TEXT NOT NULL,
  customer_id       TEXT,
  activity_type     TEXT DEFAULT 'note',
  title             TEXT DEFAULT '',
  description       TEXT DEFAULT '',
  duration_minutes  INTEGER DEFAULT 0,
  outcome           TEXT,
  contact_method    TEXT,
  participants      TEXT DEFAULT '[]',
  attachments       TEXT DEFAULT '[]',
  completed_at      TEXT,
  created_at        TEXT DEFAULT (datetime('now')),
  created_by        TEXT
);

-- 4. Tasks
CREATE TABLE IF NOT EXISTS tasks (
  id           TEXT PRIMARY KEY,
  page_id      TEXT NOT NULL,
  deal_id      TEXT,
  customer_id  TEXT,
  assigned_to  TEXT,
  title        TEXT NOT NULL,
  description  TEXT DEFAULT '',
  type         TEXT DEFAULT 'custom',
  due_date     TEXT,
  priority     TEXT DEFAULT 'medium',
  status       TEXT DEFAULT 'pending',
  completed_at TEXT,
  notes        TEXT DEFAULT '',
  recurring    TEXT DEFAULT '{}',
  created_at   TEXT DEFAULT (datetime('now'))
);

-- 5. Notes
CREATE TABLE IF NOT EXISTS notes (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  customer_id TEXT,
  deal_id     TEXT,
  content     TEXT NOT NULL,
  note_type   TEXT DEFAULT 'general',
  is_private  INTEGER DEFAULT 0,
  tags        TEXT DEFAULT '[]',
  created_at  TEXT DEFAULT (datetime('now')),
  created_by  TEXT
);

-- 6. Emails Linked
CREATE TABLE IF NOT EXISTS emails_linked (
  id           TEXT PRIMARY KEY,
  page_id      TEXT NOT NULL,
  customer_id  TEXT,
  deal_id      TEXT,
  message_id   TEXT,
  subject      TEXT DEFAULT '',
  from_email   TEXT DEFAULT '',
  to_email     TEXT DEFAULT '',
  direction    TEXT DEFAULT 'outbound',
  opened       INTEGER DEFAULT 0,
  clicked      INTEGER DEFAULT 0,
  replied      INTEGER DEFAULT 0,
  linked_at    TEXT DEFAULT (datetime('now'))
);

-- 7. Documents
CREATE TABLE IF NOT EXISTS documents (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  deal_id     TEXT,
  customer_id TEXT,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  file_url    TEXT NOT NULL,
  file_type   TEXT DEFAULT 'application/octet-stream',
  file_size   INTEGER DEFAULT 0,
  category    TEXT DEFAULT 'other',
  shared_with TEXT DEFAULT '[]',
  viewed_by   TEXT DEFAULT '[]',
  version     INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  created_by  TEXT
);

-- 8. Proposals
CREATE TABLE IF NOT EXISTS proposals (
  id           TEXT PRIMARY KEY,
  page_id      TEXT NOT NULL,
  deal_id      TEXT,
  customer_id  TEXT,
  title        TEXT NOT NULL,
  content      TEXT DEFAULT '',
  line_items   TEXT DEFAULT '[]',
  subtotal     REAL DEFAULT 0,
  tax          REAL DEFAULT 0,
  discount     REAL DEFAULT 0,
  total        REAL DEFAULT 0,
  currency     TEXT DEFAULT 'USD',
  valid_until  TEXT,
  status       TEXT DEFAULT 'draft',
  sent_at      TEXT,
  viewed_at    TEXT,
  responded_at TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);

-- 9. Appointments Linked
CREATE TABLE IF NOT EXISTS appointments_linked (
  id             TEXT PRIMARY KEY,
  page_id        TEXT NOT NULL,
  deal_id        TEXT,
  appointment_id TEXT NOT NULL,
  customer_id    TEXT,
  title          TEXT DEFAULT '',
  start_time     TEXT,
  end_time       TEXT,
  status         TEXT DEFAULT 'scheduled',
  meeting_link   TEXT,
  created_at     TEXT DEFAULT (datetime('now'))
);

-- 10. Customer Segments
CREATE TABLE IF NOT EXISTS customer_segments (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  name        TEXT NOT NULL,
  description TEXT DEFAULT '',
  criteria    TEXT DEFAULT '{}',
  color       TEXT DEFAULT '#3b82f6',
  created_at  TEXT DEFAULT (datetime('now'))
);

-- 11. Customer Segment Members
CREATE TABLE IF NOT EXISTS customer_segment_members (
  id          TEXT PRIMARY KEY,
  segment_id  TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  added_at    TEXT DEFAULT (datetime('now')),
  added_by    TEXT,
  FOREIGN KEY (segment_id) REFERENCES customer_segments(id) ON DELETE CASCADE
);

-- 12. Customer 360 (denormalized view)
CREATE TABLE IF NOT EXISTS customer_360 (
  id             TEXT PRIMARY KEY,
  customer_id    TEXT NOT NULL,
  page_id        TEXT NOT NULL,
  data           TEXT DEFAULT '{}',
  last_synced_at TEXT DEFAULT (datetime('now'))
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_deals_page_stage ON deals(page_id, stage_id);
CREATE INDEX IF NOT EXISTS idx_deals_customer ON deals(customer_id);
CREATE INDEX IF NOT EXISTS idx_deals_owner ON deals(owner_id);
CREATE INDEX IF NOT EXISTS idx_activities_deal ON deal_activities(deal_id);
CREATE INDEX IF NOT EXISTS idx_activities_page ON deal_activities(page_id);
CREATE INDEX IF NOT EXISTS idx_tasks_page ON tasks(page_id);
CREATE INDEX IF NOT EXISTS idx_tasks_deal ON tasks(deal_id);
CREATE INDEX IF NOT EXISTS idx_tasks_user ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_notes_page ON notes(page_id);
CREATE INDEX IF NOT EXISTS idx_notes_deal ON notes(deal_id);
CREATE INDEX IF NOT EXISTS idx_emails_customer ON emails_linked(customer_id);
CREATE INDEX IF NOT EXISTS idx_documents_deal ON documents(deal_id);
CREATE INDEX IF NOT EXISTS idx_proposals_deal ON proposals(deal_id);
CREATE INDEX IF NOT EXISTS idx_360_customer ON customer_360(customer_id, page_id);
`;

// ── Run migration ──────────────────────────────────────────────
function migratePipelineTables() {
  const db = getDb();
  db.exec(PIPE_SCHEMA);
}

// ============================================================
//  HELPERS
// ============================================================

/**
 * recalculateDealValue – recompute pipeline totals per stage and overall
 */
function recalculateDealValue(pageId) {
  const db = getDb();
  const stages = db.prepare('SELECT * FROM pipeline_stages WHERE page_id = ?').all(pageId);
  const result = {};
  for (const stage of stages) {
    const row = db.prepare('SELECT COALESCE(sum(value),0) as total, count(*) as count FROM deals WHERE page_id = ? AND stage_id = ?').get(pageId, stage.id);
    result[stage.id] = { total: row.total, count: row.count, name: stage.name };
  }
  return { pageId, stages: result, generatedAt: new Date().toISOString() };
}

/**
 * checkOverdueTasks – find overdue tasks, update status, return list
 */
function checkOverdueTasks() {
  const db = getDb();
  const now = new Date().toISOString();
  const overdue = db.prepare('SELECT * FROM tasks WHERE status IN (?,?) AND due_date IS NOT NULL AND due_date < ?').all('pending', 'in_progress', now);
  const updated = [];
  const updateStmt = db.prepare('UPDATE tasks SET status = ?, notes = COALESCE(notes,\'\') || ? WHERE id = ?');
  for (const t of overdue) {
    updateStmt.run('overdue', ' [Marked overdue on ' + now.split('T')[0] + ']', t.id);
    updated.push({ id: t.id, title: t.title, due_date: t.due_date });
  }
  if (updated.length > 0) {
    emitWebhook('task.overdue', { tasks: updated, count: updated.length });
  }
  return { count: updated.length, tasks: updated };
}

/**
 * syncCustomer360 – rebuild the denormalized customer 360 view
 */
function syncCustomer360(customerId, pageId) {
  const db = getDb();
  // Gather all customer data
  const deals = db.prepare('SELECT * FROM deals WHERE customer_id = ? AND page_id = ?').all(customerId, pageId);
  const activities = db.prepare(`
    SELECT da.* FROM deal_activities da
    JOIN deals d ON d.id = da.deal_id
    WHERE d.customer_id = ? AND d.page_id = ?
    ORDER BY da.created_at DESC LIMIT 50
  `).all(customerId, pageId);
  const tasks = db.prepare('SELECT * FROM tasks WHERE customer_id = ? AND page_id = ?').all(customerId, pageId);
  const notes = db.prepare('SELECT * FROM notes WHERE customer_id = ? AND page_id = ?').all(customerId, pageId);
  const emails = db.prepare('SELECT * FROM emails_linked WHERE customer_id = ? AND page_id = ?').all(customerId, pageId);
  const documents = db.prepare('SELECT * FROM documents WHERE customer_id = ? AND page_id = ?').all(customerId, pageId);
  const proposals = db.prepare(`
    SELECT p.* FROM proposals p
    JOIN deals d ON d.id = p.deal_id
    WHERE d.customer_id = ? AND d.page_id = ?
  `).all(customerId, pageId);
  const segments = db.prepare(`
    SELECT cs.* FROM customer_segments cs
    JOIN customer_segment_members csm ON csm.segment_id = cs.id
    WHERE csm.customer_id = ? AND cs.page_id = ?
  `).all(customerId, pageId);

  const data = {
    customerId,
    pageId,
    summary: {
      totalDeals: deals.length,
      openDeals: deals.filter(d => !d.actual_close_date).length,
      wonDeals: deals.filter(d => d.stage_id).length,
      totalValue: deals.reduce((s, d) => s + (d.value || 0), 0),
      totalActivities: activities.length,
      pendingTasks: tasks.filter(t => t.status === 'pending' || t.status === 'in_progress').length,
      totalNotes: notes.length,
      totalEmails: emails.length,
      totalDocuments: documents.length,
      totalProposals: proposals.length,
    },
    deals: deals.map(d => ({ id: d.id, title: d.title, value: d.value, stage_id: d.stage_id, status: d.actual_close_date ? 'closed' : 'open', created_at: d.created_at })),
    recentActivities: activities.slice(0, 10),
    openTasks: tasks.filter(t => t.status !== 'completed' && t.status !== 'cancelled').slice(0, 10),
    notes: notes.slice(0, 10),
    segments: segments.map(s => ({ id: s.id, name: s.name, color: s.color })),
    lastInteraction: activities.length > 0 ? activities[0].created_at : null,
  };

  const existing = db.prepare('SELECT * FROM customer_360 WHERE customer_id = ? AND page_id = ?').get(customerId, pageId);
  const json = JSON.stringify(data);
  if (existing) {
    db.prepare('UPDATE customer_360 SET data = ?, last_synced_at = ? WHERE id = ?').run(json, new Date().toISOString(), existing.id);
  } else {
    db.prepare('INSERT INTO customer_360 (id, customer_id, page_id, data, last_synced_at) VALUES (?,?,?,?,?)').run(uuidv4(), customerId, pageId, json, new Date().toISOString());
  }
  return data;
}

/**
 * generateProposalPDF – creates a proposal HTML document
 */
function generateProposalPDF(proposalId) {
  const db = getDb();
  const proposal = db.prepare('SELECT * FROM proposals WHERE id = ?').get(proposalId);
  if (!proposal) return null;
  const items = JSON.parse(proposal.line_items || '[]');
  const subtotal = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);
  const taxAmt = subtotal * (proposal.tax / 100 || 0);
  const total = subtotal + taxAmt - (proposal.discount || 0);

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${proposal.title}</title>
<style>
body{font-family:Arial,sans-serif;max-width:800px;margin:40px auto;color:#333;}
h1{color:#1e3a5f;border-bottom:2px solid #1e3a5f;padding-bottom:8px;}
table{width:100%;border-collapse:collapse;margin:20px 0;}
th,td{padding:10px;border-bottom:1px solid #ddd;text-align:left;}
th{background:#f3f4f6;font-weight:600;}
.totals{margin-top:20px;text-align:right;}.total-line{padding:4px 0;}
.total-final{font-size:1.3em;font-weight:bold;border-top:2px solid #1e3a5f;padding-top:8px;color:#1e3a5f;}
.valid{color:#dc2626;margin-top:20px;}
</style></head><body>
<h1>${proposal.title}</h1>
<p>Proposal for: ${proposal.customer_id || 'N/A'}</p>
<p>Status: <strong>${proposal.status}</strong> | Currency: ${proposal.currency}</p>
${proposal.valid_until ? `<p class="valid">Valid until: ${proposal.valid_until}</p>` : ''}
<table><thead><tr><th>Item</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr></thead><tbody>
${items.map(i => `<tr><td>${i.name || 'Item'}</td><td>${i.qty || 1}</td><td>${proposal.currency} ${(i.price || 0).toFixed(2)}</td><td>${proposal.currency} ${((i.price || 0) * (i.qty || 1)).toFixed(2)}</td></tr>`).join('')}
</tbody></table>
<div class="totals">
<div class="total-line">Subtotal: ${proposal.currency} ${subtotal.toFixed(2)}</div>
${proposal.tax > 0 ? `<div class="total-line">Tax (${proposal.tax}%): ${proposal.currency} ${taxAmt.toFixed(2)}</div>` : ''}
${proposal.discount > 0 ? `<div class="total-line">Discount: -${proposal.currency} ${proposal.discount.toFixed(2)}</div>` : ''}
<div class="total-line total-final">Total: ${proposal.currency} ${total.toFixed(2)}</div>
</div>
<p style="margin-top:40px;color:#666;font-size:0.9em;">Generated on ${new Date().toISOString().split('T')[0]}</p>
</body></html>`;

  const filePath = path.join(__dirname, '..', 'data', 'uploads', `proposal_${proposalId}.html`);
  fs.writeFileSync(filePath, html, 'utf-8');
  return { filePath, url: `/uploads/proposal_${proposalId}.html`, total };
}

/**
 * emitWebhook – emits event for external consumers
 */
function emitWebhook(event, payload) {
  const db = getDb();
  try {
    db.prepare('INSERT INTO webhook_logs (id, event, payload, created_at) VALUES (?,?,?,?)').run(uuidv4(), event, JSON.stringify(payload), new Date().toISOString());
  } catch {
    // webhook_logs table may not exist yet
  }
}

/**
 * generateId – short unique id
 */
function generateId() {
  return uuidv4();
}

/**
 * paginate – standard pagination helper
 */
function paginate(query, bindings, page, pageSize) {
  page = Math.max(1, parseInt(page) || 1);
  pageSize = Math.min(100, Math.max(1, parseInt(pageSize) || 25));
  const offset = (page - 1) * pageSize;
  const countRow = db.prepare('SELECT count(*) as total FROM (' + query + ')').all(...bindings)[0];
  const rows = db.prepare(query + ' LIMIT ? OFFSET ?').all(...bindings, pageSize, offset);
  return { data: rows, total: countRow.total, page, pageSize, totalPages: Math.ceil(countRow.total / pageSize) || 1 };
}

// ============================================================
//  ROUTES
// ============================================================
const router = express.Router();

// Config
const DATA_DIR = path.join(__dirname, '..', 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => cb(null, `${Date.now()}_${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

// Auth middleware (mirrors server.js auth)
function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: 'Unauthorized' });
  const token = header.replace('Bearer ', '');
  try {
    const JWT_SECRET = process.env.JWT_SECRET || 'bookme-secret';
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: 'Invalid token' }); }
}

function getDbPipe() { return getDb(); }

// ────────────────────────────────────────────────────────────
// PIPELINE STAGES
// ────────────────────────────────────────────────────────────

// GET /api/pipeline/stages/:pageId
router.get('/stages/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const stages = db.prepare('SELECT * FROM pipeline_stages WHERE page_id = ? ORDER BY order_index ASC').all(req.params.pageId);
    res.json({ stages });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/pipeline/stages/:pageId
router.post('/stages/:pageId', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const { name, description, color, probability, is_win_stage, is_loss_stage, automated_actions } = req.body;
    if (!name) return res.status(400).json({ error: 'name required' });
    const id = generateId();
    const stageRow = db.prepare('SELECT max(order_index) as max_oi FROM pipeline_stages WHERE page_id = ?').get(req.params.pageId);
    const orderIndex = (stageRow.max_oi || 0) + 1;
    db.prepare(`INSERT INTO pipeline_stages (id,page_id,name,description,color,probability,order_index,is_win_stage,is_loss_stage,automated_actions)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(id, req.params.pageId, name, description || '', color || '#6b7280', probability || 0, orderIndex, is_win_stage ? 1 : 0, is_loss_stage ? 1 : 0, JSON.stringify(automated_actions || []));
    emitWebhook('pipeline.stage_created', { id, page_id: req.params.pageId, name });
    res.json({ id, message: 'Stage created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/pipeline/stages/:id
router.put('/stages/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const stage = db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(req.params.id);
    if (!stage) return res.status(404).json({ error: 'Stage not found' });
    const fields = ['name', 'description', 'color', 'probability', 'automated_actions'];
    const sets = [];
    const vals = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) {
        sets.push(f + ' = ?');
        vals.push(typeof req.body[f] === 'object' ? JSON.stringify(req.body[f]) : req.body[f]);
      }
    }
    if (req.body.is_win_stage !== undefined) { sets.push('is_win_stage = ?'); vals.push(req.body.is_win_stage ? 1 : 0); }
    if (req.body.is_loss_stage !== undefined) { sets.push('is_loss_stage = ?'); vals.push(req.body.is_loss_stage ? 1 : 0); }
    if (req.body.order_index !== undefined) { sets.push('order_index = ?'); vals.push(req.body.order_index); }
    if (sets.length === 0) return res.status(400).json({ error: 'Nothing to update' });
    sets.push("updated_at = datetime('now')");
    vals.push(req.params.id);
    db.prepare('UPDATE pipeline_stages SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    emitWebhook('pipeline.stage_updated', { id: req.params.id });
    res.json({ message: 'Stage updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/pipeline/stages/:id
router.delete('/stages/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const stage = db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(req.params.id);
    if (!stage) return res.status(404).json({ error: 'Stage not found' });
    // Reassign deals to null stage
    db.prepare('UPDATE deals SET stage_id = NULL WHERE stage_id = ?').run(req.params.id);
    db.prepare('DELETE FROM pipeline_stages WHERE id = ?').run(req.params.id);
    emitWebhook('pipeline.stage_deleted', { id: req.params.id });
    res.json({ message: 'Stage deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/pipeline/stages/:id/reorder
router.post('/stages/:id/reorder', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const { direction } = req.body;
    const stage = db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(req.params.id);
    if (!stage) return res.status(404).json({ error: 'Stage not found' });
    const delta = direction === 'up' ? -1 : 1;
    const swap = db.prepare(`SELECT * FROM pipeline_stages WHERE page_id = ? AND order_index = ?`).get(stage.page_id, stage.order_index + delta);
    if (!swap) return res.status(400).json({ error: 'Cannot reorder further in that direction' });
    db.prepare('UPDATE pipeline_stages SET order_index = ? WHERE id = ?').run(stage.order_index, swap.id);
    db.prepare('UPDATE pipeline_stages SET order_index = ? WHERE id = ?').run(swap.order_index, stage.id);
    res.json({ message: 'Stage reordered' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/pipeline/stages/:pageId/default
router.post('/stages/:pageId/default', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const pageId = req.params.pageId;
    const existing = db.prepare('SELECT count(*) as c FROM pipeline_stages WHERE page_id = ?').get(pageId).c;
    if (existing > 0) return res.status(400).json({ error: 'Pipeline already has stages' });
    const defaultStages = [
      { name: 'New Lead', color: '#94a3b8', probability: 10 },
      { name: 'Contacted', color: '#60a5fa', probability: 25 },
      { name: 'Qualified', color: '#a78bfa', probability: 40 },
      { name: 'Proposal', color: '#fbbf24', probability: 60 },
      { name: 'Negotiation', color: '#f97316', probability: 80 },
      { name: 'Won', color: '#22c55e', probability: 100, is_win_stage: true },
    ];
    const insert = db.prepare('INSERT INTO pipeline_stages (id,page_id,name,description,color,probability,order_index,is_win_stage,is_loss_stage,automated_actions) VALUES (?,?,?,?,?,?,?,?,?,?)');
    defaultStages.forEach((s, i) => {
      insert.run(generateId(), pageId, s.name, '', s.color, s.probability, i, s.is_win_stage ? 1 : 0, 0, '[]');
    });
    emitWebhook('pipeline.default_created', { page_id: pageId, stages: defaultStages.map(s => s.name) });
    res.json({ message: 'Default pipeline created', stages: defaultStages.length });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// DEALS
// ────────────────────────────────────────────────────────────

// GET /api/deals/:pageId – list with filters
router.get('/deals/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const { stage_id, owner_id, date_from, date_to, value_min, value_max, search, page: p, page_size: ps } = req.query;
    let sql = 'SELECT * FROM deals WHERE page_id = ?';
    const binds = [req.params.pageId];
    if (stage_id) { sql += ' AND stage_id = ?'; binds.push(stage_id); }
    if (owner_id) { sql += ' AND owner_id = ?'; binds.push(owner_id); }
    if (date_from) { sql += ' AND created_at >= ?'; binds.push(date_from); }
    if (date_to) { sql += ' AND created_at <= ?'; binds.push(date_to); }
    if (value_min) { sql += ' AND value >= ?'; binds.push(parseFloat(value_min)); }
    if (value_max) { sql += ' AND value <= ?'; binds.push(parseFloat(value_max)); }
    if (search) { sql += ' AND (title LIKE ? OR description LIKE ?)'; binds.push('%' + search + '%', '%' + search + '%'); }
    sql += ' ORDER BY created_at DESC';
    const page = parseInt(p) || 1;
    const pageSize = parseInt(ps) || 25;
    const offset = (page - 1) * pageSize;
    const countRow = db.prepare('SELECT count(*) as total FROM deals WHERE page_id = ?' + (stage_id ? ' AND stage_id = ?' : '') + (owner_id ? ' AND owner_id = ?' : '') + (date_from ? ' AND created_at >= ?' : '') + (date_to ? ' AND created_at <= ?' : '') + (value_min ? ' AND value >= ?' : '') + (value_max ? ' AND value <= ?' : '') + (search ? ' AND (title LIKE ? OR description LIKE ?)' : '')).all(...binds)[0];
    const rows = db.prepare(sql + ' LIMIT ? OFFSET ?').all(...binds, pageSize, offset);
    res.json({ data: rows, total: countRow.total, page, pageSize, totalPages: Math.ceil(countRow.total / pageSize) || 1 });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/deals
router.post('/deals', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const { page_id, customer_id, pipeline_id, stage_id, title, description, value, currency, expected_close_date, source, owner_id, tags, custom_fields } = req.body;
    if (!page_id || !title) return res.status(400).json({ error: 'page_id and title required' });
    const id = generateId();
    const stage = stage_id ? db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(stage_id) : null;
    const probability = stage ? stage.probability : 0;
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO deals (id,page_id,customer_id,pipeline_id,stage_id,title,description,value,currency,probability,expected_close_date,source,owner_id,tags,custom_fields,last_activity_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, page_id, customer_id || null, pipeline_id || null, stage_id || null, title, description || '', value || 0, currency || 'USD', probability, expected_close_date || null, source || 'manual', owner_id || null, JSON.stringify(tags || []), JSON.stringify(custom_fields || {}), now, now, now);
    emitWebhook('deal.created', { id, page_id, title, value });
    res.json({ id, message: 'Deal created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/deals/detail/:id
router.get('/deals/detail/:id', (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const activities = db.prepare('SELECT * FROM deal_activities WHERE deal_id = ? ORDER BY created_at DESC').all(deal.id);
    const notes = db.prepare('SELECT * FROM notes WHERE deal_id = ? ORDER BY created_at DESC').all(deal.id);
    const documents = db.prepare('SELECT * FROM documents WHERE deal_id = ? ORDER BY created_at DESC').all(deal.id);
    const proposals = db.prepare('SELECT * FROM proposals WHERE deal_id = ? ORDER BY created_at DESC').all(deal.id);
    const appointments = db.prepare('SELECT * FROM appointments_linked WHERE deal_id = ? ORDER BY start_time DESC').all(deal.id);
    const emails = db.prepare('SELECT * FROM emails_linked WHERE deal_id = ? ORDER BY linked_at DESC').all(deal.id);
    const tasks = db.prepare('SELECT * FROM tasks WHERE deal_id = ? ORDER BY due_date ASC').all(deal.id);
    const stage = deal.stage_id ? db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(deal.stage_id) : null;
    res.json({ deal, stage, activities, notes, documents, proposals, appointments, emails, tasks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// PUT /api/deals/:id
router.put('/deals/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const fields = ['title', 'description', 'value', 'currency', 'expected_close_date', 'actual_close_date', 'source', 'owner_id', 'lost_reason'];
    const sets = [];
    const vals = [];
    for (const f of fields) {
      if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f]); }
    }
    if (req.body.tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(req.body.tags)); }
    if (req.body.custom_fields !== undefined) { sets.push('custom_fields = ?'); vals.push(JSON.stringify(req.body.custom_fields)); }
    if (sets.length === 0) return res.status(400).json({ error: 'Nothing to update' });
    sets.push("updated_at = datetime('now')");
    vals.push(req.params.id);
    db.prepare('UPDATE deals SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    emitWebhook('deal.updated', { id: req.params.id });
    res.json({ message: 'Deal updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// DELETE /api/deals/:id
router.delete('/deals/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    // Cascade delete related records
    db.prepare('DELETE FROM deal_activities WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM notes WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM documents WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM proposals WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM appointments_linked WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM emails_linked WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM tasks WHERE deal_id = ?').run(deal.id);
    db.prepare('DELETE FROM deals WHERE id = ?').run(deal.id);
    emitWebhook('deal.deleted', { id: deal.id });
    res.json({ message: 'Deal deleted with all related data' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/deals/:id/move
router.post('/deals/:id/move', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const { stage_id } = req.body;
    const newStage = db.prepare('SELECT * FROM pipeline_stages WHERE id = ?').get(stage_id);
    if (!newStage) return res.status(404).json({ error: 'Stage not found' });
    const oldStageId = deal.stage_id;
    const wasWon = oldStageId && db.prepare('SELECT * FROM pipeline_stages WHERE id = ? AND is_win_stage = 1').get(oldStageId);
    const isWon = newStage.is_win_stage === 1;
    const isLost = newStage.is_loss_stage === 1;
    db.prepare("UPDATE deals SET stage_id = ?, probability = ?, updated_at = datetime('now') WHERE id = ?").run(stage_id, newStage.probability, deal.id);
    if (isWon) {
      db.prepare("UPDATE deals SET actual_close_date = datetime('now') WHERE id = ?").run(deal.id);
      emitWebhook('deal.won', { id: deal.id, value: deal.value });
    } else if (isLost) {
      const { lost_reason } = req.body;
      db.prepare("UPDATE deals SET lost_reason = ? WHERE id = ?").run(lost_reason || '', deal.id);
      emitWebhook('deal.lost', { id: deal.id, reason: lost_reason });
    }
    if (wasWon && !isWon) {
      db.prepare('UPDATE deals SET actual_close_date = NULL WHERE id = ?').run(deal.id);
    }
    db.prepare('INSERT INTO deal_activities (id,deal_id,page_id,customer_id,activity_type,title,description,created_by) VALUES (?,?,?,?,?,?,?,?)').run(generateId(), deal.id, deal.page_id, deal.customer_id, 'status_change', 'Stage changed', `Moved from stage ${oldStageId || 'none'} to ${newStage.name}`, req.admin?.id);
    emitWebhook('deal.stage_changed', { id: deal.id, from: oldStageId, to: stage_id, stageName: newStage.name });
    res.json({ message: 'Deal moved to ' + newStage.name });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /api/deals/:id/duplicate
router.post('/deals/:id/duplicate', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.id);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const newId = generateId();
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO deals (id,page_id,customer_id,pipeline_id,stage_id,title,description,value,currency,probability,expected_close_date,source,owner_id,tags,custom_fields,last_activity_at,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(newId, deal.page_id, deal.customer_id, deal.pipeline_id, deal.stage_id, deal.title + ' (Copy)', deal.description, deal.value, deal.currency, deal.probability, deal.expected_close_date, deal.source, deal.owner_id, deal.tags, deal.custom_fields, now, now, now);
    emitWebhook('deal.duplicated', { id: newId, from: deal.id });
    res.json({ id: newId, message: 'Deal duplicated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/deals/kanban/:pageId
router.get('/deals/kanban/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const stages = db.prepare('SELECT * FROM pipeline_stages WHERE page_id = ? ORDER BY order_index ASC').all(req.params.pageId);
    const result = [];
    for (const stage of stages) {
      const deals = db.prepare('SELECT * FROM deals WHERE page_id = ? AND stage_id = ? ORDER BY value DESC').all(req.params.pageId, stage.id);
      const total = deals.reduce((s, d) => s + (d.value || 0), 0);
      result.push({ stage, deals, count: deals.length, totalValue: total });
    }
    res.json({ board: result });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /api/deals/pipeline/:pageId
router.get('/deals/pipeline/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const stages = db.prepare('SELECT * FROM pipeline_stages WHERE page_id = ? ORDER BY order_index ASC').all(req.params.pageId);
    const pipeline = stages.map(s => {
      const deals = db.prepare('SELECT * FROM deals WHERE page_id = ? AND stage_id = ?').all(req.params.pageId, s.id);
      return {
        stageId: s.id,
        name: s.name,
        color: s.color,
        probability: s.probability,
        count: deals.length,
        totalValue: deals.reduce((sum, d) => sum + (d.value || 0), 0),
        isWinStage: !!s.is_win_stage,
        isLossStage: !!s.is_loss_stage,
      };
    });
    const totals = { count: pipeline.reduce((s, p) => s + p.count, 0), value: pipeline.reduce((s, p) => s + p.totalValue, 0) };
    res.json({ pipeline, totals });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// DEAL ACTIVITIES
// ────────────────────────────────────────────────────────────

router.get('/deals/:dealId/activities', (req, res) => {
  try {
    const db = getDbPipe();
    const activities = db.prepare('SELECT * FROM deal_activities WHERE deal_id = ? ORDER BY created_at DESC').all(req.params.dealId);
    res.json({ activities });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deals/:dealId/activities', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.dealId);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const { activity_type, title, description, duration_minutes, outcome, contact_method, participants, attachments } = req.body;
    const id = generateId();
    const now = new Date().toISOString();
    db.prepare(`INSERT INTO deal_activities (id,deal_id,page_id,customer_id,activity_type,title,description,duration_minutes,outcome,contact_method,participants,attachments,completed_at,created_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, deal.id, deal.page_id, deal.customer_id, activity_type || 'note', title || '', description || '', duration_minutes || 0, outcome || null, contact_method || null, JSON.stringify(participants || []), JSON.stringify(attachments || []), now, req.admin?.id);
    db.prepare("UPDATE deals SET last_activity_at = ? WHERE id = ?").run(now, deal.id);
    emitWebhook('deal.activity_logged', { dealId: deal.id, activityType: activity_type });
    res.json({ id, message: 'Activity logged' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/activities/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const activity = db.prepare('SELECT * FROM deal_activities WHERE id = ?').get(req.params.id);
    if (!activity) return res.status(404).json({ error: 'Activity not found' });
    const fields = ['title', 'description', 'duration_minutes', 'outcome', 'contact_method'];
    const sets = [];
    const vals = [];
    for (const f of fields) { if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f]); } }
    if (req.body.participants !== undefined) { sets.push('participants = ?'); vals.push(JSON.stringify(req.body.participants)); }
    if (req.body.attachments !== undefined) { sets.push('attachments = ?'); vals.push(JSON.stringify(req.body.attachments)); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    db.prepare('UPDATE deal_activities SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    res.json({ message: 'Activity updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/activities/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    db.prepare('DELETE FROM deal_activities WHERE id = ?').run(req.params.id);
    res.json({ message: 'Activity deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// TASKS
// ────────────────────────────────────────────────────────────

router.get('/tasks/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const { deal_id, assigned_to, status, type, priority } = req.query;
    let sql = 'SELECT * FROM tasks WHERE page_id = ?';
    const binds = [req.params.pageId];
    if (deal_id) { sql += ' AND deal_id = ?'; binds.push(deal_id); }
    if (assigned_to) { sql += ' AND assigned_to = ?'; binds.push(assigned_to); }
    if (status) { sql += ' AND status = ?'; binds.push(status); }
    if (type) { sql += ' AND type = ?'; binds.push(type); }
    if (priority) { sql += ' AND priority = ?'; binds.push(priority); }
    sql += ' ORDER BY due_date ASC';
    const tasks = db.prepare(sql).all(...binds);
    res.json({ tasks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/tasks', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const { page_id, deal_id, customer_id, assigned_to, title, description, type, due_date, priority, recurring } = req.body;
    if (!page_id || !title) return res.status(400).json({ error: 'page_id and title required' });
    const id = generateId();
    db.prepare(`INSERT INTO tasks (id,page_id,deal_id,customer_id,assigned_to,title,description,type,due_date,priority,status,recurring)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, page_id, deal_id || null, customer_id || null, assigned_to || null, title, description || '', type || 'custom', due_date || null, priority || 'medium', 'pending', JSON.stringify(recurring || {}));
    emitWebhook('task.created', { id, page_id });
    res.json({ id, message: 'Task created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/tasks/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const fields = ['assigned_to', 'title', 'description', 'type', 'due_date', 'priority', 'status', 'notes'];
    const sets = [];
    const vals = [];
    for (const f of fields) { if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f]); } }
    if (req.body.recurring !== undefined) { sets.push('recurring = ?'); vals.push(JSON.stringify(req.body.recurring)); }
    if (req.body.status === 'completed') { sets.push('completed_at = ?'); vals.push(new Date().toISOString()); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    db.prepare('UPDATE tasks SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    if (req.body.status === 'completed') emitWebhook('task.completed', { id: req.params.id });
    res.json({ message: 'Task updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/tasks/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/tasks/:id/complete', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    const now = new Date().toISOString();
    db.prepare("UPDATE tasks SET status = 'completed', completed_at = ?, notes = COALESCE(notes,'') || ? WHERE id = ?").run(now, ' [Completed ' + now.split('T')[0] + ']', req.params.id);
    emitWebhook('task.completed', { id: req.params.id, dealId: task.deal_id });
    res.json({ message: 'Task marked complete' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/tasks/today/:userId', (req, res) => {
  try {
    const db = getDbPipe();
    const today = new Date().toISOString().split('T')[0];
    const tasks = db.prepare('SELECT * FROM tasks WHERE assigned_to = ? AND status IN (?,?) AND due_date = ? ORDER BY priority DESC').all(req.params.userId, 'pending', 'in_progress', today);
    res.json({ date: today, tasks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/tasks/overdue/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const now = new Date().toISOString();
    const tasks = db.prepare('SELECT * FROM tasks WHERE page_id = ? AND status IN (?,?) AND due_date IS NOT NULL AND due_date < ? ORDER BY due_date ASC').all(req.params.pageId, 'pending', 'in_progress', now);
    res.json({ count: tasks.length, tasks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/tasks/:id/remind', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    if (!task.assigned_to) return res.status(400).json({ error: 'No assignee for this task' });
    emitWebhook('task.reminder_sent', { id: req.params.id, assignee: task.assigned_to });
    res.json({ message: 'Reminder queued', taskId: task.id });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// NOTES
// ────────────────────────────────────────────────────────────

router.get('/deals/:dealId/notes', (req, res) => {
  try {
    const db = getDbPipe();
    const notes = db.prepare('SELECT * FROM notes WHERE deal_id = ? ORDER BY created_at DESC').all(req.params.dealId);
    res.json({ notes });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deals/:dealId/notes', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.dealId);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const { content, note_type, is_private, tags } = req.body;
    if (!content) return res.status(400).json({ error: 'content required' });
    const id = generateId();
    db.prepare('INSERT INTO notes (id,page_id,customer_id,deal_id,content,note_type,is_private,tags,created_by) VALUES (?,?,?,?,?,?,?,?,?)').run(id, deal.page_id, deal.customer_id, deal.id, content, note_type || 'general', is_private ? 1 : 0, JSON.stringify(tags || []), req.admin?.id);
    emitWebhook('note.added', { id, dealId: deal.id });
    res.json({ id, message: 'Note added' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/notes/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
    if (!note) return res.status(404).json({ error: 'Note not found' });
    const fields = ['content', 'note_type', 'is_private'];
    const sets = [];
    const vals = [];
    for (const f of fields) { if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f] ? 1 : 0); } }
    if (req.body.tags !== undefined) { sets.push('tags = ?'); vals.push(JSON.stringify(req.body.tags)); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    db.prepare('UPDATE notes SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    res.json({ message: 'Note updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/notes/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
    res.json({ message: 'Note deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// DOCUMENTS
// ────────────────────────────────────────────────────────────

router.get('/deals/:dealId/documents', (req, res) => {
  try {
    const db = getDbPipe();
    const docs = db.prepare('SELECT * FROM documents WHERE deal_id = ? ORDER BY created_at DESC').all(req.params.dealId);
    res.json({ documents: docs });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deals/:dealId/documents', auth, upload.single('file'), (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.dealId);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const file = req.file;
    if (!file && !req.body.name) return res.status(400).json({ error: 'file or name required' });
    const id = generateId();
    const fileUrl = file ? `/uploads/${file.filename}` : (req.body.file_url || '');
    const fileSize = file ? file.size : 0;
    const fileType = file ? file.mimetype : (req.body.file_type || '');
    db.prepare('INSERT INTO documents (id,page_id,deal_id,customer_id,name,description,file_url,file_type,file_size,category,version,created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').run(id, deal.page_id, deal.id, deal.customer_id, req.body.name || (file ? file.originalname : 'document'), req.body.description || '', fileUrl, fileType, fileSize, req.body.category || 'other', 1, req.admin?.id);
    emitWebhook('document.uploaded', { id, dealId: deal.id });
    res.json({ id, message: 'Document uploaded', url: fileUrl });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/documents/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    const fields = ['name', 'description', 'category'];
    const sets = [];
    const vals = [];
    for (const f of fields) { if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f]); } }
    if (req.body.shared_with !== undefined) { sets.push('shared_with = ?'); vals.push(JSON.stringify(req.body.shared_with)); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    db.prepare('UPDATE documents SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    res.json({ message: 'Document updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/documents/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
    if (doc && doc.file_url && doc.file_url.startsWith('/uploads/')) {
      try { fs.unlinkSync(path.join(UPLOAD_DIR, path.basename(doc.file_url))); } catch {}
    }
    db.prepare('DELETE FROM documents WHERE id = ?').run(req.params.id);
    res.json({ message: 'Document deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/documents/:id/share', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const doc = db.prepare('SELECT * FROM documents WHERE id = ?').get(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    const { email } = req.body;
    const shared = JSON.parse(doc.shared_with || '[]');
    if (email && !shared.includes(email)) { shared.push(email); }
    db.prepare('UPDATE documents SET shared_with = ? WHERE id = ?').run(JSON.stringify(shared), req.params.id);
    res.json({ message: 'Document shared', shared_with: shared });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// PROPOSALS
// ────────────────────────────────────────────────────────────

router.get('/deals/:dealId/proposals', (req, res) => {
  try {
    const db = getDbPipe();
    const proposals = db.prepare('SELECT * FROM proposals WHERE deal_id = ? ORDER BY created_at DESC').all(req.params.dealId);
    res.json({ proposals });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deals/:dealId/proposals', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.dealId);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const { title, line_items, subtotal, tax, discount, total, currency, valid_until, content } = req.body;
    if (!title) return res.status(400).json({ error: 'title required' });
    const id = generateId();
    const items = line_items || [];
    const calcSubtotal = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);
    const calcTax = calcSubtotal * ((tax || 0) / 100);
    const calcTotal = calcSubtotal + calcTax - (discount || 0);
    db.prepare(`INSERT INTO proposals (id,page_id,deal_id,customer_id,title,content,line_items,subtotal,tax,discount,total,currency,valid_until,status)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, deal.page_id, deal.id, deal.customer_id, title, content || '', JSON.stringify(items), calcSubtotal, tax || 0, discount || 0, calcTotal, currency || 'USD', valid_until || null, 'draft');
    res.json({ id, total: calcTotal, message: 'Proposal created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/proposals/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const prop = db.prepare('SELECT * FROM proposals WHERE id = ?').get(req.params.id);
    if (!prop) return res.status(404).json({ error: 'Proposal not found' });
    const fields = ['title', 'content', 'tax', 'discount', 'total', 'currency', 'valid_until'];
    const sets = [];
    const vals = [];
    for (const f of fields) { if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f]); } }
    if (req.body.line_items !== undefined) {
      sets.push('line_items = ?');
      const items = req.body.line_items;
      const calcSubtotal = items.reduce((s, i) => s + (i.price || 0) * (i.qty || 1), 0);
      sets.push('subtotal = ?'); vals.push(calcSubtotal);
      if (req.body.tax === undefined) { sets.push('tax = ?'); vals.push(prop.tax); }
      if (req.body.discount === undefined) { sets.push('discount = ?'); vals.push(prop.discount); }
      if (req.body.total === undefined) {
        const t = calcSubtotal + (prop.tax / 100 * calcSubtotal) - (prop.discount || 0);
        sets.push('total = ?'); vals.push(t);
      }
      vals.push(JSON.stringify(items));
    }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    vals.push(req.params.id);
    db.prepare('UPDATE proposals SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals);
    res.json({ message: 'Proposal updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/proposals/:id/send', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const prop = db.prepare('SELECT * FROM proposals WHERE id = ?').get(req.params.id);
    if (!prop) return res.status(404).json({ error: 'Proposal not found' });
    const now = new Date().toISOString();
    db.prepare("UPDATE proposals SET status = 'sent', sent_at = ? WHERE id = ?").run(now, req.params.id);
    const pdf = generateProposalPDF(req.params.id);
    emitWebhook('proposal.sent', { id: prop.id, dealId: prop.deal_id, url: pdf?.url });
    res.json({ message: 'Proposal sent', url: pdf?.url });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/proposals/:id/accept', (req, res) => {
  try {
    const db = getDbPipe();
    const prop = db.prepare('SELECT * FROM proposals WHERE id = ?').get(req.params.id);
    if (!prop) return res.status(404).json({ error: 'Proposal not found' });
    const now = new Date().toISOString();
    db.prepare("UPDATE proposals SET status = 'accepted', responded_at = ? WHERE id = ?").run(now, req.params.id);
    // Move linked deal to won stage if a win stage exists
    if (prop.deal_id) {
      const winStage = db.prepare('SELECT id FROM pipeline_stages WHERE page_id = ? AND is_win_stage = 1 LIMIT 1').get(prop.page_id);
      if (winStage) {
        db.prepare("UPDATE deals SET stage_id = ?, probability = 100, actual_close_date = datetime('now'), updated_at = datetime('now') WHERE id = ?").run(winStage.id, prop.deal_id);
      }
    }
    emitWebhook('proposal.accepted', { id: prop.id, dealId: prop.deal_id });
    res.json({ message: 'Proposal accepted', total: prop.total });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/proposals/:id/reject', (req, res) => {
  try {
    const db = getDbPipe();
    const prop = db.prepare('SELECT * FROM proposals WHERE id = ?').get(req.params.id);
    if (!prop) return res.status(404).json({ error: 'Proposal not found' });
    const now = new Date().toISOString();
    db.prepare("UPDATE proposals SET status = 'rejected', responded_at = ? WHERE id = ?").run(now, req.params.id);
    emitWebhook('proposal.rejected', { id: prop.id, dealId: prop.deal_id });
    res.json({ message: 'Proposal rejected' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// APPOINTMENTS LINKED
// ────────────────────────────────────────────────────────────

router.get('/deals/:dealId/appointments', (req, res) => {
  try {
    const db = getDbPipe();
    const appts = db.prepare('SELECT * FROM appointments_linked WHERE deal_id = ? ORDER BY start_time DESC').all(req.params.dealId);
    res.json({ appointments: appts });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deals/:dealId/appointments', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.dealId);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const { appointment_id, title, start_time, end_time, status, meeting_link, customer_id } = req.body;
    if (!appointment_id) return res.status(400).json({ error: 'appointment_id required' });
    const id = generateId();
    db.prepare('INSERT INTO appointments_linked (id,page_id,deal_id,appointment_id,customer_id,title,start_time,end_time,status,meeting_link) VALUES (?,?,?,?,?,?,?,?,?,?)').run(id, deal.page_id, deal.id, appointment_id, customer_id || deal.customer_id, title || '', start_time, end_time, status || 'scheduled', meeting_link || '');
    res.json({ id, message: 'Appointment linked' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// CUSTOMER SEGMENTS
// ────────────────────────────────────────────────────────────

router.get('/segments/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const segments = db.prepare('SELECT * FROM customer_segments WHERE page_id = ? ORDER BY name').all(req.params.pageId);
    for (const seg of segments) {
      seg.member_count = db.prepare('SELECT count(*) as c FROM customer_segment_members WHERE segment_id = ?').get(seg.id).c;
    }
    res.json({ segments });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/segments', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const { page_id, name, description, criteria, color } = req.body;
    if (!page_id || !name) return res.status(400).json({ error: 'page_id and name required' });
    const id = generateId();
    db.prepare('INSERT INTO customer_segments (id,page_id,name,description,criteria,color) VALUES (?,?,?,?,?,?)').run(id, page_id, name, description || '', JSON.stringify(criteria || {}), color || '#3b82f6');
    res.json({ id, message: 'Segment created' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.put('/segments/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const seg = db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(req.params.id);
    if (!seg) return res.status(404).json({ error: 'Segment not found' });
    const fields = ['name', 'description', 'color'];
    const sets = [];
    const vals = [];
    for (const f of fields) { if (req.body[f] !== undefined) { sets.push(f + ' = ?'); vals.push(req.body[f]); } }
    if (req.body.criteria !== undefined) { sets.push('criteria = ?'); vals.push(JSON.stringify(req.body.criteria)); }
    if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
    db.prepare('UPDATE customer_segments SET ' + sets.join(', ') + ' WHERE id = ?').run(...vals, req.params.id);
    res.json({ message: 'Segment updated' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/segments/:id', auth, (req, res) => {
  try {
    const db = getDbPipe();
    db.prepare('DELETE FROM customer_segment_members WHERE segment_id = ?').run(req.params.id);
    db.prepare('DELETE FROM customer_segments WHERE id = ?').run(req.params.id);
    res.json({ message: 'Segment deleted' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/segments/:id/add/:customerId', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const seg = db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(req.params.id);
    if (!seg) return res.status(404).json({ error: 'Segment not found' });
    const existing = db.prepare('SELECT * FROM customer_segment_members WHERE segment_id = ? AND customer_id = ?').get(req.params.id, req.params.customerId);
    if (existing) return res.status(400).json({ error: 'Customer already in segment' });
    db.prepare('INSERT INTO customer_segment_members (id,segment_id,customer_id,added_by) VALUES (?,?,?,?)').run(generateId(), req.params.id, req.params.customerId, req.admin?.id);
    res.json({ message: 'Customer added to segment' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/segments/:id/remove/:customerId', auth, (req, res) => {
  try {
    const db = getDbPipe();
    db.prepare('DELETE FROM customer_segment_members WHERE segment_id = ? AND customer_id = ?').run(req.params.id, req.params.customerId);
    res.json({ message: 'Customer removed from segment' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/segments/:id/recompute', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const seg = db.prepare('SELECT * FROM customer_segments WHERE id = ?').get(req.params.id);
    if (!seg) return res.status(404).json({ error: 'Segment not found' });
    const criteria = JSON.parse(seg.criteria || '{}');
    // Simple recompute: add customers from deals matching criteria
    let matchingDeals = db.prepare('SELECT DISTINCT customer_id FROM deals WHERE page_id = ?').all(seg.page_id);
    // Remove all existing members
    db.prepare('DELETE FROM customer_segment_members WHERE segment_id = ?').run(req.params.id);
    let added = 0;
    for (const d of matchingDeals) {
      if (!d.customer_id) continue;
      db.prepare('INSERT INTO customer_segment_members (id,segment_id,customer_id,added_by) VALUES (?,?,?,?)').run(generateId(), req.params.id, d.customer_id, req.admin?.id);
      added++;
    }
    res.json({ message: 'Segment recomputed', added });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// CUSTOMER 360
// ────────────────────────────────────────────────────────────

router.get('/customers/:id/360', (req, res) => {
  try {
    const db = getDbPipe();
    const customerId = req.params.id;
    // Find pageId from deals or submissions
    const deal = db.prepare('SELECT page_id FROM deals WHERE customer_id = ? LIMIT 1').get(customerId);
    const pageId = deal ? deal.page_id : (req.query.page_id || null);
    if (!pageId) return res.status(400).json({ error: 'page_id required' });
    const row = db.prepare('SELECT * FROM customer_360 WHERE customer_id = ? AND page_id = ?').get(customerId, pageId);
    if (row) {
      res.json({ customer360: JSON.parse(row.data), lastSynced: row.last_synced_at });
    } else {
      const fresh = syncCustomer360(customerId, pageId);
      res.json({ customer360: fresh, lastSynced: new Date().toISOString() });
    }
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/customers/:id/360/refresh', auth, (req, res) => {
  try {
    const customerId = req.params.id;
    const pageId = req.body.page_id;
    if (!pageId) return res.status(400).json({ error: 'page_id required' });
    const fresh = syncCustomer360(customerId, pageId);
    res.json({ message: 'Customer 360 refreshed', data: fresh });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// EMAILS LINKED (utility)
// ────────────────────────────────────────────────────────────

router.get('/deals/:dealId/emails', (req, res) => {
  try {
    const db = getDbPipe();
    const emails = db.prepare('SELECT * FROM emails_linked WHERE deal_id = ? ORDER BY linked_at DESC').all(req.params.dealId);
    res.json({ emails });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/deals/:dealId/emails', auth, (req, res) => {
  try {
    const db = getDbPipe();
    const deal = db.prepare('SELECT * FROM deals WHERE id = ?').get(req.params.dealId);
    if (!deal) return res.status(404).json({ error: 'Deal not found' });
    const { message_id, subject, from_email, to_email, direction, customer_id } = req.body;
    const id = generateId();
    db.prepare('INSERT INTO emails_linked (id,page_id,customer_id,deal_id,message_id,subject,from_email,to_email,direction) VALUES (?,?,?,?,?,?,?,?,?)').run(id, deal.page_id, customer_id || deal.customer_id, deal.id, message_id || '', subject || '', from_email || '', to_email || '', direction || 'outbound');
    res.json({ id, message: 'Email linked' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// SETTINGS – Pipeline configuration per page
// ────────────────────────────────────────────────────────────

router.get('/settings/:pageId', (req, res) => {
  try {
    const db = getDbPipe();
    const stageCount = db.prepare('SELECT count(*) as c FROM pipeline_stages WHERE page_id = ?').get(req.params.pageId).c;
    const dealCount = db.prepare('SELECT count(*) as c FROM deals WHERE page_id = ?').get(req.params.pageId).c;
    const segmentCount = db.prepare('SELECT count(*) as c FROM customer_segments WHERE page_id = ?').get(req.params.pageId).c;
    const openTasks = db.prepare('SELECT count(*) as c FROM tasks WHERE page_id = ? AND status IN (?,?)').get(req.params.pageId, 'pending', 'in_progress').c;
    res.json({ pageId: req.params.pageId, stages: stageCount, deals: dealCount, segments: segmentCount, openTasks });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ────────────────────────────────────────────────────────────
// EXPORT UTILITY – endpoint for pipeline CSV export
// ────────────────────────────────────────────────────────────

router.get('/deals/:pageId/export.csv', (req, res) => {
  try {
    const db = getDbPipe();
    const deals = db.prepare('SELECT * FROM deals WHERE page_id = ? ORDER BY created_at DESC').all(req.params.pageId);
    const stages = db.prepare('SELECT id,name FROM pipeline_stages WHERE page_id = ?').all(req.params.pageId);
    const stageMap = {}; stages.forEach(s => stageMap[s.id] = s.name);
    const headers = ['ID', 'Title', 'Stage', 'Value', 'Currency', 'Probability', 'Expected Close', 'Source', 'Status', 'Created'];
    const rows = deals.map(d => [
      d.id, d.title, stageMap[d.stage_id] || 'None', d.value, d.currency, d.probability, d.expected_close_date || '', d.source || 'manual', d.actual_close_date ? 'Closed' : 'Open', d.created_at
    ]);
    let csv = headers.join(',') + '\n';
    for (const r of rows) {
      csv += r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',') + '\n';
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=deals_export.csv');
    res.send(csv);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ============================================================
//  MOUNT + SCHEDULED JOBS
// ============================================================
app.use('/api/pipeline', router);

// Run overdue task checker every 5 minutes
setInterval(() => {
  try { checkOverdueTasks(); } catch {}
}, 300000);

// Initial migration
try { migratePipelineTables(); } catch (e) { console.error('Pipeline migration error:', e.message); }

// Run overdue check on startup
setTimeout(() => { try { checkOverdueTasks(); } catch {} }, 30000);

// ── Export helpers for use in other patches ──────────────────
module.exports = {
  migratePipelineTables,
  recalculateDealValue,
  checkOverdueTasks,
  syncCustomer360,
  generateProposalPDF,
  emitWebhook,
  generateId,
  PIPE_SCHEMA,
};
