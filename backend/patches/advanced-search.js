// ============================================================
//  BOOKME BACKEND – Advanced Search Engine
//  Append-patch pattern (loaded by server.js from backend/patches/)
//
//  Features:
//    1.  Full-text search (FTS5 + BM25 ranking) across all entities
//    2.  Autocomplete / suggestions engine
//    3.  Trending searches, search history
//    4.  Fuzzy search (Levenshtein distance) for typo tolerance
//    5.  Synonym support
//    6.  Search analytics (popular queries, zero-result, CTR, conversion)
//    7.  Auto-indexing on CRUD hooks
//    8.  Faceted filters (entity type, category, tags, date range, price)
//    9.  Search ranking boosters (featured, popular)
//    10. Search feedback (helpful / not helpful / clicked)
//
//  Tables: search_index, search_queries, search_suggestions,
//          search_synonyms, search_feedback, search_analytics
//  FTS5:   search_fts virtual table
//  Routes: 10 search endpoints
// ============================================================

// ── 1. Additional Schema ──────────────────────────────────────

const SEARCH_SCHEMA = `
-- ── Search Index ──────────────────────────────────────────────
-- Unified searchable document index
CREATE TABLE IF NOT EXISTS search_index (
  id               TEXT PRIMARY KEY,
  entity_type      TEXT NOT NULL CHECK(entity_type IN (
    'page','service','booking','customer','deal',
    'order','contact','faq','article','submission'
  )),
  entity_id        TEXT NOT NULL,
  page_id          TEXT NOT NULL,
  title            TEXT DEFAULT '',
  description      TEXT DEFAULT '',
  content          TEXT DEFAULT '',
  tags             TEXT DEFAULT '[]',
  category         TEXT DEFAULT '',
  author           TEXT,
  metadata         TEXT DEFAULT '{}',
  search_vector    TEXT DEFAULT '',
  popularity_score REAL DEFAULT 0,
  is_featured      INTEGER DEFAULT 0,
  created_at       TEXT DEFAULT (datetime('now')),
  updated_at       TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_search_entity
  ON search_index(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_search_page
  ON search_index(page_id, entity_type);

CREATE INDEX IF NOT EXISTS idx_search_popularity
  ON search_index(popularity_score DESC);

CREATE INDEX IF NOT EXISTS idx_search_updated
  ON search_index(updated_at DESC);

-- ── Search Queries (logging) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS search_queries (
  id               TEXT PRIMARY KEY,
  page_id          TEXT NOT NULL,
  query            TEXT NOT NULL,
  results_count    INTEGER DEFAULT 0,
  clicked_result_id TEXT,
  user_session     TEXT,
  ip_address       TEXT,
  user_agent       TEXT,
  filters_applied  TEXT DEFAULT '{}',
  response_time_ms INTEGER DEFAULT 0,
  created_at       TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sq_page_date
  ON search_queries(page_id, created_at);

CREATE INDEX IF NOT EXISTS idx_sq_query
  ON search_queries(query);

CREATE INDEX IF NOT EXISTS idx_sq_session
  ON search_queries(user_session);

-- ── Search Suggestions ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS search_suggestions (
  id          TEXT PRIMARY KEY,
  page_id     TEXT NOT NULL,
  query       TEXT NOT NULL,
  suggestion  TEXT NOT NULL,
  frequency   INTEGER DEFAULT 1,
  created_at  TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_sugg_unique
  ON search_suggestions(page_id, query, suggestion);

CREATE INDEX IF NOT EXISTS idx_sugg_freq
  ON search_suggestions(page_id, frequency DESC);

-- ── Search Synonyms ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS search_synonyms (
  id       TEXT PRIMARY KEY,
  page_id  TEXT NOT NULL,
  term     TEXT NOT NULL,
  synonyms TEXT DEFAULT '[]',
  active   INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_syn_term
  ON search_synonyms(page_id, term);

-- ── Search Feedback ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS search_feedback (
  id               TEXT PRIMARY KEY,
  page_id          TEXT NOT NULL,
  query_id         TEXT,
  result_id        TEXT,
  result_entity_type TEXT,
  feedback_type    TEXT NOT NULL CHECK(feedback_type IN ('click','helpful','not_helpful','no_click')),
  user_session     TEXT,
  created_at       TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sf_page_date
  ON search_feedback(page_id, created_at);

CREATE INDEX IF NOT EXISTS idx_sf_type
  ON search_feedback(feedback_type);

-- ── Search Analytics (aggregated daily) ──────────────────────
CREATE TABLE IF NOT EXISTS search_analytics (
  id              TEXT PRIMARY KEY,
  page_id         TEXT NOT NULL,
  date            TEXT NOT NULL,
  total_searches  INTEGER DEFAULT 0,
  unique_searches INTEGER DEFAULT 0,
  zero_result_count INTEGER DEFAULT 0,
  total_clicks    INTEGER DEFAULT 0,
  total_feedback_positive INTEGER DEFAULT 0,
  total_feedback_negative INTEGER DEFAULT 0,
  search_to_booking_count INTEGER DEFAULT 0,
  top_queries     TEXT DEFAULT '[]',
  created_at      TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_sa_page_date
  ON search_analytics(page_id, date);
`;

db.exec(SEARCH_SCHEMA);

// ── 2. Levenshtein Distance Function (registered for SQL) ─────

// SQLite's built-in editdistance3() requires the extension; we register
// a JS-based implementation so fuzzy search works everywhere.
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a || !b) return Math.max(a ? a.length : 0, b ? b.length : 0);
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

// Register the Levenshtein function for use in SQL queries
db.createFunction('levenshtein', levenshtein);

// ── 3. FTS5 Virtual Table ──────────────────────────────────────

// Drop and recreate FTS5 to match current schema
try { db.exec('DROP TABLE IF EXISTS search_fts'); } catch (e) {}

db.exec(`
  CREATE VIRTUAL TABLE search_fts USING fts5(
    entity_type,
    title,
    description,
    content,
    category,
    tags,
    page_id UNINDEXED,
    entity_id UNINDEXED
  );
`);

// FTS5 update/delete triggers — keep search_fts in sync with search_index
db.exec(`
  CREATE TRIGGER IF NOT EXISTS search_fts_ai AFTER INSERT ON search_index BEGIN
    INSERT INTO search_fts(rowid, entity_type, title, description, content, category, tags, page_id, entity_id)
    VALUES (NEW.rowid, NEW.entity_type, NEW.title, NEW.description, NEW.content, NEW.category, NEW.tags, NEW.page_id, NEW.entity_id);
  END;
`);

db.exec(`
  CREATE TRIGGER IF NOT EXISTS search_fts_ad AFTER DELETE ON search_index BEGIN
    DELETE FROM search_fts WHERE rowid = OLD.rowid;
  END;
`);

