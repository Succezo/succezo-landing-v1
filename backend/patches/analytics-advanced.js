// ============================================================
//  BOOKME BACKEND — Advanced Analytics (Unified)
//  Ties together: website, social media, e-commerce, CRM,
//  SEO, sales pipeline, booking, inventory, marketing campaigns
//
//  Loaded by server.js via:
//    const analyticsAdvanced = require('./patches/analytics-advanced.js');
//    db.exec(analyticsAdvanced.schema);
//    analyticsAdvanced.seed(db);
//    analyticsAdvanced.init(app, db, auth, audit, uuidv4);
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ════════════════════════════════════════════════════════════════
//  DATABASE SCHEMA
// ════════════════════════════════════════════════════════════════

const schema = `
CREATE TABLE IF NOT EXISTS analytics_dashboards (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  dashboard_name TEXT NOT NULL,
  dashboard_type TEXT DEFAULT 'overview',
  layout TEXT DEFAULT '{}',
  widgets TEXT DEFAULT '[]',
  date_range TEXT DEFAULT '30d',
  is_default INTEGER DEFAULT 0,
  shared_with TEXT DEFAULT '[]',
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  session_id TEXT NOT NULL,
  visitor_id TEXT,
  event_type TEXT NOT NULL,
  event_category TEXT DEFAULT '',
  event_action TEXT DEFAULT '',
  event_label TEXT DEFAULT '',
  event_value REAL DEFAULT 0,
  page_url TEXT DEFAULT '',
  referrer TEXT DEFAULT '',
  device_type TEXT DEFAULT 'desktop',
  browser TEXT DEFAULT '',
  os TEXT DEFAULT '',
  country TEXT DEFAULT '',
  region TEXT DEFAULT '',
  city TEXT DEFAULT '',
  ip_address TEXT DEFAULT '',
  utm_source TEXT DEFAULT '',
  utm_medium TEXT DEFAULT '',
  utm_campaign TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  metadata TEXT DEFAULT '{}',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_reports (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  report_name TEXT NOT NULL,
  report_type TEXT NOT NULL,
  date_from TEXT NOT NULL,
  date_to TEXT NOT NULL,
  filters TEXT DEFAULT '{}',
  report_data TEXT DEFAULT '{}',
  chart_config TEXT DEFAULT '{}',
  scheduled INTEGER DEFAULT 0,
  schedule_frequency TEXT DEFAULT '',
  recipients TEXT DEFAULT '[]',
  last_generated_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_sales_pipeline (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT NOT NULL,
  stage_name TEXT NOT NULL,
  stage_order INTEGER DEFAULT 0,
  deal_count INTEGER DEFAULT 0,
  deal_value REAL DEFAULT 0,
  conversion_rate REAL DEFAULT 0,
  avg_deal_size REAL DEFAULT 0,
  avg_time_in_stage INTEGER DEFAULT 0,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_sales_rep (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  user_name TEXT DEFAULT '',
  deals_won INTEGER DEFAULT 0,
  deals_lost INTEGER DEFAULT 0,
  total_value REAL DEFAULT 0,
  avg_deal_size REAL DEFAULT 0,
  conversion_rate REAL DEFAULT 0,
  activities_count INTEGER DEFAULT 0,
  calls_made INTEGER DEFAULT 0,
  emails_sent INTEGER DEFAULT 0,
  meetings_held INTEGER DEFAULT 0,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_kpi_metrics (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  industry_key TEXT DEFAULT '',
  metric_category TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  metric_value REAL DEFAULT 0,
  metric_target REAL DEFAULT 0,
  previous_value REAL DEFAULT 0,
  change_pct REAL DEFAULT 0,
  unit TEXT DEFAULT '',
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_ab_tests (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  test_name TEXT NOT NULL,
  test_type TEXT DEFAULT 'landing_page',
  variant_a_data TEXT DEFAULT '{}',
  variant_b_data TEXT DEFAULT '{}',
  winner TEXT DEFAULT '',
  confidence_level REAL DEFAULT 0,
  status TEXT DEFAULT 'running',
  start_date TEXT,
  end_date TEXT,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_funnels (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  funnel_name TEXT NOT NULL,
  steps TEXT DEFAULT '[]',
  step_data TEXT DEFAULT '[]',
  total_visitors INTEGER DEFAULT 0,
  conversion_rate REAL DEFAULT 0,
  drop_off_points TEXT DEFAULT '[]',
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS analytics_heatmaps (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  page_url TEXT NOT NULL,
  device_type TEXT DEFAULT 'desktop',
  click_data TEXT DEFAULT '[]',
  scroll_data TEXT DEFAULT '[]',
  movement_data TEXT DEFAULT '[]',
  total_visitors INTEGER DEFAULT 0,
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_page ON analytics_events(page_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_visitor ON analytics_events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_type ON analytics_events(event_type);
CREATE INDEX IF NOT EXISTS idx_analytics_events_industry ON analytics_events(industry_key);
CREATE INDEX IF NOT EXISTS idx_analytics_events_session ON analytics_events(session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_pipeline_industry ON analytics_sales_pipeline(industry_key);
CREATE INDEX IF NOT EXISTS idx_analytics_pipeline_date ON analytics_sales_pipeline(industry_key, date);
CREATE INDEX IF NOT EXISTS idx_analytics_sales_rep_industry ON analytics_sales_rep(user_id, date);
CREATE INDEX IF NOT EXISTS idx_analytics_kpi_industry ON analytics_kpi_metrics(industry_key, metric_category);
CREATE INDEX IF NOT EXISTS idx_analytics_ab_page ON analytics_ab_tests(page_id);
CREATE INDEX IF NOT EXISTS idx_analytics_funnels_industry ON analytics_funnels(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_heatmaps_page ON analytics_heatmaps(page_id);
`;

// ════════════════════════════════════════════════════════════════
//  SEED DATA
// ════════════════════════════════════════════════════════════════

function seed(db) {
  // Seed a default dashboard for 'global' user
  db.exec(
    `INSERT OR IGNORE INTO analytics_dashboards (id, user_id, dashboard_name, dashboard_type, is_default)
     VALUES ('dash_global_default', 'global', 'Executive Overview', 'overview', 1)`
  );
}

// ════════════════════════════════════════════════════════════════
//  HELPER UTILITIES
// ════════════════════════════════════════════════════════════════

function calculateConversionRate(conversions, visitors) {
  if (!visitors || visitors <= 0) return 0;
  return parseFloat(((conversions / visitors) * 100).toFixed(2));
}

function parseDateRange(dateRange) {
  const now = new Date();
  let from;
  switch (dateRange) {
    case '7d':
      from = new Date(now.getTime() - 7 * 86400000);
      break;
    case '90d':
      from = new Date(now.getTime() - 90 * 86400000);
      break;
    case '1y':
      from = new Date(now.getTime() - 365 * 86400000);
      break;
    case '30d':
    default:
      from = new Date(now.getTime() - 30 * 86400000);
      break;
  }
  return {
    from: from.toISOString(),
    to: now.toISOString(),
    fromStr: from.toISOString().split('T')[0],
    toStr: now.toISOString().split('T')[0]
  };
}

function safeNum(val, fallback = 0) {
  const n = parseFloat(val);
  return isNaN(n) ? fallback : n;
}

function safeJson(val, fallback) {
  try { return JSON.parse(val); } catch { return fallback; }
}

function safeJsonStr(val) {
  return typeof val === 'string' ? val : JSON.stringify(val || '{}');
}

