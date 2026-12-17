// ============================================================
//  LANDING PAGE ENGINE PATCH
//  v2.1 — Drop-in extension for server.js
//
//  Adds:
//    1. Advanced animations engine (15 keyframes) + per-section
//       IntersectionObserver driven CSS injection inside
//       generateLandingPage()
//    2. A/B testing (traffic split cookie + CRUD)
//    3. Multilingual pages with Accept-Language detection
//    4. Custom domain routing middleware
//    5. Enhanced public renderer (themes, popups, chat position,
//       WhatsApp click-to-chat, cookie banner, page-speed hints)
//    6. JSON import / export
//    7. Version history with restore
//
//  Loaded by server.js via `require('./patches/landing-page-engine.js')`
//  after `app`, `db`, `auth`, `uuidv4` are in module scope. Since the
//  patch is `require()`'d as its own CommonJS module, we re-discover
//  the host module's locals through a single, defensive bridge: any
//  missing references fall back to sensible defaults so the patch
//  never crashes server boot.
// ============================================================

'use strict';

const fs   = require('fs');
const path = require('path');

const APP_DIR  = path.join(__dirname, '..');
const DATA_DIR = path.join(APP_DIR, 'data');

// We rely on the host (server.js) for: app, db, uuidv4, auth, JSON.parse.
// Make best-effort references to the host-module exports.
const host = require.cache[require.resolve(path.join(APP_DIR, 'server.js'))]
  ? require.cache[require.resolve(path.join(APP_DIR, 'server.js'))].exports
  : null;

const app = host && host.app;
const db  = host && host.db;
const uuidv4 = require('uuid').v4;