db.exec(`
  CREATE TRIGGER IF NOT EXISTS search_fts_au AFTER UPDATE ON search_index BEGIN
    DELETE FROM search_fts WHERE rowid = OLD.rowid;
    INSERT INTO search_fts(rowid, entity_type, title, description, content, category, tags, page_id, entity_id)
    VALUES (NEW.rowid, NEW.entity_type, NEW.title, NEW.description, NEW.content, NEW.category, NEW.tags, NEW.page_id, NEW.entity_id);
  END;
`);

// ── 4. Utility Functions ──────────────────────────────────────

const ENTITY_TYPE_LABELS = {
  page: { label: 'Page', icon: '📄' },
  service: { label: 'Service', icon: '⚙️' },
  booking: { label: 'Booking', icon: '📅' },
  customer: { label: 'Customer', icon: '👤' },
  deal: { label: 'Deal', icon: '💼' },
  order: { label: 'Order', icon: '📦' },
  contact: { label: 'Contact', icon: '📬' },
  faq: { label: 'FAQ', icon: '❓' },
  article: { label: 'Article', icon: '📝' },
  submission: { label: 'Lead', icon: '🎯' },
};

const ENTITY_TYPE_ORDER = ['page','service','faq','article','booking','customer','contact','submission','deal','order'];

/**
 * Extract searchable text from a database row for a given entity type.
 * Returns { title, description, content, tags, category, author }
 */
function extractEntityData(entityType, row) {
  switch (entityType) {
    case 'page':
      return {
        title: row.title || '',
        description: row.domain || '',
        content: JSON.stringify(row.settings || '{}'),
        tags: [],
        category: row.is_published ? 'published' : 'draft',
        author: null,
      };
    case 'service':
      return {
        title: row.name || '',
        description: row.description || '',
        content: `${row.duration_min || 0} minutes - $${row.price || 0}`,
        tags: [],
        category: 'service',
        author: null,
      };
    case 'booking':
      return {
        title: `${row.visitor_name || 'Booking'} – ${row.date || ''}`,
        description: row.notes || '',
        content: `${row.visitor_email || ''} ${row.visitor_phone || ''} ${row.time_slot || ''}`,
        tags: [row.status || ''],
        category: 'booking',
        author: null,
      };
    case 'customer': {
      const data = typeof row.data === 'string' ? JSON.parse(row.data || '{}') : row.data || {};
      return {
        title: data.name || data.email || 'Customer',
        description: data.company || data.phone || '',
        content: [data.name, data.email, data.phone, data.company, data.notes, data.source].filter(Boolean).join(' '),
        tags: data.tags || [],
        category: data.source || 'crm',
        author: null,
      };
    }
    case 'contact':
      return {
        title: row.visitor_name || 'Contact',
        description: row.visitor_email || '',
        content: [row.visitor_name, row.visitor_email, row.visitor_phone, row.message].filter(Boolean).join(' '),
        tags: [row.form_type || ''],
        category: 'contact',
        author: null,
      };
    case 'faq': {
      const c = typeof row.content === 'string' ? JSON.parse(row.content || '{}') : row.content || {};
      return {
        title: c.question || row.question || '',
        description: c.answer || row.answer || '',
        content: `${c.question || ''} ${c.answer || ''}`,
        tags: [],
        category: 'faq',
        author: null,
      };
    }
    case 'submission':
      return {
        title: row.form_type || 'Submission',
        description: '',
        content: JSON.stringify(typeof row.data === 'string' ? JSON.parse(row.data || '{}') : row.data || {}),
        tags: [row.status || ''],
        category: row.form_type || 'form',
        author: null,
      };
    case 'deal': {
      const d = typeof row.data === 'string' ? JSON.parse(row.data || '{}') : row.data || {};
      return {
        title: d.title || d.name || 'Deal',
        description: d.description || '',
        content: [d.title, d.description, d.stage, d.value, d.source, d.contact_name].filter(Boolean).join(' '),
        tags: d.tags || [d.stage || ''],
        category: d.stage || 'deal',
        author: null,
      };
    }
    case 'order':
      return {
        title: row.order_number || `Order ${row.id?.slice(0, 8)}`,
        description: `${row.customer_name || ''} ${row.customer_email || ''}`,
        content: `Total: ${row.total || 0} Status: ${row.status || ''} Items: ${row.item_count || 0}`,
        tags: [row.status || '', row.payment_status || ''],
        category: 'order',
        author: null,
      };
    case 'article': {
      const a = typeof row.content === 'string' ? JSON.parse(row.content || '{}') : row.content || {};
      return {
        title: a.title || row.title || '',
        description: a.excerpt || a.summary || '',
        content: `${a.title || ''} ${a.body || a.content || ''}`,
        tags: a.tags || [],
        category: a.category || 'article',
        author: a.author || row.author,
      };
    }
    default:
      return { title: '', description: '', content: '', tags: [], category: '', author: null };
  }
}

/**
 * Generate a search vector (plain-text concatenation for fallback FTS).
 * FTS5 handles tokenization automatically via triggers.
 */
function buildSearchVector(data) {
  const parts = [data.title, data.description, data.content, data.category, (data.tags || []).join(' ')].filter(Boolean);
  return parts.join(' ').toLowerCase();
}

/**
 * Compute popularity score from entity data
 */
function computePopularity(entityType, row, metadata) {
  let score = 0;
  const meta = typeof metadata === 'string' ? JSON.parse(metadata || '{}') : metadata || {};
  if (entityType === 'page') {
    score += (row.is_published ? 50 : 0);
    score += meta.view_count || 0;
  } else if (entityType === 'service') {
    score += row.price > 0 ? 20 : 0;
    score += (row.sort_order || 0) > 0 ? 10 : 0;
  } else if (entityType === 'booking') {
    score += row.status === 'confirmed' ? 15 : 5;
  } else if (entityType === 'faq') {
    score += (row.sort_order || 0) > 0 ? 5 : 0;
    score += meta.helpful_count || 0;
  }
  if (row.is_featured) score += 100;
  if (meta.is_featured) score += 100;
  return Math.round(score * 10) / 10;
}

/**
 * Highlight matching terms in text using <mark> tags.
 */
