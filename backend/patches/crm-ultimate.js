/**
 * BookMe Ultimate Extension — Blog CMS, Gallery, Products, Marketing, UI Customization
 */

// ─────────────────────────────────────────────
// 1. BLOG CMS
// ─────────────────────────────────────────────
const BLOG_SCHEMA = `
CREATE TABLE IF NOT EXISTS blog_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  color TEXT DEFAULT '#3b82f6',
  parent_id INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blog_tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, slug)
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  content TEXT NOT NULL,
  excerpt TEXT,
  featured_image TEXT,
  category_id INTEGER,
  status TEXT DEFAULT 'draft',
  visibility TEXT DEFAULT 'public',
  meta_title TEXT,
  meta_description TEXT,
  meta_keywords TEXT,
  og_image TEXT,
  allow_comments INTEGER DEFAULT 1,
  allow_share INTEGER DEFAULT 1,
  is_featured INTEGER DEFAULT 0,
  view_count INTEGER DEFAULT 0,
  comment_count INTEGER DEFAULT 0,
  published_at DATETIME,
  scheduled_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blog_post_tags (
  post_id INTEGER NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (post_id, tag_id)
);

CREATE TABLE IF NOT EXISTS blog_comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  parent_id INTEGER DEFAULT 0,
  author_name TEXT NOT NULL,
  author_email TEXT,
  author_website TEXT,
  content TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  ip_address TEXT,
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS blog_post_views (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  post_id INTEGER NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 2. GALLERY
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS gallery_albums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  cover_image TEXT,
  sort_order INTEGER DEFAULT 0,
  is_public INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gallery_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  album_id INTEGER DEFAULT 0,
  title TEXT,
  file_url TEXT NOT NULL,
  file_type TEXT DEFAULT 'image',
  thumbnail_url TEXT,
  caption TEXT,
  alt_text TEXT,
  tags TEXT,
  sort_order INTEGER DEFAULT 0,
  is_featured INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 3. PRODUCTS / SERVICES
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  short_description TEXT,
  type TEXT DEFAULT 'product',
  price REAL DEFAULT 0,
  sale_price REAL,
  currency TEXT DEFAULT 'USD',
  sku TEXT,
  category TEXT,
  tags TEXT,
  images TEXT,
  featured_image TEXT,
  status TEXT DEFAULT 'active',
  is_featured INTEGER DEFAULT 0,
  is_visible INTEGER DEFAULT 1,
  stock_quantity INTEGER DEFAULT -1,
  track_inventory INTEGER DEFAULT 0,
  allow_reviews INTEGER DEFAULT 1,
  meta_title TEXT,
  meta_description TEXT,
  custom_fields TEXT,
  variants TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  parent_id INTEGER DEFAULT 0,
  image_url TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS product_reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT,
  rating INTEGER DEFAULT 5,
  title TEXT,
  content TEXT,
  status TEXT DEFAULT 'pending',
  is_verified INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 4. MARKETING
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS marketing_campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  subject TEXT,
  content TEXT NOT NULL,
  template_id INTEGER,
  recipients_query TEXT,
  recipient_count INTEGER DEFAULT 0,
  scheduled_at DATETIME,
  sent_at DATETIME,
  status TEXT DEFAULT 'draft',
  channel_config TEXT,
  personalization TEXT,
  open_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  bounce_count INTEGER DEFAULT 0,
  reply_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketing_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  subject TEXT,
  content TEXT NOT NULL,
  variables TEXT,
  category TEXT,
  is_public INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketing_automations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  trigger_conditions TEXT,
  steps TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  run_count INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketing_channel_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  sms_provider TEXT DEFAULT 'twilio',
  sms_api_key TEXT,
  sms_api_secret TEXT,
  sms_sender_id TEXT,
  sms_enabled INTEGER DEFAULT 0,
  whatsapp_provider TEXT DEFAULT 'twilio',
  whatsapp_api_key TEXT,
  whatsapp_api_secret TEXT,
  whatsapp_phone_number TEXT,
  whatsapp_enabled INTEGER DEFAULT 0,
  whatsapp_template TEXT,
  smtp_host TEXT,
  smtp_port INTEGER DEFAULT 587,
  smtp_username TEXT,
  smtp_password TEXT,
  smtp_from_email TEXT,
  smtp_from_name TEXT,
  smtp_secure INTEGER DEFAULT 1,
  smtp_enabled INTEGER DEFAULT 0,
  sip_host TEXT,
  sip_username TEXT,
  sip_password TEXT,
  sip_caller_id TEXT,
  sip_enabled INTEGER DEFAULT 0,
  voice_provider TEXT DEFAULT 'twilio',
  voice_api_key TEXT,
  voice_api_secret TEXT,
  voice_sender_id TEXT,
  voice_enabled INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketing_sms_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER,
  recipient TEXT NOT NULL,
  message TEXT,
  status TEXT DEFAULT 'pending',
  provider_response TEXT,
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS marketing_voice_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER,
  recipient TEXT NOT NULL,
  message TEXT,
  voice_url TEXT,
  status TEXT DEFAULT 'pending',
  provider_response TEXT,
  sent_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 5. UI CUSTOMIZATION
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ui_themes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  is_active INTEGER DEFAULT 0,
  config_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ui_navbar_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  config_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ui_sidebar_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  config_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ui_page_overrides (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  page_key TEXT NOT NULL,
  config_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(admin_id, page_key)
);

CREATE TABLE IF NOT EXISTS ui_custom_css (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  css_content TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS ui_custom_js (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL UNIQUE,
  js_content TEXT DEFAULT '',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────
-- 6. CART / ORDERS (for products)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  order_number TEXT NOT NULL UNIQUE,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  items TEXT NOT NULL,
  subtotal REAL DEFAULT 0,
  tax REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  total REAL DEFAULT 0,
  status TEXT DEFAULT 'pending',
  payment_status TEXT DEFAULT 'pending',
  payment_method TEXT,
  shipping_address TEXT,
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_blog_posts_admin ON blog_posts(admin_id);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(admin_id, status);
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(admin_id, slug);
CREATE INDEX IF NOT EXISTS idx_products_admin ON products(admin_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(admin_id, status);
CREATE INDEX IF NOT EXISTS idx_marketing_campaigns ON marketing_campaigns(admin_id, status);
`;

