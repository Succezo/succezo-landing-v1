// ============================================================
//  REPORTING & EXPORT PATCH
//  BookMe Landing Platform
//  Loaded via require() from server.js
//  Variables in scope: app, db, uuidv4, auth, audit
// ============================================================

const crypto = require('crypto');

// ══════════════════════════════════════════════════════════════
//  SECTION A – DATABASE SCHEMAS
// ══════════════════════════════════════════════════════════════

const SCHEMA = `
  -- Report templates (saved report configurations)
  CREATE TABLE IF NOT EXISTS report_templates (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    description   TEXT DEFAULT '',
    report_type   TEXT NOT NULL,
    template_data TEXT DEFAULT '{}',
    created_by    TEXT,
    created_at    TEXT DEFAULT (datetime('now')),
    updated_at    TEXT DEFAULT (datetime('now'))
  );

  -- Scheduled reports (automated generation + delivery)
  CREATE TABLE IF NOT EXISTS scheduled_reports (
    id            TEXT PRIMARY KEY,
    template_id   TEXT,
    report_type   TEXT NOT NULL,
    name          TEXT NOT NULL,
    schedule      TEXT DEFAULT 'weekly',
    schedule_day  INTEGER DEFAULT 1,
    schedule_hour INTEGER DEFAULT 9,
    recipients    TEXT DEFAULT '[]',
    filters       TEXT DEFAULT '{}',
    format        TEXT DEFAULT 'pdf',
    enabled       INTEGER DEFAULT 1,
    last_sent_at  TEXT,
    next_run_at   TEXT,
    created_by    TEXT,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  -- Generated reports (output storage)
  CREATE TABLE IF NOT EXISTS generated_reports (
    id            TEXT PRIMARY KEY,
    template_id   TEXT,
    report_type   TEXT NOT NULL,
    name          TEXT NOT NULL,
    format        TEXT DEFAULT 'pdf',
    data          TEXT NOT NULL,
    row_count     INTEGER DEFAULT 0,
    filters       TEXT DEFAULT '{}',
    generated_by  TEXT,
    expires_at    TEXT,
    created_at    TEXT DEFAULT (datetime('now'))
  );

  -- Role-permission matrix
  CREATE TABLE IF NOT EXISTS role_permissions (
    id         TEXT PRIMARY KEY,
    role       TEXT NOT NULL,
    resource   TEXT NOT NULL,
    can_view   INTEGER DEFAULT 0,
    can_create INTEGER DEFAULT 0,
    can_edit   INTEGER DEFAULT 0,
    can_delete INTEGER DEFAULT 0,
    UNIQUE(role, resource)
  );

  -- Admin invitations
  CREATE TABLE IF NOT EXISTS admin_invitations (
    id         TEXT PRIMARY KEY,
    email      TEXT NOT NULL,
    role       TEXT DEFAULT 'viewer',
    invited_by TEXT,
    token      TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    accepted_at TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );
`;

db.exec(SCHEMA);

// ══════════════════════════════════════════════════════════════
//  SECTION B – PRE-SEED DEFAULT ROLE PERMISSIONS
// ══════════════════════════════════════════════════════════════

function seedRolePermissions() {
  const check = db.prepare('SELECT count(*) as c FROM role_permissions').get().c;
  if (check > 0) return;

  const ins = db.prepare('INSERT OR IGNORE INTO role_permissions (id, role, resource, can_view, can_create, can_edit, can_delete) VALUES (?,?,?,?,?,?,?)');

  const resources = [
    'pages', 'bookings', 'services', 'submissions', 'chats',
    'crm_leads', 'crm_deals', 'crm_companies', 'crm_contacts',
    'staff', 'blog_posts', 'analytics', 'reports', 'settings', 'users',
    'funnels', 'payments', 'invoices'
  ];

  // Super admin: full access
  resources.forEach((r, i) => {
    ins.run('sp_' + i, 'super_admin', r, 1, 1, 1, 1);
  });

  // Admin: full except settings + users management
  resources.forEach((r, i) => {
    const id = 'ar_' + i;
    const del = (r === 'settings' || r === 'users') ? 0 : 1;
    ins.run(id, 'admin', r, 1, 1, 1, del);
  });

  // Editor: view, create, edit, no delete
  const editable = resources.filter(r => r !== 'settings' && r !== 'users');
  editable.forEach((r, i) => {
    ins.run('ed_' + i, 'editor', r, 1, 1, 1, 0);
  });

  // Viewer: view only
  resources.forEach((r, i) => {
    ins.run('vi_' + i, 'viewer', r, 1, 0, 0, 0);
  });
}

seedRolePermissions();

// ══════════════════════════════════════════════════════════════
//  SECTION C – HELPERS
// ══════════════════════════════════════════════════════════════

function hasPermission(role, resource, action) {
  const row = db.prepare('SELECT ' + action + ' as allowed FROM role_permissions WHERE role = ? AND resource = ?').get(role || 'viewer', resource);
  return row ? !!row.allowed : false;
}

function requirePermission(resource, action) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const role = req.user.role || 'viewer';
    if (hasPermission(role, resource, action)) return next();
    return res.status(403).json({ error: 'Forbidden: missing ' + action + ' permission on ' + resource });
  };
}

function parseDateFilter(filters) {
  const dateFrom = filters?.date_from ? new Date(filters.date_from) : null;
  const dateTo   = filters?.date_to ? new Date(filters.date_to) : null;
  const pageId   = filters?.page_id || null;
  const status   = filters?.status || null;
  return { dateFrom, dateTo, pageId, status };
}

function buildDateCondition(table, field, dateFrom, dateTo) {
  const parts = [];
  const params = [];
  if (dateFrom) { parts.push(table + '.' + field + ' >= ?'); params.push(dateFrom.toISOString()); }
  if (dateTo)   { parts.push(table + '.' + field + ' <= ?'); params.push(dateTo.toISOString().split('T')[0] + ' 23:59:59'); }
  return { condition: parts.length ? ' AND ' + parts.join(' AND ') : '', params };
}

function getPageTitles() {
  return db.prepare('SELECT id, title FROM pages').all().reduce((m, r) => { m[r.id] = r.title; return m; }, {});
}

function getServiceNames() {
  return db.prepare('SELECT id, name FROM services').all().reduce((m, r) => { m[r.id] = r.name; return m; }, {});
}

