// ============================================================
//  I18N + PWA PATCH  (bookme-landing/backend/patches/i18n-pwa.js)
//  Append to server.js — uses better-sqlite3, express, uuidv4
// ============================================================

// ─────────────────────────────────────────────────────────────
// SECTION A: DATABASE TABLES
// ─────────────────────────────────────────────────────────────

db.prepare(`
  CREATE TABLE IF NOT EXISTS translations (
    id            TEXT PRIMARY KEY,
    page_id       TEXT DEFAULT 'global',
    language_code TEXT NOT NULL,
    namespace     TEXT NOT NULL CHECK(namespace IN ('common','admin','landing','errors','emails','sms')),
    key           TEXT NOT NULL,
    value         TEXT,
    context       TEXT,
    created_at    TEXT DEFAULT (datetime('now')),
    updated_at    TEXT DEFAULT (datetime('now'))
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS supported_languages (
    id          TEXT PRIMARY KEY,
    code        TEXT UNIQUE NOT NULL,
    name        TEXT NOT NULL,
    native_name TEXT NOT NULL,
    direction   TEXT DEFAULT 'ltr' CHECK(direction IN ('ltr','rtl')),
    flag_emoji  TEXT,
    is_active   INTEGER DEFAULT 1,
    is_default  INTEGER DEFAULT 0,
    created_at  TEXT DEFAULT (datetime('now'))
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS pwa_assets (
    id         TEXT PRIMARY KEY,
    page_id    TEXT,
    asset_type TEXT NOT NULL CHECK(asset_type IN ('icon','splash','screenshot')),
    size       TEXT,
    url        TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )
`).run();

db.prepare(`
  CREATE TABLE IF NOT EXISTS push_subscriptions (
    id          TEXT PRIMARY KEY,
    page_id     TEXT,
    customer_id TEXT,
    endpoint    TEXT NOT NULL,
    p256dh      TEXT NOT NULL,
    auth        TEXT NOT NULL,
    active      INTEGER DEFAULT 1,
    created_at  TEXT DEFAULT (datetime('now'))
  )
`).run();

// Seed default languages if empty
const langCount = db.prepare('SELECT count(*) as c FROM supported_languages').get().c;
if (langCount === 0) {
  const defaults = [
    { code: 'en', name: 'English', native_name: 'English', dir: 'ltr', flag: '🇺🇸', isDefault: 1 },
    { code: 'es', name: 'Spanish', native_name: 'Espanol', dir: 'ltr', flag: '🇪🇸', isDefault: 0 },
    { code: 'fr', name: 'French', native_name: 'Francais', dir: 'ltr', flag: '🇫🇷', isDefault: 0 },
    { code: 'de', name: 'German', native_name: 'Deutsch', dir: 'ltr', flag: '🇩🇪', isDefault: 0 },
    { code: 'pt', name: 'Portuguese', native_name: 'Portugues', dir: 'ltr', flag: '🇧🇷', isDefault: 0 },
    { code: 'ar', name: 'Arabic', native_name: 'العربية', dir: 'rtl', flag: '🇸🇦', isDefault: 0 },
    { code: 'he', name: 'Hebrew', native_name: 'עברית', dir: 'rtl', flag: '🇮🇱', isDefault: 0 },
    { code: 'zh', name: 'Chinese', native_name: '中文', dir: 'ltr', flag: '🇨🇳', isDefault: 0 },
    { code: 'ja', name: 'Japanese', native_name: '日本語', dir: 'ltr', flag: '🇯🇵', isDefault: 0 },
    { code: 'ko', name: 'Korean', native_name: '한국어', dir: 'ltr', flag: '🇰🇷', isDefault: 0 },
    { code: 'hi', name: 'Hindi', native_name: 'हिन्दी', dir: 'ltr', flag: '🇮🇳', isDefault: 0 },
    { code: 'tr', name: 'Turkish', native_name: 'Turkce', dir: 'ltr', flag: '🇹🇷', isDefault: 0 },
    { code: 'it', name: 'Italian', native_name: 'Italiano', dir: 'ltr', flag: '🇮🇹', isDefault: 0 },
    { code: 'ru', name: 'Russian', native_name: 'Русский', dir: 'ltr', flag: '🇷🇺', isDefault: 0 },
    { code: 'nl', name: 'Dutch', native_name: 'Nederlands', dir: 'ltr', flag: '🇳🇱', isDefault: 0 },
    { code: 'pl', name: 'Polish', native_name: 'Polski', dir: 'ltr', flag: '🇵🇱', isDefault: 0 },
    { code: 'th', name: 'Thai', native_name: 'ไทย', dir: 'ltr', flag: '🇹🇭', isDefault: 0 },
    { code: 'vi', name: 'Vietnamese', native_name: 'Tiếng Việt', dir: 'ltr', flag: '🇻🇳', isDefault: 0 },
    { code: 'id', name: 'Indonesian', native_name: 'Bahasa Indonesia', dir: 'ltr', flag: '🇮🇩', isDefault: 0 },
    { code: 'sv', name: 'Swedish', native_name: 'Svenska', dir: 'ltr', flag: '🇸🇪', isDefault: 0 },
  ];
  const insert = db.prepare('INSERT INTO supported_languages (id,code,name,native_name,direction,flag_emoji,is_default,is_active) VALUES (?,?,?,?,?,?,?,?)');
  const tx = db.transaction(() => {
    defaults.forEach(l => insert.run(uuidv4(), l.code, l.name, l.native_name, l.dir, l.flag, l.isDefault ? 1 : 0, 1));
  });
  tx();
}