function seed(db) {
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?,?)');
  const defs = [
    ['blog_enabled', '1'],
    ['gallery_enabled', '1'],
    ['products_enabled', '1'],
    ['marketing_enabled', '1'],
    ['ui_customization_enabled', '1'],
    ['site_description', ''],
    ['site_keywords', ''],
    ['site_og_image', ''],
    ['posts_per_page', '10'],
    ['comments_auto_approve', '0'],
  ];
  defs.forEach(([k, v]) => ins.run(k, v));
}

// ─────────────────────────────────────────────
// API ROUTES
// ─────────────────────────────────────────────
function init(app, db, auth, audit, uuid) {

  // ── BLOG: Categories ──────────────────────
  app.get('/api/blog/categories', auth, (req, res) => {
    const { search, parent_id } = req.query;
    let sql = 'SELECT * FROM blog_categories WHERE admin_id = ?';
    const params = [req.admin.id];
    if (search) { sql += ' AND name LIKE ?'; params.push(`%${search}%`); }
    if (parent_id !== undefined) { sql += ' AND parent_id = ?'; params.push(Number(parent_id)); }
    sql += ' ORDER BY sort_order, name';
    const rows = db.prepare(sql).all(...params);
    res.json(rows);
  });

  app.post('/api/blog/categories', auth, (req, res) => {
    const { name, description, color, parent_id } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      const r = db.prepare('INSERT INTO blog_categories (admin_id, name, slug, description, color, parent_id) VALUES (?,?,?,?,?,?)')
        .run(req.admin.id, name, slug, description || '', color || '#3b82f6', Number(parent_id) || 0);
      audit(req.admin.id, 'create', 'blog_category', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/blog/categories/:id', auth, (req, res) => {
    const { name, description, color, parent_id } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    db.prepare('UPDATE blog_categories SET name=?, slug=?, description=?, color=?, parent_id=? WHERE id=? AND admin_id=?')
      .run(name, slug, description || '', color || '#3b82f6', Number(parent_id) || 0, req.params.id, req.admin.id);
    audit(req.admin.id, 'update', 'blog_category', { id: req.params.id });
    res.json({ ok: true });
  });

  app.delete('/api/blog/categories/:id', auth, (req, res) => {
    db.prepare('UPDATE blog_posts SET category_id = NULL WHERE category_id = ?').run(req.params.id);
    db.prepare('DELETE FROM blog_categories WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'blog_category', { id: req.params.id });
    res.json({ ok: true });
  });

  // ── BLOG: Tags ───────────────────────────
  app.get('/api/blog/tags', auth, (req, res) => {
    const rows = db.prepare('SELECT * FROM blog_tags WHERE admin_id = ? ORDER BY name').all(req.admin.id);
    res.json(rows);
  });

  app.post('/api/blog/tags', auth, (req, res) => {
    const { name } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      const r = db.prepare('INSERT INTO blog_tags (admin_id, name, slug) VALUES (?,?,?)').run(req.admin.id, name, slug);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.delete('/api/blog/tags/:id', auth, (req, res) => {
    db.prepare('DELETE FROM blog_post_tags WHERE tag_id = ?').run(req.params.id);
    db.prepare('DELETE FROM blog_tags WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'blog_tag', { id: req.params.id });
    res.json({ ok: true });
  });

  // ── BLOG: Posts ──────────────────────────
  app.get('/api/blog/posts', auth, (req, res) => {
    const { status, search, category, tag, page = 1, limit = 20 } = req.query;
    let sql = `SELECT p.*, c.name as category_name FROM blog_posts p
               LEFT JOIN blog_categories c ON p.category_id = c.id
               WHERE p.admin_id = ?`;
    const params = [req.admin.id];
    if (status) { sql += ' AND p.status = ?'; params.push(status); }
    if (search) { sql += ' AND (p.title LIKE ? OR p.content LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (category) { sql += ' AND p.category_id = ?'; params.push(category); }
    sql += ' ORDER BY p.created_at DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), (Number(page) - 1) * Number(limit));
    const rows = db.prepare(sql).all(...params);
    const total = db.prepare('SELECT count(*) as c FROM blog_posts WHERE admin_id = ?' + (status ? ' AND status = ?' : '')).get(req.admin.id, ...(status ? [status] : []));
    res.json({ posts: rows, total: total.c, page: Number(page), limit: Number(limit) });
  });

  app.get('/api/blog/posts/:id', auth, (req, res) => {
    const row = db.prepare('SELECT * FROM blog_posts WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const tags = db.prepare('SELECT t.* FROM blog_tags t JOIN blog_post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?').all(req.params.id);
    res.json({ ...row, tags });
  });

  app.post('/api/blog/posts', auth, (req, res) => {
    const { title, content, excerpt, featured_image, category_id, status, meta_title, meta_description, meta_keywords, tags, is_featured, allow_comments, scheduled_at } = req.body;
    const slug = (title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').substring(0, 100) + '-' + Date.now().toString(36);
    const now = new Date().toISOString();
    const publishedAt = status === 'published' ? now : (scheduled_at || null);
    try {
      const r = db.prepare(`INSERT INTO blog_posts (admin_id, title, slug, content, excerpt, featured_image, category_id, status, meta_title, meta_description, meta_keywords, is_featured, allow_comments, published_at, scheduled_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.admin.id, title, slug, content, excerpt || '', featured_image || '', category_id || null, status || 'draft', meta_title || '', meta_description || '', meta_keywords || '', is_featured ? 1 : 0, allow_comments !== false ? 1 : 0, publishedAt, scheduled_at || null);
      const postId = r.lastInsertRowid;
      if (tags && tags.length) {
        const tagIns = db.prepare('INSERT OR IGNORE INTO blog_tags (admin_id, name, slug) VALUES (?,?,?)');
        const linkIns = db.prepare('INSERT OR IGNORE INTO blog_post_tags (post_id, tag_id) VALUES (?,?)');
        tags.forEach(t => {
          const tSlug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          tagIns.run(req.admin.id, t, tSlug);
          const tagRow = db.prepare('SELECT id FROM blog_tags WHERE slug = ? AND admin_id = ?').get(tSlug, req.admin.id);
          if (tagRow) linkIns.run(postId, tagRow.id);
        });
      }
      audit(req.admin.id, 'create', 'blog_post', { id: postId, title });
      res.json({ id: postId, slug });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/blog/posts/:id', auth, (req, res) => {
    const { title, content, excerpt, featured_image, category_id, status, meta_title, meta_description, meta_keywords, tags, is_featured, allow_comments } = req.body;
    db.prepare(`UPDATE blog_posts SET title=?, content=?, excerpt=?, featured_image=?, category_id=?, status=?, meta_title=?, meta_description=?, meta_keywords=?, is_featured=?, allow_comments=?, updated_at=CURRENT_TIMESTAMP WHERE id=? AND admin_id=?`)
      .run(title, content, excerpt || '', featured_image || '', category_id || null, status || 'draft', meta_title || '', meta_description || '', meta_keywords || '', is_featured ? 1 : 0, allow_comments !== false ? 1 : 0, req.params.id, req.admin.id);
    if (tags) {
      db.prepare('DELETE FROM blog_post_tags WHERE post_id = ?').run(req.params.id);
      const tagIns = db.prepare('INSERT OR IGNORE INTO blog_tags (admin_id, name, slug) VALUES (?,?,?)');
      const linkIns = db.prepare('INSERT OR IGNORE INTO blog_post_tags (post_id, tag_id) VALUES (?,?)');
      tags.forEach(t => {
        const tSlug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        tagIns.run(req.admin.id, t, tSlug);
        const tagRow = db.prepare('SELECT id FROM blog_tags WHERE slug = ? AND admin_id = ?').get(tSlug, req.admin.id);
        if (tagRow) linkIns.run(req.params.id, tagRow.id);
      });
    }
    audit(req.admin.id, 'update', 'blog_post', { id: req.params.id });
    res.json({ ok: true });
  });

  app.delete('/api/blog/posts/:id', auth, (req, res) => {
    db.prepare('DELETE FROM blog_post_tags WHERE post_id = ?').run(req.params.id);
    db.prepare('DELETE FROM blog_comments WHERE post_id = ?').run(req.params.id);
    db.prepare('DELETE FROM blog_posts WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'blog_post', { id: req.params.id });
    res.json({ ok: true });
  });

  // ── BLOG: Comments ───────────────────────
  app.get('/api/blog/posts/:id/comments', auth, (req, res) => {
    const comments = db.prepare('SELECT * FROM blog_comments WHERE post_id = ? ORDER BY created_at ASC').all(req.params.id);
    res.json(comments);
  });

  app.put('/api/blog/comments/:id', auth, (req, res) => {
    const { status } = req.body;
    db.prepare('UPDATE blog_comments SET status = ? WHERE id = ?').run(status, req.params.id);
    audit(req.admin.id, 'update', 'blog_comment', { id: req.params.id, status });
    res.json({ ok: true });
  });

  app.delete('/api/blog/comments/:id', auth, (req, res) => {
    db.prepare('DELETE FROM blog_comments WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // ── BLOG: Public View ────────────────────
  app.get('/blog/:slug', (req, res) => {
    const post = db.prepare('SELECT * FROM blog_posts WHERE slug = ? AND status = ?').get(req.params.slug, 'published');
    if (!post) return res.status(404).send('Not found');
    db.prepare('UPDATE blog_posts SET view_count = view_count + 1 WHERE id = ?').run(post.id);
    db.prepare('INSERT INTO blog_post_views (post_id, ip_address) VALUES (?,?)').run(post.id, req.ip);
    const tags = db.prepare('SELECT t.* FROM blog_tags t JOIN blog_post_tags pt ON t.id = pt.tag_id WHERE pt.post_id = ?').all(post.id);
    const comments = db.prepare('SELECT * FROM blog_comments WHERE post_id = ? AND status = ? ORDER BY created_at ASC').all(post.id, 'approved');
    res.json({ ...post, tags, comments });
  });

  app.get('/blog', (req, res) => {
    const { page = 1, category, tag, search } = req.query;
    let sql = 'SELECT p.*, c.name as category_name FROM blog_posts p LEFT JOIN blog_categories c ON p.category_id = c.id WHERE p.status = ?';
    const params = ['published'];
    if (category) { sql += ' AND p.category_id = ?'; params.push(category); }
    if (search) { sql += ' AND (p.title LIKE ? OR p.content LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    sql += ' ORDER BY p.published_at DESC LIMIT ? OFFSET ?';
    params.push(20, (Number(page) - 1) * 20);
    const rows = db.prepare(sql).all(...params);
    res.json({ posts: rows });
  });

  app.get('/blog/categories', (req, res) => {
    const rows = db.prepare('SELECT bc.*, COUNT(p.id) as post_count FROM blog_categories bc LEFT JOIN blog_posts p ON bc.id = p.category_id AND p.status = ? WHERE bc.admin_id = ? GROUP BY bc.id ORDER BY bc.sort_order, bc.name').all('published', req.query.admin_id || 1);
    res.json(rows);
  });

  app.get('/blog/tags', (req, res) => {
    const rows = db.prepare('SELECT t.*, COUNT(pt.post_id) as post_count FROM blog_tags t LEFT JOIN blog_post_tags pt ON t.id = pt.tag_id LEFT JOIN blog_posts p ON pt.post_id = p.id AND p.status = ? WHERE t.admin_id = ? GROUP BY t.id ORDER BY t.name').all('published', req.query.admin_id || 1);
    res.json(rows);
  });

  // ── GALLERY: Albums ──────────────────────
  app.get('/api/gallery/albums', auth, (req, res) => {
    const rows = db.prepare('SELECT *, (SELECT COUNT(*) FROM gallery_media WHERE album_id = a.id) as media_count FROM gallery_albums a WHERE admin_id = ? ORDER BY sort_order, name').all(req.admin.id);
    res.json(rows);
  });

  app.post('/api/gallery/albums', auth, (req, res) => {
    const { name, description, cover_image, is_public } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      const r = db.prepare('INSERT INTO gallery_albums (admin_id, name, slug, description, cover_image, is_public) VALUES (?,?,?,?,?,?)').run(req.admin.id, name, slug, description || '', cover_image || '', is_public !== false ? 1 : 0);
      audit(req.admin.id, 'create', 'gallery_album', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/gallery/albums/:id', auth, (req, res) => {
    const { name, description, cover_image, is_public, sort_order } = req.body;
    db.prepare('UPDATE gallery_albums SET name=?, description=?, cover_image=?, is_public=?, sort_order=? WHERE id=? AND admin_id=?')
      .run(name, description || '', cover_image || '', is_public !== false ? 1 : 0, Number(sort_order) || 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/gallery/albums/:id', auth, (req, res) => {
    db.prepare('DELETE FROM gallery_media WHERE album_id = ?').run(req.params.id);
    db.prepare('DELETE FROM gallery_albums WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'gallery_album', { id: req.params.id });
    res.json({ ok: true });
  });

  // ── GALLERY: Media ───────────────────────
  app.get('/api/gallery/media', auth, (req, res) => {
    const { album_id, file_type, search } = req.query;
    let sql = 'SELECT * FROM gallery_media WHERE admin_id = ?';
    const params = [req.admin.id];
    if (album_id) { sql += ' AND album_id = ?'; params.push(album_id); }
    if (file_type) { sql += ' AND file_type = ?'; params.push(file_type); }
    if (search) { sql += ' AND (title LIKE ? OR caption LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    sql += ' ORDER BY sort_order, created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/gallery/media', auth, (req, res) => {
    const { album_id, title, file_url, file_type, thumbnail_url, caption, alt_text, tags, is_featured } = req.body;
    try {
      const r = db.prepare('INSERT INTO gallery_media (admin_id, album_id, title, file_url, file_type, thumbnail_url, caption, alt_text, tags, is_featured) VALUES (?,?,?,?,?,?,?,?,?,?)')
        .run(req.admin.id, Number(album_id) || 0, title || '', file_url, file_type || 'image', thumbnail_url || '', caption || '', alt_text || '', tags || '', is_featured ? 1 : 0);
      audit(req.admin.id, 'create', 'gallery_media', { id: r.lastInsertRowid });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/gallery/media/:id', auth, (req, res) => {
    const { album_id, title, caption, alt_text, tags, is_featured, sort_order } = req.body;
    db.prepare('UPDATE gallery_media SET album_id=?, title=?, caption=?, alt_text=?, tags=?, is_featured=?, sort_order=? WHERE id=? AND admin_id=?')
      .run(Number(album_id) || 0, title || '', caption || '', alt_text || '', tags || '', is_featured ? 1 : 0, Number(sort_order) || 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/gallery/media/:id', auth, (req, res) => {
    db.prepare('DELETE FROM gallery_media WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'gallery_media', { id: req.params.id });
    res.json({ ok: true });
  });

  // ── PRODUCTS: CRUD ───────────────────────
  app.get('/api/products', auth, (req, res) => {
    const { status, type, search, category } = req.query;
    let sql = 'SELECT * FROM products WHERE admin_id = ?';
    const params = [req.admin.id];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (type) { sql += ' AND type = ?'; params.push(type); }
    if (category) { sql += ' AND category = ?'; params.push(category); }
    if (search) { sql += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    sql += ' ORDER BY is_featured DESC, created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/products/:id', auth, (req, res) => {
    const row = db.prepare('SELECT * FROM products WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const reviews = db.prepare('SELECT * FROM product_reviews WHERE product_id = ? ORDER BY created_at DESC').all(req.params.id);
    res.json({ ...row, reviews });
  });

  app.post('/api/products', auth, (req, res) => {
    const { name, description, short_description, type, price, sale_price, currency, sku, category, tags, featured_image, images, status, is_featured, stock_quantity, track_inventory, meta_title, meta_description, custom_fields, variants } = req.body;
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
      const r = db.prepare(`INSERT INTO products (admin_id, name, slug, description, short_description, type, price, sale_price, currency, sku, category, tags, featured_image, images, status, is_featured, stock_quantity, track_inventory, meta_title, meta_description, custom_fields, variants)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(req.admin.id, name, slug, description || '', short_description || '', type || 'product', Number(price) || 0, sale_price ? Number(sale_price) : null, currency || 'USD', sku || '', category || '', tags || '', featured_image || '', images || '[]', status || 'active', is_featured ? 1 : 0, stock_quantity !== undefined ? Number(stock_quantity) : -1, track_inventory ? 1 : 0, meta_title || '', meta_description || '', custom_fields || '{}', variants || '[]');
      audit(req.admin.id, 'create', 'product', { id: r.lastInsertRowid, name });
      res.json({ id: r.lastInsertRowid, slug });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/products/:id', auth, (req, res) => {
    const fields = 'name, description, short_description, type, price, sale_price, currency, sku, category, tags, featured_image, images, status, is_featured, stock_quantity, track_inventory, meta_title, meta_description, custom_fields, variants, updated_at';
    const vals = req.body;
    const sets = fields.split(', ').map(f => `${f} = ?`).join(', ');
    const params = fields.split(', ').map(f => {
      const v = vals[f.trim()];
      if (f.includes('_at')) return new Date().toISOString();
      if (f.includes('quantity') || f.includes('_inventory')) return v !== undefined ? Number(v) : 0;
      if (f.includes('price') || f === 'sale_price') return v || 0;
      if (f.includes('is_featured') || f.includes('track_inventory')) return v ? 1 : 0;
      if (f === 'images' || f === 'variants' || f === 'custom_fields' || f === 'tags') return v || '[]';
      return v || '';
    });
    params.push(req.params.id, req.admin.id);
    db.prepare(`UPDATE products SET ${sets} WHERE id = ? AND admin_id = ?`).run(...params);
    audit(req.admin.id, 'update', 'product', { id: req.params.id });
    res.json({ ok: true });
  });

  app.delete('/api/products/:id', auth, (req, res) => {
    db.prepare('DELETE FROM product_reviews WHERE product_id = ?').run(req.params.id);
    db.prepare('DELETE FROM products WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    audit(req.admin.id, 'delete', 'product', { id: req.params.id });
    res.json({ ok: true });
  });

  // Product reviews
  app.put('/api/products/reviews/:id', auth, (req, res) => {
    const { status } = req.body;
    db.prepare('UPDATE product_reviews SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ ok: true });
  });

  app.delete('/api/products/reviews/:id', auth, (req, res) => {
    db.prepare('DELETE FROM product_reviews WHERE id = ?').run(req.params.id);
    res.json({ ok: true });
  });

  // ── MARKETING: Campaigns ────────────────
  app.get('/api/marketing/campaigns', auth, (req, res) => {
    const { status, type } = req.query;
    let sql = 'SELECT * FROM marketing_campaigns WHERE admin_id = ?';
    const params = [req.admin.id];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    if (type) { sql += ' AND type = ?'; params.push(type); }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/marketing/campaigns/:id', auth, (req, res) => {
    const row = db.prepare('SELECT * FROM marketing_campaigns WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const logs = db.prepare('SELECT * FROM marketing_sms_logs WHERE campaign_id = ?').all(req.params.id);
    const voiceLogs = db.prepare('SELECT * FROM marketing_voice_logs WHERE campaign_id = ?').all(req.params.id);
    res.json({ ...row, sms_logs: logs, voice_logs: voiceLogs });
  });

  app.post('/api/marketing/campaigns', auth, (req, res) => {
    const { name, type, subject, content, recipients_query, scheduled_at, channel_config, personalization, template_id } = req.body;
    try {
      const r = db.prepare(`INSERT INTO marketing_campaigns (admin_id, name, type, subject, content, recipients_query, scheduled_at, channel_config, personalization, template_id, status)
        VALUES (?,?,?,?,?,?,?,?,?,?, 'draft')`).run(req.admin.id, name, type, subject || '', content, recipients_query || '', scheduled_at || null, channel_config || '{}', personalization || '{}', template_id || null);
      audit(req.admin.id, 'create', 'marketing_campaign', { id: r.lastInsertRowid, type });
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/marketing/campaigns/:id', auth, (req, res) => {
    const { name, subject, content, recipients_query, scheduled_at, channel_config, personalization, status } = req.body;
    db.prepare('UPDATE marketing_campaigns SET name=?, subject=?, content=?, recipients_query=?, scheduled_at=?, channel_config=?, personalization=?, status=? WHERE id=? AND admin_id=?')
      .run(name, subject || '', content, recipients_query || '', scheduled_at || null, channel_config || '{}', personalization || '{}', status || 'draft', req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.post('/api/marketing/campaigns/:id/send', auth, (req, res) => {
    const { bypass_check } = req.body;
    const campaign = db.prepare('SELECT * FROM marketing_campaigns WHERE id = ? AND admin_id = ?').get(req.params.id, req.admin.id);
    if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
    if (!bypass_check) {
      const config = db.prepare('SELECT * FROM marketing_channel_config WHERE admin_id = ?').get(req.admin.id);
      const typeChecks = { sms: !config?.sms_enabled, whatsapp: !config?.whatsapp_enabled, smtp: !config?.smtp_enabled, sip: !config?.sip_enabled, voice: !config?.voice_enabled };
      if (typeChecks[campaign.type]) return res.status(400).json({ error: `${campaign.type} channel not enabled. Enable it in Marketing Settings.` });
    }
    const recipients = resolveRecipients(db, req.admin.id, campaign.recipients_query);
    if (!recipients.length) return res.status(400).json({ error: 'No recipients found' });
    db.prepare('UPDATE marketing_campaigns SET status = ?, sent_at = CURRENT_TIMESTAMP WHERE id = ?').run('sending', req.params.id);
    sendCampaign(db, req.admin.id, req.params.id, campaign, recipients);
    audit(req.admin.id, 'send', 'marketing_campaign', { id: req.params.id, recipients: recipients.length });
    res.json({ sent: recipients.length, status: 'sending' });
  });

  app.delete('/api/marketing/campaigns/:id', auth, (req, res) => {
    db.prepare('DELETE FROM marketing_sms_logs WHERE campaign_id = ?').run(req.params.id);
    db.prepare('DELETE FROM marketing_voice_logs WHERE campaign_id = ?').run(req.params.id);
    db.prepare('DELETE FROM marketing_campaigns WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // ── MARKETING: Templates ─────────────────
  app.get('/api/marketing/templates', auth, (req, res) => {
    const { type } = req.query;
    let sql = 'SELECT * FROM marketing_templates WHERE admin_id = ? OR is_public = 1';
    const params = [req.admin.id];
    if (type) { sql += ' AND type = ?'; params.push(type); }
    sql += ' ORDER BY category, name';
    res.json(db.prepare(sql).all(...params));
  });

  app.post('/api/marketing/templates', auth, (req, res) => {
    const { name, type, subject, content, category, is_public } = req.body;
    try {
      const r = db.prepare('INSERT INTO marketing_templates (admin_id, name, type, subject, content, category, is_public) VALUES (?,?,?,?,?,?,?)').run(req.admin.id, name, type, subject || '', content, category || '', is_public ? 1 : 0);
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/marketing/templates/:id', auth, (req, res) => {
    const { name, subject, content, category, is_public } = req.body;
    db.prepare('UPDATE marketing_templates SET name=?, subject=?, content=?, category=?, is_public=? WHERE id=? AND admin_id=?').run(name, subject || '', content, category || '', is_public ? 1 : 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/marketing/templates/:id', auth, (req, res) => {
    db.prepare('DELETE FROM marketing_templates WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // ── MARKETING: Automations ───────────────
  app.get('/api/marketing/automations', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM marketing_automations WHERE admin_id = ? ORDER BY created_at DESC').all(req.admin.id));
  });

  app.post('/api/marketing/automations', auth, (req, res) => {
    const { name, trigger_type, trigger_conditions, steps } = req.body;
    try {
      const r = db.prepare('INSERT INTO marketing_automations (admin_id, name, trigger_type, trigger_conditions, steps) VALUES (?,?,?,?,?)').run(req.admin.id, name, trigger_type, JSON.stringify(trigger_conditions || {}), JSON.stringify(steps || []));
      res.json({ id: r.lastInsertRowid });
    } catch (e) { res.status(400).json({ error: e.message }); }
  });

  app.put('/api/marketing/automations/:id', auth, (req, res) => {
    const { name, is_active, trigger_conditions, steps } = req.body;
    db.prepare('UPDATE marketing_automations SET name=?, is_active=?, trigger_conditions=?, steps=? WHERE id=? AND admin_id=?').run(name, is_active ? 1 : 0, JSON.stringify(trigger_conditions || {}), JSON.stringify(steps || []), req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/marketing/automations/:id', auth, (req, res) => {
    db.prepare('DELETE FROM marketing_automations WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // ── MARKETING: Channel Config ────────────
  app.get('/api/marketing/channels', auth, (req, res) => {
    let row = db.prepare('SELECT * FROM marketing_channel_config WHERE admin_id = ?').get(req.admin.id);
    if (!row) {
      db.prepare('INSERT OR IGNORE INTO marketing_channel_config (admin_id) VALUES (?)').run(req.admin.id);
      row = db.prepare('SELECT * FROM marketing_channel_config WHERE admin_id = ?').get(req.admin.id);
    }
    const { sms_api_secret, smtp_password, sip_password, voice_api_secret, ...safe } = row;
    res.json({ ...safe, sms_api_secret: sms_api_secret ? '***' : '', smtp_password: smtp_password ? '***' : '', sip_password: sip_password ? '***' : '', voice_api_secret: voice_api_secret ? '***' : '' });
  });

  app.put('/api/marketing/channels', auth, (req, res) => {
    const { sms_provider, sms_api_key, sms_api_secret, sms_sender_id, sms_enabled, whatsapp_provider, whatsapp_api_key, whatsapp_api_secret, whatsapp_phone_number, whatsapp_enabled, smtp_host, smtp_port, smtp_username, smtp_password, smtp_from_email, smtp_from_name, smtp_secure, smtp_enabled, sip_host, sip_username, sip_password, sip_caller_id, sip_enabled, voice_provider, voice_api_key, voice_api_secret, voice_sender_id, voice_enabled } = req.body;
    db.prepare(`UPDATE marketing_channel_config SET sms_provider=?, sms_api_key=?, sms_sender_id=?, sms_enabled=?, whatsapp_provider=?, whatsapp_api_key=?, whatsapp_phone_number=?, whatsapp_enabled=?, smtp_host=?, smtp_port=?, smtp_username=?, smtp_from_email=?, smtp_from_name=?, smtp_secure=?, smtp_enabled=?, sip_host=?, sip_username=?, sip_caller_id=?, sip_enabled=?, voice_provider=?, voice_api_key=?, voice_sender_id=?, voice_enabled=? WHERE admin_id=?`)
      .run(sms_provider || 'twilio', sms_api_key || '', sms_sender_id || '', sms_enabled ? 1 : 0, whatsapp_provider || 'twilio', whatsapp_api_key || '', whatsapp_phone_number || '', whatsapp_enabled ? 1 : 0, smtp_host || '', smtp_port || 587, smtp_username || '', smtp_from_email || '', smtp_from_name || '', smtp_secure ? 1 : 0, smtp_enabled ? 1 : 0, sip_host || '', sip_username || '', sip_caller_id || '', sip_enabled ? 1 : 0, voice_provider || 'twilio', voice_api_key || '', voice_sender_id || '', voice_enabled ? 1 : 0, req.admin.id);
    // Secrets stored separately
    if (sms_api_secret && sms_api_secret !== '***') {
      db.prepare('UPDATE marketing_channel_config SET sms_api_secret = ? WHERE admin_id = ?').run(sms_api_secret, req.admin.id);
    }
    if (smtp_password && smtp_password !== '***') {
      db.prepare('UPDATE marketing_channel_config SET smtp_password = ? WHERE admin_id = ?').run(smtp_password, req.admin.id);
    }
    if (sip_password && sip_password !== '***') {
      db.prepare('UPDATE marketing_channel_config SET sip_password = ? WHERE admin_id = ?').run(sip_password, req.admin.id);
    }
    if (voice_api_secret && voice_api_secret !== '***') {
      db.prepare('UPDATE marketing_channel_config SET voice_api_secret = ? WHERE admin_id = ?').run(voice_api_secret, req.admin.id);
    }
    audit(req.admin.id, 'update', 'marketing_channels');
    res.json({ ok: true });
  });

  // ── MARKETING: Dashboard ─────────────────
  app.get('/api/marketing/dashboard', auth, (req, res) => {
    const totalCampaigns = db.prepare('SELECT count(*) as c FROM marketing_campaigns WHERE admin_id = ?').get(req.admin.id).c;
    const sentCampaigns = db.prepare('SELECT count(*) as c FROM marketing_campaigns WHERE admin_id = ? AND status = ?').get(req.admin.id, 'sent').c;
    const totalSent = db.prepare('SELECT sum(recipient_count) as s FROM marketing_campaigns WHERE admin_id = ? AND status = ?').get(req.admin.id, 'sent').s || 0;
    const byType = db.prepare('SELECT type, count(*) as c FROM marketing_campaigns WHERE admin_id = ? GROUP BY type').all(req.admin.id);
    const recent = db.prepare('SELECT * FROM marketing_campaigns WHERE admin_id = ? ORDER BY created_at DESC LIMIT 10').all(req.admin.id);
    res.json({ totalCampaigns, sentCampaigns, totalSent, byType, recent });
  });

  // ── MARKETING: SMS Logs ──────────────────
  app.get('/api/marketing/sms-logs', auth, (req, res) => {
    const { campaign_id, status } = req.query;
    let sql = 'SELECT s.*, c.name as campaign_name FROM marketing_sms_logs s LEFT JOIN marketing_campaigns c ON s.campaign_id = c.id WHERE s.campaign_id IN (SELECT id FROM marketing_campaigns WHERE admin_id = ?)';
    const params = [req.admin.id];
    if (campaign_id) { sql += ' AND s.campaign_id = ?'; params.push(campaign_id); }
    if (status) { sql += ' AND s.status = ?'; params.push(status); }
    sql += ' ORDER BY s.created_at DESC LIMIT 200';
    res.json(db.prepare(sql).all(...params));
  });

  // ── MARKETING: Voice Logs ────────────────
  app.get('/api/marketing/voice-logs', auth, (req, res) => {
    const { campaign_id } = req.query;
    let sql = 'SELECT v.*, c.name as campaign_name FROM marketing_voice_logs v LEFT JOIN marketing_campaigns c ON v.campaign_id = c.id WHERE v.campaign_id IN (SELECT id FROM marketing_campaigns WHERE admin_id = ?)';
    const params = [req.admin.id];
    if (campaign_id) { sql += ' AND v.campaign_id = ?'; params.push(campaign_id); }
    sql += ' ORDER BY v.created_at DESC LIMIT 200';
    res.json(db.prepare(sql).all(...params));
  });

  // ── PRODUCTS: Public API ─────────────────
  app.get('/api/products/public', (req, res) => {
    const rows = db.prepare('SELECT id, name, slug, short_description, price, sale_price, currency, featured_image, images, category, status FROM products WHERE admin_id = ? AND is_visible = 1 AND status = ? ORDER BY is_featured DESC, created_at DESC').all(Number(req.query.admin_id) || 1, 'active');
    res.json(rows);
  });

  app.get('/api/products/public/:slug', (req, res) => {
    const row = db.prepare('SELECT * FROM products WHERE slug = ? AND admin_id = ? AND is_visible = 1 AND status = ?').get(req.params.slug, Number(req.query.admin_id) || 1, 'active');
    if (!row) return res.status(404).json({ error: 'Not found' });
    const reviews = db.prepare('SELECT * FROM product_reviews WHERE product_id = ? AND status = ? ORDER BY created_at DESC').all(row.id, 'approved');
    res.json({ ...row, reviews });
  });

  // ── BLOG: Public SEO ────────────────────
  app.get('/blog/public', (req, res) => {
    const { page = 1, category } = req.query;
    let sql = 'SELECT p.*, c.name as category_name, c.color as category_color FROM blog_posts p LEFT JOIN blog_categories c ON p.category_id = c.id WHERE p.admin_id = ? AND p.status = ?';
    const params = [Number(req.query.admin_id) || 1, 'published'];
    if (category) { sql += ' AND p.category_id = ?'; params.push(category); }
    sql += ' ORDER BY p.published_at DESC LIMIT ? OFFSET ?';
    params.push(10, (Number(page) - 1) * 10);
    res.json(db.prepare(sql).all(...params));
  });

  // ── GALLERY: Public ─────────────────────
  app.get('/api/gallery/public', (req, res) => {
    const { album_id } = req.query;
    let sql = 'SELECT * FROM gallery_media WHERE admin_id = ? AND (SELECT is_public FROM gallery_albums WHERE id = gallery_media.album_id) = 1';
    const params = [Number(req.query.admin_id) || 1];
    if (album_id) { sql += ' AND album_id = ?'; params.push(album_id); }
    sql += ' ORDER BY sort_order, created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.get('/api/gallery/albums/public', (req, res) => {
    res.json(db.prepare('SELECT *, (SELECT COUNT(*) FROM gallery_media WHERE album_id = a.id AND (SELECT is_public FROM gallery_albums WHERE id = gallery_media.album_id) = 1) as media_count FROM gallery_albums a WHERE admin_id = ? AND is_public = 1 ORDER BY sort_order, name').all(Number(req.query.admin_id) || 1));
  });

  // ── UI: Customization ───────────────────
  app.get('/api/ui/config', auth, (req, res) => {
    let navbar = db.prepare('SELECT config_json FROM ui_navbar_config WHERE admin_id = ?').get(req.admin.id);
    let sidebar = db.prepare('SELECT config_json FROM ui_sidebar_config WHERE admin_id = ?').get(req.admin.id);
    let css = db.prepare('SELECT css_content FROM ui_custom_css WHERE admin_id = ?').get(req.admin.id);
    let js = db.prepare('SELECT js_content FROM ui_custom_js WHERE admin_id = ?').get(req.admin.id);
    let themes = db.prepare('SELECT * FROM ui_themes WHERE admin_id = ?').all(req.admin.id);
    let overrides = db.prepare('SELECT * FROM ui_page_overrides WHERE admin_id = ?').all(req.admin.id);
    res.json({
      navbar: navbar ? JSON.parse(navbar.config_json) : getDefaultNavbar(),
      sidebar: sidebar ? JSON.parse(sidebar.config_json) : getDefaultSidebar(),
      custom_css: css ? css.css_content : '',
      custom_js: js ? js.js_content : '',
      themes: themes || [],
      overrides: overrides ? overrides.reduce((a, o) => { a[o.page_key] = JSON.parse(o.config_json); return a; }, {}) : {}
    });
  });

  app.put('/api/ui/navbar', auth, (req, res) => {
    const config = JSON.stringify(req.body);
    db.prepare('INSERT OR REPLACE INTO ui_navbar_config (admin_id, config_json, updated_at) VALUES (?,?,CURRENT_TIMESTAMP)').run(req.admin.id, config);
    audit(req.admin.id, 'update', 'ui_navbar');
    res.json({ ok: true });
  });

  app.put('/api/ui/sidebar', auth, (req, res) => {
    const config = JSON.stringify(req.body);
    db.prepare('INSERT OR REPLACE INTO ui_sidebar_config (admin_id, config_json, updated_at) VALUES (?,?,CURRENT_TIMESTAMP)').run(req.admin.id, config);
    audit(req.admin.id, 'update', 'ui_sidebar');
    res.json({ ok: true });
  });

  app.put('/api/ui/custom-css', auth, (req, res) => {
    db.prepare('INSERT OR REPLACE INTO ui_custom_css (admin_id, css_content, updated_at) VALUES (?,?,CURRENT_TIMESTAMP)').run(req.admin.id, req.body.css_content || '');
    res.json({ ok: true });
  });

  app.put('/api/ui/custom-js', auth, (req, res) => {
    db.prepare('INSERT OR REPLACE INTO ui_custom_js (admin_id, js_content, updated_at) VALUES (?,?,CURRENT_TIMESTAMP)').run(req.admin.id, req.body.js_content || '');
    res.json({ ok: true });
  });

  app.put('/api/ui/page/:pageKey', auth, (req, res) => {
    const { pageKey } = req.params;
    db.prepare('INSERT OR REPLACE INTO ui_page_overrides (admin_id, page_key, config_json, updated_at) VALUES (?,?,?,CURRENT_TIMESTAMP)').run(req.admin.id, pageKey, JSON.stringify(req.body));
    res.json({ ok: true });
  });

  app.post('/api/ui/themes', auth, (req, res) => {
    const { name, config } = req.body;
    if (name === 'Default') db.prepare('UPDATE ui_themes SET is_active = 0 WHERE admin_id = ?').run(req.admin.id);
    const r = db.prepare('INSERT INTO ui_themes (admin_id, name, is_active, config_json) VALUES (?,?,?,?)').run(req.admin.id, name, 1, JSON.stringify(config));
    res.json({ id: r.lastInsertRowid });
  });

  app.put('/api/ui/themes/:id', auth, (req, res) => {
    db.prepare('UPDATE ui_themes SET name = ?, config_json = ?, is_active = ? WHERE id = ? AND admin_id = ?').run(req.body.name, JSON.stringify(req.body.config), req.body.is_active ? 1 : 0, req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.delete('/api/ui/themes/:id', auth, (req, res) => {
    db.prepare('DELETE FROM ui_themes WHERE id = ? AND admin_id = ?').run(req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  app.get('/api/ui/themes', auth, (req, res) => {
    res.json(db.prepare('SELECT * FROM ui_themes WHERE admin_id = ?').all(req.admin.id));
  });

  // ── Orders ───────────────────────────────
  app.get('/api/orders', auth, (req, res) => {
    const { status } = req.query;
    let sql = 'SELECT * FROM orders WHERE admin_id = ?';
    const params = [req.admin.id];
    if (status) { sql += ' AND status = ?'; params.push(status); }
    sql += ' ORDER BY created_at DESC';
    res.json(db.prepare(sql).all(...params));
  });

  app.put('/api/orders/:id', auth, (req, res) => {
    const { status, payment_status, notes } = req.body;
    db.prepare('UPDATE orders SET status=?, payment_status=?, notes=? WHERE id=? AND admin_id=?').run(status || 'pending', payment_status || 'pending', notes || '', req.params.id, req.admin.id);
    res.json({ ok: true });
  });

  // ── Public API: Settings ─────────────────
  app.get('/api/public/settings', (req, res) => {
    const rows = db.prepare('SELECT * FROM settings').all();
    const settings = {};
    rows.forEach(r => settings[r.key] = r.value);
    res.json(settings);
  });
}

function getDefaultNavbar() {
  return {
    logo: { text: 'BookMe', image: '' },
    style: 'default',
    fixed: true,
    transparent: false,
    height: 'medium',
    bg_color: '#ffffff',
    text_color: '#1f2937',
    link_color: '#4b5563',
    link_hover_color: '#3b82f6',
    active_color: '#3b82f6',
    border_color: '#e5e7eb',
    shadow: 'none',
    menu_items: [
      { label: 'Home', link: '/', type: 'link', children: [] },
      { label: 'Blog', link: '/blog', type: 'link', children: [] },
      { label: 'Gallery', link: '/gallery', type: 'link', children: [] },
      { label: 'Products', link: '/products', type: 'link', children: [] },
      { label: 'Contact', link: '/contact', type: 'link', children: [] },
    ],
    cta_button: { text: 'Book Now', link: '/book', enabled: true, style: 'primary' },
    search_enabled: true,
    cart_enabled: true,
  };
}

function getDefaultSidebar() {
  return {
    collapsed: false,
    collapsible: true,
    width: 260,
    collapsed_width: 64,
    theme: 'dark',
    bg_color: '#111827',
    text_color: '#d1d5db',
    active_color: '#3b82f6',
    hover_color: '#1f2937',
    show_logo: true,
    show_user: true,
    show_search: true,
    show_notifications: true,
    sections: [
      { title: 'Main', items: [
        { label: 'Dashboard', icon: '📊', link: '/dashboard' },
        { label: 'Landing Pages', icon: '📄', link: '/pages' },
        { label: 'Bookings', icon: '📅', link: '/bookings' },
      ]},
      { title: 'Business', items: [
        { label: 'Leads', icon: '🎯', link: '/leads' },
        { label: 'CRM', icon: '🏢', link: '/crm/dashboard' },
        { label: 'Products', icon: '📦', link: '/products' },
      ]},
      { title: 'Content', items: [
        { label: 'Blog Posts', icon: '📝', link: '/blog' },
        { label: 'Gallery', icon: '🖼️', link: '/gallery' },
      ]},
      { title: 'Marketing', items: [
        { label: 'Campaigns', icon: '📢', link: '/marketing' },
        { label: 'Templates', icon: '📋', link: '/marketing/templates' },
        { label: 'Automations', icon: '⚡', link: '/marketing/automations' },
      ]},
      { title: 'System', items: [
        { label: 'Settings', icon: '⚙️', link: '/settings' },
      ]},
    ],
    user_menu: { show_logout: true },
  };
}

function resolveRecipients(db, adminId, query) {
  if (!query) return [];
  const q = query.toLowerCase();
  let sql = 'SELECT phone, email, name FROM crm_contacts WHERE admin_id = ?';
  if (q.includes('tag:')) {
    const tag = q.replace('tag:', '').trim();
    sql = `SELECT c.phone, c.email, c.name FROM crm_contacts c
           JOIN crm_entity_tags et ON c.id = et.entity_id AND et.entity_type = 'contact'
           JOIN crm_tags t ON et.tag_id = t.id WHERE c.admin_id = ? AND t.name LIKE ?`;
    return db.prepare(sql).all(adminId, `%${tag}%`);
  }
  if (q.includes('status:')) {
    const status = q.replace('status:', '').trim();
    return db.prepare(sql + ' AND status = ?').all(adminId, status);
  }
  return db.prepare(sql).all(adminId);
}

function sendCampaign(db, adminId, campaignId, campaign, recipients) {
  const channel = campaign.type;
  recipients.forEach(recip => {
    if (channel === 'sms' || channel === 'whatsapp') {
      db.prepare('INSERT INTO marketing_sms_logs (campaign_id, recipient, message, status) VALUES (?,?,?,?)').run(campaignId, recip.phone || recip.email, campaign.content, 'queued');
    }
    if (channel === 'voice') {
      db.prepare('INSERT INTO marketing_voice_logs (campaign_id, recipient, message, status) VALUES (?,?,?,?)').run(campaignId, recip.phone || recip.email, campaign.content, 'queued');
    }
  });
  db.prepare('UPDATE marketing_campaigns SET recipient_count = ?, status = ? WHERE id = ?').run(recipients.length, 'sent', campaignId);
  // Trigger WebSocket notification
  try {
    const wss = global.bookme_wss;
    if (wss) wss.clients.forEach(c => { if (c.readyState === 1) c.send(JSON.stringify({ type: 'campaign_sent', campaignId, count: recipients.length })); });
  } catch (e) {}
}

module.exports = { schema: BLOG_SCHEMA, seed, init, getDefaultNavbar, getDefaultSidebar };
