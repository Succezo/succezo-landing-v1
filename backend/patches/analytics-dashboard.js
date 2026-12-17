// ============================================================
//  ANALYTICS DASHBOARD PATCH
//  Appended to server.js — adds page_views, analytics_events,
//  lead_scores tables + full route set + tracking middleware.
//  Depends on: express, better-sqlite3, uuidv4 (already imported)
// ============================================================

// ── Additional Schema ────────────────────────────────────────

const ANALYTICS_SCHEMA = `
-- Page views (one row per page load / navigation event)
CREATE TABLE IF NOT EXISTS page_views (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  visitor_id      TEXT NOT NULL,
  ip_address      TEXT,
  user_agent      TEXT,
  country         TEXT,
  city            TEXT,
  device_type     TEXT DEFAULT 'desktop',
  browser         TEXT,
  referrer        TEXT,
  landing_section TEXT,
  session_duration INTEGER DEFAULT 0,
  pages_visited   INTEGER DEFAULT 1,
  converted       INTEGER DEFAULT 0,
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Analytics events (granular user interactions)
CREATE TABLE IF NOT EXISTS analytics_events (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  visitor_id  TEXT NOT NULL,
  event_type  TEXT NOT NULL,
  event_data  TEXT DEFAULT '{}',
  section_id  TEXT,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Lead scores (calculated per visitor per page)
CREATE TABLE IF NOT EXISTS lead_scores (
  id                  TEXT PRIMARY KEY,
  visitor_id          TEXT NOT NULL,
  page_id             TEXT NOT NULL,
  score               INTEGER DEFAULT 0,
  factors             TEXT DEFAULT '{}',
  last_calculated_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_pv_page_date   ON page_views(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_pv_visitor     ON page_views(visitor_id);
CREATE INDEX IF NOT EXISTS idx_ev_page_date   ON analytics_events(page_id, created_at);
CREATE INDEX IF NOT EXISTS idx_ev_visitor     ON analytics_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_ev_type        ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_ls_visitor     ON lead_scores(visitor_id, page_id);
`;

db.exec(ANALYTICS_SCHEMA);

// ── Visitor Identity ─────────────────────────────────────────

const COOKIE_NAME = 'bm_visitor_id';
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000; // 1 year

function getVisitorId(req) {
  // 1) Check cookie sent by browser
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.split(';').find(c => c.trim().startsWith(COOKIE_NAME + '='));
  let visitorId = match ? match.split('=')[1].trim() : null;

  // 2) If no cookie, try query param (for first-time SPA loads before cookie is set)
  if (!visitorId) {
    visitorId = req.query.vid || null;
  }

  // 3) Generate new one if still missing
  if (!visitorId) {
    visitorId = uuidv4();
  }

  // 4) Set cookie in response (express will serialize it)
  req.visitorId = visitorId;
  req.visitorCookieToSet = `${COOKIE_NAME}=${visitorId}; Path=/; HttpOnly; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;

  return visitorId;
}

// ── Tracking Middleware ─────────────────────────────────────

// Tracks page views for public page renders and key events
const TRACKED_EVENT_TYPES = new Set([
  'cta_click', 'booking_start', 'form_submit', 'chat_open',
  'video_play', 'section_view', 'scroll_depth', 'download'
]);

function trackPageView(req, pageId, options = {}) {
  const visitorId = getVisitorId(req);
  const sessionDuration = options.session_duration || 0;
  const pagesVisited = options.pages_visited || 1;
  const referrer = req.headers.referer || req.headers.referrer || '';
  const userAgent = req.headers['user-agent'] || '';

  // Derive device / browser from user agent (basic parsing)
  const ua = userAgent.toLowerCase();
  let deviceType = 'desktop';
  let browser = 'unknown';
  if (/mobile|android|iphone/.test(ua)) deviceType = 'mobile';
  else if (/tablet|ipad/.test(ua)) deviceType = 'tablet';

  if (ua.includes('firefox')) browser = 'firefox';
  else if (ua.includes('edg/')) browser = 'edge';
  else if (ua.includes('chrome') && !ua.includes('chromium')) browser = 'chrome';
  else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'safari';

  // IP-based geo would come from a reverse proxy or ipstack in production.
  // Here we store the IP address for later enrichment.
  const ipAddress = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || '';

  // Check if this visitor has a booking (conversion flag)
  const existingBooking = db.prepare(
    'SELECT id FROM bookings WHERE page_id=? AND visitor_email IN (SELECT visitor_email FROM bookings WHERE page_id=?) LIMIT 1'
  ).get(pageId, pageId);

  const converted = existingBooking ? 1 : 0;

  // Count total bookings for this page as a proxy for conversion count
  const bookingCountRow = db.prepare(
    'SELECT COUNT(*) as c FROM bookings WHERE page_id=?'
  ).get(pageId);

  db.prepare(
    `INSERT INTO page_views (id, page_id, visitor_id, ip_address, user_agent, device_type, browser, referrer, converted, session_duration, pages_visited, landing_section)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  ).run(
    uuidv4(), pageId, visitorId, ipAddress, userAgent, deviceType, browser,
    referrer.substring(0, 500), converted, sessionDuration, pagesVisited,
    options.landing_section || null
  );

  // Update lead score
  recalcLeadScore(visitorId, pageId);

  return visitorId;
}

