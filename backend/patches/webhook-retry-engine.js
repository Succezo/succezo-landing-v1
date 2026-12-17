// ============================================================
//  WEBHOOK RETRY ENGINE PATCH
//  Appended to: server.js
//  Dependencies: express, better-sqlite3, uuidv4, http, crypto
//  Provides: 2 tables, 14 routes, retry engine, sender, dead-letter, analytics
// ============================================================

const WEBHOOK_SCHEMA = `
CREATE TABLE IF NOT EXISTS webhook_deliveries (
  id                  TEXT PRIMARY KEY,
  page_id             TEXT NOT NULL,
  webhook_id          TEXT NOT NULL,
  event_type          TEXT NOT NULL,
  payload             TEXT DEFAULT '{}',
  url                 TEXT NOT NULL,
  method              TEXT DEFAULT 'POST',
  headers             TEXT DEFAULT '{}',
  status              TEXT DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','delivered','failed','retrying','dead_letter')),
  http_status         INTEGER,
  response_body       TEXT,
  response_time_ms    REAL DEFAULT 0,
  attempt_count       INTEGER DEFAULT 0,
  max_attempts        INTEGER DEFAULT 3,
  next_retry_at       TEXT,
  error_message       TEXT,
  signature           TEXT,
  created_at          TEXT DEFAULT (datetime('now')),
  updated_at          TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS webhook_retry_policies (
  id                      TEXT PRIMARY KEY,
  page_id                 TEXT NOT NULL,
  name                    TEXT NOT NULL,
  max_attempts            INTEGER DEFAULT 3,
  backoff_strategy        TEXT DEFAULT 'exponential' CHECK(backoff_strategy IN ('linear','exponential','fixed')),
  initial_delay_seconds   INTEGER DEFAULT 1,
  max_delay_seconds       INTEGER DEFAULT 300,
  multiplier              REAL DEFAULT 2,
  retry_on                TEXT DEFAULT 'all' CHECK(retry_on IN ('5xx','timeout','network_error','all')),
  active                  INTEGER DEFAULT 1,
  created_at              TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_wh_del_page    ON webhook_deliveries(page_id);
CREATE INDEX IF NOT EXISTS idx_wh_del_status  ON webhook_deliveries(status);
CREATE INDEX IF NOT EXISTS idx_wh_del_webhook ON webhook_deliveries(webhook_id);
CREATE INDEX IF NOT EXISTS idx_wh_del_next    ON webhook_deliveries(next_retry_at);
CREATE INDEX IF NOT EXISTS idx_wh_pol_page    ON webhook_retry_policies(page_id);
`;

db.exec(WEBHOOK_SCHEMA);

function generateWebhookSignature(payload, secret) {
  if (!secret) return '';
  const hmac = crypto.createHmac('sha256', secret);
  return hmac.update(JSON.stringify(payload)).digest('hex');
}

function getBackoffDelay(attempt, policy) {
  let delay;
  switch (policy.backoff_strategy) {
    case 'exponential':
      delay = policy.initial_delay_seconds * Math.pow(policy.multiplier || 2, attempt);
      break;
    case 'linear':
      delay = policy.initial_delay_seconds * (attempt + 1);
      break;
    case 'fixed':
    default:
      delay = policy.initial_delay_seconds;
  }
  return Math.round(Math.min(delay, policy.max_delay_seconds));
}

function calculateNextRetry(attempt, policy) {
  const delay = getBackoffDelay(attempt, policy);
  const d = new Date();
  d.setSeconds(d.getSeconds() + delay);
  return d.toISOString();
}

function shouldRetry(error, policy) {
  if (!error || policy.retry_on === 'all') return true;
  const s = String(error);
  if (policy.retry_on === '5xx' && s.indexOf('5xx') !== -1) return true;
  if (policy.retry_on === 'timeout' && (s.indexOf('ETIMEDOUT') !== -1 || s.indexOf('ESOCKETTIMEDOUT') !== -1 || s.indexOf('timeout') !== -1)) return true;
  if (policy.retry_on === 'network_error' && error.code && ['ECONNREFUSED','ENOTFOUND','ECONNRESET','EHOSTUNREACH'].indexOf(error.code) !== -1) return true;
  return false;
}

