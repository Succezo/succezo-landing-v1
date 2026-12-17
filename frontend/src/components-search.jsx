// ============================================================
//  BOOKME – Advanced Search UI Components
//  components-search.jsx
//
//  Components:
//    1. SearchBar        — global search input + autocomplete dropdown
//    2. SearchResults    — full results page with facets
//    3. SearchFilters    — faceted filter sidebar/panel
//    4. AutocompleteDropdown — floating suggestion dropdown
//    5. SearchAnalytics  — admin analytics dashboard
// ============================================================

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

const TOKEN = () => localStorage.getItem('bookme_token');

function api(path, opts = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(TOKEN() ? { Authorization: `Bearer ${TOKEN()}` } : {}),
    ...(opts.headers || {})
  };
  return fetch(`${API}${path}`, { ...opts, headers }).then(r => r.json());
}

const ENTITY_ICONS = {
  page: '📄', service: '⚙️', booking: '📅', customer: '👤',
  deal: '💼', order: '📦', contact: '📬', faq: '❓',
  article: '📝', submission: '🎯'
};

const ENTITY_LABELS = {
  page: 'Pages', service: 'Services', booking: 'Bookings', customer: 'Customers',
  deal: 'Deals', order: 'Orders', contact: 'Contacts', faq: 'FAQs',
  article: 'Articles', submission: 'Leads'
};

const ENTITY_ORDER = ['page','service','faq','article','booking','customer','contact','submission','deal','order'];


// ═══════════════════════════════════════════════════════════════
// 1. AutocompleteDropdown
// ═══════════════════════════════════════════════════════════════