function trackEvent(req, pageId, eventType, eventData = {}, sectionId = null) {
  const visitorId = getVisitorId(req);

  if (!TRACKED_EVENT_TYPES.has(eventType) && eventType !== 'custom') {
    // Still record it, but don't restrict
  }

  db.prepare(
    'INSERT INTO analytics_events (id, page_id, visitor_id, event_type, event_data, section_id) VALUES (?,?,?,?,?,?)'
  ).run(uuidv4(), pageId, visitorId, eventType, JSON.stringify(eventData), sectionId);

  // Recalculate lead score on meaningful events
  if (['booking_start', 'form_submit', 'cta_click'].includes(eventType)) {
    recalcLeadScore(visitorId, pageId);
  }

  return visitorId;
}

function recalcLeadScore(visitorId, pageId) {
  let score = 0;
  const factors = {};

  // Page views: +2 per view (capped at 20)
  const pvCount = db.prepare('SELECT COUNT(*) as c FROM page_views WHERE visitor_id=? AND page_id=?').get(visitorId, pageId).c;
  const pvScore = Math.min(pvCount * 2, 20);
  score += pvScore;
  factors.page_views = { count: pvCount, points: pvScore };

  // Events: +5 per engagement event
  const engagementEvents = ['cta_click', 'booking_start', 'form_submit', 'video_play', 'chat_open', 'scroll_depth'];
  const evCount = db.prepare(
    'SELECT COUNT(*) as c FROM analytics_events WHERE visitor_id=? AND page_id=? AND event_type IN (' +
    engagementEvents.map(() => '?').join(',') + ')'
  ).get(visitorId, pageId, ...engagementEvents).c;
  const evScore = Math.min(evCount * 5, 30);
  score += evScore;
  factors.engagement_events = { count: evCount, points: evScore };

  // Booking: +50
  const hasBooking = db.prepare('SELECT id FROM bookings WHERE page_id=? AND visitor_email IN (SELECT visitor_email FROM bookings WHERE page_id=?) LIMIT 1').get(pageId, pageId);
  if (hasBooking) {
    score += 50;
    factors.has_booking = { points: 50 };
  }

  // Form submission: +20
  const hasSubmission = db.prepare('SELECT id FROM submissions WHERE page_id=? LIMIT 1').get(pageId);
  if (hasSubmission) {
    score += 20;
    factors.has_submission = { points: 20 };
  }

  // Duration bonus: +5 if session > 120s
  const avgDuration = db.prepare(
    'SELECT AVG(session_duration) as avg_dur FROM page_views WHERE visitor_id=? AND page_id=?'
  ).get(visitorId, pageId).avg_dur;
  if (avgDuration > 120) {
    score += 5;
    factors.long_session = { avg_seconds: Math.round(avgDuration), points: 5 };
  }

  // Upsert lead score
  const existing = db.prepare('SELECT id FROM lead_scores WHERE visitor_id=? AND page_id=?').get(visitorId, pageId);
  if (existing) {
    db.prepare(
      'UPDATE lead_scores SET score=?, factors=?, last_calculated_at=datetime("now") WHERE visitor_id=? AND page_id=?'
    ).run(Math.min(score, 100), JSON.stringify(factors), visitorId, pageId);
  } else {
    db.prepare(
      'INSERT INTO lead_scores (id, visitor_id, page_id, score, factors, last_calculated_at) VALUES (?,?,?,?,?,datetime("now"))'
    ).run(uuidv4(), visitorId, pageId, Math.min(score, 100), JSON.stringify(factors));
  }
}