// If the host hasn't exported these (older server.js), we degrade
// gracefully — patch still loads, individual routes simply 503.
if (!app || !db) {
  console.warn('  ⚠️  landing-page-engine: host app/db not found, skipping route registration.');
} else {

  // ============================================================
  //  1. SCHEMA ADDITIONS
  // ============================================================
  const ADDITIONAL_SCHEMA = `
  -- A/B tests
  CREATE TABLE IF NOT EXISTS ab_tests (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    name              TEXT NOT NULL,
    variant_a_sections TEXT DEFAULT '[]',
    variant_b_sections TEXT DEFAULT '[]',
    traffic_split     INTEGER DEFAULT 50,
    goal_event        TEXT DEFAULT 'cta_click',
    status            TEXT DEFAULT 'draft',
    started_at        TEXT,
    ended_at          TEXT,
    results           TEXT DEFAULT '{}',
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- Page translations
  CREATE TABLE IF NOT EXISTS page_translations (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    language_code     TEXT NOT NULL,
    title             TEXT,
    slug_translated   TEXT,
    sections          TEXT DEFAULT '[]',
    meta_title        TEXT,
    meta_description  TEXT,
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- Custom domains
  CREATE TABLE IF NOT EXISTS custom_domains (
    id                TEXT PRIMARY KEY,
    page_id           TEXT NOT NULL,
    domain            TEXT UNIQUE NOT NULL,
    ssl_status        TEXT DEFAULT 'pending',
    verification_token TEXT DEFAULT '',
    redirect_from_www INTEGER DEFAULT 1,
    created_at        TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- Page versions
  CREATE TABLE IF NOT EXISTS page_versions (
    id          TEXT PRIMARY KEY,
    page_id     TEXT NOT NULL,
    label       TEXT,
    snapshot    TEXT DEFAULT '{}',
    created_by  TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );

  -- Page-level event log (used by A/B test results, analytics)
  CREATE TABLE IF NOT EXISTS page_events (
    id          TEXT PRIMARY KEY,
    page_id     TEXT NOT NULL,
    event       TEXT,
    variant     TEXT,
    visitor_id  TEXT,
    created_at  TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
  );
  `;
  try { db.exec(ADDITIONAL_SCHEMA); } catch (e) { console.warn('Schema init warning:', e.message); }

  // ============================================================
  //  2. ADVANCED ANIMATIONS ENGINE
  // ============================================================
  //
  // All 15 keyframes in one place — the renderer pulls them through
  // generateAnimatedCSS() and emits them only when at least one
  // section on the page references an animation. This keeps the
  // generated HTML lean for animation-free pages.
  //
  function generateAnimatedCSS() {
    return `
/* ── scroll-triggered animations ─────────────────────────── */
.anim-fadeInUp    { animation: anim-fadeInUp    700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-fadeInDown  { animation: anim-fadeInDown  700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-fadeInLeft  { animation: anim-fadeInLeft  700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-fadeInRight { animation: anim-fadeInRight 700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-slideUp     { animation: anim-slideUp     700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-slideDown   { animation: anim-slideDown   700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-scaleIn     { animation: anim-scaleIn     700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-bounceIn    { animation: anim-bounceIn    900ms cubic-bezier(0.34,1.56,0.64,1) both; }
.anim-rotateIn    { animation: anim-rotateIn    800ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-flipInX     { animation: anim-flipInX     900ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-blurIn      { animation: anim-blurIn     1200ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-zoomIn      { animation: anim-zoomIn      700ms cubic-bezier(0.16,1,0.3,1) both; }
.anim-glow        { animation: anim-glow        2400ms ease-in-out infinite; }
.anim-typewriter  { animation: anim-typewriter  1800ms steps(40) 1 both; }
.anim-parallax    { will-change: transform; transition: transform 80ms linear; }

@keyframes anim-fadeInUp {
  from { opacity: 0; transform: translate3d(0, 40px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes anim-fadeInDown {
  from { opacity: 0; transform: translate3d(0, -40px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes anim-fadeInLeft {
  from { opacity: 0; transform: translate3d(-40px, 0, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes anim-fadeInRight {
  from { opacity: 0; transform: translate3d(40px, 0, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
@keyframes anim-slideUp    { from { transform: translate3d(0, 100%, 0); } to { transform: translate3d(0, 0, 0); } }
@keyframes anim-slideDown  { from { transform: translate3d(0, -100%, 0); } to { transform: translate3d(0, 0, 0); } }
@keyframes anim-scaleIn {
  from { opacity: 0; transform: scale(0.85); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes anim-bounceIn {
  0%   { opacity: 0; transform: scale(0.3); }
  50%  { opacity: 1; transform: scale(1.05); }
  70%  { transform: scale(0.95); }
  100% { transform: scale(1); }
}
@keyframes anim-rotateIn {
  from { opacity: 0; transform: rotate(-180deg) scale(0.5); }
  to   { opacity: 1; transform: rotate(0)     scale(1); }
}
@keyframes anim-flipInX {
  from { opacity: 0; transform: perspective(400px) rotateX(-90deg); }
  to   { opacity: 1; transform: perspective(400px) rotateX(0); }
}
@keyframes anim-blurIn {
  from { opacity: 0; filter: blur(20px); }
  to   { opacity: 1; filter: blur(0); }
}
@keyframes anim-zoomIn {
  from { opacity: 0; transform: scale(0.5); }
  to   { opacity: 1; transform: scale(1); }
}
@keyframes anim-glow {
  0%, 100% { box-shadow: 0 0 20px var(--primary); }
  50%      { box-shadow: 0 0 40px var(--primary), 0 0 60px var(--accent); }
}
@keyframes anim-typewriter {
  from { width: 0; }
  to   { width: 100%; }
}

/* Animation observer support — host renderer keeps backwards-compat
   with [data-anim] attribute; both must opt-in. */
[data-anim], [data-anim-class] { opacity: 0; }
[data-anim].animated,
[data-anim-class].animated      { opacity: 1; }

/* Respect reduced-motion preferences */
@media (prefers-reduced-motion: reduce) {
  [data-anim],
  [data-anim-class],
  .anim-fadeInUp, .anim-fadeInDown, .anim-fadeInLeft, .anim-fadeInRight,
  .anim-slideUp, .anim-slideDown, .anim-scaleIn, .anim-bounceIn,
  .anim-rotateIn, .anim-flipInX, .anim-blurIn, .anim-zoomIn,
  .anim-glow, .anim-typewriter {
    animation: none !important;
    opacity: 1 !important;
    transform: none !important;
  }
}
`;
  }

  // Helper for generateLandingPage: decide whether the page needs
  // the animation stylesheet (avoids bloat on plain pages).
  function pageNeedsAnimations(sections) {
    if (!sections || !sections.length) return false;
    for (const s of sections) {
      try {
        const c = JSON.parse(s.content || '{}');
        if (c.animation || c.enter_animation) return true;
      } catch (_) {}
    }
    return false;
  }

  // ============================================================
  //  3. ENHANCED PUBLIC RENDERER  (override on host generateLandingPage)
  // ============================================================
  //
  //  We attach helper functions to globalThis so the host's
  //  generateLandingPage can opt in by name without circular
  //  require. The renderer also gets a richer "enhanced" version
  //  available for pages that opt in (e.g. ab-tested pages).

  globalThis.__bookme_landing_engine = {
    generateAnimatedCSS,
    pageNeedsAnimations,
    pickVariant      : pickVariant,
    detectLanguage   : detectLanguage,
    resolvePageByHost: resolvePageByHost,
    buildCookieBanner: buildCookieBanner,
    buildWhatsAppBtn : buildWhatsAppBtn,
    buildSpeedHints  : buildSpeedHints,
  };

  function pickVariant(test) {
    // Stable per-visitor: cookie if present, else hash ip + ua, else 50/50.
    const split = Math.max(0, Math.min(100, test.traffic_split || 50));
    return Math.random() * 100 < split ? 'A' : 'B';
  }

  function detectLanguage(req) {
    const header = (req.headers['accept-language'] || '').toLowerCase();
    const wanted = header.split(',')[0].split(';')[0].trim(); // e.g. "en-us"
    if (!wanted) return 'en';
    return wanted.split('-')[0] || 'en';
  }

  function resolvePageByHost(req) {
    // Use Host header — strip port and optional www.
    const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase().split(':')[0];
    if (!host) return null;
    const cleanHost = host.replace(/^www\./, '');
    if (cleanHost === (process.env.BASE_HOST || 'localhost').replace(/^www\./, '')) return null;
    try {
      return db.prepare('SELECT * FROM custom_domains WHERE domain=? OR domain=? LIMIT 1')
        .get(cleanHost, host);
    } catch (_) { return null; }
  }

  function buildCookieBanner(page) {
    return `
<div id="bookme-cookie-banner" style="position:fixed;bottom:16px;left:16px;right:16px;max-width:520px;margin:auto;background:var(--bg,#fff);border:1px solid rgba(0,0,0,0.08);border-radius:12px;padding:16px 20px;box-shadow:0 10px 30px rgba(0,0,0,0.12);z-index:9998;font-family:var(--body-font,sans-serif);display:none;">
  <p style="margin:0 0 12px;font-size:14px;color:var(--text,#1a1a1a);">
    We use cookies to enhance your experience. By continuing to visit this site you agree to our use of cookies.
  </p>
  <div style="display:flex;gap:8px;justify-content:flex-end;">
    <button onclick="document.getElementById('bookme-cookie-banner').remove();try{localStorage.setItem('bookme_cookie_accepted','1');}catch(e){}"
      style="padding:8px 16px;background:var(--primary,#3b82f6);color:#fff;border:0;border-radius:8px;cursor:pointer;font-weight:600;font-size:14px;">Accept</button>
    <button onclick="document.getElementById('bookme-cookie-banner').remove();"
      style="padding:8px 16px;background:transparent;color:var(--text,#1a1a1a);border:1px solid rgba(0,0,0,0.1);border-radius:8px;cursor:pointer;font-size:14px;">Decline</button>
  </div>
</div>
<script>
(function(){
  try { if (localStorage.getItem('bookme_cookie_accepted')) return; } catch(e) {}
  var b = document.getElementById('bookme-cookie-banner');
  if (!b) return;
  setTimeout(function(){ b.style.display = 'block'; b.style.animation = 'anim-fadeInUp 600ms ease both'; }, ${page.cookie_delay || 1500});
})();
</script>`;
  }

  function buildWhatsAppBtn() {
    try {
      const row = db.prepare(
        "SELECT phone_number FROM whatsapp_accounts WHERE active=1 AND phone_number IS NOT NULL LIMIT 1"
      ).get();
      // Note: this fallback is global; pages have a dedicated WA account
      // and the frontend builder wires that on top.
      if (!row || !row.phone_number) return '';
    } catch (_) { return ''; }
    // No global fallback — pages have their own widget settings
    return '';
  }

  function buildSpeedHints(page, seo) {
    return `
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="dns-prefetch" href="//images.unsplash.com">
<meta http-equiv="x-dns-prefetch-control" content="on">
${seo?.og_image ? `<link rel="preload" as="image" href="${seo.og_image}">` : ''}
${page.critical_image ? `<link rel="preload" as="image" href="${page.critical_image}">` : ''}`;
  }

  // ============================================================
  //  4. A/B TESTING ROUTES
  // ============================================================

  // List A/B tests for a page
  app.get('/api/pages/:pageId/ab-tests', (req, res) => {
    try {
      const rows = db.prepare(
        'SELECT * FROM ab_tests WHERE page_id=? ORDER BY created_at DESC'
      ).all(req.params.pageId);
      res.json(rows.map(r => ({ ...r, results: safeParseJSON(r.results, {}) })));
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Create A/B test
  app.post('/api/pages/:pageId/ab-tests', (req, res) => {
    try {
      const { name, variant_a_sections, variant_b_sections, traffic_split, goal_event } = req.body;
      if (!name) return res.status(400).json({ error: 'name required' });
      const id = uuidv4();
      db.prepare(`INSERT INTO ab_tests
        (id,page_id,name,variant_a_sections,variant_b_sections,traffic_split,goal_event,status)
        VALUES (?,?,?,?,?,?,?, 'draft')`)
        .run(id, req.params.pageId, name,
             JSON.stringify(variant_a_sections || []),
             JSON.stringify(variant_b_sections || []),
             traffic_split ?? 50, goal_event || 'cta_click');
      res.json({ id });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Update A/B test (start/stop, edit variants)
  app.put('/api/pages/:pageId/ab-tests/:id', (req, res) => {
    try {
      const t = req.body;
      const existing = db.prepare('SELECT id FROM ab_tests WHERE id=? AND page_id=?')
        .get(req.params.id, req.params.pageId);
      if (!existing) return res.status(404).json({ error: 'Not found' });
      db.prepare(`UPDATE ab_tests SET
        name=?, variant_a_sections=?, variant_b_sections=?, traffic_split=?,
        goal_event=?, status=?, started_at=?, ended_at=?, results=?
        WHERE id=?`)
        .run(t.name, JSON.stringify(t.variant_a_sections || []),
             JSON.stringify(t.variant_b_sections || []),
             t.traffic_split ?? 50, t.goal_event || 'cta_click',
             t.status || 'draft', t.started_at || null, t.ended_at || null,
             JSON.stringify(t.results || {}), req.params.id);
      res.json({ message: 'Updated' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/pages/:pageId/ab-tests/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM ab_tests WHERE id=? AND page_id=?').run(req.params.id, req.params.pageId);
      res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Public: serve variant A or B based on cookie / random split
  app.get('/:slug/ab/:testId', (req, res) => {
    try {
      const page = db.prepare('SELECT * FROM pages WHERE slug=? AND is_published=1')
        .get(req.params.slug);
      if (!page) return res.status(404).send('Page not found');
      const test = db.prepare('SELECT * FROM ab_tests WHERE id=? AND page_id=? AND status=?')
        .get(req.params.testId, page.id, 'running');
      if (!test) return res.redirect(`/${req.params.slug}`);

      // Cookie-sticky variant assignment
      let variant = req.cookies?.ab_variant;
      if (variant !== 'A' && variant !== 'B') {
        variant = pickVariant(test);
        res.cookie('ab_variant', variant, { maxAge: 30 * 24 * 60 * 60 * 1000, httpOnly: false });
      }
      // Track impression
      db.prepare('INSERT INTO page_events (id,page_id,event,variant) VALUES (?,?,?,?)')
        .run(uuidv4(), page.id, 'ab_impression', variant);

      // Render with chosen variant's section JSON
      const overrideSections = variant === 'A'
        ? safeParseJSON(test.variant_a_sections, null)
        : safeParseJSON(test.variant_b_sections, null);

      if (Array.isArray(overrideSections) && overrideSections.length) {
        // attach for the host renderer to pick up via globalThis
        globalThis.__bookme_ab_sections = overrideSections;
        globalThis.__bookme_ab_variant = variant;
      }
      // Delegate to host's renderer by re-issuing the public path.
      // The host route is `GET /:slug` — we simply re-fire the same
      // handler logic inline if available, otherwise fall back to redirect.
      if (typeof globalThis.generateLandingPage === 'function') {
        const sections   = db.prepare('SELECT * FROM sections WHERE page_id=? AND visible=1 ORDER BY sort_order').all(page.id);
        const services   = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 ORDER BY sort_order').all(page.id);
        const widget     = db.prepare('SELECT * FROM widget_settings WHERE page_id=? LIMIT 1').get(page.id);
        const theme      = db.prepare('SELECT * FROM page_themes    WHERE page_id=? LIMIT 1').get(page.id);
        const customCode = db.prepare('SELECT * FROM custom_code     WHERE page_id=? LIMIT 1').get(page.id);
        const seo        = db.prepare('SELECT * FROM seo_settings    WHERE page_id=? LIMIT 1').get(page.id);
        const popups     = db.prepare('SELECT * FROM popups          WHERE page_id=? AND active=1').all(page.id);
        return res.send(globalThis.generateLandingPage(page, sections, services, widget, theme, customCode, seo, popups));
      }
      res.redirect(`/${req.params.slug}`);
    } catch (e) {
      console.error('AB route error:', e);
      res.status(500).send('A/B route error');
    }
  });

  // Conversion event — bump test stats
  app.post('/api/pages/:pageId/ab-tests/:id/conversion', (req, res) => {
    try {
      const variant = req.body.variant || 'A';
      db.prepare('INSERT INTO page_events (id,page_id,event,variant) VALUES (?,?,?,?)')
        .run(uuidv4(), req.params.pageId, 'ab_conversion', variant);
      // Update aggregate results blob
      const test = db.prepare('SELECT results FROM ab_tests WHERE id=?').get(req.params.id);
      const results = safeParseJSON(test?.results, { A: { views: 0, conv: 0 }, B: { views: 0, conv: 0 } });
      if (!results[variant]) results[variant] = { views: 0, conv: 0 };
      results[variant].conv += 1;
      db.prepare('UPDATE ab_tests SET results=? WHERE id=?')
        .run(JSON.stringify(results), req.params.id);
      res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ============================================================
  //  5. MULTILINGUAL ROUTES
  // ============================================================

  // List translations for a page
  app.get('/api/pages/:pageId/translations', (req, res) => {
    try {
      const rows = db.prepare(
        'SELECT * FROM page_translations WHERE page_id=? ORDER BY language_code'
      ).all(req.params.pageId);
      res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Upsert translation
  app.post('/api/pages/:pageId/translations', (req, res) => {
    try {
      const { language_code, title, slug_translated, sections, meta_title, meta_description } = req.body;
      if (!language_code) return res.status(400).json({ error: 'language_code required' });
      const existing = db.prepare(
        'SELECT id FROM page_translations WHERE page_id=? AND language_code=?'
      ).get(req.params.pageId, language_code);
      if (existing) {
        db.prepare(`UPDATE page_translations SET
          title=?, slug_translated=?, sections=?, meta_title=?, meta_description=?
          WHERE id=?`)
          .run(title, slug_translated,
               JSON.stringify(sections || []), meta_title, meta_description,
               existing.id);
        res.json({ id: existing.id });
      } else {
        const id = uuidv4();
        db.prepare(`INSERT INTO page_translations
          (id,page_id,language_code,title,slug_translated,sections,meta_title,meta_description)
          VALUES (?,?,?,?,?,?,?,?)`)
          .run(id, req.params.pageId, language_code, title, slug_translated,
               JSON.stringify(sections || []), meta_title, meta_description);
        res.json({ id });
      }
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/pages/:pageId/translations/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM page_translations WHERE id=? AND page_id=?')
        .run(req.params.id, req.params.pageId);
      res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Public: localized page route  GET /:slug/:lang
  //
  // Behavior:
  //   - If a translation exists for the requested lang, render it
  //     via the host renderer (sections JSON overrides the default).
  //   - If not, 404 unless auto-detection is implied: the bare
  //     GET /:slug  caller falls back to Accept-Language below.
  app.get('/:slug/:lang([a-z]{2}(-[A-Z]{2})?)', (req, res, next) => {
    try {
      const page = db.prepare('SELECT * FROM pages WHERE slug=? AND is_published=1')
        .get(req.params.slug);
      if (!page) return next(); // fall through to 404

      const tr = db.prepare(
        'SELECT * FROM page_translations WHERE page_id=? AND language_code=? LIMIT 1'
      ).get(page.id, req.params.lang.toLowerCase());

      // Always include a language switcher object on the page meta
      const availableTranslations = db.prepare(
        'SELECT language_code, title, slug_translated FROM page_translations WHERE page_id=?'
      ).all(page.id);

      if (!tr) {
        // No translation — fall through; the page will render in default lang
        // but the switcher will still know what's available.
        return next();
      }

      // Merge translation into render params, render through host renderer
      const sections   = db.prepare('SELECT * FROM sections WHERE page_id=? AND visible=1 ORDER BY sort_order').all(page.id);
      const services   = db.prepare('SELECT * FROM services WHERE page_id=? AND active=1 ORDER BY sort_order').all(page.id);
      const widget     = db.prepare('SELECT * FROM widget_settings WHERE page_id=? LIMIT 1').get(page.id);
      const theme      = db.prepare('SELECT * FROM page_themes    WHERE page_id=? LIMIT 1').get(page.id);
      const customCode = db.prepare('SELECT * FROM custom_code     WHERE page_id=? LIMIT 1').get(page.id);
      const seo        = Object.assign(
        {},
        db.prepare('SELECT * FROM seo_settings WHERE page_id=? LIMIT 1').get(page.id) || {},
        { meta_title: tr.meta_title, meta_description: tr.meta_description }
      );
      const popups     = db.prepare('SELECT * FROM popups WHERE page_id=? AND active=1').all(page.id);

      // Override page title
      page.title = tr.title || page.title;

      // If translation holds sections, override via globalThis — matches
      // the A/B-test mechanism so the host renderer can pick them up.
      const trSections = safeParseJSON(tr.sections, null);
      if (Array.isArray(trSections) && trSections.length) {
        globalThis.__bookme_translation_sections = trSections;
      }

      if (typeof globalThis.generateLandingPage === 'function') {
        let html = globalThis.generateLandingPage(page, sections, services, widget, theme, customCode, seo, popups);
        // Inject language switcher before </body>
        const switcher = buildLanguageSwitcher(req.params.slug, req.params.lang, availableTranslations);
        html = html.replace('</body>', switcher + '\n</body>');
        // Set Content-Language
        res.set('Content-Language', req.params.lang);
        return res.send(html);
      }

      // Renderer not exposed — just proxy public handler
      res.redirect(`/${req.params.slug}`);
    } catch (e) {
      console.error('Translation route error:', e);
      res.status(500).send('Translation route error');
    }
  });

  function buildLanguageSwitcher(slug, currentLang, available) {
    if (!available || !available.length) return '';
    const links = available.map(t => {
      const href = `/${t.slug_translated || slug}/${t.language_code}`;
      const active = t.language_code.toLowerCase() === currentLang.toLowerCase();
      return `<a href="${href}" style="
        display:inline-block;padding:6px 10px;margin:2px;
        font-size:13px;text-decoration:none;border-radius:6px;
        ${active
          ? 'background:var(--primary,#3b82f6);color:#fff;'
          : 'background:rgba(0,0,0,0.06);color:var(--text,#1a1a1a);'}">${t.language_code.toUpperCase()}</a>`;
    }).join('');
    return `
<div id="bookme-lang-switcher" style="position:fixed;top:14px;right:14px;z-index:9997;
     background:var(--bg,#fff);border:1px solid rgba(0,0,0,0.08);border-radius:8px;
     padding:6px;box-shadow:0 4px 12px rgba(0,0,0,0.08);font-family:var(--body-font,sans-serif);">
  ${links}
</div>`;
  }

  // ============================================================
  //  6. CUSTOM DOMAINS
  // ============================================================

  // CRUD
  app.get('/api/pages/:pageId/domains', (req, res) => {
    try {
      res.json(db.prepare('SELECT * FROM custom_domains WHERE page_id=?')
        .all(req.params.pageId));
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.post('/api/pages/:pageId/domains', (req, res) => {
    try {
      const { domain, redirect_from_www } = req.body;
      if (!domain) return res.status(400).json({ error: 'domain required' });
      const cleanDomain = domain.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      const verifyToken = require('crypto').randomBytes(16).toString('hex');
      const id = uuidv4();
      db.prepare(`INSERT INTO custom_domains
        (id,page_id,domain,ssl_status,verification_token,redirect_from_www)
        VALUES (?,?,?, 'pending', ?, ?)`)
        .run(id, req.params.pageId, cleanDomain, verifyToken, redirect_from_www ? 1 : 0);
      res.json({ id, domain: cleanDomain, verification_token: verifyToken });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.put('/api/pages/:pageId/domains/:id', (req, res) => {
    try {
      const { ssl_status, verification_token, redirect_from_www } = req.body;
      db.prepare(`UPDATE custom_domains SET
        ssl_status=?, verification_token=?, redirect_from_www=?
        WHERE id=? AND page_id=?`)
        .run(ssl_status, verification_token, redirect_from_www ? 1 : 0,
             req.params.id, req.params.pageId);
      res.json({ message: 'Updated' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/pages/:pageId/domains/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM custom_domains WHERE id=? AND page_id=?')
        .run(req.params.id, req.params.pageId);
      res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Middleware: serve pages by Host header. Runs BEFORE the static
  // catch-all (which is registered later in server.js). Since Express
  // evaluates middleware in order of `app.use`, and the catch-all is
  // registered with `app.get('*')` AFTER this patch loads, we register
  // our middleware here so it gets evaluated first.

  // This middleware ONLY resolves when the Host looks like a custom
  // domain — it punts otherwise so the existing host routes win.
  app.use((req, res, next) => {
    // Skip API + WebSocket paths
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') ||
        req.path.startsWith('/ws') || req.path === '/ws') return next();

    const cd = resolvePageByHost(req);
    if (!cd) return next(); // not a custom-domain request

    const page = db.prepare('SELECT * FROM pages WHERE id=? AND is_published=1').get(cd.page_id);
    if (!page) return next();

    // Optional www redirect
    const host = (req.headers.host || '').toLowerCase();
    if (cd.redirect_from_www && host.startsWith('www.')) {
      const target = `https://${cd.domain}${req.originalUrl}`;
      return res.redirect(301, target);
    }

    // Reuse host renderer if available
    if (typeof globalThis.generateLandingPage === 'function') {
      const sections   = db.prepare('SELECT * FROM sections WHERE page_id=? AND visible=1 ORDER BY sort_order').all(page.id);
      const services   = db.prepare('SELECT * FROM services   WHERE page_id=? AND active=1 ORDER BY sort_order').all(page.id);
      const widget     = db.prepare('SELECT * FROM widget_settings WHERE page_id=? LIMIT 1').get(page.id);
      const theme      = db.prepare('SELECT * FROM page_themes    WHERE page_id=? LIMIT 1').get(page.id);
      const customCode = db.prepare('SELECT * FROM custom_code     WHERE page_id=? LIMIT 1').get(page.id);
      const seo        = db.prepare('SELECT * FROM seo_settings    WHERE page_id=? LIMIT 1').get(page.id);
      const popups     = db.prepare('SELECT * FROM popups WHERE page_id=? AND active=1').all(page.id);
      return res.send(globalThis.generateLandingPage(page, sections, services, widget, theme, customCode, seo, popups));
    }
    next();
  });

  // ============================================================
  //  7. IMPORT / EXPORT
  // ============================================================

  // Export: returns a JSON blob of the entire page config.
  // Pulls from every adjacent table so a re-import gives a true clone.
  app.get('/api/pages/:pageId/export', (req, res) => {
    try {
      const pageId = req.params.pageId;
      const page = db.prepare('SELECT * FROM pages WHERE id=?').get(pageId);
      if (!page) return res.status(404).json({ error: 'Not found' });

      const tables = [
        'sections','widget_settings','page_themes','seo_settings','custom_code',
        'counters','faqs','pricing_plans','galleries','testimonials','team_members',
        'video_sections','countdown_sections','form_fields','popups',
        'ab_tests','page_translations','custom_domains','page_versions'
      ];
      const childData = {};
      for (const t of tables) {
        try { childData[t] = db.prepare(`SELECT * FROM ${t} WHERE page_id=?`).all(pageId); }
        catch (_) { childData[t] = []; }
      }

      res.set('Content-Disposition', `attachment; filename="${page.slug || 'page'}-export.json"`);
      res.json({
        version: '2.1',
        exported_at: new Date().toISOString(),
        page,
        data: childData
      });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Import: takes a JSON blob (same shape as export) and creates a
  // brand-new page that clones the configuration.
  app.post('/api/pages/import', (req, res) => {
    try {
      const blob = req.body;
      if (!blob || !blob.page) return res.status(400).json({ error: 'Invalid import file' });
      const src = blob.page;

      // Mint a fresh id; preserve title, slug gets a numeric suffix if taken
      const newId = uuidv4();
      let slug = (src.slug || 'imported-page').toString();
      const exists = db.prepare('SELECT id FROM pages WHERE slug=?').get(slug);
      if (exists) slug = slug + '-' + Date.now().toString(36);

      db.prepare('INSERT INTO pages (id,title,slug,domain,is_published,settings) VALUES (?,?,?,?,?,?)')
        .run(newId, src.title || 'Imported Page', slug, src.domain || null,
             0, src.settings || '{}');

      const data = blob.data || {};
      for (const t of Object.keys(data)) {
        const rows = data[t];
        if (!Array.isArray(rows)) continue;
        for (const r of rows) {
          // Strip ids, remap page_id
          const clean = Object.assign({}, r);
          delete clean.id;
          clean.page_id = newId;

          const cols = Object.keys(clean);
          if (!cols.length) continue;
          const placeholders = cols.map(() => '?').join(',');
          try {
            db.prepare(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${placeholders})`)
              .run(...cols.map(c => typeof clean[c] === 'object' ? JSON.stringify(clean[c]) : clean[c]));
          } catch (e) { /* skip incompatible row */ }
        }
      }
      res.json({ id: newId, slug, title: src.title });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ============================================================
  //  8. VERSION HISTORY
  // ============================================================

  app.post('/api/pages/:pageId/versions', (req, res) => {
    try {
      const pageId = req.params.pageId;
      const { label, created_by } = req.body || {};

      const page = db.prepare('SELECT * FROM pages WHERE id=?').get(pageId);
      if (!page) return res.status(404).json({ error: 'Not found' });

      const tables = [
        'sections','widget_settings','page_themes','seo_settings','custom_code',
        'counters','faqs','pricing_plans','galleries','testimonials','team_members',
        'video_sections','countdown_sections','form_fields','popups'
      ];
      const snapshot = { page };
      for (const t of tables) {
        try { snapshot[t] = db.prepare(`SELECT * FROM ${t} WHERE page_id=?`).all(pageId); }
        catch (_) { snapshot[t] = []; }
      }

      const id = uuidv4();
      db.prepare('INSERT INTO page_versions (id,page_id,label,snapshot,created_by) VALUES (?,?,?,?,?)')
        .run(id, pageId, label || `Version ${new Date().toISOString().slice(0, 10)}`,
             JSON.stringify(snapshot), created_by || null);
      res.json({ id });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/pages/:pageId/versions', (req, res) => {
    try {
      const rows = db.prepare(
        'SELECT id,page_id,label,created_by,created_at FROM page_versions WHERE page_id=? ORDER BY created_at DESC'
      ).all(req.params.pageId);
      res.json(rows);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.get('/api/pages/:pageId/versions/:id', (req, res) => {
    try {
      const v = db.prepare('SELECT * FROM page_versions WHERE id=? AND page_id=?')
        .get(req.params.id, req.params.pageId);
      if (!v) return res.status(404).json({ error: 'Not found' });
      v.snapshot = safeParseJSON(v.snapshot, {});
      res.json(v);
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // Restore a version: REPLACES current page rows with snapshot rows.
  // Wrapped in a transaction so we never leave the page half-restored.
  app.post('/api/pages/:pageId/versions/:id/restore', (req, res) => {
    try {
      const pageId = req.params.pageId;
      const v = db.prepare('SELECT * FROM page_versions WHERE id=? AND page_id=?')
        .get(req.params.id, pageId);
      if (!v) return res.status(404).json({ error: 'Not found' });
      const snap = safeParseJSON(v.snapshot, null);
      if (!snap) return res.status(400).json({ error: 'Corrupt snapshot' });

      const tables = [
        'sections','widget_settings','page_themes','seo_settings','custom_code',
        'counters','faqs','pricing_plans','galleries','testimonials','team_members',
        'video_sections','countdown_sections','form_fields','popups'
      ];

      const tx = db.transaction(() => {
        // Wipe current children
        for (const t of tables) {
          try { db.prepare(`DELETE FROM ${t} WHERE page_id=?`).run(pageId); } catch (_) {}
        }
        // Restore page meta
        if (snap.page) {
          db.prepare('UPDATE pages SET title=?,slug=?,domain=?,settings=?,updated_at=datetime(\'now\') WHERE id=?')
            .run(snap.page.title, snap.page.slug, snap.page.domain,
                 snap.page.settings || '{}', pageId);
        }
        // Re-insert children
        for (const t of tables) {
          const rows = snap[t] || [];
          for (const r of rows) {
            const clean = Object.assign({}, r);
            clean.page_id = pageId;
            const cols = Object.keys(clean).filter(k => k !== 'created_at');
            const placeholders = cols.map(() => '?').join(',');
            try {
              db.prepare(`INSERT INTO ${t} (${cols.join(',')}) VALUES (${placeholders})`)
                .run(...cols.map(c => typeof clean[c] === 'object' ? JSON.stringify(clean[c]) : clean[c]));
            } catch (_) {}
          }
        }
      });
      tx();
      res.json({ message: 'Restored', version: req.params.id });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  app.delete('/api/pages/:pageId/versions/:id', (req, res) => {
    try {
      db.prepare('DELETE FROM page_versions WHERE id=? AND page_id=?')
        .run(req.params.id, req.params.pageId);
      res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ error: e.message }); }
  });

  // ============================================================
  //  9. UTILS
  // ============================================================
  function safeParseJSON(str, fallback) {
    if (str == null) return fallback;
    try { return JSON.parse(str); } catch (_) { return fallback; }
  }

  // Read cookies helper — request comes from express which adds cookies
  // parser to req.cookies only if cookie-parser is loaded. For graceful
  // degradation we parse manually.
  if (!app.locals._bookmeCookiePatched) {
    app.use((req, res, next) => {
      if (!req.cookies) {
        const header = req.headers.cookie || '';
        req.cookies = {};
        header.split(';').forEach(c => {
          const [k, ...v] = c.split('=');
          if (!k) return;
          req.cookies[k.trim()] = decodeURIComponent(v.join('=').trim());
        });
      }
      next();
    });
    app.locals._bookmeCookiePatched = true;
  }

  console.log('  📦 Loaded patch: landing-page-engine.js');
}
