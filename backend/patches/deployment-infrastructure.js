// ============================================================
//  BOOKME-LANDING BACKEND — Deployment & Infrastructure Patch
//  Append to server.js BEFORE server.listen() (or just before
//  the existing server.listen call, if it exists).
//
//  Provides:
//   - Health check endpoints (/api/health, /health/ready, /health/live)
//   - Graceful shutdown (SIGTERM, SIGINT)
//   - Cluster mode support (master/worker)
//   - Memory monitoring & auto-restart
//   - Startup/shutdown logging
//   - Service discovery helpers
//   - Backup/restore API endpoints
//   - Migration runner for schema updates
//   - Feature flags system
//   - Maintenance mode endpoint
//   - Read-only mode for DB failover
//   - Connection pool monitoring
//   - Prometheus /metrics endpoint
//
//  Requires (already present in server.js):
//   express, http, better-sqlite3, uuid, fs, path, crypto
// ============================================================

'use strict';

// ── Helpers already in server.js ──────────────────────────────
// db, uuidv4, app, server, DATA_DIR — these reference the
// same objects created in server.js.  No re-declaration.

// ══════════════════════════════════════════════════════════════
//  SECTION 1 — STATE
// ══════════════════════════════════════════════════════════════

const INFRA_START_TIME = Date.now();
const isShuttingDown    = false; // mutated by handler

const infraState = {
  startedAt:     new Date().toISOString(),
  pid:           process.pid,
  nodeVersion:   process.version,
  platform:      process.platform,
  arch:          process.arch,
  uptime:        0,
  shuttingDown:  false,
  maintenance:   false,
  readOnly:      false,
  clusterMode:   false,
  workerId:      null,
  featureFlags:  {},
  memoryPeakMB:  0,
  totalRequests: 0,
  errorCount:    0,
};

// ══════════════════════════════════════════════════════════════
//  SECTION 2 — FEATURE FLAGS
// ══════════════════════════════════════════════════════════════

const FeatureFlags = {
  _flags: new Map(),

  register(name, defaultValue) {
    this._flags.set(name, {
      value: defaultValue,
      updatedAt: new Date().toISOString(),
    });
    infraState.featureFlags[name] = defaultValue;
    return defaultValue;
  },

  get(name) {
    const entry = this._flags.get(name);
    return entry ? entry.value : undefined;
  },

  set(name, value) {
    const existing = this._flags.get(name);
    if (!existing) {
      console.warn(`[Infra] Feature flag "${name}" is not registered. Call register() first.`);
      return;
    }
    existing.value = value;
    existing.updatedAt = new Date().toISOString();
    infraState.featureFlags[name] = value;
    console.log(`[Infra] Feature flag "${name}" → ${value}`);
  },

  all() {
    const result = {};
    for (const [name, entry] of this._flags) {
      result[name] = entry.value;
    }
    return result;
  },

  // Load from database (key-value store in settings table)
  loadFromDB() {
    try {
      const rows = db.prepare('SELECT key, value FROM settings WHERE key LIKE ?').all('flag:%');
      rows.forEach(r => {
        const flagName = r.key.replace('flag:', '');
        const boolVal  = r.value === 'true';
        if (this._flags.has(flagName)) {
          this.set(flagName, boolVal);
        } else {
          this.register(flagName, boolVal);
        }
      });
    } catch (e) {
      console.warn('[Infra] Could not load feature flags from DB:', e.message);
    }
  },

  persistToDB(name) {
    const flag = this._flags.get(name);
    if (!flag) return;
    try {
      db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
        .run(`flag:${name}`, String(flag.value));
    } catch (e) {
      console.warn(`[Infra] Could not persist flag "${name}":`, e.message);
    }
  },
};

// ── Register feature flags ───────────────────────────────────
FeatureFlags.register('enable_registration',        true);
FeatureFlags.register('enable_bookings',            true);
FeatureFlags.register('enable_chat',                true);
FeatureFlags.register('enable_whatsapp',            true);
FeatureFlags.register('enable_analytics',           true);
FeatureFlags.register('enable_templates',           true);
FeatureFlags.register('enable_custom_css',          true);
FeatureFlags.register('enable_api',                 true);
FeatureFlags.register('enable_metrics',             true);
FeatureFlags.register('enable_file_uploads',        true);
FeatureFlags.register('maintenance_mode',           false);
FeatureFlags.register('read_only_mode',             false);
FeatureFlags.register('new_signup_quota',           'unlimited');
FeatureFlags.register('max_pages_per_user',         'unlimited');
FeatureFlags.register('beta_features',              false);

// Load persisted flags from DB (overrides defaults if DB values exist)
try { FeatureFlags.loadFromDB(); } catch (_) {}

// ══════════════════════════════════════════════════════════════
//  SECTION 3 — DATABASE MIGRATION RUNNER
// ══════════════════════════════════════════════════════════════