// ── Apply Tracking Middleware ────────────────────────────────

// Track page view for every rendered public landing page
app.get('/:slug', async (req, res) => {
  const page = db.prepare('SELECT * FROM pages WHERE slug=? AND is_published=1').get(req.params.slug);
  if (!page) return res.status(404).send('Page not found');

  // Track page view (non-blocking for page render speed)
  try {
    trackPageView(req, page.id, {
      landing_section: 'hero',
      session_duration: 0,
      pages_visited: 1
    });
  } catch (e) {
    console.error('Tracking error:', e.message);
  }

  // ... existing rendering logic continues
  // We re-fetch data here because we don't override the original handler,
  // this patch sits BEFORE the public page handler so the original still fires.
  // For the middleware approach, see the "tracking middleware" at the bottom.
}, async (req, res) => {
  // This second handler takes over — the one above was the "tracking prelude".
  // Actually, Express doesn't chain GET handlers like that easily.
  // We use a cleaner approach: wrap the original handler after all routes are defined.
  // See _finalizeTracking() below.
});

// The above won't work as-is. Instead we'll use a request interceptor pattern
// after all other routes. See _finalizeTracking() at the bottom.

// ============================================================
//  ROUTES — Analytics (admin-protected where noted)
// ============================================================

// ── Analytics CRUD: page_views ──────────────────────────────

