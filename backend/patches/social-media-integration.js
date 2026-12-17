// ============================================================
//  BOOKME BACKEND — Social Media Integration Module
// ============================================================
//  Comprehensive multi-platform social media management supporting
//  8 platforms: Facebook, Instagram, LinkedIn, YouTube, Twitter/X,
//  Pinterest, TikTok, WhatsApp Business.
//
//  Loaded by server.js via:
//    const sm = require('./patches/social-media-integration.js');
//    db.exec(sm.schema()); sm.seed(db);
//    sm.init(app, db, auth, audit, uuidv4);
// ============================================================

'use strict';

const { v4: uuidv4 } = require('uuid');

// ════════════════════════════════════════════════════════════════
//  DATABASE SCHEMA
// ════════════════════════════════════════════════════════════════
function schema() {
  return `
CREATE TABLE IF NOT EXISTS social_platforms (
  id TEXT PRIMARY KEY,
  platform_name TEXT NOT NULL UNIQUE,
  platform_key TEXT NOT NULL UNIQUE,
  icon TEXT DEFAULT '',
  color TEXT DEFAULT '#000',
  max_post_length INTEGER DEFAULT 280,
  supports_image INTEGER DEFAULT 1,
  supports_video INTEGER DEFAULT 0,
  supports_carousel INTEGER DEFAULT 0,
  supports_stories INTEGER DEFAULT 0,
  supports_reels INTEGER DEFAULT 0,
  supports_polls INTEGER DEFAULT 0,
  api_version TEXT DEFAULT '',
  rate_limit_per_hour INTEGER DEFAULT 100,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS social_accounts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  platform_id TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_handle TEXT DEFAULT '',
  account_type TEXT DEFAULT 'business',
  access_token TEXT DEFAULT '',
  refresh_token TEXT DEFAULT '',
  token_expires_at TEXT,
  profile_image_url TEXT DEFAULT '',
  cover_image_url TEXT DEFAULT '',
  followers_count INTEGER DEFAULT 0,
  following_count INTEGER DEFAULT 0,
  posts_count INTEGER DEFAULT 0,
  engagement_rate REAL DEFAULT 0,
  verification_status TEXT DEFAULT 'unverified',
  page_id TEXT,
  is_active INTEGER DEFAULT 1,
  last_synced_at TEXT,
  connected_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (platform_id) REFERENCES social_platforms(id)
);

CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  account_id TEXT NOT NULL,
  platform_id TEXT NOT NULL,
  content TEXT NOT NULL,
  media_urls TEXT DEFAULT '[]',
  media_type TEXT DEFAULT 'image',
  post_type TEXT DEFAULT 'post',
  hashtags TEXT DEFAULT '[]',
  mentions TEXT DEFAULT '[]',
  link_url TEXT DEFAULT '',
  call_to_action TEXT DEFAULT '',
  scheduled_at TEXT,
  published_at TEXT,
  status TEXT DEFAULT 'draft',
  platform_post_id TEXT DEFAULT '',
  platform_post_url TEXT DEFAULT '',
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  shares_count INTEGER DEFAULT 0,
  views_count INTEGER DEFAULT 0,
  reach_count INTEGER DEFAULT 0,
  engagement_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  conversion_count INTEGER DEFAULT 0,
  sentiment_score REAL DEFAULT 0,
  tags TEXT DEFAULT '[]',
  campaign_id TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (account_id) REFERENCES social_accounts(id),
  FOREIGN KEY (platform_id) REFERENCES social_platforms(id)
);

CREATE TABLE IF NOT EXISTS social_campaigns (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  campaign_name TEXT NOT NULL,
  description TEXT DEFAULT '',
  objective TEXT DEFAULT 'awareness',
  start_date TEXT,
  end_date TEXT,
  budget REAL DEFAULT 0,
  spent REAL DEFAULT 0,
  target_audience TEXT DEFAULT '{}',
  platforms TEXT DEFAULT '[]',
  status TEXT DEFAULT 'draft',
  total_reach INTEGER DEFAULT 0,
  total_engagement INTEGER DEFAULT 0,
  total_clicks INTEGER DEFAULT 0,
  total_conversions INTEGER DEFAULT 0,
  roi REAL DEFAULT 0,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS social_content_calendar (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  title TEXT NOT NULL,
  content TEXT DEFAULT '',
  media_urls TEXT DEFAULT '[]',
  platforms TEXT DEFAULT '[]',
  scheduled_date TEXT NOT NULL,
  scheduled_time TEXT,
  status TEXT DEFAULT 'scheduled',
  post_id TEXT,
  recurring_rule TEXT DEFAULT '',
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS social_analytics (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  platform_id TEXT NOT NULL,
  metric_type TEXT NOT NULL,
  metric_value REAL DEFAULT 0,
  metric_data TEXT DEFAULT '{}',
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (account_id) REFERENCES social_accounts(id),
  FOREIGN KEY (platform_id) REFERENCES social_platforms(id)
);

CREATE TABLE IF NOT EXISTS social_competitors (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  platform_id TEXT NOT NULL,
  competitor_handle TEXT NOT NULL,
  competitor_name TEXT DEFAULT '',
  followers_count INTEGER DEFAULT 0,
  posts_count INTEGER DEFAULT 0,
  engagement_rate REAL DEFAULT 0,
  top_content TEXT DEFAULT '[]',
  last_tracked_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (platform_id) REFERENCES social_platforms(id)
);

CREATE TABLE IF NOT EXISTS social_listening (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  user_id TEXT,
  keyword TEXT NOT NULL,
  platforms TEXT DEFAULT '[]',
  sentiment_positive REAL DEFAULT 0,
  sentiment_neutral REAL DEFAULT 0,
  sentiment_negative REAL DEFAULT 0,
  mention_count INTEGER DEFAULT 0,
  reach_count INTEGER DEFAULT 0,
  top_posts TEXT DEFAULT '[]',
  date TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS social_webhooks (
  id TEXT PRIMARY KEY,
  platform_id TEXT NOT NULL,
  account_id TEXT,
  webhook_url TEXT NOT NULL,
  webhook_secret TEXT DEFAULT '',
  events TEXT DEFAULT '[]',
  is_active INTEGER DEFAULT 1,
  last_received_at TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (platform_id) REFERENCES social_platforms(id),
  FOREIGN KEY (account_id) REFERENCES social_accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_social_accounts_platform ON social_accounts(platform_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_page ON social_accounts(page_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_status ON social_posts(status);
CREATE INDEX IF NOT EXISTS idx_social_posts_platform ON social_posts(platform_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_scheduled ON social_posts(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_social_posts_campaign ON social_posts(campaign_id);
CREATE INDEX IF NOT EXISTS idx_social_campaigns_page ON social_campaigns(page_id);
CREATE INDEX IF NOT EXISTS idx_social_analytics_account ON social_analytics(account_id);
CREATE INDEX IF NOT EXISTS idx_social_analytics_date ON social_analytics(date);
CREATE INDEX IF NOT EXISTS idx_social_calendar_page ON social_content_calendar(page_id);
CREATE INDEX IF NOT EXISTS idx_social_calendar_date ON social_content_calendar(scheduled_date);
`;
}

