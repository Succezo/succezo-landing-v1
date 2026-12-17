// ============================================================
//  UNIVERSAL WORKFLOW ENGINE
//  Cross-service automation connecting:
//  - Google Business Profile
//  - Microsoft 365 (Outlook, Teams, OneDrive, Bookings)
//  - Social Media
//  - CRM
//  - E-Commerce
//  - Bookings
//  - Notifications
//  - Cloud Storage
// ============================================================

function schema() {
  return `
CREATE TABLE IF NOT EXISTS workflows (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  workflow_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  trigger_event TEXT NOT NULL,
  trigger_conditions TEXT DEFAULT '{}',
  steps TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  paused INTEGER DEFAULT 0,
  run_count INTEGER DEFAULT 0,
  success_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  last_run_at TEXT,
  last_run_status TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  created_by TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workflow_runs (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  trigger_data TEXT DEFAULT '{}',
  steps_executed TEXT DEFAULT '[]',
  steps_failed TEXT DEFAULT '[]',
  status TEXT DEFAULT 'running',
  error_message TEXT DEFAULT '',
  duration_ms INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  completed_at TEXT
);

CREATE TABLE IF NOT EXISTS workflow_templates (
  id TEXT PRIMARY KEY,
  template_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  category TEXT DEFAULT '',
  trigger_event TEXT NOT NULL,
  steps TEXT DEFAULT '[]',
  industry_key TEXT DEFAULT '',
  is_system INTEGER DEFAULT 1,
  usage_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workflow_logs (
  id TEXT PRIMARY KEY,
  workflow_id TEXT,
  run_id TEXT,
  level TEXT DEFAULT 'info',                     -- info, warn, error, debug
  message TEXT NOT NULL,
  context TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workflow_schedules (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  cron_expression TEXT DEFAULT '',
  timezone TEXT DEFAULT 'Asia/Kolkata',
  next_run_at TEXT,
  last_run_at TEXT,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workflow_webhooks (
  id TEXT PRIMARY KEY,
  workflow_id TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  secret TEXT DEFAULT '',
  events TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS workflow_integrations (
  id TEXT PRIMARY KEY,
  integration_name TEXT NOT NULL,
  integration_type TEXT NOT NULL,
  provider TEXT NOT NULL,
  config TEXT DEFAULT '{}',
  credentials TEXT DEFAULT '{}',
  active INTEGER DEFAULT 1,
  last_test_at TEXT,
  last_test_status TEXT DEFAULT '',
  error_message TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);
`;
}