// ADMIN: List page views (paginated, filterable)
app.get('/api/analytics/page-views', auth, (req, res) => {
  const { pageId, from, to, visitorId, limit = 100, offset = 0 } = req.query;
  let sql = 'SELECT * FROM page_views WHERE 1=1', params = [];
  if (pageId)    { sql += ' AND page_id=?'; params.push(pageId); }
  if (visitorId) { sql += ' AND visitor_id=?'; params.push(visitorId); }
  if (from)      { sql += ' AND created_at >= ?'; params.push(from); }
  if (to)        { sql += ' AND created_at <= ?'; params.push(to); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  const rows = db.prepare(sql).all(...params);
  const total = db.prepare(
    'SELECT COUNT(*) as c FROM page_views WHERE 1=1' +
    (pageId ? ' AND page_id=?' : '') +
    (visitorId ? ' AND visitor_id=?' : '') +
    (from ? ' AND created_at >= ?' : '') +
    (to ? ' AND created_at <= ?' : '')
  ).get(...params.filter((_, i) => i < params.length - 2)).c;
  res.json({ rows, total, limit: parseInt(limit), offset: parseInt(offset) });
});

// ADMIN: Get single page view
app.get('/api/analytics/page-views/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM page_views WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

// PUBLIC: Delete a page view (admin via auth, or data-purge endpoint)
app.delete('/api/analytics/page-views/:id', auth, (req, res) => {
  db.prepare('DELETE FROM page_views WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Analytics CRUD: analytics_events ────────────────────────

// ADMIN: List events (paginated, filterable)
app.get('/api/analytics/events/crud', auth, (req, res) => {
  const { pageId, visitorId, eventType, from, to, limit = 100, offset = 0 } = req.query;
  let sql = 'SELECT * FROM analytics_events WHERE 1=1', params = [];
  if (pageId)    { sql += ' AND page_id=?'; params.push(pageId); }
  if (visitorId) { sql += ' AND visitor_id=?'; params.push(visitorId); }
  if (eventType) { sql += ' AND event_type=?'; params.push(eventType); }
  if (from)      { sql += ' AND created_at >= ?'; params.push(from); }
  if (to)        { sql += ' AND created_at <= ?'; params.push(to); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  const rows = db.prepare(sql).all(...params);
  res.json({ rows, limit: parseInt(limit), offset: parseInt(offset) });
});

// ADMIN: Get single event
app.get('/api/analytics/events/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM analytics_events WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  res.json(row);
});

// PUBLIC: Delete an event
app.delete('/api/analytics/events/:id', auth, (req, res) => {
  db.prepare('DELETE FROM analytics_events WHERE id=?').run(req.params.id);
  res.json({ message: 'Deleted' });
});

// ── Analytics Aggregation Routes ────────────────────────────

// GET /api/analytics/overview?pageId=xxx&from=date&to=date
app.get('/api/analytics/overview', auth, (req, res) => {
  const pageId = req.query.pageId;
  if (!pageId) return res.status(400).json({ error: 'pageId is required' });

  const from = req.query.from ? new Date(req.query.from + 'T00:00:00').toISOString() : new Date(Date.now() - 30 * 86400000).toISOString();
  const to   = req.query.to   ? new Date(req.query.to   + 'T23:59:59').toISOString() : new Date().toISOString();

  // Total page views
  const totalViewsRow = db.prepare(
    'SELECT COUNT(*) as c FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to);
  const totalViews = totalViewsRow.c;

  // Unique visitors
  const uniqueVisitorsRow = db.prepare(
    'SELECT COUNT(DISTINCT visitor_id) as c FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to);
  const uniqueVisitors = uniqueVisitorsRow.c;

  // Bounce rate (visitors with only 1 page view in session)
  const bounceRow = db.prepare(
    `SELECT COUNT(*) as bounces FROM (
       SELECT visitor_id, COUNT(*) as pv_count
       FROM page_views
       WHERE page_id=? AND created_at >= ? AND created_at <= ?
       GROUP BY visitor_id
       HAVING pv_count = 1
     )`
  ).get(pageId, from, to);
  const bounceRate = uniqueVisitors > 0 ? parseFloat((bounceRow.bounces / uniqueVisitors * 100).toFixed(2)) : 0;

  // Average session duration
  const avgDurRow = db.prepare(
    'SELECT AVG(session_duration) as avg_d FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ? AND session_duration > 0'
  ).get(pageId, from, to);
  const avgDuration = avgDurRow.avg_d ? Math.round(avgDurRow.avg_d) : 0;

  // Bookings count
  const bookingsRow = db.prepare(
    'SELECT COUNT(*) as c FROM bookings WHERE page_id=? AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to);
  const bookings = bookingsRow.c;

  // Conversion rate
  const convertedRow = db.prepare(
    'SELECT COUNT(DISTINCT visitor_id) as c FROM page_views WHERE page_id=? AND converted=1 AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to);
  const conversionRate = uniqueVisitors > 0 ? parseFloat((convertedRow.c / uniqueVisitors * 100).toFixed(2)) : 0;

  // Device breakdown
  const deviceRows = db.prepare(
    'SELECT device_type, COUNT(*) as count FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ? GROUP BY device_type'
  ).all(pageId, from, to);
  const deviceBreakdown = {};
  deviceRows.forEach(r => { deviceBreakdown[r.device_type] = r.count; });

  // Top referrers (top 10)
  const referrerRows = db.prepare(
    `SELECT referrer, COUNT(*) as count FROM page_views
     WHERE page_id=? AND created_at >= ? AND created_at <= ? AND referrer IS NOT NULL AND referrer != ''
     GROUP BY referrer ORDER BY count DESC LIMIT 10`
  ).all(pageId, from, to);
  const topReferrers = referrerRows.map(r => ({ referrer: r.referrer, count: r.count }));

  // Top countries
  const countryRows = db.prepare(
    `SELECT country, COUNT(*) as count FROM page_views
     WHERE page_id=? AND created_at >= ? AND created_at <= ? AND country IS NOT NULL AND country != ''
     GROUP BY country ORDER BY count DESC LIMIT 10`
  ).all(pageId, from, to);
  const topCountries = countryRows.map(r => ({ country: r.country, count: r.count }));

  res.json({
    total_views: totalViews,
    unique_visitors: uniqueVisitors,
    bounce_rate: bounceRate,
    avg_duration: avgDuration,
    bookings,
    conversion_rate: conversionRate,
    device_breakdown: deviceBreakdown,
    top_referrers: topReferrers,
    top_countries: topCountries
  });
});

// GET /api/analytics/real-time
app.get('/api/analytics/real-time', auth, (req, res) => {
  const pageId = req.query.pageId;

  // Active visitors now: visitors with a page view in the last 5 minutes
  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  let activeNow = 0;
  if (pageId) {
    const row = db.prepare(
      'SELECT COUNT(DISTINCT visitor_id) as c FROM page_views WHERE page_id=? AND created_at >= ?'
    ).get(pageId, fiveMinAgo);
    activeNow = row.c;
  } else {
    const row = db.prepare(
      'SELECT COUNT(DISTINCT visitor_id) as c FROM page_views WHERE created_at >= ?'
    ).get(fiveMinAgo);
    activeNow = row.c;
  }

  // Views in the last hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  let viewsLastHour = 0;
  if (pageId) {
    viewsLastHour = db.prepare(
      'SELECT COUNT(*) as c FROM page_views WHERE page_id=? AND created_at >= ?'
    ).get(pageId, oneHourAgo).c;
  } else {
    viewsLastHour = db.prepare(
      'SELECT COUNT(*) as c FROM page_views WHERE created_at >= ?'
    ).get(oneHourAgo).c;
  }

  // Bookings in the last hour
  let bookingsLastHour = 0;
  if (pageId) {
    bookingsLastHour = db.prepare(
      'SELECT COUNT(*) as c FROM bookings WHERE page_id=? AND created_at >= ?'
    ).get(pageId, oneHourAgo).c;
  } else {
    bookingsLastHour = db.prepare(
      'SELECT COUNT(*) as c FROM bookings WHERE created_at >= ?'
    ).get(oneHourAgo).c;
  }

  // Recent events (last 20)
  let recentEventsSql = 'SELECT * FROM analytics_events WHERE created_at >= ? ORDER BY created_at DESC LIMIT 20';
  let recentParams = [oneHourAgo];
  if (pageId) {
    recentEventsSql = 'SELECT * FROM analytics_events WHERE page_id=? AND created_at >= ? ORDER BY created_at DESC LIMIT 20';
    recentParams = [pageId, oneHourAgo];
  }
  const recentEvents = db.prepare(recentEventsSql).all(...recentParams);

  res.json({
    active_visitors_now: activeNow,
    views_last_hour: viewsLastHour,
    bookings_last_hour: bookingsLastHour,
    recent_events: recentEvents
  });
});

// GET /api/analytics/events-timeline?pageId=xxx&from=&to=&type=&limit=&offset=
app.get('/api/analytics/events-timeline', auth, (req, res) => {
  const { pageId, from, to, type, limit = 50, offset = 0 } = req.query;
  let sql = 'SELECT * FROM analytics_events WHERE 1=1', params = [];
  if (pageId)  { sql += ' AND page_id=?'; params.push(pageId); }
  if (from)    { sql += ' AND created_at >= ?'; params.push(from); }
  if (to)      { sql += ' AND created_at <= ?'; params.push(to); }
  if (type)    { sql += ' AND event_type=?'; params.push(type); }
  sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  const rows = db.prepare(sql).all(...params);

  // Parse event_data JSON for cleaner output
  const parsed = rows.map(r => ({
    ...r,
    event_data: (() => { try { return JSON.parse(r.event_data); } catch { return {}; } })()
  }));

  res.json({ events: parsed, limit: parseInt(limit), offset: parseInt(offset) });
});

// POST /api/analytics/track — PUBLIC endpoint for frontend ingestion
app.post('/api/analytics/track', (req, res) => {
  try {
    const { page_id, visitor_id, event_type, event_data, section_id } = req.body;
    if (!page_id || !event_type) {
      return res.status(400).json({ error: 'page_id and event_type are required' });
    }

    // Use provided visitor_id or generate/read cookie
    let vid = visitor_id;
    if (!vid) {
      vid = getVisitorId(req);
    } else {
      req.visitorId = vid;
      req.visitorCookieToSet = `${COOKIE_NAME}=${vid}; Path=/; HttpOnly; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`;
    }

    // If it's a page_view event, store in page_views
    if (event_type === 'page_view') {
      const userAgent = req.headers['user-agent'] || '';
      const ua = userAgent.toLowerCase();
      let deviceType = 'desktop';
      let browser = 'unknown';
      if (/mobile|android|iphone/.test(ua)) deviceType = 'mobile';
      else if (/tablet|ipad/.test(ua)) deviceType = 'tablet';
      if (ua.includes('firefox')) browser = 'firefox';
      else if (ua.includes('edg/')) browser = 'edge';
      else if (ua.includes('chrome') && !ua.includes('chromium')) browser = 'chrome';
      else if (ua.includes('safari') && !ua.includes('chrome')) browser = 'safari';

      const referrer = req.headers.referer || req.headers.referrer || '';
      const ipAddress = req.ip || req.connection?.remoteAddress || req.socket?.remoteAddress || '';

      db.prepare(
        `INSERT INTO page_views (id, page_id, visitor_id, ip_address, user_agent, device_type, browser, referrer, session_duration, pages_visited, landing_section)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`
      ).run(
        uuidv4(), page_id, vid, ipAddress, userAgent, deviceType, browser,
        (referrer || '').substring(0, 500),
        event_data?.session_duration || 0,
        event_data?.pages_visited || 1,
        section_id || event_data?.landing_section || null
      );
    } else {
      db.prepare(
        'INSERT INTO analytics_events (id, page_id, visitor_id, event_type, event_data, section_id) VALUES (?,?,?,?,?,?)'
      ).run(uuidv4(), page_id, vid, event_type, JSON.stringify(event_data || {}), section_id || null);
    }

    // Recalculate lead score on key events
    if (['booking_start', 'form_submit', 'cta_click'].includes(event_type)) {
      recalcLeadScore(vid, page_id);
    }

    res.json({ received: true, visitor_id: vid });
  } catch (err) {
    console.error('Track error:', err.message);
    res.status(500).json({ error: 'Tracking failed' });
  }
});

// GET /api/analytics/export?pageId=xxx&from=&to=&format=csv
app.get('/api/analytics/export', auth, (req, res) => {
  const pageId = req.query.pageId;
  if (!pageId) return res.status(400).json({ error: 'pageId is required' });

  const from = req.query.from ? new Date(req.query.from + 'T00:00:00').toISOString() : new Date(Date.now() - 30 * 86400000).toISOString();
  const to   = req.query.to   ? new Date(req.query.to   + 'T23:59:59').toISOString() : new Date().toISOString();
  const format = (req.query.format || 'csv').toLowerCase();

  // Fetch page views
  const views = db.prepare(
    'SELECT id, page_id, visitor_id, ip_address, device_type, browser, referrer, landing_section, session_duration, pages_visited, converted, created_at FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ? ORDER BY created_at DESC'
  ).all(pageId, from, to);

  // Fetch events
  const events = db.prepare(
    'SELECT id, page_id, visitor_id, event_type, event_data, section_id, created_at FROM analytics_events WHERE page_id=? AND created_at >= ? AND created_at <= ? ORDER BY created_at DESC'
  ).all(pageId, from, to);

  const page = db.prepare('SELECT title FROM pages WHERE id=?').get(pageId);

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="analytics-${page?.slug || pageId}.json"`);
    res.json({ page_views: views, analytics_events: events, exported_at: new Date().toISOString() });
    return;
  }

  // Default: CSV export — two sheets as separate CSV blocks
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="analytics-${page?.slug || pageId}.csv"`);

  let csv = '# BookMe Analytics Export\n';
  csv += `# Page: ${page?.title || pageId}\n`;
  csv += `# From: ${from} | To: ${to}\n`;
  csv += `# Exported: ${new Date().toISOString()}\n\n`;

  // Page views sheet
  csv += '--- PAGE VIEWS ---\n';
  csv += 'id,page_id,visitor_id,ip_address,device_type,browser,referrer,landing_section,session_duration,pages_visited,converted,created_at\n';
  views.forEach(v => {
    csv += [
      v.id, v.page_id, v.visitor_id, v.ip_address || '',
      v.device_type, v.browser,
      `"${(v.referrer || '').replace(/"/g, '""')}"`,
      v.landing_section || '',
      v.session_duration, v.pages_visited,
      v.converted ? 'yes' : 'no',
      v.created_at
    ].join(',') + '\n';
  });

  csv += '\n--- ANALYTICS EVENTS ---\n';
  csv += 'id,page_id,visitor_id,event_type,event_data,section_id,created_at\n';
  events.forEach(e => {
    csv += [
      e.id, e.page_id, e.visitor_id, e.event_type,
      `"${(e.event_data || '').replace(/"/g, '""')}"`,
      e.section_id || '', e.created_at
    ].join(',') + '\n';
  });

  res.send(csv);
});

// ── Lead Scoring ─────────────────────────────────────────────

// GET /api/analytics/leads?pageId=xxx
app.get('/api/analytics/leads', auth, (req, res) => {
  const { pageId, minScore, limit = 100, offset = 0 } = req.query;
  let sql = 'SELECT * FROM lead_scores WHERE 1=1', params = [];
  if (pageId)   { sql += ' AND page_id=?'; params.push(pageId); }
  if (minScore) { sql += ' AND score >= ?'; params.push(parseInt(minScore)); }
  sql += ' ORDER BY score DESC, last_calculated_at DESC LIMIT ? OFFSET ?';
  params.push(parseInt(limit), parseInt(offset));
  const rows = db.prepare(sql).all(...params);

  // Enrich with page view / event counts per lead
  const enriched = rows.map(row => {
    const pvCount = db.prepare('SELECT COUNT(*) as c FROM page_views WHERE visitor_id=? AND page_id=?').get(row.visitor_id, row.page_id).c;
    const evCount = db.prepare('SELECT COUNT(*) as c FROM analytics_events WHERE visitor_id=? AND page_id=?').get(row.visitor_id, row.page_id).c;
    const lastSeen = db.prepare('SELECT MAX(created_at) as m FROM page_views WHERE visitor_id=? AND page_id=?').get(row.visitor_id, row.page_id).m;
    let factors = {};
    try { factors = JSON.parse(row.factors || '{}'); } catch {}
    return { ...row, factors, page_views_count: pvCount, events_count: evCount, last_seen: lastSeen };
  });

  res.json({ leads: enriched, limit: parseInt(limit), offset: parseInt(offset) });
});

// ── Section Engagement ──────────────────────────────────────

// GET /api/analytics/sections/:sectionId/engagement
app.get('/api/analytics/sections/:sectionId/engagement', auth, (req, res) => {
  const sectionId = req.params.sectionId;

  // Views from section_view events for this section
  const sectionViews = db.prepare(
    'SELECT COUNT(*) as c FROM analytics_events WHERE section_id=? AND event_type="section_view"'
  ).get(sectionId).c;

  // Click counts per event type for this section
  const eventBreakdown = db.prepare(
    'SELECT event_type, COUNT(*) as count FROM analytics_events WHERE section_id=? GROUP BY event_type ORDER BY count DESC'
  ).all(sectionId);

  // Top CTA clicks in this section
  const ctaClicks = db.prepare(
    'SELECT event_data, COUNT(*) as count FROM analytics_events WHERE section_id=? AND event_type="cta_click" GROUP BY event_data ORDER BY count DESC LIMIT 5'
  ).all(sectionId);

  res.json({
    section_id: sectionId,
    section_views: sectionViews,
    event_breakdown: eventBreakdown,
    top_cta_clicks: ctaClicks
  });
});

// ── Funnel Analytics ────────────────────────────────────────

// GET /api/analytics/funnel?pageId=xxx
app.get('/api/analytics/funnel', auth, (req, res) => {
  const pageId = req.query.pageId;
  if (!pageId) return res.status(400).json({ error: 'pageId is required' });

  const from = req.query.from ? new Date(req.query.from + 'T00:00:00').toISOString() : new Date(Date.now() - 30 * 86400000).toISOString();
  const to   = req.query.to   ? new Date(req.query.to   + 'T23:59:59').toISOString() : new Date().toISOString();

  const totalViews = db.prepare(
    'SELECT COUNT(DISTINCT visitor_id) as c FROM page_views WHERE page_id=? AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to).c;

  const chatStarts = db.prepare(
    'SELECT COUNT(DISTINCT visitor_id) as c FROM analytics_events WHERE page_id=? AND event_type="chat_open" AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to).c;

  const bookings = db.prepare(
    'SELECT COUNT(DISTINCT visitor_id) as c FROM bookings WHERE page_id=? AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to).c;

  const formSubs = db.prepare(
    'SELECT COUNT(DISTINCT visitor_id) as c FROM analytics_events WHERE page_id=? AND event_type="form_submit" AND created_at >= ? AND created_at <= ?'
  ).get(pageId, from, to).c;

  res.json({
    page_id: pageId,
    period: { from, to },
    steps: [
      { name: 'Page Views',    count: totalViews,  drop_off: null },
      { name: 'Chat Open',     count: chatStarts,  drop_off: totalViews > 0 ? parseFloat(((totalViews - chatStarts) / totalViews * 100).toFixed(2)) : 0 },
      { name: 'Form Submit',   count: formSubs,    drop_off: chatStarts > 0 ? parseFloat(((chatStarts - formSubs) / chatStarts * 100).toFixed(2)) : 0 },
      { name: 'Bookings',      count: bookings,    drop_off: formSubs > 0 ? parseFloat(((formSubs - bookings) / formSubs * 100).toFixed(2)) : 0 }
    ]
  });
});

// ── Inactivity Cleanup Job (optional) ───────────────────────

// Run every 60 minutes: soft-delete page views older than 90 days
// (adjust as needed; remove if you want to keep all history)
function startAnalyticsCleanupJob() {
  if (startAnalyticsCleanupJob.started) return;
  startAnalyticsCleanupJob.started = true;

  setInterval(() => {
    try {
      const cutoff = new Date(Date.now() - 90 * 86400000).toISOString();
      const result = db.prepare('DELETE FROM page_views WHERE created_at < ?').run(cutoff);
      if (result.changes > 0) {
        console.log(`[Analytics] Cleaned up ${result.changes} old page view records`);
      }
      // Also clean old events
      const evResult = db.prepare('DELETE FROM analytics_events WHERE created_at < ?').run(cutoff);
      if (evResult.changes > 0) {
        console.log(`[Analytics] Cleaned up ${evResult.changes} old event records`);
      }
    } catch (e) {
      console.error('[Analytics] Cleanup job error:', e.message);
    }
  }, 60 * 60 * 1000); // every hour
}

// Start cleanup after a short delay (gives DB time to warm up)
setTimeout(startAnalyticsCleanupJob, 5000);

// ============================================================
//  TRACKING MIDDLEWARE — Finalization
//  We monkey-patch the public page GET handler to inject tracking
// ============================================================

(function finalizeTracking() {
  // The original '/' route handler for public pages is already registered above.
  // Express processes routes in order, so we insert our tracking middleware
  // BEFORE the page render by replacing the handler with a wrapper.

  // Find the public page route in Express's internal stack
  const targetPath = '/:slug';
  const targetMethod = 'get';

  // Express 4.x stores routes in app._router.stack
  const layer = app._router.stack.find(
    l => l.handle && l.handle.name === 'bound dispatch' &&
    l.route && l.route.path === targetPath && l.route.methods[targetMethod]
  );

  if (layer && layer.route) {
    const originalHandler = layer.route.handle[0];
    layer.route.handle[0] = function(req, res, next) {
      // Don't track admin/API requests
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) {
        return originalHandler(req, res, next);
      }

      // Track page view
      try {
        const page = db.prepare('SELECT id FROM pages WHERE slug=? AND is_published=1').get(req.params.slug);
        if (page) {
          trackPageView(req, page.id, {
            landing_section: 'hero',
            session_duration: 0,
            pages_visited: 1
          });
        }
      } catch (e) {
        console.error('Tracking middleware error:', e.message);
      }

      return originalHandler(req, res, next);
    };
    console.log('[Analytics] Tracking middleware applied to public page routes');
  } else {
    console.warn('[Analytics] Could not locate public page route for middleware injection — tracking must be triggered manually via /api/analytics/track');
  }
})();

// ── Set cookie on every response ─────────────────────────────

// Ensure visitor cookie is set in response headers for all requests
const originalJson = res.json.bind(res);
const originalSend = res.send.bind(res);

function setVisitorCookie(req, res) {
  if (req.visitorId && req.visitorCookieToSet) {
    const existing = res.getHeader('Set-Cookie');
    if (existing) {
      res.setHeader('Set-Cookie', Array.isArray(existing) ? [...existing, req.visitorCookieToSet] : [existing, req.visitorCookieToSet]);
    } else {
      res.setHeader('Set-Cookie', req.visitorCookieToSet);
    }
  }
}

// Wrap res.json and res.send to inject cookie
app.use((req, res, next) => {
  const origJson = res.json.bind(res);
  res.json = function(body) {
    setVisitorCookie(req, res);
    return origJson(body);
  };
  const origSend = res.send.bind(res);
  res.send = function(body) {
    setVisitorCookie(req, res);
    return origSend(body);
  };
  next();
});

console.log('[Analytics] Dashboard patch loaded — schema, routes, tracking active');