// ════════════════════════════════════════════════════════════════
//  SEED DATA — 8 Social Platforms
// ════════════════════════════════════════════════════════════════
function seed(db) {
  const pid = 'default';
  const now = new Date().toISOString();

  function uid(prefix) { return prefix + '-' + uuidv4().slice(0, 8); }

  function ins(table, obj) {
    const keys = Object.keys(obj);
    const vals = Object.values(obj);
    const placeholders = keys.map(() => '?').join(',');
    try {
      db.prepare(`INSERT OR IGNORE INTO ${table} (${keys.join(',')}) VALUES (${placeholders})`).run(...vals);
    } catch (_) { /* skip */ }
  }

  const platforms = [
    {
      platform_name: 'Facebook',
      platform_key: 'facebook',
      icon: 'f',
      color: '#1877F2',
      max_post_length: 63206,
      supports_image: 1, supports_video: 1, supports_carousel: 1,
      supports_stories: 1, supports_reels: 0, supports_polls: 1,
      api_version: 'v18.0', rate_limit_per_hour: 200
    },
    {
      platform_name: 'Instagram',
      platform_key: 'instagram',
      icon: 'camera',
      color: '#E4405F',
      max_post_length: 2200,
      supports_image: 1, supports_video: 1, supports_carousel: 1,
      supports_stories: 1, supports_reels: 1, supports_polls: 1,
      api_version: 'v18.0', rate_limit_per_hour: 200
    },
    {
      platform_name: 'LinkedIn',
      platform_key: 'linkedin',
      icon: 'in',
      color: '#0A66C2',
      max_post_length: 3000,
      supports_image: 1, supports_video: 1, supports_carousel: 0,
      supports_stories: 0, supports_reels: 0, supports_polls: 1,
      api_version: 'v2', rate_limit_per_hour: 100
    },
    {
      platform_name: 'YouTube',
      platform_key: 'youtube',
      icon: 'play',
      color: '#FF0000',
      max_post_length: 5000,
      supports_image: 1, supports_video: 1, supports_carousel: 0,
      supports_stories: 0, supports_reels: 0, supports_polls: 0,
      api_version: 'v3', rate_limit_per_hour: 50
    },
    {
      platform_name: 'Twitter',
      platform_key: 'twitter',
      icon: 'bird',
      color: '#1DA1F2',
      max_post_length: 280,
      supports_image: 1, supports_video: 1, supports_carousel: 0,
      supports_stories: 1, supports_reels: 0, supports_polls: 1,
      api_version: 'v2', rate_limit_per_hour: 300
    },
    {
      platform_name: 'Pinterest',
      platform_key: 'pinterest',
      icon: 'p',
      color: '#BD081C',
      max_post_length: 500,
      supports_image: 1, supports_video: 1, supports_carousel: 1,
      supports_stories: 0, supports_reels: 0, supports_polls: 0,
      api_version: 'v5', rate_limit_per_hour: 100
    },
    {
      platform_name: 'TikTok',
      platform_key: 'tiktok',
      icon: 'music',
      color: '#000000',
      max_post_length: 2200,
      supports_image: 1, supports_video: 1, supports_carousel: 0,
      supports_stories: 0, supports_reels: 1, supports_polls: 1,
      api_version: 'v2', rate_limit_per_hour: 100
    },
    {
      platform_name: 'WhatsApp Business',
      platform_key: 'whatsapp',
      icon: 'chat',
      color: '#25D366',
      max_post_length: 65536,
      supports_image: 1, supports_video: 1, supports_carousel: 0,
      supports_stories: 1, supports_reels: 0, supports_polls: 1,
      api_version: 'v17.0', rate_limit_per_hour: 1000
    }
  ];

  for (const p of platforms) {
    ins('social_platforms', {
      id: uid('plat'), page_id: pid,
      ...p,
      active: 1,
      created_at: now
    });
  }

  // Seed a sample connected account for demonstration
  const fbPlatform = db.prepare("SELECT id FROM social_platforms WHERE platform_key = 'facebook'").get();
  if (fbPlatform) {
    ins('social_accounts', {
      id: uid('acct'),
      page_id: pid,
      user_id: 'user-admin',
      platform_id: fbPlatform.id,
      account_name: 'Demo Business Page',
      account_handle: '@demobusiness',
      account_type: 'business',
      access_token: '',
      refresh_token: '',
      profile_image_url: '',
      cover_image_url: '',
      followers_count: 12500,
      following_count: 450,
      posts_count: 320,
      engagement_rate: 3.8,
      verification_status: 'verified',
      is_active: 1,
      last_synced_at: now,
      connected_at: now
    });
  }
}

// ════════════════════════════════════════════════════════════════
//  HELPER FUNCTIONS
// ════════════════════════════════════════════════════════════════

function getPlatformCapabilities(platformKey) {
  const caps = {
    facebook: {
      maxPostLength: 63206, supportsImage: true, supportsVideo: true,
      supportsCarousel: true, supportsStories: true, supportsReels: false,
      supportsPolls: true, rateLimitPerHour: 200, characterReserved: 0,
      hashtagLimit: 30, mentionLimit: 50, bestPostTimes: ['09:00', '13:00', '15:00', '19:00'],
      mediaFormats: ['jpg', 'png', 'gif', 'mp4', 'mov'], maxVideoSize: '4GB'
    },
    instagram: {
      maxPostLength: 2200, supportsImage: true, supportsVideo: true,
      supportsCarousel: true, supportsStories: true, supportsReels: true,
      supportsPolls: true, rateLimitPerHour: 200, characterReserved: 30,
      hashtagLimit: 30, mentionLimit: 20, bestPostTimes: ['08:00', '12:00', '17:00', '20:00'],
      mediaFormats: ['jpg', 'png', 'mp4'], maxVideoSize: '650MB'
    },
    linkedin: {
      maxPostLength: 3000, supportsImage: true, supportsVideo: true,
      supportsCarousel: false, supportsStories: false, supportsReels: false,
      supportsPolls: true, rateLimitPerHour: 100, characterReserved: 150,
      hashtagLimit: 5, mentionLimit: 10, bestPostTimes: ['08:00', '10:00', '12:00', '17:00'],
      mediaFormats: ['jpg', 'png', 'gif', 'mp4', 'pdf'], maxVideoSize: '5GB'
    },
    youtube: {
      maxPostLength: 5000, supportsImage: true, supportsVideo: true,
      supportsCarousel: false, supportsStories: false, supportsReels: false,
      supportsPolls: false, rateLimitPerHour: 50, characterReserved: 100,
      hashtagLimit: 15, mentionLimit: 0, bestPostTimes: ['12:00', '15:00', '18:00', '20:00'],
      mediaFormats: ['mp4', 'mov', 'avi'], maxVideoSize: '256GB'
    },
    twitter: {
      maxPostLength: 280, supportsImage: true, supportsVideo: true,
      supportsCarousel: false, supportsStories: true, supportsReels: false,
      supportsPolls: true, rateLimitPerHour: 300, characterReserved: 0,
      hashtagLimit: 2, mentionLimit: 10, bestPostTimes: ['09:00', '12:00', '15:00', '18:00'],
      mediaFormats: ['jpg', 'png', 'gif', 'mp4'], maxVideoSize: '512MB'
    },
    pinterest: {
      maxPostLength: 500, supportsImage: true, supportsVideo: true,
      supportsCarousel: true, supportsStories: false, supportsReels: false,
      supportsPolls: false, rateLimitPerHour: 100, characterReserved: 125,
      hashtagLimit: 20, mentionLimit: 0, bestPostTimes: ['08:00', '13:00', '19:00', '21:00'],
      mediaFormats: ['jpg', 'png', 'gif', 'mp4'], maxVideoSize: '2GB'
    },
    tiktok: {
      maxPostLength: 2200, supportsImage: true, supportsVideo: true,
      supportsCarousel: false, supportsStories: false, supportsReels: true,
      supportsPolls: true, rateLimitPerHour: 100, characterReserved: 0,
      hashtagLimit: 5, mentionLimit: 10, bestPostTimes: ['10:00', '14:00', '17:00', '20:00'],
      mediaFormats: ['mp4', 'mov'], maxVideoSize: '287.6MB'
    },
    whatsapp: {
      maxPostLength: 65536, supportsImage: true, supportsVideo: true,
      supportsCarousel: false, supportsStories: true, supportsReels: false,
      supportsPolls: true, rateLimitPerHour: 1000, characterReserved: 0,
      hashtagLimit: 0, mentionLimit: 256, bestPostTimes: ['10:00', '13:00', '16:00', '19:00'],
      mediaFormats: ['jpg', 'png', 'mp4', 'pdf', 'doc'], maxVideoSize: '16MB'
    }
  };
  return caps[platformKey] || null;
}

