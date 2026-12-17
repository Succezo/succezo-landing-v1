import React, { useState, useEffect, useRef } from 'react';

const API = '/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const fetchJson = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
  return r.json();
};

// ─────────────────────────────────────────────
// BLOG CMS
// ─────────────────────────────────────────────
export function BlogManager() {
  const [posts, setPosts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [editing, setEditing] = useState(null);
  const [view, setView] = useState('list');
  const [filter, setFilter] = useState({ status: '', search: '' });

  const refresh = async () => {
    const params = new URLSearchParams(Object.entries(filter).filter(([_, v]) => v));
    const data = await fetchJson(`${API}/blog/posts?${params}`);
    setPosts(data.posts || []);
    const cats = await fetchJson(`${API}/blog/categories`);
    setCategories(cats);
    const tags = await fetchJson(`${API}/blog/tags`);
    setTags(tags);
  };

  useEffect(() => { refresh(); }, [filter]);

  const save = async (data) => {
    if (editing?.id) await fetchJson(`${API}/blog/posts/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson(`${API}/blog/posts`, { method: 'POST', body: JSON.stringify(data) });
    setView('list'); setEditing(null); refresh();
  };

  const remove = async (id) => {
    if (!confirm('Delete post?')) return;
    await fetchJson(`${API}/blog/posts/${id}`, { method: 'DELETE' });
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">📝 Blog CMS</h2>
        <button onClick={() => { setEditing({ title: '', content: '', excerpt: '', status: 'draft', tags: [] }); setView('editor'); }} className="px-4 py-2 bg-brand-600 text-white rounded-lg">+ New Post</button>
      </div>
      {view === 'list' && (
        <>
          <div className="bg-white p-4 rounded-lg shadow flex gap-3">
            <input placeholder="Search..." value={filter.search} onChange={e => setFilter({ ...filter, search: e.target.value })} className="border rounded px-3 py-2 flex-1" />
            <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })} className="border rounded px-3 py-2">
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="archived">Archived</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {posts.map(post => (
              <div key={post.id} className="bg-white rounded-lg shadow overflow-hidden">
                {post.featured_image && <img src={post.featured_image} className="w-full h-40 object-cover" />}
                <div className="p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-xs px-2 py-1 rounded ${post.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{post.status}</span>
                    {post.is_featured === 1 && <span className="text-xs px-2 py-1 rounded bg-yellow-100 text-yellow-800">⭐ Featured</span>}
                    <span className="text-xs text-gray-500">👁️ {post.view_count}</span>
                  </div>
                  <h3 className="font-semibold text-lg mb-2 line-clamp-2">{post.title}</h3>
                  <p className="text-sm text-gray-600 line-clamp-3 mb-3">{post.excerpt}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-500">{new Date(post.created_at).toLocaleDateString()}</span>
                    <div className="flex gap-2">
                      <button onClick={() => { setEditing(post); setView('editor'); }} className="text-sm text-brand-600">Edit</button>
                      <button onClick={() => remove(post.id)} className="text-sm text-red-600">Delete</button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {!posts.length && <p className="col-span-full text-center text-gray-500 py-8">No posts yet</p>}
          </div>
        </>
      )}
      {view === 'editor' && <BlogEditor post={editing} categories={categories} tags={tags} onSave={save} onCancel={() => { setView('list'); setEditing(null); }} />}
    </div>
  );
}

function BlogEditor({ post, categories, tags, onSave, onCancel }) {
  const [data, setData] = useState({ ...post });
  return (
    <div className="bg-white p-6 rounded-lg shadow space-y-4">
      <h3 className="text-lg font-bold">{post.id ? 'Edit Post' : 'New Post'}</h3>
      <div className="grid grid-cols-3 gap-4">
        <input placeholder="Title" value={data.title} onChange={e => setData({ ...data, title: e.target.value })} className="col-span-2 border rounded px-3 py-2" />
        <select value={data.status} onChange={e => setData({ ...data, status: e.target.value })} className="border rounded px-3 py-2">
          <option value="draft">Draft</option>
          <option value="published">Publish Now</option>
          <option value="scheduled">Schedule</option>
          <option value="archived">Archive</option>
        </select>
      </div>
      <textarea placeholder="Excerpt (short summary)" value={data.excerpt || ''} onChange={e => setData({ ...data, excerpt: e.target.value })} className="w-full border rounded px-3 py-2" rows="2" />
      <textarea placeholder="Content (HTML allowed)" value={data.content} onChange={e => setData({ ...data, content: e.target.value })} className="w-full border rounded px-3 py-2 font-mono" rows="20" />
      <div className="grid grid-cols-3 gap-4">
        <input placeholder="Featured Image URL" value={data.featured_image || ''} onChange={e => setData({ ...data, featured_image: e.target.value })} className="border rounded px-3 py-2" />
        <select value={data.category_id || ''} onChange={e => setData({ ...data, category_id: e.target.value })} className="border rounded px-3 py-2">
          <option value="">No Category</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input placeholder="Tags (comma separated)" value={(data.tags || []).join(', ')} onChange={e => setData({ ...data, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean) })} className="border rounded px-3 py-2" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <input placeholder="Meta Title (SEO)" value={data.meta_title || ''} onChange={e => setData({ ...data, meta_title: e.target.value })} className="border rounded px-3 py-2" />
        <input placeholder="Meta Keywords" value={data.meta_keywords || ''} onChange={e => setData({ ...data, meta_keywords: e.target.value })} className="border rounded px-3 py-2" />
      </div>
      <textarea placeholder="Meta Description" value={data.meta_description || ''} onChange={e => setData({ ...data, meta_description: e.target.value })} className="w-full border rounded px-3 py-2" rows="2" />
      <label className="flex items-center gap-2"><input type="checkbox" checked={data.is_featured === 1 || data.is_featured === true} onChange={e => setData({ ...data, is_featured: e.target.checked })} /> Featured Post</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={data.allow_comments !== false} onChange={e => setData({ ...data, allow_comments: e.target.checked })} /> Allow Comments</label>
      <div className="flex gap-2">
        <button onClick={() => onSave(data)} className="px-4 py-2 bg-brand-600 text-white rounded">Save</button>
        <button onClick={onCancel} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
      </div>
    </div>
  );
}

export function BlogCategories() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState({ name: '', color: '#3b82f6' });
  const refresh = async () => setItems(await fetchJson(`${API}/blog/categories`));
  useEffect(() => { refresh(); }, []);
  const save = async () => {
    if (editing.id) await fetchJson(`${API}/blog/categories/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
    else await fetchJson(`${API}/blog/categories`, { method: 'POST', body: JSON.stringify(editing) });
    setEditing({ name: '', color: '#3b82f6' }); refresh();
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/blog/categories/${id}`, { method: 'DELETE' }); refresh(); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🏷️ Blog Categories</h2>
      <div className="bg-white p-4 rounded-lg shadow grid grid-cols-4 gap-2">
        <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="col-span-2 border rounded px-3 py-2" />
        <input type="color" value={editing.color} onChange={e => setEditing({ ...editing, color: e.target.value })} className="border rounded h-10" />
        <button onClick={save} className="px-4 py-2 bg-brand-600 text-white rounded">{editing.id ? 'Update' : 'Add'}</button>
      </div>
      <div className="bg-white rounded-lg shadow divide-y">
        {items.map(c => (
          <div key={c.id} className="p-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><div className="w-4 h-4 rounded" style={{ background: c.color }} /><span className="font-medium">{c.name}</span><span className="text-xs text-gray-500">/{c.slug}</span></div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(c)} className="text-brand-600 text-sm">Edit</button>
              <button onClick={() => remove(c.id)} className="text-red-600 text-sm">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BlogComments() {
  const [posts, setPosts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [comments, setComments] = useState([]);
  useEffect(() => { fetchJson(`${API}/blog/posts`).then(d => setPosts(d.posts || [])); }, []);
  const load = async (id) => { setSelected(id); setComments(await fetchJson(`${API}/blog/posts/${id}/comments`)); };
  const moderate = async (id, status) => { await fetchJson(`${API}/blog/comments/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }); load(selected); };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/blog/comments/${id}`, { method: 'DELETE' }); load(selected); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">💬 Blog Comments</h2>
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow">
          {posts.map(p => <div key={p.id} onClick={() => load(p.id)} className={`p-3 border-b cursor-pointer hover:bg-gray-50 ${selected === p.id ? 'bg-brand-50' : ''}`}>{p.title}</div>)}
        </div>
        <div className="col-span-2 bg-white rounded-lg shadow">
          {comments.map(c => (
            <div key={c.id} className="p-4 border-b">
              <div className="flex justify-between items-start mb-2">
                <div><strong>{c.author_name}</strong> <span className="text-xs text-gray-500">{new Date(c.created_at).toLocaleString()}</span></div>
                <span className={`text-xs px-2 py-1 rounded ${c.status === 'approved' ? 'bg-green-100 text-green-800' : c.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{c.status}</span>
              </div>
              <p className="text-sm">{c.content}</p>
              <div className="mt-2 flex gap-2">
                {c.status !== 'approved' && <button onClick={() => moderate(c.id, 'approved')} className="text-xs text-green-600">Approve</button>}
                {c.status !== 'spam' && <button onClick={() => moderate(c.id, 'spam')} className="text-xs text-orange-600">Spam</button>}
                <button onClick={() => remove(c.id)} className="text-xs text-red-600">Delete</button>
              </div>
            </div>
          ))}
          {selected && !comments.length && <p className="p-4 text-center text-gray-500">No comments</p>}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GALLERY