function parseError(error) {
  if (!error) return 'Unknown error';
  if (error.code) return '[' + error.code + '] ' + (error.message || '');
  return error.message || String(error);
}

function getPageWebhookSecret(pageId) {
  const row = db.prepare('SELECT webhook_secret FROM pages WHERE id=?').get(pageId);
  return row ? row.webhook_secret : '';
}

function getDefaultPolicy(pageId, delivery) {
  return db.prepare('SELECT * FROM webhook_retry_policies WHERE page_id=? AND active=1').get(pageId) || {
    max_attempts: delivery ? delivery.max_attempts : 3,
    backoff_strategy: 'exponential',
    initial_delay_seconds: 1,
    max_delay_seconds: 300,
    multiplier: 2,
    retry_on: 'all'
  };
}

async function sendWebhook(webhookId, eventType, payload, pageId) {
  const deliveryId = uuidv4();
  const secret = getPageWebhookSecret(pageId);

  const webhook = db.prepare('SELECT * FROM webhooks WHERE id=?').get(webhookId);
  if (!webhook) {
    db.prepare('INSERT INTO webhook_deliveries (id,page_id,webhook_id,event_type,payload,url,method,headers,status,error_message) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(deliveryId, pageId, webhookId, eventType, JSON.stringify(payload), '', 'POST', '{}', 'failed', 'Webhook not found');
    return deliveryId;
  }

  const policy = getDefaultPolicy(pageId);
  const signature = secret ? generateWebhookSignature(payload, secret) : '';
  const headers = {
    'Content-Type': 'application/json',
    'X-BookMe-Webhook-ID': webhookId,
    'X-BookMe-Event': eventType,
    'X-BookMe-Timestamp': new Date().toISOString(),
    ...(signature ? { 'X-BookMe-Signature': 'sha256=' + signature } : {})
  };

  db.prepare('INSERT INTO webhook_deliveries (id,page_id,webhook_id,event_type,payload,url,method,headers,status,attempt_count,max_attempts,next_retry_at,signature) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
    .run(deliveryId, pageId, webhookId, eventType, JSON.stringify(payload), webhook.url, webhook.method || 'POST', JSON.stringify(headers), 'pending', 0, policy.max_attempts, null, signature);

  await attemptDelivery(deliveryId, webhook, headers, policy);
  return deliveryId;
}

async function attemptDelivery(deliveryId, webhook, headers, policy) {
  const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(deliveryId);
  if (!delivery || delivery.status === 'dead_letter') return;

  db.prepare("UPDATE webhook_deliveries SET status='sending',updated_at=datetime('now') WHERE id=?").run(deliveryId);

  const startTime = Date.now();
  let httpStatus = null;
  let responseBody = '';
  let errorMessage = '';

  try {
    const payload = JSON.parse(delivery.payload || '{}');
    const method = (webhook.method || 'POST').toUpperCase();

    const result = await new Promise((resolve, reject) => {
      const parsed = new URL(webhook.url);
      const req = http.request({
        hostname: parsed.hostname,
        port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
        path: parsed.pathname + parsed.search,
        method: method,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
          'Content-Length': Buffer.byteLength(JSON.stringify(payload))
        },
        timeout: 10000
      }, (res) => {
        const chunks = [];
        res.on('data', d => chunks.push(d));
        res.on('end', () => resolve({ statusCode: res.statusCode, body: Buffer.concat(chunks).toString() }));
      });
      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('ETIMEDOUT')); });
      if (['POST','PUT','PATCH'].indexOf(method) !== -1) req.write(JSON.stringify(payload));
      req.end();
    });

    httpStatus = result.statusCode;
    responseBody = result.body;
    const responseTime = Date.now() - startTime;

    if (httpStatus >= 200 && httpStatus < 300) {
      db.prepare("UPDATE webhook_deliveries SET status='delivered',http_status=?,response_body=?,response_time_ms=?,updated_at=datetime('now') WHERE id=?")
        .run(httpStatus, responseBody, responseTime, deliveryId);
      broadcastWS({ type: 'webhook_delivery', deliveryId, status: 'delivered', httpStatus, responseTime });
    } else if (httpStatus >= 500 && delivery.attempt_count + 1 < policy.max_attempts) {
      errorMessage = 'HTTP ' + httpStatus + ': 5xx Server Error';
      scheduleRetry(deliveryId, policy, errorMessage);
    } else if (httpStatus >= 500) {
      errorMessage = 'HTTP ' + httpStatus + ': 5xx Server Error - max attempts reached';
      moveToDeadLetter(deliveryId, errorMessage);
    } else {
      errorMessage = 'HTTP ' + httpStatus + ': Client error';
      db.prepare("UPDATE webhook_deliveries SET status='failed',http_status=?,response_body=?,response_time_ms=?,error_message=?,updated_at=datetime('now') WHERE id=?")
        .run(httpStatus, responseBody, responseTime, errorMessage, deliveryId);
      broadcastWS({ type: 'webhook_delivery', deliveryId, status: 'failed', httpStatus });
    }
  } catch (err) {
    errorMessage = parseError(err);
    const responseTime = Date.now() - startTime;
    if (delivery.attempt_count + 1 < policy.max_attempts && shouldRetry(errorMessage, policy)) {
      scheduleRetry(deliveryId, policy, errorMessage);
    } else {
      db.prepare("UPDATE webhook_deliveries SET status='dead_letter',response_time_ms=?,error_message=?,updated_at=datetime('now') WHERE id=?")
        .run(responseTime, errorMessage, deliveryId);
      broadcastWS({ type: 'webhook_delivery', deliveryId, status: 'dead_letter' });
    }
  }
}