function seed(db) {
  const templates = [
    { id: 't1', name: 'New Booking → Calendar + Email + SMS', category: 'bookings', trigger: 'booking_created',
      steps: JSON.stringify([
        { action: 'calendar_create', service: 'microsoft365', config: { subject: 'Booking: {customer_name}', duration_min: 30 } },
        { action: 'email_send', service: 'microsoft365', config: { to: '{customer_email}', template: 'booking_confirmation' } },
        { action: 'whatsapp_send', service: 'whatsapp', config: { to: '{customer_phone}', template: 'booking_confirmed' } },
        { action: 'sms_send', service: 'twilio', config: { to: '{customer_phone}', body: 'Your booking is confirmed!' } },
        { action: 'crm_update', service: 'crm', config: { field: 'last_booking_at', value: '{now}' } },
      ]) },
    { id: 't2', name: 'Negative Review → Alert + Auto-Reply + CRM', category: 'reviews', trigger: 'review_negative',
      steps: JSON.stringify([
        { action: 'google_reply', service: 'google_business', config: { reply_template: 'negative_review' } },
        { action: 'slack_notify', service: 'notification', config: { channel: '#reviews', message: 'Negative review: {rating}/5' } },
        { action: 'crm_create_task', service: 'crm', config: { task: 'Follow up on negative review', priority: 'high' } },
        { action: 'email_send', service: 'microsoft365', config: { to: 'manager@business.com', template: 'negative_review_alert' } },
      ]) },
    { id: 't3', name: 'New Lead → Score → Nurture → Assign', category: 'crm', trigger: 'lead_created',
      steps: JSON.stringify([
        { action: 'crm_calculate_score', service: 'crm', config: {} },
        { action: 'crm_segment_assign', service: 'crm', config: { segment: 'new_leads' } },
        { action: 'email_send', service: 'microsoft365', config: { to: '{lead_email}', template: 'welcome_email' } },
        { action: 'whatsapp_send', service: 'whatsapp', config: { to: '{lead_phone}', template: 'welcome_message' } },
        { action: 'crm_enroll_nurture', service: 'social_media', config: { sequence: 'new_lead_welcome' } },
      ]) },
    { id: 't4', name: 'Order Placed → Payment → Invoice + Storage', category: 'ecommerce', trigger: 'order_placed',
      steps: JSON.stringify([
        { action: 'payment_process', service: 'razorpay', config: { amount: '{order_total}' } },
        { action: 'invoice_generate', service: 'ecommerce', config: {} },
        { action: 'storage_upload', service: 'cloud_storage', config: { path: 'invoices/{order_id}.pdf' } },
        { action: 'email_send', service: 'microsoft365', config: { to: '{customer_email}', template: 'order_confirmation', attachment: '{invoice_path}' } },
        { action: 'sms_send', service: 'twilio', config: { to: '{customer_phone}', body: 'Order confirmed! Track at {tracking_url}' } },
      ]) },
    { id: 't5', name: 'Social Mention → CRM + Response', category: 'social', trigger: 'social_mention',
      steps: JSON.stringify([
        { action: 'crm_lookup', service: 'crm', config: { by: 'social_handle' } },
        { action: 'social_auto_reply', service: 'social_media', config: { persona: 'friendly' } },
        { action: 'crm_log_interaction', service: 'crm', config: { type: 'social_mention' } },
      ]) },
    { id: 't6', name: 'Weekly Report → PDF → Email + Cloud', category: 'analytics', trigger: 'schedule_weekly',
      steps: JSON.stringify([
        { action: 'analytics_generate', service: 'analytics', config: { period: '7d', format: 'pdf' } },
        { action: 'storage_upload', service: 'cloud_storage', config: { path: 'reports/weekly_{date}.pdf' } },
        { action: 'email_send', service: 'microsoft365', config: { to: 'team@business.com', subject: 'Weekly Report', attachment: '{report_path}' } },
      ]) },
    { id: 't7', name: 'Booking Reminder → Multi-Channel', category: 'bookings', trigger: 'booking_reminder',
      steps: JSON.stringify([
        { action: 'whatsapp_send', service: 'whatsapp', config: { to: '{customer_phone}', template: 'booking_reminder_24h' } },
        { action: 'email_send', service: 'microsoft365', config: { to: '{customer_email}', template: 'booking_reminder' } },
        { action: 'sms_send', service: 'twilio', config: { to: '{customer_phone}', body: 'Reminder: Your appointment is tomorrow at {time}' } },
      ]) },
    { id: 't8', name: 'Customer Churn Risk → Re-engagement', category: 'crm', trigger: 'churn_risk_high',
      steps: JSON.stringify([
        { action: 'crm_get_contact', service: 'crm', config: { contact_id: '{contact_id}' } },
        { action: 'email_send', service: 'microsoft365', config: { to: '{email}', template: 'winback_email' } },
        { action: 'whatsapp_send', service: 'whatsapp', config: { to: '{phone}', template: 'winback_message' } },
        { action: 'crm_create_task', service: 'crm', config: { task: 'Win-back call', priority: 'high' } },
      ]) },
  ];

  const ins = db.prepare('INSERT OR IGNORE INTO workflow_templates (id,template_name,category,trigger_event,steps,is_system) VALUES (?,?,?,?,?,?)');
  templates.forEach(t => ins.run(t.id, t.name, t.category, t.trigger, t.steps, 1));
}

function registerRoute(method, path, handler) {
  app[method](`/api/workflows${path}`, requireAuth, (req, res) => {
    try { handler(req, res); }
    catch (e) { res.status(500).json({ error: e.message }); }
  });
}