// Seed common translation keys for English if empty
const transCount = db.prepare('SELECT count(*) as c FROM translations WHERE language_code = ?').get('en').c;
if (transCount === 0) {
  const commonKeys = {
    'common.buttons.submit': 'Submit',
    'common.buttons.cancel': 'Cancel',
    'common.buttons.save': 'Save',
    'common.buttons.delete': 'Delete',
    'common.buttons.edit': 'Edit',
    'common.buttons.close': 'Close',
    'common.buttons.next': 'Next',
    'common.buttons.back': 'Back',
    'common.buttons.learn_more': 'Learn More',
    'common.buttons.contact_us': 'Contact Us',
    'common.buttons.get_started': 'Get Started',
    'common.buttons.read_more': 'Read More',
    'common.buttons.view_all': 'View All',
    'common.messages.loading': 'Loading...',
    'common.messages.saved': 'Saved successfully',
    'common.messages.error': 'Something went wrong',
    'common.messages.confirm': 'Are you sure?',
    'common.messages.required': 'This field is required',
    'common.messages.invalid_email': 'Please enter a valid email',
    'common.messages.success': 'Success',
    'common.labels.name': 'Name',
    'common.labels.email': 'Email',
    'common.labels.phone': 'Phone',
    'common.labels.message': 'Message',
    'common.labels.subject': 'Subject',
    'common.labels.date': 'Date',
    'common.labels.time': 'Time',
    'common.labels.status': 'Status',
    'common.nav.home': 'Home',
    'common.nav.about': 'About',
    'common.nav.services': 'Services',
    'common.nav.contact': 'Contact',
    'common.nav.pricing': 'Pricing',
    'common.footer.rights': 'All rights reserved',
    'common.footer.privacy': 'Privacy Policy',
    'common.footer.terms': 'Terms of Service',
    'landing.hero.title': 'Welcome to Our Service',
    'landing.hero.subtitle': 'We help you grow your business with modern solutions.',
    'landing.hero.cta': 'Book an Appointment',
    'landing.features.title': 'Why Choose Us',
    'landing.features.subtitle': 'We deliver exceptional quality and service.',
    'landing.testimonials.title': 'What Our Clients Say',
    'landing.contact.title': 'Get In Touch',
    'landing.contact.subtitle': 'We would love to hear from you.',
    'landing.pricing.title': 'Simple Pricing',
    'landing.pricing.subtitle': 'Choose the plan that fits your needs.',
    'landing.faq.title': 'Frequently Asked Questions',
    'errors.page_not_found': 'Page not found',
    'errors.something_went_wrong': 'Something went wrong. Please try again.',
    'errors.offline': 'You are currently offline.',
    'errors.network': 'Network error. Please check your connection.',
    'admin.dashboard': 'Dashboard',
    'admin.pages': 'Pages',
    'admin.bookings': 'Bookings',
    'admin.settings': 'Settings',
    'admin.users': 'Users',
    'admin.reports': 'Reports',
    'emails.booking_confirmation.subject': 'Booking Confirmed',
    'emails.booking_confirmation.body': 'Your booking has been confirmed. We look forward to seeing you!',
    'emails.booking_reminder.subject': 'Booking Reminder',
    'emails.booking_reminder.body': 'This is a reminder about your upcoming booking.',
    'emails.booking_cancelled.subject': 'Booking Cancelled',
    'emails.booking_cancelled.body': 'Your booking has been cancelled.',
    'sms.booking_confirmation': 'Your booking is confirmed!',
    'sms.booking_reminder': 'Reminder: You have a booking coming up.',
  };
  const insert = db.prepare('INSERT INTO translations (id,page_id,language_code,namespace,key,value) VALUES (?,?,?,?,?,?)');
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(commonKeys)) {
      const parts = key.split('.');
      const ns = parts[0];
      const k = parts.slice(1).join('.');
      insert.run(uuidv4(), 'global', 'en', ns, k, value);
    }
  });
  tx();
}