function AutocompleteDropdown({
  query, pageId, onSelect, onNavigate, visible, loading, sessionId
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [recent, setRecent] = useState([]);
  const [trending, setTrending] = useState([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [spellCheck, setSpellCheck] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!visible || !query) {
      if (!query) {
        loadRecent();
        loadTrending();
      }
      return;
    }
    loadSuggestions();
    loadSpellCheck();
  }, [query, visible, pageId]);

  async function loadSuggestions() {
    const params = new URLSearchParams({ q: query, limit: '8' });
    if (pageId) params.set('page_id', pageId);
    const data = await api(`/search/suggestions?${params}`);
    setSuggestions(data.suggestions || []);
    setActiveIndex(-1);
  }

  async function loadRecent() {
    if (!sessionId) return;
    const data = await api(`/search/history/${sessionId}?limit=5`);
    setRecent(data.history || []);
  }

  async function loadTrending() {
    const params = new URLSearchParams({ limit: '5' });
    if (pageId) params.set('page_id', pageId);
    const data = await api(`/search/trending?${params}`);
    setTrending(data.trending || []);
  }

  async function loadSpellCheck() {
    const data = await api(`/search/spellcheck?q=${encodeURIComponent(query)}&threshold=3`);
    setSpellCheck(data.suggestions || []);
  }

  function handleKeyDown(e) {
    const allItems = [...suggestions, ...recent, ...trending];
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => Math.min(prev + 1, allItems.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => Math.max(prev - 1, -1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && allItems[activeIndex]) {
      e.preventDefault();
      const item = allItems[activeIndex];
      onSelect(item.text || item.query);
    } else if (e.key === 'Escape') {
      onSelect(null); // close
    }
  }

  useEffect(() => {
    if (visible) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [visible, activeIndex, suggestions, recent, trending]);

  if (!visible) return null;

  const showSuggestions = suggestions.length > 0 && query.length >= 2;
  const showRecent = !query && recent.length > 0;
  const showTrending = !query && trending.length > 0;
  const showSpell = spellCheck.length > 0 && query.length >= 3;

  let flatIndex = 0;
  const buildItemList = () => {
    const items = [];
    if (showSpell) {
      items.push({ type: 'header', label: '💡 Did you mean?' });
      spellCheck.forEach(s => {
        items.push({ type: 'spell', suggestion: s.suggestion, original: s.original, distance: s.distance, index: flatIndex++ });
      });
    }
    if (showSuggestions) {
      items.push({ type: 'header', label: '🔍 Suggestions' });
      suggestions.forEach(s => {
        items.push({ type: 'suggestion', text: s.text, entityType: s.type, score: s.score, index: flatIndex++ });
      });
    }
    if (showRecent) {
      items.push({ type: 'header', label: '🕐 Recent Searches' });
      recent.forEach(r => {
        items.push({ type: 'recent', text: r.query, lastSearched: r.last_searched, count: r.frequency, index: flatIndex++ });
      });
    }
    if (showTrending) {
      items.push({ type: 'header', label: '🔥 Trending' });
      trending.forEach(t => {
        items.push({ type: 'trending', text: t.query, frequency: t.frequency, uniqueUsers: t.unique_users, index: flatIndex++ });
      });
    }
    return items;
  };

  const items = buildItemList();

  return (
    <div
      ref={dropdownRef}
      className="absolute z-50 top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-2xl max-h-96 overflow-y-auto"
    >
      {loading && (
        <div className="flex items-center justify-center py-6">
          <svg className="animate-spin text-indigo-600" width="24" height="24" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}
      {!loading && items.length === 0 && (
        <div className="px-4 py-6 text-sm text-gray-400 text-center">
          {query ? 'No suggestions found' : 'Start typing to search...'}
        </div>
      )}
      {!loading && items.map((item, i) => {
        if (item.type === 'header') {
          return <div key={`h-${i}`} className="px-4 pt-3 pb-1 text-xs font-semibold text-gray-400 uppercase tracking-wider">{item.label}</div>;
        }
        const isActive = activeIndex === item.index;
        return (
          <button
            key={item.index}
            onClick={() => {
              if (item.type === 'spell') {
                onSelect(item.suggestion);
              } else {
                onSelect(item.text);
                if (onNavigate && item.entityType) onNavigate(item.entityType, item.text);
              }
            }}
            className={`w-full text-left px-4 py-2.5 flex items-center gap-3 text-sm transition-colors ${
              isActive ? 'bg-indigo-50 text-indigo-700' : 'hover:bg-gray-50 text-gray-700'
            }`}
          >
            <span className="text-lg">{item.type === 'recent' ? '🕐' : item.type === 'trending' ? '🔥' : item.type === 'spell' ? '💡' : (ENTITY_ICONS[item.entityType] || '🔍')}</span>
            <div className="flex-1 min-w-0">
              <span className="block truncate">{item.type === 'spell' ? item.suggestion : item.text}</span>
              {item.type === 'trending' && item.uniqueUsers > 0 && (
                <span className="text-xs text-gray-400">{item.uniqueUsers} searches</span>
              )}
              {item.type === 'recent' && item.count > 1 && (
                <span className="text-xs text-gray-400">Searched {item.count} times</span>
              )}
              {item.type === 'spell' && item.original !== item.suggestion && (
                <span className="text-xs text-gray-400">Instead of "{item.original}"</span>
              )}
            </div>
            {isActive && <span className="text-xs text-indigo-500">↵</span>}
          </button>
        );
      })}
      {query && !showSpell && !showSuggestions && (
        <div className="px-4 py-3 border-t border-gray-100">
          <button
            onClick={() => onNavigate('search', query)}
            className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
          >
            See all results for "{query}" →
          </button>
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// 2. SearchBar — Global search input
// ═══════════════════════════════════════════════════════════════

export function SearchBar({ pageId, onNavigateToResults, compact = false }) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const inputRef = useRef(null);
  const containerRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    let sid = localStorage.getItem('bookme_search_session');
    if (!sid) { sid = uuidv4_crypto(); localStorage.setItem('bookme_search_session', sid); }
    setSessionId(sid);
  }, []);

  // Click outside closes
  useEffect(() => {
    function handleClick(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleChange(e) {
    const val = e.target.value;
    setQuery(val);
    setIsOpen(val.length >= 1 || true); // always show on focus
    setLoading(false);
  }

  function handleFocus() {
    setIsOpen(true);
  }

  function handleSelect(suggestion) {
    if (suggestion === null) { setIsOpen(false); return; }
    setQuery(suggestion);
    setIsOpen(false);
    if (onNavigateToResults) onNavigateToResults(suggestion);
  }

  function handleClear() {
    setQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && query.trim()) {
      setIsOpen(false);
      if (onNavigateToResults) onNavigateToResults(query.trim());
    }
  }

  return (
    <div ref={containerRef} className={`relative ${compact ? 'w-full' : 'w-full max-w-2xl'}`}>
      <div className="relative">
        <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
          🔍
        </span>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={handleChange}
          onFocus={handleFocus}
          onKeyDown={handleKeyDown}
          placeholder="Search pages, services, FAQs..."
          className={`
            w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-200
            bg-white text-sm text-gray-900 placeholder:text-gray-400
            focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
            transition-shadow shadow-sm hover:shadow-md
            ${isOpen ? 'ring-2 ring-indigo-500 border-indigo-500' : ''}
          `}
        />
        {query && (
          <button
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
          >
            ×
          </button>
        )}
      </div>

      <AutocompleteDropdown
        query={query}
        pageId={pageId}
        onSelect={handleSelect}
        visible={isOpen}
        loading={loading}
        sessionId={sessionId}
      />
    </div>
  );
}

// Minimal uuidv4 for frontend (browser)
function uuidv4_crypto() {
  try {
    return crypto.randomUUID();
  } catch {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }
}


// ═══════════════════════════════════════════════════════════════
// 3. SearchResults — Full results page
// ═══════════════════════════════════════════════════════════════

export function SearchResults({ initialQuery, pageId, onNavigateToResults }) {
  const [query, setQuery] = useState(initialQuery || '');
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [limit] = useState(20);
  const [offset, setOffset] = useState(0);
  const [facets, setFacets] = useState(null);
  const [sort, setSort] = useState('relevance');
  const [activeFilters, setActiveFilters] = useState({
    entity_types: [], categories: [], tags: []
  });
  const [spellCheck, setSpellCheck] = useState([]);
  const inputRef = useRef(null);

  const searchParams = useMemo(() => {
    const p = new URLSearchParams();
    if (query) p.set('q', query);
    if (pageId) p.set('page_id', pageId);
    if (sort) p.set('sort', sort);
    if (activeFilters.entity_types.length) p.set('entity_type', activeFilters.entity_types.join(','));
    if (activeFilters.categories.length) p.set('category', activeFilters.categories[0]);
    if (activeFilters.tags.length) p.set('tags', activeFilters.tags.join(','));
    p.set('limit', limit);
    p.set('offset', offset);
    return p;
  }, [query, pageId, sort, activeFilters, limit, offset]);

  useEffect(() => {
    if (!query) { setResults([]); setTotal(0); return; }
    doSearch();
  }, [query, sort, activeFilters, offset]);

  async function doSearch() {
    setLoading(true);
    try {
      const data = await api(`/search?${searchParams.toString()}`);
      setResults(data.results || []);
      setTotal(data.total || 0);
      setFacets(data.facets || null);
    } catch (e) {
      console.error('Search error:', e);
    }
    setLoading(false);
  }

  useEffect(() => {
    if (query.length >= 3) {
      api(`/search/spellcheck?q=${encodeURIComponent(query)}&threshold=3`).then(d => setSpellCheck(d.suggestions || [])).catch(() => {});
    } else {
      setSpellCheck([]);
    }
  }, [query]);

  function handleSearch(e) {
    e.preventDefault();
    setOffset(0);
    if (onNavigateToResults) onNavigateToResults(query);
    doSearch();
  }

  function toggleFilter(type, value) {
    setActiveFilters(prev => {
      const arr = prev[type];
      const next = arr.includes(value) ? arr.filter(v => v !== value) : [...arr, value];
      return { ...prev, [type]: next };
    });
    setOffset(0);
  }

  function clearAllFilters() {
    setActiveFilters({ entity_types: [], categories: [], tags: [] });
    setOffset(0);
  }

  function removeFilter(type, value) {
    toggleFilter(type, value);
  }

  const hasActiveFilters = activeFilters.entity_types.length > 0 || activeFilters.categories.length > 0 || activeFilters.tags.length > 0;

  // Group results by entity type
  const grouped = useMemo(() => {
    const groups = {};
    results.forEach(r => {
      if (!groups[r.type]) groups[r.type] = [];
      groups[r.type].push(r);
    });
    // Sort groups by preferred order
    return ENTITY_ORDER.filter(et => groups[et]).map(et => ({
      type: et,
      label: ENTITY_LABELS[et],
      icon: ENTITY_ICONS[et],
      items: groups[et]
    }));
  }, [results]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div>
      {/* Search Form */}
      <form onSubmit={handleSearch} className="mb-6">
        <SearchBar pageId={pageId} onNavigateToResults={(q) => { setQuery(q); setOffset(0); }} />
        <div className="flex items-center gap-3 mt-3">
          <select value={sort} onChange={e => { setSort(e.target.value); setOffset(0); }}
            className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white">
            <option value="relevance">Relevance</option>
            <option value="popularity">Popularity</option>
            <option value="date">Newest</option>
          </select>
          <span className="text-sm text-gray-500">
            {total > 0 ? `${total} result${total !== 1 ? 's' : ''}` : ''}
          </span>
        </div>
      </form>

      {/* "Did you mean?" */}
      {spellCheck.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm">
          <span className="font-medium text-amber-800">Did you mean? </span>
          {spellCheck.map((s, i) => (
            <button key={i} onClick={() => { setQuery(s.suggestion); setOffset(0); }}
              className="text-amber-700 underline hover:text-amber-900 ml-1">
              {s.suggestion}
            </button>
          ))}
        </div>
      )}

      {/* Active Filters */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">Active filters:</span>
          {activeFilters.entity_types.map(et => (
            <span key={et} className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-50 text-indigo-700 rounded-full text-xs font-medium">
              {ENTITY_ICONS[et]} {ENTITY_LABELS[et] || et}
              <button onClick={() => removeFilter('entity_types', et)} className="hover:text-red-600">×</button>
            </span>
          ))}
          {activeFilters.categories.map(cat => (
            <span key={cat} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
              {cat}
              <button onClick={() => removeFilter('categories', cat)} className="hover:text-red-600">×</button>
            </span>
          ))}
          {activeFilters.tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
              {tag}
              <button onClick={() => removeFilter('tags', tag)} className="hover:text-red-600">×</button>
            </span>
          ))}
          <button onClick={clearAllFilters} className="text-xs text-red-600 hover:text-red-800 ml-2">Clear all</button>
        </div>
      )}

      <div className="flex gap-6">
        {/* Sidebar Filters */}
        <div className="hidden lg:block w-64 shrink-0">
          <SearchFilters
            facets={facets}
            activeFilters={activeFilters}
            onToggleFilter={toggleFilter}
            onClearAll={clearAllFilters}
          />
        </div>

        {/* Results */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="py-12"><Spinner size="lg" /></div>
          ) : results.length === 0 && query ? (
            <EmptyState
              icon="🔍"
              title="No results found"
              description={`We couldn't find anything matching "${query}". Try different keywords or filters.`}
            >
              <div className="mt-4 flex flex-wrap gap-2">
                {spellCheck.map((s, i) => (
                  <button key={i} onClick={() => { setQuery(s.suggestion); setOffset(0); }}
                    className="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-lg text-sm hover:bg-amber-200 transition">
                    💡 {s.suggestion}
                  </button>
                ))}
              </div>
            </EmptyState>
          ) : results.length > 0 ? (
            <div className="space-y-6">
              {/* Grouped Results */}
              {grouped.map(group => (
                <div key={group.type}>
                  <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    {group.icon} {group.label} ({group.items.length})
                  </h3>
                  <div className="space-y-3">
                    {group.items.map(item => (
                      <ResultCard key={item.id} result={item} query={query} />
                    ))}
                  </div>
                </div>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                  <button onClick={() => setOffset(Math.max(0, offset - limit))} disabled={offset === 0}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50">← Prev</button>
                  <span className="text-sm text-gray-500">Page {Math.floor(offset / limit) + 1} of {totalPages}</span>
                  <button onClick={() => setOffset(offset + limit)} disabled={offset + limit >= total}
                    className="px-3 py-2 border border-gray-200 rounded-lg text-sm disabled:opacity-40 hover:bg-gray-50">Next →</button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-lg font-semibold text-gray-700">Search everything</h3>
              <p className="text-gray-500 text-sm mt-1">Find pages, services, FAQs, and more across your entire platform.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// 4. ResultCard — Individual search result
// ═══════════════════════════════════════════════════════════════

function ResultCard({ result, query }) {
  const [feedback, setFeedback] = useState(null);

  function sendFeedback(type) {
    setFeedback(type);
    api('/search/feedback', {
      method: 'POST',
      body: JSON.stringify({
        result_id: result.id,
        result_entity_type: result.type,
        feedback_type: type,
        page_id: result.pageId,
      })
    }).catch(() => {});
  }

  const relevancePct = result.relevance !== undefined && result.relevance !== null
    ? Math.max(0, Math.min(100, Math.round((1 - Math.min(result.relevance, 5) / 5) * 100)))
    : null;

  return (
    <div
      className="p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer group"
      onClick={() => {
        // Route based on entity type
        const routes = { page: '/pages', service: '/pages', faq: '/pages', booking: '/bookings', submission: '/leads' };
        const path = routes[result.type];
        if (path) window.open(`${path}`, '_blank');
      }}
    >
      <div className="flex items-start gap-3">
        <div className="text-2xl mt-0.5">{result.typeIcon || ENTITY_ICONS[result.type] || '📌'}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate"
              dangerouslySetInnerHTML={{ __html: result.highlightedTitle || result.title }} />
            {result.isFeatured && <span className="text-xs bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full">⭐ Featured</span>}
          </div>
          <p className="text-sm text-gray-500 mb-1">{result.description}</p>
          {result.snippet && (
            <p className="text-sm text-gray-600 leading-relaxed"
              dangerouslySetInnerHTML={{ __html: result.snippet }} />
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
              {result.typeLabel || ENTITY_LABELS[result.type] || result.type}
            </span>
            {result.tags?.map(t => (
              <span key={t} className="text-xs bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">{t}</span>
            ))}
            {relevancePct !== null && (
              <span className="text-xs text-gray-400 ml-auto" title="Relevance score">
                {relevancePct}% match
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Feedback buttons */}
      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-400">Was this helpful?</span>
        <button onClick={() => sendFeedback('helpful')} disabled={feedback}
          className={`text-xs px-2 py-1 rounded-lg transition ${feedback === 'helpful' ? 'bg-green-100 text-green-700' : 'hover:bg-gray-100 text-gray-500'}`}>
          👍 Yes
        </button>
        <button onClick={() => sendFeedback('not_helpful')} disabled={feedback}
          className={`text-xs px-2 py-1 rounded-lg transition ${feedback === 'not_helpful' ? 'bg-red-100 text-red-700' : 'hover:bg-gray-100 text-gray-500'}`}>
          👎 No
        </button>
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// 5. SearchFilters — Faceted filter panel
// ═══════════════════════════════════════════════════════════════

export function SearchFilters({ facets, activeFilters, onToggleFilter, onClearAll }) {
  const [localSearch, setLocalSearch] = useState('');
  const [showTags, setShowTags] = useState(false);

  if (!facets) return null;

  const sections = [];

  // Entity Types
  if (facets.entity_types && Object.keys(facets.entity_types).length > 0) {
    sections.push({
      key: 'entity_types',
      title: 'Entity Type',
      options: Object.entries(facets.entity_types).map(([value, info]) => ({
        value, label: `${info.icon} ${info.label}`, count: info.count
      }))
    });
  }

  // Categories
  if (facets.categories && Object.keys(facets.categories).length > 0) {
    sections.push({
      key: 'categories',
      title: 'Category',
      options: Object.entries(facets.categories).sort((a, b) => b[1] - a[1]).map(([value, count]) => ({
        value, label: value, count
      }))
    });
  }

  // Tags
  if (facets.tags && Object.keys(facets.tags).length > 0) {
    const filteredTags = Object.entries(facets.tags).filter(([t]) =>
      !localSearch || t.toLowerCase().includes(localSearch.toLowerCase())
    );
    sections.push({
      key: 'tags',
      title: `Tags (${Object.keys(facets.tags).length})`,
      options: filteredTags.sort((a, b) => b[1] - a[1]).map(([value, count]) => ({
        value, label: value, count
      }))
    });
  }

  const hasFilters = activeFilters.entity_types.length > 0 || activeFilters.categories.length > 0 || activeFilters.tags.length > 0;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900 text-sm">Filters</h3>
        {hasFilters && (
          <button onClick={onClearAll} className="text-xs text-red-600 hover:text-red-800">Clear all</button>
        )}
      </div>

      {sections.map(section => (
        <div key={section.key}>
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{section.title}</h4>
          {section.key === 'tags' && (
            <input
              type="text"
              value={localSearch}
              onChange={e => setLocalSearch(e.target.value)}
              placeholder="Filter tags..."
              className="w-full px-2 py-1 border border-gray-200 rounded text-xs mb-2 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          )}
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {section.options.map(opt => {
              const isChecked = activeFilters[section.key]?.includes(opt.value) || false;
              return (
                <label key={opt.value} className="flex items-center gap-2 py-1.5 px-2 rounded-lg hover:bg-gray-50 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => onToggleFilter(section.key, opt.value)}
                    className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="flex-1 truncate text-gray-700">{opt.label}</span>
                  <span className="text-xs text-gray-400">{opt.count}</span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// 6. SearchAnalytics — Admin search analytics dashboard
// ═══════════════════════════════════════════════════════════════

export function SearchAnalytics({ pageId }) {
  const [tab, setTab] = useState('popular');
  const [popular, setPopular] = useState([]);
  const [zeroResults, setZeroResults] = useState([]);
  const [ctr, setCtr] = useState(null);
  const [conversion, setConversion] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => {
    loadData();
  }, [tab, pageId, days]);

  async function loadData() {
    setLoading(true);
    try {
      const base = { page_id: pageId, days: days.toString() };
      const qs = new URLSearchParams(base);
      switch (tab) {
        case 'popular':
          const pData = await api(`/search/analytics/popular?${qs.toString()}`);
          setPopular(pData.popular || []);
          break;
        case 'zero-results':
          const zData = await api(`/search/analytics/zero-results?${qs.toString()}`);
          setZeroResults(zData.zeroResults || []);
          break;
        case 'ctr':
          const cData = await api(`/search/analytics/ctr?${qs.toString()}`);
          setCtr(cData);
          break;
        case 'conversion':
          const cvData = await api(`/search/analytics/conversion?${qs.toString()}`);
          setConversion(cvData);
          break;
      }
    } catch (e) {
      console.error('Analytics error:', e);
    }
    setLoading(false);
  }

  const tabs = [
    { key: 'popular', label: 'Top Queries' },
    { key: 'zero-results', label: 'Zero Results' },
    { key: 'ctr', label: 'Click Rate' },
    { key: 'conversion', label: 'Conversion' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <TabNav tabs={tabs} active={tab} onChange={setTab} />
        <select value={days} onChange={e => setDays(Number(e.target.value))}
          className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm bg-white">
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      {loading ? (
        <div className="py-12"><Spinner size="lg" /></div>
      ) : (
        <div>
          {tab === 'popular' && (
            <Card>
              <CardHeader title="Top Search Queries" subtitle={`Most searched terms in the last ${days} days`} />
              <CardBody>
                {popular.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">No search data yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-gray-100">
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">#</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Query</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Searches</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Unique Users</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Avg Results</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Zero-Result Rate</th>
                      </tr></thead>
                      <tbody className="divide-y divide-gray-50">
                        {popular.map((item, i) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="py-3 px-4 font-mono text-gray-400">{i + 1}</td>
                            <td className="py-3 px-4 font-medium">{item.query}</td>
                            <td className="py-3 px-4">{item.search_count}</td>
                            <td className="py-3 px-4 text-gray-500">{item.unique_searchers}</td>
                            <td className="py-3 px-4 text-gray-500">{(item.total_results / item.search_count).toFixed(1)}</td>
                            <td className="py-3 px-4">
                              <span className={`${item.zero_results / item.search_count > 0.3 ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
                                {Math.round((item.zero_results / item.search_count) * 100)}%
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {tab === 'zero-results' && (
            <Card>
              <CardHeader title="Zero-Result Queries" subtitle={`Queries with no results in the last ${days} days`} />
              <CardBody>
                {zeroResults.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-8">No zero-result queries. Great job!</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead><tr className="border-b border-gray-100">
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Query</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Occurrences</th>
                        <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Last Searched</th>
                      </tr></thead>
                      <tbody className="divide-y divide-gray-50">
                        {zeroResults.map((item, i) => (
                          <tr key={i} className="hover:bg-gray-50">
                            <td className="py-3 px-4 font-medium">{item.query}</td>
                            <td className="py-3 px-4">
                              <Badge color="red">{item.count}</Badge>
                            </td>
                            <td className="py-3 px-4 text-gray-500 text-xs">{new Date(item.last_searched).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {tab === 'ctr' && ctr && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard title="Total Searches" value={ctr.stats?.total_searches || 0} icon="search" color="indigo" />
                <StatCard title="Click-Through Rate" value={ctr.stats?.ctr || 0} unit="%" icon="chart" color="green" />
                <StatCard title="Avg Response" value={Math.round(ctr.stats?.avg_response_ms || 0)} unit="ms" icon="clock" color="blue" />
              </div>

              <Card>
                <CardHeader title="CTR by Entity Type" subtitle="Which result types get clicked most" />
                <CardBody>
                  {ctr.ctr_by_type?.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead><tr className="border-b border-gray-100">
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Type</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Total Clicks</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">CTR</th>
                          <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Bar</th>
                        </tr></thead>
                        <tbody className="divide-y divide-gray-50">
                          {ctr.ctr_by_type.map((row, i) => (
                            <tr key={i}>
                              <td className="py-3 px-4">{ENTITY_ICONS[row.entity_type]} {row.entity_type}</td>
                              <td className="py-3 px-4">{row.clicks}</td>
                              <td className="py-3 px-4 font-medium">{row.ctr_pct}%</td>
                              <td className="py-3 px-4 w-1/3">
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${row.ctr_pct}%` }} />
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400 text-center py-8">Not enough data yet.</p>
                  )}
                </CardBody>
              </Card>
            </div>
          )}

          {tab === 'conversion' && conversion && (
            <Card>
              <CardHeader title="Search-to-Booking Conversion" subtitle="How many searches lead to bookings" />
              <CardBody>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <StatCard title="Search Sessions" value={conversion.total_search_sessions} icon="search" color="indigo" />
                  <StatCard title="Converted" value={conversion.converted_sessions} icon="check" color="green" />
                  <StatCard title="Conversion Rate" value={conversion.conversion_rate} unit="%" icon="chart" color="yellow" />
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// 7. SearchPage — Standalone search page route component
// ═══════════════════════════════════════════════════════════════

export function SearchPage({ pageId }) {
  return <SearchResults pageId={pageId} />;
}


// ═══════════════════════════════════════════════════════════════
// 8. SearchIndexManager — Admin: manage index & synonyms
// ═══════════════════════════════════════════════════════════════

export function SearchIndexManager({ pageId }) {
  const [synonyms, setSynonyms] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [newSyn, setNewSyn] = useState({ term: '', synonyms: '' });
  const [rebuildStatus, setRebuildStatus] = useState('');

  useEffect(() => { loadSynonyms(); }, [pageId]);

  async function loadSynonyms() {
    const params = new URLSearchParams({ page_id: pageId || '' });
    const data = await api(`/search/synonyms?${params.toString()}`);
    setSynonyms(data.synonyms || []);
  }

  async function addSynonym() {
    if (!newSyn.term || !newSyn.synonyms) return;
    const synList = newSyn.synonyms.split(',').map(s => s.trim()).filter(Boolean);
    await api('/search/synonyms', {
      method: 'POST',
      body: JSON.stringify({ page_id: pageId || '', term: newSyn.term.toLowerCase(), synonyms: synList })
    });
    setNewSyn({ term: '', synonyms: '' });
    setShowForm(false);
    loadSynonyms();
  }

  async function deleteSynonym(id) {
    await api(`/search/synonyms/${id}`, { method: 'DELETE' });
    loadSynonyms();
  }

  async function rebuildIndex() {
    setRebuildStatus('Rebuilding...');
    try {
      const params = new URLSearchParams({ pageId });
      const data = await api(`/search/rebuild/${pageId}?${params.toString()}`, { method: 'POST' });
      setRebuildStatus(`Done! Indexed successfully.`);
      setTimeout(() => setRebuildStatus(''), 3000);
    } catch (e) {
      setRebuildStatus('Error: ' + e.error);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title="Search Index Management" subtitle="Rebuild the search index and manage synonyms"
          action={
            <button onClick={rebuildIndex} className="btn btn-primary btn-sm">
              🔄 Rebuild Index
            </button>
          }
        />
        <CardBody>
          {rebuildStatus && (
            <div className={`mb-4 p-3 rounded-lg text-sm ${rebuildStatus.startsWith('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
              {rebuildStatus}
            </div>
          )}
          <p className="text-sm text-gray-500">
            Rebuilding the search index will re-crawl all pages, services, FAQs, bookings, and submissions
            and update the full-text search index. This is useful after bulk changes or if search results seem stale.
          </p>
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Search Synonyms" subtitle="Map terms to synonyms for better search results"
          action={
            <button onClick={() => setShowForm(!showForm)} className="btn btn-primary btn-sm">
              + Add Synonym
            </button>
          }
        />
        <CardBody>
          {showForm && (
            <div className="mb-4 p-4 bg-gray-50 rounded-lg space-y-3">
              <Input label="Term" value={newSyn.term} onChange={e => setNewSyn({ ...newSyn, term: e.target.value })}
                placeholder="e.g., consultation" />
              <Input label="Synonyms (comma-separated)" value={newSyn.synonyms}
                onChange={e => setNewSyn({ ...newSyn, synonyms: e.target.value })}
                placeholder="e.g., meeting, call, session, appointment" />
              <div className="flex gap-2">
                <button onClick={addSynonym} className="btn btn-primary btn-sm">Save</button>
                <button onClick={() => setShowForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
              </div>
            </div>
          )}

          {synonyms.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No synonyms configured yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Term</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Synonyms</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Active</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr></thead>
                <tbody className="divide-y divide-gray-50">
                  {synonyms.map(s => (
                    <tr key={s.id}>
                      <td className="py-3 px-4 font-medium">{s.term}</td>
                      <td className="py-3 px-4">
                        {JSON.parse(s.synonyms || '[]').map((syn, i) => (
                          <span key={i} className="inline-block bg-indigo-50 text-indigo-700 text-xs px-2 py-0.5 rounded-full mr-1 mb-1">{syn}</span>
                        ))}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${s.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                          {s.active ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button onClick={() => deleteSynonym(s.id)} className="text-red-600 hover:text-red-800 text-xs">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader title="Indexed Entities" subtitle="How many entities are in the search index" />
        <CardBody>
          <EntityCounts pageId={pageId} />
        </CardBody>
      </Card>
    </div>
  );
}

function EntityCounts({ pageId }) {
  const [counts, setCounts] = useState({});
  useEffect(() => {
    const params = new URLSearchParams({ page_id: pageId || '' });
    api(`/search/filters?${params.toString()}`).then(data => {
      const c = {};
      if (data.entity_types) {
        Object.entries(data.entity_types).forEach(([type, info]) => {
          c[type] = info.count;
        });
      }
      setCounts(c);
    }).catch(() => {});
  }, [pageId]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <div className="text-2xl font-bold text-gray-900 mb-4">{total} indexed entities</div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {ENTITY_ORDER.filter(et => counts[et]).map(et => (
          <div key={et} className="p-3 bg-gray-50 rounded-lg text-center">
            <div className="text-2xl">{ENTITY_ICONS[et]}</div>
            <div className="text-lg font-bold text-gray-900">{counts[et]}</div>
            <div className="text-xs text-gray-500">{ENTITY_LABELS[et]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}


// ═══════════════════════════════════════════════════════════════
// Re-export shared primitives used above
// ═══════════════════════════════════════════════════════════════

// These are duplicates from components-admin.jsx to keep this file standalone.
// In a real project, extract them to a shared `ui-primitives.jsx`.

function Card({ children, className = '', style }) {
  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`} style={style}>{children}</div>
  );
}
function CardHeader({ title, subtitle, action }) {
  return (
    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
function CardBody({ children, className = '' }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}
function Badge({ children, color = 'gray' }) {
  const colors = {
    green: 'bg-green-100 text-green-800', red: 'bg-red-100 text-red-800',
    yellow: 'bg-yellow-100 text-yellow-800', blue: 'bg-blue-100 text-blue-800',
    gray: 'bg-gray-100 text-gray-800', purple: 'bg-purple-100 text-purple-800',
    orange: 'bg-orange-100 text-orange-800'
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[color] || colors.gray}`}>
      {children}
    </span>
  );
}
function Button({ children, onClick, variant = 'primary', size = 'md', disabled, title, className = '' }) {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50'
  };
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };
  return (
    <button onClick={onClick} disabled={disabled} title={title}
      className={`${variants[variant]} ${sizes[size]} rounded-lg font-medium transition-colors disabled:cursor-not-allowed ${className}`}>
      {children}
    </button>
  );
}
function TabNav({ tabs, active, onChange }) {
  return (
    <div className="border-b border-gray-200">
      <nav className="flex gap-1 -mb-px overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => onChange(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              active === tab.key ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}>
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
function Input({ label, value, onChange, placeholder, type = 'text', error, required, className = '' }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}{required && <span className="text-red-500 ml-1">*</span>}</label>}
      <input type={type} value={value || ''} onChange={onChange} placeholder={placeholder}
        className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${error ? 'border-red-500' : 'border-gray-300'}`} />
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}
function Spinner({ size = 24 }) {
  return (
    <div className="flex justify-center">
      <svg className="animate-spin text-indigo-600" width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  );
}
function EmptyState({ icon, title, description, children }) {
  return (
    <div className="text-center py-12">
      {icon && <div className="text-gray-300 mb-3 text-4xl">{icon}</div>}
      <h4 className="text-sm font-medium text-gray-600">{title}</h4>
      {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
      {children}
    </div>
  );
}
function StatCard({ title, value, unit, change, changeLabel, icon, color = 'indigo' }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600', green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600', yellow: 'bg-yellow-50 text-yellow-600', blue: 'bg-blue-50 text-blue-600'
  };
  return (
    <Card>
      <CardBody>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">{title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {typeof value === 'number' ? value.toLocaleString() : value}
              {unit && <span className="text-sm text-gray-500 ml-1">{unit}</span>}
            </p>
            {change !== undefined && (
              <p className={`text-xs mt-1 ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {change >= 0 ? '+' : ''}{change} {changeLabel || ''}
              </p>
            )}
          </div>
          {icon && (
            <div className={`p-3 rounded-lg ${colors[color] || colors.indigo}`}>
              <span className="text-2xl">{icon}</span>
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
