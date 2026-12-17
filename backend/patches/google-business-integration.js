/**
 * GOOGLE BUSINESS PROFILE — Reviews, Posts, Q&A, Insights, Media, Workflows, Attributes
 * Full GBP API integration with OAuth 2.0, sentiment analysis, auto-reply, and automated workflows.
 */

const crypto = require('crypto');

// ── Encryption helpers (token storage) ──────────────────────────────────────
function encryptField(data) {
  if (!data) return '';
  const iv = crypto.randomBytes(16).toString('hex');
  const key = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY || 'bookme-default-key').digest();
  const cipher = crypto.createCipheriv('aes-256-cbc', key, Buffer.from(iv, 'hex'));
  let encrypted = cipher.update(data, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return iv + ':' + encrypted;
}

function decryptField(encrypted) {
  if (!encrypted || !encrypted.includes(':')) return encrypted || '';
  const [iv, data] = encrypted.split(':');
  const key = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY || 'bookme-default-key').digest();
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, Buffer.from(iv, 'hex'));
  let decrypted = decipher.update(data, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

// ── Industry post templates ─────────────────────────────────────────────────
const INDUSTRY_POST_TEMPLATES = {
  healthcare_pharma: [
    { topic_type: 'UPDATE', summary: '💊 New health tips from our experts! Read more on our blog.', call_to_action: 'LEARN_MORE' },
    { topic_type: 'UPDATE', summary: '🩺 Free health checkup camp this weekend. Book your slot now!', call_to_action: 'BOOK' },
  ],
  real_estate: [
    { topic_type: 'UPDATE', summary: '🏠 New property launch! Starting at ₹XX Lakhs. Virtual tour available.', call_to_action: 'VIEW' },
    { topic_type: 'UPDATE', summary: '🏡 Open house this Sunday. Visit us to explore your dream home.', call_to_action: 'LEARN_MORE' },
  ],
  hospitality_hotels: [
    { topic_type: 'UPDATE', summary: '🏨 Special weekend offer! 20% off on suites. Book now.', call_to_action: 'BOOK' },
    { topic_type: 'OFFER', summary: '🌟 Stay longer, save more! Complimentary breakfast on 3+ night stays.', call_to_action: 'BOOK' },
  ],
  ecommerce_retail: [
    { topic_type: 'OFFER', summary: '🛍️ Flash Sale! Up to 70% off. Limited time only.', call_to_action: 'SHOP' },
    { topic_type: 'UPDATE', summary: '📦 New arrivals just dropped! Check out the latest collection.', call_to_action: 'VIEW' },
  ],
  restaurant_food: [
    { topic_type: 'UPDATE', summary: '🍽️ Weekend special! Try our new chef\'s tasting menu.', call_to_action: 'BOOK' },
    { topic_type: 'OFFER', summary: '🍕 Buy one get one free on all pizzas this Friday!', call_to_action: 'ORDER' },
  ],
  beauty_wellness: [
    { topic_type: 'UPDATE', summary: '💆 New wellness package now available! Pamper yourself.', call_to_action: 'BOOK' },
  ],
  automotive: [
    { topic_type: 'UPDATE', summary: '🚗 Free vehicle health check this month! Book your slot.', call_to_action: 'BOOK' },
  ],
  education: [
    { topic_type: 'UPDATE', summary: '📚 New batch starting next month! Enroll now.', call_to_action: 'SIGN_UP' },
  ],
};

// ── Industry auto-reply templates ───────────────────────────────────────────
const INDUSTRY_REVIEW_REPLIES = {
  healthcare_pharma: {
    positive: 'Thank you for your kind words! We are glad you had a good experience with us. 😊',
    negative: 'We are sorry to hear about your experience. Please contact us directly so we can address your concerns.',
  },
  real_estate: {
    positive: 'Thank you for choosing us! We are thrilled you love your new home. 🏠',
    negative: 'We take your feedback seriously. Our team will reach out to resolve this.',
  },
  hospitality_hotels: {
    positive: 'Thank you for staying with us! We look forward to welcoming you again. 🏨',
    negative: 'We apologize for any inconvenience during your stay. Please let us make it right.',
  },
  ecommerce_retail: {
    positive: 'Thank you for your order and review! We hope you love your purchase. 🛍️',
    negative: 'We are sorry about your experience. Contact our support team for a quick resolution.',
  },
  restaurant_food: {
    positive: 'Thank you for dining with us! We can\'t wait to serve you again. 🍽️',
    negative: 'We\'re sorry your experience didn\'t meet expectations. Please give us a chance to make it right.',
  },
  beauty_wellness: {
    positive: 'Thank you for your review! We\'re happy you enjoyed your visit. 💆',
    negative: 'We\'re sorry to hear about your experience. Our manager would like to discuss this with you.',
  },
  automotive: {
    positive: 'Thank you for trusting us with your vehicle! See you at your next service. 🚗',
    negative: 'We value your feedback. Please reach out so we can address your concerns.',
  },
  education: {
    positive: 'Thank you for your feedback! We are committed to excellence in education. 📚',
    negative: 'We take your feedback seriously. Our academic team will reach out to discuss.',
  },
};

// ════════════════════════════════════════════════════════════════
//  MAIN MODULE
// ════════════════════════════════════════════════════════════════
const googleBusinessIntegration = {

  // ════════════════════════════════════════════════════════════════
  //  DATABASE SCHEMA
  // ════════════════════════════════════════════════════════════════
  schema: `
CREATE TABLE IF NOT EXISTS google_business_accounts (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  location_id TEXT NOT NULL,
  location_name TEXT DEFAULT '',
  business_name TEXT DEFAULT '',
  address TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  category TEXT DEFAULT '',
  access_token TEXT DEFAULT '',
  refresh_token TEXT DEFAULT '',
  token_expires_at TEXT,
  scopes TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  last_sync_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_posts (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  post_type TEXT DEFAULT 'UPDATE',
  topic_type TEXT DEFAULT '',
  language TEXT DEFAULT 'en',
  summary TEXT DEFAULT '',
  call_to_action TEXT DEFAULT '',
  call_to_action_url TEXT DEFAULT '',
  media_urls TEXT DEFAULT '[]',
  event_title TEXT DEFAULT '',
  event_start_date TEXT,
  event_end_date TEXT,
  offer_redemption_code TEXT DEFAULT '',
  offer_terms TEXT DEFAULT '',
  scheduled_at TEXT,
  published_at TEXT,
  status TEXT DEFAULT 'draft',
  google_post_id TEXT DEFAULT '',
  google_url TEXT DEFAULT '',
  views INTEGER DEFAULT 0,
  clicks INTEGER DEFAULT 0,
  call_clicks INTEGER DEFAULT 0,
  direction_requests INTEGER DEFAULT 0,
  error_message TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_reviews (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  google_review_id TEXT UNIQUE,
  reviewer_name TEXT DEFAULT '',
  reviewer_avatar_url TEXT DEFAULT '',
  rating INTEGER DEFAULT 5,
  review_text TEXT DEFAULT '',
  review_text_translated TEXT DEFAULT '',
  review_images TEXT DEFAULT '[]',
  reply_text TEXT DEFAULT '',
  replied_at TEXT,
  star_rating TEXT DEFAULT 'FIVE',
  create_time TEXT,
  update_time TEXT,
  status TEXT DEFAULT 'new',
  flagged_reason TEXT DEFAULT '',
  sentiment_score REAL DEFAULT 0,
  sentiment_label TEXT DEFAULT 'neutral',
  auto_reply_sent INTEGER DEFAULT 0,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_qa (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  google_question_id TEXT UNIQUE,
  question_text TEXT NOT NULL,
  question_author TEXT DEFAULT '',
  question_time TEXT,
  upvote_count INTEGER DEFAULT 0,
  answer_text TEXT DEFAULT '',
  answer_author TEXT DEFAULT '',
  answer_time TEXT,
  status TEXT DEFAULT 'unanswered',
  flagged_reason TEXT DEFAULT '',
  auto_answer_sent INTEGER DEFAULT 0,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_insights (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  date TEXT NOT NULL,
  metric_name TEXT NOT NULL,
  metric_value REAL DEFAULT 0,
  metric_value_text TEXT DEFAULT '',
  breakdown_type TEXT DEFAULT '',
  breakdown_value TEXT DEFAULT '',
  industry_key TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS google_business_workflows (
  id TEXT PRIMARY KEY,
  page_id TEXT,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  trigger_type TEXT NOT NULL,
  trigger_conditions TEXT DEFAULT '{}',
  actions TEXT DEFAULT '[]',
  active INTEGER DEFAULT 1,
  run_count INTEGER DEFAULT 0,
  last_run_at TEXT,
  industry_key TEXT DEFAULT '',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_media (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  media_type TEXT DEFAULT 'PHOTO',
  media_url TEXT NOT NULL,
  thumbnail_url TEXT DEFAULT '',
  google_media_id TEXT DEFAULT '',
  caption TEXT DEFAULT '',
  category TEXT DEFAULT '',
  featured INTEGER DEFAULT 0,
  order_index INTEGER DEFAULT 0,
  uploaded_at TEXT,
  google_synced INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_attributes (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  attribute_id TEXT NOT NULL,
  attribute_name TEXT DEFAULT '',
  attribute_value TEXT DEFAULT '',
  attribute_type TEXT DEFAULT '',
  google_synced INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gbp_oauth_states (
  state TEXT PRIMARY KEY,
  page_id TEXT,
  account_id TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS google_business_auto_reply_settings (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL,
  enabled INTEGER DEFAULT 0,
  template_type TEXT DEFAULT 'industry',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_gbp_accounts_page ON google_business_accounts(page_id);
CREATE INDEX IF NOT EXISTS idx_gbp_posts_account ON google_business_posts(account_id);
CREATE INDEX IF NOT EXISTS idx_gbp_posts_status ON google_business_posts(status);
CREATE INDEX IF NOT EXISTS idx_gbp_posts_scheduled ON google_business_posts(scheduled_at, status);
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_account ON google_business_reviews(account_id);
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_status ON google_business_reviews(status);
CREATE INDEX IF NOT EXISTS idx_gbp_reviews_rating ON google_business_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_gbp_qa_account ON google_business_qa(account_id);
CREATE INDEX IF NOT EXISTS idx_gbp_qa_status ON google_business_qa(status);
CREATE INDEX IF NOT EXISTS idx_gbp_insights_account ON google_business_insights(account_id, date);
CREATE INDEX IF NOT EXISTS idx_gbp_media_account ON google_business_media(account_id);
CREATE INDEX IF NOT EXISTS idx_gbp_attributes_account ON google_business_attributes(account_id);
`,

  // ════════════════════════════════════════════════════════════════
  //  SEED
  // ════════════════════════════════════════════════════════════════
  seed(db) {
    try {
      db.exec(`INSERT OR IGNORE INTO google_business_accounts (id, page_id, location_id, location_name, business_name, category, industry_key) VALUES ('gba_demo', 'page_demo', 'location_demo', 'Demo Location', 'Demo Business', 'Healthcare', 'healthcare_pharma')`);
      db.exec(`INSERT OR IGNORE INTO google_business_workflows (id, page_id, name, trigger_type, actions) VALUES ('wf_demo', 'page_demo', 'Auto-Reply to Reviews', 'new_review', '[{"type":"reply_review","message":"Thank you for your review!"}]')`);
    } catch (_) { /* ignore seed errors */ }
  },

  // ════════════════════════════════════════════════════════════════
  //  INIT
  // ════════════════════════════════════════════════════════════════
  init(app, db, auth, audit, uuidv4) {
    const U = uuidv4;
    const requireAuth = auth(['admin', 'manager']);

    // ── Local helpers ────────────────────────────────────────────
    function json(res, data, statusCode) {
      res.status(statusCode || 200).json(data);
    }
    function errorJson(res, message, statusCode) {
      res.status(statusCode || 400).json({ error: message });
    }
    function logAudit(req, action, targetType, targetId, details) {
      try { if (typeof audit === 'function') audit(req, action, targetType, targetId, details || {}); } catch (_) {}
    }
    function resolvePageId(req) {
      if (req.user && req.user.page_id) return req.user.page_id;
      if (req.user && req.user.admin_page_id) return req.user.admin_page_id;
      return req.query.page_id || req.body.page_id || '';
    }
    function encrypt(data) {
      return encryptField(data);
    }
    function decrypt(data) {
      return decryptField(data);
    }

    // ════════════════════════════════════════════════════════════
    //  HELPER FUNCTIONS
    // ════════════════════════════════════════════════════════════

    async function getGoogleAccessToken(accountId) {
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(accountId);
      if (!account || !account.access_token) return null;
      const expiresAt = account.token_expires_at ? new Date(account.token_expires_at) : null;
      if (expiresAt && expiresAt <= new Date()) {
        return refreshGoogleToken(accountId);
      }
      return decrypt(account.access_token);
    }

    async function refreshGoogleToken(accountId) {
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(accountId);
      if (!account || !account.refresh_token) throw new Error('No refresh token available');
      const scopes = JSON.parse(account.scopes || '[]');
      const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: decrypt(account.refresh_token),
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          scope: scopes.join(' '),
        }),
      });
      if (!resp.ok) throw new Error('Token refresh failed');
      const data = await resp.json();
      const newAccess = encrypt(data.access_token);
      const expiresAt = new Date(Date.now() + (data.expires_in || 3600) * 1000).toISOString();
      db.prepare('UPDATE google_business_accounts SET access_token = ?, token_expires_at = ? WHERE id = ?').run(newAccess, expiresAt, accountId);
      return data.access_token;
    }

    async function googleApiCall(accountId, endpoint, method, body) {
      const accessToken = await getGoogleAccessToken(accountId);
      const url = 'https://mybusiness.googleapis.com/v4' + endpoint;
      const headers = {
        'Authorization': 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
      };
      const opts = { method: method || 'GET', headers };
      if (body && method !== 'GET') opts.body = JSON.stringify(body);
      const resp = await fetch(url, opts);
      if (resp.status === 401) {
        await refreshGoogleToken(accountId);
        return googleApiCall(accountId, endpoint, method, body);
      }
      if (!resp.ok) {
        const err = await resp.text();
        throw new Error('Google API error: ' + resp.status + ' ' + err);
      }
      return resp.status === 204 ? null : resp.json();
    }

    async function syncReviews(accountId) {
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(accountId);
      if (!account) throw new Error('Account not found');
      const location = account.location_id;
      const data = await googleApiCall(accountId, '/accounts/' + location + '/reviews');
      if (!data || !data.reviews) return { synced: 0 };
      let synced = 0;
      for (const review of data.reviews) {
        const existing = db.prepare('SELECT id FROM google_business_reviews WHERE google_review_id = ?').get(review.reviewId);
        if (existing) continue;
        const id = U();
        const sentiment = analyzeReviewSentiment(review.comment || '');
        db.prepare('INSERT INTO google_business_reviews (id, account_id, google_review_id, reviewer_name, reviewer_avatar_url, rating, review_text, star_rating, create_time, update_time, status, sentiment_score, sentiment_label, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
          id, accountId, review.reviewId, review.reviewer?.displayName || 'Anonymous', review.reviewer?.profilePhotoUrl || '', review.starRating || 5, review.comment || '', 'FIVE', review.createTime, review.updateTime, 'new', sentiment.score, sentiment.label, account.industry_key
        );
        synced++;
      }
      db.prepare('UPDATE google_business_accounts SET last_sync_at = datetime("now") WHERE id = ?').run(accountId);
      return { synced };
    }

    async function syncInsights(accountId, days) {
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(accountId);
      if (!account) throw new Error('Account not found');
      const location = account.location_id;
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - (days || 30));
      const startStr = startDate.toISOString().split('T')[0];
      const endStr = endDate.toISOString().split('T')[0];
      const data = await googleApiCall(accountId, '/accounts/' + location + '/insights?startDate.year=' + startDate.getFullYear() + '&startDate.month=' + (startDate.getMonth() + 1) + '&startDate.day=' + startDate.getDate() + '&endDate.year=' + endDate.getFullYear() + '&endDate.month=' + (endDate.getMonth() + 1) + '&endDate.day=' + endDate.getDate());
      if (!data) return { synced: 0 };
      let synced = 0;
      const metrics = ['VIEWS_SEARCH', 'VIEWS_MAPS', 'ACTIONS_WEBSITE', 'ACTIONS_PHONE', 'ACTIONS_DIRECTIONS', 'PHOTOS_VIEWS_MERCHANT', 'QUERES_DIRECT'];
      for (const metricName of metrics) {
        const metricData = data[metricName] || data;
        if (Array.isArray(metricData)) {
          for (const point of metricData) {
            const existing = db.prepare('SELECT id FROM google_business_insights WHERE account_id = ? AND date = ? AND metric_name = ?').get(accountId, point.date || startStr, metricName);
            if (existing) continue;
            const id = U();
            db.prepare('INSERT INTO google_business_insights (id, account_id, date, metric_name, metric_value, metric_value_text, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, accountId, point.date || startStr, metricName, point.value || 0, String(point.value || 0), account.industry_key);
            synced++;
          }
        }
      }
      return { synced };
    }

    async function publishPost(postId) {
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(postId);
      if (!post) throw new Error('Post not found');
      if (!post.scheduled_at) throw new Error('Post has no scheduled date');
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(post.account_id);
      if (!account) throw new Error('Account not found');
      const payload = formatGooglePost(post, account.location_id);
      const result = await googleApiCall(post.account_id, '/accounts/' + account.location_id + '/localPosts', 'POST', payload);
      if (result && result.name) {
        db.prepare('UPDATE google_business_posts SET status = ?, google_post_id = ?, published_at = datetime("now") WHERE id = ?').run('published', result.name, postId);
        return { success: true, googlePostId: result.name };
      }
      throw new Error('Failed to publish post');
    }

    async function schedulePost(postId) {
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(postId);
      if (!post) throw new Error('Post not found');
      db.prepare('UPDATE google_business_posts SET status = ?, scheduled_at = ? WHERE id = ?').run('scheduled', post.scheduled_at || new Date().toISOString(), postId);
      return { success: true };
    }

    function analyzeReviewSentiment(text) {
      if (!text || text.trim().length === 0) return { score: 0, label: 'neutral' };
      const lower = text.toLowerCase();
      const positiveWords = ['great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'love', 'loved', 'best', 'awesome', 'good', 'happy', 'recommend', 'perfect', 'nice', 'beautiful', 'friendly', 'helpful', 'professional', 'quality', 'satisfied', 'enjoyed', 'delicious', 'clean', 'comfortable'];
      const negativeWords = ['bad', 'terrible', 'awful', 'worst', 'horrible', 'poor', 'disappointed', 'waste', 'rude', 'dirty', 'slow', 'overpriced', 'never', 'worst', 'hate', 'hated', 'avoid', 'complaint', 'issue', 'problem', 'broken', 'unprofessional', 'unacceptable', 'pathetic'];
      let posScore = 0, negScore = 0;
      for (const w of positiveWords) { if (lower.includes(w)) posScore++; }
      for (const w of negativeWords) { if (lower.includes(w)) negScore++; }
      const total = posScore + negScore;
      if (total === 0) return { score: 0, label: 'neutral' };
      const score = (posScore - negScore) / total;
      return { score: Math.round(score * 100) / 100, label: score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'neutral' };
    }

    function generateAutoReply(review) {
      const industry = review.industry_key || 'generic';
      const templates = INDUSTRY_REVIEW_REPLIES[industry] || {
        positive: 'Thank you for your review! We appreciate your feedback.',
        negative: 'We are sorry to hear about your experience. Please contact us so we can address your concerns.',
      };
      const label = review.sentiment_label || analyzeReviewSentiment(review.review_text).label;
      return label === 'negative' ? templates.negative : templates.positive;
    }

    function generateAnswer(question) {
      const templates = {
        generic: 'Thank you for your question! We would be happy to help. Please contact us at our listed phone number or visit us during business hours.',
        healthcare_pharma: 'Thank you for your question. For medical inquiries, please call our clinic directly or visit our website for more information.',
        real_estate: 'Thank you for your interest! A member of our team will reach out with detailed information shortly.',
        hospitality_hotels: 'Thank you for your question! Please contact our front desk for the most up-to-date information.',
        ecommerce_retail: 'Thank you for your question! Our support team is here to help. Please reach out through our contact form.',
        restaurant_food: 'Thank you for asking! Please feel free to call us for the latest information on our menu and availability.',
      };
      return templates[question.industry_key || 'generic'] || templates.generic;
    }

    function formatGooglePost(post, locationId) {
      const payload = {
        languageCode: post.language || 'en',
        summary: post.summary || '',
        topicType: post.topic_type || 'UPDATE',
        callToAction: post.call_to_action ? { actionType: post.call_to_action, url: post.call_to_action_url || '' } : undefined,
        media: [],
      };
      if (post.post_type === 'EVENT') {
        payload.event = {
          title: post.event_title || '',
          startDate: post.event_start_date || '',
          endDate: post.event_end_date || '',
        };
      }
      if (post.post_type === 'OFFER') {
        payload.offerData = {
          couponCode: post.offer_redemption_code || '',
          termsAndConditions: post.offer_terms || '',
          redeemableUrl: post.call_to_action_url || '',
        };
      }
      const mediaUrls = JSON.parse(post.media_urls || '[]');
      for (const url of mediaUrls) {
        payload.media.push({ mediaFormat: 'PHOTO', sourceUrl: url });
      }
      return payload;
    }

    async function syncMedia(accountId) {
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(accountId);
      if (!account) throw new Error('Account not found');
      const data = await googleApiCall(accountId, '/accounts/' + account.location_id + '/mediaItems');
      if (!data || !data.mediaItems) return { synced: 0 };
      let synced = 0;
      for (const media of data.mediaItems) {
        const existing = db.prepare('SELECT id FROM google_business_media WHERE google_media_id = ? AND account_id = ?').get(media.name, accountId);
        if (existing) continue;
        const id = U();
        db.prepare('INSERT INTO google_business_media (id, account_id, media_type, media_url, thumbnail_url, google_media_id, caption, category, google_synced, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, datetime("now"))').run(
          id, accountId, media.mediaFormat === 'VIDEO' ? 'VIDEO' : 'PHOTO', media.sourceUrl || '', media.thumbnailUrl || '', media.name, media.caption || '', ''
        );
        synced++;
      }
      return { synced };
    }

    async function syncAttributes(accountId) {
      const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ?').get(accountId);
      if (!account) throw new Error('Account not found');
      const data = await googleApiCall(accountId, '/accounts/' + account.location_id + '/attributes');
      if (!data || !data.attributes) return { synced: 0 };
      let synced = 0;
      for (const attr of data.attributes) {
        const existing = db.prepare('SELECT id FROM google_business_attributes WHERE attribute_id = ? AND account_id = ?').get(attr.attributeId, accountId);
        if (existing) {
          db.prepare('UPDATE google_business_attributes SET attribute_value = ?, google_synced = 1 WHERE attribute_id = ? AND account_id = ?').run(attr.valueId || '', attr.attributeId, accountId);
        } else {
          const id = U();
          db.prepare('INSERT INTO google_business_attributes (id, account_id, attribute_id, attribute_name, attribute_value, attribute_type, google_synced) VALUES (?, ?, ?, ?, ?, ?, 1)').run(id, accountId, attr.attributeId, attr.displayName || attr.attributeId, attr.valueId || '', '');
        }
        synced++;
      }
      return { synced };
    }

    // ════════════════════════════════════════════════════════════
    //  OAUTH FLOW
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/oauth/url
    app.get('/api/google-business/oauth/url', requireAuth, (req, res) => {
      const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI || 'http://localhost:3000/api/google-business/oauth/callback';
      const clientId = process.env.GOOGLE_CLIENT_ID || '';
      const scopes = [
        'https://www.googleapis.com/auth/business.manage',
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile',
      ].join(' ');
      const state = U();
      const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: scopes,
        access_type: 'offline',
        prompt: 'consent',
        state: state,
      });
      const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString();
      db.prepare('INSERT OR REPLACE INTO gbp_oauth_states (state, page_id, created_at) VALUES (?, ?, datetime("now"))').run(state, resolvePageId(req));
      logAudit(req, 'gbp_oauth_url_generated', 'google_business', '', { state });
      json(res, { authUrl, state });
    });

    // GET /api/google-business/oauth/callback
    app.get('/api/google-business/oauth/callback', async (req, res) => {
      const { code, state, error: oauthError } = req.query;
      if (oauthError) {
        return res.redirect('/dashboard?gbp_error=' + encodeURIComponent(oauthError));
      }
      if (!code) return res.redirect('/dashboard?gbp_error=no_code');
      const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI || 'http://localhost:3000/api/google-business/oauth/callback';
      const resp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if (!resp.ok) {
        const err = await resp.text();
        return res.redirect('/dashboard?gbp_error=token_failed&detail=' + encodeURIComponent(err));
      }
      const tokenData = await resp.json();
      const userInfoResp = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { 'Authorization': 'Bearer ' + tokenData.access_token },
      });
      const userInfo = userInfoResp.ok ? await userInfoResp.json() : {};
      res.redirect('/dashboard?gbp_connected=1&email=' + encodeURIComponent(userInfo.email || ''));
    });

    // POST /api/google-business/oauth/refresh
    app.post('/api/google-business/oauth/refresh', requireAuth, async (req, res) => {
      try {
        const { account_id } = req.body;
        const token = await refreshGoogleToken(account_id);
        logAudit(req, 'gbp_token_refreshed', 'google_business', account_id, {});
        json(res, { access_token: token });
      } catch (err) {
        errorJson(res, err.message, 500);
      }
    });

    // ════════════════════════════════════════════════════════════
    //  ACCOUNTS (8 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/accounts
    app.get('/api/google-business/accounts', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const rows = db.prepare('SELECT * FROM google_business_accounts WHERE page_id = ? ORDER BY created_at DESC').all(pid);
      const decrypted = rows.map(r => ({
        ...r,
        access_token: r.access_token ? '[REDACTED]' : '',
        refresh_token: r.refresh_token ? '[REDACTED]' : '',
        scopes: JSON.parse(r.scopes || '[]'),
      }));
      json(res, decrypted);
    });

    // POST /api/google-business/accounts
    app.post('/api/google-business/accounts', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { location_id, location_name, business_name, address, phone, category, industry_key } = req.body;
      if (!location_id) return errorJson(res, 'location_id is required');
      db.prepare('INSERT INTO google_business_accounts (id, page_id, location_id, location_name, business_name, address, phone, category, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, pid, location_id, location_name || '', business_name || '', address || '', phone || '', category || '', industry_key || '');
      logAudit(req, 'gbp_account_created', 'google_business', id, { location_id, business_name });
      json(res, { id, location_id, location_name: location_name || '', business_name: business_name || '' });
    });

    // PUT /api/google-business/accounts/:id
    app.put('/api/google-business/accounts/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { location_name, business_name, address, phone, category, active, industry_key } = req.body;
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      db.prepare('UPDATE google_business_accounts SET location_name = ?, business_name = ?, address = ?, phone = ?, category = ?, active = ?, industry_key = ? WHERE id = ?').run(
        location_name || '', business_name || '', address || '', phone || '', category || '', active !== undefined ? (active ? 1 : 0) : 1, industry_key || '', req.params.id
      );
      logAudit(req, 'gbp_account_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/accounts/:id
    app.delete('/api/google-business/accounts/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      db.prepare('DELETE FROM google_business_posts WHERE account_id = ?').run(req.params.id);
      db.prepare('DELETE FROM google_business_reviews WHERE account_id = ?').run(req.params.id);
      db.prepare('DELETE FROM google_business_qa WHERE account_id = ?').run(req.params.id);
      db.prepare('DELETE FROM google_business_insights WHERE account_id = ?').run(req.params.id);
      db.prepare('DELETE FROM google_business_media WHERE account_id = ?').run(req.params.id);
      db.prepare('DELETE FROM google_business_attributes WHERE account_id = ?').run(req.params.id);
      db.prepare('DELETE FROM google_business_accounts WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_account_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // POST /api/google-business/accounts/:id/connect
    app.post('/api/google-business/accounts/:id/connect', requireAuth, async (req, res) => {
      try {
        const pid = resolvePageId(req);
        const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
        if (!account) return errorJson(res, 'Account not found', 404);
        const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI || 'http://localhost:3000/api/google-business/oauth/callback';
        const scopes = [
          'https://www.googleapis.com/auth/business.manage',
          'https://www.googleapis.com/auth/userinfo.email',
          'https://www.googleapis.com/auth/userinfo.profile',
        ].join(' ');
        const state = U();
        const params = new URLSearchParams({
          client_id: process.env.GOOGLE_CLIENT_ID || '',
          redirect_uri: redirectUri,
          response_type: 'code',
          scope: scopes,
          access_type: 'offline',
          prompt: 'consent',
          state: state,
          login_hint: account.email || '',
        });
        db.prepare('INSERT OR REPLACE INTO gbp_oauth_states (state, page_id, account_id, created_at) VALUES (?, ?, ?, datetime("now"))').run(state, pid, req.params.id);
        logAudit(req, 'gbp_oauth_initiated', 'google_business', req.params.id, {});
        json(res, { authUrl: 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString(), state });
      } catch (err) {
        errorJson(res, err.message, 500);
      }
    });

    // POST /api/google-business/accounts/:id/disconnect
    app.post('/api/google-business/accounts/:id/disconnect', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      db.prepare('UPDATE google_business_accounts SET access_token = "", refresh_token = "", token_expires_at = NULL, active = 0 WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_account_disconnected', 'google_business', req.params.id, {});
      json(res, { success: true, message: 'Account disconnected' });
    });

    // POST /api/google-business/accounts/:id/sync
    app.post('/api/google-business/accounts/:id/sync', requireAuth, async (req, res) => {
      try {
        const pid = resolvePageId(req);
        const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
        if (!account) return errorJson(res, 'Account not found', 404);
        const reviewResult = await syncReviews(req.params.id);
        const insightResult = await syncInsights(req.params.id, req.body.days || 30);
        await syncMedia(req.params.id);
        await syncAttributes(req.params.id);
        db.prepare('UPDATE google_business_accounts SET last_sync_at = datetime("now") WHERE id = ?').run(req.params.id);
        logAudit(req, 'gbp_account_synced', 'google_business', req.params.id, { reviews: reviewResult.synced, insights: insightResult.synced });
        json(res, { success: true, reviews_synced: reviewResult.synced, insights_synced: insightResult.synced });
      } catch (err) {
        errorJson(res, 'Sync failed: ' + err.message, 500);
      }
    });

    // GET /api/google-business/accounts/:id/status
    app.get('/api/google-business/accounts/:id/status', requireAuth, async (req, res) => {
      try {
        const pid = resolvePageId(req);
        const account = db.prepare('SELECT * FROM google_business_accounts WHERE id = ? AND page_id = ?').get(req.params.id, pid);
        if (!account) return errorJson(res, 'Account not found', 404);
        const reviewCount = db.prepare('SELECT count(*) as c FROM google_business_reviews WHERE account_id = ?').get(req.params.id).c;
        const unrepliedCount = db.prepare('SELECT count(*) as c FROM google_business_reviews WHERE account_id = ? AND status IN ("new","read") AND reply_text = ""').get(req.params.id).c;
        const postCount = db.prepare('SELECT count(*) as c FROM google_business_posts WHERE account_id = ?').get(req.params.id).c;
        const scheduledCount = db.prepare('SELECT count(*) as c FROM google_business_posts WHERE account_id = ? AND status = "scheduled"').get(req.params.id).c;
        const qaUnanswered = db.prepare('SELECT count(*) as c FROM google_business_qa WHERE account_id = ? AND status = "unanswered"').get(req.params.id).c;
        const mediaCount = db.prepare('SELECT count(*) as c FROM google_business_media WHERE account_id = ?').get(req.params.id).c;
        const isConnected = !!account.access_token;
        const tokenExpired = account.token_expires_at ? new Date(account.token_expires_at) <= new Date() : !isConnected;
        json(res, {
          id: account.id,
          location_id: account.location_id,
          business_name: account.business_name,
          connected: isConnected,
          token_expired: tokenExpired,
          last_sync_at: account.last_sync_at,
          reviews: { total: reviewCount, unreplied: unrepliedCount },
          posts: { total: postCount, scheduled: scheduledCount },
          qa: { unanswered: qaUnanswered },
          media: { total: mediaCount },
        });
      } catch (err) {
        errorJson(res, err.message, 500);
      }
    });

    // ════════════════════════════════════════════════════════════
    //  POSTS (14 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/posts
    app.get('/api/google-business/posts', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_posts WHERE account_id IN (' + placeholders + ') ORDER BY created_at DESC').all(...accountIds);
      json(res, rows.map(r => ({ ...r, media_urls: JSON.parse(r.media_urls || '[]') })));
    });

    // POST /api/google-business/posts
    app.post('/api/google-business/posts', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { account_id, post_type, topic_type, language, summary, call_to_action, call_to_action_url, media_urls, event_title, event_start_date, event_end_date, offer_redemption_code, offer_terms, scheduled_at } = req.body;
      if (!account_id) return errorJson(res, 'account_id is required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const status = scheduled_at ? 'scheduled' : 'draft';
      db.prepare('INSERT INTO google_business_posts (id, account_id, post_type, topic_type, language, summary, call_to_action, call_to_action_url, media_urls, event_title, event_start_date, event_end_date, offer_redemption_code, offer_terms, scheduled_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        id, account_id, post_type || 'UPDATE', topic_type || '', language || 'en', summary || '', call_to_action || '', call_to_action_url || '', JSON.stringify(media_urls || []), event_title || '', event_start_date || null, event_end_date || null, offer_redemption_code || '', offer_terms || '', scheduled_at || null, status
      );
      logAudit(req, 'gbp_post_created', 'google_business', id, { post_type: post_type || 'UPDATE' });
      json(res, { id, status });
    });

    // GET /api/google-business/posts/:id
    app.get('/api/google-business/posts/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
      if (!post) return errorJson(res, 'Post not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      json(res, { ...post, media_urls: JSON.parse(post.media_urls || '[]') });
    });

    // PUT /api/google-business/posts/:id
    app.put('/api/google-business/posts/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
      if (!post) return errorJson(res, 'Post not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { post_type, topic_type, language, summary, call_to_action, call_to_action_url, media_urls, event_title, event_start_date, event_end_date, offer_redemption_code, offer_terms, scheduled_at } = req.body;
      const newStatus = scheduled_at && post.status === 'draft' ? 'scheduled' : post.status;
      db.prepare('UPDATE google_business_posts SET post_type = ?, topic_type = ?, language = ?, summary = ?, call_to_action = ?, call_to_action_url = ?, media_urls = ?, event_title = ?, event_start_date = ?, event_end_date = ?, offer_redemption_code = ?, offer_terms = ?, scheduled_at = ?, status = ? WHERE id = ?').run(
        post_type || post.post_type, topic_type || post.topic_type, language || post.language, summary || post.summary, call_to_action || post.call_to_action, call_to_action_url || post.call_to_action_url, JSON.stringify(media_urls || JSON.parse(post.media_urls || '[]')), event_title || post.event_title, event_start_date || post.event_start_date, event_end_date || post.event_end_date, offer_redemption_code || post.offer_redemption_code, offer_terms || post.offer_terms, scheduled_at || post.scheduled_at, newStatus, req.params.id
      );
      logAudit(req, 'gbp_post_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/posts/:id
    app.delete('/api/google-business/posts/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
      if (!post) return errorJson(res, 'Post not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      db.prepare('DELETE FROM google_business_posts WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_post_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // GET /api/google-business/posts/scheduled
    app.get('/api/google-business/posts/scheduled', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_posts WHERE account_id IN (' + placeholders + ') AND status = "scheduled" ORDER BY scheduled_at ASC').all(...accountIds);
      json(res, rows.map(r => ({ ...r, media_urls: JSON.parse(r.media_urls || '[]') })));
    });

    // GET /api/google-business/posts/published
    app.get('/api/google-business/posts/published', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_posts WHERE account_id IN (' + placeholders + ') AND status = "published" ORDER BY published_at DESC LIMIT 100').all(...accountIds);
      json(res, rows.map(r => ({ ...r, media_urls: JSON.parse(r.media_urls || '[]') })));
    });

    // POST /api/google-business/posts/:id/publish
    app.post('/api/google-business/posts/:id/publish', requireAuth, async (req, res) => {
      try {
        const pid = resolvePageId(req);
        const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
        if (!post) return errorJson(res, 'Post not found', 404);
        const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
        if (!account) return errorJson(res, 'Access denied', 403);
        const result = await publishPost(req.params.id);
        logAudit(req, 'gbp_post_published', 'google_business', req.params.id, {});
        json(res, result);
      } catch (err) {
        db.prepare('UPDATE google_business_posts SET status = "failed", error_message = ? WHERE id = ?').run(err.message, req.params.id);
        errorJson(res, err.message, 500);
      }
    });

    // POST /api/google-business/posts/:id/cancel
    app.post('/api/google-business/posts/:id/cancel', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
      if (!post) return errorJson(res, 'Post not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      db.prepare('UPDATE google_business_posts SET status = "expired" WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_post_cancelled', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // GET /api/google-business/posts/:id/analytics
    app.get('/api/google-business/posts/:id/analytics', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
      if (!post) return errorJson(res, 'Post not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      json(res, {
        post_id: post.id,
        views: post.views || 0,
        clicks: post.clicks || 0,
        call_clicks: post.call_clicks || 0,
        direction_requests: post.direction_requests || 0,
        status: post.status,
        published_at: post.published_at,
      });
    });

    // GET /api/google-business/posts/type/:type
    app.get('/api/google-business/posts/type/:type', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_posts WHERE account_id IN (' + placeholders + ') AND post_type = ? ORDER BY created_at DESC').all(...accountIds, req.params.type);
      json(res, rows.map(r => ({ ...r, media_urls: JSON.parse(r.media_urls || '[]') })));
    });

    // POST /api/google-business/posts/bulk-schedule
    app.post('/api/google-business/posts/bulk-schedule', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { posts, account_id } = req.body;
      if (!posts || !Array.isArray(posts)) return errorJson(res, 'posts array is required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const results = [];
      for (const p of posts) {
        const id = U();
        db.prepare('INSERT INTO google_business_posts (id, account_id, post_type, topic_type, language, summary, call_to_action, call_to_action_url, media_urls, scheduled_at, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
          id, account_id, p.post_type || 'UPDATE', p.topic_type || '', p.language || 'en', p.summary || '', p.call_to_action || '', p.call_to_action_url || '', JSON.stringify(p.media_urls || []), p.scheduled_at || null, p.scheduled_at ? 'scheduled' : 'draft'
        );
        results.push(id);
      }
      logAudit(req, 'gbp_posts_bulk_scheduled', 'google_business', '', { count: results.length });
      json(res, { ids: results, count: results.length });
    });

    // GET /api/google-business/posts/:id/media
    app.get('/api/google-business/posts/:id/media', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const post = db.prepare('SELECT * FROM google_business_posts WHERE id = ?').get(req.params.id);
      if (!post) return errorJson(res, 'Post not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(post.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const mediaRows = db.prepare('SELECT * FROM google_business_media WHERE account_id = ?').all(post.account_id);
      json(res, mediaRows);
    });

    // ════════════════════════════════════════════════════════════
    //  REVIEWS (14 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/reviews
    app.get('/api/google-business/reviews', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_reviews WHERE account_id IN (' + placeholders + ') ORDER BY created_at DESC').all(...accountIds);
      json(res, rows.map(r => ({ ...r, review_images: JSON.parse(r.review_images || '[]') })));
    });

    // POST /api/google-business/reviews
    app.post('/api/google-business/reviews', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { account_id, google_review_id, reviewer_name, reviewer_avatar_url, rating, review_text, review_images, create_time, status } = req.body;
      if (!account_id) return errorJson(res, 'account_id is required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const sentiment = analyzeReviewSentiment(review_text || '');
      db.prepare('INSERT INTO google_business_reviews (id, account_id, google_review_id, reviewer_name, reviewer_avatar_url, rating, review_text, review_images, star_rating, create_time, status, sentiment_score, sentiment_label, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        id, account_id, google_review_id || '', reviewer_name || '', reviewer_avatar_url || '', rating || 5, review_text || '', JSON.stringify(review_images || []), 'FIVE', create_time || new Date().toISOString(), status || 'new', sentiment.score, sentiment.label, account.industry_key
      );
      logAudit(req, 'gbp_review_created', 'google_business', id, { rating });
      json(res, { id, sentiment_score: sentiment.score, sentiment_label: sentiment.label });
    });

    // GET /api/google-business/reviews/:id
    app.get('/api/google-business/reviews/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(req.params.id);
      if (!review) return errorJson(res, 'Review not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      json(res, { ...review, review_images: JSON.parse(review.review_images || '[]') });
    });

    // PUT /api/google-business/reviews/:id
    app.put('/api/google-business/reviews/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(req.params.id);
      if (!review) return errorJson(res, 'Review not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { reply_text, status, flagged_reason, sentiment_score, sentiment_label } = req.body;
      db.prepare('UPDATE google_business_reviews SET reply_text = COALESCE(?, reply_text), replied_at = CASE WHEN ? != "" AND replied_at IS NULL THEN datetime("now") ELSE replied_at END, status = ?, flagged_reason = ?, sentiment_score = COALESCE(?, sentiment_score), sentiment_label = COALESCE(?, sentiment_label) WHERE id = ?').run(
        reply_text || '', reply_text || '', status || review.status, flagged_reason || '', sentiment_score, sentiment_label || 'neutral', req.params.id
      );
      logAudit(req, 'gbp_review_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/reviews/:id
    app.delete('/api/google-business/reviews/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(req.params.id);
      if (!review) return errorJson(res, 'Review not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      db.prepare('DELETE FROM google_business_reviews WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_review_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // GET /api/google-business/reviews/unread
    app.get('/api/google-business/reviews/unread', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_reviews WHERE account_id IN (' + placeholders + ') AND status = "new" ORDER BY created_at DESC').all(...accountIds);
      json(res, rows.map(r => ({ ...r, review_images: JSON.parse(r.review_images || '[]') })));
    });

    // GET /api/google-business/reviews/unreplied
    app.get('/api/google-business/reviews/unreplied', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_reviews WHERE account_id IN (' + placeholders + ') AND status IN ("new","read") AND (reply_text = "" OR reply_text IS NULL) ORDER BY rating ASC, created_at DESC').all(...accountIds);
      json(res, rows.map(r => ({ ...r, review_images: JSON.parse(r.review_images || '[]') })));
    });

    // POST /api/google-business/reviews/:id/reply
    app.post('/api/google-business/reviews/:id/reply', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(req.params.id);
      if (!review) return errorJson(res, 'Review not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { reply_text } = req.body;
      if (!reply_text) return errorJson(res, 'reply_text is required');
      db.prepare('UPDATE google_business_reviews SET reply_text = ?, replied_at = datetime("now"), status = "replied" WHERE id = ?').run(reply_text, req.params.id);
      logAudit(req, 'gbp_review_replied', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // POST /api/google-business/reviews/bulk-reply
    app.post('/api/google-business/reviews/bulk-reply', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { reviews, reply_text, use_template } = req.body;
      if (!reviews || !Array.isArray(reviews)) return errorJson(res, 'reviews array is required');
      const results = [];
      for (const reviewId of reviews) {
        const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(reviewId);
        if (!review) continue;
        const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
        if (!account) continue;
        let finalReply = reply_text || '';
        if (use_template && !finalReply) {
          finalReply = generateAutoReply(review);
        }
        if (finalReply) {
          db.prepare('UPDATE google_business_reviews SET reply_text = ?, replied_at = datetime("now"), status = "replied", auto_reply_sent = 1 WHERE id = ?').run(finalReply, reviewId);
        }
        results.push(reviewId);
      }
      logAudit(req, 'gbp_reviews_bulk_replied', 'google_business', '', { count: results.length });
      json(res, { replied: results.length, ids: results });
    });

    // GET /api/google-business/reviews/by-rating
    app.get('/api/google-business/reviews/by-rating', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, {});
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT rating, count(*) as count FROM google_business_reviews WHERE account_id IN (' + placeholders + ') GROUP BY rating ORDER BY rating DESC').all(...accountIds);
      const result = {};
      for (const r of rows) result[r.rating] = r.count;
      json(res, result);
    });

    // GET /api/google-business/reviews/analytics
    app.get('/api/google-business/reviews/analytics', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, { total: 0, average: 0, breakdown: {} });
      const placeholders = accountIds.map(() => '?').join(',');
      const total = db.prepare('SELECT count(*) as c FROM google_business_reviews WHERE account_id IN (' + placeholders + ')').get(...accountIds).c;
      const avgRating = db.prepare('SELECT avg(rating) as avg FROM google_business_reviews WHERE account_id IN (' + placeholders + ')').get(...accountIds).avg || 0;
      const sentimentRows = db.prepare('SELECT sentiment_label, count(*) as c FROM google_business_reviews WHERE account_id IN (' + placeholders + ') AND sentiment_label != "neutral" GROUP BY sentiment_label').all(...accountIds);
      const sentiment = {};
      for (const r of sentimentRows) sentiment[r.sentiment_label] = r.c;
      json(res, { total, average_rating: Math.round(avgRating * 10) / 10, sentiment });
    });

    // POST /api/google-business/reviews/:id/flag
    app.post('/api/google-business/reviews/:id/flag', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(req.params.id);
      if (!review) return errorJson(res, 'Review not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { reason } = req.body;
      db.prepare('UPDATE google_business_reviews SET status = "flagged", flagged_reason = ? WHERE id = ?').run(reason || 'flagged', req.params.id);
      logAudit(req, 'gbp_review_flagged', 'google_business', req.params.id, { reason });
      json(res, { success: true });
    });

    // POST /api/google-business/reviews/:id/sentiment
    app.post('/api/google-business/reviews/:id/sentiment', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const review = db.prepare('SELECT * FROM google_business_reviews WHERE id = ?').get(req.params.id);
      if (!review) return errorJson(res, 'Review not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(review.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const sentiment = analyzeReviewSentiment(review.review_text);
      db.prepare('UPDATE google_business_reviews SET sentiment_score = ?, sentiment_label = ? WHERE id = ?').run(sentiment.score, sentiment.label, req.params.id);
      json(res, { sentiment_score: sentiment.score, sentiment_label: sentiment.label });
    });

    // GET /api/google-business/reviews/monthly-stats
    app.get('/api/google-business/reviews/monthly-stats', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT strftime("%Y-%m", created_at) as month, count(*) as total, avg(rating) as avg_rating FROM google_business_reviews WHERE account_id IN (' + placeholders + ') AND created_at >= date("now", "-12 months") GROUP BY strftime("%Y-%m", created_at) ORDER BY month').all(...accountIds);
      json(res, rows);
    });

    // POST /api/google-business/reviews/auto-reply
    app.post('/api/google-business/reviews/auto-reply', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { account_id, enabled } = req.body;
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const settingsId = 'ar_' + U();
      db.prepare('INSERT OR REPLACE INTO google_business_auto_reply_settings (id, account_id, enabled, template_type, created_at) VALUES (?, ?, ?, ?, datetime("now"))').run(settingsId, account_id, enabled ? 1 : 0, 'industry');
      logAudit(req, 'gbp_auto_reply_updated', 'google_business', account_id, { enabled });
      json(res, { success: true, enabled: !!enabled });
    });

    // ════════════════════════════════════════════════════════════
    //  Q&A (10 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/qa
    app.get('/api/google-business/qa', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_qa WHERE account_id IN (' + placeholders + ') ORDER BY question_time DESC').all(...accountIds);
      json(res, rows);
    });

    // POST /api/google-business/qa
    app.post('/api/google-business/qa', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { account_id, google_question_id, question_text, question_author, question_time, upvote_count } = req.body;
      if (!account_id) return errorJson(res, 'account_id is required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      db.prepare('INSERT INTO google_business_qa (id, account_id, google_question_id, question_text, question_author, question_time, upvote_count, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, account_id, google_question_id || '', question_text || '', question_author || '', question_time || new Date().toISOString(), upvote_count || 0, account.industry_key);
      logAudit(req, 'gbp_qa_created', 'google_business', id, {});
      json(res, { id });
    });

    // GET /api/google-business/qa/:id
    app.get('/api/google-business/qa/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const qa = db.prepare('SELECT * FROM google_business_qa WHERE id = ?').get(req.params.id);
      if (!qa) return errorJson(res, 'Question not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(qa.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      json(res, qa);
    });

    // PUT /api/google-business/qa/:id
    app.put('/api/google-business/qa/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const qa = db.prepare('SELECT * FROM google_business_qa WHERE id = ?').get(req.params.id);
      if (!qa) return errorJson(res, 'Question not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(qa.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { answer_text, answer_author, status, flagged_reason } = req.body;
      db.prepare('UPDATE google_business_qa SET answer_text = COALESCE(?, answer_text), answer_author = ?, answer_time = CASE WHEN ? != "" AND answer_time IS NULL THEN datetime("now") ELSE answer_time END, status = ?, flagged_reason = ? WHERE id = ?').run(
        answer_text || '', answer_author || '', answer_text || '', status || qa.status, flagged_reason || '', req.params.id
      );
      logAudit(req, 'gbp_qa_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/qa/:id
    app.delete('/api/google-business/qa/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const qa = db.prepare('SELECT * FROM google_business_qa WHERE id = ?').get(req.params.id);
      if (!qa) return errorJson(res, 'Question not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(qa.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      db.prepare('DELETE FROM google_business_qa WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_qa_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // GET /api/google-business/qa/unanswered
    app.get('/api/google-business/qa/unanswered', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_qa WHERE account_id IN (' + placeholders + ') AND status = "unanswered" ORDER BY question_time ASC').all(...accountIds);
      json(res, rows);
    });

    // POST /api/google-business/qa/:id/answer
    app.post('/api/google-business/qa/:id/answer', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const qa = db.prepare('SELECT * FROM google_business_qa WHERE id = ?').get(req.params.id);
      if (!qa) return errorJson(res, 'Question not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(qa.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { answer_text, answer_author } = req.body;
      if (!answer_text) return errorJson(res, 'answer_text is required');
      db.prepare('UPDATE google_business_qa SET answer_text = ?, answer_author = ?, answer_time = datetime("now"), status = "answered" WHERE id = ?').run(answer_text, answer_author || '', req.params.id);
      logAudit(req, 'gbp_qa_answered', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // POST /api/google-business/qa/bulk-answer
    app.post('/api/google-business/qa/bulk-answer', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { questions, answer_text, use_template } = req.body;
      if (!questions || !Array.isArray(questions)) return errorJson(res, 'questions array is required');
      const results = [];
      for (const qId of questions) {
        const qa = db.prepare('SELECT * FROM google_business_qa WHERE id = ?').get(qId);
        if (!qa) continue;
        const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(qa.account_id, pid);
        if (!account) continue;
        let finalAnswer = answer_text || '';
        if (use_template && !finalAnswer) {
          finalAnswer = generateAnswer(qa);
        }
        if (finalAnswer) {
          db.prepare('UPDATE google_business_qa SET answer_text = ?, answer_author = ?, answer_time = datetime("now"), status = "answered", auto_answer_sent = 1 WHERE id = ?').run(finalAnswer, 'Auto-Answer', qId);
        }
        results.push(qId);
      }
      logAudit(req, 'gbp_qa_bulk_answered', 'google_business', '', { count: results.length });
      json(res, { answered: results.length, ids: results });
    });

    // POST /api/google-business/qa/auto-answer
    app.post('/api/google-business/qa/auto-answer', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { account_id, enabled } = req.body;
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      db.prepare('INSERT OR REPLACE INTO google_business_auto_reply_settings (id, account_id, enabled, template_type, created_at) VALUES (?, ?, ?, ?, datetime("now"))').run('aa_' + U(), account_id, enabled ? 1 : 0, 'industry');
      logAudit(req, 'gbp_auto_answer_updated', 'google_business', account_id, { enabled });
      json(res, { success: true, enabled: !!enabled });
    });

    // ════════════════════════════════════════════════════════════
    //  INSIGHTS (8 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/insights/daily
    app.get('/api/google-business/insights/daily', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const days = parseInt(req.query.days) || 7;
      const rows = db.prepare('SELECT * FROM google_business_insights WHERE account_id IN (' + placeholders + ') AND date >= date("now", "-' + days + ' days") ORDER BY date DESC, metric_name').all(...accountIds);
      json(res, rows);
    });

    // GET /api/google-business/insights/weekly
    app.get('/api/google-business/insights/weekly', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT strftime("%Y-W%W", date) as week, metric_name, sum(metric_value) as total FROM google_business_insights WHERE account_id IN (' + placeholders + ') GROUP BY week, metric_name ORDER BY week DESC').all(...accountIds);
      json(res, rows);
    });

    // GET /api/google-business/insights/monthly
    app.get('/api/google-business/insights/monthly', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT strftime("%Y-%m", date) as month, metric_name, sum(metric_value) as total FROM google_business_insights WHERE account_id IN (' + placeholders + ') GROUP BY month, metric_name ORDER BY month DESC').all(...accountIds);
      json(res, rows);
    });

    // GET /api/google-business/insights/by-metric
    app.get('/api/google-business/insights/by-metric', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, {});
      const placeholders = accountIds.map(() => '?').join(',');
      const { metric } = req.query;
      const query = metric ? ' AND metric_name = ?' : '';
      const params = metric ? [...accountIds, metric] : accountIds;
      const rows = db.prepare('SELECT * FROM google_business_insights WHERE account_id IN (' + placeholders + ')' + query + ' ORDER BY date DESC').all(...params);
      json(res, rows);
    });

    // GET /api/google-business/insights/comparison
    app.get('/api/google-business/insights/comparison', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, {});
      const placeholders = accountIds.map(() => '?').join(',');
      const days = parseInt(req.query.days) || 30;
      const current = db.prepare('SELECT metric_name, sum(metric_value) as total FROM google_business_insights WHERE account_id IN (' + placeholders + ') AND date >= date("now", "-' + days + ' days") GROUP BY metric_name').all(...accountIds);
      const previous = db.prepare('SELECT metric_name, sum(metric_value) as total FROM google_business_insights WHERE account_id IN (' + placeholders + ') AND date >= date("now", "-' + (days * 2) + ' days") AND date < date("now", "-' + days + ' days") GROUP BY metric_name').all(...accountIds);
      const prevMap = {};
      for (const p of previous) prevMap[p.metric_name] = p.total;
      const result = {};
      for (const c of current) {
        const prev = prevMap[c.metric_name] || 0;
        result[c.metric_name] = {
          current: c.total,
          previous: prev,
          change: prev > 0 ? Math.round(((c.total - prev) / prev) * 100) : (c.total > 0 ? 100 : 0),
        };
      }
      json(res, result);
    });

    // POST /api/google-business/insights/sync
    app.post('/api/google-business/insights/sync', requireAuth, async (req, res) => {
      try {
        const { account_id, days } = req.body;
        if (!account_id) return errorJson(res, 'account_id is required');
        const result = await syncInsights(account_id, days || 30);
        logAudit(req, 'gbp_insights_synced', 'google_business', account_id, { days });
        json(res, result);
      } catch (err) {
        errorJson(res, err.message, 500);
      }
    });

    // GET /api/google-business/insights/performance
    app.get('/api/google-business/insights/performance', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, {});
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT metric_name, sum(metric_value) as total, avg(metric_value) as avg FROM google_business_insights WHERE account_id IN (' + placeholders + ') AND date >= date("now", "-30 days") GROUP BY metric_name').all(...accountIds);
      const result = {};
      for (const r of rows) result[r.metric_name] = { total: r.total, average: Math.round(r.avg * 100) / 100 };
      json(res, result);
    });

    // ════════════════════════════════════════════════════════════
    //  WORKFLOWS (10 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/workflows
    app.get('/api/google-business/workflows', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const rows = db.prepare('SELECT * FROM google_business_workflows WHERE page_id = ? ORDER BY created_at DESC').all(pid);
      json(res, rows.map(r => ({ ...r, trigger_conditions: JSON.parse(r.trigger_conditions || '{}'), actions: JSON.parse(r.actions || '[]') })));
    });

    // POST /api/google-business/workflows
    app.post('/api/google-business/workflows', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { name, description, trigger_type, trigger_conditions, actions, industry_key } = req.body;
      if (!name || !trigger_type) return errorJson(res, 'name and trigger_type are required');
      db.prepare('INSERT INTO google_business_workflows (id, page_id, name, description, trigger_type, trigger_conditions, actions, industry_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, pid, name, description || '', trigger_type, JSON.stringify(trigger_conditions || {}), JSON.stringify(actions || []), industry_key || '');
      logAudit(req, 'gbp_workflow_created', 'google_business', id, { trigger_type });
      json(res, { id });
    });

    // GET /api/google-business/workflows/:id
    app.get('/api/google-business/workflows/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const wf = db.prepare('SELECT * FROM google_business_workflows WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!wf) return errorJson(res, 'Workflow not found', 404);
      json(res, { ...wf, trigger_conditions: JSON.parse(wf.trigger_conditions || '{}'), actions: JSON.parse(wf.actions || '[]') });
    });

    // PUT /api/google-business/workflows/:id
    app.put('/api/google-business/workflows/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const wf = db.prepare('SELECT id FROM google_business_workflows WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!wf) return errorJson(res, 'Workflow not found', 404);
      const { name, description, trigger_type, trigger_conditions, actions, active } = req.body;
      db.prepare('UPDATE google_business_workflows SET name = ?, description = ?, trigger_type = ?, trigger_conditions = ?, actions = ?, active = ? WHERE id = ?').run(
        name || '', description || '', trigger_type || '', JSON.stringify(trigger_conditions || {}), JSON.stringify(actions || []), active !== undefined ? (active ? 1 : 0) : 1, req.params.id
      );
      logAudit(req, 'gbp_workflow_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/workflows/:id
    app.delete('/api/google-business/workflows/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const wf = db.prepare('SELECT id FROM google_business_workflows WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!wf) return errorJson(res, 'Workflow not found', 404);
      db.prepare('DELETE FROM google_business_workflows WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_workflow_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // POST /api/google-business/workflows/:id/run
    app.post('/api/google-business/workflows/:id/run', requireAuth, async (req, res) => {
      const pid = resolvePageId(req);
      const wf = db.prepare('SELECT * FROM google_business_workflows WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!wf) return errorJson(res, 'Workflow not found', 404);
      const actions = JSON.parse(wf.actions || '[]');
      const results = [];
      for (const action of actions) {
        try {
          let actionResult = {};
          if (action.type === 'reply_review') {
            const reviews = db.prepare('SELECT id FROM google_business_reviews WHERE account_id = ? AND reply_text = "" LIMIT 10').all(action.account_id).map(r => r.id);
            if (reviews.length > 0) {
              for (const rid of reviews) {
                db.prepare('UPDATE google_business_reviews SET reply_text = ?, replied_at = datetime("now"), status = "replied", auto_reply_sent = 1 WHERE id = ?').run(action.message || 'Thank you!', rid);
              }
            }
            actionResult = { replied: reviews.length };
          } else if (action.type === 'sync_reviews') {
            actionResult = await syncReviews(action.account_id);
          } else if (action.type === 'sync_insights') {
            actionResult = await syncInsights(action.account_id, action.days || 30);
          } else if (action.type === 'publish_post') {
            actionResult = await publishPost(action.post_id);
          }
          results.push({ action: action.type, result: actionResult });
        } catch (err) {
          results.push({ action: action.type, error: err.message });
        }
      }
      db.prepare('UPDATE google_business_workflows SET run_count = COALESCE(run_count,0)+1, last_run_at = datetime("now") WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_workflow_run', 'google_business', req.params.id, { results: results.length });
      json(res, { workflow: wf.name, results });
    });

    // GET /api/google-business/workflows/logs
    app.get('/api/google-business/workflows/logs', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const rows = db.prepare('SELECT id, name, trigger_type, run_count, last_run_at, created_at FROM google_business_workflows WHERE page_id = ? ORDER BY last_run_at DESC').all(pid);
      json(res, rows);
    });

    // POST /api/google-business/workflows/:id/toggle
    app.post('/api/google-business/workflows/:id/toggle', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const wf = db.prepare('SELECT id FROM google_business_workflows WHERE id = ? AND page_id = ?').get(req.params.id, pid);
      if (!wf) return errorJson(res, 'Workflow not found', 404);
      const current = db.prepare('SELECT active FROM google_business_workflows WHERE id = ?').get(req.params.id);
      db.prepare('UPDATE google_business_workflows SET active = ? WHERE id = ?').run(current.active ? 0 : 1, req.params.id);
      logAudit(req, 'gbp_workflow_toggled', 'google_business', req.params.id, {});
      json(res, { success: true, active: current.active ? 0 : 1 });
    });

    // GET /api/google-business/workflows/templates
    app.get('/api/google-business/workflows/templates', requireAuth, (req, res) => {
      const templates = [
        { id: 'template_review_reply', name: 'Auto-Reply to Reviews', description: 'Automatically reply to new reviews using industry templates', trigger_type: 'new_review', actions: [{ type: 'reply_review', message: 'Thank you for your review!' }] },
        { id: 'template_negative_alert', name: 'Negative Review Alert', description: 'Send an alert when a negative review is received', trigger_type: 'review_negative', actions: [{ type: 'notify', channel: 'email', message: 'New negative review received' }] },
        { id: 'template_qa_answer', name: 'Auto-Answer Questions', description: 'Automatically answer new questions with a template response', trigger_type: 'new_question', actions: [{ type: 'answer_question', message: 'Thank you for your question! We will get back to you shortly.' }] },
        { id: 'template_weekly_insights', name: 'Weekly Insights Report', description: 'Sync insights and generate a weekly report', trigger_type: 'insight_alert', actions: [{ type: 'sync_insights', days: 7 }] },
        { id: 'template_post_promotion', name: 'Auto-Publish Scheduled Posts', description: 'Automatically publish posts that have reached their scheduled time', trigger_type: 'post_published', actions: [{ type: 'publish_post' }] },
      ];
      json(res, templates);
    });

    // ════════════════════════════════════════════════════════════
    //  MEDIA (10 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/media
    app.get('/api/google-business/media', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_media WHERE account_id IN (' + placeholders + ') ORDER BY order_index ASC, created_at DESC').all(...accountIds);
      json(res, rows);
    });

    // POST /api/google-business/media
    app.post('/api/google-business/media', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { account_id, media_type, media_url, thumbnail_url, caption, category, featured } = req.body;
      if (!account_id || !media_url) return errorJson(res, 'account_id and media_url are required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const maxOrder = db.prepare('SELECT max(order_index) as m FROM google_business_media WHERE account_id = ?').get(account_id).m || 0;
      db.prepare('INSERT INTO google_business_media (id, account_id, media_type, media_url, thumbnail_url, caption, category, featured, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(id, account_id, media_type || 'PHOTO', media_url, thumbnail_url || '', caption || '', category || '', featured ? 1 : 0, maxOrder + 1);
      logAudit(req, 'gbp_media_created', 'google_business', id, { media_type: media_type || 'PHOTO' });
      json(res, { id });
    });

    // GET /api/google-business/media/:id
    app.get('/api/google-business/media/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const media = db.prepare('SELECT * FROM google_business_media WHERE id = ?').get(req.params.id);
      if (!media) return errorJson(res, 'Media not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(media.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      json(res, media);
    });

    // PUT /api/google-business/media/:id
    app.put('/api/google-business/media/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const media = db.prepare('SELECT * FROM google_business_media WHERE id = ?').get(req.params.id);
      if (!media) return errorJson(res, 'Media not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(media.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { caption, category, featured } = req.body;
      db.prepare('UPDATE google_business_media SET caption = ?, category = ?, featured = ? WHERE id = ?').run(caption || media.caption, category || media.category, featured !== undefined ? (featured ? 1 : 0) : media.featured, req.params.id);
      logAudit(req, 'gbp_media_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/media/:id
    app.delete('/api/google-business/media/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const media = db.prepare('SELECT * FROM google_business_media WHERE id = ?').get(req.params.id);
      if (!media) return errorJson(res, 'Media not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(media.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      db.prepare('DELETE FROM google_business_media WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_media_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // POST /api/google-business/media/upload
    app.post('/api/google-business/media/upload', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { account_id, media_url, thumbnail_url, media_type, caption, category } = req.body;
      if (!account_id || !media_url) return errorJson(res, 'account_id and media_url are required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const id = U();
      const maxOrder = db.prepare('SELECT max(order_index) as m FROM google_business_media WHERE account_id = ?').get(account_id).m || 0;
      db.prepare('INSERT INTO google_business_media (id, account_id, media_type, media_url, thumbnail_url, caption, category, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, account_id, media_type || 'PHOTO', media_url, thumbnail_url || '', caption || '', category || '', maxOrder + 1);
      logAudit(req, 'gbp_media_uploaded', 'google_business', id, {});
      json(res, { id });
    });

    // POST /api/google-business/media/bulk-upload
    app.post('/api/google-business/media/bulk-upload', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { account_id, media_items } = req.body;
      if (!account_id || !Array.isArray(media_items)) return errorJson(res, 'account_id and media_items array are required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      const maxOrder = db.prepare('SELECT max(order_index) as m FROM google_business_media WHERE account_id = ?').get(account_id).m || 0;
      const results = [];
      for (let i = 0; i < media_items.length; i++) {
        const m = media_items[i];
        const id = U();
        db.prepare('INSERT INTO google_business_media (id, account_id, media_type, media_url, thumbnail_url, caption, category, order_index) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, account_id, m.media_type || 'PHOTO', m.media_url, m.thumbnail_url || '', m.caption || '', m.category || '', maxOrder + i + 1);
        results.push(id);
      }
      logAudit(req, 'gbp_media_bulk_uploaded', 'google_business', '', { count: results.length });
      json(res, { ids: results, count: results.length });
    });

    // GET /api/google-business/media/categories
    app.get('/api/google-business/media/categories', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT category, count(*) as count, group_concat(media_type) as types FROM google_business_media WHERE account_id IN (' + placeholders + ') AND category != "" GROUP BY category ORDER BY count DESC').all(...accountIds);
      json(res, rows);
    });

    // POST /api/google-business/media/reorder
    app.post('/api/google-business/media/reorder', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const { order } = req.body;
      if (!order || !Array.isArray(order)) return errorJson(res, 'order array is required');
      for (let i = 0; i < order.length; i++) {
        const mediaId = order[i];
        const media = db.prepare('SELECT * FROM google_business_media WHERE id = ?').get(mediaId);
        if (!media) continue;
        const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(media.account_id, pid);
        if (!account) continue;
        db.prepare('UPDATE google_business_media SET order_index = ? WHERE id = ?').run(i + 1, mediaId);
      }
      logAudit(req, 'gbp_media_reordered', 'google_business', '', { count: order.length });
      json(res, { success: true, reordered: order.length });
    });

    // POST /api/google-business/media/:id/sync-to-google
    app.post('/api/google-business/media/:id/sync-to-google', requireAuth, async (req, res) => {
      try {
        const pid = resolvePageId(req);
        const media = db.prepare('SELECT * FROM google_business_media WHERE id = ?').get(req.params.id);
        if (!media) return errorJson(res, 'Media not found', 404);
        const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(media.account_id, pid);
        if (!account) return errorJson(res, 'Access denied', 403);
        const result = await googleApiCall(media.account_id, '/accounts/' + account.location_id + '/mediaItems', 'POST', { mediaFormat: media.media_type, sourceUrl: media.media_url, caption: media.caption });
        if (result && result.name) {
          db.prepare('UPDATE google_business_media SET google_media_id = ?, google_synced = 1 WHERE id = ?').run(result.name, req.params.id);
        }
        logAudit(req, 'gbp_media_synced', 'google_business', req.params.id, {});
        json(res, { success: true, google_media_id: result ? result.name : '' });
      } catch (err) {
        errorJson(res, err.message, 500);
      }
    });

    // ════════════════════════════════════════════════════════════
    //  ATTRIBUTES (6 routes)
    // ════════════════════════════════════════════════════════════

    // GET /api/google-business/attributes
    app.get('/api/google-business/attributes', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const accountIds = db.prepare('SELECT id FROM google_business_accounts WHERE page_id = ?').all(pid).map(r => r.id);
      if (accountIds.length === 0) return json(res, []);
      const placeholders = accountIds.map(() => '?').join(',');
      const rows = db.prepare('SELECT * FROM google_business_attributes WHERE account_id IN (' + placeholders + ')').all(...accountIds);
      json(res, rows);
    });

    // POST /api/google-business/attributes
    app.post('/api/google-business/attributes', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const id = U();
      const { account_id, attribute_id, attribute_name, attribute_value, attribute_type } = req.body;
      if (!account_id || !attribute_id) return errorJson(res, 'account_id and attribute_id are required');
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(account_id, pid);
      if (!account) return errorJson(res, 'Account not found', 404);
      db.prepare('INSERT INTO google_business_attributes (id, account_id, attribute_id, attribute_name, attribute_value, attribute_type) VALUES (?, ?, ?, ?, ?, ?)').run(id, account_id, attribute_id, attribute_name || '', attribute_value || '', attribute_type || '');
      logAudit(req, 'gbp_attribute_created', 'google_business', id, { attribute_id });
      json(res, { id });
    });

    // GET /api/google-business/attributes/:id
    app.get('/api/google-business/attributes/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const attr = db.prepare('SELECT * FROM google_business_attributes WHERE id = ?').get(req.params.id);
      if (!attr) return errorJson(res, 'Attribute not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(attr.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      json(res, attr);
    });

    // PUT /api/google-business/attributes/:id
    app.put('/api/google-business/attributes/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const attr = db.prepare('SELECT * FROM google_business_attributes WHERE id = ?').get(req.params.id);
      if (!attr) return errorJson(res, 'Attribute not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(attr.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      const { attribute_name, attribute_value, attribute_type } = req.body;
      db.prepare('UPDATE google_business_attributes SET attribute_name = ?, attribute_value = ?, attribute_type = ? WHERE id = ?').run(attribute_name || attr.attribute_name, attribute_value || attr.attribute_value, attribute_type || attr.attribute_type, req.params.id);
      logAudit(req, 'gbp_attribute_updated', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // DELETE /api/google-business/attributes/:id
    app.delete('/api/google-business/attributes/:id', requireAuth, (req, res) => {
      const pid = resolvePageId(req);
      const attr = db.prepare('SELECT * FROM google_business_attributes WHERE id = ?').get(req.params.id);
      if (!attr) return errorJson(res, 'Attribute not found', 404);
      const account = db.prepare('SELECT id FROM google_business_accounts WHERE id = ? AND page_id = ?').get(attr.account_id, pid);
      if (!account) return errorJson(res, 'Access denied', 403);
      db.prepare('DELETE FROM google_business_attributes WHERE id = ?').run(req.params.id);
      logAudit(req, 'gbp_attribute_deleted', 'google_business', req.params.id, {});
      json(res, { success: true });
    });

    // POST /api/google-business/attributes/sync
    app.post('/api/google-business/attributes/sync', requireAuth, async (req, res) => {
      try {
        const { account_id } = req.body;
        if (!account_id) return errorJson(res, 'account_id is required');
        const result = await syncAttributes(account_id);
        logAudit(req, 'gbp_attributes_synced', 'google_business', account_id, { synced: result.synced });
        json(res, result);
      } catch (err) {
        errorJson(res, err.message, 500);
      }
    });

  } // end init()
};

module.exports = googleBusinessIntegration;