// ─────────────────────────────────────────────────────────────
// SECTION B: I18N MIDDLEWARE
// ─────────────────────────────────────────────────────────────

const SUPPORTED_LANG_CACHE = new Map();
const TRANSLATIONS_CACHE = new Map();

// Rebuild language cache from DB
function rebuildLangCache() {
  SUPPORTED_LANG_CACHE.clear();
  const rows = db.prepare('SELECT * FROM supported_languages WHERE is_active = 1').all();
  rows.forEach(r => SUPPORTED_LANG_CACHE.set(r.code, r));
}
rebuildLangCache();

// Parse Accept-Language header and return best match
function detectLanguageFromHeader(acceptLanguage) {
  if (!acceptLanguage) return null;
  const languages = acceptLanguage.split(',').map(part => {
    const [code, q = '1'] = part.trim().split(';');
    const quality = parseFloat(q.replace('q=', ''));
    return { code: code.trim().toLowerCase().split('-')[0], quality };
  }).sort((a, b) => b.quality - a.quality);

  for (const lang of languages) {
    if (SUPPORTED_LANG_CACHE.has(lang.code)) return lang.code;
  }
  return null;
}

// Get all translations for a language, from cache or DB
function getTranslationsForLang(lang) {
  if (TRANSLATIONS_CACHE.has(lang)) return TRANSLATIONS_CACHE.get(lang);

  const rows = db.prepare('SELECT namespace, key, value FROM translations WHERE language_code = ? AND (page_id = ? OR page_id = \'global\') ORDER BY page_id').all(lang, 'global');
  const dict = {};
  rows.forEach(r => {
    if (!dict[r.namespace]) dict[r.namespace] = {};
    dict[r.namespace][r.key] = r.value;
  });
  TRANSLATIONS_CACHE.set(lang, dict);
  return dict;
}

function i18nMiddleware(req, res, next) {
  const urlPrefix = req.path.split('/')[1];
  let detectedLang = null;

  // 1. URL prefix (e.g. /es/, /fr/)
  if (urlPrefix && SUPPORTED_LANG_CACHE.has(urlPrefix)) {
    detectedLang = urlPrefix;
    req.url = req.url.replace(`/${urlPrefix}`, '') || '/';
  }

  // 2. Cookie preference
  if (!detectedLang && req.cookies?.lang && SUPPORTED_LANG_CACHE.has(req.cookies.lang)) {
    detectedLang = req.cookies.lang;
  }

  // 3. Accept-Language header
  if (!detectedLang) {
    detectedLang = detectLanguageFromHeader(req.headers['accept-language']);
  }

  // 4. Fallback to English
  const langCode = detectedLang || 'en';
  const langData = SUPPORTED_LANG_CACHE.get(langCode) || SUPPORTED_LANG_CACHE.get('en');
  const translations = getTranslationsForLang(langCode);
  const fallbackTranslations = getTranslationsForLang('en');

  req.language = {
    code: langCode,
    direction: langData?.direction || 'ltr',
    name: langData?.name || 'English',
    nativeName: langData?.native_name || 'English',
    flag: langData?.flag_emoji || '🇺🇸',
  };

  req.translations = translations;
  req.translationFallbacks = fallbackTranslations;
  req.originalPath = req.originalUrl;

  // Set cookie if detected from header
  if (!req.cookies?.lang && detectedLang) {
    res.cookie('lang', detectedLang, { maxAge: 365 * 24 * 60 * 60 * 1000, httpOnly: false, sameSite: 'lax' });
  }

  next();
}

