import React, { useState, useEffect, useCallback } from 'react';

const API = '/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const fetchJson = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
  return r.json();
};

function ModulePage({ title, icon, children }) {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <span className="text-3xl">{icon}</span>
        <div><h2 className="text-2xl font-bold text-gray-900">{title}</h2></div>
      </div>
      {children}
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-lg shadow p-5 space-y-4">
      <h3 className="font-semibold text-gray-900">{title}</h3>
      {children}
    </div>
  );
}

function Field({ label, value, onChange, type = 'text', placeholder, secret = false, className = '' }) {
  return (
    <div className={className}>
      <label className="block text-xs text-gray-600 mb-1">{label}</label>
      <input type={secret ? 'password' : type} value={value || ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full border rounded px-2 py-1.5 text-sm" />
    </div>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="rounded" />
      {label}
    </label>
  );
}

// ─────────────────────────────────────────────
// LANDING PAGE BUILDER ENHANCEMENTS
// ─────────────────────────────────────────────
export function AdvancedTemplates() {
  const [templates, setTemplates] = useState([]);
  const [editing, setEditing] = useState({ name: '', category: 'general', structure_json: {} });
  const [catFilter, setCatFilter] = useState('');
  useEffect(() => {
    const p = new URLSearchParams();
    if (catFilter) p.set('category', catFilter);
    fetchJson(`/api/page-templates/advanced?${p}`).then(setTemplates);
  }, [catFilter]);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/page-templates/advanced/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/page-templates/advanced', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', category: 'general', structure_json: {} });
    fetchJson(`/api/page-templates/advanced${catFilter ? '?category=' + catFilter : ''}`).then(setTemplates);
  };
  const remove = async (id) => { if (!confirm('Delete template?')) return; await fetchJson(`/api/page-templates/advanced/${id}`, { method: 'DELETE' }); fetchJson(`/api/page-templates/advanced${catFilter ? '?category=' + catFilter : ''}`).then(setTemplates); };
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">🎨 Advanced Templates</h2>
        <button onClick={() => setEditing({ name: '', category: 'general', structure_json: {} })} className="px-4 py-2 bg-brand-600 text-white rounded">+ New Template</button>
      </div>
      <div className="bg-white p-4 rounded-lg shadow">
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} className="border rounded px-3 py-2 text-sm">
          <option value="">All Categories</option>
          <option value="business">Business</option>
          <option value="ecommerce">E-commerce</option>
          <option value="portfolio">Portfolio</option>
          <option value="blog">Blog</option>
          <option value="landing">Landing</option>
          <option value="event">Event</option>
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map(t => (
          <div key={t.id} className="bg-white rounded-lg shadow overflow-hidden">
            {t.thumbnail_url && <img src={t.thumbnail_url} className="w-full h-40 object-cover" />}
            <div className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-semibold">{t.name}</h3>
                {t.is_featured && <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">⭐ Featured</span>}
                <span className="text-xs text-gray-500 ml-auto">{t.use_count} uses</span>
              </div>
              <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">{t.category}</span>
              <div className="flex gap-2 mt-3">
                <button onClick={() => setEditing(t)} className="text-sm text-brand-600">Edit</button>
                <button onClick={() => remove(t.id)} className="text-sm text-red-600">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {editing && (
        <div className="bg-white p-6 rounded-lg shadow space-y-3">
          <h3 className="font-bold">{editing.id ? 'Edit' : 'New'} Template</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
            <select value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })} className="border rounded px-3 py-2">
              <option value="general">General</option>
              <option value="business">Business</option>
              <option value="ecommerce">E-commerce</option>
              <option value="portfolio">Portfolio</option>
              <option value="blog">Blog</option>
              <option value="landing">Landing</option>
              <option value="event">Event</option>
            </select>
          </div>
          <textarea placeholder="Structure JSON" value={JSON.stringify(editing.structure_json, null, 2)} onChange={e => { try { setEditing({ ...editing, structure_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="8" />
          <textarea placeholder="Custom CSS (optional)" value={editing.custom_css || ''} onChange={e => setEditing({ ...editing, custom_css: e.target.value })} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="4" />
          <div className="flex gap-2">
            <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save</button>
            <label className="flex items-center gap-2 text-sm ml-4"><input type="checkbox" checked={!!editing.is_featured} onChange={e => setEditing({ ...editing, is_featured: e.target.checked })} /> Featured</label>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function PageVersions({ pageId }) {
  const [versions, setVersions] = useState([]);
  const [changeSummary, setChangeSummary] = useState('');
  useEffect(() => { if (pageId) fetchJson(`/api/pages/${pageId}/versions`).then(setVersions); }, [pageId]);
  const saveVersion = async () => {
    await fetchJson(`/api/pages/${pageId}/versions`, { method: 'POST', body: JSON.stringify({ change_summary: changeSummary }) });
    setChangeSummary('');
    fetchJson(`/api/pages/${pageId}/versions`).then(setVersions);
  };
  const restore = async (v) => { if (!confirm('Restore this version? Current changes will be overwritten.')) return; await fetchJson(`/api/pages/${pageId}/versions/${v.id}/restore`, { method: 'POST' }); alert('Restored'); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📄 Page Versions</h2>
      <div className="bg-white p-4 rounded-lg shadow flex gap-3">
        <input placeholder="Change summary..." value={changeSummary} onChange={e => setChangeSummary(e.target.value)} className="border rounded px-3 py-2 flex-1" />
        <button onClick={saveVersion} className="px-4 py-2 bg-brand-600 text-white rounded">Save Version</button>
      </div>
      <div className="bg-white rounded-lg shadow divide-y">
        {versions.map(v => (
          <div key={v.id} className="p-3 flex items-center justify-between">
            <div>
              <span className="font-medium">v{v.version_number}</span>
              <p className="text-sm text-gray-600">{v.change_summary}</p>
              <span className="text-xs text-gray-400">{new Date(v.created_at).toLocaleString()}</span>
            </div>
            <button onClick={() => restore(v)} className="px-3 py-1 text-sm bg-brand-600 text-white rounded">Restore</button>
          </div>
        ))}
        {!versions.length && <p className="p-4 text-center text-gray-500">No versions saved yet</p>}
      </div>
    </div>
  );
}

export function ABTests({ pageId }) {
  const [tests, setTests] = useState([]);
  const [editing, setEditing] = useState({ name: '', traffic_split: 50 });
  useEffect(() => { if (pageId) fetchJson(`/api/pages/${pageId}/ab-tests`).then(setTests); }, [pageId]);
  const save = async (data) => {
    await fetchJson(`/api/pages/${pageId}/ab-tests`, { method: 'POST', body: JSON.stringify({ ...data, variant_a_json: data.variant_a_json || {}, variant_b_json: data.variant_b_json || {} }) });
    setEditing({ name: '', traffic_split: 50 });
    fetchJson(`/api/pages/${pageId}/ab-tests`).then(setTests);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🧪 A/B Tests</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <input placeholder="Test name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2 w-full" />
        <div className="flex gap-3">
          <div className="flex-1"><label className="text-xs">Variant A</label><textarea value={JSON.stringify(editing.variant_a_json, null, 2)} onChange={e => { try { setEditing({ ...editing, variant_a_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-2 py-1 font-mono text-xs" rows="4" /></div>
          <div className="flex-1"><label className="text-xs">Variant B</label><textarea value={JSON.stringify(editing.variant_b_json, null, 2)} onChange={e => { try { setEditing({ ...editing, variant_b_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-2 py-1 font-mono text-xs" rows="4" /></div>
        </div>
        <div className="flex gap-3 items-center">
          <input type="number" placeholder="Traffic split %" value={editing.traffic_split} onChange={e => setEditing({ ...editing, traffic_split: Number(e.target.value) })} className="border rounded px-3 py-2 w-32" />
          <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Create Test</button>
        </div>
      </div>
      {tests.map(t => (
        <div key={t.id} className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
          <div>
            <h3 className="font-semibold">{t.name}</h3>
            <div className="text-sm text-gray-500">Traffic: {t.traffic_split}% / {100 - t.traffic_split}%</div>
            <div className="text-xs text-gray-400">A: {t.conversions_a} conv • B: {t.conversions_b} conv</div>
          </div>
          <span className={`text-xs px-2 py-1 rounded ${t.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>{t.status}</span>
        </div>
      ))}
    </div>
  );
}

export function PageLanguages({ pageId }) {
  const [languages, setLanguages] = useState([]);
  const [editing, setEditing] = useState({ locale: 'en', name: '', content_json: {} });
  useEffect(() => { if (pageId) fetchJson(`/api/pages/${pageId}/languages`).then(setLanguages); }, [pageId]);
  const save = async (data) => {
    await fetchJson(`/api/pages/${pageId}/languages`, { method: 'POST', body: JSON.stringify(data) });
    setEditing({ locale: 'en', name: '', content_json: {} });
    fetchJson(`/api/pages/${pageId}/languages`).then(setLanguages);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🌐 Page Languages</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <input placeholder="Locale (e.g., es, fr, de)" value={editing.locale} onChange={e => setEditing({ ...editing, locale: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Language Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded px-4">{editing.locale ? 'Update' : 'Add'}</button>
        </div>
        <textarea value={JSON.stringify(editing.content_json, null, 2)} onChange={e => { try { setEditing({ ...editing, content_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="6" placeholder="Content JSON" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {languages.map(l => (
          <div key={l.id} className="bg-white p-3 rounded-lg shadow flex items-center justify-between">
            <div><span className="font-medium">{l.name}</span><span className="text-xs text-gray-500 ml-2">{l.locale}</span></div>
            <span className="text-xs bg-gray-100 px-2 py-1 rounded">{Math.round(l.translation_progress || 0)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FontsManager() {
  const [fonts, setFonts] = useState([]);
  const [editing, setEditing] = useState({ name: '', font_family: '', font_url: '', font_type: 'google', weight_values: '400,700' });
  useEffect(() => { fetchJson('/api/fonts').then(setFonts); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/fonts/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/fonts', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', font_family: '', font_url: '', font_type: 'google', weight_values: '400,700' });
    fetchJson('/api/fonts').then(setFonts);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/fonts/${id}`, { method: 'DELETE' }); fetchJson('/api/fonts').then(setFonts); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🔤 Custom Fonts</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-4 gap-3">
          <input placeholder="Font Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Font Family" value={editing.font_family} onChange={e => setEditing({ ...editing, font_family: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Font URL" value={editing.font_url} onChange={e => setEditing({ ...editing, font_url: e.target.value })} className="border rounded px-3 py-2" />
          <select value={editing.font_type} onChange={e => setEditing({ ...editing, font_type: e.target.value })} className="border rounded px-3 py-2">
            <option value="google">Google Fonts</option>
            <option value="custom">Custom @import</option>
            <option value="self-hosted">Self-hosted</option>
          </select>
        </div>
        <div className="flex gap-3">
          <input placeholder="Weights (comma-separated)" value={editing.weight_values} onChange={e => setEditing({ ...editing, weight_values: e.target.value })} className="border rounded px-3 py-2 flex-1" />
          <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save Font</button>
        </div>
      </div>
      <div className="space-y-2">
        {fonts.map(f => (
          <div key={f.id} className="bg-white p-3 rounded-lg shadow flex items-center justify-between" style={{ fontFamily: f.font_family || 'inherit' }}>
            <div><span className="font-medium">{f.name}</span><span className="text-sm text-gray-500 ml-2">{f.font_family}</span><span className="text-xs bg-gray-100 px-2 py-0.5 rounded ml-2">{f.font_type}</span></div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(f)} className="text-sm text-brand-600">Edit</button>
              <button onClick={() => remove(f.id)} className="text-sm text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GlobalPageCSS() {
  const [css, setCss] = useState({ css_content: '', font_imports: '', css_variables: {} });
  useEffect(() => { fetchJson('/api/page-css/global').then(setCss); }, []);
  const save = async () => { await fetchJson('/api/page-css/global', { method: 'PUT', body: JSON.stringify(css) }); alert('Saved!'); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🎨 Global Page CSS</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-4">
        <div>
          <label className="block text-xs text-gray-600 mb-1">Font Imports (@import URLs)</label>
          <textarea value={css.font_imports} onChange={e => setCss({ ...css, font_imports: e.target.value })} placeholder="@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');" className="w-full border rounded px-3 py-2 font-mono text-sm" rows="3" />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">CSS Variables</label>
          <textarea value={JSON.stringify(css.css_variables, null, 2)} onChange={e => { try { setCss({ ...css, css_variables: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="4" placeholder='{"--primary": "#3b82f6", "--font-heading": "Inter"}' />
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Global Custom CSS</label>
          <textarea value={css.css_content} onChange={e => setCss({ ...css, css_content: e.target.value })} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="20" />
        </div>
        <button onClick={save} className="px-4 py-2 bg-brand-600 text-white rounded">💾 Save Global CSS</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// BOOKING SYSTEM ENHANCEMENTS
// ─────────────────────────────────────────────
export function ServicesManager() {
  const [services, setServices] = useState([]);
  const [editing, setEditing] = useState({ name: '', duration: 60, price: 0 });
  useEffect(() => { fetchJson('/api/services').then(setServices); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/services/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/services', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', duration: 60, price: 0 });
    fetchJson('/api/services').then(setServices);
  };
  const remove = async (id) => { if (!confirm('Delete service?')) return; await fetchJson(`/api/services/${id}`, { method: 'DELETE' }); fetchJson('/api/services').then(setServices); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📋 Services</h2>
      {editing && (
        <div className="bg-white p-5 rounded-lg shadow space-y-3">
          <h3 className="font-bold">{editing.id ? 'Edit' : 'New'} Service</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Duration" value={editing.duration} onChange={e => setEditing({ ...editing, duration: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <select value={editing.duration_unit} onChange={e => setEditing({ ...editing, duration_unit: e.target.value })} className="border rounded px-3 py-2"><option value="minutes">Minutes</option><option value="hours">Hours</option><option value="days">Days</option></select>
            <input type="number" placeholder="Price" value={editing.price} onChange={e => setEditing({ ...editing, price: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input placeholder="Category" value={editing.category || ''} onChange={e => setEditing({ ...editing, category: e.target.value })} className="border rounded px-3 py-2" />
            <input type="color" value={editing.color || '#3b82f6'} onChange={e => setEditing({ ...editing, color: e.target.value })} className="h-10 border rounded" />
            <input placeholder="Location (online/address)" value={editing.location_address || ''} onChange={e => setEditing({ ...editing, location_address: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Location Link (Zoom/Meet)" value={editing.location_link || ''} onChange={e => setEditing({ ...editing, location_link: e.target.value })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Max Attendees" value={editing.max_attendees || 1} onChange={e => setEditing({ ...editing, max_attendees: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Buffer Before (min)" value={editing.buffer_time_before || 0} onChange={e => setEditing({ ...editing, buffer_time_before: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Buffer After (min)" value={editing.buffer_time_after || 0} onChange={e => setEditing({ ...editing, buffer_time_after: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Min Advance (hrs)" value={editing.min_advance_hours || 0} onChange={e => setEditing({ ...editing, min_advance_hours: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Max Advance (days)" value={editing.max_advance_days || 30} onChange={e => setEditing({ ...editing, max_advance_days: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Deposit Amount" value={editing.deposit_amount || 0} onChange={e => setEditing({ ...editing, deposit_amount: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <select value={editing.location_type} onChange={e => setEditing({ ...editing, location_type: e.target.value })} className="border rounded px-3 py-2"><option value="online">Online</option><option value="in_person">In Person</option><option value="phone">Phone</option></select>
          </div>
          <div className="flex gap-2 items-center">
            <Toggle label="Online Booking" checked={editing.allow_online_booking !== false} onChange={v => setEditing({ ...editing, allow_online_booking: v })} />
            <Toggle label="Require Payment" checked={!!editing.require_payment} onChange={v => setEditing({ ...editing, require_payment: v })} />
            <Toggle label="Active" checked={editing.is_active !== false} onChange={v => setEditing({ ...editing, is_active: v })} />
          </div>
          <div className="flex gap-2">
            <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Name</th><th className="p-3 text-left">Duration</th><th className="p-3 text-left">Price</th><th className="p-3 text-left">Location</th><th className="p-3 text-left">Max</th><th className="p-3 text-left">Status</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody>
            {services.map(s => (
              <tr key={s.id} className="border-t">
                <td className="p-3"><div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full" style={{ background: s.color }} />{s.name}</div></td>
                <td className="p-3">{s.duration} {s.duration_unit}</td>
                <td className="p-3">{s.price > 0 ? `$${s.price}` : 'Free'}</td>
                <td className="p-3 text-xs">{s.location_type}{s.location_address ? ` • ${s.location_address}` : ''}</td>
                <td className="p-3">{s.max_attendees}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${s.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{s.is_active ? 'Active' : 'Inactive'}</span></td>
                <td className="p-3 flex gap-2"><button onClick={() => setEditing(s)} className="text-sm text-brand-600">Edit</button><button onClick={() => remove(s.id)} className="text-sm text-red-600">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!services.length && <p className="p-8 text-center text-gray-500">No services. Add your first service above.</p>}
      </div>
    </div>
  );
}

export function StaffManager() {
  const [staff, setStaff] = useState([]);
  const [editing, setEditing] = useState({ name: '', role: 'staff', timezone: 'UTC' });
  useEffect(() => { fetchJson('/api/staff').then(setStaff); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/staff/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/staff', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', role: 'staff', timezone: 'UTC' });
    fetchJson('/api/staff').then(setStaff);
  };
  const remove = async (id) => { if (!confirm('Remove staff?')) return; await fetchJson(`/api/staff/${id}`, { method: 'DELETE' }); fetchJson('/api/staff').then(setStaff); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">👥 Staff Members</h2>
      {editing && (
        <div className="bg-white p-5 rounded-lg shadow space-y-3">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Email" value={editing.email || ''} onChange={e => setEditing({ ...editing, email: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Phone" value={editing.phone || ''} onChange={e => setEditing({ ...editing, phone: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Photo URL" value={editing.photo_url || ''} onChange={e => setEditing({ ...editing, photo_url: e.target.value })} className="border rounded px-3 py-2" />
            <select value={editing.role} onChange={e => setEditing({ ...editing, role: e.target.value })} className="border rounded px-3 py-2"><option value="staff">Staff</option><option value="admin">Admin</option><option value="manager">Manager</option></select>
            <input type="color" value={editing.color || '#3b82f6'} onChange={e => setEditing({ ...editing, color: e.target.value })} className="h-10 border rounded" />
            <input type="number" placeholder="Max Bookings/Day (0=unlimited)" value={editing.max_bookings_per_day || 0} onChange={e => setEditing({ ...editing, max_bookings_per_day: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <select value={editing.timezone} onChange={e => setEditing({ ...editing, timezone: e.target.value })} className="border rounded px-3 py-2">
              {['UTC', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Kolkata', 'Asia/Singapore', 'Asia/Tokyo', 'Australia/Sydney'].map(tz => <option key={tz} value={tz}>{tz}</option>)}
            </select>
            <input placeholder="Google Calendar ID" value={editing.google_calendar_id || ''} onChange={e => setEditing({ ...editing, google_calendar_id: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Outlook Calendar ID" value={editing.outlook_calendar_id || ''} onChange={e => setEditing({ ...editing, outlook_calendar_id: e.target.value })} className="border rounded px-3 py-2" />
          </div>
          <textarea placeholder="Bio" value={editing.bio || ''} onChange={e => setEditing({ ...editing, bio: e.target.value })} className="w-full border rounded px-3 py-2" rows="2" />
          <div className="flex gap-4">
            <Toggle label="Active" checked={editing.is_active !== false} onChange={v => setEditing({ ...editing, is_active: v })} />
            <Toggle label="Online Booking" checked={editing.allow_online_booking !== false} onChange={v => setEditing({ ...editing, allow_online_booking: v })} />
            <Toggle label="Auto-Confirm" checked={!!editing.auto_confirm_bookings} onChange={v => setEditing({ ...editing, auto_confirm_bookings: v })} />
          </div>
          <div className="flex gap-2">
            <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {staff.map(s => (
          <div key={s.id} className="bg-white p-4 rounded-lg shadow flex gap-3">
            {s.photo_url && <img src={s.photo_url} className="w-12 h-12 rounded-full object-cover" />}
            <div className="flex-1">
              <div className="flex items-center gap-2"><h3 className="font-semibold">{s.name}</h3><div className="w-3 h-3 rounded-full" style={{ background: s.color }} /></div>
              <p className="text-xs text-gray-500">{s.role} • {s.email || s.phone}</p>
              <div className="flex gap-2 mt-2">
                <button onClick={() => setEditing(s)} className="text-sm text-brand-600">Edit</button>
                <button onClick={() => remove(s.id)} className="text-sm text-red-600">Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SchedulesManager({ serviceId }) {
  const [schedules, setSchedules] = useState([]);
  const [editing, setEditing] = useState({ day_of_week: 1, start_time: '09:00', end_time: '17:00' });
  useEffect(() => { if (serviceId) fetchJson(`/api/services/${serviceId}/schedules`).then(setSchedules); }, [serviceId]);
  const save = async (data) => {
    await fetchJson(`/api/services/${serviceId}/schedules`, { method: 'POST', body: JSON.stringify(data) });
    setEditing({ day_of_week: 1, start_time: '09:00', end_time: '17:00' });
    fetchJson(`/api/services/${serviceId}/schedules`).then(setSchedules);
  };
  const remove = async (id) => { await fetchJson(`/api/schedules/${id}`, { method: 'DELETE' }); fetchJson(`/api/services/${serviceId}/schedules`).then(setSchedules); };
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">📅 Schedule</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-4 gap-3">
          <select value={editing.day_of_week} onChange={e => setEditing({ ...editing, day_of_week: Number(e.target.value) })} className="border rounded px-3 py-2">{days.map((d, i) => <option key={i} value={i}>{d}</option>)}</select>
          <input type="time" value={editing.start_time} onChange={e => setEditing({ ...editing, start_time: e.target.value })} className="border rounded px-3 py-2" />
          <input type="time" value={editing.end_time} onChange={e => setEditing({ ...editing, end_time: e.target.value })} className="border rounded px-3 py-2" />
          <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded px-4">Add Slot</button>
        </div>
      </div>
      <div className="space-y-2">
        {schedules.map(s => (
          <div key={s.id} className="bg-white p-3 rounded-lg shadow flex items-center justify-between">
            <div><span className="font-medium">{days[s.day_of_week]}</span> <span className="text-sm">{s.start_time} - {s.end_time}</span></div>
            <div className="flex gap-2">
              <span className={`text-xs px-2 py-1 rounded ${s.is_available ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{s.is_available ? 'Available' : 'Unavailable'}</span>
              <button onClick={() => remove(s.id)} className="text-sm text-red-600">×</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TimeOffManager() {
  const [timeOffs, setTimeOffs] = useState([]);
  const [staff, setStaff] = useState([]);
  const [editing, setEditing] = useState({ reason: '', start_datetime: '', end_datetime: '', is_all_day: false });
  useEffect(() => { Promise.all([fetchJson('/api/time-off'), fetchJson('/api/staff')]).then(([t, s]) => { setTimeOffs(t); setStaff(s); }); }, []);
  const save = async (data) => {
    await fetchJson('/api/time-off', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ reason: '', start_datetime: '', end_datetime: '', is_all_day: false });
    fetchJson('/api/time-off').then(setTimeOffs);
  };
  const remove = async (id) => { await fetchJson(`/api/time-off/${id}`, { method: 'DELETE' }); fetchJson('/api/time-off').then(setTimeOffs); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🏖️ Time Off</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select value={editing.staff_id || ''} onChange={e => setEditing({ ...editing, staff_id: e.target.value ? Number(e.target.value) : null })} className="border rounded px-3 py-2">
            <option value="">All Staff</option>
            {staff.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input placeholder="Reason" value={editing.reason} onChange={e => setEditing({ ...editing, reason: e.target.value })} className="border rounded px-3 py-2" />
          <input type="datetime-local" value={editing.start_datetime} onChange={e => setEditing({ ...editing, start_datetime: e.target.value })} className="border rounded px-3 py-2" />
          <input type="datetime-local" value={editing.end_datetime} onChange={e => setEditing({ ...editing, end_datetime: e.target.value })} className="border rounded px-3 py-2" />
        </div>
        <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Add Time Off</button>
      </div>
      <div className="space-y-2">
        {timeOffs.map(to => (
          <div key={to.id} className="bg-white p-3 rounded-lg shadow flex items-center justify-between">
            <div>
              <span className="font-medium">{to.staff_name || 'All Staff'}</span>
              <p className="text-sm text-gray-600">{to.reason || 'No reason'}</p>
              <span className="text-xs text-gray-400">{new Date(to.start_datetime).toLocaleString()} - {new Date(to.end_datetime).toLocaleString()}</span>
            </div>
            <button onClick={() => remove(to.id)} className="text-sm text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WaitlistManager() {
  const [waitlist, setWaitlist] = useState([]);
  const [services, setServices] = useState([]);
  useEffect(() => { Promise.all([fetchJson('/api/waitlist'), fetchJson('/api/services')]).then(([w, s]) => { setWaitlist(w); setServices(s); }); }, []);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">⏳ Waitlist</h2>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Customer</th><th className="p-3 text-left">Service</th><th className="p-3 text-left">Date/Time</th><th className="p-3 text-left">Notify</th><th className="p-3 text-left">Status</th></tr>
          </thead>
          <tbody>
            {waitlist.map(w => (
              <tr key={w.id} className="border-t">
                <td className="p-3"><div><strong>{w.customer_name}</strong><br /><span className="text-xs text-gray-500">{w.customer_email || w.customer_phone}</span></div></td>
                <td className="p-3">{w.service_name}</td>
                <td className="p-3 text-sm">{w.slot_date} {w.slot_time}</td>
                <td className="p-3">{w.notify_earlier}h</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${w.status === 'waiting' ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>{w.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!waitlist.length && <p className="p-8 text-center text-gray-500">No one on the waitlist</p>}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// CHAT WIZARD ENHANCEMENTS
// ─────────────────────────────────────────────
export function ChatWidgetsManager() {
  const [widgets, setWidgets] = useState([]);
  const [editing, setEditing] = useState({ name: '', greeting_message: '', primary_color: '#3b82f6' });
  useEffect(() => { fetchJson('/api/chat/widgets').then(setWidgets); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/chat/widgets/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/chat/widgets', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', greeting_message: '', primary_color: '#3b82f6' });
    fetchJson('/api/chat/widgets').then(setWidgets);
  };
  const remove = async (id) => { if (!confirm('Delete widget?')) return; await fetchJson(`/api/chat/widgets/${id}`, { method: 'DELETE' }); fetchJson('/api/chat/widgets').then(setWidgets); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">💬 Chat Widgets</h2>
      {editing && (
        <div className="bg-white p-5 rounded-lg shadow space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Widget Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
            <select value={editing.position} onChange={e => setEditing({ ...editing, position: e.target.value })} className="border rounded px-3 py-2"><option value="bottom-right">Bottom Right</option><option value="bottom-left">Bottom Left</option></select>
            <input placeholder="Header Title" value={editing.header_title || ''} onChange={e => setEditing({ ...editing, header_title: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Placeholder" value={editing.placeholder_text || ''} onChange={e => setEditing({ ...editing, placeholder_text: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Greeting" value={editing.greeting_message} onChange={e => setEditing({ ...editing, greeting_message: e.target.value })} className="col-span-2 border rounded px-3 py-2" />
            <input placeholder="Offline Message" value={editing.offline_message || ''} onChange={e => setEditing({ ...editing, offline_message: e.target.value })} className="col-span-2 border rounded px-3 py-2" />
            <input type="color" value={editing.primary_color} onChange={e => setEditing({ ...editing, primary_color: e.target.value })} className="h-10 border rounded" />
            <input type="color" value={editing.text_color || '#ffffff'} onChange={e => setEditing({ ...editing, text_color: e.target.value })} className="h-10 border rounded" />
            <input type="number" placeholder="Welcome Delay (s)" value={editing.welcome_delay || 3} onChange={e => setEditing({ ...editing, welcome_delay: Number(e.target.value) })} className="border rounded px-3 py-2" />
          </div>
          <div className="flex gap-4">
            <Toggle label="Show Emoji" checked={editing.show_emoji !== false} onChange={v => setEditing({ ...editing, show_emoji: v })} />
            <Toggle label="File Upload" checked={editing.show_file_upload !== false} onChange={v => setEditing({ ...editing, show_file_upload: v })} />
            <Toggle label="Rating" checked={editing.show_rating !== false} onChange={v => setEditing({ ...editing, show_rating: v })} />
            <Toggle label="Require Name" checked={editing.require_name !== false} onChange={v => setEditing({ ...editing, require_name: v })} />
            <Toggle label="Require Email" checked={!!editing.require_email} onChange={v => setEditing({ ...editing, require_email: v })} />
            <Toggle label="Require Phone" checked={!!editing.require_phone} onChange={v => setEditing({ ...editing, require_phone: v })} />
          </div>
          <div className="flex gap-2">
            <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save Widget</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
          </div>
        </div>
      )}
      <div className="space-y-2">
        {widgets.map(w => (
          <div key={w.id} className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
            <div>
              <h3 className="font-semibold">{w.name}</h3>
              <p className="text-xs text-gray-500">{w.header_title} • {w.position} • {w.greeting_message.substring(0, 50)}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(w)} className="text-sm text-brand-600">Edit</button>
              <button onClick={() => remove(w.id)} className="text-sm text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CannedResponsesManager() {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState({ name: '', shortcut: '', message: '', category: 'general' });
  useEffect(() => { fetchJson('/api/chat/canned-responses').then(setItems); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/chat/canned-responses/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/chat/canned-responses', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', shortcut: '', message: '', category: 'general' });
    fetchJson('/api/chat/canned-responses').then(setItems);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/chat/canned-responses/${id}`, { method: 'DELETE' }); fetchJson('/api/chat/canned-responses').then(setItems); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">⚡ Canned Responses</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Shortcut (e.g. /hello)" value={editing.shortcut} onChange={e => setEditing({ ...editing, shortcut: e.target.value })} className="border rounded px-3 py-2" />
          <select value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })} className="border rounded px-3 py-2">
            <option value="general">General</option><option value="greeting">Greeting</option><option value="support">Support</option><option value="billing">Billing</option><option value="goodbye">Goodbye</option>
          </select>
        </div>
        <textarea placeholder="Message" value={editing.message} onChange={e => setEditing({ ...editing, message: e.target.value })} className="w-full border rounded px-3 py-2" rows="3" />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save Response</button>
      </div>
      <div className="space-y-2">
        {items.map(item => (
          <div key={item.id} className="bg-white p-3 rounded-lg shadow flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2"><span className="font-medium">{item.name}</span><code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{item.shortcut}</code><span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{item.category}</span></div>
              <p className="text-sm text-gray-600 mt-1">{item.message}</p>
            </div>
            <div className="flex gap-2 ml-4">
              <button onClick={() => setEditing(item)} className="text-sm text-brand-600">Edit</button>
              <button onClick={() => remove(item.id)} className="text-sm text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChatTagsManager() {
  const [tags, setTags] = useState([]);
  const [editing, setEditing] = useState({ name: '', color: '#3b82f6' });
  useEffect(() => { fetchJson('/api/chat/tags').then(setTags); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/chat/tags/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/chat/tags', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', color: '#3b82f6' });
    fetchJson('/api/chat/tags').then(setTags);
  };
  const remove = async (id) => { if (!confirm('Delete tag?')) return; await fetchJson(`/api/chat/tags/${id}`, { method: 'DELETE' }); fetchJson('/api/chat/tags').then(setTags); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🏷️ Chat Tags</h2>
      <div className="bg-white p-4 rounded-lg shadow flex gap-3">
        <input placeholder="Tag name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2 flex-1" />
        <input type="color" value={editing.color} onChange={e => setEditing({ ...editing, color: e.target.value })} className="h-10 border rounded" />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Add</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {tags.map(t => (
          <div key={t.id} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-white text-sm" style={{ background: t.color }}>
            {t.name}
            <button onClick={() => remove(t.id)} className="ml-1 hover:text-red-200">×</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BotFlowsManager() {
  const [flows, setFlows] = useState([]);
  const [editing, setEditing] = useState({ name: '', flow_json: { steps: [] } });
  useEffect(() => { fetchJson('/api/chat/bot-flows').then(setFlows); }, []);
  const save = async (data) => {
    await fetchJson('/api/chat/bot-flows', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', flow_json: { steps: [] } });
    fetchJson('/api/chat/bot-flows').then(setFlows);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🤖 Chat Bot Flows</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <input placeholder="Flow name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2 w-full" />
        <textarea value={JSON.stringify(editing.flow_json, null, 2)} onChange={e => { try { setEditing({ ...editing, flow_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="10" placeholder='{"steps": [{"trigger": "hello", "response": "Hi there!", "next": null}]}' />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save Flow</button>
      </div>
      {flows.map(f => (
        <div key={f.id} className="bg-white p-4 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{f.name}</h3>
            <span className={`text-xs px-2 py-1 rounded ${f.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>{f.is_active ? 'Active' : 'Inactive'}</span>
          </div>
          <pre className="text-xs text-gray-600 mt-2 overflow-auto">{JSON.stringify(JSON.parse(f.flow_json), null, 2).substring(0, 300)}</pre>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// WHATSAPP ENHANCEMENTS
// ─────────────────────────────────────────────
export function WAContactsManager() {
  const [contacts, setContacts] = useState([]);
  const [editing, setEditing] = useState({ phone: '', name: '', email: '' });
  useEffect(() => { fetchJson('/api/wa/contacts').then(setContacts); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/wa/contacts/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/wa/contacts', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ phone: '', name: '', email: '' });
    fetchJson('/api/wa/contacts').then(setContacts);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/wa/contacts/${id}`, { method: 'DELETE' }); fetchJson('/api/wa/contacts').then(setContacts); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📱 WhatsApp Contacts</h2>
      <div className="bg-white p-4 rounded-lg shadow flex gap-3">
        <input placeholder="Phone (+1234567890)" value={editing.phone} onChange={e => setEditing({ ...editing, phone: e.target.value })} className="border rounded px-3 py-2 flex-1" />
        <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
        <input placeholder="Email" value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} className="border rounded px-3 py-2" />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-green-600 text-white rounded">Save</button>
      </div>
      <div className="bg-white rounded-lg shadow divide-y">
        {contacts.map(c => (
          <div key={c.id} className="p-3 flex items-center justify-between">
            <div><span className="font-medium">{c.name}</span><span className="text-sm text-gray-500 ml-2 font-mono">{c.phone}</span>{c.email && <span className="text-xs text-gray-400 ml-2">{c.email}</span>}</div>
            <div className="flex gap-2">
              <button onClick={() => setEditing(c)} className="text-sm text-brand-600">Edit</button>
              <button onClick={() => remove(c.id)} className="text-sm text-red-600">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WATemplatesManager() {
  const [templates, setTemplates] = useState([]);
  const [editing, setEditing] = useState({ name: '', body_text: '', header_text: '', footer_text: '', category: 'general' });
  useEffect(() => { fetchJson('/api/wa/templates').then(setTemplates); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/wa/templates/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/wa/templates', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', body_text: '', header_text: '', footer_text: '', category: 'general' });
    fetchJson('/api/wa/templates').then(setTemplates);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/wa/templates/${id}`, { method: 'DELETE' }); fetchJson('/api/wa/templates').then(setTemplates); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">💬 WhatsApp Templates</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <input placeholder="Template Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <select value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })} className="border rounded px-3 py-2">
            <option value="general">General</option><option value="marketing">Marketing</option><option value="notification">Notification</option><option value="support">Support</option>
          </select>
          <input placeholder="Header Text" value={editing.header_text || ''} onChange={e => setEditing({ ...editing, header_text: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Footer" value={editing.footer_text || ''} onChange={e => setEditing({ ...editing, footer_text: e.target.value })} className="border rounded px-3 py-2" />
        </div>
        <textarea placeholder="Body (use {{name}}, {{phone}} etc.)" value={editing.body_text} onChange={e => setEditing({ ...editing, body_text: e.target.value })} className="w-full border rounded px-3 py-2" rows="4" />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-green-600 text-white rounded">Save Template</button>
      </div>
      <div className="space-y-2">
        {templates.map(t => (
          <div key={t.id} className="bg-white p-4 rounded-lg shadow">
            <div className="flex justify-between items-start">
              <div><h3 className="font-semibold">{t.name}</h3><span className="text-xs bg-gray-100 px-2 py-1 rounded">{t.category}</span></div>
              <div className="flex gap-2"><button onClick={() => setEditing(t)} className="text-sm text-brand-600">Edit</button><button onClick={() => remove(t.id)} className="text-sm text-red-600">Delete</button></div>
            </div>
            <p className="text-sm text-gray-700 mt-2">{t.body_text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function QuickRepliesManager() {
  const [replies, setReplies] = useState([]);
  const [editing, setEditing] = useState({ name: '', replies_json: [''] });
  useEffect(() => { fetchJson('/api/wa/quick-replies').then(setReplies); }, []);
  const save = async (data) => {
    await fetchJson('/api/wa/quick-replies', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', replies_json: [''] });
    fetchJson('/api/wa/quick-replies').then(setReplies);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">💬 Quick Replies</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <input placeholder="Group Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2 w-full" />
        <textarea value={(editing.replies_json || []).join('\n')} onChange={e => setEditing({ ...editing, replies_json: e.target.value.split('\n').filter(Boolean) })} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="5" placeholder="One reply per line" />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-green-600 text-white rounded">Save</button>
      </div>
      {replies.map(r => (
        <div key={r.id} className="bg-white p-3 rounded-lg shadow">
          <span className="font-medium">{r.name}</span>
          <div className="flex flex-wrap gap-2 mt-2">
            {(JSON.parse(r.replies_json) || []).map((reply, i) => <span key={i} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">{reply}</span>)}
          </div>
        </div>
      ))}
    </div>
  );
}

export function WAFlowsManager() {
  const [flows, setFlows] = useState([]);
  const [editing, setEditing] = useState({ name: '', flow_json: {}, trigger_keywords: [] });
  useEffect(() => { fetchJson('/api/wa/flows').then(setFlows); }, []);
  const save = async (data) => {
    await fetchJson('/api/wa/flows', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', flow_json: {}, trigger_keywords: [] });
    fetchJson('/api/wa/flows').then(setFlows);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🔄 WhatsApp Flows</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <input placeholder="Flow Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Trigger Keywords (comma separated)" value={(editing.trigger_keywords || []).join(', ')} onChange={e => setEditing({ ...editing, trigger_keywords: e.target.value.split(',').map(k => k.trim()).filter(Boolean) })} className="border rounded px-3 py-2" />
        </div>
        <textarea value={JSON.stringify(editing.flow_json, null, 2)} onChange={e => { try { setEditing({ ...editing, flow_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="8" />
        <button onClick={() => save(editing)} className="px-4 py-2 bg-green-600 text-white rounded">Save Flow</button>
      </div>
      {flows.map(f => (
        <div key={f.id} className="bg-white p-3 rounded-lg shadow">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">{f.name}</h3>
            <div className="flex gap-1">
              {(JSON.parse(f.trigger_keywords) || []).map(k => <span key={k} className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">{k}</span>)}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function WAQRCodes() {
  const [codes, setCodes] = useState([]);
  const [editing, setEditing] = useState({ name: 'New QR', qr_data: 'https://wa.me/' });
  useEffect(() => { fetchJson('/api/wa/qr-codes').then(setCodes); }, []);
  const save = async (data) => {
    await fetchJson('/api/wa/qr-codes', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: 'New QR', qr_data: 'https://wa.me/' });
    fetchJson('/api/wa/qr-codes').then(setCodes);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📲 QR Codes</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="WhatsApp Link" value={editing.qr_data} onChange={e => setEditing({ ...editing, qr_data: e.target.value })} className="border rounded px-3 py-2" />
        </div>
        <button onClick={() => save(editing)} className="px-4 py-2 bg-green-600 text-white rounded">Generate QR</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {codes.map(c => (
          <div key={c.id} className="bg-white p-4 rounded-lg shadow text-center">
            <div className="w-32 h-32 mx-auto bg-gray-100 rounded flex items-center justify-center mb-2">
              {c.qr_data && <span className="text-xs font-mono break-all p-2">{c.qr_data.substring(0, 30)}</span>}
            </div>
            <p className="font-medium text-sm">{c.name}</p>
            <span className="text-xs text-gray-500">{c.scan_count} scans</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// FORM BUILDER ENHANCEMENTS
// ─────────────────────────────────────────────
export function FormTemplatesManager() {
  const [templates, setTemplates] = useState([]);
  const [editing, setEditing] = useState({ name: '', category: 'general', fields_json: [] });
  useEffect(() => { fetchJson('/api/form-templates').then(setTemplates); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/form-templates/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/form-templates', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', category: 'general', fields_json: [] });
    fetchJson('/api/form-templates').then(setTemplates);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/form-templates/${id}`, { method: 'DELETE' }); fetchJson('/api/form-templates').then(setTemplates); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📋 Form Templates</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <select value={editing.category} onChange={e => setEditing({ ...editing, category: e.target.value })} className="border rounded px-3 py-2">
            <option value="general">General</option><option value="contact">Contact</option><option value="registration">Registration</option><option value="survey">Survey</option><option value="order">Order</option>
          </select>
          <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded px-4">{editing.id ? 'Update' : 'Create'}</button>
        </div>
        <textarea value={JSON.stringify(editing.fields_json, null, 2)} onChange={e => { try { setEditing({ ...editing, fields_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="6" placeholder='[{"name": "email", "type": "email", "label": "Email", "required": true}]' />
      </div>
      <div className="space-y-2">
        {templates.map(t => (
          <div key={t.id} className="bg-white p-3 rounded-lg shadow flex items-center justify-between">
            <div><span className="font-medium">{t.name}</span><span className="text-xs bg-gray-100 px-2 py-1 rounded ml-2">{t.category}</span><span className="text-xs text-gray-400 ml-2">{t.use_count} uses</span></div>
            <div className="flex gap-2"><button onClick={() => setEditing(t)} className="text-sm text-brand-600">Edit</button><button onClick={() => remove(t.id)} className="text-sm text-red-600">Delete</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MEDIA LIBRARY
// ─────────────────────────────────────────────
export function MediaLibraryEnhanced() {
  const [media, setMedia] = useState([]);
  const [folders, setFolders] = useState([]);
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [editing, setEditing] = useState({ filename: '', file_url: '', file_type: 'image' });
  const [collections, setCollections] = useState([]);
  const [showCollections, setShowCollections] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams();
    if (selectedFolder !== 'all') p.set('folder_id', selectedFolder);
    Promise.all([fetchJson(`/api/media?${p}`), fetchJson('/api/media/folders'), fetchJson('/api/media/collections')]).then(([m, f, c]) => { setMedia(m); setFolders(f); setCollections(c); });
  }, [selectedFolder]);

  const save = async (data) => {
    await fetchJson('/api/media', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ filename: '', file_url: '', file_type: 'image' });
    refresh();
  };

  const refresh = () => {
    const p = new URLSearchParams();
    if (selectedFolder !== 'all') p.set('folder_id', selectedFolder);
    fetchJson(`/api/media?${p}`).then(setMedia);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📁 Media Library</h2>
      <div className="flex gap-3">
        <button onClick={() => setSelectedFolder('all')} className={`px-3 py-1 rounded text-sm ${selectedFolder === 'all' ? 'bg-brand-600 text-white' : 'bg-gray-200'}`}>All Files</button>
        {folders.map(f => (
          <button key={f.id} onClick={() => setSelectedFolder(f.id)} className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${selectedFolder === f.id ? 'bg-brand-600 text-white' : 'bg-gray-200'}`}>
            <div className="w-2 h-2 rounded-full" style={{ background: f.color }} />{f.name} <span className="text-xs opacity-70">({f.file_count})</span>
          </button>
        ))}
        <button onClick={() => setShowCollections(!showCollections)} className="ml-auto text-sm text-brand-600">Collections ({collections.length})</button>
      </div>
      {editing && (
        <div className="bg-white p-4 rounded-lg shadow space-y-3">
          <div className="grid grid-cols-4 gap-3">
            <input placeholder="Filename" value={editing.filename} onChange={e => setEditing({ ...editing, filename: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="File URL" value={editing.file_url} onChange={e => setEditing({ ...editing, file_url: e.target.value })} className="border rounded px-3 py-2" />
            <select value={editing.file_type} onChange={e => setEditing({ ...editing, file_type: e.target.value })} className="border rounded px-3 py-2">
              <option value="image">Image</option><option value="video">Video</option><option value="audio">Audio</option><option value="document">Document</option>
            </select>
            <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded">Add</button>
          </div>
          <textarea placeholder="Alt text, caption, tags..." value={editing.caption || ''} onChange={e => setEditing({ ...editing, caption: e.target.value })} className="w-full border rounded px-3 py-2" rows="2" />
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {media.map(m => (
          <div key={m.id} className="bg-white rounded-lg shadow overflow-hidden">
            {m.file_type === 'image' ? <img src={m.file_url} alt={m.alt_text} className="w-full h-24 object-cover" /> : <div className="w-full h-24 flex items-center justify-center bg-gray-100 text-xl">{m.file_type === 'video' ? '🎬' : m.file_type === 'audio' ? '🎵' : '📄'}</div>}
            <div className="p-2"><p className="text-xs truncate">{m.filename}</p></div>
          </div>
        ))}
      </div>
      {showCollections && (
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="font-bold mb-3">Collections</h3>
          <p className="text-sm text-gray-500">Create collections to group media for reuse across pages.</p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────
// E-COMMERCE ENHANCEMENTS
// ─────────────────────────────────────────────
export function CouponsManager() {
  const [coupons, setCoupons] = useState([]);
  const [editing, setEditing] = useState({ code: '', type: 'percentage', value: 10, min_amount: 0 });
  useEffect(() => { fetchJson('/api/coupons').then(setCoupons); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/coupons/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/coupons', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ code: '', type: 'percentage', value: 10, min_amount: 0 });
    fetchJson('/api/coupons').then(setCoupons);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/coupons/${id}`, { method: 'DELETE' }); fetchJson('/api/coupons').then(setCoupons); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🎟️ Coupons & Discounts</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-5 gap-3">
          <input placeholder="Code" value={editing.code} onChange={e => setEditing({ ...editing, code: e.target.value.toUpperCase() })} className="border rounded px-3 py-2 uppercase" />
          <select value={editing.type} onChange={e => setEditing({ ...editing, type: e.target.value })} className="border rounded px-3 py-2"><option value="percentage">Percentage %</option><option value="fixed">Fixed $</option></select>
          <input type="number" placeholder="Value" value={editing.value} onChange={e => setEditing({ ...editing, value: Number(e.target.value) })} className="border rounded px-3 py-2" />
          <input type="number" placeholder="Min Amount" value={editing.min_amount} onChange={e => setEditing({ ...editing, min_amount: Number(e.target.value) })} className="border rounded px-3 py-2" />
          <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded px-4">{editing.id ? 'Update' : 'Create'}</button>
        </div>
        <div className="grid grid-cols-4 gap-3">
          <input type="number" placeholder="Max Discount" value={editing.max_discount || ''} onChange={e => setEditing({ ...editing, max_discount: Number(e.target.value) })} className="border rounded px-3 py-2" />
          <input type="number" placeholder="Usage Limit (0=unlimited)" value={editing.usage_limit || ''} onChange={e => setEditing({ ...editing, usage_limit: Number(e.target.value) })} className="border rounded px-3 py-2" />
          <input type="datetime-local" value={editing.expires_at || ''} onChange={e => setEditing({ ...editing, expires_at: e.target.value })} className="border rounded px-3 py-2" />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!editing.is_active} onChange={e => setEditing({ ...editing, is_active: e.target.checked })} /> Active</label>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Code</th><th className="p-3 text-left">Type</th><th className="p-3 text-left">Value</th><th className="p-3 text-left">Used</th><th className="p-3 text-left">Expires</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody>
            {coupons.map(c => (
              <tr key={c.id} className="border-t">
                <td className="p-3 font-mono font-bold">{c.code}</td>
                <td className="p-3"><span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">{c.type}</span></td>
                <td className="p-3">{c.type === 'percentage' ? `${c.value}%` : `$${c.value}`}</td>
                <td className="p-3">{c.usage_count}/{c.usage_limit || '∞'}</td>
                <td className="p-3 text-xs">{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : 'Never'}</td>
                <td className="p-3 flex gap-2"><button onClick={() => save(c)} className="text-sm text-brand-600">Edit</button><button onClick={() => remove(c.id)} className="text-sm text-red-600">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function TaxRatesManager() {
  const [rates, setRates] = useState([]);
  const [editing, setEditing] = useState({ name: '', rate: 0, country: '', state: '' });
  useEffect(() => { fetchJson('/api/taxes').then(setRates); }, []);
  const save = async (data) => {
    await fetchJson('/api/taxes', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', rate: 0, country: '', state: '' });
    fetchJson('/api/taxes').then(setRates);
  };
  const remove = async (id) => { if (!confirm('Delete?')) return; await fetchJson(`/api/taxes/${id}`, { method: 'DELETE' }); fetchJson('/api/taxes').then(setRates); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">💰 Tax Rates</h2>
      <div className="bg-white p-4 rounded-lg shadow grid grid-cols-5 gap-3">
        <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
        <input type="number" placeholder="Rate %" value={editing.rate} onChange={e => setEditing({ ...editing, rate: Number(e.target.value) })} className="border rounded px-3 py-2" />
        <input placeholder="Country" value={editing.country} onChange={e => setEditing({ ...editing, country: e.target.value })} className="border rounded px-3 py-2" />
        <input placeholder="State" value={editing.state} onChange={e => setEditing({ ...editing, state: e.target.value })} className="border rounded px-3 py-2" />
        <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded px-4">Add</button>
      </div>
      <div className="bg-white rounded-lg shadow divide-y">
        {rates.map(r => (
          <div key={r.id} className="p-3 flex items-center justify-between">
            <div><span className="font-medium">{r.name}</span><span className="text-sm text-gray-500 ml-2">{r.rate}%</span>{r.country && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded ml-2">{r.country}{r.state ? `, ${r.state}` : ''}</span>}</div>
            <button onClick={() => remove(r.id)} className="text-sm text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InvoicesManager() {
  const [invoices, setInvoices] = useState([]);
  const [editing, setEditing] = useState({});
  useEffect(() => { fetchJson('/api/invoices').then(setInvoices); }, []);
  const save = async (data) => {
    const result = await fetchJson('/api/invoices', { method: 'POST', body: JSON.stringify(data) });
    setEditing({});
    fetchJson('/api/invoices').then(setInvoices);
    alert(`Invoice ${result.invoice_number} created!`);
  };
  const statusChange = async (id, status) => { await fetchJson(`/api/invoices/${id}`, { method: 'PUT', body: JSON.stringify({ status }) }); fetchJson('/api/invoices').then(setInvoices); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🧾 Invoices</h2>
      {editing.customer_name && (
        <div className="bg-white p-5 rounded-lg shadow space-y-3">
          <h3 className="font-bold">New Invoice</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Customer Name" value={editing.customer_name || ''} onChange={e => setEditing({ ...editing, customer_name: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Email" value={editing.customer_email || ''} onChange={e => setEditing({ ...editing, customer_email: e.target.value })} className="border rounded px-3 py-2" />
            <input type="number" placeholder="Total" value={editing.total || ''} onChange={e => setEditing({ ...editing, total: Number(e.target.value) })} className="border rounded px-3 py-2" />
            <input type="date" value={editing.due_date || ''} onChange={e => setEditing({ ...editing, due_date: e.target.value })} className="border rounded px-3 py-2" />
          </div>
          <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Create Invoice</button>
        </div>
      )}
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Invoice #</th><th className="p-3 text-left">Customer</th><th className="p-3 text-left">Total</th><th className="p-3 text-left">Status</th><th className="p-3">Actions</th></tr>
          </thead>
          <tbody>
            {invoices.map(inv => (
              <tr key={inv.id} className="border-t">
                <td className="p-3 font-mono text-xs">{inv.invoice_number}</td>
                <td className="p-3">{inv.customer_name}</td>
                <td className="p-3">${inv.total}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${inv.status === 'paid' ? 'bg-green-100 text-green-800' : inv.status === 'sent' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100'}`}>{inv.status}</span></td>
                <td className="p-3">
                  {inv.status === 'draft' && <button onClick={() => statusChange(inv.id, 'sent')} className="text-xs text-brand-600">Send</button>}
                  {inv.status === 'sent' && <button onClick={() => statusChange(inv.id, 'paid')} className="text-xs text-green-600">Mark Paid</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN PANEL ENHANCEMENTS
// ─────────────────────────────────────────────
export function AdminRolesManager() {
  const [roles, setRoles] = useState([]);
  const [editing, setEditing] = useState({ name: '', description: '', permissions_json: {} });
  useEffect(() => { fetchJson('/api/admin/roles').then(setRoles); }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/admin/roles/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/admin/roles', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', description: '', permissions_json: {} });
    fetchJson('/api/admin/roles').then(setRoles);
  };
  const remove = async (id) => { if (!confirm('Delete role?')) return; await fetchJson(`/api/admin/roles/${id}`, { method: 'DELETE' }); fetchJson('/api/admin/roles').then(setRoles); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🔐 Admin Roles</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <input placeholder="Role Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Description" value={editing.description} onChange={e => setEditing({ ...editing, description: e.target.value })} className="border rounded px-3 py-2" />
          <button onClick={() => save(editing)} className="bg-brand-600 text-white rounded px-4">{editing.id ? 'Update' : 'Create'}</button>
        </div>
        <textarea value={JSON.stringify(editing.permissions_json, null, 2)} onChange={e => { try { setEditing({ ...editing, permissions_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="4" placeholder='{"pages": "write", "bookings": "read", "crm": "admin"}' />
      </div>
      <div className="space-y-2">
        {roles.map(r => (
          <div key={r.id} className="bg-white p-4 rounded-lg shadow flex items-center justify-between">
            <div><h3 className="font-semibold">{r.name}</h3><p className="text-sm text-gray-500">{r.description}</p><pre className="text-xs text-gray-600 mt-1 overflow-auto">{JSON.stringify(JSON.parse(r.permissions_json), null, 2)}</pre></div>
            <div className="flex gap-2"><button onClick={() => setEditing(r)} className="text-sm text-brand-600">Edit</button><button onClick={() => remove(r.id)} className="text-sm text-red-600">Delete</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminUsersManager() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [editing, setEditing] = useState({ name: '', email: '', password: '', role_id: '' });
  useEffect(() => {
    Promise.all([fetchJson('/api/admin/users'), fetchJson('/api/admin/roles')]).then(([u, r]) => { setUsers(u); setRoles(r); });
  }, []);
  const save = async (data) => {
    if (data.id) await fetchJson(`/api/admin/users/${data.id}`, { method: 'PUT', body: JSON.stringify(data) });
    else await fetchJson('/api/admin/users', { method: 'POST', body: JSON.stringify(data) });
    setEditing({ name: '', email: '', password: '', role_id: '' });
    fetchJson('/api/admin/users').then(setUsers);
  };
  const remove = async (id) => { if (!confirm('Delete user?')) return; await fetchJson(`/api/admin/users/${id}`, { method: 'DELETE' }); fetchJson('/api/admin/users').then(setUsers); };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">👤 Admin Users</h2>
      {editing && (
        <div className="bg-white p-4 rounded-lg shadow space-y-3">
          <div className="grid grid-cols-4 gap-3">
            <input placeholder="Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Email" value={editing.email} onChange={e => setEditing({ ...editing, email: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Password" type="password" value={editing.password} onChange={e => setEditing({ ...editing, password: e.target.value })} className="border rounded px-3 py-2" />
            <select value={editing.role_id} onChange={e => setEditing({ ...editing, role_id: Number(e.target.value) || '' })} className="border rounded px-3 py-2">
              <option value="">No Role</option>
              {roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="flex gap-2">
            <button onClick={() => save(editing)} className="px-4 py-2 bg-brand-600 text-white rounded">Save User</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded">Cancel</button>
          </div>
        </div>
      )}
      <div className="bg-white rounded-lg shadow divide-y">
        {users.map(u => (
          <div key={u.id} className="p-3 flex items-center justify-between">
            <div><span className="font-medium">{u.name}</span><span className="text-sm text-gray-500 ml-2">{u.email}</span><span className="text-xs bg-gray-100 px-2 py-0.5 rounded ml-2">{u.role_name || 'No role'}</span><span className="text-xs text-gray-400 ml-2">{u.timezone} • {u.language}</span></div>
            <div className="flex gap-2"><button onClick={() => setEditing(u)} className="text-sm text-brand-600">Edit</button><button onClick={() => remove(u.id)} className="text-sm text-red-600">Delete</button></div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AuditLogsViewer() {
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState({ action: '', entity_type: '' });
  useEffect(() => {
    const p = new URLSearchParams(filter);
    fetchJson(`/api/audit/logs?${p}`).then(setLogs);
  }, [filter]);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📋 Audit Logs</h2>
      <div className="bg-white p-4 rounded-lg shadow flex gap-3">
        <input placeholder="Action..." value={filter.action} onChange={e => setFilter({ ...filter, action: e.target.value })} className="border rounded px-3 py-2 flex-1" />
        <input placeholder="Entity type..." value={filter.entity_type} onChange={e => setFilter({ ...filter, entity_type: e.target.value })} className="border rounded px-3 py-2 flex-1" />
      </div>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Time</th><th className="p-3 text-left">User</th><th className="p-3 text-left">Action</th><th className="p-3 text-left">Entity</th><th className="p-3 text-left">Details</th></tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.id} className="border-t">
                <td className="p-3 text-xs">{new Date(l.created_at).toLocaleString()}</td>
                <td className="p-3">{l.user_name || 'System'}</td>
                <td className="p-3"><span className="text-xs px-2 py-1 bg-blue-100 text-blue-800 rounded">{l.action}</span></td>
                <td className="p-3">{l.entity_type}</td>
                <td className="p-3 text-xs text-gray-600">{l.new_values ? JSON.stringify(JSON.parse(l.new_values)).substring(0, 50) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!logs.length && <p className="p-8 text-center text-gray-500">No logs yet</p>}
      </div>
    </div>
  );
}

export function AdminExportImport() {
  const [importing, setImporting] = useState(false);
  const exportData = async (type) => {
    const r = await fetch(`${API}/admin/export?type=${type}`);
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${type}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const doImport = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImporting(true);
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      const type = prompt('Import type: pages, leads, contacts, blog_posts, products') || 'pages';
      const r = await fetchJson(`${API}/admin/import`, { method: 'POST', body: JSON.stringify({ type, data }) });
      alert(`Imported ${r.imported} records`);
    } catch (err) {
      alert('Import failed: ' + err.message);
    }
    setImporting(false);
  };
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📥 Export / Import</h2>
      <div className="bg-white p-5 rounded-lg shadow space-y-4">
        <div>
          <h3 className="font-semibold mb-3">Export Data</h3>
          <div className="flex flex-wrap gap-3">
            {['pages', 'leads', 'contacts', 'bookings', 'blog_posts', 'products'].map(type => (
              <button key={type} onClick={() => exportData(type)} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">{type}</button>
            ))}
          </div>
        </div>
        <div>
          <h3 className="font-semibold mb-3">Import Data</h3>
          <label className="block">
            <span className="text-sm text-gray-600">Upload JSON file</span>
            <input type="file" accept=".json" onChange={doImport} disabled={importing} className="mt-1 block w-full text-sm" />
          </label>
          <p className="text-xs text-gray-500 mt-1">JSON array of objects. 'id' and timestamps are auto-removed during import.</p>
        </div>
      </div>
    </div>
  );
}