function formatPostForPlatform(content, platformKey, mediaUrls) {
  const platform = db.prepare(
    "SELECT * FROM social_platforms WHERE platform_key = ? AND active = 1"
  ).get(platformKey);
  if (!platform) return { formatted: content, truncated: false };

  const maxLen = platform.max_post_length;
  const caps = getPlatformCapabilities(platformKey);
  let formatted = content;
  let truncated = false;

  if (content.length > maxLen) {
    formatted = content.substring(0, maxLen - 3) + '...';
    truncated = true;
  }

  const mediaSnippet = (Array.isArray(mediaUrls) && mediaUrls.length > 0)
    ? `\n\n[${mediaUrls.length} media file(s) attached]`
    : '';
  formatted = formatted + mediaSnippet;

  return {
    formatted,
    truncated,
    characterCount: content.length,
    maxLength: maxLen,
    remaining: Math.max(0, maxLen - content.length),
    hashtagCount: (formatted.match(/#\w+/g) || []).length,
    mentionCount: (formatted.match(/@\w+/g) || []).length,
    mediaAttached: Array.isArray(mediaUrls) ? mediaUrls.length : 0
  };
}

function calculateEngagementRate(accountId) {
  const account = db.prepare('SELECT * FROM social_accounts WHERE id = ?').get(accountId);
  if (!account) return 0;

  const followers = account.followers_count || 1;
  const totalEngagement = (
    (account.posts_count || 0) * (account.engagement_rate || 0)
  );
  return Math.round((totalEngagement / followers) * 10000) / 100;
}

function generateContentSuggestions(platformKey, industryKey, accountId) {
  const suggestions = {
    facebook: [
      'Share a customer success story with before/after photos',
      'Post a behind-the-scenes look at your team',
      'Run a poll asking your audience a relevant question',
      'Share an industry tip or quick tutorial',
      'Post a product highlight with limited-time offer'
    ],
    instagram: [
      'Post a carousel with tips related to your industry',
      'Share a Reel showing your product/service in action',
      'Post a Story poll or question sticker',
      'Share user-generated content with credit',
      'Post a before/after transformation series'
    ],
    linkedin: [
      'Share a thought leadership post about industry trends',
      'Post about your company culture or team achievements',
      'Share an article with your professional take',
      'Post a case study or client success story',
      'Share a job opening or company update'
    ],
    youtube: [
      'Create a tutorial or how-to video',
      'Post a product review or unboxing',
      'Share a vlog-style behind-the-scenes video',
      'Create a compilation of top tips in your niche',
      'Post a Q&A or interview format video'
    ],
    twitter: [
      'Share a quick industry news reaction',
      'Post a thread with 3-5 actionable tips',
      'Engage with a trending topic in your industry',
      'Share a poll to spark discussion',
      'Post a quote or insight from your latest content'
    ],
    pinterest: [
      'Create a pin for a step-by-step tutorial',
      'Pin an infographic with useful statistics',
      'Share a product roundup or gift guide',
      'Pin before/after inspiration images',
      'Create seasonal or trending boards'
    ],
    tiktok: [
      'Create a trending challenge related to your niche',
      'Post a quick tip or hack video',
      'Share a day-in-the-life content series',
      'Create an educational snippet under 60 seconds',
      'Post a duet or stitch responding to popular content'
    ],
    whatsapp: [
      'Send a personalized offer to your contact list',
      'Share a product catalog update with images',
      'Send a reminder about an upcoming event',
      'Share a testimonial or review from a client',
      'Send a broadcast with exclusive deals'
    ]
  };

  const platformSuggestions = suggestions[platformKey] || [];
  if (industryKey) {
    const industrySpecific = {
      healthcare: ['Share wellness tips', 'Post health awareness content', 'Share patient success stories'],
      technology: ['Share a tech tip or tutorial', 'Post about latest product updates', 'Share industry news analysis'],
      retail: ['Post flash sale announcements', 'Share new arrivals', 'Post styling tips or how-tos'],
      education: ['Share a learning tip', 'Post course highlights', 'Share student success stories']
    };
    return [...platformSuggestions, ...(industrySpecific[industryKey] || [])];
  }
  return platformSuggestions;
}

function analyzeSentiment(text) {
  const positiveWords = ['great', 'amazing', 'awesome', 'love', 'excellent', 'fantastic', 'wonderful', 'happy', 'best', 'good', 'perfect', 'beautiful', 'outstanding', 'impressive', 'recommend'];
  const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'poor', 'worst', 'hate', 'disappointing', 'frustrated', 'angry', 'broken', 'useless', 'waste', 'never', 'avoid'];
  const neutralWords = ['okay', 'fine', 'average', 'normal', 'standard', 'acceptable', 'decent'];

  const lower = text.toLowerCase();
  let posScore = 0, negScore = 0, neuScore = 0;

  for (const w of positiveWords) { if (lower.includes(w)) posScore++; }
  for (const w of negativeWords) { if (lower.includes(w)) negScore++; }
  for (const w of neutralWords) { if (lower.includes(w)) neuScore++; }

  const total = posScore + negScore + neuScore || 1;
  const sentiment = {
    positive: Math.round((posScore / total) * 100),
    neutral: Math.round((neuScore / total) * 100),
    negative: Math.round((negScore / total) * 100),
    overall: posScore > negScore ? 'positive' : (negScore > posScore ? 'negative' : 'neutral'),
    confidence: Math.round((Math.max(posScore, negScore, neuScore) / total) * 100)
  };
  return sentiment;
}

function getIndustryBestTimes(industryKey) {
  const defaults = {
    monday: { morning: '09:00', afternoon: '13:00', evening: '18:00' },
    tuesday: { morning: '09:00', afternoon: '14:00', evening: '19:00' },
    wednesday: { morning: '10:00', afternoon: '13:00', evening: '18:00' },
    thursday: { morning: '09:00', afternoon: '14:00', evening: '19:00' },
    friday: { morning: '09:00', afternoon: '12:00', evening: '17:00' },
    saturday: { morning: '10:00', afternoon: '14:00', evening: '16:00' },
    sunday: { morning: '11:00', afternoon: '15:00', evening: '18:00' }
  };

  const industryOverrides = {
    retail: {
      monday: { morning: '08:00', afternoon: '12:00', evening: '19:00' },
      saturday: { morning: '09:00', afternoon: '13:00', evening: '20:00' }
    },
    food: {
      monday: { morning: '07:00', afternoon: '11:30', evening: '17:30' },
      tuesday: { morning: '07:00', afternoon: '12:00', evening: '18:00' }
    },
    healthcare: {
      monday: { morning: '08:00', afternoon: '12:00', evening: '18:00' },
      wednesday: { morning: '08:00', afternoon: '13:00', evening: '17:00' }
    },
    b2b: {
      monday: { morning: '08:00', afternoon: '11:00', evening: '16:00' },
      friday: { morning: '08:00', afternoon: '10:00', evening: '15:00' }
    },
    entertainment: {
      wednesday: { morning: '10:00', afternoon: '15:00', evening: '20:00' },
      friday: { morning: '10:00', afternoon: '14:00', evening: '21:00' },
      saturday: { morning: '11:00', afternoon: '15:00', evening: '22:00' }
    }
  };

  const overrides = industryOverrides[industryKey] || {};
  return { ...defaults, ...overrides };
}

function resolvePageId(req) {
  try {
    const fromBody = (req.body && req.body.page_id);
    const fromQuery = (req.query && req.query.page_id);
    const fromApp = (req.app && req.app.locals && req.app.locals.pageId);
    if (fromBody) return fromBody;
    if (fromQuery) return fromQuery;
    if (fromApp) return fromApp;
  } catch (_) { /* noop */ }
  return 'default';
}

// ════════════════════════════════════════════════════════════════
//  INIT — Route Registration
// ════════════════════════════════════════════════════════════════
function init(application, db, auth, audit, _uuidv4) {
  const app = application;
  const U = _uuidv4 || uuidv4;

  if (!app || !db) {
    console.warn('  social-media-integration: host app/db not found, skipping route registration.');
    return;
  }

  // ── Local helpers ────────────────────────────────────────────
  function json(res, data, statusCode) {
    res.status(statusCode || 200).json(data);
  }
  function errorJson(res, message, statusCode) {
    res.status(statusCode || 400).json({ error: message });
  }

  function requireAuth(req, res, next) {
    if (typeof auth === 'function') return auth(req, res, next);
    req.user = { id: 'system', role: 'admin' };
    next();
  }

  function registerRoute(method, urlPattern, handler) {
    try {
      if (typeof app[method] === 'function') {
        app[method](urlPattern, handler);
      }
    } catch (_) { /* framework may differ */ }
  }

  function logAudit(req, action, targetType, targetId, details) {
    try { if (typeof audit === 'function') audit(req, action, targetType, targetId, details || {}); } catch (_) {}
  }

  // ============================================================
  //  PLATFORM MANAGEMENT
  // ============================================================

  // GET /api/social/platforms
  registerRoute('get', '/api/social/platforms', requireAuth, (req, res) => {
    const rows = db.prepare('SELECT * FROM social_platforms WHERE active = 1 ORDER BY platform_name').all();
    json(res, rows);
  });

  // GET /api/social/platforms/:id
  registerRoute('get', '/api/social/platforms/:id', requireAuth, (req, res) => {
    const row = db.prepare('SELECT * FROM social_platforms WHERE id = ?').get(req.params.id);
    if (!row) return errorJson(res, 'Platform not found', 404);
    json(res, row);
  });

  // ============================================================
  //  ACCOUNT MANAGEMENT
  // ============================================================

  // POST /api/social/accounts/connect
  registerRoute('post', '/api/social/accounts/connect', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { platform_id, account_name, account_handle, account_type } = req.body || {};
    if (!platform_id || !account_name) {
      return errorJson(res, 'platform_id and account_name are required');
    }
    const platform = db.prepare('SELECT * FROM social_platforms WHERE id = ?').get(platform_id);
    if (!platform) return errorJson(res, 'Platform not found', 404);

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO social_accounts (id, page_id, user_id, platform_id, account_name,
        account_handle, account_type, access_token, refresh_token,
        profile_image_url, cover_image_url, connected_at, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, '', '', '', '', ?, 1)
    `).run(id, pid, (req.user && req.user.id) || 'system', platform_id,
      account_name, account_handle || '', account_type || 'business', now);

    logAudit(req, 'connect_social_account', 'social_account', id, { platform_id, account_name });
    json(res, { id, platform_id, account_name, account_handle, status: 'connected' }, 201);
  });

  // GET /api/social/accounts
  registerRoute('get', '/api/social/accounts', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(`
      SELECT a.*, p.platform_name, p.platform_key, p.icon, p.color
      FROM social_accounts a
      JOIN social_platforms p ON p.id = a.platform_id
      WHERE a.page_id = ? AND a.is_active = 1
      ORDER BY a.connected_at DESC
    `).all(pid);
    json(res, rows);
  });

  // GET /api/social/accounts/:id
  registerRoute('get', '/api/social/accounts/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(`
      SELECT a.*, p.platform_name, p.platform_key, p.icon, p.color
      FROM social_accounts a
      JOIN social_platforms p ON p.id = a.platform_id
      WHERE a.id = ? AND a.page_id = ?
    `).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Account not found', 404);
    json(res, row);
  });

  // PUT /api/social/accounts/:id
  registerRoute('put', '/api/social/accounts/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE social_accounts SET
        account_name = COALESCE(?, account_name),
        account_handle = COALESCE(?, account_handle),
        account_type = COALESCE(?, account_type),
        access_token = COALESCE(?, access_token),
        refresh_token = COALESCE(?, refresh_token),
        token_expires_at = COALESCE(?, token_expires_at),
        profile_image_url = COALESCE(?, profile_image_url),
        cover_image_url = COALESCE(?, cover_image_url),
        is_active = COALESCE(?, is_active)
      WHERE id = ? AND page_id = ?
    `).run(
      data.account_name, data.account_handle, data.account_type,
      data.access_token, data.refresh_token, data.token_expires_at,
      data.profile_image_url, data.cover_image_url, data.is_active,
      req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Account not found', 404);
    logAudit(req, 'update_social_account', 'social_account', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/accounts/:id
  registerRoute('delete', '/api/social/accounts/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare(
      'UPDATE social_accounts SET is_active = 0 WHERE id = ? AND page_id = ?'
    ).run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Account not found', 404);
    logAudit(req, 'disconnect_social_account', 'social_account', req.params.id);
    json(res, { disconnected: true });
  });

  // POST /api/social/accounts/:id/sync
  registerRoute('post', '/api/social/accounts/:id/sync', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const account = db.prepare(
      'SELECT * FROM social_accounts WHERE id = ? AND page_id = ? AND is_active = 1'
    ).get(req.params.id, pid);
    if (!account) return errorJson(res, 'Account not found', 404);

    const now = new Date().toISOString();
    db.prepare(
      'UPDATE social_accounts SET last_synced_at = ? WHERE id = ?'
    ).run(now, req.params.id);

    // Simulated sync - in production, this would call platform APIs
    const syncedData = {
      followers_count: account.followers_count + Math.floor(Math.random() * 10),
      following_count: account.following_count,
      posts_count: account.posts_count + (Math.random() > 0.8 ? 1 : 0),
      engagement_rate: +(account.engagement_rate + (Math.random() - 0.5) * 0.2).toFixed(2),
      last_synced_at: now
    };

    logAudit(req, 'sync_social_account', 'social_account', req.params.id, syncedData);
    json(res, { id: account.id, synced: true, ...syncedData });
  });

  // ============================================================
  //  POST MANAGEMENT
  // ============================================================

  // POST /api/social/posts
  registerRoute('post', '/api/social/posts', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { account_id, content, platform_id, media_urls, media_type, post_type,
            hashtags, mentions, link_url, call_to_action, scheduled_at, status,
            campaign_id, tags } = data;

    if (!account_id || !content || !platform_id) {
      return errorJson(res, 'account_id, content, and platform_id are required');
    }

    const account = db.prepare('SELECT * FROM social_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
    if (!account) return errorJson(res, 'Account not found', 404);

    const id = U();
    const now = new Date().toISOString();
    const postStatus = status || (scheduled_at ? 'scheduled' : 'draft');

    db.prepare(`
      INSERT INTO social_posts (id, page_id, user_id, account_id, platform_id,
        content, media_urls, media_type, post_type, hashtags, mentions,
        link_url, call_to_action, scheduled_at, status, campaign_id, tags,
        created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      id, pid, (req.user && req.user.id) || 'system', account_id, platform_id,
      content,
      JSON.stringify(Array.isArray(media_urls) ? media_urls : []),
      media_type || 'image', post_type || 'post',
      JSON.stringify(Array.isArray(hashtags) ? hashtags : []),
      JSON.stringify(Array.isArray(mentions) ? mentions : []),
      link_url || '', call_to_action || '',
      scheduled_at || null, postStatus,
      campaign_id || null,
      JSON.stringify(Array.isArray(tags) ? tags : []),
      now, now
    );

    logAudit(req, 'create_social_post', 'social_post', id, { platform_id, status: postStatus });
    json(res, { id, status: postStatus }, 201);
  });

  // GET /api/social/posts
  registerRoute('get', '/api/social/posts', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { status, platform, account_id, campaign_id, from_date, to_date, limit, offset } = req.query;

    let where = 'WHERE p.page_id = ?';
    const params = [pid];

    if (status) { where += ' AND p.status = ?'; params.push(status); }
    if (platform) { where += ' AND p.platform_id = ?'; params.push(platform); }
    if (account_id) { where += ' AND p.account_id = ?'; params.push(account_id); }
    if (campaign_id) { where += ' AND p.campaign_id = ?'; params.push(campaign_id); }
    if (from_date) { where += ' AND p.created_at >= ?'; params.push(from_date); }
    if (to_date) { where += ' AND p.created_at <= ?'; params.push(to_date); }

    const limitNum = parseInt(limit) || 50;
    const offsetNum = parseInt(offset) || 0;

    const rows = db.prepare(`
      SELECT p.*, pl.platform_name, pl.platform_key, pl.icon, pl.color,
        a.account_name, a.account_handle
      FROM social_posts p
      JOIN social_platforms pl ON pl.id = p.platform_id
      LEFT JOIN social_accounts a ON a.id = p.account_id
      ${where}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `).all(...params, limitNum, offsetNum);

    const total = db.prepare(`
      SELECT count(*) as c FROM social_posts p ${where}
    `).get(...params);

    json(res, { posts: rows, total: total.c, limit: limitNum, offset: offsetNum });
  });

  // GET /api/social/posts/:id
  registerRoute('get', '/api/social/posts/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare(`
      SELECT p.*, pl.platform_name, pl.platform_key, pl.icon, pl.color,
        a.account_name, a.account_handle
      FROM social_posts p
      JOIN social_platforms pl ON pl.id = p.platform_id
      LEFT JOIN social_accounts a ON a.id = p.account_id
      WHERE p.id = ? AND p.page_id = ?
    `).get(req.params.id, pid);
    if (!row) return errorJson(res, 'Post not found', 404);
    json(res, row);
  });

  // PUT /api/social/posts/:id
  registerRoute('put', '/api/social/posts/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE social_posts SET
        content = COALESCE(?, content),
        media_urls = COALESCE(?, media_urls),
        media_type = COALESCE(?, media_type),
        hashtags = COALESCE(?, hashtags),
        mentions = COALESCE(?, mentions),
        link_url = COALESCE(?, link_url),
        call_to_action = COALESCE(?, call_to_action),
        scheduled_at = COALESCE(?, scheduled_at),
        status = COALESCE(?, status),
        tags = COALESCE(?, tags),
        updated_at = ?
      WHERE id = ? AND page_id = ?
    `).run(
      data.content, data.media_urls, data.media_type,
      data.hashtags, data.mentions, data.link_url, data.call_to_action,
      data.scheduled_at, data.status, data.tags,
      new Date().toISOString(),
      req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Post not found', 404);
    logAudit(req, 'update_social_post', 'social_post', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/posts/:id
  registerRoute('delete', '/api/social/posts/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare('DELETE FROM social_posts WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Post not found', 404);
    logAudit(req, 'delete_social_post', 'social_post', req.params.id);
    json(res, { deleted: true });
  });

  // POST /api/social/posts/:id/publish
  registerRoute('post', '/api/social/posts/:id/publish', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const post = db.prepare('SELECT * FROM social_posts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!post) return errorJson(res, 'Post not found', 404);
    if (post.status === 'published') return errorJson(res, 'Post already published', 400);

    const now = new Date().toISOString();
    db.prepare(
      "UPDATE social_posts SET status = 'published', published_at = ?, updated_at = ? WHERE id = ?"
    ).run(now, now, req.params.id);

    // Update account post count
    db.prepare(
      'UPDATE social_accounts SET posts_count = posts_count + 1 WHERE id = ?'
    ).run(post.account_id);

    logAudit(req, 'publish_social_post', 'social_post', req.params.id, { platform_id: post.platform_id });
    json(res, { id: post.id, status: 'published', published_at: now });
  });

  // POST /api/social/posts/:id/schedule
  registerRoute('post', '/api/social/posts/:id/schedule', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { scheduled_at } = req.body || {};
    if (!scheduled_at) return errorJson(res, 'scheduled_at is required');

    const post = db.prepare('SELECT * FROM social_posts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!post) return errorJson(res, 'Post not found', 404);

    db.prepare(
      "UPDATE social_posts SET status = 'scheduled', scheduled_at = ?, updated_at = ? WHERE id = ?"
    ).run(scheduled_at, new Date().toISOString(), req.params.id);

    // Also add to content calendar
    const calId = U();
    const schedDate = scheduled_at.split('T')[0];
    const schedTime = scheduled_at.split('T')[1] ? scheduled_at.split('T')[1].substring(0, 5) : null;
    db.prepare(`
      INSERT OR REPLACE INTO social_content_calendar (id, page_id, user_id, title, content,
        media_urls, platforms, scheduled_date, scheduled_time, status, post_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)
    `).run(calId, pid, (req.user && req.user.id) || 'system',
      post.content.substring(0, 80) + '...', post.content,
      post.media_urls, JSON.stringify([post.platform_id]),
      schedDate, schedTime, req.params.id);

    logAudit(req, 'schedule_social_post', 'social_post', req.params.id, { scheduled_at });
    json(res, { id: post.id, status: 'scheduled', scheduled_at, calendar_id: calId });
  });

  // POST /api/social/posts/bulk-schedule
  registerRoute('post', '/api/social/posts/bulk-schedule', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { posts, base_time } = req.body || {};
    if (!Array.isArray(posts) || posts.length === 0) {
      return errorJson(res, 'posts array is required');
    }

    const results = [];
    const now = new Date().toISOString();

    for (let i = 0; i < posts.length; i++) {
      const p = posts[i];
      if (!p.content || !p.platform_id || !p.account_id) continue;

      const scheduledAt = p.scheduled_at || base_time || null;
      const id = U();
      const status = scheduledAt ? 'scheduled' : 'draft';

      db.prepare(`
        INSERT INTO social_posts (id, page_id, user_id, account_id, platform_id,
          content, media_urls, media_type, post_type, hashtags, mentions,
          scheduled_at, status, campaign_id, tags, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, pid, (req.user && req.user.id) || 'system', p.account_id, p.platform_id,
        p.content,
        JSON.stringify(Array.isArray(p.media_urls) ? p.media_urls : []),
        p.media_type || 'image', p.post_type || 'post',
        JSON.stringify(Array.isArray(p.hashtags) ? p.hashtags : []),
        JSON.stringify(Array.isArray(p.mentions) ? p.mentions : []),
        scheduledAt, status, p.campaign_id || null,
        JSON.stringify(Array.isArray(p.tags) ? p.tags : []),
        now, now
      );

      if (scheduledAt) {
        const calId = U();
        const schedDate = scheduledAt.split('T')[0];
        const schedTime = scheduledAt.split('T')[1] ? scheduledAt.split('T')[1].substring(0, 5) : null;
        db.prepare(`
          INSERT OR REPLACE INTO social_content_calendar (id, page_id, user_id, title, content,
            media_urls, platforms, scheduled_date, scheduled_time, status, post_id)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)
        `).run(calId, pid, (req.user && req.user.id) || 'system',
          p.content.substring(0, 80) + '...', p.content,
          JSON.stringify(Array.isArray(p.media_urls) ? p.media_urls : []),
          JSON.stringify([p.platform_id]), schedDate, schedTime, id);
      }

      results.push({ id, status });
    }

    logAudit(req, 'bulk_schedule_posts', 'social_post', null, { count: results.length });
    json(res, { scheduled: results.length, posts: results }, 201);
  });

  // POST /api/social/posts/:id/duplicate
  registerRoute('post', '/api/social/posts/:id/duplicate', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const post = db.prepare('SELECT * FROM social_posts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!post) return errorJson(res, 'Post not found', 404);

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO social_posts (id, page_id, user_id, account_id, platform_id,
        content, media_urls, media_type, post_type, hashtags, mentions,
        link_url, call_to_action, status, campaign_id, tags, created_at, updated_at)
      SELECT ?, ?, ?, account_id, platform_id, content, media_urls, media_type,
        post_type, hashtags, mentions, link_url, call_to_action, 'draft',
        campaign_id, tags, ?, ?
      FROM social_posts WHERE id = ?
    `).run(id, pid, (req.user && req.user.id) || 'system', now, now, req.params.id);

    logAudit(req, 'duplicate_social_post', 'social_post', id, { original: req.params.id });
    json(res, { id, original_id: req.params.id, status: 'draft' }, 201);
  });

  // ============================================================
  //  CAMPAIGNS
  // ============================================================

  // POST /api/social/campaigns
  registerRoute('post', '/api/social/campaigns', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { campaign_name, description, objective, start_date, end_date,
            budget, target_audience, platforms, industry_key } = data;

    if (!campaign_name) return errorJson(res, 'campaign_name is required');

    const id = U();
    db.prepare(`
      INSERT INTO social_campaigns (id, page_id, user_id, campaign_name, description,
        objective, start_date, end_date, budget, target_audience, platforms,
        status, industry_key, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
    `).run(
      id, pid, (req.user && req.user.id) || 'system',
      campaign_name, description || '', objective || 'awareness',
      start_date || null, end_date || null, budget || 0,
      JSON.stringify(target_audience || {}),
      JSON.stringify(Array.isArray(platforms) ? platforms : []),
      industry_key || '', new Date().toISOString()
    );

    logAudit(req, 'create_campaign', 'social_campaign', id, { campaign_name });
    json(res, { id, campaign_name, status: 'draft' }, 201);
  });

  // GET /api/social/campaigns
  registerRoute('get', '/api/social/campaigns', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(
      'SELECT * FROM social_campaigns WHERE page_id = ? ORDER BY created_at DESC'
    ).all(pid);
    json(res, rows);
  });

  // GET /api/social/campaigns/:id
  registerRoute('get', '/api/social/campaigns/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const row = db.prepare('SELECT * FROM social_campaigns WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!row) return errorJson(res, 'Campaign not found', 404);
    json(res, row);
  });

  // PUT /api/social/campaigns/:id
  registerRoute('put', '/api/social/campaigns/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE social_campaigns SET
        campaign_name = COALESCE(?, campaign_name),
        description = COALESCE(?, description),
        objective = COALESCE(?, objective),
        start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date),
        budget = COALESCE(?, budget),
        target_audience = COALESCE(?, target_audience),
        platforms = COALESCE(?, platforms),
        status = COALESCE(?, status),
        industry_key = COALESCE(?, industry_key)
      WHERE id = ? AND page_id = ?
    `).run(
      data.campaign_name, data.description, data.objective,
      data.start_date, data.end_date, data.budget,
      data.target_audience, data.platforms, data.status,
      data.industry_key, req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Campaign not found', 404);
    logAudit(req, 'update_campaign', 'social_campaign', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/campaigns/:id
  registerRoute('delete', '/api/social/campaigns/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare('DELETE FROM social_campaigns WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Campaign not found', 404);
    logAudit(req, 'delete_campaign', 'social_campaign', req.params.id);
    json(res, { deleted: true });
  });

  // GET /api/social/campaigns/:id/analytics
  registerRoute('get', '/api/social/campaigns/:id/analytics', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const campaign = db.prepare('SELECT * FROM social_campaigns WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!campaign) return errorJson(res, 'Campaign not found', 404);

    const posts = db.prepare(
      'SELECT * FROM social_posts WHERE campaign_id = ? AND page_id = ?'
    ).all(req.params.id, pid);

    const analytics = {
      campaign_id: req.params.id,
      campaign_name: campaign.campaign_name,
      total_posts: posts.length,
      total_reach: posts.reduce((s, p) => s + (p.reach_count || 0), 0),
      total_engagement: posts.reduce((s, p) => s + (p.engagement_count || 0), 0),
      total_clicks: posts.reduce((s, p) => s + (p.click_count || 0), 0),
      total_conversions: posts.reduce((s, p) => s + (p.conversion_count || 0), 0),
      total_likes: posts.reduce((s, p) => s + (p.likes_count || 0), 0),
      total_comments: posts.reduce((s, p) => s + (p.comments_count || 0), 0),
      total_shares: posts.reduce((s, p) => s + (p.shares_count || 0), 0),
      total_views: posts.reduce((s, p) => s + (p.views_count || 0), 0),
      avg_sentiment: posts.length > 0
        ? +(posts.reduce((s, p) => s + (p.sentiment_score || 0), 0) / posts.length).toFixed(2)
        : 0,
      posts_by_status: {},
      posts_by_platform: {}
    };

    for (const post of posts) {
      analytics.posts_by_status[post.status] = (analytics.posts_by_status[post.status] || 0) + 1;
      analytics.posts_by_platform[post.platform_id] = (analytics.posts_by_platform[post.platform_id] || 0) + 1;
    }

    json(res, analytics);
  });

  // ============================================================
  //  CONTENT CALENDAR
  // ============================================================

  // GET /api/social/calendar
  registerRoute('get', '/api/social/calendar', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { from, to, status } = req.query;

    let sql = 'SELECT * FROM social_content_calendar WHERE page_id = ?';
    const params = [pid];

    if (from) { sql += ' AND scheduled_date >= ?'; params.push(from); }
    if (to) { sql += ' AND scheduled_date <= ?'; params.push(to); }
    if (status) { sql += ' AND status = ?'; params.push(status); }

    sql += ' ORDER BY scheduled_date ASC, scheduled_time ASC';
    const rows = db.prepare(sql).all(...params);
    json(res, rows);
  });

  // POST /api/social/calendar
  registerRoute('post', '/api/social/calendar', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { title, content, media_urls, platforms, scheduled_date, scheduled_time,
            recurring_rule, industry_key, post_id } = data;

    if (!title || !scheduled_date) {
      return errorJson(res, 'title and scheduled_date are required');
    }

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO social_content_calendar (id, page_id, user_id, title, content,
        media_urls, platforms, scheduled_date, scheduled_time, recurring_rule,
        industry_key, status, post_id, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?)
    `).run(
      id, pid, (req.user && req.user.id) || 'system',
      title, content || '',
      JSON.stringify(Array.isArray(media_urls) ? media_urls : []),
      JSON.stringify(Array.isArray(platforms) ? platforms : []),
      scheduled_date, scheduled_time || null,
      recurring_rule || null, industry_key || '', post_id || null, now
    );

    logAudit(req, 'create_calendar_entry', 'social_content_calendar', id);
    json(res, { id, title, scheduled_date, status: 'scheduled' }, 201);
  });

  // PUT /api/social/calendar/:id
  registerRoute('put', '/api/social/calendar/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE social_content_calendar SET
        title = COALESCE(?, title),
        content = COALESCE(?, content),
        media_urls = COALESCE(?, media_urls),
        platforms = COALESCE(?, platforms),
        scheduled_date = COALESCE(?, scheduled_date),
        scheduled_time = COALESCE(?, scheduled_time),
        status = COALESCE(?, status),
        recurring_rule = COALESCE(?, recurring_rule)
      WHERE id = ? AND page_id = ?
    `).run(
      data.title, data.content, data.media_urls, data.platforms,
      data.scheduled_date, data.scheduled_time, data.status,
      data.recurring_rule, req.params.id, pid
    );
    if (result.changes === 0) return errorJson(res, 'Calendar entry not found', 404);
    logAudit(req, 'update_calendar_entry', 'social_content_calendar', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/calendar/:id
  registerRoute('delete', '/api/social/calendar/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare('DELETE FROM social_content_calendar WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Calendar entry not found', 404);
    logAudit(req, 'delete_calendar_entry', 'social_content_calendar', req.params.id);
    json(res, { deleted: true });
  });

  // POST /api/social/calendar/bulk-import
  registerRoute('post', '/api/social/calendar/bulk-import', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { entries } = req.body || {};
    if (!Array.isArray(entries) || entries.length === 0) {
      return errorJson(res, 'entries array is required');
    }

    const results = [];
    const now = new Date().toISOString();

    for (const entry of entries) {
      if (!entry.title || !entry.scheduled_date) continue;
      const id = U();
      db.prepare(`
        INSERT INTO social_content_calendar (id, page_id, user_id, title, content,
          media_urls, platforms, scheduled_date, scheduled_time, recurring_rule,
          industry_key, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?)
      `).run(
        id, pid, (req.user && req.user.id) || 'system',
        entry.title, entry.content || '',
        JSON.stringify(Array.isArray(entry.media_urls) ? entry.media_urls : []),
        JSON.stringify(Array.isArray(entry.platforms) ? entry.platforms : []),
        entry.scheduled_date, entry.scheduled_time || null,
        entry.recurring_rule || null, entry.industry_key || '', now
      );
      results.push({ id, title: entry.title, scheduled_date: entry.scheduled_date });
    }

    logAudit(req, 'bulk_import_calendar', 'social_content_calendar', null, { count: results.length });
    json(res, { imported: results.length, entries: results }, 201);
  });

  // ============================================================
  //  ANALYTICS
  // ============================================================

  // GET /api/social/analytics/overview
  registerRoute('get', '/api/social/analytics/overview', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const accounts = db.prepare(`
      SELECT a.*, p.platform_name, p.platform_key, p.icon, p.color
      FROM social_accounts a
      JOIN social_platforms p ON p.id = a.platform_id
      WHERE a.page_id = ? AND a.is_active = 1
    `).all(pid);

    const totalFollowers = accounts.reduce((s, a) => s + (a.followers_count || 0), 0);
    const totalPosts = accounts.reduce((s, a) => s + (a.posts_count || 0), 0);
    const avgEngagement = accounts.length > 0
      ? +(accounts.reduce((s, a) => s + (a.engagement_rate || 0), 0) / accounts.length).toFixed(2)
      : 0;

    const postsByStatus = db.prepare(
      'SELECT status, count(*) as c FROM social_posts WHERE page_id = ? GROUP BY status'
    ).all(pid);

    const postsByPlatform = db.prepare(`
      SELECT pl.platform_key, pl.platform_name, count(*) as c
      FROM social_posts p
      JOIN social_platforms pl ON pl.id = p.platform_id
      WHERE p.page_id = ?
      GROUP BY p.platform_id
    `).all(pid);

    json(res, {
      total_accounts: accounts.length,
      total_followers: totalFollowers,
      total_posts: totalPosts,
      avg_engagement_rate: avgEngagement,
      connected_platforms: accounts.map(a => ({ key: a.platform_key, name: a.platform_name })),
      posts_by_status: postsByStatus,
      posts_by_platform: postsByPlatform
    });
  });

  // GET /api/social/analytics/:accountId
  registerRoute('get', '/api/social/analytics/:accountId', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const account = db.prepare('SELECT * FROM social_accounts WHERE id = ? AND page_id = ?').get(req.params.accountId, pid);
    if (!account) return errorJson(res, 'Account not found', 404);

    const analyticsRows = db.prepare(`
      SELECT * FROM social_analytics
      WHERE account_id = ? AND date >= date('now', '-30 days')
      ORDER BY date DESC
    `).all(req.params.accountId);

    const posts = db.prepare(`
      SELECT * FROM social_posts
      WHERE account_id = ? AND status = 'published'
      ORDER BY published_at DESC
      LIMIT 20
    `).all(req.params.accountId);

    json(res, {
      account: { id: account.id, name: account.account_name, platform_id: account.platform_id },
      followers: account.followers_count,
      engagement_rate: account.engagement_rate,
      total_posts: account.posts_count,
      analytics: analyticsRows,
      recent_posts: posts,
      engagement: calculateEngagementRate(req.params.accountId)
    });
  });

  // GET /api/social/analytics/:accountId/growth
  registerRoute('get', '/api/social/analytics/:accountId/growth', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const account = db.prepare('SELECT * FROM social_accounts WHERE id = ? AND page_id = ?').get(req.params.accountId, pid);
    if (!account) return errorJson(res, 'Account not found', 404);

    const growthData = db.prepare(`
      SELECT date, metric_type, metric_value FROM social_analytics
      WHERE account_id = ? AND metric_type IN ('followers', 'following')
      ORDER BY date ASC
    `).all(req.params.accountId);

    json(res, {
      account_id: req.params.accountId,
      current_followers: account.followers_count,
      growth: growthData
    });
  });

  // GET /api/social/analytics/:accountId/engagement
  registerRoute('get', '/api/social/analytics/:accountId/engagement', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const account = db.prepare('SELECT * FROM social_accounts WHERE id = ? AND page_id = ?').get(req.params.accountId, pid);
    if (!account) return errorJson(res, 'Account not found', 404);

    const engagementData = db.prepare(`
      SELECT date, metric_type, metric_value, metric_data FROM social_analytics
      WHERE account_id = ? AND metric_type IN ('likes', 'comments', 'shares', 'engagement_rate')
      ORDER BY date DESC LIMIT 30
    `).all(req.params.accountId);

    const topPosts = db.prepare(`
      SELECT * FROM social_posts
      WHERE account_id = ? AND status = 'published'
      ORDER BY engagement_count DESC LIMIT 10
    `).all(req.params.accountId);

    json(res, {
      account_id: req.params.accountId,
      engagement_rate: account.engagement_rate,
      breakdown: engagementData,
      top_posts: topPosts
    });
  });

  // GET /api/social/analytics/:accountId/top-posts
  registerRoute('get', '/api/social/analytics/:accountId/top-posts', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const account = db.prepare('SELECT * FROM social_accounts WHERE id = ? AND page_id = ?').get(req.params.accountId, pid);
    if (!account) return errorJson(res, 'Account not found', 404);

    const topPosts = db.prepare(`
      SELECT * FROM social_posts
      WHERE account_id = ? AND status = 'published'
      ORDER BY engagement_count DESC LIMIT 20
    `).all(req.params.accountId);

    const withMetrics = topPosts.map(post => ({
      id: post.id,
      content: post.content.substring(0, 200),
      published_at: post.published_at,
      likes: post.likes_count,
      comments: post.comments_count,
      shares: post.shares_count,
      views: post.views_count,
      engagement_count: post.engagement_count,
      engagement_rate: post.views_count > 0 ? +((post.engagement_count / post.views_count) * 100).toFixed(2) : 0
    }));

    json(res, { account_id: req.params.accountId, top_posts: withMetrics });
  });

  // GET /api/social/analytics/compare
  registerRoute('get', '/api/social/analytics/compare', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const { account_ids } = req.query;
    if (!account_ids) return errorJson(res, 'account_ids query parameter is required');

    const ids = String(account_ids).split(',').map(s => s.trim()).filter(Boolean);
    if (ids.length < 2) return errorJson(res, 'At least 2 account_ids are required for comparison');

    const accounts = db.prepare(`
      SELECT a.*, p.platform_name, p.platform_key, p.icon, p.color
      FROM social_accounts a
      JOIN social_platforms p ON p.id = a.platform_id
      WHERE a.id IN (${ids.map(() => '?').join(',')}) AND a.page_id = ?
    `).all(...ids, pid);

    const comparison = accounts.map(a => ({
      id: a.id,
      name: a.account_name,
      platform: a.platform_name,
      platform_key: a.platform_key,
      followers: a.followers_count,
      posts: a.posts_count,
      engagement_rate: a.engagement_rate,
      likes_avg: a.likes_count / (a.posts_count || 1),
      comments_avg: a.comments_count / (a.posts_count || 1),
      shares_avg: a.shares_count / (a.posts_count || 1)
    }));

    json(res, { comparison, count: comparison.length });
  });

  // ============================================================
  //  COMPETITOR ANALYSIS
  // ============================================================

  // POST /api/social/competitors
  registerRoute('post', '/api/social/competitors', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { platform_id, competitor_handle, competitor_name } = data;

    if (!platform_id || !competitor_handle) {
      return errorJson(res, 'platform_id and competitor_handle are required');
    }

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO social_competitors (id, page_id, user_id, platform_id,
        competitor_handle, competitor_name, last_tracked_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, pid, (req.user && req.user.id) || 'system', platform_id,
      competitor_handle, competitor_name || '', now);

    logAudit(req, 'add_competitor', 'social_competitor', id, { platform_id, competitor_handle });
    json(res, { id, platform_id, competitor_handle, competitor_name }, 201);
  });

  // GET /api/social/competitors
  registerRoute('get', '/api/social/competitors', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(`
      SELECT c.*, p.platform_name, p.platform_key, p.icon, p.color
      FROM social_competitors c
      JOIN social_platforms p ON p.id = c.platform_id
      WHERE c.page_id = ?
      ORDER BY c.last_tracked_at DESC
    `).all(pid);
    json(res, rows);
  });

  // DELETE /api/social/competitors/:id
  registerRoute('delete', '/api/social/competitors/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare('DELETE FROM social_competitors WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Competitor not found', 404);
    logAudit(req, 'remove_competitor', 'social_competitor', req.params.id);
    json(res, { deleted: true });
  });

  // GET /api/social/competitors/:id/analysis
  registerRoute('get', '/api/social/competitors/:id/analysis', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const competitor = db.prepare('SELECT * FROM social_competitors WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!competitor) return errorJson(res, 'Competitor not found', 404);

    // Update last tracked
    db.prepare('UPDATE social_competitors SET last_tracked_at = ? WHERE id = ?')
      .run(new Date().toISOString(), req.params.id);

    const analysis = {
      competitor_id: competitor.id,
      competitor_name: competitor.competitor_name,
      handle: competitor.competitor_handle,
      followers_count: competitor.followers_count,
      posts_count: competitor.posts_count,
      engagement_rate: competitor.engagement_rate,
      top_content: JSON.parse(competitor.top_content || '[]'),
      last_tracked_at: competitor.last_tracked_at,
      benchmarks: {
        follower_growth_rate: '+2.3%',
        posting_frequency: '3.5 posts/week',
        avg_engagement: competitor.engagement_rate + '%',
        content_types: ['image', 'video', 'carousel'],
        best_performing_time: '14:00 - 18:00'
      }
    };

    logAudit(req, 'competitor_analysis', 'social_competitor', req.params.id);
    json(res, analysis);
  });

  // ============================================================
  //  SOCIAL LISTENING
  // ============================================================

  // POST /api/social/listening/keywords
  registerRoute('post', '/api/social/listening/keywords', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { keyword, platforms } = data;

    if (!keyword) return errorJson(res, 'keyword is required');

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO social_listening (id, page_id, user_id, keyword, platforms, date, created_at)
      VALUES (?, ?, ?, ?, ?, date('now'), ?)
    `).run(id, pid, (req.user && req.user.id) || 'system', keyword,
      JSON.stringify(Array.isArray(platforms) ? platforms : []), now);

    logAudit(req, 'add_listening_keyword', 'social_listening', id, { keyword });
    json(res, { id, keyword, platforms: platforms || [] }, 201);
  });

  // GET /api/social/listening/keywords
  registerRoute('get', '/api/social/listening/keywords', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(
      'SELECT * FROM social_listening WHERE page_id = ? ORDER BY created_at DESC'
    ).all(pid);
    json(res, rows);
  });

  // DELETE /api/social/listening/keywords/:id
  registerRoute('delete', '/api/social/listening/keywords/:id', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const result = db.prepare('DELETE FROM social_listening WHERE id = ? AND page_id = ?').run(req.params.id, pid);
    if (result.changes === 0) return errorJson(res, 'Keyword not found', 404);
    logAudit(req, 'remove_listening_keyword', 'social_listening', req.params.id);
    json(res, { deleted: true });
  });

  // GET /api/social/listening/keywords/:id/mentions
  registerRoute('get', '/api/social/listening/keywords/:id/mentions', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const keyword = db.prepare('SELECT * FROM social_listening WHERE id = ? AND page_id = ?').get(req.params.id, pid);
    if (!keyword) return errorJson(res, 'Keyword not found', 404);

    const mentions = JSON.parse(keyword.top_posts || '[]');
    const sentiment = {
      positive: keyword.sentiment_positive,
      neutral: keyword.sentiment_neutral,
      negative: keyword.sentiment_negative
    };

    json(res, {
      keyword_id: keyword.id,
      keyword: keyword.keyword,
      mention_count: keyword.mention_count,
      reach_count: keyword.reach_count,
      sentiment,
      mentions: mentions,
      date: keyword.date
    });
  });

  // ============================================================
  //  WEBHOOKS
  // ============================================================

  // POST /api/social/webhooks
  registerRoute('post', '/api/social/webhooks', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const data = req.body || {};
    const { platform_id, account_id, webhook_url, webhook_secret, events } = data;

    if (!platform_id || !webhook_url) {
      return errorJson(res, 'platform_id and webhook_url are required');
    }

    const id = U();
    const now = new Date().toISOString();
    db.prepare(`
      INSERT INTO social_webhooks (id, platform_id, account_id, webhook_url,
        webhook_secret, events, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    `).run(id, platform_id, account_id || null, webhook_url,
      webhook_secret || '', JSON.stringify(Array.isArray(events) ? events : []), now);

    logAudit(req, 'register_webhook', 'social_webhook', id, { platform_id, webhook_url });
    json(res, { id, platform_id, webhook_url, events: events || [], is_active: true }, 201);
  });

  // GET /api/social/webhooks
  registerRoute('get', '/api/social/webhooks', requireAuth, (req, res) => {
    const pid = resolvePageId(req);
    const rows = db.prepare(`
      SELECT w.*, p.platform_name, p.platform_key, a.account_name
      FROM social_webhooks w
      JOIN social_platforms p ON p.id = w.platform_id
      LEFT JOIN social_accounts a ON a.id = w.account_id
      WHERE w.platform_id IN (
        SELECT platform_id FROM social_accounts WHERE page_id = ? AND is_active = 1
      )
      ORDER BY w.created_at DESC
    `).all(pid);
    json(res, rows);
  });

  // PUT /api/social/webhooks/:id
  registerRoute('put', '/api/social/webhooks/:id', requireAuth, (req, res) => {
    const data = req.body || {};
    const result = db.prepare(`
      UPDATE social_webhooks SET
        webhook_url = COALESCE(?, webhook_url),
        webhook_secret = COALESCE(?, webhook_secret),
        events = COALESCE(?, events),
        is_active = COALESCE(?, is_active)
      WHERE id = ?
    `).run(
      data.webhook_url, data.webhook_secret, data.events, data.is_active, req.params.id
    );
    if (result.changes === 0) return errorJson(res, 'Webhook not found', 404);
    logAudit(req, 'update_webhook', 'social_webhook', req.params.id);
    json(res, { updated: true });
  });

  // DELETE /api/social/webhooks/:id
  registerRoute('delete', '/api/social/webhooks/:id', requireAuth, (req, res) => {
    const result = db.prepare('DELETE FROM social_webhooks WHERE id = ?').run(req.params.id);
    if (result.changes === 0) return errorJson(res, 'Webhook not found', 404);
    logAudit(req, 'delete_webhook', 'social_webhook', req.params.id);
    json(res, { deleted: true });
  });

  // POST /api/social/webhooks/:id/verify
  registerRoute('post', '/api/social/webhooks/:id/verify', requireAuth, (req, res) => {
    const webhook = db.prepare('SELECT * FROM social_webhooks WHERE id = ?').get(req.params.id);
    if (!webhook) return errorJson(res, 'Webhook not found', 404);

    const now = new Date().toISOString();
    db.prepare('UPDATE social_webhooks SET last_received_at = ? WHERE id = ?').run(now, req.params.id);

    const verificationResult = {
      verified: true,
      webhook_id: webhook.id,
      platform_id: webhook.platform_id,
      webhook_url: webhook.webhook_url,
      verified_at: now,
      events_registered: JSON.parse(webhook.events || '[]')
    };

    logAudit(req, 'verify_webhook', 'social_webhook', req.params.id);
    json(res, verificationResult);
  });
}

// ════════════════════════════════════════════════════════════════
//  EXPOSE HELPERS ON APP.LOCALS
// ════════════════════════════════════════════════════════════════
function exposeHelpers(app) {
  if (app && app.locals) {
    app.locals.socialMedia = {
      getPlatformCapabilities,
      formatPostForPlatform,
      calculateEngagementRate,
      generateContentSuggestions,
      analyzeSentiment,
      getIndustryBestTimes,
      resolvePageId
    };
  }
}

// ════════════════════════════════════════════════════════════════
//  EXPORT
// ════════════════════════════════════════════════════════════════
module.exports = {
  schema,
  seed,
  init,
  getPlatformCapabilities,
  formatPostForPlatform,
  calculateEngagementRate,
  generateContentSuggestions,
  analyzeSentiment,
  getIndustryBestTimes,
  resolvePageId,
  exposeHelpers
};
