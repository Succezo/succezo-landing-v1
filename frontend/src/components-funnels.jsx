/**
 * Funnel Builder — Visual sales funnel creation and analytics
 * Step types: landing, opt-in, upsell, downsell, order, thank-you
 * Features: A/B testing, conversion tracking, analytics, UTM tracking,
 *           redirect flows, integration with forms/bookings/payments
 */
import React, { useState, useEffect, useCallback } from 'react';

const API = '/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
  return r.json();
};

const STEP_TYPES = [
  { type: 'landing', label: 'Landing Page', icon: '🏠', color: 'bg-blue-500' },
  { type: 'optin', label: 'Opt-In Form', icon: '📋', color: 'bg-green-500' },
  { type: 'upsell', label: 'Upsell Offer', icon: '⬆️', color: 'bg-purple-500' },
  { type: 'downsell', label: 'Downsell Offer', icon: '⬇️', color: 'bg-amber-500' },
  { type: 'order', label: 'Order / Payment', icon: '💳', color: 'bg-red-500' },
  { type: 'thankyou', label: 'Thank You Page', icon: '✅', color: 'bg-emerald-500' },
  { type: 'video', label: 'Video VSL', icon: '🎬', color: 'bg-pink-500' },
  { type: 'quiz', label: 'Quiz / Survey', icon: '❓', color: 'bg-cyan-500' },
  { type: 'calendar', label: 'Booking Page', icon: '📅', color: 'bg-indigo-500' },
  { type: 'redirect', label: 'Redirect', icon: '🔗', color: 'bg-gray-500' },
];

export default function FunnelDashboard() {
  const [funnels, setFunnels] = useState([]);
  const [view, setView] = useState('list');
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadFunnels(); }, []);

  const loadFunnels = async () => {
    setLoading(true);
    try { setFunnels(await api(`${API}/funnels`)); } catch (e) { console.error(e); }
    setLoading(false);
  };

  const selected = funnels.find(f => f.id === selectedId);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">🔄 Funnel Builder</h2>
        <button onClick={() => setView('create')} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ New Funnel</button>
      </div>
      {view === 'list' && (
        <>
          {loading && <div className="text-center py-8 text-gray-400">Loading...</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {funnels.map(f => (
              <div key={f.id} onClick={() => { setSelectedId(f.id); setView('detail'); }} className="bg-white rounded-lg shadow p-5 cursor-pointer hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-lg">{f.name}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-xs ${f.status === 'active' ? 'bg-green-100 text-green-700' : f.status === 'draft' ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>{f.status}</span>
                </div>
                <p className="text-sm text-gray-500 mb-3">{f.description || 'No description'}</p>
                <div className="text-xs text-gray-400">{new Date(f.updated_at).toLocaleDateString()}</div>
              </div>
            ))}
            {funnels.length === 0 && <p className="text-gray-400 text-center py-8 col-span-full">No funnels yet. Create your first funnel!</p>}
          </div>
        </>
      )}
      {view === 'create' && <CreateFunnel onSave={() => { loadFunnels(); setView('list'); }} onCancel={() => setView('list')} />}
      {view === 'detail' && selected && (
        <FunnelDetail funnel={selected} onBack={() => { setView('list'); setSelectedId(null); }} refresh={loadFunnels} />
      )}
    </div>
  );
}

// ── Create Funnel ────────────────────────────────────────────