function scheduleRetry(deliveryId, policy, errorMessage) {
  const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(deliveryId);
  if (!delivery) return;
  const nextAttempt = delivery.attempt_count + 1;
  const nextRetryAt = calculateNextRetry(nextAttempt, policy);
  db.prepare("UPDATE webhook_deliveries SET status='retrying',attempt_count=?,next_retry_at=?,error_message=?,updated_at=datetime('now') WHERE id=?")
    .run(nextAttempt, nextRetryAt, errorMessage || delivery.error_message, deliveryId);
  broadcastWS({ type: 'webhook_delivery', deliveryId, status: 'retrying', attemptCount: nextAttempt, nextRetryAt });
}

function moveToDeadLetter(deliveryId, errorMessage) {
  db.prepare("UPDATE webhook_deliveries SET status='dead_letter',error_message=?,updated_at=datetime('now') WHERE id=?")
    .run(errorMessage, deliveryId);
  broadcastWS({ type: 'webhook_delivery', deliveryId, status: 'dead_letter' });
}

function processRetryQueue() {
  try {
    const now = new Date().toISOString();
    const retryable = db.prepare(
      "SELECT d.*, w.url as webhook_url, w.method as webhook_method FROM webhook_deliveries d LEFT JOIN webhooks w ON w.id=d.webhook_id WHERE d.status='retrying' AND d.next_retry_at<=? AND d.attempt_count<d.max_attempts"
    ).all(now);

    retryable.forEach(function(delivery) {
      if (!delivery.webhook_url) return;
      const webhook = { url: delivery.webhook_url, method: delivery.webhook_method || 'POST', headers: {} };
      const policy = getDefaultPolicy(delivery.page_id, delivery);
      const headers = {
        'Content-Type': 'application/json',
        'X-BookMe-Webhook-ID': delivery.webhook_id,
        'X-BookMe-Event': delivery.event_type,
        'X-BookMe-Timestamp': new Date().toISOString(),
        ...(delivery.signature ? { 'X-BookMe-Signature': 'sha256=' + delivery.signature } : {})
      };
      attemptDelivery(delivery.id, webhook, headers, policy);
    });

    const orphaned = db.prepare("SELECT * FROM webhook_deliveries WHERE status='retrying' AND next_retry_at<=? AND attempt_count>=max_attempts").all(now);
    orphaned.forEach(function(d) {
      moveToDeadLetter(d.id, 'Webhook no longer exists or max attempts reached');
    });
  } catch (err) {
    console.error('Retry engine error:', err);
  }
}