// Generate a unified report combining data from all platforms
function generateUnifiedReport(industryKey, dateRange) {
  const range = parseDateRange(dateRange);
  const website = generateWebsiteStats(industryKey, range);
  const social = generateSocialStats(industryKey, range);
  const ecommerce = generateEcommerceStats(industryKey, range);
  const crm = generateCrmStats(industryKey, range);
  const seo = generateSeoStats(industryKey, range);
  const sales = generateSalesStats(industryKey, range);

  return {
    industry_key: industryKey,
    date_range: dateRange,
    generated_at: new Date().toISOString(),
    website,
    social,
    ecommerce,
    crm,
    seo,
    sales
  };
}

// Generate KPI metrics for a given industry and date range
function generateKPIs(industryKey, dateRange) {
  const range = parseDateRange(dateRange);
  const report = generateUnifiedReport(industryKey, dateRange);
  const kpis = [];

  // Website KPIs
  kpis.push({ category: 'Website', name: 'Total Visitors', value: report.website.visitors, unit: 'count' });
  kpis.push({ category: 'Website', name: 'Page Views', value: report.website.page_views, unit: 'count' });
  kpis.push({ category: 'Website', name: 'Bounce Rate', value: report.website.bounce_rate, unit: '%' });
  kpis.push({ category: 'Website', name: 'Avg Session Duration', value: report.website.avg_session_duration, unit: 'seconds' });

  // Social KPIs
  kpis.push({ category: 'Social Media', name: 'Total Engagement', value: report.social.total_engagement, unit: 'count' });
  kpis.push({ category: 'Social Media', name: 'Followers Change', value: report.social.followers_change, unit: 'count' });

  // E-Commerce KPIs
  kpis.push({ category: 'E-Commerce', name: 'Revenue', value: report.ecommerce.revenue, unit: 'currency' });
  kpis.push({ category: 'E-Commerce', name: 'Orders', value: report.ecommerce.orders, unit: 'count' });
  kpis.push({ category: 'E-Commerce', name: 'Avg Order Value', value: report.ecommerce.avg_order_value, unit: 'currency' });
  kpis.push({ category: 'E-Commerce', name: 'Conversion Rate', value: report.ecommerce.conversion_rate, unit: '%' });

  // CRM KPIs
  kpis.push({ category: 'CRM', name: 'New Leads', value: report.crm.new_leads, unit: 'count' });
  kpis.push({ category: 'CRM', name: 'Deals Won', value: report.crm.deals_won, unit: 'count' });
  kpis.push({ category: 'CRM', name: 'Pipeline Value', value: report.crm.pipeline_value, unit: 'currency' });

  // SEO KPIs
  kpis.push({ category: 'SEO', name: 'Organic Visitors', value: report.seo.organic_visitors, unit: 'count' });
  kpis.push({ category: 'SEO', name: 'Avg Position', value: report.seo.avg_position, unit: 'rank' });
  kpis.push({ category: 'SEO', name: 'GSC Clicks', value: report.seo.gsc_clicks, unit: 'count' });

  // Sales KPIs
  kpis.push({ category: 'Sales', name: 'Total Revenue', value: report.sales.total_revenue, unit: 'currency' });
  kpis.push({ category: 'Sales', name: 'Deals Count', value: report.sales.deals_count, unit: 'count' });
  kpis.push({ category: 'Sales', name: 'Avg Deal Size', value: report.sales.avg_deal_size, unit: 'currency' });

  return kpis;
}

function calculateFunnelConversion(steps, events) {
  if (!events || events.length === 0 || !steps || steps.length === 0) {
    return steps.map(s => ({ ...s, conversion_pct: 0, drop_off_pct: 0, count: 0 }));
  }
  const results = [];
  let prevCount = events.length;
  steps.forEach((step, idx) => {
    const stepEvents = events.filter(e => e.step_index === idx || e.step_name === step);
    const count = stepEvents.length;
    const conversionPct = events.length > 0 ? parseFloat(((count / events.length) * 100).toFixed(2)) : 0;
    const dropOffPct = prevCount > 0 ? parseFloat((((prevCount - count) / prevCount) * 100).toFixed(2)) : 0;
    results.push({ ...step, count, conversion_pct: conversionPct, drop_off_pct: dropOffPct });
    prevCount = count;
  });
  return results;
}

function calculateRepPerformance(repData, dateRange) {
  const totalDeals = (repData.deals_won || 0) + (repData.deals_lost || 0);
  const conversionRate = totalDeals > 0 ? parseFloat(((repData.deals_won || 0) / totalDeals * 100).toFixed(2)) : 0;
  const avgDealSize = (repData.deals_won || 0) > 0 ? parseFloat((repData.total_value || 0) / (repData.deals_won || 1)).toFixed(2) : 0;
  const activityScore = (repData.calls_made || 0) + (repData.emails_sent || 0) + (repData.meetings_held || 0) * 2;
  return {
    ...repData,
    conversion_rate: conversionRate,
    avg_deal_size: parseFloat(avgDealSize),
    total_deals: totalDeals,
    activity_score: activityScore
  };
}

// --- Internal generators that query the database ---

function generateWebsiteStats(industryKey, range) {
  // Count from analytics_events (page views) + analytics_events visitors
  const visitorsRow = db.prepare(
    `SELECT COUNT(DISTINCT visitor_id) as c FROM analytics_events
     WHERE industry_key = ? AND event_type = 'page_view'
     AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to);

  const pageViewsRow = db.prepare(
    `SELECT COUNT(*) as c FROM analytics_events
     WHERE industry_key = ? AND event_type = 'page_view'
     AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to);

  const bounceRow = db.prepare(
    `SELECT COUNT(DISTINCT visitor_id) as c FROM analytics_events
     WHERE industry_key = ? AND event_type = 'page_view'
     AND created_at >= ? AND created_at <= ?
     AND session_id NOT IN (
       SELECT DISTINCT session_id FROM analytics_events
       WHERE industry_key = ? AND event_type != 'page_view'
       AND created_at >= ? AND created_at <= ?
     )`
  ).get(industryKey, range.from, range.to, industryKey, range.from, range.to);

  const visitors = safeNum(visitorsRow.c);
  const pageViews = safeNum(pageViewsRow.c);
  const bounceRate = visitors > 0 ? parseFloat((safeNum(bounceRow.c) / visitors * 100).toFixed(2)) : 0;

  // Top pages from page_url
  const topPagesRows = db.prepare(
    `SELECT page_url, COUNT(*) as views FROM analytics_events
     WHERE industry_key = ? AND event_type = 'page_view'
     AND created_at >= ? AND created_at <= ?
     GROUP BY page_url ORDER BY views DESC LIMIT 10`
  ).all(industryKey, range.from, range.to);
  const topPages = topPagesRows.map(r => ({ url: r.page_url, views: r.views }));

  // Avg session duration from session duration estimation
  const durationRow = db.prepare(
    `SELECT AVG(event_value) as avg_d FROM analytics_events
     WHERE industry_key = ? AND event_action = 'session_duration'
     AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to);
  const avgSessionDuration = Math.round(safeNum(durationRow.avg_d));

  return {
    visitors,
    page_views: pageViews,
    bounce_rate: bounceRate,
    avg_session_duration: avgSessionDuration,
    top_pages: topPages
  };
}

function generateSocialStats(industryKey, range) {
  // Aggregate from social_media_posts, social_media_engagements if available
  const totalPosts = db.prepare(
    `SELECT COUNT(*) as c FROM social_media_posts
     WHERE industry_key = ? AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to).c;

  const totalEngagement = db.prepare(
    `SELECT COUNT(*) as c FROM social_media_engagements
     WHERE industry_key = ? AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to).c;

  const followersChange = db.prepare(
    `SELECT SUM(followers_count) as total FROM social_media_posts
     WHERE industry_key = ? AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to).total;

  return {
    total_posts: safeNum(totalPosts),
    total_engagement: safeNum(totalEngagement),
    followers_change: safeNum(followersChange),
    best_platform: ''
  };
}