function CreateFunnel({ onSave, onCancel }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [settings, setSettings] = useState({ track_ip: true, track_utm: true, require_cookie_consent: false });

  const submit = async (e) => {
    e.preventDefault();
    const result = await api(`${API}/funnels`, { method: 'POST', body: JSON.stringify({ name, description, settings }), headers: { 'Content-Type': 'application/json' } });
    onSave();
  };

  return (
    <form onSubmit={submit} className="bg-white rounded-lg shadow p-8 max-w-xl">
      <h3 className="text-xl font-semibold mb-4">Create New Funnel</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Funnel Name</label>
          <input className="border rounded-lg px-4 py-2 w-full" value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Webinar Registration Funnel" required />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea className="border rounded-lg px-4 py-2 w-full" rows={3} value={description} onChange={e => setDescription(e.target.value)} placeholder="What does this funnel do?" />
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.track_ip} onChange={e => setSettings({...settings, track_ip: e.target.checked})} /> Track IP Addresses</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings.track_utm} onChange={e => setSettings({...settings, track_utm: e.target.checked})} /> Track UTM Parameters</label>
      </div>
      <div className="flex gap-2 mt-6">
        <button type="submit" className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700">Create Funnel</button>
        <button type="button" onClick={onCancel} className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:bg-gray-400">Cancel</button>
      </div>
    </form>
  );
}

// ── Funnel Detail ────────────────────────────────────────────