// ─────────────────────────────────────────────
export function GalleryManager() {
  const [albums, setAlbums] = useState([]);
  const [activeAlbum, setActiveAlbum] = useState(null);
  const [media, setMedia] = useState([]);
  const [editingAlbum, setEditingAlbum] = useState({ name: '' });
  const [editingMedia, setEditingMedia] = useState({ title: '', file_url: '' });

  const refreshAlbums = async () => {
    const data = await fetchJson(`${API}/gallery/albums`);
    setAlbums(data);
  };
  useEffect(() => { refreshAlbums(); }, []);

  const loadMedia = async (albumId) => {
    setActiveAlbum(albumId);
    setMedia(await fetchJson(`${API}/gallery/media?album_id=${albumId}`));
  };

  const saveAlbum = async () => {
    if (editingAlbum.id) await fetchJson(`${API}/gallery/albums/${editingAlbum.id}`, { method: 'PUT', body: JSON.stringify(editingAlbum) });
    else await fetchJson(`${API}/gallery/albums`, { method: 'POST', body: JSON.stringify(editingAlbum) });
    setEditingAlbum({ name: '' }); refreshAlbums();
  };
  const removeAlbum = async (id) => { if (!confirm('Delete album and all media?')) return; await fetchJson(`${API}/gallery/albums/${id}`, { method: 'DELETE' }); refreshAlbums(); if (activeAlbum === id) { setActiveAlbum(null); setMedia([]); } };

  const saveMedia = async () => {
    if (editingMedia.id) await fetchJson(`${API}/gallery/media/${editingMedia.id}`, { method: 'PUT', body: JSON.stringify(editingMedia) });
    else await fetchJson(`${API}/gallery/media`, { method: 'POST', body: JSON.stringify({ ...editingMedia, album_id: activeAlbum }) });
    setEditingMedia({ title: '', file_url: '' });
    loadMedia(activeAlbum);
  };
  const removeMedia = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/gallery/media/${id}`, { method: 'DELETE' }); loadMedia(activeAlbum); };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🖼️ Gallery Management</h2>
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="font-bold mb-3">Albums</h3>
          <div className="space-y-2 mb-3">
            <input placeholder="Album name" value={editingAlbum.name} onChange={e => setEditingAlbum({ ...editingAlbum, name: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
            <textarea placeholder="Description" value={editingAlbum.description || ''} onChange={e => setEditingAlbum({ ...editingAlbum, description: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" rows="2" />
            <input placeholder="Cover image URL" value={editingAlbum.cover_image || ''} onChange={e => setEditingAlbum({ ...editingAlbum, cover_image: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
            <button onClick={saveAlbum} className="w-full px-3 py-1 bg-brand-600 text-white rounded text-sm">{editingAlbum.id ? 'Update' : 'Create'}</button>
          </div>
          <div className="space-y-1">
            {albums.map(a => (
              <div key={a.id} onClick={() => loadMedia(a.id)} className={`p-2 rounded cursor-pointer flex items-center justify-between ${activeAlbum === a.id ? 'bg-brand-100' : 'hover:bg-gray-100'}`}>
                <div className="text-sm font-medium">{a.name} <span className="text-xs text-gray-500">({a.media_count})</span></div>
                <button onClick={(e) => { e.stopPropagation(); setEditingAlbum(a); }} className="text-xs text-brand-600">✎</button>
              </div>
            ))}
          </div>
        </div>
        <div className="col-span-3 bg-white p-4 rounded-lg shadow">
          {activeAlbum ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold">Media</h3>
                <button onClick={() => setEditingMedia({ title: '', file_url: '', file_type: 'image' })} className="px-3 py-1 bg-brand-600 text-white rounded text-sm">+ Add Media</button>
              </div>
              {editingMedia.file_url !== '' && (
                <div className="mb-4 p-3 bg-gray-50 rounded space-y-2">
                  <input placeholder="File URL" value={editingMedia.file_url || ''} onChange={e => setEditingMedia({ ...editingMedia, file_url: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
                  <input placeholder="Title" value={editingMedia.title || ''} onChange={e => setEditingMedia({ ...editingMedia, title: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
                  <select value={editingMedia.file_type || 'image'} onChange={e => setEditingMedia({ ...editingMedia, file_type: e.target.value })} className="border rounded px-2 py-1 text-sm">
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                    <option value="audio">Audio</option>
                    <option value="document">Document</option>
                  </select>
                  <input placeholder="Caption" value={editingMedia.caption || ''} onChange={e => setEditingMedia({ ...editingMedia, caption: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
                  <input placeholder="Alt text" value={editingMedia.alt_text || ''} onChange={e => setEditingMedia({ ...editingMedia, alt_text: e.target.value })} className="w-full border rounded px-2 py-1 text-sm" />
                  <div className="flex gap-2">
                    <button onClick={saveMedia} className="px-3 py-1 bg-brand-600 text-white rounded text-sm">Save</button>
                    <button onClick={() => setEditingMedia({ title: '', file_url: '' })} className="px-3 py-1 bg-gray-300 rounded text-sm">Cancel</button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-3 gap-3">
                {media.map(m => (
                  <div key={m.id} className="border rounded overflow-hidden group relative">
                    {m.file_type === 'image' ? <img src={m.file_url} alt={m.alt_text} className="w-full h-32 object-cover" /> : <div className="w-full h-32 flex items-center justify-center bg-gray-100">{m.file_type}</div>}
                    <div className="p-2">
                      <p className="text-xs font-medium truncate">{m.title}</p>
                    </div>
                    <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 flex gap-1">
                      <button onClick={() => setEditingMedia(m)} className="px-2 py-1 bg-white rounded text-xs">✎</button>
                      <button onClick={() => removeMedia(m.id)} className="px-2 py-1 bg-red-500 text-white rounded text-xs">×</button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : <p className="text-center text-gray-500 py-8">Select an album to view media</p>}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// PRODUCTS / SERVICES
// ─────────────────────────────────────────────
export function ProductsManager() {
  const [products, setProducts] = useState([]);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState({ type: '', status: '', search: '' });

  const refresh = async () => {
    const params = new URLSearchParams(Object.entries(filter).filter(([_, v]) => v));
    setProducts(await fetchJson(`${API}/products?${params}`));
  };
  useEffect(() => { refresh(); }, [filter]);

  const save = async (data) => {
    if (editing?.id) await fetchJson(`${API}/products/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson(`${API}/products`, { method: 'POST', body: JSON.stringify(data) });
    setEditing(null); refresh();
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/products/${id}`, { method: 'DELETE' }); refresh(); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">📦 Products / Services</h2>
        <button onClick={() => setEditing({ name: '', price: 0, status: 'active', type: 'product' })} className="px-4 py-2 bg-brand-600 text-white rounded-lg">+ Add Product</button>
      </div>
      <div className="bg-white p-4 rounded-lg shadow flex gap-2">
        <input placeholder="Search..." value={filter.search} onChange={e => setFilter({ ...filter, search: e.target.value })} className="border rounded px-3 py-2 flex-1" />
        <select value={filter.type} onChange={e => setFilter({ ...filter, type: e.target.value })} className="border rounded px-3 py-2">
          <option value="">All Types</option>
          <option value="product">Product</option>
          <option value="service">Service</option>
          <option value="subscription">Subscription</option>
          <option value="digital">Digital</option>
        </select>
        <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })} className="border rounded px-3 py-2">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      {editing ? <ProductEditor product={editing} onSave={save} onCancel={() => setEditing(null)} /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {products.map(p => (
            <div key={p.id} className="bg-white rounded-lg shadow overflow-hidden">
              {p.featured_image && <img src={p.featured_image} className="w-full h-40 object-cover" />}
              <div className="p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-xs px-2 py-1 rounded ${p.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>{p.status}</span>
                  <span className="text-xs bg-purple-100 text-purple-800 px-2 py-1 rounded">{p.type}</span>
                </div>
                <h3 className="font-semibold mb-1">{p.name}</h3>
                <p className="text-sm text-gray-600 line-clamp-2 mb-2">{p.short_description}</p>
                <div className="flex items-center justify-between">
                  <div>
                    {p.sale_price ? <><span className="text-lg font-bold text-brand-600">${p.sale_price}</span><span className="ml-2 text-sm line-through text-gray-500">${p.price}</span></> : <span className="text-lg font-bold">${p.price}</span>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setEditing(p)} className="text-sm text-brand-600">Edit</button>
                    <button onClick={() => remove(p.id)} className="text-sm text-red-600">Delete</button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductEditor({ product, onSave, onCancel }) {
  const [data, setData] = useState({ ...product });
  return (
    <div className="bg-white p-6 rounded-lg shadow space-y-4">
      <h3 className="text-lg font-bold">{product.id ? 'Edit Product' : 'New Product'}</h3>
      <div className="grid grid-cols-2 gap-4">
        <input placeholder="Name" value={data.name} onChange={e => setData({ ...data, name: e.target.value })} className="border rounded px-3 py-2" />
        <select value={data.type} onChange={e => setData({ ...data, type: e.target.value })} className="border rounded px-3 py-2">
          <option value="product">Physical Product</option>
          <option value="service">Service</option>
          <option value="subscription">Subscription</option>
          <option value="digital">Digital Product</option>
        </select>
        <input type="number" placeholder="Price" value={data.price} onChange={e => setData({ ...data, price: e.target.value })} className="border rounded px-3 py-2" />
        <input type="number" placeholder="Sale Price" value={data.sale_price || ''} onChange={e => setData({ ...data, sale_price: e.target.value })} className="border rounded px-3 py-2" />
        <input placeholder="SKU" value={data.sku || ''} onChange={e => setData({ ...data, sku: e.target.value })} className="border rounded px-3 py-2" />
        <input placeholder="Category" value={data.category || ''} onChange={e => setData({ ...data, category: e.target.value })} className="border rounded px-3 py-2" />
        <input placeholder="Stock Quantity (-1 for unlimited)" value={data.stock_quantity ?? -1} onChange={e => setData({ ...data, stock_quantity: e.target.value })} className="border rounded px-3 py-2" />
        <select value={data.status} onChange={e => setData({ ...data, status: e.target.value })} className="border rounded px-3 py-2">
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <textarea placeholder="Short Description" value={data.short_description || ''} onChange={e => setData({ ...data, short_description: e.target.value })} className="w-full border rounded px-3 py-2" rows="2" />
      <textarea placeholder="Full Description" value={data.description || ''} onChange={e => setData({ ...data, description: e.target.value })} className="w-full border rounded px-3 py-2" rows="6" />
      <input placeholder="Featured Image URL" value={data.featured_image || ''} onChange={e => setData({ ...data, featured_image: e.target.value })} className="w-full border rounded px-3 py-2" />
      <textarea placeholder="Additional image URLs (one per line)" value={(data.images || '').split('\n').filter(Boolean).join('\n')} onChange={e => setData({ ...data, images: e.target.value.split('\n').filter(Boolean).join('\n') })} className="w-full border rounded px-3 py-2" rows="3" />
      <input placeholder="Tags (comma separated)" value={data.tags || ''} onChange={e => setData({ ...data, tags: e.target.value })} className="border rounded px-3 py-2" />
      <label className="flex items-center gap-2"><input type="checkbox" checked={data.is_featured === 1 || data.is_featured === true} onChange={e => setData({ ...data, is_featured: e.target.checked })} /> Featured</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={data.track_inventory === 1 || data.track_inventory === true} onChange={e => setData({ ...data, track_inventory: e.target.checked })} /> Track Inventory</label>
      <div className="flex gap-2">
        <button onClick={() => onSave(data)} className="px-4 py-2 bg-brand-600 text-white rounded">Save</button>
        <button onClick={onCancel} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MARKETING
// ─────────────────────────────────────────────
export function MarketingDashboard() {
  const [dash, setDash] = useState(null);
  useEffect(() => { fetchJson(`${API}/marketing/dashboard`).then(setDash); }, []);
  if (!dash) return <p>Loading...</p>;
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📢 Marketing Dashboard</h2>
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-500">Total Campaigns</p><p className="text-3xl font-bold">{dash.totalCampaigns}</p></div>
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-500">Sent Campaigns</p><p className="text-3xl font-bold text-green-600">{dash.sentCampaigns}</p></div>
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-500">Messages Sent</p><p className="text-3xl font-bold text-brand-600">{dash.totalSent}</p></div>
        <div className="bg-white p-4 rounded-lg shadow"><p className="text-sm text-gray-500">Active Types</p><p className="text-3xl font-bold">{dash.byType.length}</p></div>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-bold mb-3">Campaigns by Type</h3>
        <div className="space-y-2">
          {dash.byType.map(b => (
            <div key={b.type} className="flex items-center gap-3">
              <span className="w-24 text-sm capitalize">{b.type}:</span>
              <div className="flex-1 bg-gray-200 rounded h-6"><div className="bg-brand-600 h-6 rounded" style={{ width: `${(b.c / dash.totalCampaigns) * 100}%` }} /></div>
              <span className="text-sm font-medium">{b.c}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MarketingCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [editing, setEditing] = useState(null);
  const refresh = async () => setCampaigns(await fetchJson(`${API}/marketing/campaigns`));
  useEffect(() => { refresh(); }, []);
  const save = async (data) => {
    if (editing?.id) await fetchJson(`${API}/marketing/campaigns/${editing.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson(`${API}/marketing/campaigns`, { method: 'POST', body: JSON.stringify(data) });
    setEditing(null); refresh();
  };
  const send = async (id) => { if (!confirm('Send campaign now?')) return; try { await fetchJson(`${API}/marketing/campaigns/${id}/send`, { method: 'POST', body: JSON.stringify({}) }); alert('Campaign queued'); refresh(); } catch (e) { alert(e.message); } };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/marketing/campaigns/${id}`, { method: 'DELETE' }); refresh(); };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">📢 Campaigns</h2>
        <button onClick={() => setEditing({ name: '', type: 'sms', content: '', recipients_query: '' })} className="px-4 py-2 bg-brand-600 text-white rounded-lg">+ New Campaign</button>
      </div>
      {editing ? <CampaignEditor campaign={editing} onSave={save} onCancel={() => setEditing(null)} /> : (
        <div className="bg-white rounded-lg shadow overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr><th className="p-3 text-left">Name</th><th className="p-3 text-left">Type</th><th className="p-3 text-left">Status</th><th className="p-3 text-left">Recipients</th><th className="p-3 text-left">Sent</th><th className="p-3">Actions</th></tr>
            </thead>
            <tbody>
              {campaigns.map(c => (
                <tr key={c.id} className="border-t">
                  <td className="p-3">{c.name}</td>
                  <td className="p-3"><span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded uppercase">{c.type}</span></td>
                  <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${c.status === 'sent' ? 'bg-green-100 text-green-800' : c.status === 'sending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100'}`}>{c.status}</span></td>
                  <td className="p-3">{c.recipient_count}</td>
                  <td className="p-3 text-sm text-gray-500">{c.sent_at ? new Date(c.sent_at).toLocaleString() : '-'}</td>
                  <td className="p-3 flex gap-2">
                    {c.status === 'draft' && <button onClick={() => send(c.id)} className="text-xs px-2 py-1 bg-green-600 text-white rounded">Send</button>}
                    <button onClick={() => setEditing(c)} className="text-xs text-brand-600">Edit</button>
                    <button onClick={() => remove(c.id)} className="text-xs text-red-600">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!campaigns.length && <p className="p-8 text-center text-gray-500">No campaigns yet</p>}
        </div>
      )}
    </div>
  );
}