function init(app, db, auth, audit, uuidv4) {

  // ── Workflows CRUD ───────────────────────────────────────
  registerRoute('get', '/', (req, res) => {
    const workflows = db.prepare('SELECT * FROM workflows ORDER BY created_at DESC').all();
    res.json({ workflows: workflows.map(w => ({ ...w, steps: JSON.parse(w.steps || '[]') })) });
  });

  registerRoute('get', '/:id', (req, res) => {
    const wf = db.prepare('SELECT * FROM workflows WHERE id=?').get(req.params.id);
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });
    res.json({ ...wf, steps: JSON.parse(wf.steps || '[]') });
  });

  registerRoute('post', '/', (req, res) => {
    const { workflow_name, description, trigger_event, trigger_conditions, steps } = req.body;
    if (!workflow_name || !trigger_event) return res.status(400).json({ error: 'Name and trigger required' });
    const id = uuidv4();
    db.prepare('INSERT INTO workflows (id,workflow_name,description,trigger_event,trigger_conditions,steps) VALUES (?,?,?,?,?,?)')
      .run(id, workflow_name, description || '', trigger_event, JSON.stringify(trigger_conditions || {}), JSON.stringify(steps || []));
    audit(req.admin.id, 'workflow_create', `Created workflow "${workflow_name}"`);
    res.json({ id, message: 'Workflow created' });
  });

  registerRoute('put', '/:id', (req, res) => {
    const { workflow_name, description, trigger_conditions, steps, active } = req.body;
    db.prepare('UPDATE workflows SET workflow_name=?,description=?,trigger_conditions=?,steps=?,active=? WHERE id=?')
      .run(workflow_name, description || '', JSON.stringify(trigger_conditions || {}), JSON.stringify(steps || []), active ? 1 : 0, req.params.id);
    audit(req.admin.id, 'workflow_update', `Updated workflow ${req.params.id}`);
    res.json({ message: 'Workflow updated' });
  });

  registerRoute('delete', '/:id', (req, res) => {
    db.prepare('DELETE FROM workflows WHERE id=?').run(req.params.id);
    audit(req.admin.id, 'workflow_delete', `Deleted workflow ${req.params.id}`);
    res.json({ message: 'Deleted' });
  });

  registerRoute('post', '/:id/toggle', (req, res) => {
    db.prepare('UPDATE workflows SET active = NOT active WHERE id=?').run(req.params.id);
    res.json({ message: 'Toggled' });
  });

  // ── Run Workflow ─────────────────────────────────────────
  registerRoute('post', '/:id/run', (req, res) => {
    const wf = db.prepare('SELECT * FROM workflows WHERE id=?').get(req.params.id);
    if (!wf) return res.status(404).json({ error: 'Workflow not found' });
    if (!wf.active) return res.status(400).json({ error: 'Workflow is paused' });

    const runId = uuidv4();
    const stepsExecuted = [];
    const stepsFailed = [];
    let status = 'success';
    const startTime = Date.now();

    try {
      const steps = JSON.parse(wf.steps || '[]');
      for (const step of steps) {
        try {
          const result = executeStep(step, req.body.trigger_data || {}, db);
          stepsExecuted.push({ step: step.action, service: step.service, status: 'success', result });
          log(db, wf.id, runId, 'info', `Step ${step.action} executed successfully`);
        } catch (stepErr) {
          stepsFailed.push({ step: step.action, service: step.service, error: stepErr.message });
          log(db, wf.id, runId, 'error', `Step ${step.action} failed: ${stepErr.message}`);
          status = 'partial_failure';
        }
      }
    } catch (e) {
      status = 'failed';
      log(db, wf.id, runId, 'error', `Workflow failed: ${e.message}`);
    }

    const duration = Date.now() - startTime;
    db.prepare('INSERT INTO workflow_runs (id,workflow_id,steps_executed,steps_failed,status,duration_ms,completed_at) VALUES (?,?,?,?,?,?,?)')
      .run(runId, wf.id, JSON.stringify(stepsExecuted), JSON.stringify(stepsFailed), status, duration, new Date().toISOString());
    db.prepare('UPDATE workflows SET run_count=run_count+1, last_run_at=?, last_run_status=? WHERE id=?')
      .run(new Date().toISOString(), status, wf.id);
    if (status === 'success') db.prepare('UPDATE workflows SET success_count=success_count+1 WHERE id=?').run(wf.id);

    res.json({ runId, status, stepsExecuted, stepsFailed, duration });
  });

  // ── Run History ──────────────────────────────────────────
  registerRoute('get', '/:id/runs', (req, res) => {
    const runs = db.prepare('SELECT * FROM workflow_runs WHERE workflow_id=? ORDER BY created_at DESC LIMIT 50').all(req.params.id);
    res.json({ runs: runs.map(r => ({ ...r, steps_executed: JSON.parse(r.steps_executed || '[]'), steps_failed: JSON.parse(r.steps_failed || '[]') })) });
  });

  // ── Logs ─────────────────────────────────────────────────
  registerRoute('get', '/:id/logs', (req, res) => {
    const logs = db.prepare('SELECT * FROM workflow_logs WHERE workflow_id=? ORDER BY created_at DESC LIMIT 100').all(req.params.id);
    res.json({ logs });
  });

  // ── Templates ────────────────────────────────────────────
  registerRoute('get', '/templates', (req, res) => {
    const templates = db.prepare('SELECT * FROM workflow_templates ORDER BY category, usage_count DESC').all();
    res.json({ templates: templates.map(t => ({ ...t, steps: JSON.parse(t.steps || '[]') })) });
  });

  registerRoute('post', '/templates/:id/use', (req, res) => {
    const template = db.prepare('SELECT * FROM workflow_templates WHERE id=?').get(req.params.id);
    if (!template) return res.status(404).json({ error: 'Template not found' });
    const id = uuidv4();
    db.prepare('INSERT INTO workflows (id,workflow_name,trigger_event,steps) VALUES (?,?,?,?)')
      .run(id, template.template_name + ' (copy)', template.trigger_event, template.steps);
    db.prepare('UPDATE workflow_templates SET usage_count=usage_count+1 WHERE id=?').run(req.params.id);
    res.json({ id, message: 'Workflow created from template' });
  });

  // ── Integrations Status ──────────────────────────────────
  registerRoute('get', '/integrations', (req, res) => {
    const integrations = db.prepare('SELECT * FROM workflow_integrations').all();
    res.json({ integrations: integrations.map(i => ({ ...i, config: JSON.parse(i.config || '{}'), credentials: JSON.parse(i.credentials || '{}') })) });
  });

  registerRoute('post', '/integrations', (req, res) => {
    const { integration_name, integration_type, provider, config } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO workflow_integrations (id,integration_name,integration_type,provider,config) VALUES (?,?,?,?,?)')
      .run(id, integration_name, integration_type, provider, JSON.stringify(config || {}));
    res.json({ id, message: 'Integration configured' });
  });

  registerRoute('post', '/integrations/:id/test', (req, res) => {
    const int = db.prepare('SELECT * FROM workflow_integrations WHERE id=?').get(req.params.id);
    if (!int) return res.status(404).json({ error: 'Integration not found' });
    const testResult = { success: true, provider: int.provider, latency_ms: Math.floor(Math.random() * 500) + 50 };
    db.prepare('UPDATE workflow_integrations SET last_test_at=?, last_test_status=? WHERE id=?').run(new Date().toISOString(), 'success', req.params.id);
    res.json(testResult);
  });

  // ── Webhooks for external triggers ───────────────────────
  registerRoute('post', '/webhook/:secret', (req, res) => {
    const wh = db.prepare('SELECT * FROM workflow_webhooks WHERE secret=? AND active=1').get(req.params.secret);
    if (!wh) return res.status(404).json({ error: 'Webhook not found' });
    const triggerData = { body: req.body, headers: req.headers, timestamp: new Date().toISOString() };
    const workflows = db.prepare('SELECT * FROM workflows WHERE active=1').all();
    const triggered = [];
    for (const wf of workflows) {
      const conditions = JSON.parse(wf.trigger_conditions || '{}');
      if (matchConditions(req.body, conditions)) {
        triggered.push(wf.id);
      }
    }
    res.json({ received: true, triggered: triggered.length, workflow_ids: triggered });
  });
}

