/**
 * Blog CMS Enhanced — Full-featured blog management
 * Features: Rich text editor, categories, tags, authors, comments,
 *           SEO editor, media library, import/export, scheduled
 *           publishing, draft/publish workflow, revision history,
 *           social sharing, RSS feed, related posts, reading time
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';

const API = '/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
  return r.json();
};

const VIEWS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'posts', label: 'Posts', icon: '📝' },
  { id: 'editor', label: 'Editor', icon: '✏️' },
  { id: 'categories', label: 'Categories', icon: '📁' },
  { id: 'tags', label: 'Tags', icon: '🏷️' },
  { id: 'authors', label: 'Authors', icon: '👤' },
  { id: 'comments', label: 'Comments', icon: '💬' },
  { id: 'media', label: 'Media Library', icon: '🖼️' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
  { id: 'import', label: 'Import/Export', icon: '📦' },
];

export default function BlogEnhanced() {
  const [view, setView] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [editId, setEditId] = useState(null);

  const loadStats = async () => {
    try { setStats(await api(`${API}/blog/stats`)); } catch (e) { console.error(e); }
  };
  const loadPosts = async (params = {}) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams(params);
      const result = await api(`${API}/blog/posts?${qs}`);
      setPosts(result.posts || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    if (view === 'dashboard') loadStats();
    if (view === 'posts') loadPosts();
  }, [view]);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">📝 Blog CMS Enhanced</h2>
        <button onClick={() => { setEditId(null); setView('editor'); }} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ New Post</button>
      </div>
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg overflow-x-auto">
        {VIEWS.map(v => (
          <button key={v.id} onClick={() => setView(v.id)} className={`px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${view === v.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
            {v.icon} {v.label}
          </button>
        ))}
      </div>
      {view === 'dashboard' && <BlogDashboard stats={stats} onRefresh={loadStats} onNewPost={() => { setEditId(null); setView('editor'); }} />}
      {view === 'posts' && <PostsList posts={posts} loading={loading} onEdit={(id) => { setEditId(id); setView('editor'); }} onRefresh={() => loadPosts()} />}
      {view === 'editor' && <PostEditor postId={editId} onDone={() => { setView('posts'); setEditId(null); }} onBack={() => { setView('posts'); setEditId(null); }} />}
      {view === 'categories' && <CategoriesManager />}
      {view === 'tags' && <TagsManager />}
      {view === 'authors' && <AuthorsManager />}
      {view === 'comments' && <CommentsManager />}
      {view === 'media' && <MediaManager />}
      {view === 'settings' && <BlogSettings />}
      {view === 'import' && <ImportExport onDone={() => setView('dashboard')} />}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════════════════════════

function BlogDashboard({ stats, onRefresh, onNewPost }) {
  if (!stats) return <div className="text-center py-8 text-gray-400">Loading...</div>;
  const cards = [
    { label: 'Total Posts', value: stats.total, icon: '📝', color: 'bg-blue-500' },
    { label: 'Published', value: stats.published, icon: '✅', color: 'bg-green-500' },
    { label: 'Drafts', value: stats.drafts, icon: '📄', color: 'bg-amber-500' },
    { label: 'Comments', value: stats.totalComments, icon: '💬', color: 'bg-purple-500', sub: `${stats.pendingComments} pending` },
    { label: 'Categories', value: stats.totalCategories, icon: '📁', color: 'bg-cyan-500' },
    { label: 'Authors', value: stats.totalAuthors, icon: '👤', color: 'bg-pink-500' },
    { label: 'Total Views', value: stats.totalViews.toLocaleString(), icon: '👁️', color: 'bg-indigo-500' },
    { label: 'Featured', value: stats.featured, icon: '⭐', color: 'bg-amber-600' },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {cards.map(c => (
          <div key={c.label} className={`${c.color} text-white rounded-lg p-4 shadow-lg`}>
            <div className="text-2xl mb-1">{c.icon}</div>
            <div className="text-2xl font-bold">{c.value}</div>
            <div className="text-sm opacity-80">{c.label}</div>
            {c.sub && <div className="text-xs opacity-60">{c.sub}</div>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Recent Posts</h3>
          <div className="space-y-3">
            {(stats.recentPosts || []).map(p => (
              <div key={p.id} className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium text-sm">{p.title}</p>
                  <p className="text-xs text-gray-400">{new Date(p.created_at).toLocaleDateString()}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-xs ${p.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{p.status}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Popular Posts</h3>
          <div className="space-y-3">
            {(stats.popularPosts || []).map(p => (
              <div key={p.id} className="flex items-center justify-between border-b pb-2">
                <span className="text-sm">{p.title}</span>
                <span className="text-sm text-gray-500">{p.views.toLocaleString()} views</span>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Recent Comments</h3>
          <div className="space-y-3">
            {(stats.recentComments || []).map(c => (
              <div key={c.id} className="border-b pb-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">{c.author_name}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${c.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{c.status}</span>
                </div>
                <p className="text-xs text-gray-400">{c.post_title}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Posts by Month</h3>
          <div className="flex items-end gap-1 h-24">
            {(stats.byMonth || []).map(m => (
              <div key={m.month} className="flex-1 flex flex-col items-center gap-0.5">
                <span className="text-[10px] text-gray-600">{m.posts}</span>
                <div className="w-full bg-indigo-500 rounded-t" style={{ height: `${(m.posts / Math.max(...(stats.byMonth || []).map(x => x.posts), 1)) * 100}%`, minHeight: '2px' }}></div>
                <span className="text-[9px] text-gray-400">{m.month}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  POSTS LIST
// ══════════════════════════════════════════════════════════════

function PostsList({ posts, loading, onEdit, onRefresh }) {
  const [filter, setFilter] = useState({ status: '', search: '' });

  const del = async (id) => {
    if (!confirm('Delete this post? This cannot be undone.')) return;
    await api(`${API}/blog/posts/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const toggleStatus = async (post) => {
    const newStatus = post.status === 'published' ? 'draft' : 'published';
    await api(`${API}/blog/posts/${post.id}`, { method: 'PUT', body: JSON.stringify({ ...post, status: newStatus }), headers: { 'Content-Type': 'application/json' } });
    onRefresh();
  };

  const filtered = posts.filter(p => {
    if (filter.status && p.status !== filter.status) return false;
    if (filter.search && !p.title.toLowerCase().includes(filter.search.toLowerCase()) && !p.excerpt?.toLowerCase().includes(filter.search.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <select className="border rounded px-3 py-1.5 text-sm" value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})}>
          <option value="">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <input className="border rounded px-3 py-1.5 text-sm flex-1 min-w-[200px]" placeholder="Search posts..." value={filter.search} onChange={e => setFilter({...filter, search: e.target.value})} />
        <button onClick={onRefresh} className="bg-gray-200 px-3 py-1.5 rounded text-sm hover:bg-gray-300">Refresh</button>
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-2">Title</th>
              <th className="text-left px-4 py-2">Status</th>
              <th className="text-left px-4 py-2">Author</th>
              <th className="text-left px-4 py-2">Category</th>
              <th className="text-left px-4 py-2">Views</th>
              <th className="text-left px-4 py-2">Date</th>
              <th className="text-left px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">Loading...</td></tr>
            ) : filtered.map(p => (
              <tr key={p.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-2">
                  <div className="font-medium">{p.title}</div>
                  {p.is_featured && <span className="text-xs text-amber-500">⭐ Featured</span>}
                </td>
                <td className="px-4 py-2"><span className={`px-2 py-0.5 rounded text-xs ${p.status === 'published' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{p.status}</span></td>
                <td className="px-4 py-2">{p.author_name || '-'}</td>
                <td className="px-4 py-2">{p.category_name || '-'}</td>
                <td className="px-4 py-2">{p.views.toLocaleString()}</td>
                <td className="px-4 py-2 text-xs">{new Date(p.published_at || p.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-2 flex gap-1">
                  <button onClick={() => toggleStatus(p)} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">{p.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                  <button onClick={() => onEdit(p.id)} className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200">Edit</button>
                  <button onClick={() => del(p.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200">Delete</button>
                </td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && <tr><td colSpan={7} className="text-center py-8 text-gray-400">No posts found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  POST EDITOR (the big one)
// ══════════════════════════════════════════════════════════════

function PostEditor({ postId, onDone, onBack }) {
  const [post, setPost] = useState({ title: '', slug: '', excerpt: '', content: '', content_html: '', featured_image: '', status: 'draft', post_type: 'post', author_id: '', category_id: '', tags: [], seo_title: '', seo_description: '', seo_keywords: '', og_image: '', allow_comments: true, is_featured: false, is_pinned: false, publish_at: '' });
  const [seo, setSeo] = useState({ meta_title: '', meta_description: '', meta_keywords: '', canonical_url: '', robots: 'index,follow', schema_markup: '', og_title: '', og_description: '', og_image: '', twitter_card: 'summary_large_image' });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('content');
  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [revisions, setRevisions] = useState([]);
  const [savedSlug, setSavedSlug] = useState('');
  const editorRef = useRef(null);

  useEffect(() => {
    Promise.all([
      api(`${API}/blog/categories`),
      api(`${API}/blog/authors`),
    ]).then(([cats, auths]) => { setCategories(cats || []); setAuthors(auths || []); });
  }, []);

  useEffect(() => {
    if (postId) {
      api(`${API}/blog/posts/${postId}`).then(p => {
        setPost({ ...p, tags: JSON.parse(p.tags || '[]') });
        setSavedSlug(p.slug);
      }).catch(() => {});
      api(`${API}/blog/posts/${postId}/seo`).then(s => setSeo(s)).catch(() => {});
    }
  }, [postId]);

  const editorHtml = post.content_html || post.content || '';
  const editorText = post.content;

  const generateSlug = () => post.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80);

  const save = async (newStatus) => {
    setSaving(true);
    try {
      const payload = { ...post, slug: post.slug || generateSlug(), status: newStatus || post.status, tags: post.tags };
      let result;
      if (postId) {
        result = await api(`${API}/blog/posts/${postId}`, { method: 'PUT', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
      } else {
        result = await api(`${API}/blog/posts`, { method: 'POST', body: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
        setSavedSlug(post.slug || generateSlug());
      }
      // Save SEO
      const seoPayload = { ...seo, post_id: result.id };
      await api(`${API}/blog/posts/${result.id}/seo`, { method: 'PUT', body: JSON.stringify(seoPayload), headers: { 'Content-Type': 'application/json' } });
      onDone();
    } catch (e) { console.error(e); alert('Error saving: ' + e.message); }
    setSaving(false);
  };

  const handleInsertMedia = (url) => {
    const html = post.content_html ? post.content_html : '';
    setPost({ ...post, content_html: html + (html ? '\n' : '') + url });
  };

  const TABS = [
    { id: 'content', label: 'Content' },
    { id: 'seo', label: 'SEO' },
    { id: 'publish', label: 'Publish' },
    { id: 'revisions', label: 'Revisions' },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-700 text-sm">← Back</button>
        <input className="flex-1 text-2xl font-bold border-b px-2 py-1 focus:outline-none focus:border-indigo-500" placeholder="Post Title" value={post.title} onChange={e => setPost({...post, title: e.target.value})} />
      </div>

      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)} className={`px-3 py-2 rounded-md text-sm font-medium ${activeTab === t.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600'}`}>{t.label}</button>
        ))}
      </div>

      {activeTab === 'content' && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="border-b bg-gray-50 px-4 py-2 flex items-center gap-2 flex-wrap">
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<h1>Heading 1</h1>'})} className="text-xs bg-gray-200 px-2 py-1 rounded font-bold">H1</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<h2>Heading 2</h2>'})} className="text-xs bg-gray-200 px-2 py-1 rounded font-bold text-sm">H2</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<h3>Heading 3</h3>'})} className="text-xs bg-gray-200 px-2 py-1 rounded font-bold text-xs">H3</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<p>Paragraph text here.</p>'})} className="text-xs bg-gray-200 px-2 py-1 rounded">P</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<ul><li>Item</li></ul>'})} className="text-xs bg-gray-200 px-2 py-1 rounded">• List</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<blockquote>Quote</blockquote>'})} className="text-xs bg-gray-200 px-2 py-1 rounded">" Quote</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<strong>Bold</strong>'})} className="text-xs bg-gray-200 px-2 py-1 rounded font-bold">B</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<em>Italic</em>'})} className="text-xs bg-gray-200 px-2 py-1 rounded italic">I</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<a href="#">Link</a>'})} className="text-xs bg-gray-200 px-2 py-1 rounded">🔗</button>
              <button type="button" onClick={() => setPost({...post, content_html: (post.content_html || '') + '<pre><code>code here</code></pre>'})} className="text-xs bg-gray-200 px-2 py-1 rounded font-mono">{'</>'}</button>
              <button type="button" onClick={() => {
                const url = prompt('Image URL:');
                if (url) setPost({...post, content_html: (post.content_html || '') + `<img src="${url}" alt="" style="max-width:100%"/>`});
              }} className="text-xs bg-gray-200 px-2 py-1 rounded">🖼️</button>
              <button type="button" onClick={() => {
                const url = prompt('YouTube/Vimeo URL:');
                if (url) setPost({...post, content_html: (post.content_html || '') + `<div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden"><iframe src="${url}" style="position:absolute;top:0;left:0;width:100%;height:100%" frameborder="0" allowfullscreen></iframe></div>`});
              }} className="text-xs bg-gray-200 px-2 py-1 rounded">▶</button>
              <button type="button" onClick={() => {
                const url = prompt('Table URL (leave empty for blank):');
                setPost({...post, content_html: (post.content_html || '') + `<table style="width:100%;border-collapse:collapse"><thead><tr><th style="border:1px solid #ccc;padding:8px">Header</th></tr></thead><tbody><tr><td style="border:1px solid #ccc;padding:8px">Data</td></tr></tbody></table>`});
              }} className="text-xs bg-gray-200 px-2 py-1 rounded">▦</button>
            </div>
            <textarea
              ref={editorRef}
              className="w-full p-4 font-mono text-sm min-h-[300px] focus:outline-none"
              placeholder="Write your post content here (HTML supported)..."
              value={post.content_html || post.content || ''}
              onChange={e => setPost({...post, content_html: e.target.value, content: e.target.value})}
            />
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <h4 className="font-medium text-sm mb-2">Excerpt</h4>
            <textarea className="w-full border rounded px-3 py-2 text-sm" rows={2} placeholder="Short summary for listings..." value={post.excerpt} onChange={e => setPost({...post, excerpt: e.target.value})}></textarea>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white rounded-lg shadow p-4">
              <h4 className="font-medium text-sm mb-2">Categories & Tags</h4>
              <select className="border rounded px-3 py-2 text-sm w-full mb-2" value={post.category_id} onChange={e => setPost({...post, category_id: e.target.value})}>
                <option value="">No Category</option>
                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input className="border rounded px-3 py-2 text-sm w-full" placeholder="Tags (comma-separated)" value={post.tags.join(', ')} onChange={e => setPost({...post, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)})} />
            </div>
            <div className="bg-white rounded-lg shadow p-4">
              <h4 className="font-medium text-sm mb-2">Author & Type</h4>
              <select className="border rounded px-3 py-2 text-sm w-full mb-2" value={post.author_id} onChange={e => setPost({...post, author_id: e.target.value})}>
                <option value="">Select Author</option>
                {authors.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <select className="border rounded px-3 py-2 text-sm w-full" value={post.post_type} onChange={e => setPost({...post, post_type: e.target.value})}>
                <option value="post">Post</option>
                <option value="page">Page</option>
                <option value="story">Story</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-4">
            <h4 className="font-medium text-sm mb-2">Featured Image</h4>
            <input className="border rounded px-3 py-2 text-sm w-full" placeholder="Image URL" value={post.featured_image} onChange={e => setPost({...post, featured_image: e.target.value})} />
            {post.featured_image && <img src={post.featured_image} alt="" className="mt-2 max-h-32 rounded" />}
          </div>
        </div>
      )}

      {activeTab === 'seo' && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <h4 className="font-semibold mb-4">Search Engine Optimization</h4>
            <div className="space-y-3">
              <input className="border rounded px-3 py-2 w-full text-sm" placeholder="SEO Title" value={seo.meta_title} onChange={e => setSeo({...seo, meta_title: e.target.value})} maxLength={60} />
              <textarea className="border rounded px-3 py-2 w-full text-sm" rows={2} placeholder="Meta Description" value={seo.meta_description} onChange={e => setSeo({...seo, meta_description: e.target.value})} maxLength={160} />
              <input className="border rounded px-3 py-2 w-full text-sm" placeholder="Meta Keywords (comma-separated)" value={seo.meta_keywords} onChange={e => setSeo({...seo, meta_keywords: e.target.value})} />
              <input className="border rounded px-3 py-2 w-full text-sm" placeholder="Canonical URL" value={seo.canonical_url} onChange={e => setSeo({...seo, canonical_url: e.target.value})} />
              <select className="border rounded px-3 py-2 text-sm w-full" value={seo.robots} onChange={e => setSeo({...seo, robots: e.target.value})}>
                <option value="index,follow">Index, Follow</option>
                <option value="noindex,follow">No Index, Follow</option>
                <option value="index,nofollow">Index, No Follow</option>
                <option value="noindex,nofollow">No Index, No Follow</option>
              </select>
              <textarea className="border rounded px-3 py-2 w-full text-sm font-mono" rows={3} placeholder="Schema.org JSON-LD markup" value={seo.schema_markup} onChange={e => setSeo({...seo, schema_markup: e.target.value})}></textarea>
            </div>
          </div>
          <div className="bg-white rounded-lg shadow p-6">
            <h4 className="font-semibold mb-4">Open Graph / Social</h4>
            <div className="space-y-3">
              <input className="border rounded px-3 py-2 w-full text-sm" placeholder="OG Title" value={seo.og_title} onChange={e => setSeo({...seo, og_title: e.target.value})} />
              <input className="border rounded px-3 py-2 w-full text-sm" placeholder="OG Description" value={seo.og_description} onChange={e => setSeo({...seo, og_description: e.target.value})} />
              <input className="border rounded px-3 py-2 w-full text-sm" placeholder="OG Image URL" value={seo.og_image} onChange={e => setSeo({...seo, og_image: e.target.value})} />
              <select className="border rounded px-3 py-2 text-sm w-full" value={seo.twitter_card} onChange={e => setSeo({...seo, twitter_card: e.target.value})}>
                <option value="summary">Summary</option>
                <option value="summary_large_image">Large Image</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'publish' && (
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow p-6">
            <h4 className="font-semibold mb-4">Publishing</h4>
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">URL Slug</label>
                <div className="flex gap-2">
                  <input className="border rounded px-3 py-2 text-sm flex-1" value={post.slug} onChange={e => setPost({...post, slug: e.target.value})} />
                  <button type="button" onClick={() => { const s = generateSlug(); setPost({...post, slug: s }); }} className="bg-gray-200 px-3 py-2 rounded text-sm">Generate</button>
                </div>
              </div>
              <select className="border rounded px-3 py-2 text-sm w-full" value={post.status} onChange={e => setPost({...post, status: e.target.value})}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </select>
              <input className="border rounded px-3 py-2 text-sm w-full" type="datetime-local" value={post.publish_at} onChange={e => setPost({...post, publish_at: e.target.value})} />
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={post.is_featured} onChange={e => setPost({...post, is_featured: e.target.checked})} /> Featured Post</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={post.is_pinned} onChange={e => setPost({...post, is_pinned: e.target.checked})} /> Pin to Top</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={post.allow_comments} onChange={e => setPost({...post, allow_comments: e.target.checked})} /> Allow Comments</label>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'revisions' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold mb-4">Revision History</h4>
          {revisions.length === 0 ? <p className="text-gray-400">No revisions yet. Save the post to create one.</p> : (
            <div className="space-y-2">
              {revisions.map(r => (
                <div key={r.id} className="border-b pb-2">
                  <span className="text-sm font-medium">{r.change_summary || 'Auto-saved'}</span>
                  <span className="text-xs text-gray-400 ml-2">{new Date(r.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 mt-4">
        <button onClick={() => save('draft')} disabled={saving} className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700">{saving ? 'Saving...' : 'Save Draft'}</button>
        <button onClick={() => save('published')} disabled={saving} className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">Publish</button>
        <button onClick={onBack} className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400">Cancel</button>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  CATEGORIES
// ══════════════════════════════════════════════════════════════

function CategoriesManager() {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', slug: '', description: '', color: '#3b82f6', parent_id: '', sort_order: 0 });

  const refresh = async () => { setItems(await api(`${API}/blog/categories`)); };
  useEffect(() => { refresh(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (form.id) {
      await api(`${API}/blog/categories/${form.id}`, { method: 'PUT', body: JSON.stringify(form), headers: { 'Content-Type': 'application/json' } });
    } else {
      await api(`${API}/blog/categories`, { method: 'POST', body: JSON.stringify(form), headers: { 'Content-Type': 'application/json' } });
    }
    setShow(false); setForm({ name: '', slug: '', description: '', color: '#3b82f6', parent_id: '', sort_order: 0 }); refresh();
  };

  const del = async (id) => { if (confirm('Delete?')) { await api(`${API}/blog/categories/${id}`, { method: 'DELETE' }); refresh(); } };
  const edit = (c) => { setForm(c); setShow(true); };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Categories</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ New Category</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <input className="border rounded px-3 py-2" placeholder="Slug" value={form.slug} onChange={e => setForm({...form, slug: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="Description" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
          <input className="border rounded px-3 py-2" type="color" value={form.color} onChange={e => setForm({...form, color: e.target.value})} />
          <input className="border rounded px-3 py-2" type="number" placeholder="Sort Order" value={form.sort_order} onChange={e => setForm({...form, sort_order: parseInt(e.target.value)})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Save</button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {items.map(c => (
          <span key={c.id} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-white" style={{ backgroundColor: c.color }}>
            {c.name}
            <button onClick={() => edit(c)} className="hover:text-blue-200 text-xs">✎</button>
            <button onClick={() => del(c.id)} className="hover:text-red-200 text-xs">✕</button>
          </span>
        ))}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  TAGS
// ══════════════════════════════════════════════════════════════

function TagsManager() {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', color: '#6b7280' });

  const refresh = async () => { setItems(await api(`${API}/blog/tags`)); };
  useEffect(() => { refresh(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await api(`${API}/blog/tags`, { method: 'POST', body: JSON.stringify(form), headers: { 'Content-Type': 'application/json' } });
    setShow(false); setForm({ name: '', color: '#6b7280' }); refresh();
  };

  const del = async (id) => { if (confirm('Delete?')) { await api(`${API}/blog/tags/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Tags</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ New Tag</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Tag Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <input className="border rounded px-3 py-2" type="color" value={form.color} onChange={e => setForm({...form, color: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-2">Save Tag</button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {items.map(t => (
          <span key={t.id} className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 rounded-full px-3 py-1 text-sm">
            {t.name} ({t.post_count})
            <button onClick={() => del(t.id)} className="text-red-400 hover:text-red-600">✕</button>
          </span>
        ))}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  AUTHORS
// ══════════════════════════════════════════════════════════════

function AuthorsManager() {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', avatar: '', email: '', website: '', social_links: {}, role: 'author' });

  const refresh = async () => { setItems(await api(`${API}/blog/authors`)); };
  useEffect(() => { refresh(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    await api(`${API}/blog/authors`, { method: 'POST', body: JSON.stringify(form), headers: { 'Content-Type': 'application/json' } });
    setShow(false); setForm({ name: '', bio: '', avatar: '', email: '', website: '', social_links: {}, role: 'author' }); refresh();
  };

  const del = async (id) => { if (confirm('Delete?')) { await api(`${API}/blog/authors/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Authors</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ New Author</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <input className="border rounded px-3 py-2" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          <textarea className="border rounded px-3 py-2 col-span-2" rows={2} placeholder="Bio" value={form.bio} onChange={e => setForm({...form, bio: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="Avatar URL" value={form.avatar} onChange={e => setForm({...form, avatar: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="Website" value={form.website} onChange={e => setForm({...form, website: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-2">Save Author</button>
        </form>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(a => (
          <div key={a.id} className="bg-white rounded-lg shadow p-4 flex items-start gap-3">
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center text-xl">{a.avatar ? <img src={a.avatar} alt="" className="w-full h-full rounded-full object-cover" /> : a.name.charAt(0)}</div>
            <div className="flex-1">
              <h4 className="font-medium">{a.name}</h4>
              <p className="text-xs text-gray-500">{a.role} · {a.post_count} posts</p>
              <p className="text-xs text-gray-400 mt-1">{a.bio?.substring(0, 100)}</p>
            </div>
            <button onClick={() => del(a.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  COMMENTS
// ══════════════════════════════════════════════════════════════

function CommentsManager() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState({ status: '' });

  const refresh = async () => {
    const params = new URLSearchParams(filter);
    setItems(await api(`${API}/blog/comments?${params}`));
  };
  useEffect(() => { refresh(); }, []);

  const update = async (id, status) => {
    await api(`${API}/blog/comments/${id}`, { method: 'PUT', body: JSON.stringify({ status }), headers: { 'Content-Type': 'application/json' } });
    refresh();
  };

  const bulkApprove = async () => {
    const ids = items.filter(c => c.status === 'pending').map(c => c.id);
    if (ids.length === 0) return;
    await api(`${API}/blog/comments/bulk-approve`, { method: 'POST', body: JSON.stringify({ comment_ids: ids }), headers: { 'Content-Type': 'application/json' } });
    refresh();
  };

  const reply = async (id) => {
    const content = prompt('Reply:');
    if (!content) return;
    await api(`${API}/blog/comments/${id}/reply`, { method: 'PUT', body: JSON.stringify({ content }), headers: { 'Content-Type': 'application/json' } });
    refresh();
  };

  const del = async (id) => { if (confirm('Delete?')) { await api(`${API}/blog/comments/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <select className="border rounded px-3 py-1.5 text-sm" value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})}>
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="spam">Spam</option>
        </select>
        <button onClick={refresh} className="bg-gray-200 px-3 py-1.5 rounded text-sm">Refresh</button>
        <button onClick={bulkApprove} className="bg-green-100 text-green-700 px-3 py-1.5 rounded text-sm">Approve All Pending</button>
      </div>
      <div className="space-y-3">
        {items.map(c => (
          <div key={c.id} className="bg-white rounded-lg shadow p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm">{c.author_name}</span>
                  <span className="text-xs text-gray-400">on {c.post_title || c.post_id}</span>
                  <span className={`px-2 py-0.5 rounded text-xs ${c.status === 'approved' ? 'bg-green-100 text-green-700' : c.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{c.status}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{c.content}</p>
                <span className="text-xs text-gray-400">{new Date(c.created_at).toLocaleString()}</span>
              </div>
              <div className="flex gap-1">
                {c.status !== 'approved' && <button onClick={() => update(c.id, 'approved')} className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Approve</button>}
                <button onClick={() => reply(c.id)} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">Reply</button>
                <button onClick={() => del(c.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Delete</button>
              </div>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-gray-400 text-center py-8">No comments found.</p>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  MEDIA LIBRARY
// ══════════════════════════════════════════════════════════════

function MediaManager() {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [filter, setFilter] = useState({});

  const refresh = async () => {
    const params = new URLSearchParams(filter);
    setItems(await api(`${API}/blog/media?${params}`));
  };
  useEffect(() => { refresh(); }, []);

  const upload = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('file', e.target.querySelector('input[type=file]').files[0]);
    const res = await fetch(`${API}/blog/media`, { method: 'POST', headers: { Authorization: `Bearer ${token()}` }, body: formData });
    if (res.ok) { setShow(false); refresh(); }
  };

  const del = async (id) => { if (confirm('Delete?')) { await api(`${API}/blog/media/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Media Library</h3>
        <div className="flex gap-2">
          <input className="border rounded px-3 py-1.5 text-sm" placeholder="Search..." onChange={e => setFilter({ search: e.target.value })} />
          <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Upload</button>
        </div>
      </div>
      {show && (
        <form onSubmit={upload} className="bg-white rounded-lg shadow p-6 mb-6 space-y-3">
          <input type="file" className="border rounded px-3 py-2 w-full" accept="image/*,video/*,audio/*,.pdf" required />
          <input className="border rounded px-3 py-2 w-full" placeholder="Alt text" />
          <input className="border rounded px-3 py-2 w-full" placeholder="Caption" />
          <input className="border rounded px-3 py-2 w-full" placeholder="Category" />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Upload</button>
        </form>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {items.map(m => (
          <div key={m.id} className="bg-white rounded-lg shadow overflow-hidden group relative">
            <div className="aspect-square bg-gray-100 flex items-center justify-center">
              {m.mime_type?.startsWith('image/') ? (
                <img src={m.url} alt={m.alt_text} className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl">{m.mime_type?.startsWith('video') ? '🎬' : m.mime_type?.startsWith('audio') ? '🎵' : '📄'}</span>
              )}
            </div>
            <div className="p-2">
              <p className="text-xs text-gray-600 truncate">{m.original_name || m.filename}</p>
              <p className="text-[10px] text-gray-400">{(m.size_bytes / 1024).toFixed(0)} KB</p>
            </div>
            <button onClick={() => del(m.id)} className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 text-xs opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
          </div>
        ))}
        {items.length === 0 && <p className="text-gray-400 text-center py-8 col-span-full">No media files yet.</p>}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  BLOG SETTINGS
// ══════════════════════════════════════════════════════════════

function BlogSettings() {
  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { api(`${API}/blog/settings`).then(setSettings).catch(() => {}); }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api(`${API}/blog/settings`, { method: 'PUT', body: JSON.stringify(settings), headers: { 'Content-Type': 'application/json' } }); }
    catch (err) { console.error(err); }
    setSaving(false);
  };

  return (
    <form onSubmit={save} className="bg-white rounded-lg shadow p-6 max-w-2xl space-y-4">
      <h3 className="text-lg font-semibold">Blog Settings</h3>
      <input className="border rounded px-3 py-2 w-full" placeholder="Site Title" value={settings.site_title} onChange={e => setSettings({...settings, site_title: e.target.value})} />
      <input className="border rounded px-3 py-2 w-full" placeholder="Site Description" value={settings.site_description} onChange={e => setSettings({...settings, site_description: e.target.value})} />
      <input className="border rounded px-3 py-2 w-full" placeholder="Site URL" value={settings.site_url} onChange={e => setSettings({...settings, site_url: e.target.value})} />
      <input className="border rounded px-3 py-2 w-full" type="number" placeholder="Posts Per Page" value={settings.posts_per_page} onChange={e => setSettings({...settings, posts_per_page: parseInt(e.target.value)})} />
      <input className="border rounded px-3 py-2 w-full" placeholder="Reading Speed (WPM)" value={settings.reading_speed} onChange={e => setSettings({...settings, reading_speed: parseInt(e.target.value)})} />
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.allow_comments} onChange={e => setSettings({...settings, allow_comments: e.target.checked})} /> Allow Comments</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.comment_moderation} onChange={e => setSettings({...settings, comment_moderation: e.target.checked})} /> Comment Moderation</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.rss_enabled} onChange={e => setSettings({...settings, rss_enabled: e.target.checked})} /> RSS Feed</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.social_share} onChange={e => setSettings({...settings, social_share: e.target.checked})} /> Social Share Buttons</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.related_posts} onChange={e => setSettings({...settings, related_posts: e.target.checked})} /> Related Posts</label>
      </div>
      <textarea className="border rounded px-3 py-2 w-full font-mono text-sm" rows={3} placeholder="Custom CSS" value={settings.custom_css} onChange={e => setSettings({...settings, custom_css: e.target.value})}></textarea>
      <button type="submit" disabled={saving} className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">{saving ? 'Saving...' : 'Save Settings'}</button>
    </form>
  );
}

// ══════════════════════════════════════════════════════════════
//  IMPORT/EXPORT
// ══════════════════════════════════════════════════════════════

function ImportExport({ onDone }) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [jsonData, setJsonData] = useState('');

  const doExport = async () => {
    setExporting(true);
    try {
      const data = await api(`${API}/blog/export`);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `blog-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { alert('Export failed: ' + e.message); }
    setExporting(false);
  };

  const doImport = async (e) => {
    e.preventDefault();
    setImporting(true);
    try {
      const data = JSON.parse(jsonData);
      const result = await api(`${API}/blog/import`, { method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } });
      alert(result.message);
      onDone();
    } catch (e) { alert('Import failed: ' + e.message); }
    setImporting(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="font-semibold mb-4">Export Blog Data</h3>
        <p className="text-sm text-gray-500 mb-4">Download all your blog content as a JSON file.</p>
        <button onClick={doExport} disabled={exporting} className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">{exporting ? 'Exporting...' : 'Download Export'}</button>
      </div>
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="font-semibold mb-4">Import Blog Data</h3>
        <p className="text-sm text-gray-500 mb-4">Paste JSON export data to import.</p>
        <form onSubmit={doImport} className="space-y-3">
          <textarea className="border rounded px-3 py-2 w-full font-mono text-sm" rows={8} placeholder="Paste JSON here..." value={jsonData} onChange={e => setJsonData(e.target.value)} />
          <button type="submit" disabled={importing || !jsonData} className="bg-indigo-600 text-white px-6 py-2 rounded hover:bg-indigo-700 disabled:opacity-50">{importing ? 'Importing...' : 'Import Data'}</button>
        </form>
      </div>
    </div>
  );
}