function CampaignEditor({ campaign, onSave, onCancel }) {
  const [data, setData] = useState({ ...campaign });
  return (
    <div className="bg-white p-6 rounded-lg shadow space-y-4">
      <h3 className="text-lg font-bold">{campaign.id ? 'Edit Campaign' : 'New Campaign'}</h3>
      <div className="grid grid-cols-2 gap-4">
        <input placeholder="Campaign Name" value={data.name} onChange={e => setData({ ...data, name: e.target.value })} className="border rounded px-3 py-2" />
        <select value={data.type} onChange={e => setData({ ...data, type: e.target.value })} className="border rounded px-3 py-2">
          <option value="sms">SMS Blast</option>
          <option value="whatsapp">WhatsApp Broadcast</option>
          <option value="smtp">Email Blast (SMTP)</option>
          <option value="sip">SIP/Voice Call</option>
          <option value="voice">Voice Blast (TTS)</option>
        </select>
        {data.type === 'smtp' && <input placeholder="Email Subject" value={data.subject || ''} onChange={e => setData({ ...data, subject: e.target.value })} className="col-span-2 border rounded px-3 py-2" />}
      </div>
      <textarea placeholder="Message Content. Use {name}, {phone}, {email} for personalization" value={data.content} onChange={e => setData({ ...data, content: e.target.value })} className="w-full border rounded px-3 py-2" rows="6" />
      <input placeholder="Recipients Query (e.g., 'all', 'tag:premium', 'status:active')" value={data.recipients_query || ''} onChange={e => setData({ ...data, recipients_query: e.target.value })} className="w-full border rounded px-3 py-2" />
      <div className="flex gap-2">
        <button onClick={() => onSave(data)} className="px-4 py-2 bg-brand-600 text-white rounded">Save Draft</button>
        <button onClick={onCancel} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
      </div>
    </div>
  );
}