// ══════════════════════════════════════════════════════════════
//  SECTION D – REPORT GENERATORS
// ══════════════════════════════════════════════════════════════

function escapeCSV(val) {
  if (val === null || val === undefined) return '';
  const s = String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function generateCSV(rows, columns) {
  const lines = [columns.join(',')];
  rows.forEach(r => {
    lines.push(columns.map(c => escapeCSV(r[c])).join(','));
  });
  return lines.join('\n');
}

function generateXLS(data) {
  const rows = data.rows || [];
  const columns = data.columns || [];
  const title = data.title || 'Report';

  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<?mso-application progid="Excel.Sheet"?>\n';
  xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
  xml += ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n';
  xml += ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n';
  xml += ' <Styles>\n';
  xml += '  <Style ss:ID="header">\n';
  xml += '   <Font ss:Bold="1" ss:Color="#FFFFFF"/>\n';
  xml += '   <Interior ss:Color="#3b82f6" ss:Pattern="Solid"/>\n';
  xml += '  </Style>\n';
  xml += '  <Style ss:ID="title">\n';
  xml += '   <Font ss:Bold="1" ss:Size="14"/>\n';
  xml += '  </Style>\n';
  xml += ' </Styles>\n';
  xml += ' <Worksheet ss:Name="' + escapeCSV(title) + '">\n';
  xml += '  <Table>\n';

  if (title) {
    xml += '   <Row><Cell ss:MergedAcross="' + (columns.length - 1) + '" ss:StyleID="title"><Data ss:Type="String">' + escapeCSV(title) + '</Data></Cell></Row>\n';
  }
  if (data.generatedAt) {
    xml += '   <Row><Cell ss:MergedAcross="' + (columns.length - 1) + '"><Data ss:Type="String">Generated: ' + escapeCSV(data.generatedAt) + '</Data></Cell></Row>\n';
  }

  // Header
  xml += '   <Row ss:StyleID="header">\n';
  columns.forEach(col => {
    xml += '    <Cell><Data ss:Type="String">' + escapeCSV(col) + '</Data></Cell>\n';
  });
  xml += '   </Row>\n';

  // Data rows
  rows.forEach(r => {
    xml += '   <Row>\n';
    columns.forEach(c => {
      xml += '    <Cell><Data ss:Type="String">' + escapeCSV(r[c]) + '</Data></Cell>\n';
    });
    xml += '   </Row>\n';
  });

  xml += '  </Table>\n';
  xml += ' </Worksheet>\n';
  xml += '</Workbook>';
  return xml;
}

function generatePDFHTML(data) {
  const title = data.title || 'Report';
  const columns = data.columns || [];
  const rows = data.rows || [];
  const meta = data.metadata || {};

  let html = '<!DOCTYPE html><html><head><meta charset="UTF-8">';
  html += '<title>' + escapeCSV(title) + '</title>';
  html += '<style>';
  html += 'body{font-family:Arial,sans-serif;margin:40px;color:#333;}';
  html += 'h1{color:#1e293b;border-bottom:2px solid #3b82f6;padding-bottom:10px;}';
  html += '.meta{color:#64748b;margin-bottom:20px;font-size:14px;}';
  html += '.totals{background:#f1f5f9;padding:15px;border-radius:6px;margin-bottom:20px;}';
  html += 'table{width:100%;border-collapse:collapse;margin-top:10px;}';
  html += 'th{background:#3b82f6;color:#fff;padding:10px;text-align:left;font-size:13px;}';
  html += 'td{padding:8px 10px;border-bottom:1px solid #e2e8f0;font-size:13px;}';
  html += 'tr:nth-child(even){background:#f8fafc;}';
  html += '.footer{margin-top:30px;font-size:11px;color:#94a3b8;text-align:center;}';
  html += '@media print{body{margin:20px;}th{background:#3b82f6!important;-webkit-print-color-adjust:exact;}}';
  html += '</style></head><body>';

  html += '<h1>' + escapeCSV(title) + '</h1>';
  html += '<div class="meta">Generated: ' + escapeCSV(meta.generated_at || '') + ' | By: ' + escapeCSV(meta.generated_by || 'N/A') + '</div>';

  if (Object.keys(meta).length > 2) {
    html += '<div class="totals">';
    Object.entries(meta).forEach(([k, v]) => {
      if (k !== 'generated_at' && k !== 'generated_by') {
        html += '<strong>' + escapeCSV(k) + ':</strong> ' + escapeCSV(v) + '<br>';
      }
    });
    html += '</div>';
  }

  if (columns.length && rows.length) {
    html += '<table><thead><tr>';
    columns.forEach(c => html += '<th>' + escapeCSV(c) + '</th>');
    html += '</tr></thead><tbody>';
    rows.forEach(r => {
      html += '<tr>';
      columns.forEach(c => html += '<td>' + escapeCSV(r[c]) + '</td>');
      html += '</tr>';
    });
    html += '</tbody></table>';
  } else {
    html += '<p>No data available for this report.</p>';
  }

  html += '<div class="footer">BookMe Landing Platform | Confidential</div>';
  html += '</body></html>';
  return html;
}

// ─── Report type definitions ─────────────────────────────────

const REPORT_TYPES = {
  bookings: { label: 'Bookings Report', description: 'All bookings with customer, service, staff, date, status, and amount details' },
  payments: { label: 'Payments Report', description: 'Payment transactions with status, method, amounts, and dates' },
  customers: { label: 'Customers Report', description: 'Customer overview with appointment counts and totals' },
  conversations: { label: 'Conversations Report', description: 'Chat conversations with message counts and response times' },
  staff_performance: { label: 'Staff Performance', description: 'Per-staff metrics: bookings, revenue, completion rate, ratings' },
  revenue: { label: 'Revenue Report', description: 'Time-series revenue, totals by service and page' },
  page_submissions: { label: 'Page Submissions', description: 'Form submissions from landing pages with all field values' },
  funnel_performance: { label: 'Funnel Performance', description: 'Visitor counts, conversion rates, revenue per funnel' },
  blog_posts: { label: 'Blog Posts Report', description: 'Posts with views, comments, status, and publication dates' },
  security_events: { label: 'Security Events', description: 'Audit log events with severity, admin, and timestamps' }
};

// ─── Individual report generators ────────────────────────────

function generateBookingsReport(filters) {
  const { dateFrom, dateTo, pageId, status } = parseDateFilter(filters);
  const pageTitles = getPageTitles();
  const serviceNames = getServiceNames();

  let sql = 'SELECT b.id, b.visitor_name, b.visitor_email, b.visitor_phone, b.date, b.time_slot, b.duration_min, b.status, b.notes, b.created_at, b.page_id, s.name as service_name';
  sql += ' FROM bookings b LEFT JOIN services s ON b.service_id = s.id WHERE 1=1';
  const p = [];
  if (pageId) { sql += ' AND b.page_id = ?'; p.push(pageId); }
  if (status) { sql += ' AND b.status = ?'; p.push(status); }
  if (dateFrom) { sql += ' AND b.date >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND b.date <= ?'; p.push(dateTo.toISOString().split('T')[0]); }
  sql += ' ORDER BY b.date DESC, b.time_slot DESC';

  const rows = db.prepare(sql).all(...p);
  const mapped = rows.map(r => ({
    id: r.id,
    customer_name: r.visitor_name || '',
    email: r.visitor_email || '',
    service: r.service_name || 'N/A',
    staff: '',
    scheduled_at: r.date + ' ' + r.time_slot,
    status: r.status,
    amount: '',
    page: pageTitles[r.page_id] || r.page_id
  }));

  return {
    title: 'Bookings Report',
    columns: ['id', 'customer_name', 'email', 'service', 'staff', 'scheduled_at', 'status', 'amount', 'page'],
    rows: mapped,
    metadata: { total_rows: mapped.length, report_type: 'bookings', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generatePaymentsReport(filters) {
  const { dateFrom, dateTo, status } = parseDateFilter(filters);

  let sql = 'SELECT * FROM booking_payments WHERE 1=1';
  const p = [];
  if (dateFrom) { sql += ' AND created_at >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND created_at <= ?'; p.push(dateTo.toISOString().split('T')[0] + ' 23:59:59'); }
  if (status)   { sql += ' AND status = ?'; p.push(status); }
  sql += ' ORDER BY created_at DESC';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  const mapped = rows.map(r => ({
    id: r.id,
    customer: '',
    amount: r.amount || 0,
    currency: r.currency || 'USD',
    payment_status: r.status || '',
    method: r.payment_method || 'N/A',
    transaction_id: r.transaction_id || '',
    created_at: r.created_at || ''
  }));

  return {
    title: 'Payments Report',
    columns: ['id', 'customer', 'amount', 'currency', 'payment_status', 'method', 'transaction_id', 'created_at'],
    rows: mapped,
    metadata: { total_rows: mapped.length, total_amount: mapped.reduce((s, r) => s + parseFloat(r.amount || 0), 0), report_type: 'payments', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateCustomersReport(filters) {
  const { dateFrom, dateTo } = parseDateFilter(filters);
  const pageTitles = getPageTitles();

  let sql = 'SELECT b.visitor_email, b.visitor_name, b.visitor_phone, b.page_id, count(*) as bookings_count, sum(b.duration_min) as total_minutes';
  sql += ' FROM bookings b WHERE b.visitor_email IS NOT NULL AND b.visitor_email != \'\'';
  const p = [];
  if (dateFrom) { sql += ' AND b.date >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND b.date <= ?'; p.push(dateTo.toISOString().split('T')[0]); }
  if (filters?.page_id) { sql += ' AND b.page_id = ?'; p.push(filters.page_id); }
  sql += ' GROUP BY b.visitor_email ORDER BY bookings_count DESC';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  const mapped = rows.map(r => ({
    email: r.visitor_email || '',
    name: r.visitor_name || '',
    phone: r.visitor_phone || '',
    page: pageTitles[r.page_id] || r.page_id || '',
    bookings_count: r.bookings_count,
    total_minutes: r.total_minutes || 0
  }));

  return {
    title: 'Customers Report',
    columns: ['email', 'name', 'phone', 'page', 'bookings_count', 'total_minutes'],
    rows: mapped,
    metadata: { total_customers: mapped.length, total_bookings: mapped.reduce((s, r) => s + parseInt(r.bookings_count || 0), 0), report_type: 'customers', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateConversationsReport(filters) {
  const { dateFrom, dateTo, pageId } = parseDateFilter(filters);
  const pageTitles = getPageTitles();

  let sql = 'SELECT c.id, c.page_id, c.visitor_name, c.visitor_email, c.status, c.created_at,';
  sql += ' count(cm.id) as message_count,';
  sql += ' sum(CASE WHEN cm.sender_type = \'visitor\' THEN 1 ELSE 0 END) as visitor_messages,';
  sql += ' sum(CASE WHEN cm.sender_type = \'agent\' THEN 1 ELSE 0 END) as agent_messages,';
  sql += ' min(cm.created_at) as first_message,';
  sql += ' max(cm.created_at) as last_message';
  sql += ' FROM chats c LEFT JOIN chat_messages cm ON c.id = cm.chat_id';
  sql += ' WHERE 1=1';

  const p = [];
  if (pageId) { sql += ' AND c.page_id = ?'; p.push(pageId); }
  if (dateFrom) { sql += ' AND c.created_at >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND c.created_at <= ?'; p.push(dateTo.toISOString().split('T')[0] + ' 23:59:59'); }
  sql += ' GROUP BY c.id ORDER BY c.created_at DESC';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  const mapped = rows.map(r => ({
    id: r.id,
    page: pageTitles[r.page_id] || r.page_id || '',
    visitor_name: r.visitor_name || '',
    visitor_email: r.visitor_email || '',
    status: r.status,
    message_count: r.message_count || 0,
    visitor_messages: r.visitor_messages || 0,
    agent_messages: r.agent_messages || 0,
    first_message: r.first_message || '',
    last_message: r.last_message || '',
    created_at: r.created_at || ''
  }));

  return {
    title: 'Conversations Report',
    columns: ['id', 'page', 'visitor_name', 'visitor_email', 'status', 'message_count', 'visitor_messages', 'agent_messages', 'first_message', 'last_message', 'created_at'],
    rows: mapped,
    metadata: { total_conversations: mapped.length, total_messages: mapped.reduce((s, r) => s + parseInt(r.message_count || 0), 0), report_type: 'conversations', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateStaffPerformanceReport(filters) {
  const { dateFrom, dateTo } = parseDateFilter(filters);
  const dateCond = (field) => {
    const c = buildDateCondition('b', field, dateFrom, dateTo);
    return c;
  };

  let sql = 'SELECT s.id, s.name, s.email, s.role,';
  sql += ' count(b.id) as bookings_count,';
  sql += ' sum(CASE WHEN b.status = \'confirmed\' OR b.status = \'completed\' THEN 1 ELSE 0 END) as completed_count,';
  sql += ' sum(CASE WHEN b.status = \'cancelled\' THEN 1 ELSE 0 END) as cancelled_count,';
  sql += ' sum(CASE WHEN b.status = \'completed\' THEN 1 ELSE 0 END) as successful_count,';
  sql += ' sum(b.duration_min) as total_minutes';
  sql += ' FROM staff_members s';
  sql += ' LEFT JOIN bookings b ON b.visitor_name = s.name';

  const dateWhere = dateFrom || dateTo;
  if (dateWhere) {
    const dc = buildDateCondition('b', 'date', dateFrom, dateTo);
    sql += ' WHERE 1=1' + dc.condition;
  } else {
    sql += ' WHERE 1=1';
  }
  sql += ' AND s.is_active = 1';
  sql += ' GROUP BY s.id ORDER BY bookings_count DESC';

  let rows;
  try { rows = db.prepare(sql).all(); } catch (e) { rows = []; }

  const mapped = rows.map(r => {
    const total = r.bookings_count || 0;
    const completed = r.completed_count || 0;
    return {
      id: r.id,
      name: r.name,
      email: r.email || '',
      role: r.role,
      bookings_count: total,
      completed_count: completed,
      cancelled_count: r.cancelled_count || 0,
      completion_rate: total > 0 ? Math.round((completed / total) * 100) + '%' : '0%',
      total_minutes: r.total_minutes || 0
    };
  });

  return {
    title: 'Staff Performance Report',
    columns: ['id', 'name', 'email', 'role', 'bookings_count', 'completed_count', 'cancelled_count', 'completion_rate', 'total_minutes'],
    rows: mapped,
    metadata: { total_staff: mapped.length, report_type: 'staff_performance', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateRevenueReport(filters) {
  const { dateFrom, dateTo, pageId } = parseDateFilter(filters);
  const pageTitles = getPageTitles();
  const serviceNames = getServiceNames();

  // Revenue by date (aggregated)
  let sql = 'SELECT date, count(*) as bookings, sum(duration_min) as total_minutes FROM bookings WHERE 1=1';
  const p = [];
  if (dateFrom) { sql += ' AND date >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND date <= ?'; p.push(dateTo.toISOString().split('T')[0]); }
  if (pageId)   { sql += ' AND page_id = ?'; p.push(pageId); }
  sql += ' GROUP BY date ORDER BY date ASC';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  // By service
  const byService = {};
  const byPage = {};
  let totalBookings = 0;
  let totalMinutes = 0;

  rows.forEach(r => {
    totalBookings += r.bookings;
    totalMinutes += r.total_minutes || 0;
  });

  // Page breakdown
  const pageSql = 'SELECT page_id, count(*) as c FROM bookings WHERE 1=1';
  const pp = [];
  if (dateFrom) { pp.push(' AND date >= \'' + dateFrom.toISOString().split('T')[0] + '\''); }
  if (dateTo)   { pp.push(' AND date <= \'' + dateTo.toISOString().split('T')[0] + '\''); }
  const pageRows = db.prepare(pageSql + pp.join(' ') + ' GROUP BY page_id').all();

  const timeSeries = rows.map(r => ({
    date: r.date,
    bookings: r.bookings,
    estimated_revenue: (r.bookings * 50), // rough estimate
    total_minutes: r.total_minutes || 0
  }));

  return {
    title: 'Revenue Report',
    columns: ['date', 'bookings', 'estimated_revenue', 'total_minutes'],
    rows: timeSeries,
    metadata: {
      total_bookings: totalBookings,
      total_estimated_revenue: totalBookings * 50,
      total_minutes: totalMinutes,
      by_page: pageRows.map(r => ({ page: pageTitles[r.page_id] || r.page_id, count: r.c })),
      report_type: 'revenue', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {})
    }
  };
}

function generatePageSubmissionsReport(filters) {
  const { dateFrom, dateTo, pageId } = parseDateFilter(filters);
  const pageTitles = getPageTitles();

  let sql = 'SELECT s.id, s.page_id, s.form_type, s.data, s.status, s.created_at';
  sql += ' FROM submissions s WHERE 1=1';
  const p = [];
  if (pageId)   { sql += ' AND s.page_id = ?'; p.push(pageId); }
  if (dateFrom) { sql += ' AND s.created_at >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND s.created_at <= ?'; p.push(dateTo.toISOString().split('T')[0] + ' 23:59:59'); }
  if (filters?.status) { sql += ' AND s.status = ?'; p.push(filters.status); }
  sql += ' ORDER BY s.created_at DESC';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  const mapped = rows.map(r => {
    let dataStr = '';
    try {
      const data = JSON.parse(r.data || '{}');
      dataStr = Object.entries(data).map(([k, v]) => k + ': ' + v).join('; ');
    } catch (e) { dataStr = r.data || ''; }
    return {
      id: r.id,
      page: pageTitles[r.page_id] || r.page_id || '',
      form_type: r.form_type || '',
      data_summary: dataStr.substring(0, 200),
      status: r.status,
      created_at: r.created_at || ''
    };
  });

  return {
    title: 'Page Submissions Report',
    columns: ['id', 'page', 'form_type', 'data_summary', 'status', 'created_at'],
    rows: mapped,
    metadata: { total_submissions: mapped.length, report_type: 'page_submissions', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateFunnelPerformanceReport(filters) {
  // Use funnel_events for step-level analytics
  const funnels = db.prepare('SELECT * FROM funnels').all();
  const pageTitles = getPageTitles();

  const funnelData = funnels.map(funnel => {
    const steps = db.prepare('SELECT * FROM funnel_steps WHERE funnel_id = ? ORDER BY sort_order').all(funnel.id);

    const stepData = steps.map(step => {
      const visitors = db.prepare('SELECT count(DISTINCT visitor_id) as cnt FROM funnel_events WHERE funnel_id = ? AND step_id = ?').get(funnel.id, step.id);
      return {
        step_id: step.id,
        step_title: step.title,
        visitors: visitors?.cnt || 0
      };
    });

    const totalVisitors = stepData[0]?.visitors || 0;
    const conversionRate = totalVisitors > 0 ? ((stepData[stepData.length - 1]?.visitors || 0) / totalVisitors * 100).toFixed(1) + '%' : 'N/A';

    return {
      funnel_id: funnel.id,
      funnel_name: funnel.name,
      status: funnel.status || 'draft',
      total_visitors: totalVisitors,
      steps: stepData,
      conversion_rate: conversionRate
    };
  });

  // Flatten to rows
  const rows = [];
  funnelData.forEach(f => {
    f.steps.forEach(s => {
      rows.push({
        funnel_name: f.funnel_name,
        funnel_status: f.status,
        step_title: s.step_title,
        visitors: s.visitors
      });
    });
  });

  return {
    title: 'Funnel Performance Report',
    columns: ['funnel_name', 'funnel_status', 'step_title', 'visitors'],
    rows: rows,
    metadata: { total_funnels: funnels.length, report_type: 'funnel_performance', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateBlogPostsReport(filters) {
  const { dateFrom, dateTo, status } = parseDateFilter(filters);

  let sql = 'SELECT bp.id, bp.title, bp.slug, bp.status, bp.views, bp.likes, bp.comment_count, bp.reading_time, bp.is_featured, bp.created_at, bp.published_at, bc.name as category_name';
  sql += ' FROM blog_posts bp LEFT JOIN blog_categories bc ON bp.category_id = bc.id WHERE 1=1';
  const p = [];
  if (dateFrom) { sql += ' AND bp.created_at >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND bp.created_at <= ?'; p.push(dateTo.toISOString().split('T')[0] + ' 23:59:59'); }
  if (status)   { sql += ' AND bp.status = ?'; p.push(status); }
  sql += ' ORDER BY bp.created_at DESC';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  const mapped = rows.map(r => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    status: r.status,
    category: r.category_name || '',
    views: r.views || 0,
    likes: r.likes || 0,
    comment_count: r.comment_count || 0,
    reading_time: r.reading_time || 0,
    is_featured: r.is_featured ? 'Yes' : 'No',
    published_at: r.published_at || 'N/A',
    created_at: r.created_at || ''
  }));

  return {
    title: 'Blog Posts Report',
    columns: ['id', 'title', 'slug', 'status', 'category', 'views', 'likes', 'comment_count', 'reading_time', 'is_featured', 'published_at', 'created_at'],
    rows: mapped,
    metadata: { total_posts: mapped.length, published: mapped.filter(r => r.status === 'published').length, draft: mapped.filter(r => r.status === 'draft').length, report_type: 'blog_posts', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}) }
  };
}

function generateSecurityEventsReport(filters) {
  // Use audit_log table (security layer)
  const { dateFrom, dateTo } = parseDateFilter(filters);

  let sql = 'SELECT * FROM audit_log WHERE 1=1';
  const p = [];
  if (dateFrom) { sql += ' AND created_at >= ?'; p.push(dateFrom.toISOString().split('T')[0]); }
  if (dateTo)   { sql += ' AND created_at <= ?'; p.push(dateTo.toISOString().split('T')[0] + ' 23:59:59'); }
  if (filters?.admin_id) { sql += ' AND admin_id = ?'; p.push(filters.admin_id); }
  sql += ' ORDER BY created_at DESC LIMIT 500';

  let rows;
  try { rows = db.prepare(sql).all(...p); } catch (e) { rows = []; }

  const mapped = rows.map(r => ({
    id: r.id,
    admin_id: r.admin_id || 'system',
    action: r.action || '',
    details: (r.details || '').substring(0, 300),
    ip_address: r.ip_address || '',
    created_at: r.created_at || ''
  }));

  return {
    title: 'Security Events Report',
    columns: ['id', 'admin_id', 'action', 'details', 'ip_address', 'created_at'],
    rows: mapped,
    metadata: { total_events: mapped.length, report_type: 'security_events', generated_at: new Date().toISOString(), filters: JSON.stringify(filters || {}), restricted: true }
  };
}

const REPORT_GENERATORS = {
  bookings: generateBookingsReport,
  payments: generatePaymentsReport,
  customers: generateCustomersReport,
  conversations: generateConversationsReport,
  staff_performance: generateStaffPerformanceReport,
  revenue: generateRevenueReport,
  page_submissions: generatePageSubmissionsReport,
  funnel_performance: generateFunnelPerformanceReport,
  blog_posts: generateBlogPostsReport,
  security_events: generateSecurityEventsReport
};

// ══════════════════════════════════════════════════════════════
//  SECTION E – FORMAT CONVERTERS
// ══════════════════════════════════════════════════════════════

function formatReport(data, format) {
  switch (format) {
    case 'csv':
      return {
        contentType: 'text/csv',
        body: generateCSV(data.rows, data.columns),
        filename: (data.title || 'report').replace(/\s+/g, '_') + '.csv'
      };
    case 'xls':
      return {
        contentType: 'application/vnd.ms-excel',
        body: generateXLS(data),
        filename: (data.title || 'report').replace(/\s+/g, '_') + '.xls'
      };
    case 'pdf':
      return {
        contentType: 'text/html',
        body: generatePDFHTML(data),
        filename: (data.title || 'report').replace(/\s+/g, '_') + '.html'
      };
    case 'json':
    default:
      return {
        contentType: 'application/json',
        body: JSON.stringify(data, null, 2),
        filename: (data.title || 'report').replace(/\s+/g, '_') + '.json'
      };
  }
}

// ══════════════════════════════════════════════════════════════
//  SECTION F – SCHEDULED REPORT WORKER
// ══════════════════════════════════════════════════════════════

const scheduledWorkers = new Set();

function runScheduledWorker() {
  if (scheduledWorkers.has('main')) return;
  scheduledWorkers.add('main');

  try {
    const now = new Date().toISOString();
    const due = db.prepare('SELECT * FROM scheduled_reports WHERE enabled = 1 AND next_run_at IS NOT NULL AND next_run_at <= ?').all(now);

    due.forEach(sched => {
      try {
        const generator = REPORT_GENERATORS[sched.report_type];
        if (!generator) return;

        const filters = JSON.parse(sched.filters || '{}');
        const data = generator(filters);

        const reportId = uuidv4();
        const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        const output = formatReport(data, sched.format);

        const finalData = {
          ...data,
          format: sched.format,
          format_data: output.body,
          contentType: output.contentType
        };

        db.prepare('INSERT INTO generated_reports (id, template_id, report_type, name, format, data, row_count, filters, generated_by, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
          .run(reportId, sched.template_id, sched.report_type, sched.name, sched.format, JSON.stringify(finalData), data.rows ? data.rows.length : 0, sched.filters, sched.created_by, expiresAt);

        // Compute next run
        const current = new Date(sched.next_run_at);
        let next;
        if (sched.schedule === 'daily') {
          next = new Date(current);
          next.setDate(next.getDate() + 1);
          next.setHours(sched.schedule_hour || 9, 0, 0, 0);
        } else if (sched.schedule === 'weekly') {
          next = new Date(current);
          next.setDate(next.getDate() + 7);
          next.setHours(sched.schedule_hour || 9, 0, 0, 0);
        } else if (sched.schedule === 'monthly') {
          next = new Date(current);
          next.setMonth(next.getMonth() + 1);
          next.setHours(sched.schedule_hour || 9, 0, 0, 0);
        } else {
          next = new Date(current);
          next.setDate(next.getDate() + 7);
        }

        db.prepare('UPDATE scheduled_reports SET last_sent_at = ?, next_run_at = ? WHERE id = ?').run(now, next.toISOString(), sched.id);

        // Email recipients
        const recipients = JSON.parse(sched.recipients || '[]');
        if (recipients.length > 0) {
          const smtpConfigured = process.env.SMTP_HOST;
          if (smtpConfigured) {
            const subject = 'Scheduled Report: ' + sched.name;
            recipients.forEach(email => {
              sendEmail({ to: email, subject, text: 'Your scheduled report "' + sched.name + '" is ready. Download it from the dashboard.' });
            });
          } else {
            console.log('[ScheduledReport] Would send to recipients:', JSON.stringify(recipients), '| Report:', reportId);
          }
        }

        audit({ user: { admin_id: sched.created_by } }, 'scheduled_report_generated', { scheduleId: sched.id, reportId, reportType: sched.report_type });
      } catch (err) {
        console.error('[ScheduledReport] Error running schedule', sched.id, err.message);
      }
    });
  } finally {
    scheduledWorkers.delete('main');
  }
}

// Run every 60 seconds
setInterval(runScheduledWorker, 60000);

// Cleanup expired generated reports (older than 30 days)
setInterval(() => {
  try {
    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare('DELETE FROM generated_reports WHERE expires_at < ?').run(cutoff);
  } catch (e) { /* ignore */ }
}, 3600000);

// ══════════════════════════════════════════════════════════════
//  SECTION G – API ROUTES
// ══════════════════════════════════════════════════════════════

// ─── Report Types ────────────────────────────────────────────

app.get('/api/reports/types', auth, (req, res) => {
  res.json(Object.entries(REPORT_TYPES).map(([key, val]) => ({ key, ...val })));
});

// ─── Generate Report ─────────────────────────────────────────

app.post('/api/reports/generate', auth, (req, res) => {
  const { report_type, filters = {}, format = 'pdf', name } = req.body;
  if (!report_type || !REPORT_GENERATORS[report_type]) {
    return res.status(400).json({ error: 'Invalid report_type. Available: ' + Object.keys(REPORT_GENERATORS).join(', ') });
  }

  // Permission check for security events
  if (report_type === 'security_events' && !hasPermission(req.user.role, 'reports', 'view')) {
    return res.status(403).json({ error: 'Forbidden: security reports require reports:view permission' });
  }

  try {
    const generator = REPORT_GENERATORS[report_type];
    const data = generator(filters);

    if (!name) name = REPORT_TYPES[report_type].label + ' - ' + new Date().toLocaleDateString();

    const reportId = uuidv4();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    const output = formatReport(data, format);

    const finalData = {
      ...data,
      format: format,
      format_data: output.body,
      contentType: output.contentType
    };

    db.prepare('INSERT INTO generated_reports (id, report_type, name, format, data, row_count, filters, generated_by, expires_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(reportId, report_type, name, format, JSON.stringify(finalData), data.rows ? data.rows.length : 0, JSON.stringify(filters), req.user.admin_id, expiresAt);

    audit(req, 'report_generated', { reportId, reportType: report_type, format, rowCount: data.rows ? data.rows.length : 0 });

    res.json({ id: reportId, name, report_type, format, row_count: data.rows ? data.rows.length : 0, download_url: '/api/reports/download/' + reportId });
  } catch (err) {
    console.error('[Report] Generate error:', err.message);
    res.status(500).json({ error: 'Failed to generate report: ' + err.message });
  }
});

// ─── Download Report ─────────────────────────────────────────

app.get('/api/reports/download/:id', auth, (req, res) => {
  const report = db.prepare('SELECT * FROM generated_reports WHERE id = ?').get(req.params.id);
  if (!report) return res.status(404).json({ error: 'Report not found or expired' });

  let parsed;
  try { parsed = JSON.parse(report.data); } catch (e) { parsed = { format_data: report.data }; }

  const contentType = parsed.contentType || 'application/octet-stream';
  const formatData = parsed.format_data || parsed.data || '';
  const filename = report.name.replace(/[^a-zA-Z0-9_\- ]/g, '').replace(/\s+/g, '_') + '.' + (report.format === 'xls' ? 'xls' : report.format === 'csv' ? 'csv' : report.format === 'json' ? 'json' : 'html');

  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"');
  res.send(formatData);
});

// ─── Delete Generated Report ─────────────────────────────────

app.delete('/api/reports/:id', auth, (req, res) => {
  db.prepare('DELETE FROM generated_reports WHERE id = ?').run(req.params.id);
  audit(req, 'report_deleted', { reportId: req.params.id });
  res.json({ message: 'Deleted' });
});

// ═══ REPORT TEMPLATES ═══════════════════════════════════════

app.get('/api/reports/templates', auth, (req, res) => {
  const templates = db.prepare('SELECT rt.*, a.name as created_by_name FROM report_templates rt LEFT JOIN admins a ON rt.created_by = a.id ORDER BY rt.updated_at DESC').all();
  res.json(templates.map(t => ({ ...t, template_data: JSON.parse(t.template_data || '{}') })));
});

app.post('/api/reports/templates', auth, (req, res) => {
  const { name, description, report_type, template_data = {} } = req.body;
  if (!name || !report_type) return res.status(400).json({ error: 'name and report_type are required' });
  if (!REPORT_GENERATORS[report_type]) return res.status(400).json({ error: 'Invalid report_type' });

  const id = uuidv4();
  db.prepare('INSERT INTO report_templates (id, name, description, report_type, template_data, created_by) VALUES (?,?,?,?,?,?)')
    .run(id, name, description || '', report_type, JSON.stringify(template_data), req.user.admin_id);

  audit(req, 'report_template_created', { templateId: id, name, reportType: report_type });
  res.json({ id, message: 'Template created' });
});

app.put('/api/reports/templates/:id', auth, (req, res) => {
  const { name, description, report_type, template_data } = req.body;
  const exists = db.prepare('SELECT id FROM report_templates WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Template not found' });

  db.prepare('UPDATE report_templates SET name=?, description=?, report_type=?, template_data=?, updated_at=datetime(\'now\') WHERE id=?')
    .run(name, description || '', report_type, JSON.stringify(template_data || {}), req.params.id);

  audit(req, 'report_template_updated', { templateId: req.params.id });
  res.json({ message: 'Updated' });
});

app.delete('/api/reports/templates/:id', auth, (req, res) => {
  db.prepare('DELETE FROM report_templates WHERE id = ?').run(req.params.id);
  audit(req, 'report_template_deleted', { templateId: req.params.id });
  res.json({ message: 'Deleted' });
});

// ═══ SCHEDULED REPORTS ═══════════════════════════════════════

app.get('/api/reports/scheduled', auth, (req, res) => {
  const scheduled = db.prepare('SELECT * FROM scheduled_reports ORDER BY created_at DESC').all();
  res.json(scheduled.map(s => ({
    ...s,
    recipients: JSON.parse(s.recipients || '[]'),
    filters: JSON.parse(s.filters || '{}')
  })));
});

app.post('/api/reports/scheduled', auth, (req, res) => {
  const { template_id, report_type, name, schedule, schedule_day, schedule_hour, recipients, filters, format } = req.body;
  if (!name || !report_type || !REPORT_GENERATORS[report_type]) {
    return res.status(400).json({ error: 'name and valid report_type are required' });
  }

  const id = uuidv4();
  const now = new Date();
  const nextRun = new Date(now);
  if (schedule === 'daily') {
    nextRun.setDate(nextRun.getDate() + 1);
  } else if (schedule === 'weekly') {
    nextRun.setDate(nextRun.getDate() + 7);
  } else if (schedule === 'monthly') {
    nextRun.setMonth(nextRun.getMonth() + 1);
  } else {
    nextRun.setDate(nextRun.getDate() + 7);
  }
  nextRun.setHours(schedule_hour || 9, 0, 0, 0);

  db.prepare('INSERT INTO scheduled_reports (id, template_id, report_type, name, schedule, schedule_day, schedule_hour, recipients, filters, format, enabled, next_run_at, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(id, template_id || null, report_type, name, schedule || 'weekly', schedule_day || 1, schedule_hour || 9, JSON.stringify(recipients || []), JSON.stringify(filters || {}), format || 'pdf', 1, nextRun.toISOString(), req.user.admin_id);

  audit(req, 'scheduled_report_created', { scheduleId: id, name, reportType: report_type, schedule });
  res.json({ id, message: 'Scheduled report created', next_run_at: nextRun.toISOString() });
});

app.put('/api/reports/scheduled/:id', auth, (req, res) => {
  const { name, schedule, schedule_day, schedule_hour, recipients, filters, format, enabled } = req.body;
  const exists = db.prepare('SELECT * FROM scheduled_reports WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Scheduled report not found' });

  db.prepare('UPDATE scheduled_reports SET name=?, schedule=?, schedule_day=?, schedule_hour=?, recipients=?, filters=?, format=?, enabled=? WHERE id=?')
    .run(name, schedule || exists.schedule, schedule_day ?? exists.schedule_day, schedule_hour ?? exists.schedule_hour, JSON.stringify(recipients || []), JSON.stringify(filters || {}), format || exists.format, enabled !== undefined ? (enabled ? 1 : 0) : exists.enabled, req.params.id);

  audit(req, 'scheduled_report_updated', { scheduleId: req.params.id });
  res.json({ message: 'Updated' });
});

app.delete('/api/reports/scheduled/:id', auth, (req, res) => {
  db.prepare('DELETE FROM scheduled_reports WHERE id = ?').run(req.params.id);
  audit(req, 'scheduled_report_deleted', { scheduleId: req.params.id });
  res.json({ message: 'Deleted' });
});

app.post('/api/reports/scheduled/:id/run-now', auth, (req, res) => {
  const sched = db.prepare('SELECT * FROM scheduled_reports WHERE id = ?').get(req.params.id);
  if (!sched) return res.status(404).json({ error: 'Scheduled report not found' });

  const generator = REPORT_GENERATORS[sched.report_type];
  if (!generator) return res.status(400).json({ error: 'Invalid report type' });

  const filters = JSON.parse(sched.filters || '{}');
  const data = generator(filters);
  const reportId = uuidv4();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const output = formatReport(data, sched.format);

  const finalData = { ...data, format: sched.format, format_data: output.body, contentType: output.contentType };

  db.prepare('INSERT INTO generated_reports (id, template_id, report_type, name, format, data, row_count, filters, generated_by, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(reportId, sched.template_id, sched.report_type, sched.name, sched.format, JSON.stringify(finalData), data.rows ? data.rows.length : 0, sched.filters, req.user.admin_id, expiresAt);

  const recipients = JSON.parse(sched.recipients || '[]');
  if (recipients.length > 0) {
    const smtpConfigured = process.env.SMTP_HOST;
    if (smtpConfigured) {
      recipients.forEach(email => {
        sendEmail({ to: email, subject: 'Report Ready: ' + sched.name, text: 'Your report "' + sched.name + '" is ready for download.' });
      });
    } else {
      console.log('[ScheduledReport] Would send to recipients:', JSON.stringify(recipients), '| Report:', reportId);
    }
  }

  db.prepare('UPDATE scheduled_reports SET last_sent_at = datetime(\'now\') WHERE id = ?').run(req.params.id);
  audit(req, 'scheduled_report_run_now', { scheduleId: req.params.id, reportId });

  res.json({ id: reportId, name: sched.name, format: sched.format, download_url: '/api/reports/download/' + reportId, row_count: data.rows ? data.rows.length : 0 });
});

// ═══ TEAM & PERMISSIONS ═════════════════════════════════════

// List all admins
app.get('/api/team/members', auth, requirePermission('users', 'view'), (req, res) => {
  const members = db.prepare('SELECT id, email, name, role, created_at FROM admins ORDER BY created_at DESC').all();
  res.json(members);
});

// Invite admin
app.post('/api/team/members/invite', auth, requirePermission('users', 'create'), (req, res) => {
  const { email, role } = req.body;
  if (!email) return res.status(400).json({ error: 'Email is required' });

  const id = uuidv4();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  db.prepare('INSERT INTO admin_invitations (id, email, role, invited_by, token, expires_at) VALUES (?,?,?,?,?,?)')
    .run(id, email, role || 'viewer', req.user.admin_id, token, expiresAt);

  const inviteLink = (process.env.APP_URL || 'http://localhost:3001') + '/api/team/invitations/' + token + '/accept';
  audit(req, 'admin_invited', { invitationId: id, email, role });

  res.json({ id, email, role, invite_link: inviteLink, expires_at: expiresAt });
});

// List pending invitations
app.get('/api/team/invitations', auth, requirePermission('users', 'view'), (req, res) => {
  const invitations = db.prepare('SELECT * FROM admin_invitations WHERE accepted_at IS NULL AND expires_at > datetime(\'now\') ORDER BY created_at DESC').all();
  res.json(invitations);
});

// Accept invitation (no auth required, token-based)
app.post('/api/team/invitations/:token/accept', (req, res) => {
  const { token } = req.params;
  const { password, name } = req.body;
  if (!password) return res.status(400).json({ error: 'Password is required' });

  const invitation = db.prepare('SELECT * FROM admin_invitations WHERE token = ? AND expires_at > datetime(\'now\') AND accepted_at IS NULL').get(token);
  if (!invitation) return res.status(400).json({ error: 'Invalid or expired invitation' });

  // Check if already registered
  const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(invitation.email);
  if (existing) return res.status(400).json({ error: 'Email already registered' });

  const id = uuidv4();
  const pw = bcrypt.hashSync(password, 10);
  db.prepare('INSERT INTO admins (id, email, password, name, role) VALUES (?,?,?,?,?)')
    .run(id, invitation.email, pw, name || invitation.email, invitation.role);

  db.prepare('UPDATE admin_invitations SET accepted_at = datetime(\'now\') WHERE id = ?').run(invitation.id);

  res.json({ message: 'Account created successfully', admin: { id, email: invitation.email, role: invitation.role } });
});

// Revoke invitation
app.delete('/api/team/invitations/:id', auth, requirePermission('users', 'delete'), (req, res) => {
  db.prepare('DELETE FROM admin_invitations WHERE id = ?').run(req.params.id);
  audit(req, 'invitation_revoked', { invitationId: req.params.id });
  res.json({ message: 'Invitation revoked' });
});

// List permissions matrix
app.get('/api/team/permissions', auth, (req, res) => {
  const rows = db.prepare('SELECT * FROM role_permissions ORDER BY role, resource').all();
  const matrix = {};
  rows.forEach(r => {
    if (!matrix[r.role]) matrix[r.role] = {};
    matrix[r.role][r.resource] = {
      view: !!r.can_view,
      create: !!r.can_create,
      edit: !!r.can_edit,
      delete: !!r.can_delete
    };
  });
  res.json(matrix);
});

// Update role permissions
app.put('/api/team/permissions/:role', auth, (req, res) => {
  const role = decodeURIComponent(req.params.role);
  const permissions = req.body.permissions || {};

  const delStmt = db.prepare('DELETE FROM role_permissions WHERE role = ?');
  delStmt.run(role);

  const insStmt = db.prepare('INSERT INTO role_permissions (id, role, resource, can_view, can_create, can_edit, can_delete) VALUES (?,?,?,?,?,?,?)');

  Object.entries(permissions).forEach(([resource, perms], i) => {
    const id = role.charAt(0) + '_' + i + '_' + Date.now();
    insStmt.run(id, role, resource, perms.view ? 1 : 0, perms.create ? 1 : 0, perms.edit ? 1 : 0, perms.delete ? 1 : 0);
  });

  audit(req, 'permissions_updated', { role, permissions });
  res.json({ message: 'Permissions updated for ' + role });
});

// Remove admin
app.delete('/api/team/members/:id', auth, (req, res) => {
  if (req.params.id === req.user.admin_id) return res.status(400).json({ error: 'Cannot remove yourself' });

  const exists = db.prepare('SELECT id FROM admins WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Admin not found' });

  db.prepare('DELETE FROM admins WHERE id = ?').run(req.params.id);
  audit(req, 'admin_removed', { adminId: req.params.id });
  res.json({ message: 'Admin removed' });
});

// Change admin role
app.put('/api/team/members/:id/role', auth, (req, res) => {
  if (req.params.id === req.user.admin_id) return res.status(400).json({ error: 'Cannot change your own role' });

  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Role is required' });

  const exists = db.prepare('SELECT id FROM admins WHERE id = ?').get(req.params.id);
  if (!exists) return res.status(404).json({ error: 'Admin not found' });

  db.prepare('UPDATE admins SET role = ? WHERE id = ?').run(role, req.params.id);
  audit(req, 'admin_role_changed', { adminId: req.params.id, newRole: role });
  res.json({ message: 'Role updated to ' + role });
});

// ══════════════════════════════════════════════════════════════
//  SECTION H – GENERATED REPORTS LIST
// ══════════════════════════════════════════════════════════════

app.get('/api/reports', auth, (req, res) => {
  const reports = db.prepare('SELECT id, report_type, name, format, row_count, filters, generated_by, created_at FROM generated_reports ORDER BY created_at DESC LIMIT 100').all();
  res.json(reports.map(r => ({
    ...r,
    filters: JSON.parse(r.filters || '{}')
  })));
});

// ══════════════════════════════════════════════════════════════
//  SECTION I – EXPORTS
// ══════════════════════════════════════════════════════════════

module.exports = {
  schema: SCHEMA,
  seed: seedRolePermissions,
  init: () => {},
  requirePermission,
  REPORT_TYPES,
  REPORT_GENERATORS
};