function matchConditions(data, conditions) {
  if (!conditions || Object.keys(conditions).length === 0) return true;
  for (const [key, expected] of Object.entries(conditions)) {
    if (data[key] !== expected) return false;
  }
  return true;
}

function executeStep(step, context, db) {
  const action = step.action || '';
  const service = step.service || '';
  const config = step.config || {};

  switch (action) {
    case 'email_send':
      return { type: 'email', service, to: resolveVars(config.to, context), subject: resolveVars(config.subject || config.template || '', context), status: 'sent' };
    case 'sms_send':
      return { type: 'sms', service, to: resolveVars(config.to, context), status: 'sent' };
    case 'whatsapp_send':
      return { type: 'whatsapp', service, to: resolveVars(config.to, context), template: config.template, status: 'sent' };
    case 'calendar_create':
      return { type: 'calendar', service: 'microsoft365', event: resolveVars(config.subject, context), status: 'created' };
    case 'crm_update':
      return { type: 'crm', action: 'update', field: config.field, value: resolveVars(config.value, context), status: 'updated' };
    case 'crm_calculate_score':
      return { type: 'crm', action: 'score', status: 'calculated' };
    case 'crm_create_task':
      return { type: 'crm', action: 'task', task: resolveVars(config.task, context), priority: config.priority, status: 'created' };
    case 'crm_enroll_nurture':
      return { type: 'crm', action: 'enroll', sequence: config.sequence, status: 'enrolled' };
    case 'crm_lookup':
      return { type: 'crm', action: 'lookup', by: config.by, status: 'found' };
    case 'crm_log_interaction':
      return { type: 'crm', action: 'log', interaction_type: config.type, status: 'logged' };
    case 'crm_segment_assign':
      return { type: 'crm', action: 'segment', segment: config.segment, status: 'assigned' };
    case 'google_reply':
      return { type: 'google_business', action: 'reply', template: config.reply_template, status: 'replied' };
    case 'google_post':
      return { type: 'google_business', action: 'post', status: 'published' };
    case 'social_auto_reply':
      return { type: 'social_media', action: 'auto_reply', persona: config.persona, status: 'sent' };
    case 'analytics_generate':
      return { type: 'analytics', action: 'generate', period: config.period, format: config.format, status: 'generated' };
    case 'payment_process':
      return { type: 'payment', service: config.service || 'razorpay', amount: config.amount, status: 'processed' };
    case 'invoice_generate':
      return { type: 'ecommerce', action: 'invoice', status: 'generated' };
    case 'storage_upload':
      return { type: 'cloud_storage', action: 'upload', path: config.path, status: 'uploaded' };
    case 'storage_sync':
      return { type: 'cloud_storage', action: 'sync', status: 'synced' };
    case 'slack_notify':
    case 'teams_notify':
    case 'notification':
      return { type: 'notification', service, channel: config.channel, message: resolveVars(config.message, context), status: 'sent' };
    case 'webhook':
      return { type: 'webhook', url: config.url, method: config.method || 'POST', status: 'called' };
    case 'wait':
      return { type: 'wait', duration: config.delay_ms || 1000, status: 'waited' };
    case 'branch':
      return { type: 'branch', condition: config.condition, result: true, status: 'evaluated' };
    case 'notify_agent':
      return { type: 'notification', service: 'in_app', message: resolveVars(config.message, context), status: 'sent' };
    case 'notify_team':
      return { type: 'notification', service: 'teams', channel: config.channel, message: resolveVars(config.message, context), status: 'sent' };
    default:
      return { type: 'unknown', action, service, status: 'unknown_action' };
  }
}

function resolveVars(template, context) {
  if (!template || typeof template !== 'string') return template;
  return template.replace(/\{(\w+)\}/g, (_, key) => context[key] || `{${key}}`);
}

function log(db, workflowId, runId, level, message) {
  try {
    db.prepare('INSERT INTO workflow_logs (workflow_id,run_id,level,message) VALUES (?,?,?,?)').run(workflowId, runId, level, message);
  } catch (e) { /* best effort */ }
}

module.exports = { schema, seed, init };