setInterval(processRetryQueue, 60000);

function broadcastWS(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(function(c) {
    if (c.readyState === 1) c.send(msg);
  });
}

// GET /api/webhooks/deliveries
server.get('/api/webhooks/deliveries', requireAuth, (req, res) => {
  try {
    const { page_id, webhook_id, status, event_type, from, to, limit = 50, offset = 0 } = req.query;
    let sql = 'SELECT * FROM webhook_deliveries WHERE 1=1';
    const params = [];
    if (page_id)       { sql += ' AND page_id=?'; params.push(page_id); }
    if (webhook_id)    { sql += ' AND webhook_id=?'; params.push(webhook_id); }
    if (status)        { sql += ' AND status=?'; params.push(status); }
    if (event_type)    { sql += ' AND event_type=?'; params.push(event_type); }
    if (from)          { sql += ' AND created_at>=?'; params.push(from); }
    if (to)            { sql += ' AND created_at<=?'; params.push(to); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));
    res.json({ deliveries: db.prepare(sql).all(...params) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/webhooks/deliveries/:id
server.get('/api/webhooks/deliveries/:id', requireAuth, (req, res) => {
  try {
    const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(req.params.id);
    if (!delivery) return res.status(404).json({ error: 'Delivery not found' });
    res.json({ delivery });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/deliveries/:id/retry
server.post('/api/webhooks/deliveries/:id/retry', requireAuth, (req, res) => {
  try {
    const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(req.params.id);
    if (!delivery) return res.status(404).json({ error: 'Delivery not found' });
    const policy = getDefaultPolicy(delivery.page_id, delivery);
    const nextRetryAt = calculateNextRetry(0, policy);
    db.prepare("UPDATE webhook_deliveries SET status='retrying',attempt_count=0,next_retry_at=?,updated_at=datetime('now') WHERE id=?")
      .run(nextRetryAt, delivery.id);
    const webhook = { url: delivery.url, method: delivery.method || 'POST', headers: JSON.parse(delivery.headers || '{}') };
    const headers = {
      'Content-Type': 'application/json',
      'X-BookMe-Webhook-ID': delivery.webhook_id,
      'X-BookMe-Event': delivery.event_type,
      ...(delivery.signature ? { 'X-BookMe-Signature': 'sha256=' + delivery.signature } : {})
    };
    attemptDelivery(delivery.id, webhook, headers, policy);
    res.json({ message: 'Retry initiated', deliveryId: delivery.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/deliveries/:id/discard
server.post('/api/webhooks/deliveries/:id/discard', requireAuth, (req, res) => {
  try {
    const { reason } = req.body || {};
    const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(req.params.id);
    if (!delivery) return res.status(404).json({ error: 'Delivery not found' });
    db.prepare("UPDATE webhook_deliveries SET status='dead_letter',error_message=?,updated_at=datetime('now') WHERE id=?")
      .run(reason || delivery.error_message || 'Discarded by user', delivery.id);
    broadcastWS({ type: 'webhook_delivery', deliveryId: delivery.id, status: 'dead_letter' });
    res.json({ message: 'Delivery discarded to dead letter queue' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/deliveries/bulk-retry
server.post('/api/webhooks/deliveries/bulk-retry', requireAuth, (req, res) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'No delivery IDs provided' });
    let processed = 0;
    ids.forEach(function(id) {
      const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(id);
      if (!delivery || delivery.status === 'dead_letter' || delivery.status === 'sent' || delivery.status === 'delivered') return;
      const policy = getDefaultPolicy(delivery.page_id, delivery);
      const nextRetryAt = calculateNextRetry(0, policy);
      db.prepare("UPDATE webhook_deliveries SET status='retrying',attempt_count=0,next_retry_at=?,updated_at=datetime('now') WHERE id=?")
        .run(nextRetryAt, id);
      processed++;
    });
    res.json({ message: 'Queued ' + processed + ' deliveries for retry', processed });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/deliveries/bulk-discard
server.post('/api/webhooks/deliveries/bulk-discard', requireAuth, (req, res) => {
  try {
    const { ids, reason } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) return res.status(400).json({ error: 'No delivery IDs provided' });
    const placeholders = ids.map(() => '?').join(',');
    db.prepare("UPDATE webhook_deliveries SET status='dead_letter',error_message=?,updated_at=datetime('now') WHERE id IN (" + placeholders + ")")
      .run(reason || 'Bulk discarded', ...ids);
    res.json({ message: ids.length + ' deliveries moved to dead letter queue' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/webhooks/deliveries/stats
server.get('/api/webhooks/deliveries/stats', requireAuth, (req, res) => {
  try {
    const { page_id, from, to } = req.query;
    let where = 'WHERE 1=1';
    const params = [];
    if (page_id) { where += ' AND page_id=?'; params.push(page_id); }
    if (from)     { where += ' AND created_at>=?'; params.push(from); }
    if (to)       { where += ' AND created_at<=?'; params.push(to); }

    const total         = db.prepare('SELECT COUNT(*) as c FROM webhook_deliveries ' + where).get(...params).c;
    const sent          = db.prepare("SELECT COUNT(*) as c FROM webhook_deliveries " + where + " AND status IN ('sent','delivered')").get(...params).c;
    const failed        = db.prepare("SELECT COUNT(*) as c FROM webhook_deliveries " + where + " AND status='failed'").get(...params).c;
    const retrying      = db.prepare("SELECT COUNT(*) as c FROM webhook_deliveries " + where + " AND status='retrying'").get(...params).c;
    const deadLetter    = db.prepare("SELECT COUNT(*) as c FROM webhook_deliveries " + where + " AND status='dead_letter'").get(...params).c;
    const avgResponse   = db.prepare('SELECT AVG(response_time_ms) as avg FROM webhook_deliveries ' + where + ' AND response_time_ms>0').get(...params).avg || 0;
    const todayStart    = new Date(); todayStart.setHours(0,0,0,0);
    const deliveriesToday = db.prepare('SELECT COUNT(*) as c FROM webhook_deliveries WHERE created_at>=?').get(todayStart.toISOString()).c;
    const successRate   = total > 0 ? Math.round((sent / total) * 100) : 0;

    res.json({
      total, sent, failed, retrying, deadLetter,
      avgResponseTime: Math.round(avgResponse),
      deliveriesToday,
      successRate
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/webhooks/deliveries/dead-letter
server.get('/api/webhooks/deliveries/dead-letter', requireAuth, (req, res) => {
  try {
    const { page_id } = req.query;
    let sql = "SELECT * FROM webhook_deliveries WHERE status='dead_letter'";
    const params = [];
    if (page_id) { sql += ' AND page_id=?'; params.push(page_id); }
    sql += ' ORDER BY created_at DESC';
    res.json({ deliveries: db.prepare(sql).all(...params) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/deliveries/:id/replay
server.post('/api/webhooks/deliveries/:id/replay', requireAuth, (req, res) => {
  try {
    const delivery = db.prepare('SELECT * FROM webhook_deliveries WHERE id=?').get(req.params.id);
    if (!delivery) return res.status(404).json({ error: 'Delivery not found' });
    if (delivery.status !== 'dead_letter') return res.status(400).json({ error: 'Only dead letter deliveries can be replayed' });
    const policy = getDefaultPolicy(delivery.page_id, delivery);
    const nextRetryAt = calculateNextRetry(0, policy);
    db.prepare("UPDATE webhook_deliveries SET status='retrying',attempt_count=0,next_retry_at=?,updated_at=datetime('now') WHERE id=?")
      .run(nextRetryAt, delivery.id);
    const webhook = { url: delivery.url, method: delivery.method || 'POST', headers: JSON.parse(delivery.headers || '{}') };
    const headers = {
      'Content-Type': 'application/json',
      'X-BookMe-Webhook-ID': delivery.webhook_id,
      'X-BookMe-Event': delivery.event_type,
      ...(delivery.signature ? { 'X-BookMe-Signature': 'sha256=' + delivery.signature } : {})
    };
    attemptDelivery(delivery.id, webhook, headers, policy);
    res.json({ message: 'Delivery replayed from dead letter queue', deliveryId: delivery.id });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/retry-policies
server.post('/api/webhooks/retry-policies', requireAuth, (req, res) => {
  try {
    const { page_id, name, max_attempts = 3, backoff_strategy = 'exponential', initial_delay_seconds = 1, max_delay_seconds = 300, multiplier = 2, retry_on = 'all' } = req.body;
    if (!page_id || !name) return res.status(400).json({ error: 'page_id and name are required' });
    const id = uuidv4();
    db.prepare('INSERT INTO webhook_retry_policies (id,page_id,name,max_attempts,backoff_strategy,initial_delay_seconds,max_delay_seconds,multiplier,retry_on,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, page_id, name, max_attempts, backoff_strategy, initial_delay_seconds, max_delay_seconds, multiplier, retry_on, new Date().toISOString());
    res.json({ id, message: 'Retry policy created' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/webhooks/retry-policies/:pageId
server.get('/api/webhooks/retry-policies/:pageId', requireAuth, (req, res) => {
  try {
    res.json({ policies: db.prepare('SELECT * FROM webhook_retry_policies WHERE page_id=?').all(req.params.pageId) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PUT /api/webhooks/retry-policies/:id
server.put('/api/webhooks/retry-policies/:id', requireAuth, (req, res) => {
  try {
    const policy = db.prepare('SELECT * FROM webhook_retry_policies WHERE id=?').get(req.params.id);
    if (!policy) return res.status(404).json({ error: 'Policy not found' });
    const { name, max_attempts, backoff_strategy, initial_delay_seconds, max_delay_seconds, multiplier, retry_on, active } = req.body;
    db.prepare("UPDATE webhook_retry_policies SET name=?,max_attempts=?,backoff_strategy=?,initial_delay_seconds=?,max_delay_seconds=?,multiplier=?,retry_on=?,active=?,updated_at=datetime('now') WHERE id=?")
      .run(name ?? policy.name, max_attempts ?? policy.max_attempts, backoff_strategy ?? policy.backoff_strategy,
        initial_delay_seconds ?? policy.initial_delay_seconds, max_delay_seconds ?? policy.max_delay_seconds,
        multiplier ?? policy.multiplier, retry_on ?? policy.retry_on, active ?? policy.active, policy.id);
    res.json({ message: 'Policy updated' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// DELETE /api/webhooks/retry-policies/:id
server.delete('/api/webhooks/retry-policies/:id', requireAuth, (req, res) => {
  try {
    db.prepare('DELETE FROM webhook_retry_policies WHERE id=?').run(req.params.id);
    res.json({ message: 'Policy deleted' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/deliveries/export
server.post('/api/webhooks/deliveries/export', requireAuth, (req, res) => {
  try {
    const { page_id, webhook_id, status, event_type, from, to } = req.body || {};
    let sql = 'SELECT * FROM webhook_deliveries WHERE 1=1';
    const params = [];
    if (page_id)     { sql += ' AND page_id=?'; params.push(page_id); }
    if (webhook_id)  { sql += ' AND webhook_id=?'; params.push(webhook_id); }
    if (status)      { sql += ' AND status=?'; params.push(status); }
    if (event_type)  { sql += ' AND event_type=?'; params.push(event_type); }
    if (from)        { sql += ' AND created_at>=?'; params.push(from); }
    if (to)          { sql += ' AND created_at<=?'; params.push(to); }
    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    const fields = ['id','page_id','webhook_id','event_type','url','method','http_status','response_time_ms','attempt_count','max_attempts','status','error_message','created_at'];
    const csvLines = [fields.join(',')];
    rows.forEach(function(r) {
      csvLines.push(fields.map(function(f) {
        let v = r[f] != null ? String(r[f]) : '';
        v = v.replace(/"/g, '""');
        return '"' + v + '"';
      }).join(','));
    });
    const csv = csvLines.join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="webhook-deliveries.csv"');
    res.send(csv);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/webhooks/deliveries/analytics
server.get('/api/webhooks/deliveries/analytics', requireAuth, (req, res) => {
  try {
    const { page_id, webhook_id, days = 30 } = req.query;
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - parseInt(days));
    const fromStr = fromDate.toISOString();
    let where = 'WHERE created_at>=?';
    const params = [fromStr];
    if (page_id)    { where += ' AND page_id=?'; params.push(page_id); }
    if (webhook_id) { where += ' AND webhook_id=?'; params.push(webhook_id); }

    const volumeByDay = db.prepare(
      "SELECT date(created_at) as day, COUNT(*) as count, SUM(CASE WHEN status IN ('sent','delivered') THEN 1 ELSE 0 END) as success FROM webhook_deliveries " + where + " GROUP BY date(created_at) ORDER BY day"
    ).all(...params);

    const errorBreakdown = db.prepare(
      "SELECT SUM(CASE WHEN http_status>=500 AND http_status<600 THEN 1 ELSE 0 END) as server_errors, SUM(CASE WHEN error_message LIKE '%ETIMEDOUT%' OR error_message LIKE '%timeout%' THEN 1 ELSE 0 END) as timeouts, SUM(CASE WHEN error_message LIKE '%ECONNREFUSED%' OR error_message LIKE '%ENOTFOUND%' OR error_message LIKE '%network%' OR error_message LIKE '%ECONNRESET%' THEN 1 ELSE 0 END) as network_errors, SUM(CASE WHEN status IN ('sent','delivered') THEN 1 ELSE 0 END) as successful FROM webhook_deliveries " + where
    ).get(...params);

    const topFailures = db.prepare(
      "SELECT webhook_id, COUNT(*) as failure_count, MIN(error_message) as sample_error FROM webhook_deliveries " + where + " AND status IN ('failed','dead_letter') GROUP BY webhook_id ORDER BY failure_count DESC LIMIT 10"
    ).all(...params);

    const topEvents = db.prepare(
      "SELECT event_type, COUNT(*) as count, SUM(CASE WHEN status IN ('sent','delivered') THEN 1 ELSE 0 END) as success FROM webhook_deliveries " + where + " GROUP BY event_type ORDER BY count DESC LIMIT 10"
    ).all(...params);

    const avgResponseByWebhook = db.prepare(
      "SELECT webhook_id, AVG(response_time_ms) as avg_ms, MIN(response_time_ms) as min_ms, MAX(response_time_ms) as max_ms FROM webhook_deliveries " + where + " AND response_time_ms>0 GROUP BY webhook_id ORDER BY avg_ms DESC LIMIT 10"
    ).all(...params);

    const totalVol = volumeByDay.reduce(function(s,d){return s+d.count;}, 0);
    const totalSucc = volumeByDay.reduce(function(s,d){return s+d.success;}, 0);

    res.json({
      volumeByDay, errorBreakdown, topFailures, topEvents, avgResponseByWebhook,
      successRate: totalVol > 0 ? Math.round((totalSucc / totalVol) * 100) : 0
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/webhooks/test
server.post('/api/webhooks/test', requireAuth, async (req, res) => {
  try {
    const { url, method = 'POST', headers = {}, payload = {} } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });
    const startTime = Date.now();

    try {
      const result = await new Promise((resolve, reject) => {
        const parsed = new URL(url);
        const req = http.request({
          hostname: parsed.hostname,
          port: parsed.port || (parsed.protocol === 'https:' ? 443 : 80),
          path: parsed.pathname + parsed.search,
          method: method.toUpperCase(),
          headers: { 'Content-Type': 'application/json', ...headers },
          timeout: 15000
        }, (res) => {
          const chunks = [];
          res.on('data', d => chunks.push(d));
          res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
        });
        req.on('error', reject);
        req.on('timeout', () => { req.destroy(); reject(new Error('ETIMEDOUT')); });
        if (['POST','PUT','PATCH'].indexOf(method.toUpperCase()) !== -1) req.write(JSON.stringify(payload));
        req.end();
      });
      res.json({
        success: result.statusCode >= 200 && result.statusCode < 300,
        status: result.statusCode,
        headers: result.headers,
        body: result.body,
        responseTime: Date.now() - startTime
      });
    } catch (err) {
      res.json({
        success: false,
        status: null,
        error: parseError(err),
        responseTime: Date.now() - startTime
      });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

console.log('  Loaded patch: webhook-retry-engine');