export function MarketingChannels() {
  const [config, setConfig] = useState(null);
  useEffect(() => { fetchJson(`${API}/marketing/channels`).then(setConfig); }, []);
  if (!config) return <p>Loading...</p>;
  const save = async () => { await fetchJson(`${API}/marketing/channels`, { method: 'PUT', body: JSON.stringify(config) }); alert('Channel config saved'); };
  const Section = ({ title, children }) => <div className="bg-white p-4 rounded-lg shadow"><h3 className="font-bold mb-3">{title}</h3><div className="space-y-2">{children}</div></div>;
  const Field = ({ label, value, onChange, type = 'text', placeholder, secret = false }) => (
    <div>
      <label className="block text-xs text-gray-600 mb-1">{label}</label>
      <input type={secret ? 'password' : type} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full border rounded px-2 py-1 text-sm" />
    </div>
  );
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🔌 Marketing Channels</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Section title="📱 SMS Provider">
          <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={!!config.sms_enabled} onChange={e => setConfig({ ...config, sms_enabled: e.target.checked ? 1 : 0 })} /> Enable SMS</label>
          <select value={config.sms_provider} onChange={e => setConfig({ ...config, sms_provider: e.target.value })} className="w-full border rounded px-2 py-1 text-sm">
            <option value="twilio">Twilio</option><option value="nexmo">Vonage/Nexmo</option><option value="plivo">Plivo</option><option value="messagebird">MessageBird</option><option value="custom">Custom HTTP API</option>
          </select>
          <Field label="API Key" value={config.sms_api_key} onChange={v => setConfig({ ...config, sms_api_key: v })} />
          <Field label="API Secret" value={config.sms_api_secret} onChange={v => setConfig({ ...config, sms_api_secret: v })} secret />
          <Field label="Sender ID" value={config.sms_sender_id} onChange={v => setConfig({ ...config, sms_sender_id: v })} />
        </Section>
        <Section title="💬 WhatsApp Business">
          <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={!!config.whatsapp_enabled} onChange={e => setConfig({ ...config, whatsapp_enabled: e.target.checked ? 1 : 0 })} /> Enable WhatsApp</label>
          <select value={config.whatsapp_provider} onChange={e => setConfig({ ...config, whatsapp_provider: e.target.value })} className="w-full border rounded px-2 py-1 text-sm">
            <option value="twilio">Twilio</option><option value="whatsapp_business_api">Official WhatsApp Business API</option><option value="gupshup">Gupshup</option><option value="wati">Wati</option>
          </select>
          <Field label="API Key" value={config.whatsapp_api_key} onChange={v => setConfig({ ...config, whatsapp_api_key: v })} />
          <Field label="WhatsApp Phone Number" value={config.whatsapp_phone_number} onChange={v => setConfig({ ...config, whatsapp_phone_number: v })} placeholder="+1234567890" />
        </Section>
        <Section title="📧 SMTP (Email)">
          <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={!!config.smtp_enabled} onChange={e => setConfig({ ...config, smtp_enabled: e.target.checked ? 1 : 0 })} /> Enable SMTP</label>
          <Field label="Host" value={config.smtp_host} onChange={v => setConfig({ ...config, smtp_host: v })} placeholder="smtp.gmail.com" />
          <Field label="Port" type="number" value={config.smtp_port} onChange={v => setConfig({ ...config, smtp_port: v })} />
          <Field label="Username" value={config.smtp_username} onChange={v => setConfig({ ...config, smtp_username: v })} />
          <Field label="Password" value={config.smtp_password} onChange={v => setConfig({ ...config, smtp_password: v })} secret />
          <Field label="From Email" value={config.smtp_from_email} onChange={v => setConfig({ ...config, smtp_from_email: v })} />
          <Field label="From Name" value={config.smtp_from_name} onChange={v => setConfig({ ...config, smtp_from_name: v })} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!config.smtp_secure} onChange={e => setConfig({ ...config, smtp_secure: e.target.checked ? 1 : 0 })} /> Use SSL/TLS</label>
        </Section>
        <Section title="☎️ SIP / Voice">
          <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={!!config.sip_enabled} onChange={e => setConfig({ ...config, sip_enabled: e.target.checked ? 1 : 0 })} /> Enable SIP</label>
          <Field label="SIP Host" value={config.sip_host} onChange={v => setConfig({ ...config, sip_host: v })} placeholder="sip.provider.com" />
          <Field label="Username" value={config.sip_username} onChange={v => setConfig({ ...config, sip_username: v })} />
          <Field label="Password" value={config.sip_password} onChange={v => setConfig({ ...config, sip_password: v })} secret />
          <Field label="Caller ID" value={config.sip_caller_id} onChange={v => setConfig({ ...config, sip_caller_id: v })} />
        </Section>
        <Section title="🎙️ Voice Blast (TTS)">
          <label className="flex items-center gap-2 mb-2"><input type="checkbox" checked={!!config.voice_enabled} onChange={e => setConfig({ ...config, voice_enabled: e.target.checked ? 1 : 0 })} /> Enable Voice</label>
          <select value={config.voice_provider} onChange={e => setConfig({ ...config, voice_provider: e.target.value })} className="w-full border rounded px-2 py-1 text-sm">
            <option value="twilio">Twilio Voice</option><option value="plivo">Plivo Voice</option><option value="exotel">Exotel</option><option value="aws_polly">AWS Polly (TTS)</option>
          </select>
          <Field label="API Key" value={config.voice_api_key} onChange={v => setConfig({ ...config, voice_api_key: v })} />
          <Field label="API Secret" value={config.voice_api_secret} onChange={v => setConfig({ ...config, voice_api_secret: v })} secret />
          <Field label="Sender ID" value={config.voice_sender_id} onChange={v => setConfig({ ...config, voice_sender_id: v })} />
        </Section>
      </div>
      <button onClick={save} className="px-6 py-2 bg-brand-600 text-white rounded">💾 Save Channel Configuration</button>
    </div>
  );
}