function generateEcommerceStats(industryKey, range) {
  // Sum revenue from ecommerce_orders if table exists
  let revenue = 0;
  let orders = 0;
  try {
    revenue = safeNum(db.prepare(
      `SELECT SUM(total_amount) as v FROM ecommerce_orders
       WHERE industry_key = ? AND created_at >= ? AND created_at <= ?
       AND order_status IN ('completed','processing')`
    ).get(industryKey, range.from, range.to).v);

    orders = safeNum(db.prepare(
      `SELECT COUNT(*) as c FROM ecommerce_orders
       WHERE industry_key = ? AND created_at >= ? AND created_at <= ?
       AND order_status IN ('completed','processing')`
    ).get(industryKey, range.from, range.to).c);
  } catch (e) {
    // table may not exist yet
  }

  const avgOrderValue = orders > 0 ? parseFloat((revenue / orders).toFixed(2)) : 0;

  // Conversion rate from page views that led to orders
  const visitorsRow = db.prepare(
    `SELECT COUNT(DISTINCT visitor_id) as c FROM analytics_events
     WHERE industry_key = ? AND event_type = 'page_view'
     AND created_at >= ? AND created_at <= ?`
  ).get(industryKey, range.from, range.to);
  const conversionRate = calculateConversionRate(orders, safeNum(visitorsRow.c));

  // Top products from order_items
  let topProducts = [];
  try {
    topProducts = db.prepare(
      `SELECT p.product_name, SUM(CAST(oi.line_total AS REAL)) as revenue, SUM(CAST(oi.quantity AS INTEGER)) as units
       FROM ecommerce_orders o
       JOIN json_each(o.order_items) oi ON 1=1
       LEFT JOIN ecommerce_products p ON oi.value->>'product_id' = p.id
       WHERE o.industry_key = ? AND o.created_at >= ? AND o.created_at <= ?
       AND o.order_status IN ('completed','processing')
       GROUP BY p.id ORDER BY revenue DESC LIMIT 10`
    ).all(industryKey, range.from, range.to).map(r => ({
      product_name: r.product_name || 'Unknown',
      revenue: safeNum(r.revenue),
      units: safeNum(r.units)
    }));
  } catch (e) {
    // table may not exist yet
  }

  return {
    revenue: parseFloat(revenue.toFixed(2)),
    orders,
    avg_order_value: avgOrderValue,
    conversion_rate: conversionRate,
    top_products: topProducts
  };
}

function generateCrmStats(industryKey, range) {
  // Aggregate CRM data from crm_contacts / crm_leads if available
  let newLeads = 0;
  let dealsWon = 0;
  let dealsLost = 0;
  let pipelineValue = 0;

  try {
    newLeads = safeNum(db.prepare(
      `SELECT COUNT(*) as c FROM crm_contacts
       WHERE industry_key = ? AND created_at >= ? AND created_at <= ?`
    ).get(industryKey, range.from, range.to).c);

    dealsWon = safeNum(db.prepare(
      `SELECT COUNT(*) as c FROM crm_deals
       WHERE industry_key = ? AND status = 'won'
       AND created_at >= ? AND created_at <= ?`
    ).get(industryKey, range.from, range.to).c);

    dealsLost = safeNum(db.prepare(
      `SELECT COUNT(*) as c FROM crm_deals
       WHERE industry_key = ? AND status = 'lost'
       AND created_at >= ? AND created_at <= ?`
    ).get(industryKey, range.from, range.to).c);

    pipelineValue = safeNum(db.prepare(
      `SELECT SUM(value) as v FROM crm_deals
       WHERE industry_key = ? AND status IN ('open','negotiation','proposal')
       AND created_at >= ? AND created_at <= ?`
    ).get(industryKey, range.from, range.to).v);
  } catch (e) {
    // tables may not exist yet
  }

  const totalDeals = dealsWon + dealsLost;
  const conversion = totalDeals > 0 ? parseFloat((dealsWon / totalDeals * 100).toFixed(2)) : 0;

  return {
    new_leads: newLeads,
    deals_won: dealsWon,
    deals_lost: dealsLost,
    pipeline_value: parseFloat(pipelineValue.toFixed(2)),
    conversion
  };
}

function generateSeoStats(industryKey, range) {
  let organicVisitors = 0;
  let avgPosition = 0;
  let gscClicks = 0;

  try {
    const seoRow = db.prepare(
      `SELECT COUNT(DISTINCT visitor_id) as c FROM analytics_events
       WHERE industry_key = ? AND utm_source = 'organic'
       AND event_type = 'page_view'
       AND created_at >= ? AND created_at <= ?`
    ).get(industryKey, range.from, range.to);
    organicVisitors = safeNum(seoRow.c);

    // Try to get avg position from seo_meta_tags if available
    const avgPosRow = db.prepare(
      `SELECT AVG(CAST(keyword_position AS REAL)) as avg_p FROM seo_keyword_rankings
       WHERE industry_key = ? AND date >= ? AND date <= ?`
    ).get(industryKey, range.fromStr, range.toStr);
    avgPosition = safeNum(avgPosRow.avg_p);

    const gscRow = db.prepare(
      `SELECT SUM(gsc_clicks) as c FROM seo_meta_tags
       WHERE industry_key = ?`
    ).get(industryKey);
    gscClicks = safeNum(gscRow.c);
  } catch (e) {
    // tables may not exist yet
  }

  // Top keywords from utm_medium containing keyword data
  const topKeywordsRows = db.prepare(
    `SELECT event_label as keyword, COUNT(*) as count
     FROM analytics_events
     WHERE industry_key = ? AND event_type = 'page_view'
     AND event_label != ''
     AND created_at >= ? AND created_at <= ?
     GROUP BY event_label ORDER BY count DESC LIMIT 20`
  ).all(industryKey, range.from, range.to);
  const topKeywords = topKeywordsRows.map(r => ({ keyword: r.keyword, count: r.count }));

  return {
    organic_visitors: organicVisitors,
    avg_position: parseFloat(avgPosition.toFixed(2)),
    top_keywords: topKeywords,
    gsc_clicks: safeNum(gscClicks)
  };
}

function generateSalesStats(industryKey, range) {
  let totalRevenue = 0;
  let dealsCount = 0;

  try {
    totalRevenue = safeNum(db.prepare(
      `SELECT SUM(deal_value) as v FROM analytics_sales_pipeline
       WHERE industry_key = ? AND date >= ? AND date <= ?`
    ).get(industryKey, range.fromStr, range.toStr).v);

    dealsCount = safeNum(db.prepare(
      `SELECT SUM(deal_count) as c FROM analytics_sales_pipeline
       WHERE industry_key = ? AND date >= ? AND date <= ?`
    ).get(industryKey, range.fromStr, range.toStr).c);
  } catch (e) {
    // table may not exist yet
  }

  const avgDealSize = dealsCount > 0 ? parseFloat((totalRevenue / dealsCount).toFixed(2)) : 0;

  // Pipeline stages
  const stages = db.prepare(
    `SELECT stage_name, SUM(deal_count) as deals, SUM(deal_value) as value,
            AVG(conversion_rate) as conversion_rate, AVG(avg_deal_size) as avg_deal
     FROM analytics_sales_pipeline
     WHERE industry_key = ? AND date >= ? AND date <= ?
     GROUP BY stage_name, stage_order ORDER BY stage_order ASC`
  ).all(industryKey, range.fromStr, range.toStr).map(s => ({
    stage_name: s.stage_name,
    deals: safeNum(s.deals),
    value: parseFloat(safeNum(s.value).toFixed(2)),
    conversion_rate: parseFloat(safeNum(s.conversion_rate).toFixed(2)),
    avg_deal_size: parseFloat(safeNum(s.avg_deal).toFixed(2))
  }));

  return {
    total_revenue: parseFloat(totalRevenue.toFixed(2)),
    deals_count: dealsCount,
    avg_deal_size: avgDealSize,
    pipeline_stages: stages
  };
}