const Migrations = {
  _applied: new Set(),

  // Track which migrations have been applied in a meta table
  init() {
    db.exec(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id          TEXT PRIMARY KEY,
        name        TEXT NOT NULL,
        applied_at  TEXT DEFAULT (datetime('now'))
      )
    `);
    this._applied = new Set(
      db.prepare('SELECT id FROM _migrations').all().map(r => r.id)
    );
  },

  run(name, fn) {
    if (this._applied.has(name)) {
      console.log(`[Migration] ${name}: already applied, skipping.`);
      return;
    }
    console.log(`[Migration] ${name}: running...`);
    try {
      fn(db);
      db.prepare('INSERT INTO _migrations (id, name) VALUES (?, ?)').run(name, name);
      this._applied.add(name);
      console.log(`[Migration] ${name}: ✓ done.`);
    } catch (e) {
      console.error(`[Migration] ${name}: ✗ FAILED —`, e.message);
      throw e;
    }
  },
};

// ── Run migrations ───────────────────────────────────────────
Migrations.init();

// v1.0.0 — base schema is defined inline in server.js, no-op here
Migrations.run('v1.0.0-base', (d) => {
  /* base tables created in server.js */
});

// v1.1.0 — add seo_settings (if missing)
Migrations.run('v1.1.0-seo-settings', (d) => {
  d.exec(`
    CREATE TABLE IF NOT EXISTS seo_settings (
      id              TEXT PRIMARY KEY,
      page_id         TEXT UNIQUE NOT NULL,
      meta_title      TEXT,
      meta_description TEXT,
      meta_keywords   TEXT,
      og_image        TEXT,
      canonical_url   TEXT,
      robots_txt      TEXT DEFAULT 'index,follow',
      schema_markup   TEXT DEFAULT '',
      FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
    )
  `);
});

// v1.2.0 — add custom_code table
Migrations.run('v1.2.0-custom-code', (d) => {
  d.exec(`
    CREATE TABLE IF NOT EXISTS custom_code (
      id          TEXT PRIMARY KEY,
      page_id     TEXT UNIQUE NOT NULL,
      custom_css  TEXT DEFAULT '',
      custom_js   TEXT DEFAULT '',
      header_code TEXT DEFAULT '',
      footer_code TEXT DEFAULT '',
      FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
    )
  `);
});

// v1.3.0 — add media library
Migrations.run('v1.3.0-media-library', (d) => {
  d.exec(`
    CREATE TABLE IF NOT EXISTS media (
      id            TEXT PRIMARY KEY,
      page_id       TEXT,
      filename      TEXT NOT NULL,
      original_name TEXT,
      mime_type     TEXT,
      size_bytes    INTEGER,
      url           TEXT,
      category      TEXT DEFAULT 'general',
      tags          TEXT DEFAULT '[]',
      created_at    TEXT DEFAULT (datetime('now'))
    )
  `);
});

// v1.4.0 — add popups
Migrations.run('v1.4.0-popups', (d) => {
  d.exec(`
    CREATE TABLE IF NOT EXISTS popups (
      id            TEXT PRIMARY KEY,
      page_id       TEXT NOT NULL,
      title         TEXT,
      content       TEXT,
      image_url     TEXT,
      cta_text      TEXT DEFAULT 'Close',
      cta_link      TEXT DEFAULT '#',
      trigger_type  TEXT DEFAULT 'time',
      trigger_value INTEGER DEFAULT 5,
      trigger_unit  TEXT DEFAULT 'seconds',
      show_once     INTEGER DEFAULT 0,
      active        INTEGER DEFAULT 1,
      created_at    TEXT DEFAULT (datetime('now'))
    )
  `);
});

// v1.5.0 — add video_sections
Migrations.run('v1.5.0-video-sections', (d) => {
  d.exec(`
    CREATE TABLE IF NOT EXISTS video_sections (
      id            TEXT PRIMARY KEY,
      section_id    TEXT UNIQUE NOT NULL,
      video_url     TEXT,
      video_type    TEXT DEFAULT 'youtube',
      autoplay      INTEGER DEFAULT 0,
      muted         INTEGER DEFAULT 1,
      controls      INTEGER DEFAULT 1,
      loop          INTEGER DEFAULT 0,
      poster_url    TEXT,
      overlay_color TEXT DEFAULT '#000000',
      overlay_opacity REAL DEFAULT 0.4,
      FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
    )
  `);
});

// v1.6.0 — add countdown_sections
Migrations.run('v1.6.0-countdown-sections', (d) => {
  d.exec(`
    CREATE TABLE IF NOT EXISTS countdown_sections (
      id            TEXT PRIMARY KEY,
      section_id    TEXT UNIQUE NOT NULL,
      target_date   TEXT NOT NULL,
      title         TEXT DEFAULT 'Countdown',
      subtitle      TEXT DEFAULT '',
      show_days     INTEGER DEFAULT 1,
      show_hours    INTEGER DEFAULT 1,
      show_minutes  INTEGER DEFAULT 1,
      show_seconds  INTEGER DEFAULT 1,
      ended_message TEXT DEFAULT 'It''s here!',
      color         TEXT DEFAULT '#3b82f6',
      FOREIGN KEY (section_id) REFERENCES sections(id) ON DELETE CASCADE
    )
  `);
});

// ══════════════════════════════════════════════════════════════
//  SECTION 4 — HEALTH CHECK ENDPOINTS
// ══════════════════════════════════════════════════════════════

// GET /api/health — composite health (used by docker-compose healthcheck)
app.get('/api/health', (req, res) => {
  infraState.uptime = Math.floor((Date.now() - INFRA_START_TIME) / 1000);

  const checks = {
    status: 'healthy',
    uptime: infraState.uptime,
    pid: process.pid,
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  };

  try {
    // Database connectivity
    db.prepare('SELECT 1').get();
    checks.database = { status: 'up' };

    // WAL mode
    const wal = db.pragma('journal_mode', { simple: true });
    checks.database.walMode = wal;
  } catch (e) {
    checks.database = { status: 'down', error: e.message };
    checks.status = 'unhealthy';
  }

  // Memory
  const mem = process.memoryUsage();
  checks.memory = {
    heapUsedMB:      Math.round(mem.heapUsed / 1024 / 1024),
    heapTotalMB:     Math.round(mem.heapTotal / 1024 / 1024),
    rssMB:           Math.round(mem.rss / 1024 / 1024),
    externalMB:      Math.round(mem.external / 1024 / 1024),
    arrayBuffersMB:  Math.round(mem.arrayBuffers / 1024 / 1024),
  };

  // Connection pool / open handles
  checks.activeHandles = process._getActiveHandles ? process._getActiveHandles().length : 'n/a';
  checks.activeRequests = process._getActiveRequests ? process._getActiveRequests().length : 'n/a';

  // Feature flags summary
  checks.featureFlags = infraState.featureFlags;

  // Cluster
  checks.cluster = {
    mode: infraState.clusterMode,
    workerId: infraState.workerId,
  };

  // Maintenance / read-only
  checks.maintenance = infraState.maintenance;
  checks.readOnly    = infraState.readOnly;

  const statusCode = checks.status === 'healthy' ? 200 : 503;
  res.status(statusCode).json(checks);
});

// GET /api/health/live — liveness probe (Kubernetes / load balancer)
app.get('/api/health/live', (req, res) => {
  res.json({ status: 'alive', pid: process.pid, uptime: infraState.uptime });
});

// GET /api/health/ready — readiness probe
app.get('/api/health/ready', (req, res) => {
  try {
    db.prepare('SELECT 1').get();
    const ready = !infraState.shuttingDown && !infraState.maintenance;
    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      shuttingDown: infraState.shuttingDown,
      maintenance: infraState.maintenance,
      readOnly: infraState.readOnly,
    });
  } catch (e) {
    res.status(503).json({ status: 'not_ready', error: e.message });
  }
});

// GET /api/health/detailed — detailed diagnostic
app.get('/api/health/detailed', (req, res) => {
  infraState.uptime = Math.floor((Date.now() - INFRA_START_TIME) / 1000);
  const mem = process.memoryUsage();

  res.json({
    ...infraState,
    memory: mem,
    featureFlags: FeatureFlags.all(),
    migrationsApplied: [...Migrations._applied],
    wsClients: wsClients.size,
    cache: typeof Cache !== 'undefined' ? Cache.stats() : undefined,
  });
});

// ══════════════════════════════════════════════════════════════
//  SECTION 5 — MAINTENANCE & READ-ONLY MODE
// ══════════════════════════════════════════════════════════════

// Middleware: block mutating requests during maintenance
const maintenanceMiddleware = (req, res, next) => {
  // Allow health checks during maintenance
  if (req.path.startsWith('/api/health')) return next();

  // Allow maintenance toggle itself
  if (req.path === '/api/admin/maintenance' && req.method === 'PUT') return next();

  if (infraState.maintenance) {
    return res.status(503).json({
      error: 'maintenance_mode',
      message: 'Service is under maintenance. Please try again shortly.',
      retryAfter: 60,
    });
  }

  if (infraState.readOnly) {
    // Allow safe read methods in read-only mode
    const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
    if (!safeMethods.includes(req.method)) {
      return res.status(503).json({
        error: 'read_only_mode',
        message: 'Database is in read-only mode. Write operations are temporarily disabled.',
      });
    }
  }

  next();
};

// Apply maintenance middleware before auth
app.use(maintenanceMiddleware);

// PUT /api/admin/maintenance — toggle maintenance mode
app.put('/api/admin/maintenance', auth, (req, res) => {
  const { enabled, readOnly } = req.body;

  if (typeof enabled === 'boolean') {
    infraState.maintenance = enabled;
    FeatureFlags.set('maintenance_mode', enabled);
    FeatureFlags.persistToDB('maintenance_mode');
    logAudit(req.admin.id, 'maintenance_toggle', `Maintenance mode ${enabled ? 'ON' : 'OFF'}`);
  }

  if (typeof readOnly === 'boolean') {
    infraState.readOnly = readOnly;
    FeatureFlags.set('read_only_mode', readOnly);
    FeatureFlags.persistToDB('read_only_mode');
    logAudit(req.admin.id, 'readonly_toggle', `Read-only mode ${readOnly ? 'ON' : 'OFF'}`);
  }

  res.json({
    maintenance: infraState.maintenance,
    readOnly: infraState.readOnly,
    featureFlags: FeatureFlags.all(),
  });
});

// GET /api/admin/maintenance — current state
app.get('/api/admin/maintenance', auth, (req, res) => {
  res.json({
    maintenance: infraState.maintenance,
    readOnly: infraState.readOnly,
    shuttingDown: infraState.shuttingDown,
    featureFlags: FeatureFlags.all(),
  });
});

// ══════════════════════════════════════════════════════════════
//  SECTION 6 — FEATURE FLAGS API
// ══════════════════════════════════════════════════════════════

// GET /api/admin/feature-flags — list all flags
app.get('/api/admin/feature-flags', auth, (req, res) => {
  res.json(FeatureFlags.all());
});

// PUT /api/admin/feature-flags — bulk update
app.put('/api/admin/feature-flags', auth, (req, res) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    return res.status(400).json({ error: 'Expected an object of flag → value pairs' });
  }

  const results = {};
  for (const [name, value] of Object.entries(updates)) {
    const flag = FeatureFlags.get(name);
    if (flag === undefined) {
      results[name] = { error: 'Unknown flag' };
      continue;
    }
    FeatureFlags.set(name, value);
    FeatureFlags.persistToDB(name);
    results[name] = { value, persisted: true };
    logAudit(req.admin.id, 'feature_flag_update', `Flag "${name}" → ${value}`);
  }

  res.json({ updated: results, current: FeatureFlags.all() });
});

// ══════════════════════════════════════════════════════════════
//  SECTION 7 — GRACEFUL SHUTDOWN
// ══════════════════════════════════════════════════════════════

function gracefulShutdown(signal) {
  if (infraState.shuttingDown) return; // already shutting down
  infraState.shuttingDown = true;

  const sig = signal || 'unknown';
  console.log(`[Infra] Received ${sig}. Initiating graceful shutdown...`);

  // Stop accepting new connections
  server.close(err => {
    if (err) console.error('[Infra] Error closing server:', err);
  });

  // Close WebSocket server
  try {
    wss.close();
  } catch (_) {}

  // Close database (flush WAL, etc.)
  try {
    db.pragma('wal_checkpoint(TRUNCATE)');
  } catch (_) {}

  // In cluster mode, kill workers
  if (process.send) {
    try { process.send('shutdown'); } catch (_) {}
  }

  // Final exit
  setTimeout(() => {
    console.log('[Infra] Shutdown complete. Exiting.');
    process.exit(0);
  }, 5000).unref();
}

// Register signal handlers
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT',  () => gracefulShutdown('SIGINT'));
process.on('SIGHUP',  () => gracefulShutdown('SIGHUP'));
process.on('uncaughtException', (err) => {
  console.error('[Infra] Uncaught exception:', err);
  infraState.errorCount++;
  if (!infraState.shuttingDown) gracefulShutdown('uncaughtException');
});
process.on('unhandledRejection', (reason) => {
  console.error('[Infra] Unhandled rejection:', reason);
  infraState.errorCount++;
});

// ══════════════════════════════════════════════════════════════
//  SECTION 8 — CLUSTER MODE (Master / Worker)
// ══════════════════════════════════════════════════════════════

const ClusterMode = {
  isMaster: false,
  workers:  new Map(),
  restartCount: 0,

  // Determine optimal worker count
  optimalWorkers() {
    const cpus = require('os').cpus().length || 2;
    // Use all but 1 CPU to keep room for system + nginx
    return Math.max(1, cpus - 1);
  },

  // Fork workers
  fork(numWorkers) {
    const count = numWorkers || this.optimalWorkers();
    console.log(`[Cluster] Starting ${count} workers (master PID ${process.pid})...`);

    infraState.clusterMode = true;

    for (let i = 0; i < count; i++) {
      const worker = require('child_process').fork(
        require('path').join(__dirname, 'server.js'),
        ['--worker', i],
        { stdio: ['pipe', 'pipe', 'pipe', 'ipc'] }
      );

      worker.on('message', (msg) => {
        if (msg === 'exit') this._onWorkerExit(worker, i);
        if (msg === 'ready') console.log(`[Cluster] Worker ${i} ready (PID ${worker.pid})`);
      });

      worker.on('error', (err) => {
        console.error(`[Cluster] Worker ${i} error:`, err);
      });

      worker.on('exit', (code, signal) => {
        this._onWorkerExit(worker, i);
      });

      this.workers.set(i, { process: worker, pid: worker.pid, restarts: 0 });
    }
  },

  _onWorkerExit(worker, index) {
    const info = this.workers.get(index);
    const wasClean = info && worker.exitCode === 0;
    if (!wasClean && info) {
      info.restarts++;
      console.warn(`[Cluster] Worker ${index} died (exit=${worker.exitCode}, signal=${worker.signal || 'none'}). Restarting...`);
      if (info.restarts < 10) {
        setTimeout(() => this.fork(1), 1000);
      } else {
        console.error(`[Cluster] Worker ${index} restarted too many times. Giving up.`);
      }
    }
  },

  // Broadcast message to all workers
  broadcast(msg) {
    for (const [, info] of this.workers) {
      try { info.process.send(msg); } catch (_) {}
    }
  },

  // Graceful shutdown all workers
  shutdown() {
    console.log('[Cluster] Sending shutdown to all workers...');
    this.broadcast('shutdown');
    setTimeout(() => {
      for (const [, info] of this.workers) {
        try { info.process.kill('SIGKILL'); } catch (_) {}
      }
    }, 5000).unref();
  },
};

// ── Master mode bootstrap (called by PM2 cluster or manually) ──
if (process.argv.includes('--worker')) {
  infraState.workerId = parseInt(process.argv[process.argv.indexOf('--worker') + 1]);
  infraState.clusterMode = true;
  console.log(`[Cluster] Worker ${infraState.workerId} starting (PID ${process.pid})`);
  if (process.send) process.send('ready');
}

if (process.argv.includes('--cluster')) {
  ClusterMode.fork(ClusterMode.optimalWorkers());
  process.on('SIGTERM', () => { ClusterMode.shutdown(); });
  process.on('SIGINT',  () => { ClusterMode.shutdown(); });
  // Override gracefulShutdown for cluster
  global.gracefulShutdown = () => ClusterMode.shutdown();
}

// ══════════════════════════════════════════════════════════════
//  SECTION 9 — MEMORY MONITORING
// ══════════════════════════════════════════════════════════════

const MemoryMonitor = {
  _checkInterval: null,
  _thresholdMB:    500,
  _checkIntervalMs: 30000,
  _restartCallback: null,

  start(options = {}) {
    this._thresholdMB    = options.thresholdMB    || 500;
    this._checkIntervalMs = options.intervalMs    || 30000;
    this._restartCallback = options.onHighMemory  || null;

    console.log(`[Memory] Monitor started: alert at ${this._thresholdMB}MB, check every ${this._checkIntervalMs}ms`);

    this._checkInterval = setInterval(() => this._check(), this._checkIntervalMs);
  },

  stop() {
    if (this._checkInterval) {
      clearInterval(this._checkInterval);
      this._checkInterval = null;
    }
  },

  _check() {
    const usage = process.memoryUsage();
    const rssMB  = Math.round(usage.rss / 1024 / 1024);
    const heapMB = Math.round(usage.heapUsed / 1024 / 1024);

    // Track peak
    if (rssMB > infraState.memoryPeakMB) infraState.memoryPeakMB = rssMB;

    if (rssMB > this._thresholdMB) {
      console.warn(`[Memory] HIGH MEMORY: RSS=${rssMB}MB, Heap=${heapMB}MB (threshold=${this._thresholdMB}MB)`);

      if (this._restartCallback) {
        this._restartCallback({ rssMB, heapMB, thresholdMB: this._thresholdMB });
      } else {
        // Default: graceful restart via PM2 hint
        console.warn('[Memory] Memory threshold exceeded. Consider restarting the process.');
      }
    }
  },

  getSnapshot() {
    const u = process.memoryUsage();
    return {
      rssMB:          Math.round(u.rss / 1024 / 1024),
      heapUsedMB:     Math.round(u.heapUsed / 1024 / 1024),
      heapTotalMB:    Math.round(u.heapTotal / 1024 / 1024),
      externalMB:     Math.round(u.external / 1024 / 1024),
      peakRSSMB:      infraState.memoryPeakMB,
      thresholdMB:    this._thresholdMB,
    };
  },
};

// Start memory monitoring
MemoryMonitor.start({ thresholdMB: 500 });

// ══════════════════════════════════════════════════════════════
//  SECTION 10 — REQUEST TRACKING MIDDLEWARE
// ══════════════════════════════════════════════════════════════

app.use((req, res, next) => {
  infraState.totalRequests++;

  // Track slow requests
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    if (durationMs > 5000) {
      console.warn(`[Slow] ${req.method} ${req.path} took ${durationMs}ms`);
    }
    if (res.statusCode >= 500) {
      infraState.errorCount++;
    }
  });

  next();
});

// ══════════════════════════════════════════════════════════════
//  SECTION 11 — PROMETHEUS METRICS ENDPOINT
// ══════════════════════════════════════════════════════════════

let prometheusMetrics = '';

function updatePrometheusMetrics() {
  const uptime     = Math.floor((Date.now() - INFRA_START_TIME) / 1000);
  const mem        = process.memoryUsage();
  const wsCount    = wsClients.size;

  // Count DB table sizes
  let dbSize = 0;
  try {
    const dbPath = path.join(DATA_DIR, 'bookme.db');
    if (fs.existsSync(dbPath)) {
      dbSize = Math.round(fs.statSync(dbPath).size / 1024 / 1024);
    }
  } catch (_) {}

  prometheusMetrics = `
# HELP bookme_uptime_seconds Process uptime in seconds
# TYPE bookme_uptime_seconds gauge
bookme_uptime_seconds{pid="${process.pid}"} ${uptime}

# HELP bookme_memory_heap_used_bytes Node.js heap used
# TYPE bookme_memory_heap_used_bytes gauge
bookme_memory_heap_used_bytes{pid="${process.pid}"} ${mem.heapUsed}

# HELP bookme_memory_rss_bytes Process RSS memory
# TYPE bookme_memory_rss_bytes gauge
bookme_memory_rss_bytes{pid="${process.pid}"} ${mem.rss}

# HELP bookme_requests_total Total HTTP requests served
# TYPE bookme_requests_total counter
bookme_requests_total{pid="${process.pid}"} ${infraState.totalRequests}

# HELP bookme_errors_total Total 5xx errors
# TYPE bookme_errors_total counter
bookme_errors_total{pid="${process.pid}"} ${infraState.errorCount}

# HELP bookme_ws_connections Active WebSocket connections
# TYPE bookme_ws_connections gauge
bookme_ws_connections{pid="${process.pid}"} ${wsCount}

# HELP bookme_db_size_mb SQLite database size in MB
# TYPE bookme_db_size_mb gauge
bookme_db_size_mb{pid="${process.pid}"} ${dbSize}

# HELP bookme_feature_flag Feature flag values (1=on, 0=off)
# TYPE bookme_feature_flag gauge
${Object.entries(infraState.featureFlags)
  .filter(([, v]) => typeof v === 'boolean')
  .map(([k, v]) => `bookme_feature_flag{flag="${k}"} ${v ? 1 : 0}`)
  .join('\n')}

# HELP bookme_memory_peak_rss_bytes Peak RSS memory
# TYPE bookme_memory_peak_rss_bytes gauge
bookme_memory_peak_rss_bytes{pid="${process.pid}"} ${infraState.memoryPeakMB * 1024 * 1024}
`.trim();
}

// Update metrics on each request
app.use((req, res, next) => {
  updatePrometheusMetrics();
  next();
});

app.get('/metrics', (req, res) => {
  updatePrometheusMetrics();
  res.setHeader('Content-Type', 'text/plain; version=0.0.4');
  res.send(prometheusMetrics);
});

// ══════════════════════════════════════════════════════════════
//  SECTION 12 — BACKUP / RESTORE API
// ══════════════════════════════════════════════════════════════

const BackupRestore = {
  _backupDir: path.join(DATA_DIR, 'backups'),

  init() {
    fs.mkdirSync(this._backupDir, { recursive: true });
  },

  // Create a timestamped backup
  async create(label) {
    const timestamp  = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const backupName = label ? `backup-${label}-${timestamp}` : `backup-${timestamp}`;
    const backupDir  = path.join(this._backupDir, backupName);
    fs.mkdirSync(backupDir, { recursive: true });

    const result = { name: backupName, files: [], errors: [] };

    // Backup SQLite database
    try {
      const src = path.join(DATA_DIR, 'bookme.db');
      if (fs.existsSync(src)) {
        // Ensure WAL is checkpointed
        try { db.pragma('wal_checkpoint(TRUNCATE)'); } catch (_) {}
        const dst = path.join(backupDir, 'bookme.db');
        fs.copyFileSync(src, dst);
        const size = fs.statSync(dst).size;
        result.files.push({ name: 'bookme.db', size });
      }
    } catch (e) {
      result.errors.push({ file: 'bookme.db', error: e.message });
    }

    // Backup uploads
    try {
      const uploadSrc = path.join(DATA_DIR, 'uploads');
      if (fs.existsSync(uploadSrc) && fs.readdirSync(uploadSrc).length > 0) {
        const tarPath = path.join(backupDir, 'uploads.tar.gz');
        // Simple tar via exec
        const { execSync } = require('child_process');
        execSync(`tar czf "${tarPath}" -C "${uploadSrc}" .`, { stdio: 'pipe' });
        result.files.push({ name: 'uploads.tar.gz', size: fs.statSync(tarPath).size });
      }
    } catch (e) {
      result.errors.push({ file: 'uploads', error: e.message });
    }

    // Backup settings (JSON export)
    try {
      const settings = {};
      db.prepare('SELECT * FROM settings').all().forEach(r => { settings[r.key] = r.value; });
      fs.writeFileSync(path.join(backupDir, 'settings.json'), JSON.stringify(settings, null, 2));
      result.files.push({ name: 'settings.json', size: fs.statSync(path.join(backupDir, 'settings.json')).size });
    } catch (e) {
      result.errors.push({ file: 'settings.json', error: e.message });
    }

    // Prune old backups (>7 days)
    this.prune(7);

    return result;
  },

  // List available backups
  list() {
    if (!fs.existsSync(this._backupDir)) return [];
    return fs.readdirSync(this._backupDir)
      .filter(f => fs.statSync(path.join(this._backupDir, f)).isDirectory())
      .sort()
      .reverse()
      .map(name => ({
        name,
        path: path.join(this._backupDir, name),
        createdAt: fs.statSync(path.join(this._backupDir, name)).birthtime.toISOString(),
      }));
  },

  // Prune backups older than maxAgeDays
  prune(maxAgeDays = 7) {
    if (!fs.existsSync(this._backupDir)) return 0;
    const cutoff = Date.now() - maxAgeDays * 86400000;
    let pruned = 0;
    for (const entry of fs.readdirSync(this._backupDir)) {
      const fullPath = path.join(this._backupDir, entry);
      const stat = fs.statSync(fullPath);
      if (stat.birthtimeMs < cutoff) {
        fs.rmSync(fullPath, { recursive: true });
        pruned++;
      }
    }
    return pruned;
  },

  // Restore database from backup file
  async restoreDatabase(backupName, adminId) {
    const backupDb = path.join(this._backupDir, backupName, 'bookme.db');
    if (!fs.existsSync(backupDb)) {
      throw new Error(`Backup not found: ${backupName}`);
    }

    logAudit(adminId, 'backup_restore', `Restored DB from backup: ${backupName}`);

    // Close current connection, replace file, reopen
    db.close();
    fs.copyFileSync(backupDb, path.join(DATA_DIR, 'bookme.db'));

    // Re-open database
    global.db = new Database(path.join(DATA_DIR, 'bookme.db'));
    global.db.pragma('journal_mode = WAL');

    return { message: 'Database restored. Server restart required to fully reload.' };
  },
};

BackupRestore.init();

// GET /api/admin/backups — list backups
app.get('/api/admin/backups', auth, (req, res) => {
  res.json(BackupRestore.list());
});

// POST /api/admin/backups — create backup
app.post('/api/admin/backups', auth, async (req, res) => {
  try {
    const result = await BackupRestore.create(req.body.label);
    logAudit(req.admin.id, 'backup_create', `Created backup: ${result.name}`);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Backup failed', message: e.message });
  }
});

// DELETE /api/admin/backups/:name — delete backup
app.delete('/api/admin/backups/:name', auth, (req, res) => {
  const backupPath = path.join(BackupRestore._backupDir, req.params.name);
  if (!fs.existsSync(backupPath)) {
    return res.status(404).json({ error: 'Backup not found' });
  }
  fs.rmSync(backupPath, { recursive: true });
  logAudit(req.admin.id, 'backup_delete', `Deleted backup: ${req.params.name}`);
  res.json({ message: 'Backup deleted' });
});

// POST /api/admin/backups/:name/restore — restore database
app.post('/api/admin/backups/:name/restore', auth, async (req, res) => {
  try {
    const result = await BackupRestore.restoreDatabase(req.params.name, req.admin.id);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: 'Restore failed', message: e.message });
  }
});

// ══════════════════════════════════════════════════════════════
//  SECTION 13 — SERVICE DISCOVERY HELPERS
// ══════════════════════════════════════════════════════════════

const ServiceDiscovery = {
  // Self-register this instance
  register(serviceName, port, metadata = {}) {
    const record = {
      name: serviceName,
      host: process.env.HOSTNAME || `worker-${infraState.workerId || 0}`,
      port,
      pid: process.pid,
      startedAt: infraState.startedAt,
      uptime: infraState.uptime,
      ...metadata,
    };
    // Store in Redis if available, otherwise in-memory
    if (typeof Cache !== 'undefined') {
      Cache.set(`service:${serviceName}:${process.pid}`, record, ttlSec = 60);
    }
    return record;
  },

  // Discover registered services
  discover(serviceName) {
    const results = [];
    if (typeof Cache !== 'undefined') {
      for (const [key, entry] of Cache._store) {
        if (key.startsWith(`service:${serviceName}:`)) {
          results.push(entry.value);
        }
      }
    }
    return results;
  },

  // Generate a simple service manifest
  getManifest() {
    return {
      name: 'bookme-api',
      version: '2.0.0',
      pid: process.pid,
      uptime: infraState.uptime,
      startedAt: infraState.startedAt,
      nodeVersion: process.version,
      platform: `${process.platform} ${process.arch}`,
      features: FeatureFlags.all(),
      endpoints: [
        { path: '/api/health',     method: 'GET',  public: true },
        { path: '/api/health/live', method: 'GET', public: true },
        { path: '/api/health/ready', method: 'GET', public: true },
        { path: '/api/health/detailed', method: 'GET', public: false },
        { path: '/metrics',       method: 'GET',  public: true },
        { path: '/api/setup',     method: 'POST', public: true },
        { path: '/api/auth/login', method: 'POST', public: true },
        { path: '/api/admin/maintenance', method: 'PUT', public: false },
        { path: '/api/admin/feature-flags', method: 'GET', public: false },
        { path: '/api/admin/backups', method: 'GET', public: false },
      ],
      websockets: ['/ws'],
    };
  },
};

// GET /api/service/discovery — service manifest (public)
app.get('/api/service/discovery', (req, res) => {
  res.json(ServiceDiscovery.getManifest());
});

// Register this instance
try { ServiceDiscovery.register('bookme-api', parseInt(process.env.PORT || '3001')); } catch (_) {}

// ══════════════════════════════════════════════════════════════
//  SECTION 14 — CONNECTION POOL MONITORING
// ══════════════════════════════════════════════════════════════

// SQLite via better-sqlite3 doesn't use a traditional connection pool,
// but we can track statement cache performance.
const PoolMonitor = {
  _queries:    [],
  _slowQueries: [],
  _maxEntries: 1000,

  record(query, durationMs, error) {
    const entry = {
      query: query.replace(/\s+/g, ' ').trim(),
      durationMs: Math.round(durationMs * 100) / 100,
      timestamp: Date.now(),
      error: error ? error.message : null,
    };

    this._queries.push(entry);
    if (this._queries.length > this._maxEntries) {
      this._queries.shift();
    }

    // Track slow queries (>1s)
    if (durationMs > 1000) {
      this._slowQueries.push(entry);
      if (this._slowQueries.length > 100) this._slowQueries.shift();
    }
  },

  getStats() {
    if (this._queries.length === 0) {
      return { total: 0, avgMs: 0, p95Ms: 0, p99Ms: 0, slowCount: 0 };
    }
    const durations = this._queries.map(q => q.durationMs).sort((a, b) => a - b);
    const total = durations.length;
    const avg   = durations.reduce((s, d) => s + d, 0) / total;
    const p95   = durations[Math.floor(total * 0.95)];
    const p99   = durations[Math.floor(total * 0.99)];

    return {
      total,
      avgMs:   Math.round(avg * 100) / 100,
      p95Ms:   Math.round(p95 * 100) / 100,
      p99Ms:   Math.round(p99 * 100) / 100,
      slowCount: this._slowQueries.length,
      recentSlow: this._slowQueries.slice(-5),
    };
  },

  reset() {
    this._queries = [];
    this._slowQueries = [];
  },
};

// GET /api/admin/query-stats — database query performance
app.get('/api/admin/query-stats', auth, (req, res) => {
  res.json(PoolMonitor.getStats());
});

// ══════════════════════════════════════════════════════════════
//  SECTION 15 — STARTUP LOGGING
// ══════════════════════════════════════════════════════════════

function logStartup() {
  const uptime = Math.floor((Date.now() - INFRA_START_TIME) / 1000);
  infraState.uptime = uptime;

  console.log('');
  console.log('  ╔══════════════════════════════════════════════════╗');
  console.log('  ║          BookMe-Landing API v2.0 Started         ║');
  console.log('  ╠══════════════════════════════════════════════════╣');
  console.log(`  ║  PID:          ${String(process.pid).padEnd(28)}║`);
  console.log(`  ║  Node:         ${String(process.version).padEnd(28)}║`);
  console.log(`  ║  Platform:     ${String(process.platform + ' ' + process.arch).padEnd(28)}║`);
  console.log(`  ║  Env:          ${String(process.env.NODE_ENV || 'development').padEnd(28)}║`);
  console.log(`  ║  Port:         ${String(process.env.PORT || '3001').padEnd(28)}║`);
  console.log(`  ║  Cluster:      ${String(infraState.clusterMode ? 'Yes (worker ' + infraState.workerId + ')' : 'No (single)').padEnd(28)}║`);
  console.log(`  ║  Maintenance:  ${String(infraState.maintenance).padEnd(28)}║`);
  console.log(`  ║  Read-Only:    ${String(infraState.readOnly).padEnd(28)}║`);
  console.log(`  ║  Uptime:       ${String(uptime + 's').padEnd(28)}║`);
  console.log(`  ║  Migrations:   ${String([...Migrations._applied].length + ' applied').padEnd(28)}║`);
  console.log(`  ║  Flags:        ${String(Object.keys(infraState.featureFlags).length + ' registered').padEnd(28)}║`);
  console.log(`  ║  WS Clients:   ${String(wsClients.size).padEnd(28)}║`);
  console.log('  ╚══════════════════════════════════════════════════╝');
  console.log('');
}

// Log startup info (call after server is listening)
if (typeof onServerListen === 'function') {
  const originalOnListen = onServerListen;
  onServerListen = () => { logStartup(); originalOnListen(); };
} else {
  // If server.listen callback exists, wrap it
  const origListen = server.listen.bind(server);
  server.listen = function (...args) {
    const originalCallback = args[0];
    args[0] = function (...listenArgs) {
      logStartup();
      if (typeof originalCallback === 'function') originalCallback(...listenArgs);
    };
    return origListen(...args);
  };
}

// ══════════════════════════════════════════════════════════════
//  SECTION 16 — PERIODIC TASKS
// ══════════════════════════════════════════════════════════════

// ── Periodic backup (every 6 hours) ──────────────────────────
setInterval(async () => {
  try {
    const result = await BackupRestore.create('auto');
    console.log(`[Backup] Auto-backup complete: ${result.name}`);
  } catch (e) {
    console.error('[Backup] Auto-backup failed:', e.message);
  }
}, 6 * 60 * 60 * 1000);

// ── Metrics update interval ──────────────────────────────────
setInterval(updatePrometheusMetrics, 15000);

// ══════════════════════════════════════════════════════════════
//  EXPORT FOR EXTERNAL USE
// ══════════════════════════════════════════════════════════════

module.exports = {
  infraState,
  FeatureFlags,
  Migrations,
  MemoryMonitor,
  PoolMonitor: PoolMonitor,
  BackupRestore,
  ServiceDiscovery,
  ClusterMode,
  gracefulShutdown,
  logStartup,
};