export function MarketingTemplates() {
  const [templates, setTemplates] = useState([]);
  const [editing, setEditing] = useState({ name: '', type: 'sms', content: '' });
  const refresh = async () => setTemplates(await fetchJson(`${API}/marketing/templates`));
  useEffect(() => { refresh(); }, []);
  const save = async () => {
    if (editing.id) await fetchJson(`${API}/marketing/templates/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
    else await fetchJson(`${API}/marketing/templates`, { method: 'POST', body: JSON.stringify(editing) });
    setEditing({ name: '', type: 'sms', content: '' }); refresh();
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/marketing/templates/${id}`, { method: 'DELETE' }); refresh(); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📋 Marketing Templates</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <input placeholder="Template name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <select value={editing.type} onChange={e => setEditing({ ...editing, type: e.target.value })} className="border rounded px-3 py-2">
            <option value="sms">SMS</option><option value="whatsapp">WhatsApp</option><option value="smtp">Email</option><option value="voice">Voice</option>
          </select>
          <input placeholder="Category" value={editing.category || ''} onChange={e => setEditing({ ...editing, category: e.target.value })} className="border rounded px-3 py-2" />
        </div>
        {editing.type === 'smtp' && <input placeholder="Subject" value={editing.subject || ''} onChange={e => setEditing({ ...editing, subject: e.target.value })} className="w-full border rounded px-3 py-2" />}
        <textarea placeholder="Content. Use {name}, {phone}, {email}" value={editing.content} onChange={e => setEditing({ ...editing, content: e.target.value })} className="w-full border rounded px-3 py-2" rows="4" />
        <button onClick={save} className="px-4 py-2 bg-brand-600 text-white rounded">{editing.id ? 'Update' : 'Add'} Template</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {templates.map(t => (
          <div key={t.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex justify-between items-start mb-2">
              <div><h3 className="font-semibold">{t.name}</h3><span className="text-xs text-gray-500">{t.type} • {t.category}</span></div>
              <div className="flex gap-2">
                <button onClick={() => setEditing(t)} className="text-xs text-brand-600">Edit</button>
                <button onClick={() => remove(t.id)} className="text-xs text-red-600">Delete</button>
              </div>
            </div>
            <p className="text-sm text-gray-700 line-clamp-3">{t.content}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MarketingAutomations() {
  const [automations, setAutomations] = useState([]);
  const [editing, setEditing] = useState({ name: '', trigger_type: 'new_lead', steps: [] });
  const refresh = async () => setAutomations(await fetchJson(`${API}/marketing/automations`));
  useEffect(() => { refresh(); }, []);
  const save = async () => {
    await fetchJson(`${API}/marketing/automations`, { method: 'POST', body: JSON.stringify(editing) });
    setEditing({ name: '', trigger_type: 'new_lead', steps: [] }); refresh();
  };
  const toggle = async (a) => { await fetchJson(`${API}/marketing/automations/${a.id}`, { method: 'PUT', body: JSON.stringify({ ...a, is_active: !a.is_active }) }); refresh(); };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`${API}/marketing/automations/${id}`, { method: 'DELETE' }); refresh(); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">⚡ Marketing Automations</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="Automation name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <select value={editing.trigger_type} onChange={e => setEditing({ ...editing, trigger_type: e.target.value })} className="border rounded px-3 py-2">
            <option value="new_lead">When new lead created</option>
            <option value="lead_status_changed">When lead status changes</option>
            <option value="deal_won">When deal marked won</option>
            <option value="deal_lost">When deal marked lost</option>
            <option value="booking_made">When booking is made</option>
            <option value="birthday">On customer's birthday</option>
            <option value="anniversary">On signup anniversary</option>
            <option value="inactive_30d">After 30 days inactivity</option>
          </select>
        </div>
        <textarea placeholder="Steps (one per line: 'sms: Hi {name}, welcome!' or 'wait: 1 day')" value={(editing.steps || []).join('\n')} onChange={e => setEditing({ ...editing, steps: e.target.value.split('\n').filter(Boolean) })} className="w-full border rounded px-3 py-2" rows="5" />
        <button onClick={save} className="px-4 py-2 bg-brand-600 text-white rounded">Create Automation</button>
      </div>
      <div className="space-y-2">
        {automations.map(a => (
          <div key={a.id} className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
            <div>
              <h3 className="font-semibold">{a.name}</h3>
              <p className="text-xs text-gray-500">Trigger: {a.trigger_type} • Runs: {a.run_count}</p>
            </div>
            <div className="flex gap-2 items-center">
              <button onClick={() => toggle(a)} className={`px-3 py-1 text-xs rounded ${a.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-200'}`}>{a.is_active ? 'Active' : 'Inactive'}</button>
              <button onClick={() => remove(a.id)} className="text-xs text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SMSLogs() {
  const [logs, setLogs] = useState([]);
  useEffect(() => { fetchJson(`${API}/marketing/sms-logs`).then(setLogs); }, []);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📜 SMS / WhatsApp Logs</h2>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Recipient</th><th className="p-3 text-left">Message</th><th className="p-3 text-left">Status</th><th className="p-3 text-left">Sent</th></tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.id} className="border-t">
                <td className="p-3 font-mono text-xs">{l.recipient}</td>
                <td className="p-3 text-sm max-w-md truncate">{l.message}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${l.status === 'sent' ? 'bg-green-100 text-green-800' : l.status === 'queued' ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{l.status}</span></td>
                <td className="p-3 text-sm">{l.sent_at ? new Date(l.sent_at).toLocaleString() : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// UI CUSTOMIZATION
// ─────────────────────────────────────────────
export function UICustomizer() {
  const [config, setConfig] = useState(null);
  const [tab, setTab] = useState('navbar');
  useEffect(() => { fetchJson(`${API}/ui/config`).then(setConfig); }, []);
  if (!config) return <p>Loading...</p>;

  const save = async (section, data) => {
    await fetchJson(`${API}/ui/${section}`, { method: 'PUT', body: JSON.stringify(data) });
    const updated = await fetchJson(`${API}/ui/config`);
    setConfig(updated);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🎨 UI Customization</h2>
      <div className="bg-white rounded-lg shadow">
        <div className="border-b flex">
          {['navbar', 'sidebar', 'theme', 'custom-css', 'custom-js'].map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 ${tab === t ? 'border-b-2 border-brand-600 font-semibold' : ''}`}>{t.toUpperCase()}</button>
          ))}
        </div>
        <div className="p-4">
          {tab === 'navbar' && <NavbarEditor config={config.navbar} onSave={(d) => save('navbar', d)} />}
          {tab === 'sidebar' && <SidebarEditor config={config.sidebar} onSave={(d) => save('sidebar', d)} />}
          {tab === 'theme' && <ThemeEditor config={config} onSave={() => {}} />}
          {tab === 'custom-css' && <CSSEditor value={config.custom_css} onSave={(d) => save('custom-css', d)} />}
          {tab === 'custom-js' && <JSEditor value={config.custom_js} onSave={(d) => save('custom-js', d)} />}
        </div>
      </div>
    </div>
  );
}

function NavbarEditor({ config, onSave }) {
  const [data, setData] = useState(config);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div><label className="text-xs">Logo Text</label><input value={data.logo?.text || ''} onChange={e => setData({ ...data, logo: { ...data.logo, text: e.target.value } })} className="w-full border rounded px-2 py-1" /></div>
        <div><label className="text-xs">Logo Image URL</label><input value={data.logo?.image || ''} onChange={e => setData({ ...data, logo: { ...data.logo, image: e.target.value } })} className="w-full border rounded px-2 py-1" /></div>
        <div><label className="text-xs">CTA Button Text</label><input value={data.cta_button?.text || ''} onChange={e => setData({ ...data, cta_button: { ...data.cta_button, text: e.target.value } })} className="w-full border rounded px-2 py-1" /></div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div><label className="text-xs">BG Color</label><input type="color" value={data.bg_color} onChange={e => setData({ ...data, bg_color: e.target.value })} className="w-full h-10 border rounded" /></div>
        <div><label className="text-xs">Text Color</label><input type="color" value={data.text_color} onChange={e => setData({ ...data, text_color: e.target.value })} className="w-full h-10 border rounded" /></div>
        <div><label className="text-xs">Active Color</label><input type="color" value={data.active_color} onChange={e => setData({ ...data, active_color: e.target.value })} className="w-full h-10 border rounded" /></div>
        <div><label className="text-xs">Height</label><select value={data.height} onChange={e => setData({ ...data, height: e.target.value })} className="w-full border rounded px-2 py-1"><option>small</option><option>medium</option><option>large</option></select></div>
      </div>
      <button onClick={() => onSave(data)} className="px-4 py-2 bg-brand-600 text-white rounded">💾 Save Navbar Config</button>
    </div>
  );
}

function SidebarEditor({ config, onSave }) {
  const [data, setData] = useState(config);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-3">
        <div><label className="text-xs">BG Color</label><input type="color" value={data.bg_color} onChange={e => setData({ ...data, bg_color: e.target.value })} className="w-full h-10 border rounded" /></div>
        <div><label className="text-xs">Text Color</label><input type="color" value={data.text_color} onChange={e => setData({ ...data, text_color: e.target.value })} className="w-full h-10 border rounded" /></div>
        <div><label className="text-xs">Active Color</label><input type="color" value={data.active_color} onChange={e => setData({ ...data, active_color: e.target.value })} className="w-full h-10 border rounded" /></div>
        <div><label className="text-xs">Width (px)</label><input type="number" value={data.width} onChange={e => setData({ ...data, width: Number(e.target.value) })} className="w-full border rounded px-2 py-1" /></div>
      </div>
      <div className="flex gap-4">
        <label className="flex items-center gap-2"><input type="checkbox" checked={data.collapsible !== false} onChange={e => setData({ ...data, collapsible: e.target.checked })} /> Collapsible</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={data.show_search !== false} onChange={e => setData({ ...data, show_search: e.target.checked })} /> Show Search</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={data.show_notifications !== false} onChange={e => setData({ ...data, show_notifications: e.target.checked })} /> Show Notifications</label>
      </div>
      <div className="border rounded p-3 bg-gray-50">
        <h4 className="text-sm font-semibold mb-2">Sidebar Sections & Items</h4>
        <p className="text-xs text-gray-500 mb-2">Edit section titles, item labels, and reorder. Add new items below.</p>
        {data.sections?.map((sec, si) => (
          <div key={si} className="mb-3 p-2 bg-white rounded">
            <input value={sec.title} onChange={e => { const ns = [...data.sections]; ns[si] = { ...sec, title: e.target.value }; setData({ ...data, sections: ns }); }} className="font-semibold border-b w-full mb-2 px-1" />
            {sec.items?.map((item, ii) => (
              <div key={ii} className="flex gap-2 mb-1">
                <input value={item.icon} onChange={e => { const ns = [...data.sections]; ns[si].items[ii] = { ...item, icon: e.target.value }; setData({ ...data, sections: ns }); }} className="w-12 border rounded px-1 text-center" />
                <input value={item.label} onChange={e => { const ns = [...data.sections]; ns[si].items[ii] = { ...item, label: e.target.value }; setData({ ...data, sections: ns }); }} className="flex-1 border rounded px-2" />
                <input value={item.link} onChange={e => { const ns = [...data.sections]; ns[si].items[ii] = { ...item, link: e.target.value }; setData({ ...data, sections: ns }); }} className="flex-1 border rounded px-2 font-mono text-xs" />
                <button onClick={() => { const ns = [...data.sections]; ns[si].items.splice(ii, 1); setData({ ...data, sections: ns }); }} className="text-red-600">×</button>
              </div>
            ))}
            <button onClick={() => { const ns = [...data.sections]; ns[si].items = [...(sec.items || []), { label: 'New Item', icon: '📌', link: '/' }]; setData({ ...data, sections: ns }); }} className="text-xs text-brand-600">+ Add Item</button>
          </div>
        ))}
      </div>
      <button onClick={() => onSave(data)} className="px-4 py-2 bg-brand-600 text-white rounded">💾 Save Sidebar Config</button>
    </div>
  );
}

function ThemeEditor({ config, onSave }) {
  const [theme, setTheme] = useState({ name: 'Custom Theme', config: { primary: '#3b82f6', secondary: '#8b5cf6', accent: '#10b981', background: '#ffffff', surface: '#f9fafb', text: '#111827' } });
  return (
    <div className="space-y-3">
      <h3 className="font-bold">Theme Manager</h3>
      <div className="grid grid-cols-3 gap-3">
        <input placeholder="Theme name" value={theme.name} onChange={e => setTheme({ ...theme, name: e.target.value })} className="border rounded px-2 py-1" />
        {Object.entries(theme.config).map(([k, v]) => (
          <div key={k}><label className="text-xs capitalize">{k}</label><input type="color" value={v} onChange={e => setTheme({ ...theme, config: { ...theme.config, [k]: e.target.value } })} className="w-full h-10 border rounded" /></div>
        ))}
      </div>
      <button onClick={async () => { await fetchJson(`${API}/ui/themes`, { method: 'POST', body: JSON.stringify(theme) }); alert('Theme saved'); }} className="px-4 py-2 bg-brand-600 text-white rounded">💾 Save Theme</button>
      <div className="mt-4">
        <h4 className="font-semibold mb-2">Saved Themes</h4>
        <div className="grid grid-cols-2 gap-2">
          {config.themes.map(t => (
            <div key={t.id} className="bg-white border rounded p-3">
              <p className="font-medium">{t.name}</p>
              <div className="flex gap-1 mt-1">
                {Object.entries(JSON.parse(t.config_json)).map(([k, v]) => <div key={k} className="w-6 h-6 rounded" style={{ background: v }} title={k} />)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CSSEditor({ value, onSave }) {
  const [css, setCss] = useState(value);
  return (
    <div>
      <p className="text-xs text-gray-500 mb-2">Custom CSS injected into every page. Use !important if needed.</p>
      <textarea value={css} onChange={e => setCss(e.target.value)} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="20" />
      <button onClick={() => onSave({ css_content: css })} className="mt-2 px-4 py-2 bg-brand-600 text-white rounded">💾 Save CSS</button>
    </div>
  );
}

function JSEditor({ value, onSave }) {
  const [js, setJs] = useState(value);
  return (
    <div>
      <p className="text-xs text-gray-500 mb-2">Custom JS executed on page load. Use with caution.</p>
      <textarea value={js} onChange={e => setJs(e.target.value)} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="20" />
      <button onClick={() => onSave({ js_content: js })} className="mt-2 px-4 py-2 bg-brand-600 text-white rounded">💾 Save JS</button>
    </div>
  );
}