function FunnelDetail({ funnel, onBack, refresh }) {
  const [detail, setDetail] = useState(null);
  const [tab, setTab] = useState('steps');
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    api(`${API}/funnels/${funnel.id}`).then(d => setDetail(d)).catch(console.error);
    api(`${API}/funnels/${funnel.id}/analytics`).then(a => setAnalytics(a)).catch(() => {});
  }, [funnel.id]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <button onClick={onBack} className="text-gray-500 hover:text-gray-700 text-sm">← Back</button>
        <h3 className="text-xl font-semibold">{funnel.name}</h3>
        <span className={`px-2 py-0.5 rounded-full text-xs ${funnel.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{funnel.status}</span>
        <div className="ml-auto flex gap-2">
          <FunnelActions funnel={funnel} onRefresh={refresh} />
        </div>
      </div>

      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg">
        {[
          { id: 'steps', label: 'Steps', icon: '📋' },
          { id: 'ab', label: 'A/B Tests', icon: '🧪' },
          { id: 'analytics', label: 'Analytics', icon: '📊' },
          { id: 'conversions', label: 'Conversions', icon: '💰' },
          { id: 'events', label: 'Event Log', icon: '📝' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-3 py-2 rounded-md text-sm font-medium ${tab === t.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600'}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'steps' && detail && (
        <StepsBuilder funnel={detail} onRefresh={refresh} />
      )}
      {tab === 'ab' && detail && (
        <ABTestsBuilder funnel={detail} onRefresh={refresh} />
      )}
      {tab === 'analytics' && analytics && (
        <FunnelAnalytics analytics={analytics} />
      )}
      {tab === 'conversions' && (
        <ConversionsTable funnelId={funnel.id} />
      )}
      {tab === 'events' && (
        <EventsTable funnelId={funnel.id} />
      )}
    </div>
  );
}

function FunnelActions({ funnel, onRefresh }) {
  const [showToggle, setShowToggle] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const toggleStatus = async () => {
    const newStatus = funnel.status === 'active' ? 'draft' : 'active';
    await api(`${API}/funnels/${funnel.id}`, { method: 'PUT', body: JSON.stringify({ status: newStatus }), headers: { 'Content-Type': 'application/json' } });
    onRefresh();
  };

  const handleDelete = async () => {
    await api(`${API}/funnels/${funnel.id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <>
      <button onClick={toggleStatus} className={`text-sm px-3 py-1.5 rounded ${funnel.status === 'active' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
        {funnel.status === 'active' ? '⏸ Pause' : '▶ Activate'}
      </button>
      <button onClick={handleDelete} className="text-sm bg-red-100 text-red-700 px-3 py-1.5 rounded hover:bg-red-200">Delete</button>
    </>
  );
}

// ── Steps Builder ────────────────────────────────────────────

function StepsBuilder({ funnel, onRefresh }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ step_type: 'landing', title: '', page_id: '', content: {}, settings: {} });
  const steps = funnel.steps || [];

  const submit = async (e) => {
    e.preventDefault();
    await api(`${API}/funnels/${funnel.id}/steps`, { method: 'POST', body: JSON.stringify(form), headers: { 'Content-Type': 'application/json' } });
    setShow(false); setForm({ step_type: 'landing', title: '', page_id: '', content: {}, settings: {} });
    onRefresh();
  };

  const updateStep = async (step, updates) => {
    await api(`${API}/funnel-steps/${step.id}`, { method: 'PUT', body: JSON.stringify({ ...updates, sort_order: step.sort_order }), headers: { 'Content-Type': 'application/json' } });
    onRefresh();
  };

  const delStep = async (id) => {
    if (!confirm('Remove this step?')) return;
    await api(`${API}/funnel-steps/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  const moveStep = async (step, direction) => {
    const idx = steps.findIndex(s => s.id === step.id);
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= steps.length) return;
    const other = steps[newIdx];
    await updateStep(step, { sort_order: other.sort_order });
    await updateStep(other, { sort_order: step.sort_order });
    onRefresh();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold">Funnel Steps</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add Step</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select className="border rounded px-3 py-2" value={form.step_type} onChange={e => setForm({...form, step_type: e.target.value})}>
              {STEP_TYPES.map(t => <option key={t.type} value={t.type}>{t.icon} {t.label}</option>)}
            </select>
            <input className="border rounded px-3 py-2" placeholder="Step Title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} required />
          </div>
          <input className="border rounded px-3 py-2 w-full" placeholder="Associated Page ID (optional)" value={form.page_id} onChange={e => setForm({...form, page_id: e.target.value})} />
          <textarea className="border rounded px-3 py-2 w-full" rows={2} placeholder="Content (JSON)" value={typeof form.content === 'string' ? form.content : JSON.stringify(form.content)} onChange={e => setForm({...form, content: e.target.value})} />
          <div className="flex gap-2">
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Add Step</button>
            <button type="button" onClick={() => setShow(false)} className="bg-gray-300 px-4 py-2 rounded">Cancel</button>
          </div>
        </form>
      )}
      <div className="space-y-0">
        {steps.map((step, idx) => {
          const st = STEP_TYPES.find(t => t.type === step.step_type) || STEP_TYPES[0];
          return (
            <div key={step.id} className="flex items-center gap-4 p-4 border-b hover:bg-gray-50">
              <div className="flex flex-col gap-1">
                <button onClick={() => moveStep(step, -1)} disabled={idx === 0} className="text-gray-400 hover:text-gray-600 disabled:opacity-30">↑</button>
                <button onClick={() => moveStep(step, 1)} disabled={idx === steps.length - 1} className="text-gray-400 hover:text-gray-600 disabled:opacity-30">↓</button>
              </div>
              <div className={`w-10 h-10 ${st.color} rounded-lg flex items-center justify-center text-white text-lg`}>{st.icon}</div>
              <div className="flex-1">
                <span className="font-medium">{step.title}</span>
                <span className="text-sm text-gray-400 ml-2">({st.label})</span>
                <span className="text-xs text-gray-300 ml-2">Step {idx + 1}</span>
              </div>
              <span className={`px-2 py-0.5 rounded text-xs ${step.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{step.active ? 'Active' : 'Inactive'}</span>
              <button onClick={() => updateStep(step, { active: !step.active })} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">Toggle</button>
              <button onClick={() => delStep(step.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Remove</button>
            </div>
          );
        })}
        {steps.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-lg mb-2">No steps yet</p>
            <p className="text-sm">Add your first step to start building the funnel.</p>
          </div>
        )}
      </div>
      <div className="bg-indigo-50 rounded-lg p-4 mt-4">
        <p className="text-sm text-indigo-800"><strong>Public URL:</strong> <code className="bg-white px-2 py-1 rounded text-xs">{window.location.origin}/f/{funnel.id}</code></p>
      </div>
    </div>
  );
}

// ── A/B Tests Builder ────────────────────────────────────────

function ABTestsBuilder({ funnel, onRefresh }) {
  const tests = funnel.abTests || [];
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', step_id: '' });

  const submit = async (e) => {
    e.preventDefault();
    await api(`${API}/funnel-ab-tests`, { method: 'POST', body: JSON.stringify({ ...form, funnel_id: funnel.id }), headers: { 'Content-Type': 'application/json' } });
    setShow(false); setForm({ name: '', step_id: '' });
    onRefresh();
  };

  const addVariant = async (testId) => {
    const name = prompt('Variant name (e.g., B):');
    if (!name) return;
    const content = prompt('Variant content (JSON):', '{}');
    await api(`${API}/funnel-ab-variants`, { method: 'POST', body: JSON.stringify({ test_id: testId, name, content: JSON.parse(content || '{}'), weight: 50 }), headers: { 'Content-Type': 'application/json' } });
    onRefresh();
  };

  const deleteTest = async (id) => {
    if (!confirm('Delete this A/B test?')) return;
    await api(`${API}/funnel-ab-tests/${id}`, { method: 'DELETE' });
    onRefresh();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold">A/B Tests</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ New Test</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Test Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <select className="border rounded px-3 py-2" value={form.step_id} onChange={e => setForm({...form, step_id: e.target.value})}>
            <option value="">All Steps</option>
            {funnel.steps?.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-2">Create Test</button>
        </form>
      )}
      {tests.length === 0 && <p className="text-gray-400 text-center py-8">No A/B tests yet.</p>}
      <div className="space-y-4">
        {tests.map(t => {
          const totalVis = t.variants?.reduce((s, v) => s + v.visitors, 0) || 0;
          return (
            <div key={t.id} className="bg-white rounded-lg shadow p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h4 className="font-semibold">{t.name}</h4>
                  <p className="text-sm text-gray-500">Status: {t.status} {t.confidence > 0 && `· Confidence: ${t.confidence}%`}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => addVariant(t.id)} className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded">+ Variant</button>
                  <button onClick={() => deleteTest(t.id)} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded">Delete</button>
                </div>
              </div>
              {t.variants && t.variants.length > 0 && (
                <div className="flex gap-3">
                  {t.variants.map(v => {
                    const convRate = v.visitors > 0 ? ((v.conversions / v.visitors) * 100).toFixed(2) : 0;
                    return (
                      <div key={v.id} className="flex-1 bg-gray-50 rounded p-3">
                        <div className="font-medium">{v.name}</div>
                        <div className="text-sm text-gray-500">Visitors: {v.visitors} · Conversions: {v.conversions}</div>
                        <div className="text-lg font-bold text-indigo-600">{convRate}%</div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                          <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${totalVis > 0 ? (v.visitors / totalVis) * 100 : 0}%` }}></div>
                        </div>
                        <div className="text-xs text-gray-400 mt-1">Weight: {v.weight}%</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Funnel Analytics ─────────────────────────────────────────

function FunnelAnalytics({ analytics }) {
  const { totalVisitors, totalConversions, conversionRate, totalRevenue, byStep, byEventType, byDay, sourceBreakdown } = analytics || {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Visitors" value={totalVisitors || 0} icon="👥" color="bg-blue-500" />
        <StatCard label="Conversions" value={totalConversions || 0} icon="✅" color="bg-green-500" />
        <StatCard label="Conv. Rate" value={`${conversionRate || 0}%`} icon="📈" color="bg-purple-500" />
        <StatCard label="Revenue" value={`$${(totalRevenue || 0).toFixed(2)}`} icon="💰" color="bg-emerald-500" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Visitor Flow by Step</h3>
          {byStep && byStep.map((s, i) => (
            <div key={i} className="flex items-center gap-3 mb-2">
              <span className="w-6 text-center text-xs text-gray-400">{i + 1}</span>
              <span className="text-sm flex-1 truncate">{s.title}</span>
              <span className="font-medium">{s.visitors}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Events Breakdown</h3>
          {byEventType && byEventType.map(e => (
            <div key={e.event_type} className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">{e.event_type}</span>
              <span className="font-medium">{e.count}</span>
            </div>
          ))}
        </div>
      </div>
      {byDay && byDay.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Daily Visitors</h3>
          <div className="flex items-end gap-1 h-32">
            {byDay.map(d => {
              const max = Math.max(...byDay.map(x => x.visitors), 1);
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-indigo-500 rounded-t" style={{ height: `${(d.visitors / max) * 100}%`, minHeight: '2px' }}></div>
                  <span className="text-[10px] text-gray-400">{new Date(d.day).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {sourceBreakdown && sourceBreakdown.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold mb-4">Traffic Sources</h3>
          <div className="space-y-2">
            {sourceBreakdown.map(s => (
              <div key={s.utm_source} className="flex items-center justify-between">
                <span className="text-sm">{s.utm_source}</span>
                <span className="font-medium">{s.visitors} visitors</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, icon, color }) {
  return (
    <div className={`${color} text-white rounded-lg p-4 shadow-lg`}>
      <div className="text-2xl mb-1">{icon}</div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm opacity-80">{label}</div>
    </div>
  );
}

// ── Conversions Table ────────────────────────────────────────

function ConversionsTable({ funnelId }) {
  const [conversions, setConversions] = useState([]);
  useEffect(() => { api(`${API}/funnels/${funnelId}/conversions`).then(setConversions).catch(() => {}); }, [funnelId]);
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="text-left px-4 py-2">Visitor</th>
            <th className="text-left px-4 py-2">Type</th>
            <th className="text-left px-4 py-2">Value</th>
            <th className="text-left px-4 py-2">Date</th>
          </tr>
        </thead>
        <tbody>
          {conversions.map(c => (
            <tr key={c.id} className="border-t">
              <td className="px-4 py-2 font-mono text-xs">{c.visitor_id}</td>
              <td className="px-4 py-2 capitalize">{c.conversion_type}</td>
              <td className="px-4 py-2">${c.value}</td>
              <td className="px-4 py-2 text-xs">{new Date(c.created_at).toLocaleString()}</td>
            </tr>
          ))}
          {conversions.length === 0 && <tr><td colSpan={4} className="text-center py-8 text-gray-400">No conversions yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Events Table ─────────────────────────────────────────────

function EventsTable({ funnelId }) {
  const [events, setEvents] = useState([]);
  useEffect(() => { api(`${API}/funnels/${funnelId}/analytics`).then(a => {
    // events endpoint
    fetch(`${API}/funnel_events?funnel_id=${funnelId}&limit=50`).then(r => r.json()).then(setEvents).catch(() => {});
  }).catch(() => {}); }, [funnelId]);

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="text-left px-4 py-2">Event</th>
            <th className="text-left px-4 py-2">Visitor</th>
            <th className="text-left px-4 py-2">Source</th>
            <th className="text-left px-4 py-2">UTM</th>
            <th className="text-left px-4 py-2">Date</th>
          </tr>
        </thead>
        <tbody>
          {events.map(ev => (
            <tr key={ev.id} className="border-t">
              <td className="px-4 py-2">{ev.event_type}</td>
              <td className="px-4 py-2 font-mono text-xs">{ev.visitor_id}</td>
              <td className="px-4 py-2 text-xs">{ev.referrer || '-'}</td>
              <td className="px-4 py-2 text-xs">{ev.utm_source ? `${ev.utm_source}/${ev.utm_medium}` : '-'}</td>
              <td className="px-4 py-2 text-xs">{new Date(ev.created_at).toLocaleString()}</td>
            </tr>
          ))}
          {events.length === 0 && <tr><td colSpan={5} className="text-center py-8 text-gray-400">No events yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