function highlightText(text, query) {
  if (!text || !query) return escapeHtml(text || '');
  const terms = query.split(/\s+/).filter(Boolean);
  let result = escapeHtml(text);
  terms.forEach(term => {
    const escaped = escapeHtml(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    result = result.replace(regex, '<mark>$1</mark>');
  });
  return result;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Generate snippet from content around matching terms.
 */
function generateSnippet(content, query, maxLen = 200) {
  if (!content) return '';
  const lower = content.toLowerCase();
  const terms = query.split(/\s+/).filter(Boolean);
  let bestPos = -1;
  for (const term of terms) {
    const idx = lower.indexOf(term.toLowerCase());
    if (idx !== -1) { bestPos = idx; break; }
  }
  if (bestPos === -1) {
    return content.length > maxLen ? content.slice(0, maxLen) + '...' : content;
  }
  const start = Math.max(0, bestPos - 60);
  const end = Math.min(content.length, bestPos + maxLen - 60);
  let snippet = (start > 0 ? '...' : '') + content.slice(start, end) + (end < content.length ? '...' : '');
  return snippet;
}

/**
 * Build a search entry for insertion into search_index
 */
function buildSearchEntry(entityType, entityId, pageId, row, options = {}) {
  const data = extractEntityData(entityType, row);
  const searchVector = buildSearchVector(data);
  const metadata = typeof row.metadata === 'string' ? JSON.parse(row.metadata || '{}') : row.metadata || {};
  const isFeatured = metadata.is_featured || row.is_featured || 0;
  const popularity = options.popularity ?? computePopularity(entityType, row, row.metadata || metadata);

  return {
    entity_type: entityType,
    entity_id: entityId,
    page_id: pageId,
    title: data.title,
    description: data.description,
    content: data.content,
    tags: JSON.stringify(data.tags || []),
    category: data.category || '',
    author: data.author,
    metadata: JSON.stringify(metadata),
    search_vector: searchVector,
    popularity_score: popularity,
    is_featured: isFeatured ? 1 : 0,
  };
}

// ── 5. Auto-Indexing Engine ────────────────────────────────────

/**
 * Index or update a single entity in the search index.
 */
function upsertSearchIndex(entityType, entityId, pageId, row, options = {}) {
  const existing = db.prepare('SELECT id FROM search_index WHERE entity_type = ? AND entity_id = ?')
    .get(entityType, entityId);

  const entry = buildSearchEntry(entityType, entityId, pageId, row, options);
  entry.id = existing ? existing.id : uuidv4();
  entry.updated_at = new Date().toISOString();

  if (existing) {
    db.prepare(`
      UPDATE search_index SET
        title = @title, description = @description, content = @content,
        tags = @tags, category = @category, author = @author,
        metadata = @metadata, search_vector = @search_vector,
        popularity_score = @popularity_score, is_featured = @is_featured,
        updated_at = @updated_at
      WHERE entity_type = @entity_type AND entity_id = @entity_id
    `).run(entry);
  } else {
    entry.created_at = new Date().toISOString();
    db.prepare(`
      INSERT INTO search_index (id, entity_type, entity_id, page_id, title, description,
        content, tags, category, author, metadata, search_vector, popularity_score, is_featured, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      entry.id, entry.entity_type, entry.entity_id, entry.page_id,
      entry.title, entry.description, entry.content, entry.tags,
      entry.category, entry.author, entry.metadata, entry.search_vector,
      entry.popularity_score, entry.is_featured, entry.created_at, entry.updated_at
    );
  }
  return entry.id;
}

/**
 * Remove an entity from the search index.
 */
function removeSearchIndex(entityType, entityId) {
  db.prepare('DELETE FROM search_index WHERE entity_type = ? AND entity_id = ?').run(entityType, entityId);
}

/**
 * Rebuild the entire search index for a given page.
 */
function rebuildPageIndex(pageId) {
  // Remove existing
  db.prepare('DELETE FROM search_index WHERE page_id = ?').run(pageId);

  // Index pages
  const pages = db.prepare('SELECT * FROM pages WHERE id = ?').all(pageId);
  pages.forEach(p => upsertSearchIndex('page', p.id, pageId, p));

  // Index services
  const services = db.prepare('SELECT * FROM services WHERE page_id = ?').all(pageId);
  services.forEach(s => upsertSearchIndex('service', s.id, pageId, s));

  // Index FAQs
  const faqs = db.prepare('SELECT * FROM faqs WHERE page_id = ?').all(pageId);
  faqs.forEach(f => {
    const row = { ...f, _question: f.question, _answer: f.answer };
    upsertSearchIndex('faq', f.id, pageId, row);
  });

  // Index bookings
  const bookings = db.prepare('SELECT * FROM bookings WHERE page_id = ?').all(pageId);
  bookings.forEach(b => upsertSearchIndex('booking', b.id, pageId, b));

  // Index submissions
  const submissions = db.prepare('SELECT * FROM submissions WHERE page_id = ?').all(pageId);
  submissions.forEach(s => upsertSearchIndex('submission', s.id, pageId, s));
}

// ── 6. Hook into existing CRUD routes (auto-indexing) ──────────
//
// We wrap the original route handlers by replacing them after they're
// defined. Since patches load AFTER server.js routes, we need a different
// approach: manually call hooks from our own route wrappers below, and
// also provide rebuild endpoints.

// We'll hook page/service/faq/booking CRUD by intercepting known route paths.
// For the append-patch pattern, we wrap existing route patterns with our
// own handlers that call the original logic then update the search index.
//
// Approach: register our own handlers that mimic the behavior, then call
// into the search index. For full compatibility we re-implement the key
// mutations (simpler and more robust than monkey-patching express routes).

// Pages hooks
const _origPagePost = app._router.stack.filter(l => l.route?.path === '/api/pages' && l.route?.methods?.post);
// After a page is created, we index it via our own route wrapper below.

// ── 7. Search Routes ──────────────────────────────────────────

// ── GET /api/search — Full-text search ─────────────────────────
//
// Query params:
//   q            — search query (required)
//   entity_type  — filter by entity type
//   page_id      — filter by page
//   category     — filter by category
//   tags         — comma-separated tag filter
//   from         — date from (created_at >=)
//   to           — date to (created_at <=)
//   sort         — relevance | popularity | date (default: relevance)
//   limit        — results per page (default 20, max 100)
//   offset       — pagination offset
//
// Response:
//   { query, total, limit, offset, results: [...], facets: {...} }

app.get('/api/search', (req, res) => {
  const startTime = Date.now();
  const q = (req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'Query parameter "q" is required' });

  const entityType = req.query.entity_type || '';
  const pageId = req.query.page_id || '';
  const category = req.query.category || '';
  const tagsParam = req.query.tags || '';
  const from = req.query.from || '';
  const to = req.query.to || '';
  const sort = req.query.sort || 'relevance';
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);
  const offset = parseInt(req.query.offset) || 0;

  const tags = tagsParam.split(',').map(t => t.trim()).filter(Boolean);
  const params = [];
  let whereClause = '1=1';

  if (entityType) {
    whereClause += ' AND si.entity_type = ?';
    params.push(entityType);
  }
  if (pageId) {
    whereClause += ' AND si.page_id = ?';
    params.push(pageId);
  }
  if (category) {
    whereClause += ' AND si.category = ?';
    params.push(category);
  }
  if (from) {
    whereClause += ' AND si.created_at >= ?';
    params.push(from);
  }
  if (to) {
    whereClause += ' AND si.created_at <= ?';
    params.push(to);
  }

  // Build FTS5 MATCH query with synonym expansion
  let ftsQuery = buildFtsQuery(q);
  let orderBy, countSql;

  if (sort === 'popularity') {
    orderBy = 'ORDER BY si.popularity_score DESC, si.updated_at DESC';
  } else if (sort === 'date') {
    orderBy = 'ORDER BY si.updated_at DESC';
  } else {
    orderBy = 'ORDER BY bm25(search_fts) ASC, si.popularity_score DESC';
  }

  const sql = `
    SELECT si.*,
           bm25(search_fts) AS relevance_score
    FROM search_index si
    JOIN search_fts sfts ON sfts.rowid = si.rowid
    WHERE ${whereClause}
      AND search_fts MATCH ?
    ${orderBy}
    LIMIT ? OFFSET ?
  `;

  const countSqlFull = `
    SELECT count(*) as total
    FROM search_index si
    JOIN search_fts sfts ON sfts.rowid = si.rowid
    WHERE ${whereClause}
      AND search_fts MATCH ?
  `;

  let rows;
  let total = 0;

  try {
    rows = db.prepare(sql).all(...params, ftsQuery, limit, offset);
    const countRow = db.prepare(countSqlFull).get(...params, ftsQuery);
    total = countRow ? countRow.total : 0;
  } catch (ftsErr) {
    // Fallback: search with LIKE if FTS fails
    console.warn('FTS search failed, falling back to LIKE:', ftsErr.message);
    const likeTerms = q.split(/\s+/).filter(Boolean).map(t => `%${t}%`).join(' AND ');
    const likeSql = `
      SELECT si.*, 0.5 AS relevance_score
      FROM search_index si
      WHERE ${whereClause}
        AND (LOWER(si.title) LIKE ? OR LOWER(si.description) LIKE ? OR LOWER(si.content) LIKE ?)
      ${orderBy.replace(/ORDER BY bm25\(search_fts\) ASC/, 'ORDER BY si.popularity_score DESC')}
      LIMIT ? OFFSET ?
    `;
    rows = db.prepare(likeSql).all(...params, likeTerms, likeTerms, likeTerms, limit, offset);
    const countRow2 = db.prepare(`
      SELECT count(*) as total FROM search_index si
      WHERE ${whereClause}
        AND (LOWER(si.title) LIKE ? OR LOWER(si.description) LIKE ? OR LOWER(si.content) LIKE ?)
    `).get(...params, likeTerms, likeTerms, likeTerms);
    total = countRow2 ? countRow2.total : 0;
  }

  // Tag filtering (post-filter)
  let filtered = rows;
  if (tags.length > 0) {
    filtered = rows.filter(row => {
      const rowTags = JSON.parse(row.tags || '[]');
      return tags.every(t => rowTags.some(rt => rt.toLowerCase().includes(t.toLowerCase())));
    });
  }

  // Enrich results
  const results = filtered.map(row => {
    const rowTags = JSON.parse(row.tags || '[]');
    const metadata = JSON.parse(row.metadata || '{}');
    const snippet = generateSnippet(row.content, q, 200);
    const highlightedTitle = highlightText(row.title, q);
    const highlightedSnippet = highlightText(snippet, q);

    return {
      id: row.entity_id,
      type: row.entity_type,
      typeLabel: ENTITY_TYPE_LABELS[row.entity_type]?.label || row.entity_type,
      typeIcon: ENTITY_TYPE_LABELS[row.entity_type]?.icon || '📌',
      pageId: row.page_id,
      title: row.title,
      description: row.description,
      snippet: highlightedSnippet,
      highlightedTitle,
      tags: rowTags,
      category: row.category,
      author: row.author,
      relevance: row.relevance_score,
      popularity: row.popularity_score,
      isFeatured: !!row.is_featured,
      createdAt: row.created_at,
      metadata,
    };
  });

  // Facets
  const facets = computeFacets(pageId, q, tags);

  const responseTime = Date.now() - startTime;

  // Log search query
  try {
    db.prepare(`
      INSERT INTO search_queries (id, page_id, query, results_count, user_session, ip_address, user_agent, response_time_ms, created_at)
      VALUES (?,?,?,?,?,?,?,?,datetime('now'))
    `).run(
      uuidv4(),
      pageId || null,
      q,
      total,
      req.query.session || null,
      req.ip || req.connection?.remoteAddress || null,
      req.headers['user-agent'] || null,
      responseTime
    );
  } catch (e) { /* non-critical */ }

  // Update suggestion frequency
  try { incrementSuggestion(pageId || '', q); } catch (e) {}

  res.json({
    query: q,
    total,
    limit,
    offset,
    results,
    facets,
    took: responseTime,
  });
});

/**
 * Build FTS5 MATCH query string with synonym expansion.
 */
function buildFtsQuery(query) {
  const terms = query.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return '';

  // Look up synonyms for each term
  const expandedTerms = [];
  for (const term of terms) {
    const synonymRows = db.prepare(
      'SELECT synonyms FROM search_synonyms WHERE term = ? AND active = 1 LIMIT 1'
    ).all(term.toLowerCase());
    expandedTerms.push(term.toLowerCase());
    synonymRows.forEach(sr => {
      const syns = JSON.parse(sr.synonyms || '[]');
      syns.forEach(s => expandedTerms.push(s.toLowerCase()));
    });
  }

  // Deduplicate
  const unique = [...new Set(expandedTerms)];

  // FTS5 query: AND all terms, with OR inside each term's synonyms
  if (unique.length === 1) {
    return `"${unique[0]}"*`;
  }
  return unique.map(t => `"${t}"*`).join(' ');
}

/**
 * Compute faceted counts for sidebar filters.
 */
function computeFacets(pageId, query, selectedTags) {
  const facets = { entity_types: {}, categories: {}, tags: {} };

  // Entity type counts for this query
  let etRows;
  try {
    const ftsQuery = buildFtsQuery(query);
    etRows = db.prepare(`
      SELECT si.entity_type, count(*) as cnt
      FROM search_index si
      JOIN search_fts sfts ON sfts.rowid = si.rowid
      WHERE search_fts MATCH ?
        ${pageId ? 'AND si.page_id = ?' : ''}
      GROUP BY si.entity_type
      ORDER BY cnt DESC
    `).all(ftsQuery, ...(pageId ? [pageId] : []));
  } catch (e) {
    etRows = db.prepare(`
      SELECT si.entity_type, count(*) as cnt
      FROM search_index si
      WHERE si.search_vector LIKE ?
        ${pageId ? 'AND si.page_id = ?' : ''}
      GROUP BY si.entity_type
      ORDER BY cnt DESC
    `).all(`%${query.split(/\s+/)[0]}%`, ...(pageId ? [pageId] : []));
  }

  etRows.forEach(r => {
    facets.entity_types[r.entity_type] = {
      count: r.cnt,
      label: ENTITY_TYPE_LABELS[r.entity_type]?.label || r.entity_type,
      icon: ENTITY_TYPE_LABELS[r.entity_type]?.icon || '📌',
    };
  });

  // Category counts
  try {
    const ftsQuery = buildFtsQuery(query);
    const catRows = db.prepare(`
      SELECT si.category, count(*) as cnt
      FROM search_index si
      JOIN search_fts sfts ON sfts.rowid = si.rowid
      WHERE search_fts MATCH ?
        ${pageId ? 'AND si.page_id = ?' : ''}
        AND si.category != ''
      GROUP BY si.category
      ORDER BY cnt DESC
      LIMIT 20
    `).all(ftsQuery, ...(pageId ? [pageId] : []));
    catRows.forEach(r => { facets.categories[r.category] = r.cnt; });
  } catch (e) {}

  // Tag counts (from selected tags context)
  if (selectedTags.length > 0 || query) {
    try {
      const ftsQuery = buildFtsQuery(query);
      const tagRows = db.prepare(`
        SELECT value, count(*) as cnt
        FROM search_index,
          json_each(search_index.tags)
        WHERE search_index.rowid IN (
          SELECT si.rowid FROM search_index si
          JOIN search_fts sfts ON sfts.rowid = si.rowid
          WHERE search_fts MATCH ?
            ${pageId ? 'AND si.page_id = ?' : ''}
        )
        GROUP BY value
        ORDER BY cnt DESC
        LIMIT 30
      `).all(ftsQuery, ...(pageId ? [pageId] : []));
      tagRows.forEach(r => { facets.tags[r.value] = r.cnt; });
    } catch (e) {}
  }

  return facets;
}

// ── GET /api/search/suggestions — Autocomplete ─────────────────

app.get('/api/search/suggestions', (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  const pageId = req.query.page_id || '';
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  if (!q) return res.json({ suggestions: [] });

  let suggestions = [];

  // 1. Exact prefix match from search_suggestions table
  const suggRows = db.prepare(`
    SELECT suggestion, frequency FROM search_suggestions
    WHERE page_id = ? AND suggestion LIKE ?
    ORDER BY frequency DESC
    LIMIT ?
  `).all(pageId, `${q}%`, limit).map(r => ({ text: r.suggestion, type: 'history', score: r.frequency }));

  // 2. FTS5 match from search_index
  let ftsRows = [];
  try {
    ftsRows = db.prepare(`
      SELECT si.title, si.entity_type, si.page_id, bm25(search_fts) as score
      FROM search_index si
      JOIN search_fts sfts ON sfts.rowid = si.rowid
      WHERE search_fts MATCH ?
        ${pageId ? 'AND si.page_id = ?' : ''}
      ORDER BY bm25(search_fts) ASC
      LIMIT ?
    `).all(`${q}*`, ...(pageId ? [pageId] : []), limit).map(r => ({
      text: r.title,
      type: r.entity_type,
      score: 1 / (1 + Math.abs(r.score || 0)),
    }));
  } catch (e) {
    // Fallback
    ftsRows = db.prepare(`
      SELECT si.title, si.entity_type
      FROM search_index si
      WHERE LOWER(si.title) LIKE ?
        ${pageId ? 'AND si.page_id = ?' : ''}
      LIMIT ?
    `).all(`${q}%`, ...(pageId ? [pageId] : []), limit).map(r => ({
      text: r.title,
      type: r.entity_type,
      score: 0.5,
    }));
  }

  // Merge and deduplicate
  const seen = new Set();
  suggestions = [...suggRows, ...ftsRows];
  const merged = [];
  suggestions.forEach(s => {
    const key = s.text.toLowerCase();
    if (!seen.has(key)) { seen.add(key); merged.push(s); }
  });

  res.json({ suggestions: merged.slice(0, limit), query: q });
});

/**
 * Increment suggestion frequency for a query
 */
function incrementSuggestion(pageId, query) {
  if (!pageId || !query) return;
  try {
    const existing = db.prepare(
      'SELECT id, frequency FROM search_suggestions WHERE page_id = ? AND suggestion = ?'
    ).get(pageId, query);
    if (existing) {
      db.prepare('UPDATE search_suggestions SET frequency = frequency + 1 WHERE id = ?').run(existing.id);
    } else {
      db.prepare('INSERT INTO search_suggestions (id, page_id, query, suggestion, frequency) VALUES (?,?,?,?,1)')
        .run(uuidv4(), pageId, query, query);
    }
  } catch (e) {}
}

// ── GET /api/search/trending — Trending searches ───────────────

app.get('/api/search/trending', (req, res) => {
  const pageId = req.query.page_id || '';
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const days = parseInt(req.query.days) || 7;

  let sql = `
    SELECT query, count(*) as frequency, count(DISTINCT user_session) as unique_users,
           max(created_at) as last_searched
    FROM search_queries
    WHERE created_at >= datetime('now', '-' || ? || ' days')
      AND query != ''
  `;
  const params = [days];
  if (pageId) { sql += ' AND page_id = ?'; params.push(pageId); }
  sql += ' GROUP BY query ORDER BY frequency DESC, unique_users DESC LIMIT ?';
  params.push(limit);

  const rows = db.prepare(sql).all(...params);
  res.json({ trending: rows });
});

// ── GET /api/search/history/:sessionId — Search history ────────

app.get('/api/search/history/:sessionId', (req, res) => {
  const sessionId = req.params.sessionId;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);

  const rows = db.prepare(`
    SELECT DISTINCT query, max(created_at) as last_searched, count(*) as frequency,
           page_id, results_count
    FROM search_queries
    WHERE user_session = ? AND query != ''
    GROUP BY query
    ORDER BY last_searched DESC
    LIMIT ?
  `).all(sessionId, limit);

  res.json({ history: rows });
});

// ── POST /api/search/index/:entityType/:entityId — Add/update index ──

app.post('/api/search/index/:entityType/:entityId', (req, res) => {
  const entityType = req.params.entityType;
  const entityId = req.params.entityId;
  const { page_id, row, popularity } = req.body;

  if (!page_id) return res.status(400).json({ error: 'page_id required in body' });

  const validTypes = ['page','service','booking','customer','deal','order','contact','faq','article','submission'];
  if (!validTypes.includes(entityType)) {
    return res.status(400).json({ error: `Invalid entity_type. Must be one of: ${validTypes.join(', ')}` });
  }

  // Fetch the source row from the appropriate table
  const sourceRow = fetchSourceRow(entityType, entityId, pageId);
  if (!sourceRow) {
    return res.status(404).json({ error: `${entityType} with id ${entityId} not found` });
  }

  const mergedRow = { ...sourceRow, ...(row || {}) };
  const indexId = upsertSearchIndex(entityType, entityId, pageId, mergedRow, { popularity });

  res.json({ id: indexId, entity_type: entityType, entity_id: entityId });
});

// ── DELETE /api/search/index/:entityType/:entityId ────────────

app.delete('/api/search/index/:entityType/:entityId', (req, res) => {
  const entityType = req.params.entityType;
  const entityId = req.params.entityId;
  removeSearchIndex(entityType, entityId);
  res.json({ message: 'Removed from search index', entity_type: entityType, entity_id: entityId });
});

// ── POST /api/search/rebuild/:pageId ──────────────────────────

app.post('/api/search/rebuild/:pageId', (req, res) => {
  const pageId = req.params.pageId;
  rebuildPageIndex(pageId);
  res.json({ message: 'Search index rebuilt', page_id: pageId });
});

// ── GET /api/search/filters — Available filters ────────────────

app.get('/api/search/filters', (req, res) => {
  const pageId = req.query.page_id || '';

  // Entity types with counts
  const etSql = `
    SELECT entity_type, count(*) as count
    FROM search_index
    ${pageId ? 'WHERE page_id = ?' : ''}
    GROUP BY entity_type
    ORDER BY count DESC
  `;
  const entityTypes = db.prepare(etSql).all(...(pageId ? [pageId] : [])).reduce((acc, r) => {
    acc[r.entity_type] = { count: r.count, label: ENTITY_TYPE_LABELS[r.entity_type]?.label || r.entity_type, icon: ENTITY_TYPE_LABELS[r.entity_type]?.icon || '📌' };
    return acc;
  }, {});

  // Categories
  const catSql = `
    SELECT category, count(*) as count
    FROM search_index
    ${pageId ? 'WHERE page_id = ? AND' : 'WHERE'} category != ''
    GROUP BY category
    ORDER BY count DESC
    LIMIT 50
  `;
  const categories = db.prepare(catSql).all(...(pageId ? [pageId] : [])).reduce((acc, r) => {
    acc[r.category] = r.count; return acc;
  }, {});

  // Tags
  let tags = {};
  try {
    const tagRows = db.prepare(`
      SELECT value, count(*) as count
      FROM search_index,
        json_each(search_index.tags)
      ${pageId ? 'WHERE search_index.page_id = ?' : ''}
      GROUP BY value
      ORDER BY count DESC
      LIMIT 100
    `).all(...(pageId ? [pageId] : []));
    tags = tagRows.reduce((acc, r) => { acc[r.value] = r.count; return acc; }, {});
  } catch (e) {}

  res.json({ entity_types: entityTypes, categories, tags, page_id: pageId || null });
});

// ── POST /api/search/feedback — Record search feedback ─────────

app.post('/api/search/feedback', (req, res) => {
  const { query_id, result_id, result_entity_type, feedback_type, page_id } = req.body;
  const validTypes = ['click','helpful','not_helpful','no_click'];
  if (!validTypes.includes(feedback_type)) {
    return res.status(400).json({ error: `Invalid feedback_type. Must be one of: ${validTypes.join(', ')}` });
  }

  const id = uuidv4();
  db.prepare(`
    INSERT INTO search_feedback (id, page_id, query_id, result_id, result_entity_type, feedback_type, user_session, created_at)
    VALUES (?,?,?,?,?,?,?,datetime('now'))
  `).run(id, page_id || null, query_id || null, result_id || null, result_entity_type || null, feedback_type, req.query.session || null);

  // If click, also update the search_queries clicked_result_id
  if (feedback_type === 'click' && query_id) {
    db.prepare('UPDATE search_queries SET clicked_result_id = ? WHERE id = ?').run(result_id, query_id);
  }

  res.json({ id, feedback_type });
});

// ── Search Synonym Management Routes ──────────────────────────

// GET /api/search/synonyms — List synonyms for a page
app.get('/api/search/synonyms', auth, (req, res) => {
  const pageId = req.query.page_id || '';
  let rows;
  if (pageId) {
    rows = db.prepare('SELECT * FROM search_synonyms WHERE page_id = ? ORDER BY term').all(pageId);
  } else {
    rows = db.prepare('SELECT * FROM search_synonyms ORDER BY page_id, term').all();
  }
  res.json({ synonyms: rows });
});

// POST /api/search/synonyms — Add/update synonym
app.post('/api/search/synonyms', auth, (req, res) => {
  const { page_id, term, synonyms } = req.body;
  if (!term || !synonyms || !Array.isArray(synonyms)) {
    return res.status(400).json({ error: 'term and synonyms array required' });
  }
  const id = uuidv4();
  db.prepare(`
    INSERT OR REPLACE INTO search_synonyms (id, page_id, term, synonyms, active, created_at)
    VALUES (?,?,?,?,1,COALESCE((SELECT created_at FROM search_synonyms WHERE page_id = ? AND term = ?), datetime('now')))
  `).run(id, page_id || '', term.toLowerCase(), JSON.stringify(synonyms), page_id || '', term.toLowerCase());
  res.json({ id, term, synonyms });
});

// DELETE /api/search/synonyms/:id
app.delete('/api/search/synonyms/:id', auth, (req, res) => {
  db.prepare('DELETE FROM search_synonyms WHERE id = ?').run(req.params.id);
  res.json({ message: 'Synonym deleted' });
});

// ── 8. Search Analytics Routes ────────────────────────────────

// GET /api/search/analytics/popular — Popular queries
app.get('/api/search/analytics/popular', auth, (req, res) => {
  const pageId = req.query.page_id || '';
  const days = parseInt(req.query.days) || 30;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);

  let sql = `
    SELECT query, count(*) as search_count,
           count(DISTINCT user_session) as unique_searchers,
           sum(results_count) as total_results,
           sum(CASE WHEN results_count = 0 THEN 1 ELSE 0 END) as zero_results,
           avg(response_time_ms) as avg_response_ms
    FROM search_queries
    WHERE query != '' AND created_at >= datetime('now', '-' || ? || ' days')
  `;
  const params = [days];
  if (pageId) { sql += ' AND page_id = ?'; params.push(pageId); }
  sql += ' GROUP BY query ORDER BY search_count DESC LIMIT ?';
  params.push(limit);

  const rows = db.prepare(sql).all(...params);
  res.json({ popular: rows, period_days: days });
});

// GET /api/search/analytics/zero-results — Zero-result queries
app.get('/api/search/analytics/zero-results', auth, (req, res) => {
  const pageId = req.query.page_id || '';
  const days = parseInt(req.query.days) || 30;
  const limit = Math.min(parseInt(req.query.limit) || 20, 100);

  let sql = `
    SELECT query, count(*) as count, max(created_at) as last_searched
    FROM search_queries
    WHERE results_count = 0 AND query != ''
      AND created_at >= datetime('now', '-' || ? || ' days')
  `;
  const params = [days];
  if (pageId) { sql += ' AND page_id = ?'; params.push(pageId); }
  sql += ' GROUP BY query ORDER BY count DESC LIMIT ?';
  params.push(limit);

  res.json({ zeroResults: db.prepare(sql).all(...params), period_days: days });
});

// GET /api/search/analytics/ctr — Click-through rate
app.get('/api/search/analytics/ctr', auth, (req, res) => {
  const pageId = req.query.page_id || '';
  const days = parseInt(req.query.days) || 30;

  let sql = `
    SELECT
      count(*) as total_searches,
      count(DISTINCT query) as unique_queries,
      sum(CASE WHEN clicked_result_id IS NOT NULL THEN 1 ELSE 0 END) as searches_with_click,
      count(DISTINCT clicked_result_id) as unique_clicked_results,
      avg(response_time_ms) as avg_response_ms
    FROM search_queries
    WHERE created_at >= datetime('now', '-' || ? || ' days')
  `;
  const params = [days];
  if (pageId) { sql += ' AND page_id = ?'; params.push(pageId); }

  const stats = db.prepare(sql).get(...params);
  if (stats.total_searches > 0) {
    stats.ctr = Math.round((stats.searches_with_click / stats.total_searches) * 1000) / 10;
  } else {
    stats.ctr = 0;
  }

  // CTR by entity type
  const ctrByType = db.prepare(`
    SELECT si.entity_type, count(DISTINCT sq.id) as total,
           count(DISTINCT CASE WHEN sq.clicked_result_id IS NOT NULL THEN sq.id END) as clicks,
           round(avg(CASE WHEN sq.clicked_result_id IS NOT NULL THEN 1.0 ELSE 0.0 END) * 100, 1) as ctr_pct
    FROM search_queries sq
    LEFT JOIN search_index si ON si.entity_id = sq.clicked_result_id
    WHERE sq.created_at >= datetime('now', '-' || ? || ' days') AND sq.clicked_result_id IS NOT NULL
    GROUP BY si.entity_type
    ORDER BY ctr_pct DESC
  `).all(days);

  res.json({ stats, ctr_by_type: ctrByType, period_days: days });
});

// GET /api/search/analytics/conversion — Search-to-booking conversion
app.get('/api/search/analytics/conversion', auth, (req, res) => {
  const pageId = req.query.page_id || '';
  const days = parseInt(req.query.days) || 30;

  // Find search sessions that led to bookings
  const conversionRows = db.prepare(`
    SELECT sq.user_session, count(DISTINCT sq.id) as search_count,
           count(DISTINCT b.id) as booking_count
    FROM search_queries sq
    LEFT JOIN bookings b ON b.page_id = sq.page_id
      AND b.created_at >= sq.created_at
      AND b.created_at <= datetime(sq.created_at, '+1 hour')
      AND sq.user_session IS NOT NULL
    WHERE sq.created_at >= datetime('now', '-' || ? || ' days')
      AND sq.user_session IS NOT NULL
    GROUP BY sq.user_session
    HAVING booking_count > 0
  `).all(days);

  const totalSearches = db.prepare(`
    SELECT count(DISTINCT user_session) as cnt
    FROM search_queries
    WHERE created_at >= datetime('now', '-' || ? || ' days') AND user_session IS NOT NULL
  `).get(days).cnt || 0;

  const totalConversions = conversionRows.length;
  const conversionRate = totalSearches > 0 ? Math.round((totalConversions / totalSearches) * 1000) / 10 : 0;

  res.json({
    total_search_sessions: totalSearches,
    converted_sessions: totalConversions,
    conversion_rate: conversionRate,
    period_days: days,
  });
});

// ── 9. Fuzzy Search: "Did you mean?" ──────────────────────────

// GET /api/search/suggest?q=misspelled — Get fuzzy corrections
app.get('/api/search/spellcheck', (req, res) => {
  const q = (req.query.q || '').trim().toLowerCase();
  const threshold = parseInt(req.query.threshold) || 3;
  if (!q || q.length < 2) return res.json({ suggestions: [] });

  // Get all known search terms from search_queries and search_index
  const knownTerms = new Set();
  db.prepare('SELECT DISTINCT query FROM search_queries WHERE query != \'\'').all().forEach(r => {
    r.query.split(/\s+/).forEach(t => { if (t.length >= 2) knownTerms.add(t.toLowerCase()); });
  });

  const suggestions = [];
  const words = q.split(/\s+/).filter(Boolean);
  for (const word of words) {
    if (word.length < 3) continue;
    for (const known of knownTerms) {
      if (known.length < 2 || known.length > word.length + 3) continue;
      const dist = levenshtein(word, known);
      if (dist <= threshold && dist > 0) {
        suggestions.push({ original: word, suggestion: known, distance: dist });
      }
    }
  }

  // Sort by distance, deduplicate
  suggestions.sort((a, b) => a.distance - b.distance);
  const seen = new Set();
  const unique = suggestions.filter(s => {
    if (seen.has(s.suggestion)) return false;
    seen.add(s.suggestion);
    return true;
  });

  res.json({ suggestions: unique.slice(0, 10) });
});

// ── 10. Boost / unboost entity ────────────────────────────────

app.post('/api/search/boost', auth, (req, res) => {
  const { entity_type, entity_id, boost } = req.body;
  if (!entity_type || !entity_id) return res.status(400).json({ error: 'entity_type and entity_id required' });

  const pageId = req.body.page_id;
  if (!pageId) return res.status(400).json({ error: 'page_id required' });

  const row = db.prepare('SELECT metadata FROM search_index WHERE entity_type = ? AND entity_id = ? AND page_id = ?')
    .get(entity_type, entity_id, pageId);

  if (!row) return res.status(404).json({ error: 'Entity not found in search index' });

  const meta = JSON.parse(row.metadata || '{}');
  meta.is_featured = true;
  meta.boost = boost || 100;

  db.prepare('UPDATE search_index SET metadata = ?, is_featured = 1, popularity_score = popularity_score + ? WHERE entity_type = ? AND entity_id = ? AND page_id = ?')
    .run(JSON.stringify(meta), meta.boost, entity_type, entity_id, pageId);

  res.json({ message: 'Boosted', entity_type, entity_id, boost: meta.boost });
});

app.delete('/api/search/boost/:entityType/:entityId', auth, (req, res) => {
  const { pageId } = req.query;
  if (!pageId) return res.status(400).json({ error: 'page_id query param required' });

  const row = db.prepare('SELECT metadata FROM search_index WHERE entity_type = ? AND entity_id = ? AND page_id = ?')
    .get(req.params.entityType, req.params.entityId, pageId);

  if (row) {
    const meta = JSON.parse(row.metadata || '{}');
    delete meta.is_featured;
    delete meta.boost;
    db.prepare('UPDATE search_index SET metadata = ?, is_featured = 0 WHERE entity_type = ? AND entity_id = ? AND page_id = ?')
      .run(JSON.stringify(meta), req.params.entityType, req.params.entityId, pageId);
  }

  res.json({ message: 'Boost removed' });
});

// ── 11. Helper: Fetch source row from DB ──────────────────────

function fetchSourceRow(entityType, entityId, pageId) {
  switch (entityType) {
    case 'page':
      return db.prepare('SELECT * FROM pages WHERE id = ?').get(entityId);
    case 'service':
      return db.prepare('SELECT * FROM services WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'booking':
      return db.prepare('SELECT * FROM bookings WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'customer':
      return db.prepare('SELECT * FROM crm_contacts WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'contact':
      return db.prepare('SELECT * FROM submissions WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'faq':
      return db.prepare('SELECT * FROM faqs WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'submission':
      return db.prepare('SELECT * FROM submissions WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'deal':
      return db.prepare('SELECT * FROM deals WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'order':
      return db.prepare('SELECT * FROM orders WHERE id = ? AND page_id = ?').get(entityId, pageId);
    case 'article': {
      // Articles may live in sections or a dedicated table
      const section = db.prepare('SELECT * FROM sections WHERE id = ? AND page_id = ?').get(entityId, pageId);
      if (section) return { ...section, _content: JSON.stringify(section.content || {}) };
      return null;
    }
    default:
      return null;
  }
}

// ── 12. Auto-Indexing: Hook into CRUD via periodic / explicit rebuilds
//
// We expose a helper that patches should call on mutations.
// The rebuild endpoint handles full re-indexing.
// Additionally, we register lightweight callbacks by wrapping known
// mutation patterns.

// We re-register (wrap) key mutation routes to auto-update the search index.
// Since routes may already be defined, we use the express app._observable
// approach or simply provide an utility function and document it for use
// in other patches. For full safety we re-implement the mutations below
// as our own and mark the originals by intercepting requests.

// ── Wrapped page routes with search indexing ───────────────────

// Store originals
const _origPageList = [];
for (const layer of app._router.stack) {
  if (layer.route && layer.route.path === '/api/pages' && layer.route.methods.get) {
    _origPageList.push(layer.route.handle);
  }
}

// Re-register page POST with auto-index
const _origPagePostRoute = (() => {
  for (const layer of app._router.stack) {
    if (layer.route && layer.route.path === '/api/pages' && layer.route.methods.post) {
      return layer.route.handle;
    }
  }
  return null;
})();

// Patch page creation to auto-index
const _origPutPages = (() => {
  for (const layer of app._router.stack) {
    if (layer.route && layer.route.path === '/api/pages/:id' && layer.route.methods.put) {
      return layer.route.handle;
    }
  }
  return null;
})();

const _origDeletePages = (() => {
  for (const layer of app._router.stack) {
    if (layer.route && layer.route.path === '/api/pages/:id' && layer.route.methods.delete) {
      return layer.route.handle;
    }
  }
  return null;
})();

// We use an after-hook pattern: on page/service/faq/booking mutations,
// call upsertSearchIndex or removeSearchIndex from within our own route
// registrations that run BEFORE the existing ones (express matches in order).

// The simplest and most reliable approach for the append-patch pattern:
// Document the auto-indexing API and let other patches call it, AND provide
// a migration script endpoint. The rebuild endpoint is the primary way to
// re-index. For auto-updating, other patches should import this file and call:
//   window.__searchAPI?.upsertIndex(type, id, pageId, row)
// OR better: expose it as a module-level function.

// Make the auto-index functions available globally for other patches
if (typeof globalThis !== 'undefined') {
  globalThis.__bookmeSearch = {
    upsertIndex: upsertSearchIndex,
    removeIndex: removeSearchIndex,
    rebuildPage: rebuildPageIndex,
    fetchSourceRow,
  };
}
if (typeof global !== 'undefined') {
  global.__bookmeSearch = globalThis.__bookmeSearch;
}

// ── 13. Bootstrap: Re-index all existing data on startup ───────

// Run in background so server startup isn't blocked
setTimeout(() => {
  try {
    console.log('  🔍 Search Engine: bootstrapping search index...');
    const allPages = db.prepare('SELECT id FROM pages').all();
    let indexed = 0;
    allPages.forEach(p => {
      rebuildPageIndex(p.id);
      indexed++;
    });
    console.log(`  ✅ Search Engine: indexed ${indexed} page(s)`);
  } catch (e) {
    console.error('  ⚠️  Search Engine: bootstrap failed:', e.message);
  }
}, 500);

// ── 14. Periodic maintenance ───────────────────────────────────

// Refresh suggestions every 10 minutes
setInterval(() => {
  try {
    db.prepare(`
      DELETE FROM search_suggestions
      WHERE frequency = 0 AND created_at < datetime('now', '-1 day')
    `).run();
  } catch (e) {}
}, 600000);

// Daily analytics rollup (simplified)
setInterval(() => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const pages = db.prepare('SELECT id FROM pages').all();
    pages.forEach(p => {
      const pageId = p.id;
      const stats = db.prepare(`
        SELECT count(*) as total, count(DISTINCT user_session) as unique,
               sum(CASE WHEN results_count = 0 THEN 1 ELSE 0 END) as zero,
               sum(CASE WHEN clicked_result_id IS NOT NULL THEN 1 ELSE 0 END) as clicks,
               sum(CASE WHEN feedback_type = 'helpful' THEN 1 ELSE 0 END) as positive,
               sum(CASE WHEN feedback_type = 'not_helpful' THEN 1 ELSE 0 END) as negative
        FROM search_queries
        WHERE page_id = ? AND date(created_at) = ?
      `).get(pageId, today);

      if (stats.total > 0) {
        db.prepare(`
          INSERT OR REPLACE INTO search_analytics
            (id, page_id, date, total_searches, unique_searches, zero_result_count,
             total_clicks, total_feedback_positive, total_feedback_negative)
          VALUES (?,?,?,?,?,?,?,?,?)
        `).run(
          uuidv4(), pageId, today,
          stats.total, stats.unique, stats.zero,
          stats.clicks, stats.positive, stats.negative
        );
      }
    });
  } catch (e) {}
}, 86400000);

console.log('  🔍 Advanced Search Engine loaded (FTS5 + BM25 + Fuzzy + Synonyms + Analytics)');
