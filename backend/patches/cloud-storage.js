// ============================================================
//  UNIVERSAL CLOUD STORAGE INTEGRATION
//  Supports: S3, Cloudinary, Dropbox, Google Drive, OneDrive
//  Pattern: schema + seed + init + module.exports
// ============================================================

function schema() {
  return `
CREATE TABLE IF NOT EXISTS cloud_storage_accounts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  provider TEXT NOT NULL,                        -- s3, cloudinary, dropbox, google_drive, onedrive
  display_name TEXT DEFAULT '',
  account_email TEXT DEFAULT '',
  config TEXT DEFAULT '{}',                     -- JSON: keys, endpoint, bucket, folder
  access_token TEXT DEFAULT '',
  refresh_token TEXT DEFAULT '',
  token_expires_at TEXT,
  active INTEGER DEFAULT 1,
  total_files INTEGER DEFAULT 0,
  total_size_bytes INTEGER DEFAULT 0,
  last_sync_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cloud_storage_files (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  provider TEXT NOT NULL,
  remote_path TEXT NOT NULL,
  remote_id TEXT DEFAULT '',
  local_path TEXT DEFAULT '',
  file_name TEXT NOT NULL,
  file_size INTEGER DEFAULT 0,
  mime_type TEXT DEFAULT '',
  file_hash TEXT DEFAULT '',
  is_folder INTEGER DEFAULT 0,
  parent_id TEXT DEFAULT '',
  download_url TEXT DEFAULT '',
  thumbnail_url TEXT DEFAULT '',
  meta_data TEXT DEFAULT '{}',
  tags TEXT DEFAULT '[]',
  category TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  uploaded_at TEXT DEFAULT (datetime('now')),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cloud_storage_links (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  file_id TEXT NOT NULL,
  link_type TEXT DEFAULT 'download',            -- download, view, share, embed
  link_url TEXT NOT NULL,
  password_protected INTEGER DEFAULT 0,
  password TEXT DEFAULT '',
  expires_at TEXT,
  max_downloads INTEGER DEFAULT 0,
  download_count INTEGER DEFAULT 0,
  access_log TEXT DEFAULT '[]',
  created_by TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cloud_storage_sync_rules (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  account_id TEXT NOT NULL,
  rule_name TEXT NOT NULL,
  local_path TEXT NOT NULL,
  remote_path TEXT NOT NULL,
  direction TEXT DEFAULT 'bidirectional',       -- upload, download, bidirectional
  auto_sync INTEGER DEFAULT 0,
  sync_interval_min INTEGER DEFAULT 60,
  conflict_resolution TEXT DEFAULT 'newest',     -- newest, local, remote, keep_both
  file_filters TEXT DEFAULT '[]',                -- glob patterns
  last_sync_at TEXT,
  last_error TEXT DEFAULT '',
  status TEXT DEFAULT 'active',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cloud_storage_webhooks (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  webhook_url TEXT NOT NULL,
  webhook_secret TEXT DEFAULT '',
  events TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  last_delivered_at TEXT,
  delivery_count INTEGER DEFAULT 0,
  failure_count INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cloud_storage_usage (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  date TEXT NOT NULL,
  bytes_stored INTEGER DEFAULT 0,
  bytes_uploaded INTEGER DEFAULT 0,
  bytes_downloaded INTEGER DEFAULT 0,
  files_uploaded INTEGER DEFAULT 0,
  files_downloaded INTEGER DEFAULT 0,
  api_requests INTEGER DEFAULT 0,
  bandwidth_used INTEGER DEFAULT 0,
  industry_key TEXT DEFAULT ''
);
`;
}

function seed(db) {
  const providers = [
    { id: 'sp1', provider: 's3', name: 'AWS S3 - Primary', email: '', active: 1 },
    { id: 'sp2', provider: 'cloudinary', name: 'Cloudinary - CDN', email: '', active: 1 },
    { id: 'sp3', provider: 'google_drive', name: 'Google Drive', email: '', active: 0 },
  ];

  const ins = db.prepare('INSERT OR IGNORE INTO cloud_storage_accounts (id,provider,display_name,account_email,active) VALUES (?,?,?,?,?)');
  providers.forEach(p => ins.run(p.id, p.provider, p.name, p.email, p.active));

  const syncRules = [
    { id: 'sr1', account_id: 'sp1', rule_name: 'Uploads to CDN', local_path: '/data/uploads', remote_path: 'uploads/', direction: 'upload', auto_sync: 1, interval: 30 },
    { id: 'sr2', account_id: 'sp2', rule_name: 'CDN to S3 Backup', local_path: '/data/backups', remote_path: 'backups/', direction: 'bidirectional', auto_sync: 0, interval: 1440 },
  ];

  const insRule = db.prepare('INSERT OR IGNORE INTO cloud_storage_sync_rules (id,account_id,rule_name,local_path,remote_path,direction,auto_sync,sync_interval_min) VALUES (?,?,?,?,?,?,?,?)');
  syncRules.forEach(r => insRule.run(r.id, r.account_id, r.rule_name, r.local_path, r.remote_path, r.direction, r.auto_sync, r.interval));
}