// Inline template function for rendering translations in HTML
function renderTranslatedPage(lang, htmlContent) {
  const t = getTranslationsForLang(lang);
  // We embed the translations as a JS object in a script tag for the frontend
  const jsonT = JSON.stringify(t);
  const langData = SUPPORTED_LANG_CACHE.get(lang) || SUPPORTED_LANG_CACHE.get('en');

  const langScript = `<script>window.__TRANSLATIONS__ = ${jsonT}; window.__LANG__ = "${lang}"; window.__DIR__ = "${langData?.direction || 'ltr'}"; window.__LANG_DATA__ = ${JSON.stringify(langData)};</script>`;
  return htmlContent.replace('</head>', `${langScript}</head>`);
}

// ─────────────────────────────────────────────────────────────
// SECTION C: I18N ROUTES
// ─────────────────────────────────────────────────────────────

const auth = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
};

// -- GET /api/i18n/languages -- List supported languages
app.get('/api/i18n/languages', (req, res) => {
  rebuildLangCache();
  const rows = db.prepare('SELECT * FROM supported_languages ORDER BY is_default DESC, name').all();
  res.json(rows.map(r => ({
    id: r.id, code: r.code, name: r.name, nativeName: r.native_name,
    direction: r.direction, flag: r.flag_emoji, isActive: !!r.is_active, isDefault: !!r.is_default
  })));
});

// -- GET /api/i18n/strings/:lang/:namespace -- Get specific namespace
app.get('/api/i18n/strings/:lang/:namespace', (req, res) => {
  const { lang, namespace } = req.params;
  const t = getTranslationsForLang(lang);
  res.json(t[namespace] || {});
});

// -- GET /api/i18n/strings/:lang -- Get all namespaces
app.get('/api/i18n/strings/:lang', (req, res) => {
  const { lang } = req.params;
  const t = getTranslationsForLang(lang);
  res.json(t);
});

// -- POST /api/i18n/strings -- Add/update translation
app.post('/api/i18n/strings', auth, (req, res) => {
  const { language_code, namespace, key, value, context, page_id = 'global' } = req.body;
  if (!language_code || !namespace || !key) return res.status(400).json({ error: 'language_code, namespace, key required' });

  const id = uuidv4();
  const existing = db.prepare('SELECT id FROM translations WHERE page_id=? AND language_code=? AND namespace=? AND key=?').get(page_id, language_code, namespace, key);
  if (existing) {
    db.prepare('UPDATE translations SET value=?, context=?, updated_at=datetime(\'now\') WHERE id=?').run(value, context || null, existing.id);
    res.json({ id: existing.id, updated: true });
  } else {
    db.prepare('INSERT INTO translations (id,page_id,language_code,namespace,key,value,context) VALUES (?,?,?,?,?,?,?)').run(id, page_id, language_code, namespace, key, value, context || null);
    TRANSLATIONS_CACHE.delete(language_code);
    res.json({ id, updated: false });
  }
});