// ════════════════════════════════════════════════════════════════
//  INIT — Route Registration
// ════════════════════════════════════════════════════════════════

function init(application, db, auth, audit, _uuidv4) {
  const app = application;
  const U = _uuidv4 || uuidv4;
  const requireAuth = auth(['admin', 'manager']);

  if (!app || !db) {
    console.warn('  analytics-advanced: host app/db not found, skipping route registration.');
    return;
  }

  // ════════════════════════════════════════════════════════════════
  //  DASHBOARDS
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/dashboard
  app.get('/api/analytics/dashboard', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    let dashboard = db.prepare(
      'SELECT * FROM analytics_dashboards WHERE user_id = ? AND is_default = 1 LIMIT 1'
    ).get(userId);

    if (!dashboard) {
      dashboard = db.prepare(
        'SELECT * FROM analytics_dashboards WHERE user_id = ? ORDER BY created_at DESC LIMIT 1'
      ).get(userId);
    }

    if (!dashboard) {
      return res.json({ dashboards: [], default: null });
    }

    const allDashboards = db.prepare(
      'SELECT * FROM analytics_dashboards WHERE user_id = ? ORDER BY updated_at DESC'
    ).all(userId);

    res.json({
      dashboards: allDashboards.map(d => ({
        ...d,
        layout: safeJson(d.layout, {}),
        widgets: safeJson(d.widgets, []),
        shared_with: safeJson(d.shared_with, [])
      })),
      default: dashboard
    });
  });

  // POST /api/analytics/dashboard
  app.post('/api/analytics/dashboard', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    const { dashboard_name, dashboard_type, layout, widgets, date_range, is_default } = req.body;
    if (!dashboard_name) return res.status(400).json({ error: 'dashboard_name is required' });

    const id = U();
    const setDefault = is_default ? 1 : 0;

    if (is_default) {
      db.prepare('UPDATE analytics_dashboards SET is_default = 0 WHERE user_id = ?').run(userId);
    }

    db.prepare(
      `INSERT INTO analytics_dashboards (id, user_id, dashboard_name, dashboard_type, layout, widgets, date_range, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      userId,
      dashboard_name,
      dashboard_type || 'overview',
      safeJsonStr(layout || {}),
      safeJsonStr(widgets || []),
      date_range || '30d',
      setDefault
    );

    audit(req, 'analytics_dashboard_created', { dashboardId: id, name: dashboard_name });
    res.json({ id });
  });

  // PUT /api/analytics/dashboard/:id
  app.put('/api/analytics/dashboard/:id', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    const { dashboard_name, dashboard_type, layout, widgets, date_range, is_default, shared_with } = req.body;

    const existing = db.prepare(
      'SELECT * FROM analytics_dashboards WHERE id = ? AND user_id = ?'
    ).get(req.params.id, userId);
    if (!existing) return res.status(404).json({ error: 'Dashboard not found' });

    if (is_default) {
      db.prepare('UPDATE analytics_dashboards SET is_default = 0 WHERE user_id = ?').run(userId);
    }

    db.prepare(
      `UPDATE analytics_dashboards SET
       dashboard_name = COALESCE(?, dashboard_name),
       dashboard_type = COALESCE(?, dashboard_type),
       layout = COALESCE(?, layout),
       widgets = COALESCE(?, widgets),
       date_range = COALESCE(?, date_range),
       is_default = COALESCE(?, is_default),
       shared_with = COALESCE(?, shared_with),
       updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`
    ).run(
      dashboard_name || null,
      dashboard_type || null,
      layout !== undefined ? safeJsonStr(layout) : null,
      widgets !== undefined ? safeJsonStr(widgets) : null,
      date_range || null,
      is_default !== undefined ? (is_default ? 1 : 0) : null,
      shared_with !== undefined ? safeJsonStr(shared_with) : null,
      req.params.id,
      userId
    );

    audit(req, 'analytics_dashboard_updated', { dashboardId: req.params.id });
    res.json({ message: 'Updated' });
  });

  // DELETE /api/analytics/dashboard/:id
  app.delete('/api/analytics/dashboard/:id', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    db.prepare('DELETE FROM analytics_dashboards WHERE id = ? AND user_id = ?').run(req.params.id, userId);
    audit(req, 'analytics_dashboard_deleted', { dashboardId: req.params.id });
    res.json({ message: 'Deleted' });
  });

  // ════════════════════════════════════════════════════════════════
  //  EVENTS — Track & List
  // ════════════════════════════════════════════════════════════════

  // POST /api/analytics/track — PUBLIC, no auth
  app.post('/api/analytics/track', (req, res) => {
    try {
      const {
        page_id, session_id, visitor_id, event_type, event_category,
        event_action, event_label, event_value, page_url, referrer,
        device_type, browser, os, country, region, city, ip_address,
        utm_source, utm_medium, utm_campaign, industry_key, user_agent, metadata
      } = req.body;

      if (!session_id || !event_type) {
        return res.status(400).json({ error: 'session_id and event_type are required' });
      }

      const id = U();
      db.prepare(
        `INSERT INTO analytics_events
         (id, page_id, session_id, visitor_id, event_type, event_category, event_action,
          event_label, event_value, page_url, referrer, device_type, browser, os,
          country, region, city, ip_address, utm_source, utm_medium, utm_campaign,
          industry_key, user_agent, metadata)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        page_id || null,
        session_id,
        visitor_id || null,
        event_type,
        event_category || '',
        event_action || '',
        event_label || '',
        safeNum(event_value, 0),
        page_url || '',
        referrer || '',
        device_type || 'desktop',
        browser || '',
        os || '',
        country || '',
        region || '',
        city || '',
        ip_address || '',
        utm_source || '',
        utm_medium || '',
        utm_campaign || '',
        industry_key || '',
        user_agent || '',
        safeJsonStr(metadata || {})
      );

      res.json({ id, received: true });
    } catch (err) {
      console.error('Analytics track error:', err.message);
      res.status(500).json({ error: 'Tracking failed' });
    }
  });

  // POST /api/analytics/track-batch — batch track events
  app.post('/api/analytics/track-batch', (req, res) => {
    try {
      const events = req.body.events || [];
      if (!Array.isArray(events)) {
        return res.status(400).json({ error: 'events must be an array' });
      }

      const insert = db.prepare(
        `INSERT INTO analytics_events
         (id, page_id, session_id, visitor_id, event_type, event_category, event_action,
          event_label, event_value, page_url, referrer, device_type, browser, os,
          country, region, city, ip_address, utm_source, utm_medium, utm_campaign,
          industry_key, user_agent, metadata)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      );

      const stmt = db.transaction(() => {
        events.forEach(ev => {
          const {
            page_id, session_id, visitor_id, event_type, event_category,
            event_action, event_label, event_value, page_url, referrer,
            device_type, browser, os, country, region, city, ip_address,
            utm_source, utm_medium, utm_campaign, industry_key, user_agent, metadata
          } = ev;

          if (!session_id || !event_type) return;

          insert.run(
            U(), page_id || null, session_id, visitor_id || null, event_type,
            event_category || '', event_action || '', event_label || '',
            safeNum(event_value, 0), page_url || '', referrer || '',
            device_type || 'desktop', browser || '', os || '', country || '',
            region || '', city || '', ip_address || '',
            utm_source || '', utm_medium || '', utm_campaign || '',
            industry_key || '', user_agent || '', safeJsonStr(metadata || {})
          );
        });
      });

      stmt();
      res.json({ received: events.length });
    } catch (err) {
      console.error('Analytics batch track error:', err.message);
      res.status(500).json({ error: 'Batch tracking failed' });
    }
  });

  // GET /api/analytics/events
  app.get('/api/analytics/events', requireAuth, (req, res) => {
    const {
      pageId, sessionId, visitorId, eventType, eventCategory,
      industryKey, from, to, limit = 100, offset = 0
    } = req.query;

    let sql = 'SELECT * FROM analytics_events WHERE 1=1';
    const params = [];

    if (pageId)       { sql += ' AND page_id = ?'; params.push(pageId); }
    if (sessionId)    { sql += ' AND session_id = ?'; params.push(sessionId); }
    if (visitorId)    { sql += ' AND visitor_id = ?'; params.push(visitorId); }
    if (eventType)    { sql += ' AND event_type = ?'; params.push(eventType); }
    if (eventCategory) { sql += ' AND event_category = ?'; params.push(eventCategory); }
    if (industryKey)  { sql += ' AND industry_key = ?'; params.push(industryKey); }
    if (from)         { sql += ' AND created_at >= ?'; params.push(from); }
    if (to)           { sql += ' AND created_at <= ?'; params.push(to); }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const rows = db.prepare(sql).all(...params);
    const countRow = db.prepare(
      'SELECT COUNT(*) as c FROM analytics_events WHERE 1=1' +
      (pageId ? ' AND page_id = ?' : '') +
      (sessionId ? ' AND session_id = ?' : '') +
      (visitorId ? ' AND visitor_id = ?' : '') +
      (eventType ? ' AND event_type = ?' : '') +
      (eventCategory ? ' AND event_category = ?' : '') +
      (industryKey ? ' AND industry_key = ?' : '') +
      (from ? ' AND created_at >= ?' : '') +
      (to ? ' AND created_at <= ?' : '')
    ).get(...params.filter((_, i) => i < params.length - 2));

    const parsed = rows.map(r => ({
      ...r,
      metadata: safeJson(r.metadata, {}),
      event_value: safeNum(r.event_value, 0)
    }));

    res.json({
      events: parsed,
      total: countRow.c,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  });

  // GET /api/analytics/events/summary
  app.get('/api/analytics/events/summary', requireAuth, (req, res) => {
    const { pageId, industryKey, from, to } = req.query;

    let where = 'WHERE 1=1';
    const params = [];
    if (pageId)      { where += ' AND page_id = ?'; params.push(pageId); }
    if (industryKey) { where += ' AND industry_key = ?'; params.push(industryKey); }
    if (from)        { where += ' AND created_at >= ?'; params.push(from); }
    if (to)          { where += ' AND created_at <= ?'; params.push(to); }

    const totalEvents = db.prepare(`SELECT COUNT(*) as c FROM analytics_events ${where}`).get(...params).c;

    const byType = db.prepare(
      `SELECT event_type, event_category, COUNT(*) as count, COUNT(DISTINCT visitor_id) as unique_visitors
       FROM analytics_events ${where} GROUP BY event_type, event_category ORDER BY count DESC`
    ).all(...params);

    const byDevice = db.prepare(
      `SELECT device_type, COUNT(*) as count FROM analytics_events ${where} GROUP BY device_type ORDER BY count DESC`
    ).all(...params);

    const topPages = db.prepare(
      `SELECT page_url, COUNT(*) as views FROM analytics_events
       ${where} AND page_url != '' GROUP BY page_url ORDER BY views DESC LIMIT 10`
    ).all(...params);

    const topReferrers = db.prepare(
      `SELECT referrer, COUNT(*) as count FROM analytics_events
       ${where} AND referrer != '' GROUP BY referrer ORDER BY count DESC LIMIT 10`
    ).all(...params);

    res.json({
      total_events: totalEvents,
      by_type: byType,
      by_device: byDevice,
      top_pages: topPages,
      top_referrers: topReferrers
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  REPORTS
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/reports
  app.get('/api/analytics/reports', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    let sql = 'SELECT * FROM analytics_reports WHERE user_id = ? ORDER BY created_at DESC';
    const params = [userId];
    if (req.query.pageId) { sql += ' AND page_id = ?'; params.push(req.query.pageId); }
    if (req.query.reportType) { sql += ' AND report_type = ?'; params.push(req.query.reportType); }
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      filters: safeJson(r.filters, {}),
      report_data: safeJson(r.report_data, {}),
      chart_config: safeJson(r.chart_config, {}),
      recipients: safeJson(r.recipients, [])
    })));
  });

  // POST /api/analytics/reports
  app.post('/api/analytics/reports', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    const { report_name, report_type, date_from, date_to, page_id, filters, chart_config, scheduled, schedule_frequency, recipients } = req.body;

    if (!report_name || !report_type || !date_from || !date_to) {
      return res.status(400).json({ error: 'report_name, report_type, date_from, date_to are required' });
    }

    const id = U();
    db.prepare(
      `INSERT INTO analytics_reports
       (id, page_id, user_id, report_name, report_type, date_from, date_to,
        filters, chart_config, scheduled, schedule_frequency, recipients)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      page_id || null,
      userId,
      report_name,
      report_type,
      date_from,
      date_to,
      safeJsonStr(filters || {}),
      safeJsonStr(chart_config || {}),
      scheduled ? 1 : 0,
      schedule_frequency || '',
      safeJsonStr(recipients || [])
    );

    audit(req, 'analytics_report_created', { reportId: id, name: report_name });
    res.json({ id });
  });

  // PUT /api/analytics/reports/:id
  app.put('/api/analytics/reports/:id', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    const { report_name, report_type, date_from, date_to, filters, chart_config, scheduled, schedule_frequency, recipients } = req.body;

    const existing = db.prepare('SELECT * FROM analytics_reports WHERE id = ? AND user_id = ?').get(req.params.id, userId);
    if (!existing) return res.status(404).json({ error: 'Report not found' });

    db.prepare(
      `UPDATE analytics_reports SET
       report_name = COALESCE(?, report_name),
       report_type = COALESCE(?, report_type),
       date_from = COALESCE(?, date_from),
       date_to = COALESCE(?, date_to),
       filters = COALESCE(?, filters),
       chart_config = COALESCE(?, chart_config),
       scheduled = COALESCE(?, scheduled),
       schedule_frequency = COALESCE(?, schedule_frequency),
       recipients = COALESCE(?, recipients),
       last_generated_at = datetime('now')
       WHERE id = ? AND user_id = ?`
    ).run(
      report_name || null, report_type || null, date_from || null, date_to || null,
      filters !== undefined ? safeJsonStr(filters) : null,
      chart_config !== undefined ? safeJsonStr(chart_config) : null,
      scheduled !== undefined ? (scheduled ? 1 : 0) : null,
      schedule_frequency !== undefined ? schedule_frequency : null,
      recipients !== undefined ? safeJsonStr(recipients) : null,
      req.params.id,
      userId
    );

    res.json({ message: 'Updated' });
  });

  // DELETE /api/analytics/reports/:id
  app.delete('/api/analytics/reports/:id', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    db.prepare('DELETE FROM analytics_reports WHERE id = ? AND user_id = ?').run(req.params.id, userId);
    audit(req, 'analytics_report_deleted', { reportId: req.params.id });
    res.json({ message: 'Deleted' });
  });

  // POST /api/analytics/reports/:id/generate
  app.post('/api/analytics/reports/:id/generate', requireAuth, (req, res) => {
    const userId = req.user?.admin_id || req.user?.id;
    const report = db.prepare('SELECT * FROM analytics_reports WHERE id = ? AND user_id = ?').get(req.params.id, userId);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    const industryKey = safeJson(report.filters, {}).industry_key || 'global';
    const reportData = generateUnifiedReport(industryKey, '30d');

    db.prepare(
      'UPDATE analytics_reports SET report_data = ?, last_generated_at = datetime(\'now\') WHERE id = ?'
    ).run(JSON.stringify(reportData), req.params.id);

    audit(req, 'analytics_report_generated', { reportId: req.params.id });
    res.json({ report_data: reportData });
  });

  // ════════════════════════════════════════════════════════════════
  //  SALES PIPELINE
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/sales-pipeline/:industryKey
  app.get('/api/analytics/sales-pipeline/:industryKey', requireAuth, (req, res) => {
    const { from, to } = req.query;
    const range = parseDateRange(req.query.date_range || '30d');
    const dateFrom = from || range.fromStr;
    const dateTo = to || range.toStr;

    const stages = db.prepare(
      `SELECT stage_name, stage_order, SUM(deal_count) as deal_count, SUM(deal_value) as deal_value,
              AVG(conversion_rate) as conversion_rate, AVG(avg_deal_size) as avg_deal_size,
              AVG(avg_time_in_stage) as avg_time_in_stage
       FROM analytics_sales_pipeline
       WHERE industry_key = ? AND date >= ? AND date <= ?
       GROUP BY stage_name, stage_order ORDER BY stage_order ASC`
    ).all(req.params.industryKey, dateFrom, dateTo);

    const summary = db.prepare(
      `SELECT SUM(deal_count) as total_deals, SUM(deal_value) as total_value,
              AVG(conversion_rate) as avg_conversion_rate, AVG(avg_deal_size) as avg_deal_size
       FROM analytics_sales_pipeline
       WHERE industry_key = ? AND date >= ? AND date <= ?`
    ).get(req.params.industryKey, dateFrom, dateTo);

    // Time series for funnel chart
    const timeSeries = db.prepare(
      `SELECT date, stage_name, SUM(deal_count) as deal_count, SUM(deal_value) as deal_value
       FROM analytics_sales_pipeline
       WHERE industry_key = ? AND date >= ? AND date <= ?
       GROUP BY date, stage_name ORDER BY date ASC, stage_order ASC`
    ).all(req.params.industryKey, dateFrom, dateTo);

    res.json({
      industry_key: req.params.industryKey,
      date_range: { from: dateFrom, to: dateTo },
      stages: stages.map(s => ({
        stage_name: s.stage_name,
        deal_count: safeNum(s.deal_count),
        deal_value: parseFloat(safeNum(s.deal_value).toFixed(2)),
        conversion_rate: parseFloat(safeNum(s.conversion_rate).toFixed(2)),
        avg_deal_size: parseFloat(safeNum(s.avg_deal_size).toFixed(2)),
        avg_time_in_stage: safeNum(s.avg_time_in_stage)
      })),
      summary: {
        total_deals: safeNum(summary.total_deals),
        total_value: parseFloat(safeNum(summary.total_value).toFixed(2)),
        avg_conversion_rate: parseFloat(safeNum(summary.avg_conversion_rate).toFixed(2)),
        avg_deal_size: parseFloat(safeNum(summary.avg_deal_size).toFixed(2))
      },
      time_series: timeSeries
    });
  });

  // GET /api/analytics/sales-pipeline/:industryKey/rep/:userId
  app.get('/api/analytics/sales-pipeline/:industryKey/rep/:userId', requireAuth, (req, res) => {
    const range = parseDateRange(req.query.date_range || '30d');
    const { from, to } = req.query;
    const dateFrom = from || range.fromStr;
    const dateTo = to || range.toStr;

    const repData = db.prepare(
      `SELECT * FROM analytics_sales_rep
       WHERE user_id = ? AND date >= ? AND date <= ?
       ORDER BY date DESC`
    ).all(req.params.userId, dateFrom, dateTo);

    const totals = repData.reduce((acc, r) => {
      acc.deals_won += safeNum(r.deals_won);
      acc.deals_lost += safeNum(r.deals_lost);
      acc.total_value += safeNum(r.total_value);
      acc.activities_count += safeNum(r.activities_count);
      acc.calls_made += safeNum(r.calls_made);
      acc.emails_sent += safeNum(r.emails_sent);
      acc.meetings_held += safeNum(r.meetings_held);
      return acc;
    }, { deals_won: 0, deals_lost: 0, total_value: 0, activities_count: 0, calls_made: 0, emails_sent: 0, meetings_held: 0 });

    const performance = calculateRepPerformance(totals, req.query.date_range || '30d');

    res.json({
      user_id: req.params.userId,
      industry_key: req.params.industryKey,
      date_range: { from: dateFrom, to: dateTo },
      daily: repData,
      totals: performance
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  SALES REP PERFORMANCE
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/sales-reps/:industryKey
  app.get('/api/analytics/sales-reps/:industryKey', requireAuth, (req, res) => {
    const range = parseDateRange(req.query.date_range || '30d');
    const { from, to } = req.query;
    const dateFrom = from || range.fromStr;
    const dateTo = to || range.toStr;

    const reps = db.prepare(
      `SELECT user_id, user_name,
              SUM(deals_won) as deals_won, SUM(deals_lost) as deals_lost,
              SUM(total_value) as total_value, AVG(avg_deal_size) as avg_deal_size,
              SUM(activities_count) as activities_count,
              SUM(calls_made) as calls_made, SUM(emails_sent) as emails_sent,
              SUM(meetings_held) as meetings_held
       FROM analytics_sales_rep
       WHERE date >= ? AND date <= ?
       GROUP BY user_id, user_name ORDER BY total_value DESC`
    ).all(dateFrom, dateTo);

    const enriched = reps.map(r => {
      const totalDeals = safeNum(r.deals_won) + safeNum(r.deals_lost);
      return calculateRepPerformance({
        user_name: r.user_name,
        deals_won: safeNum(r.deals_won),
        deals_lost: safeNum(r.deals_lost),
        total_value: safeNum(r.total_value),
        avg_deal_size: safeNum(r.avg_deal_size),
        activities_count: safeNum(r.activities_count),
        calls_made: safeNum(r.calls_made),
        emails_sent: safeNum(r.emails_sent),
        meetings_held: safeNum(r.meetings_held)
      });
    });

    res.json({
      industry_key: req.params.industryKey,
      date_range: { from: dateFrom, to: dateTo },
      reps: enriched
    });
  });

  // GET /api/analytics/sales-reps/:industryKey/top
  app.get('/api/analytics/sales-reps/:industryKey/top', requireAuth, (req, res) => {
    const range = parseDateRange(req.query.date_range || '30d');
    const { from, to, metric = 'total_value', limit = 10 } = req.query;
    const dateFrom = from || range.fromStr;
    const dateTo = to || range.toStr;

    const reps = db.prepare(
      `SELECT user_id, user_name,
              SUM(deals_won) as deals_won, SUM(deals_lost) as deals_lost,
              SUM(total_value) as total_value, AVG(avg_deal_size) as avg_deal_size,
              SUM(activities_count) as activities_count,
              SUM(calls_made) as calls_made, SUM(emails_sent) as emails_sent,
              SUM(meetings_held) as meetings_held
       FROM analytics_sales_rep
       WHERE date >= ? AND date <= ?
       GROUP BY user_id, user_name ORDER BY SUM(${metric}) DESC LIMIT ?`
    ).all(dateFrom, dateTo, parseInt(limit));

    const enriched = reps.map(r => {
      const totalDeals = safeNum(r.deals_won) + safeNum(r.deals_lost);
      return calculateRepPerformance({
        user_name: r.user_name,
        deals_won: safeNum(r.deals_won),
        deals_lost: safeNum(r.deals_lost),
        total_value: safeNum(r.total_value),
        avg_deal_size: safeNum(r.avg_deal_size),
        activities_count: safeNum(r.activities_count),
        calls_made: safeNum(r.calls_made),
        emails_sent: safeNum(r.emails_sent),
        meetings_held: safeNum(r.meetings_held)
      });
    });

    res.json({
      industry_key: req.params.industryKey,
      date_range: { from: dateFrom, to: dateTo },
      metric,
      top_performers: enriched
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  KPI METRICS
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/kpi/:industryKey
  app.get('/api/analytics/kpi/:industryKey', requireAuth, (req, res) => {
    const range = parseDateRange(req.query.date_range || '30d');
    const { category, from, to } = req.query;
    const dateFrom = from || range.fromStr;
    const dateTo = to || range.toStr;

    let sql = `SELECT * FROM analytics_kpi_metrics WHERE industry_key = ? AND date >= ? AND date <= ?`;
    const params = [req.params.industryKey, dateFrom, dateTo];
    if (category) { sql += ' AND metric_category = ?'; params.push(category); }

    sql += ' ORDER BY metric_category, metric_name ASC';
    const rows = db.prepare(sql).all(...params);

    res.json({
      industry_key: req.params.industryKey,
      date_range: { from: dateFrom, to: dateTo },
      metrics: rows.map(r => ({
        ...r,
        metric_value: safeNum(r.metric_value),
        metric_target: safeNum(r.metric_target),
        previous_value: safeNum(r.previous_value),
        change_pct: safeNum(r.change_pct)
      }))
    });
  });

  // GET /api/analytics/kpi/:industryKey/categories
  app.get('/api/analytics/kpi/:industryKey/categories', requireAuth, (req, res) => {
    const categories = db.prepare(
      `SELECT DISTINCT metric_category FROM analytics_kpi_metrics WHERE industry_key = ? ORDER BY metric_category ASC`
    ).all(req.params.industryKey).map(r => r.metric_category);

    res.json({
      industry_key: req.params.industryKey,
      categories
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  A/B TESTS
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/ab-tests
  app.get('/api/analytics/ab-tests', requireAuth, (req, res) => {
    let sql = 'SELECT * FROM analytics_ab_tests';
    const params = [];
    if (req.query.pageId) { sql += ' WHERE page_id = ?'; params.push(req.query.pageId); }
    sql += ' ORDER BY created_at DESC';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      ...r,
      variant_a_data: safeJson(r.variant_a_data, {}),
      variant_b_data: safeJson(r.variant_b_data, {})
    })));
  });

  // POST /api/analytics/ab-tests
  app.post('/api/analytics/ab-tests', requireAuth, (req, res) => {
    const { test_name, test_type, page_id, variant_a_data, variant_b_data } = req.body;
    if (!test_name) return res.status(400).json({ error: 'test_name is required' });

    const id = U();
    const now = new Date().toISOString().split('T')[0];

    db.prepare(
      `INSERT INTO analytics_ab_tests
       (id, page_id, test_name, test_type, variant_a_data, variant_b_data, status, start_date, date)
       VALUES (?, ?, ?, ?, ?, ?, 'running', ?, ?)`
    ).run(
      id,
      page_id || null,
      test_name,
      test_type || 'landing_page',
      safeJsonStr(variant_a_data || {}),
      safeJsonStr(variant_b_data || {}),
      now,
      now
    );

    audit(req, 'analytics_ab_test_created', { abTestId: id, name: test_name });
    res.json({ id });
  });

  // PUT /api/analytics/ab-tests/:id
  app.put('/api/analytics/ab-tests/:id', requireAuth, (req, res) => {
    const { test_name, test_type, variant_a_data, variant_b_data, winner, confidence_level, status, end_date } = req.body;

    const existing = db.prepare('SELECT * FROM analytics_ab_tests WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'A/B Test not found' });

    db.prepare(
      `UPDATE analytics_ab_tests SET
       test_name = COALESCE(?, test_name),
       test_type = COALESCE(?, test_type),
       variant_a_data = COALESCE(?, variant_a_data),
       variant_b_data = COALESCE(?, variant_b_data),
       winner = COALESCE(?, winner),
       confidence_level = COALESCE(?, confidence_level),
       status = COALESCE(?, status),
       end_date = ?
       WHERE id = ?`
    ).run(
      test_name || null,
      test_type || null,
      variant_a_data !== undefined ? safeJsonStr(variant_a_data) : null,
      variant_b_data !== undefined ? safeJsonStr(variant_b_data) : null,
      winner !== undefined ? winner : null,
      confidence_level !== undefined ? confidence_level : null,
      status || null,
      end_date || null,
      req.params.id
    );

    res.json({ message: 'Updated' });
  });

  // DELETE /api/analytics/ab-tests/:id
  app.delete('/api/analytics/ab-tests/:id', requireAuth, (req, res) => {
    db.prepare('DELETE FROM analytics_ab_tests WHERE id = ?').run(req.params.id);
    audit(req, 'analytics_ab_test_deleted', { abTestId: req.params.id });
    res.json({ message: 'Deleted' });
  });

  // ════════════════════════════════════════════════════════════════
  //  FUNNELS
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/funnels/:industryKey
  app.get('/api/analytics/funnels/:industryKey', requireAuth, (req, res) => {
    const funnels = db.prepare(
      'SELECT * FROM analytics_funnels WHERE user_id = ? ORDER BY created_at DESC'
    ).all(req.user?.admin_id || req.user?.id);

    const enriched = funnels.map(f => ({
      ...f,
      steps: safeJson(f.steps, []),
      step_data: safeJson(f.step_data, []),
      drop_off_points: safeJson(f.drop_off_points, [])
    }));

    res.json({
      industry_key: req.params.industryKey,
      funnels: enriched
    });
  });

  // POST /api/analytics/funnels
  app.post('/api/analytics/funnels', requireAuth, (req, res) => {
    const { funnel_name, steps, step_data, page_id } = req.body;
    if (!funnel_name) return res.status(400).json({ error: 'funnel_name is required' });

    const id = U();
    const now = new Date().toISOString().split('T')[0];

    db.prepare(
      `INSERT INTO analytics_funnels (id, page_id, user_id, funnel_name, steps, step_data, date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      page_id || null,
      req.user?.admin_id || req.user?.id,
      funnel_name,
      safeJsonStr(steps || []),
      safeJsonStr(step_data || []),
      now
    );

    audit(req, 'analytics_funnel_created', { funnelId: id, name: funnel_name });
    res.json({ id });
  });

  // ════════════════════════════════════════════════════════════════
  //  HEATMAPS
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/heatmaps/:pageId
  app.get('/api/analytics/heatmaps/:pageId', requireAuth, (req, res) => {
    const heatmaps = db.prepare(
      'SELECT * FROM analytics_heatmaps WHERE page_id = ? ORDER BY date DESC LIMIT 30'
    ).all(req.params.pageId);

    const enriched = heatmaps.map(h => ({
      ...h,
      click_data: safeJson(h.click_data, []),
      scroll_data: safeJson(h.scroll_data, []),
      movement_data: safeJson(h.movement_data, [])
    }));

    res.json({
      page_id: req.params.pageId,
      heatmaps: enriched
    });
  });

  // POST /api/analytics/heatmaps/:pageId
  app.post('/api/analytics/heatmaps/:pageId', (req, res) => {
    try {
      const { click_data, scroll_data, movement_data, device_type, page_url } = req.body;

      const existing = db.prepare(
        'SELECT * FROM analytics_heatmaps WHERE page_id = ? AND date = ? LIMIT 1'
      ).get(req.params.pageId, new Date().toISOString().split('T')[0]);

      const now = new Date().toISOString().split('T')[0];

      if (existing) {
        const mergedClicks = [...(safeJson(existing.click_data, [])), ...(click_data || [])];
        const mergedScroll = safeJson(existing.scroll_data, []);
        scroll_data && mergedScroll.push(...scroll_data);
        const mergedMove = [...(safeJson(existing.movement_data, [])), ...(movement_data || [])];

        db.prepare(
          `UPDATE analytics_heatmaps SET
           click_data = ?, scroll_data = ?, movement_data = ?,
           total_visitors = total_visitors + 1
           WHERE id = ?`
        ).run(
          JSON.stringify(mergedClicks.slice(-5000)),
          JSON.stringify(mergedScroll.slice(-1000)),
          JSON.stringify(mergedMove.slice(-5000)),
          existing.id
        );
      } else {
        const id = U();
        db.prepare(
          `INSERT INTO analytics_heatmaps
           (id, page_id, page_url, device_type, click_data, scroll_data, movement_data, total_visitors, date)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
        ).run(
          id,
          req.params.pageId,
          page_url || '',
          device_type || 'desktop',
          JSON.stringify(click_data || []),
          JSON.stringify(scroll_data || []),
          JSON.stringify(movement_data || []),
          now
        );
      }

      res.json({ received: true });
    } catch (err) {
      console.error('Heatmap track error:', err.message);
      res.status(500).json({ error: 'Heatmap tracking failed' });
    }
  });

  // ════════════════════════════════════════════════════════════════
  //  UNIFIED ANALYTICS (the key route)
  // ════════════════════════════════════════════════════════════════

  // GET /api/analytics/unified/:industryKey
  app.get('/api/analytics/unified/:industryKey', requireAuth, (req, res) => {
    const dateRange = req.query.date_range || '30d';
    const report = generateUnifiedReport(req.params.industryKey, dateRange);
    const kpis = generateKPIs(req.params.industryKey, dateRange);

    res.json({
      industry_key: req.params.industryKey,
      date_range: dateRange,
      generated_at: report.generated_at,
      summary: {
        website: report.website,
        social: report.social,
        ecommerce: report.ecommerce,
        crm: report.crm,
        seo: report.seo,
        sales: report.sales
      },
      kpis
    });
  });

  // ════════════════════════════════════════════════════════════════
  //  KPI METRICS CRUD
  // ════════════════════════════════════════════════════════════════

  // POST /api/analytics/kpi
  app.post('/api/analytics/kpi', requireAuth, (req, res) => {
    const {
      page_id, industry_key, metric_category, metric_name,
      metric_value, metric_target, previous_value, change_pct, unit
    } = req.body;

    if (!metric_category || !metric_name) {
      return res.status(400).json({ error: 'metric_category and metric_name are required' });
    }

    const id = U();
    const now = new Date().toISOString().split('T')[0];
    const changePct = previous_value > 0
      ? parseFloat(((metric_value - previous_value) / previous_value * 100).toFixed(2))
      : 0;

    db.prepare(
      `INSERT INTO analytics_kpi_metrics
       (id, page_id, industry_key, metric_category, metric_name,
        metric_value, metric_target, previous_value, change_pct, unit, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, page_id || null, industry_key || '', metric_category, metric_name,
      safeNum(metric_value, 0), safeNum(metric_target, 0), safeNum(previous_value, 0),
      changePct, unit || '', now
    );

    audit(req, 'analytics_kpi_created', { kpiId: id, name: metric_name });
    res.json({ id });
  });

  // PUT /api/analytics/kpi/:id
  app.put('/api/analytics/kpi/:id', requireAuth, (req, res) => {
    const { metric_value, metric_target, previous_value, unit } = req.body;
    const existing = db.prepare('SELECT * FROM analytics_kpi_metrics WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'KPI not found' });

    const newValue = safeNum(metric_value, existing.metric_value);
    const prevValue = previous_value !== undefined ? safeNum(previous_value) : existing.previous_value;
    const changePct = prevValue > 0 ? parseFloat(((newValue - prevValue) / prevValue * 100).toFixed(2)) : existing.change_pct;

    db.prepare(
      `UPDATE analytics_kpi_metrics SET
       metric_value = ?, metric_target = COALESCE(?, metric_target),
       previous_value = ?, change_pct = ?, unit = COALESCE(?, unit)
       WHERE id = ?`
    ).run(newValue, metric_target !== undefined ? metric_target : null, prevValue, changePct, unit || null, req.params.id);

    res.json({ message: 'Updated' });
  });

  // DELETE /api/analytics/kpi/:id
  app.delete('/api/analytics/kpi/:id', requireAuth, (req, res) => {
    db.prepare('DELETE FROM analytics_kpi_metrics WHERE id = ?').run(req.params.id);
    res.json({ message: 'Deleted' });
  });

  // ════════════════════════════════════════════════════════════════
  //  SALES PIPELINE CRUD
  // ════════════════════════════════════════════════════════════════

  // POST /api/analytics/sales-pipeline
  app.post('/api/analytics/sales-pipeline', requireAuth, (req, res) => {
    const { page_id, industry_key, stage_name, stage_order, deal_count, deal_value, conversion_rate, avg_deal_size, avg_time_in_stage } = req.body;

    if (!industry_key || !stage_name) {
      return res.status(400).json({ error: 'industry_key and stage_name are required' });
    }

    const id = U();
    const today = new Date().toISOString().split('T')[0];

    db.prepare(
      `INSERT INTO analytics_sales_pipeline
       (id, page_id, industry_key, stage_name, stage_order, deal_count, deal_value,
        conversion_rate, avg_deal_size, avg_time_in_stage, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, page_id || null, industry_key, stage_name,
      parseInt(stage_order) || 0,
      parseInt(deal_count) || 0,
      safeNum(deal_value, 0),
      safeNum(conversion_rate, 0),
      safeNum(avg_deal_size, 0),
      parseInt(avg_time_in_stage) || 0,
      today
    );

    res.json({ id });
  });

  // ════════════════════════════════════════════════════════════════
  //  SALES REP CRUD
  // ════════════════════════════════════════════════════════════════

  // POST /api/analytics/sales-reps
  app.post('/api/analytics/sales-reps', requireAuth, (req, res) => {
    const {
      page_id, user_id, user_name, deals_won, deals_lost, total_value,
      avg_deal_size, activities_count, calls_made, emails_sent, meetings_held
    } = req.body;

    if (!user_id || !user_name) {
      return res.status(400).json({ error: 'user_id and user_name are required' });
    }

    const id = U();
    const today = new Date().toISOString().split('T')[0];
    const totalDeals = (parseInt(deals_won) || 0) + (parseInt(deals_lost) || 0);
    const conversionRate = totalDeals > 0 ? parseFloat(((parseInt(deals_won) || 0) / totalDeals * 100).toFixed(2)) : 0;

    db.prepare(
      `INSERT INTO analytics_sales_rep
       (id, page_id, user_id, user_name, deals_won, deals_lost, total_value,
        avg_deal_size, conversion_rate, activities_count, calls_made, emails_sent, meetings_held, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id, page_id || null, user_id, user_name,
      parseInt(deals_won) || 0, parseInt(deals_lost) || 0,
      safeNum(total_value, 0),
      safeNum(avg_deal_size, 0),
      conversionRate,
      parseInt(activities_count) || 0,
      parseInt(calls_made) || 0,
      parseInt(emails_sent) || 0,
      parseInt(meetings_held) || 0,
      today
    );

    res.json({ id });
  });

  console.log('[AnalyticsAdvanced] Patch loaded — 9 tables, 30+ routes active');
}

// ════════════════════════════════════════════════════════════════
//  EXPORTS
// ════════════════════════════════════════════════════════════════

module.exports = {
  schema,
  seed,
  init,
  // Helper functions
  calculateConversionRate,
  generateUnifiedReport,
  generateKPIs,
  calculateFunnelConversion,
  calculateRepPerformance,
  parseDateRange,
  safeNum,
  safeJson
};