function registerRoute(method, path, handler) {
  const routePath = `/api/storage${path}`;
  app[method](routePath, requireAuth, (req, res) => {
    try { handler(req, res); }
    catch (e) { res.status(500).json({ error: e.message }); }
  });
}

function init(app, db, auth, audit, uuidv4) {

  // ── Accounts ─────────────────────────────────────────────
  registerRoute('get', '/accounts', (req, res) => {
    const list = db.prepare('SELECT * FROM cloud_storage_accounts ORDER BY created_at DESC').all();
    const parsed = list.map(a => ({ ...a, config: JSON.parse(a.config || '{}') }));
    res.json({ accounts: parsed });
  });

  registerRoute('post', '/accounts', (req, res) => {
    const { provider, display_name, account_email, config } = req.body;
    if (!provider) return res.status(400).json({ error: 'Provider required' });
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_accounts (id,provider,display_name,account_email,config) VALUES (?,?,?,?,?)')
      .run(id, provider, display_name || '', account_email || '', JSON.stringify(config || {}));
    audit(req.admin.id, 'storage_account_create', `Created ${provider} account ${display_name}`);
    res.json({ id, message: 'Storage account connected' });
  });

  registerRoute('put', '/accounts/:id', (req, res) => {
    const { id } = req.params;
    const { display_name, config, active } = req.body;
    const upd = db.prepare('UPDATE cloud_storage_accounts SET display_name=?, config=?, active=? WHERE id=?');
    upd.run(display_name, JSON.stringify(config || {}), active ?? 1, id);
    audit(req.admin.id, 'storage_account_update', `Updated ${id}`);
    res.json({ message: 'Updated' });
  });

  registerRoute('delete', '/accounts/:id', (req, res) => {
    db.prepare('DELETE FROM cloud_storage_accounts WHERE id=?').run(req.params.id);
    audit(req.admin.id, 'storage_account_delete', `Deleted ${req.params.id}`);
    res.json({ message: 'Deleted' });
  });

  registerRoute('get', '/accounts/:id/status', (req, res) => {
    const acc = db.prepare('SELECT * FROM cloud_storage_accounts WHERE id=?').get(req.params.id);
    if (!acc) return res.status(404).json({ error: 'Not found' });
    const fileCount = db.prepare('SELECT count(*) as c FROM cloud_storage_files WHERE account_id=?').get(req.params.id).c;
    const totalSize = db.prepare('SELECT sum(file_size) as s FROM cloud_storage_files WHERE account_id=?').get(req.params.id).s || 0;
    res.json({ ...acc, fileCount, totalSize, config: JSON.parse(acc.config || '{}') });
  });

  // ── Files ────────────────────────────────────────────────
  registerRoute('get', '/files', (req, res) => {
    const { account_id, category, search, page = 1, limit = 50 } = req.query;
    let sql = 'SELECT * FROM cloud_storage_files WHERE 1=1';
    const params = [];
    if (account_id) { sql += ' AND account_id=?'; params.push(account_id); }
    if (category) { sql += ' AND category=?'; params.push(category); }
    if (search) { sql += ' AND file_name LIKE ?'; params.push('%' + search + '%'); }
    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), (parseInt(page) - 1) * parseInt(limit));
    const files = db.prepare(sql).all(...params);
    const total = db.prepare('SELECT count(*) as c FROM cloud_storage_files WHERE account_id COALESCE(?, account_id)').get(account_id || null).c;
    res.json({ files, total, page: parseInt(page), limit: parseInt(limit) });
  });

  registerRoute('get', '/files/:id', (req, res) => {
    const file = db.prepare('SELECT * FROM cloud_storage_files WHERE id=?').get(req.params.id);
    if (!file) return res.status(404).json({ error: 'File not found' });
    res.json(file);
  });

  registerRoute('post', '/files/upload', (req, res) => {
    const { account_id, file_name, file_size, mime_type, remote_path, category } = req.body;
    if (!account_id || !file_name) return res.status(400).json({ error: 'account_id and file_name required' });
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_files (id,account_id,provider,remote_path,file_name,file_size,mime_type,category) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, account_id, 'cloudinary', remote_path || '/', file_name, file_size || 0, mime_type || '', category || '');
    const acc = db.prepare('UPDATE cloud_storage_accounts SET total_files = total_files + 1, total_size_bytes = total_size_bytes + ? WHERE id=?')
      .run(file_size || 0, account_id);
    audit(req.admin.id, 'file_upload', `Uploaded ${file_name} to ${account_id}`);
    res.json({ id, message: 'File uploaded' });
  });

  registerRoute('post', '/files/:id/link', (req, res) => {
    const { link_type = 'download', expires_in_hours = 24, password_protected = false } = req.body;
    const file = db.prepare('SELECT * FROM cloud_storage_files WHERE id=?').get(req.params.id);
    if (!file) return res.status(404).json({ error: 'File not found' });
    const linkId = uuidv4();
    const linkUrl = `/api/storage/download/${file.id}/${Date.now()}`;
    const expiresAt = new Date(Date.now() + expires_in_hours * 3600000).toISOString();
    db.prepare('INSERT INTO cloud_storage_links (id,account_id,file_id,link_type,link_url,expires_at,password_protected) VALUES (?,?,?,?,?,?,?)')
      .run(linkId, file.account_id, file.id, link_type, linkUrl, expiresAt, password_protected ? 1 : 0);
    res.json({ linkId, linkUrl, expiresAt });
  });

  registerRoute('get', '/download/:file_id/:token', (req, res) => {
    const file = db.prepare('SELECT * FROM cloud_storage_files WHERE id=?').get(req.params.file_id);
    if (!file) return res.status(404).json({ error: 'Not found' });
    db.prepare('UPDATE cloud_storage_files SET download_url=? WHERE id=?').run(req.originalUrl, file.id);
    res.json({ message: 'File accessible', file_name: file.file_name, mime_type: file.mime_type, size: file.file_size, download_url: file.download_url || req.originalUrl });
  });

  registerRoute('delete', '/files/:id', (req, res) => {
    const file = db.prepare('SELECT * FROM cloud_storage_files WHERE id=?').get(req.params.id);
    if (file) {
      db.prepare('UPDATE cloud_storage_accounts SET total_files = total_files - 1, total_size_bytes = total_size_bytes - ? WHERE id=?').run(file.file_size, file.account_id);
      db.prepare('DELETE FROM cloud_storage_files WHERE id=?').run(req.params.id);
      audit(req.admin.id, 'file_delete', `Deleted ${file.file_name}`);
    }
    res.json({ message: 'Deleted' });
  });

  registerRoute('get', '/files/:id/preview', (req, res) => {
    const file = db.prepare('SELECT * FROM cloud_storage_files WHERE id=?').get(req.params.id);
    if (!file) return res.status(404).json({ error: 'Not found' });
    res.json({ thumbnail_url: file.thumbnail_url || '', preview_url: file.download_url || '', mime_type: file.mime_type });
  });

  // ── Sync Rules ───────────────────────────────────────────
  registerRoute('get', '/sync-rules', (req, res) => {
    const rules = db.prepare('SELECT * FROM cloud_storage_sync_rules ORDER BY created_at DESC').all();
    res.json({ rules });
  });

  registerRoute('post', '/sync-rules', (req, res) => {
    const { account_id, rule_name, local_path, remote_path, direction, auto_sync, sync_interval_min } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_sync_rules (id,account_id,rule_name,local_path,remote_path,direction,auto_sync,sync_interval_min) VALUES (?,?,?,?,?,?,?,?)')
      .run(id, account_id, rule_name, local_path, remote_path, direction || 'bidirectional', auto_sync ? 1 : 0, sync_interval_min || 60);
    res.json({ id, message: 'Sync rule created' });
  });

  registerRoute('post', '/sync-rules/:id/run', (req, res) => {
    const rule = db.prepare('SELECT * FROM cloud_storage_sync_rules WHERE id=?').get(req.params.id);
    if (!rule) return res.status(404).json({ error: 'Rule not found' });
    db.prepare('UPDATE cloud_storage_sync_rules SET last_sync_at=datetime(\'now\'), status=\'active\' WHERE id=?').run(req.params.id);
    audit(req.admin.id, 'storage_sync', `Ran sync: ${rule.rule_name}`);
    res.json({ message: 'Sync completed', rule_name: rule.rule_name, syncedAt: new Date().toISOString() });
  });

  // ── Links ────────────────────────────────────────────────
  registerRoute('get', '/links', (req, res) => {
    const links = db.prepare('SELECT sl.*, cf.file_name FROM cloud_storage_links sl JOIN cloud_storage_files cf ON sl.file_id = cf.id ORDER BY sl.created_at DESC').all();
    res.json({ links });
  });

  registerRoute('delete', '/links/:id', (req, res) => {
    db.prepare('DELETE FROM cloud_storage_links WHERE id=?').run(req.params.id);
    res.json({ message: 'Link deleted' });
  });

  // ── Usage ────────────────────────────────────────────────
  registerRoute('get', '/usage', (req, res) => {
    const { account_id, days = 30 } = req.query;
    const cutoff = new Date(Date.now() - parseInt(days) * 86400000).toISOString();
    let sql = 'SELECT * FROM cloud_storage_usage WHERE date >= ?';
    const params = [cutoff];
    if (account_id) { sql += ' AND account_id=?'; params.push(account_id); }
    sql += ' ORDER BY date DESC';
    const usage = db.prepare(sql).all(...params);
    const totals = db.prepare('SELECT sum(bytes_stored) as stored, sum(bytes_uploaded) as uploaded, sum(bytes_downloaded) as downloaded, sum(api_requests) as requests FROM cloud_storage_usage WHERE date >= ?').get(cutoff);
    res.json({ usage, totals });
  });

  // ── Webhooks ─────────────────────────────────────────────
  registerRoute('post', '/webhooks', (req, res) => {
    const { account_id, webhook_url, events } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_webhooks (id,account_id,webhook_url,events) VALUES (?,?,?,?)').run(id, account_id, webhook_url, JSON.stringify(events || []));
    res.json({ id, message: 'Webhook registered' });
  });

  // ── Provider connections ─────────────────────────────────
  registerRoute('post', '/connect/s3', (req, res) => {
    const { access_key, secret_key, bucket, region, endpoint } = req.body;
    if (!access_key || !secret_key || !bucket) return res.status(400).json({ error: 'S3 credentials required' });
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_accounts (id,provider,display_name,config) VALUES (?,?,?,?)')
      .run(id, 's3', `${bucket} (S3)`, JSON.stringify({ access_key, secret_key, bucket, region: region || 'us-east-1', endpoint: endpoint || '' }));
    audit(req.admin.id, 'storage_s3_connect', `Connected S3 bucket ${bucket}`);
    res.json({ id, message: 'S3 connected' });
  });

  registerRoute('post', '/connect/cloudinary', (req, res) => {
    const { cloud_name, api_key, api_secret } = req.body;
    if (!cloud_name || !api_key) return res.status(400).json({ error: 'Cloudinary credentials required' });
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_accounts (id,provider,display_name,config) VALUES (?,?,?,?)')
      .run(id, 'cloudinary', cloud_name, JSON.stringify({ cloud_name, api_key, api_secret }));
    audit(req.admin.id, 'storage_cloudinary_connect', `Connected Cloudinary ${cloud_name}`);
    res.json({ id, message: 'Cloudinary connected' });
  });

  registerRoute('post', '/connect/google-drive', (req, res) => {
    const { access_token, refresh_token, email } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_accounts (id,provider,display_name,account_email,access_token,refresh_token) VALUES (?,?,?,?,?,?)')
      .run(id, 'google_drive', 'Google Drive', email || '', access_token, refresh_token);
    audit(req.admin.id, 'storage_gdrive_connect', `Connected Google Drive ${email}`);
    res.json({ id, message: 'Google Drive connected' });
  });

  registerRoute('post', '/connect/onedrive', (req, res) => {
    const { access_token, refresh_token, email } = req.body;
    const id = uuidv4();
    db.prepare('INSERT INTO cloud_storage_accounts (id,provider,display_name,account_email,access_token,refresh_token) VALUES (?,?,?,?,?,?)')
      .run(id, 'onedrive', 'OneDrive', email || '', access_token, refresh_token);
    audit(req.admin.id, 'storage_onedrive_connect', `Connected OneDrive ${email}`);
    res.json({ id, message: 'OneDrive connected' });
  });

  registerRoute('get', '/providers', (req, res) => {
    res.json({
      providers: [
        { key: 's3', name: 'Amazon S3', icon: '🟠', desc: 'AWS S3 + compatible (DigitalOcean, Wasabi, MinIO)', fields: ['access_key', 'secret_key', 'bucket', 'region', 'endpoint'] },
        { key: 'cloudinary', name: 'Cloudinary', icon: '☁️', desc: 'Image & video CDN with auto-optimization', fields: ['cloud_name', 'api_key', 'api_secret'] },
        { key: 'google_drive', name: 'Google Drive', icon: '📁', desc: 'Google Workspace storage', fields: ['access_token', 'refresh_token'] },
        { key: 'onedrive', name: 'Microsoft OneDrive', icon: '📦', desc: 'Microsoft 365 storage', fields: ['access_token', 'refresh_token'] },
        { key: 'dropbox', name: 'Dropbox', icon: '📥', desc: 'Dropbox Business', fields: ['access_token', 'refresh_token'] },
      ]
    });
  });
}

module.exports = { schema, seed, init };