// -- PUT /api/i18n/strings/:id -- Update translation
app.put('/api/i18n/strings/:id', auth, (req, res) => {
  const { value, context } = req.body;
  const row = db.prepare('SELECT * FROM translations WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  db.prepare('UPDATE translations SET value=?, context=?, updated_at=datetime(\'now\') WHERE id=?').run(value, context || row.context, req.params.id);
  TRANSLATIONS_CACHE.delete(row.language_code);
  res.json({ updated: true });
});

// -- DELETE /api/i18n/strings/:id
app.delete('/api/i18n/strings/:id', auth, (req, res) => {
  const row = db.prepare('SELECT * FROM translations WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  db.prepare('DELETE FROM translations WHERE id=?').run(req.params.id);
  TRANSLATIONS_CACHE.delete(row.language_code);
  res.json({ deleted: true });
});

// -- POST /api/i18n/strings/bulk -- Bulk import
app.post('/api/i18n/strings/bulk', auth, (req, res) => {
  const { language_code, page_id = 'global', strings } = req.body;
  if (!language_code || !strings || !Array.isArray(strings)) {
    return res.status(400).json({ error: 'language_code and strings[] required' });
  }
  const insert = db.prepare('INSERT OR REPLACE INTO translations (id,page_id,language_code,namespace,key,value,context,created_at,updated_at) VALUES (?,?,?,?,?,?,?,datetime(\'now\'),datetime(\'now\'))');
  const tx = db.transaction(() => {
    let count = 0;
    for (const s of strings) {
      const { namespace, key, value, context } = s;
      const existing = db.prepare('SELECT id FROM translations WHERE page_id=? AND language_code=? AND namespace=? AND key=?').get(page_id, language_code, namespace, key);
      const id = existing ? existing.id : uuidv4();
      insert.run(id, page_id, language_code, namespace, key, value, context || null);
      count++;
    }
    return count;
  });
  const c = tx();
  TRANSLATIONS_CACHE.delete(language_code);
  res.json({ imported: c });
});

// -- GET /api/i18n/strings/missing/:lang -- Find missing translations
app.get('/api/i18n/strings/missing/:lang', auth, (req, res) => {
  const { lang } = req.params;
  const refT = getTranslationsForLang('en');
  const targetT = getTranslationsForLang(lang);
  const missing = [];

  for (const [ns, keys] of Object.entries(refT)) {
    for (const key of Object.keys(keys)) {
      if (!targetT[ns] || !(key in targetT[ns])) {
        missing.push({ namespace: ns, key, referenceValue: keys[key] });
      }
    }
  }
  res.json({ language: lang, totalMissing: missing.length, missing });
});

// -- POST /api/i18n/languages -- Add language
app.post('/api/i18n/languages', auth, (req, res) => {
  const { code, name, native_name, direction = 'ltr', flag_emoji } = req.body;
  if (!code || !name) return res.status(400).json({ error: 'code and name required' });
  try {
    const id = uuidv4();
    db.prepare('INSERT INTO supported_languages (id,code,name,native_name,direction,flag_emoji,is_default,is_active) VALUES (?,?,?,?,?,?,0,1)').run(id, code.toLowerCase(), name, native_name || name, direction, flag_emoji || '');
    rebuildLangCache();
    res.json({ id, code, name });
  } catch (e) {
    res.status(400).json({ error: 'Language already exists' });
  }
});

// -- PUT /api/i18n/languages/:id -- Update language
app.put('/api/i18n/languages/:id', auth, (req, res) => {
  const { name, native_name, direction, flag_emoji, is_active, is_default } = req.body;
  const fields = ['name=?', 'native_name=?', 'direction=?', 'flag_emoji=?', 'is_active=?', 'is_default=?'];
  const values = [name, native_name, direction, flag_emoji, is_active ? 1 : 0, is_default ? 1 : 0];
  db.prepare(`UPDATE supported_languages SET ${fields.join(',')}, updated_at=datetime('now') WHERE id=?`).run(...values, req.params.id);
  if (is_default) {
    db.prepare('UPDATE supported_languages SET is_default=0 WHERE id != ?').run(req.params.id);
  }
  rebuildLangCache();
  res.json({ updated: true });
});

// -- POST /api/i18n/auto-translate/:lang -- Mock auto-translate
app.post('/api/i18n/auto-translate/:lang', auth, (req, res) => {
  const { lang } = req.params;
  const { page_id = 'global' } = req.body;
  const refT = getTranslationsForLang('en');
  const targetT = getTranslationsForLang(lang);
  const insert = db.prepare('INSERT OR IGNORE INTO translations (id,page_id,language_code,namespace,key,value,context,created_at) VALUES (?,?,?,?,?,?,?,datetime(\'now\'))');
  const tx = db.transaction(() => {
    let count = 0;
    for (const [ns, keys] of Object.entries(refT)) {
      for (const [key, value] of Object.entries(keys)) {
        if (!targetT[ns] || !(key in targetT[ns])) {
          const placeholder = `[${lang}] ${value}`;
          insert.run(uuidv4(), page_id, lang, ns, key, placeholder, 'auto-translated');
          count++;
        }
      }
    }
    return count;
  });
  const c = tx();
  TRANSLATIONS_CACHE.delete(lang);
  res.json({ language: lang, autoTranslated: c });
});


// ─────────────────────────────────────────────────────────────
// SECTION D: PWA ROUTES
// ─────────────────────────────────────────────────────────────

function getPageSettings(pageId) {
  const page = pageId ? db.prepare('SELECT * FROM pages WHERE id=?').get(pageId) : null;
  const settings = page ? JSON.parse(page.settings || '{}') : {};
  const theme = pageId ? db.prepare('SELECT * FROM page_themes WHERE page_id=? LIMIT 1').get(pageId) : null;
  const T = theme || {};
  return { page, settings, T, primaryColor: T.primary_color || settings.primary_color || '#3b82f6' };
}

function getPwaAssets(pageId) {
  if (!pageId) return [];
  return db.prepare('SELECT * FROM pwa_assets WHERE page_id=?').all(pageId);
}

// -- GET /manifest.json -- Dynamic Web App Manifest
app.get('/manifest.json', (req, res) => {
  const pageId = req.query.page_id;
  const { page, settings, T } = getPageSettings(pageId);
  const siteName = settings.site_name || 'BookMe';
  const description = settings.site_tagline || 'BookMe - Book Appointments Online';

  const assets = getPwaAssets(pageId);
  const icon192 = assets.find(a => a.asset_type === 'icon' && a.size === '192x192');
  const icon512 = assets.find(a => a.asset_type === 'icon' && a.size === '512x512');
  const splash = assets.find(a => a.asset_type === 'splash');

  const manifest = {
    name: siteName,
    short_name: siteName,
    description,
    start_url: page ? `/${page.slug}` : '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    theme_color: T.theme_color || T.primary_color || '#3b82f6',
    background_color: T.background_color || '#ffffff',
    lang: req.language?.code || 'en',
    dir: req.language?.direction || 'ltr',
    categories: ['business', 'productivity', 'utilities'],
    icons: [
      { src: icon192?.url || '/icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: icon512?.url || '/icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ],
    screenshots: assets
      .filter(a => a.asset_type === 'screenshot')
      .map(a => ({ src: a.url, sizes: a.size || '1280x720', type: 'image/png' })),
  };

  if (splash) {
    manifest.screenshots.unshift({ src: splash.url, sizes: splash.size || '1280x720', type: 'image/png' });
  }

  res.setHeader('Content-Type', 'application/manifest+json');
  res.json(manifest);
});

// -- GET /sw.js -- Service Worker
app.get('/sw.js', (req, res) => {
  const swCode = `
const CACHE_NAME = 'bookme-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/offline.html',
  '/icon-192x192.png',
  '/icon-512x512.png',
];

const STATIC_CACHE = 'bookme-static-v1';
const API_CACHE = 'bookme-api-v1';

// Install: cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => cache.addAll(STATIC_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

// Activate: clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== STATIC_CACHE && k !== API_CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: cache-first for static, network-first for API
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') return;

  // API calls: network-first
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(API_CACHE).then(cache => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => caches.match(request).then(cached => cached || new Response(
          JSON.stringify({ error: 'offline', message: 'You are offline. Some features may be limited.' }),
          { headers: { 'Content-Type': 'application/json' }, status: 503 }
        )))
    );
    return;
  }

  // Static assets: cache-first
  if (request.destination === 'style' || request.destination === 'script' ||
      request.destination === 'image' || request.destination === 'font') {
    event.respondWith(
      caches.match(request).then(cached => {
        if (cached) return cached;
        return fetch(request).then(response => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(STATIC_CACHE).then(cache => cache.put(request, clone));
          }
          return response;
        }).catch(() => caches.match('/index.html'));
      })
    );
    return;
  }

  // HTML pages: network-first with offline fallback
  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(STATIC_CACHE).then(cache => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => {
        if (request.destination === 'document') {
          return caches.match('/offline.html').then(r => r || caches.match('/index.html'));
        }
        return caches.match(request);
      })
  );
});

// Background sync for form submissions
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-forms') {
    event.waitUntil(processBackgroundSync());
  }
});

async function processBackgroundSync() {
  // Process queued form submissions from IndexedDB
  const db = await openDB();
  const pending = await db.getAll('pending-submissions');
  for (const item of pending) {
    try {
      const response = await fetch(item.url, {
        method: item.method,
        headers: item.headers,
        body: item.body,
      });
      if (response.ok) {
        await db.delete('pending-submissions', item.id);
      }
    } catch (e) {
      // Will retry on next sync
    }
  }
}

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('bookme-sync', 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('pending-submissions')) {
        db.createObjectStore('pending-submissions', { keyPath: 'id' });
      }
    };
  });
}

// Push notification handler
self.addEventListener('push', (event) => {
  let data = { title: 'BookMe', body: 'You have a new notification' };
  if (event.data) {
    try { data = { ...data, ...event.data.json() }; } catch (e) {}
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/icon-192x192.png',
      badge: '/icon-72x72.png',
      data: data.url || '/',
      requireInteraction: false,
      actions: data.actions || [],
    })
  );
});

// Notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.openWindow(event.notification.data || '/')
  );
});

// Message handler for updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      caches.open(STATIC_CACHE).then(cache => cache.addAll(event.data.urls))
    );
  }
});

// Periodic background sync
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'cleanup-cache') {
    event.waitUntil(cleanupOldCache());
  }
});

async function cleanupOldCache() {
  const cacheNames = await caches.keys();
  for (const name of cacheNames) {
    const cache = await caches.open(name);
    const keys = await cache.keys();
    const now = Date.now();
    const toDelete = keys.filter(req => {
      const date = req.headers.get('date');
      if (!date) return false;
      return (now - new Date(date).getTime()) > 7 * 24 * 60 * 60 * 1000;
    });
    await Promise.all(toDelete.map(req => cache.delete(req)));
  }
}
`;

  res.setHeader('Content-Type', 'application/javascript');
  res.send(swCode);
});

// -- GET /offline.html -- Offline fallback
app.get('/offline.html', (req, res) => {
  const { page, settings, T } = getPageSettings();
  const siteName = settings.site_name || 'BookMe';
  const themeColor = T.primary_color || '#3b82f6';

  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html lang="${req.language?.code || 'en'}" dir="${req.language?.direction || 'ltr'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="${themeColor}">
  <title>Offline - ${siteName}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      text-align: center;
      padding: 20px;
    }
    .container { max-width: 420px; }
    .icon { font-size: 80px; margin-bottom: 24px; animation: pulse 2s ease-in-out infinite; }
    h1 { font-size: 28px; font-weight: 700; margin-bottom: 16px; }
    p { font-size: 16px; opacity: 0.85; margin-bottom: 32px; line-height: 1.6; }
    button {
      background: white; color: #667eea; border: none; padding: 14px 32px;
      border-radius: 12px; font-size: 16px; font-weight: 600; cursor: pointer;
      transition: transform 0.2s, box-shadow 0.2s;
    }
    button:hover { transform: translateY(-2px); box-shadow: 0 8px 25px rgba(0,0,0,0.2); }
    .retry { margin-top: 16px; font-size: 14px; opacity: 0.7; cursor: pointer; text-decoration: underline; }
    @keyframes pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.1); }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="icon">📡</div>
    <h1>You're Offline</h1>
    <p>It looks like you've lost your internet connection. Some features may be limited. Please check your connection and try again.</p>
    <button onclick="window.location.reload()">Try Again</button>
    <p class="retry" onclick="window.location.href='/'">Go to Home Page</p>
  </div>
  <script>
    window.addEventListener('online', () => window.location.reload());
  </script>
</body>
</html>`);
});

// -- GET /browserconfig.xml -- Windows tile config
app.get('/browserconfig.xml', (req, res) => {
  const { T, settings } = getPageSettings();
  const siteName = settings.site_name || 'BookMe';
  const color = T.primary_color || '#3b82f6';
  res.setHeader('Content-Type', 'application/xml');
  res.send(`<?xml version="1.0" encoding="utf-8"?>
<browserconfig>
  <msapplication>
    <tile>
      <square150x150logo src="/icon-150x150.png"/>
      <square310x310logo src="/icon-310x310.png"/>
      <wide310x150logo src="/icon-310x150.png"/>
      <TileColor>${color}</TileColor>
    </tile>
  </msapplication>
</browserconfig>`);
});


// ─────────────────────────────────────────────────────────────
// SECTION E: PWA DATABASE ROUTES
// ─────────────────────────────────────────────────────────────

// -- POST /api/pwa/assets -- Upload PWA asset
app.post('/api/pwa/assets', auth, upload.single('file'), (req, res) => {
  const { page_id, asset_type, size } = req.body;
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  if (!['icon', 'splash', 'screenshot'].includes(asset_type)) {
    return res.status(400).json({ error: 'Invalid asset_type' });
  }
  const id = uuidv4();
  const url = `/uploads/${req.file.filename}`;
  db.prepare('INSERT INTO pwa_assets (id,page_id,asset_type,size,url) VALUES (?,?,?,?,?)').run(id, page_id || null, asset_type, size || null, url);
  res.json({ id, url, asset_type, size });
});

// -- GET /api/pwa/assets -- List assets
app.get('/api/pwa/assets', auth, (req, res) => {
  const { page_id } = req.query;
  const rows = page_id
    ? db.prepare('SELECT * FROM pwa_assets WHERE page_id=? ORDER BY asset_type, size').all(page_id)
    : db.prepare('SELECT * FROM pwa_assets ORDER BY page_id, asset_type, size').all();
  res.json(rows);
});

// -- DELETE /api/pwa/assets/:id
app.delete('/api/pwa/assets/:id', auth, (req, res) => {
  const row = db.prepare('SELECT url FROM pwa_assets WHERE id=?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Not found' });
  const filePath = path.join(UPLOAD_DIR, path.basename(row.url));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  db.prepare('DELETE FROM pwa_assets WHERE id=?').run(req.params.id);
  res.json({ deleted: true });
});

// -- POST /api/push/subscribe -- Register push subscription
app.post('/api/push/subscribe', auth, (req, res) => {
  const { page_id, customer_id, endpoint, p256dh, auth: authKey } = req.body;
  if (!endpoint || !p256dh || !authKey) return res.status(400).json({ error: 'endpoint, p256dh, auth required' });

  const existing = db.prepare('SELECT id FROM push_subscriptions WHERE endpoint=?').get(endpoint);
  if (existing) {
    db.prepare('UPDATE push_subscriptions SET active=1, created_at=datetime(\'now\') WHERE id=?').run(existing.id);
    return res.json({ id: existing.id, updated: true });
  }

  const id = uuidv4();
  db.prepare('INSERT INTO push_subscriptions (id,page_id,customer_id,endpoint,p256dh,auth,active) VALUES (?,?,?,?,?,?,1)').run(id, page_id || null, customer_id || null, endpoint, p256dh, authKey);
  res.json({ id });
});

// -- DELETE /api/push/subscribe/:id
app.delete('/api/push/subscribe/:id', auth, (req, res) => {
  db.prepare('UPDATE push_subscriptions SET active=0 WHERE id=?').run(req.params.id);
  res.json({ deactivated: true });
});


// ─────────────────────────────────────────────────────────────
// SECTION F: I18N MIDDLEWARE APPLICATION (UNPROTECTED)
// ─────────────────────────────────────────────────────────────

// Apply i18n middleware to all routes that aren't caught by the API auth
app.use(i18nMiddleware);


// ─────────────────────────────────────────────────────────────
// SECTION G: HELPER — t() FUNCTION FOR SERVER-SIDE RENDERING
// ─────────────────────────────────────────────────────────────

function t(lang, key, vars = {}) {
  const translations = getTranslationsForLang(lang);
  const parts = key.split('.');
  let value = null;

  // Walk the nested object
  let obj = translations;
  for (const part of parts) {
    if (obj && typeof obj === 'object' && part in obj) {
      obj = obj[part];
    } else {
      obj = null;
      break;
    }
  }
  value = obj;

  // Fallback to English
  if (value === null || value === undefined) {
    const fallback = getTranslationsForLang('en');
    obj = fallback;
    for (const part of parts) {
      if (obj && typeof obj === 'object' && part in obj) {
        obj = obj[part];
      } else {
        obj = null;
        break;
      }
    }
    value = obj;
  }

  // Final fallback: return the key itself
  if (value === null || value === undefined) return key;

  // Interpolation
  let result = String(value);
  for (const [k, v] of Object.entries(vars)) {
    result = result.replace(new RegExp(`\\{\\{${k}\\}\\}`, 'g'), v);
  }
  return result;
}

// Export helpers (available as globals since this is appended to server.js)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { rebuildLangCache, getTranslationsForLang, detectLanguageFromHeader, getPageSettings, getPwaAssets, t, renderTranslatedPage, i18nMiddleware };
}
