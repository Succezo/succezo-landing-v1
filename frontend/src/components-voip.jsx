/**
 * VoIP / SIP Integration — Complete phone system dashboard
 * Providers: Twilio, Plivo, Nexmo/Vonage, custom SIP
 * Features: Virtual numbers, SIP trunks, IVR, routing, queues,
 *           call logs, recordings, dispositions, dashboard stats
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

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'providers', label: 'Providers', icon: '🔌' },
  { id: 'numbers', label: 'Numbers', icon: '📞' },
  { id: 'trunks', label: 'SIP Trunks', icon: '🌐' },
  { id: 'ivr', label: 'IVR Builder', icon: '🎙️' },
  { id: 'routing', label: 'Routing', icon: '🔀' },
  { id: 'queues', label: 'Queues', icon: '📋' },
  { id: 'dispositions', label: 'Dispositions', icon: '🏷️' },
  { id: 'calls', label: 'Call Logs', icon: '📋' },
  { id: 'recordings', label: 'Recordings', icon: '🎵' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function VoipDashboard() {
  const [tab, setTab] = useState('dashboard');
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (t) => {
    setLoading(true);
    try {
      switch (t) {
        case 'dashboard': setData(await api(`${API}/voip/stats`)); break;
        case 'providers': setData({ providers: await api(`${API}/voip/providers`), settings: await api(`${API}/voip/settings`) }); break;
        case 'numbers': setData({ numbers: await api(`${API}/voip/numbers`), providers: await api(`${API}/voip/providers`) }); break;
        case 'trunks': setData(await api(`${API}/voip/trunks`)); break;
        case 'ivr': setData({ menus: await api(`${API}/voip/ivr/menus`) }); break;
        case 'routing': setData(await api(`${API}/voip/routing-rules`)); break;
        case 'queues': setData(await api(`${API}/voip/queues`)); break;
        case 'dispositions': setData(await api(`${API}/voip/dispositions`)); break;
        case 'calls': setData({ calls: await api(`${API}/voip/calls`) }); break;
        case 'recordings': setData(await api(`${API}/voip/recordings`)); break;
        case 'settings': setData(await api(`${API}/voip/settings`)); break;
        default: break;
      }
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { load(tab); }, [tab, load]);

  return (
    <div className="voip-dashboard">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">📞 VoIP / SIP Integration</h2>
      </div>
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-lg overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${tab === t.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-600 hover:text-gray-800'}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>
      {loading && <div className="text-center py-8 text-gray-400">Loading...</div>}
      <div className="tab-content">
        {tab === 'dashboard' && <DashboardTab data={data} />}
        {tab === 'providers' && <ProvidersTab data={data} refresh={() => load('providers')} />}
        {tab === 'numbers' && <NumbersTab data={data} refresh={() => load('numbers')} />}
        {tab === 'trunks' && <TrunksTab data={data} refresh={() => load('trunks')} />}
        {tab === 'ivr' && <IVRTab data={data} refresh={() => load('ivr')} />}
        {tab === 'routing' && <RoutingTab data={data} refresh={() => load('routing')} />}
        {tab === 'queues' && <QueuesTab data={data} refresh={() => load('queues')} />}
        {tab === 'dispositions' && <DispositionsTab data={data} refresh={() => load('dispositions')} />}
        {tab === 'calls' && <CallsTab data={data} refresh={() => load('calls')} />}
        {tab === 'recordings' && <RecordingsTab data={data} />}
        {tab === 'settings' && <SettingsTab data={data} refresh={load} />}
      </div>
    </div>
  );
}

// ── Dashboard ────────────────────────────────────────────────

function DashboardTab({ data }) {
  const statCards = [
    { label: 'Total Calls', value: data.totalCalls || 0, color: 'bg-blue-500', icon: '📞' },
    { label: 'Inbound', value: data.inbound || 0, color: 'bg-green-500', icon: '📥' },
    { label: 'Outbound', value: data.outbound || 0, color: 'bg-purple-500', icon: '📤' },
    { label: 'Answered', value: data.answered || 0, color: 'bg-emerald-500', icon: '✅' },
    { label: 'Missed', value: data.missed || 0, color: 'bg-red-500', icon: '❌' },
    { label: 'Avg Duration', value: formatDuration(data.avgDuration || 0), color: 'bg-amber-500', icon: '⏱️' },
    { label: 'Total Cost', value: `$${(data.totalCost || 0).toFixed(2)}`, color: 'bg-gray-700', icon: '💰' },
    { label: 'Conversion Rate', value: data.conversionRate ? `${data.conversionRate}%` : '0%', color: 'bg-teal-500', icon: '📈' },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {statCards.map(s => (
          <div key={s.label} className={`${s.color} text-white rounded-lg p-4 shadow-lg`}>
            <div className="text-2xl mb-1">{s.icon}</div>
            <div className="text-2xl font-bold">{s.value}</div>
            <div className="text-sm opacity-80">{s.label}</div>
          </div>
        ))}
      </div>
      <DispositionChart data={data.byDisposition} />
      <DailyChart data={data.byDay} />
    </div>
  );
}

function DispositionChart({ data }) {
  if (!data || !data.length) return null;
  const colors = ['bg-green-500','bg-blue-500','bg-amber-500','bg-red-500','bg-gray-500','bg-purple-500','bg-cyan-500','bg-gray-400','bg-gray-400','bg-emerald-400'];
  const total = data.reduce((s, d) => s + d.count, 0);
  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h3 className="text-lg font-semibold mb-4">Call Dispositions</h3>
      <div className="space-y-3">
        {data.map((d, i) => (
          <div key={d.disposition} className="flex items-center gap-3">
            <div className="w-32 text-sm text-gray-600 capitalize">{d.disposition.replace(/-/g, ' ')}</div>
            <div className="flex-1 bg-gray-100 rounded-full h-6 overflow-hidden">
              <div className={`${colors[i % colors.length]} h-full rounded-full transition-all`} style={{ width: `${total > 0 ? (d.count / total) * 100 : 0}%` }}></div>
            </div>
            <span className="text-sm font-medium w-16 text-right">{d.count}</span>
            <span className="text-sm text-gray-400 w-12 text-right">{total > 0 ? Math.round((d.count / total) * 100) : 0}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function DailyChart({ data }) {
  if (!data || !data.length) return null;
  const max = Math.max(...data.map(d => d.count));
  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">Daily Call Volume</h3>
      <div className="flex items-end gap-1 h-32">
        {data.map(d => (
          <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full bg-indigo-500 rounded-t hover:bg-indigo-600 transition-colors" style={{ height: `${max > 0 ? (d.count / max) * 100 : 0}%`, minHeight: '2px' }}></div>
            <span className="text-[10px] text-gray-400">{new Date(d.day).toLocaleDateString(undefined, { day: 'numeric' })}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatDuration(sec) {
  if (!sec) return '0:00';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

// ── Providers Tab ────────────────────────────────────────────

function ProvidersTab({ data, refresh }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', provider_type: 'twilio', account_sid: '', auth_token: '', api_key: '', api_secret: '', phone_number: '', base_url: '', webhook_url: '' });
  const providers = data.providers || [];
  const settings = data.settings || {};

  const submit = async (e) => {
    e.preventDefault();
    await api(`${API}/voip/providers`, { method: 'POST', body: JSON.stringify(form) });
    setForm({ name: '', provider_type: 'twilio', account_sid: '', auth_token: '', api_key: '', api_secret: '', phone_number: '', base_url: '', webhook_url: '' });
    setShow(false);
    refresh();
  };

  const update = async (id, updates) => {
    await api(`${API}/voip/providers/${id}`, { method: 'PUT', body: JSON.stringify(updates) });
    refresh();
  };

  const del = async (id) => {
    if (!confirm('Delete this provider?')) return;
    await api(`${API}/voip/providers/${id}`, { method: 'DELETE' });
    refresh();
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Phone Providers</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add Provider</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="border rounded px-3 py-2" placeholder="Provider Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            <select className="border rounded px-3 py-2" value={form.provider_type} onChange={e => setForm({...form, provider_type: e.target.value})}>
              <option value="twilio">Twilio</option>
              <option value="plivo">Plivo</option>
              <option value="nexmo">Nexmo / Vonage</option>
              <option value="custom">Custom</option>
            </select>
          </div>
          {form.provider_type === 'twilio' && (
            <div className="grid grid-cols-2 gap-3">
              <input className="border rounded px-3 py-2" placeholder="Account SID" value={form.account_sid} onChange={e => setForm({...form, account_sid: e.target.value})} required />
              <input className="border rounded px-3 py-2" placeholder="Auth Token" type="password" value={form.auth_token} onChange={e => setForm({...form, auth_token: e.target.value})} required />
            </div>
          )}
          {form.provider_type === 'plivo' && (
            <div className="grid grid-cols-2 gap-3">
              <input className="border rounded px-3 py-2" placeholder="Auth ID" value={form.api_key} onChange={e => setForm({...form, api_key: e.target.value})} required />
              <input className="border rounded px-3 py-2" placeholder="Auth Token" type="password" value={form.auth_token} onChange={e => setForm({...form, auth_token: e.target.value})} required />
            </div>
          )}
          {form.provider_type === 'nexmo' && (
            <div className="grid grid-cols-2 gap-3">
              <input className="border rounded px-3 py-2" placeholder="API Key" value={form.api_key} onChange={e => setForm({...form, api_key: e.target.value})} required />
              <input className="border rounded px-3 py-2" placeholder="API Secret" type="password" value={form.api_secret} onChange={e => setForm({...form, api_secret: e.target.value})} required />
            </div>
          )}
          <input className="border rounded px-3 py-2 w-full" placeholder="Phone Number (e.g. +1234567890)" value={form.phone_number} onChange={e => setForm({...form, phone_number: e.target.value})} />
          <input className="border rounded px-3 py-2 w-full" placeholder="Webhook URL (for incoming calls)" value={form.webhook_url} onChange={e => setForm({...form, webhook_url: e.target.value})} />
          <div className="flex gap-2">
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Save Provider</button>
            <button type="button" onClick={() => setShow(false)} className="bg-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-400">Cancel</button>
          </div>
        </form>
      )}
      <div className="space-y-3">
        {providers.length === 0 && <p className="text-gray-400 text-center py-8">No providers configured yet. Add one to get started.</p>}
        {providers.map(p => (
          <ProviderCard key={p.id} provider={p} onUpdate={update} onDelete={del} refresh={refresh} />
        ))}
      </div>
    </div>
  );
}

function ProviderCard({ provider, onUpdate, onDelete, refresh }) {
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ name: provider.name, phone_number: provider.phone_number, webhook_url: provider.webhook_url, active: provider.active });
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);

  const test = async () => {
    setTesting(true);
    try {
      const result = await api(`${API}/voip/providers/${provider.id}/test`, { method: 'POST' });
      setTestResult(result);
    } catch (e) {
      setTestResult({ success: false, error: e.message });
    }
    setTesting(false);
  };

  const save = (e) => { e.preventDefault(); onUpdate(provider.id, form); setEdit(false); };

  return (
    <div className="bg-white rounded-lg shadow p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">📡</span>
          <div>
            <h4 className="font-semibold">{provider.name}</h4>
            <p className="text-sm text-gray-500 capitalize">{provider.provider_type} {provider.phone_number && `· ${provider.phone_number}`}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${provider.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
            {provider.active ? 'Active' : 'Inactive'}
          </span>
          <button onClick={() => { setTestResult(null); test(); }} disabled={testing} className="text-xs bg-gray-100 px-3 py-1 rounded hover:bg-gray-200">
            {testing ? 'Testing...' : 'Test'}
          </button>
          <button onClick={() => setEdit(e => !e)} className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded hover:bg-indigo-200">Edit</button>
          <button onClick={() => onDelete(provider.id)} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200">Delete</button>
        </div>
      </div>
      {testResult && (
        <div className={`mt-3 p-3 rounded text-sm ${testResult.success ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {testResult.success ? '✓ Connection successful!' : `✗ ${testResult.error}`}
        </div>
      )}
      {edit && (
        <form onSubmit={save} className="mt-4 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
          <input className="border rounded px-3 py-2" value={form.phone_number} onChange={e => setForm({...form, phone_number: e.target.value})} />
          <input className="border rounded px-3 py-2 col-span-2" value={form.webhook_url} onChange={e => setForm({...form, webhook_url: e.target.value})} placeholder="Webhook URL" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.active} onChange={e => setForm({...form, active: e.target.checked})} />
            Active
          </label>
          <div className="flex gap-2">
            <button type="submit" className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">Save</button>
            <button type="button" onClick={() => setEdit(false)} className="bg-gray-300 px-3 py-1 rounded text-sm">Cancel</button>
          </div>
        </form>
      )}
    </div>
  );
}

// ── Numbers Tab ──────────────────────────────────────────────

function NumbersTab({ data, refresh }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ provider_id: '', number: '', country: 'US', number_type: 'local', capabilities: 'voice,sms', friendly_name: '', forward_to: '' });
  const numbers = data.numbers || [];
  const providers = data.providers || [];

  const submit = async (e) => {
    e.preventDefault();
    await api(`${API}/voip/numbers`, { method: 'POST', body: JSON.stringify(form) });
    setForm({ provider_id: '', number: '', country: 'US', number_type: 'local', capabilities: 'voice,sms', friendly_name: '', forward_to: '' });
    setShow(false);
    refresh();
  };

  const update = async (id, u) => { await api(`${API}/voip/numbers/${id}`, { method: 'PUT', body: JSON.stringify(u) }); refresh(); };
  const del = async (id) => { if (confirm('Delete number?')) { await api(`${API}/voip/numbers/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Virtual Numbers</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add Number</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <select className="border rounded px-3 py-2" value={form.provider_id} onChange={e => setForm({...form, provider_id: e.target.value})} required>
            <option value="">Select Provider</option>
            {providers.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <input className="border rounded px-3 py-2" placeholder="+1234567890" value={form.number} onChange={e => setForm({...form, number: e.target.value})} required />
          <select className="border rounded px-3 py-2" value={form.number_type} onChange={e => setForm({...form, number_type: e.target.value})}>
            <option value="local">Local</option>
            <option value="tollfree">Toll Free</option>
            <option value="mobile">Mobile</option>
          </select>
          <input className="border rounded px-3 py-2" placeholder="Forward to (number or ID)" value={form.forward_to} onChange={e => setForm({...form, forward_to: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-2">Save Number</button>
        </form>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {numbers.map(n => (
          <div key={n.id} className="bg-white rounded-lg shadow p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xl font-mono font-bold">{n.number}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs ${n.active ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{n.active ? 'Active' : 'Inactive'}</span>
            </div>
            <p className="text-sm text-gray-500">{n.friendly_name || n.number_type} · {n.country}</p>
            <p className="text-sm text-gray-400">Capabilities: {n.capabilities}</p>
            {n.forward_to && <p className="text-sm text-gray-400">Forwards to: {n.forward_to}</p>}
            <div className="flex gap-2 mt-3">
              <button onClick={() => update(n.id, { ...n, active: !n.active })} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">{n.active ? 'Disable' : 'Enable'}</button>
              <button onClick={() => del(n.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Delete</button>
            </div>
          </div>
        ))}
      </div>
      {numbers.length === 0 && <p className="text-gray-400 text-center py-8">No virtual numbers. Add one to start receiving calls.</p>}
    </div>
  );
}

// ── SIP Trunks Tab ───────────────────────────────────────────

function TrunksTab({ data, refresh }) {
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', provider: '', sip_server: '', sip_username: '', sip_password: '', sip_domain: '', register: true, codecs: 'PCMU,PCMA,opus', dtmf_mode: 'rfc2833' });
  const trunks = Array.isArray(data) ? data : [];

  const submit = async (e) => { e.preventDefault(); await api(`${API}/voip/trunks`, { method: 'POST', body: JSON.stringify(form) }); setShow(false); setForm({ name: '', provider: '', sip_server: '', sip_username: '', sip_password: '', sip_domain: '', register: true, codecs: 'PCMU,PCMA,opus', dtmf_mode: 'rfc2833' }); refresh(); };
  const update = async (id, u) => { await api(`${API}/voip/trunks/${id}`, { method: 'PUT', body: JSON.stringify(u) }); refresh(); };
  const del = async (id) => { if (confirm('Delete trunk?')) { await api(`${API}/voip/trunks/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">SIP Trunks</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add Trunk</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Trunk Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <input className="border rounded px-3 py-2" placeholder="Provider" value={form.provider} onChange={e => setForm({...form, provider: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="SIP Server (e.g. sip.provider.com)" value={form.sip_server} onChange={e => setForm({...form, sip_server: e.target.value})} required />
          <input className="border rounded px-3 py-2" placeholder="SIP Domain" value={form.sip_domain} onChange={e => setForm({...form, sip_domain: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="SIP Username" value={form.sip_username} onChange={e => setForm({...form, sip_username: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="SIP Password" type="password" value={form.sip_password} onChange={e => setForm({...form, sip_password: e.target.value})} />
          <input className="border rounded px-3 py-2" placeholder="Codecs (comma-separated)" value={form.codecs} onChange={e => setForm({...form, codecs: e.target.value})} />
          <select className="border rounded px-3 py-2" value={form.dtmf_mode} onChange={e => setForm({...form, dtmf_mode: e.target.value})}>
            <option value="rfc2833">RFC 2833</option>
            <option value="info">SIP INFO</option>
            <option value="inband">In-band</option>
            <option value="auto">Auto</option>
          </select>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.register} onChange={e => setForm({...form, register: e.target.checked})} /> Register with Provider</label>
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-2">Save Trunk</button>
        </form>
      )}
      <div className="space-y-3">
        {trunks.map(t => (
          <div key={t.id} className="bg-white rounded-lg shadow p-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold">{t.name}</h4>
                <p className="text-sm text-gray-500">{t.sip_server} · {t.sip_username} · {t.codecs}</p>
              </div>
              <div className="flex gap-2">
                <span className={`px-2 py-1 rounded-full text-xs ${t.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{t.active ? 'Active' : 'Inactive'}</span>
                <button onClick={() => update(t.id, { ...t, active: !t.active })} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">Toggle</button>
                <button onClick={() => del(t.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── IVR Builder ──────────────────────────────────────────────

function IVRTab({ data, refresh }) {
  const [menus, setMenus] = useState(data.menus || []);
  const [show, setShow] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', greeting_text: '', greeting_audio: '', timeout_sec: 10, max_attempts: 3, steps: [] });
  const [stepForm, setStepForm] = useState({ digit: '1', action_type: 'forward', action_value: '', description: '' });

  useEffect(() => { setMenus(data.menus || []); }, [data]);

  const loadMenu = async (id) => {
    const menu = await api(`${API}/voip/ivr/menus/${id}`);
    setEditing(menu);
    setForm({ name: menu.name, greeting_text: menu.greeting_text, greeting_audio: menu.greeting_audio, timeout_sec: menu.timeout_sec, max_attempts: menu.max_attempts, steps: menu.steps || [] });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (editing) {
      await api(`${API}/voip/ivr/menus/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) });
    } else {
      await api(`${API}/voip/ivr/menus`, { method: 'POST', body: JSON.stringify(form) });
    }
    setShow(false); setEditing(null); setForm({ name: '', greeting_text: '', greeting_audio: '', timeout_sec: 10, max_attempts: 3, steps: [] }); refresh();
  };

  const addStep = () => {
    setForm({ ...form, steps: [...form.steps, { ...stepForm, sort_order: form.steps.length }] });
    setStepForm({ digit: String(parseInt(form.steps[form.steps.length - 1]?.digit || '0') + 1), action_type: 'forward', action_value: '', description: '' });
  };

  const removeStep = (idx) => setForm({ ...form, steps: form.steps.filter((_, i) => i !== idx) });

  const editIVR = (m) => { setEditing(m); loadMenu(m.id); };

  const del = async (id) => { if (confirm('Delete this IVR menu?')) { await api(`${API}/voip/ivr/menus/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">IVR Menus</h3>
        <button onClick={() => { setEditing(null); setForm({ name: '', greeting_text: '', greeting_audio: '', timeout_sec: 10, max_attempts: 3, steps: [] }); setShow(s => !s); }} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ {editing ? 'Edit' : 'New'} IVR Menu</button>
      </div>
      {(show || editing) && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input className="border rounded px-3 py-2" placeholder="Menu Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
            <input className="border rounded px-3 py-2" type="number" placeholder="Timeout (sec)" value={form.timeout_sec} onChange={e => setForm({...form, timeout_sec: parseInt(e.target.value)})} />
            <textarea className="border rounded px-3 py-2 col-span-2" rows={2} placeholder="Greeting text (TTS will read this)" value={form.greeting_text} onChange={e => setForm({...form, greeting_text: e.target.value})} />
            <input className="border rounded px-3 py-2" placeholder="Max Attempts" type="number" value={form.max_attempts} onChange={e => setForm({...form, max_attempts: parseInt(e.target.value)})} />
          </div>

          {/* IVR Steps */}
          <div className="border rounded-lg p-4 bg-gray-50">
            <h4 className="font-semibold text-sm mb-3">IVR Steps (Digit Actions)</h4>
            <div className="space-y-2 mb-3">
              {form.steps.map((s, i) => (
                <div key={i} className="flex items-center gap-2 bg-white rounded p-2 border">
                  <span className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-sm">{s.digit}</span>
                  <span className="text-sm flex-1">{s.action_type === 'forward' ? `→ Forward to: ${s.action_value}` : s.action_type === 'voicemail' ? '📞 Voicemail' : s.action_type === 'hangup' ? '📵 Hang Up' : `→ ${s.action_type}: ${s.action_value}`}</span>
                  <span className="text-xs text-gray-400">{s.description || ''}</span>
                  <button type="button" onClick={() => removeStep(i)} className="text-red-500 text-xs">✕</button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-5 gap-2 items-end">
              <input className="border rounded px-2 py-1 text-sm w-12" placeholder="Digit" value={stepForm.digit} onChange={e => setStepForm({...stepForm, digit: e.target.value})} />
              <select className="border rounded px-2 py-1 text-sm" value={stepForm.action_type} onChange={e => setStepForm({...stepForm, action_type: e.target.value})}>
                <option value="forward">Forward</option>
                <option value="voicemail">Voicemail</option>
                <option value="hangup">Hang Up</option>
                <option value="queue">Queue</option>
                <option value="menu">Sub-menu</option>
              </select>
              <input className="border rounded px-2 py-1 text-sm" placeholder="Value (number/queue/menu)" value={stepForm.action_value} onChange={e => setStepForm({...stepForm, action_value: e.target.value})} />
              <input className="border rounded px-2 py-1 text-sm" placeholder="Label" value={stepForm.description} onChange={e => setStepForm({...stepForm, description: e.target.value})} />
              <button type="button" onClick={addStep} className="bg-indigo-600 text-white rounded px-2 py-1 text-sm hover:bg-indigo-700">+ Add</button>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Save IVR Menu</button>
            <button type="button" onClick={() => { setShow(false); setEditing(null); }} className="bg-gray-300 px-4 py-2 rounded">Cancel</button>
          </div>
        </form>
      )}
      <div className="space-y-3">
        {menus.map(m => (
          <div key={m.id} className="bg-white rounded-lg shadow p-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold">{m.name}</h4>
                <p className="text-sm text-gray-500">{m.greeting_text?.substring(0, 100)}</p>
                <p className="text-xs text-gray-400">Timeout: {m.timeout_sec}s · Max attempts: {m.max_attempts}</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => editIVR(m)} className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded hover:bg-indigo-200">Edit</button>
                <button onClick={() => del(m.id)} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded">Delete</button>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              {m.steps?.length > 0 && m.steps.map(s => (
                <span key={s.digit} className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 rounded-full px-3 py-1 text-sm">
                  <span className="w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold">{s.digit}</span>
                  {s.action_type}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Routing Tab ──────────────────────────────────────────────

function RoutingTab({ data, refresh }) {
  const [rules, setRules] = useState(Array.isArray(data) ? data : []);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', match_type: 'number', match_value: '', action_type: 'forward', action_value: '', priority: 0 });

  const submit = async (e) => { e.preventDefault(); await api(`${API}/voip/routing-rules`, { method: 'POST', body: JSON.stringify(form) }); setShow(false); setForm({ name: '', match_type: 'number', match_value: '', action_type: 'forward', action_value: '', priority: 0 }); refresh(); };
  const update = async (id, u) => { await api(`${API}/voip/routing-rules/${id}`, { method: 'PUT', body: JSON.stringify(u) }); refresh(); };
  const del = async (id) => { if (confirm('Delete rule?')) { await api(`${API}/voip/routing-rules/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Call Routing Rules</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add Rule</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-3 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Rule Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <select className="border rounded px-3 py-2" value={form.match_type} onChange={e => setForm({...form, match_type: e.target.value})}>
            <option value="number">Phone Number</option>
            <option value="time">Time of Day</option>
            <option value="day">Day of Week</option>
            <option value="caller_id">Caller ID</option>
          </select>
          <input className="border rounded px-3 py-2" placeholder="Match value" value={form.match_value} onChange={e => setForm({...form, match_value: e.target.value})} />
          <select className="border rounded px-3 py-2" value={form.action_type} onChange={e => setForm({...form, action_type: e.target.value})}>
            <option value="forward">Forward to</option>
            <option value="queue">Send to Queue</option>
            <option value="ivr">Send to IVR</option>
            <option value="voicemail">Voicemail</option>
            <option value="hangup">Hang Up</option>
          </select>
          <input className="border rounded px-3 py-2" placeholder="Action value (number/queue)" value={form.action_value} onChange={e => setForm({...form, action_value: e.target.value})} />
          <input className="border rounded px-3 py-2" type="number" placeholder="Priority" value={form.priority} onChange={e => setForm({...form, priority: parseInt(e.target.value)})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-3">Save Rule</button>
        </form>
      )}
      <div className="space-y-3">
        {rules.map(r => (
          <div key={r.id} className="bg-white rounded-lg shadow p-4 flex items-center justify-between">
            <div>
              <h4 className="font-semibold">{r.name}</h4>
              <p className="text-sm text-gray-500">If <span className="font-medium">{r.match_type}</span> matches <span className="font-medium">{r.match_value}</span> → <span className="font-medium">{r.action_type}</span> {r.action_value}</p>
            </div>
            <div className="flex gap-2">
              <span className="text-xs bg-gray-100 px-2 py-1 rounded">Priority: {r.priority}</span>
              <button onClick={() => update(r.id, { ...r, priority: r.priority + 1 })} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">↑</button>
              <button onClick={() => update(r.id, { ...r, priority: Math.max(0, r.priority - 1) })} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded">↓</button>
              <button onClick={() => del(r.id)} className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Queues Tab ───────────────────────────────────────────────

function QueuesTab({ data, refresh }) {
  const queues = Array.isArray(data) ? data : [];
  const [show, setShow] = useState(false);
  const [expanded, setExpanded] = useState(null);
  const [form, setForm] = useState({ name: '', strategy: 'longest-idle', max_wait_sec: 300, hold_music: '', announcement: '' });
  const [agentForm, setAgentForm] = useState({ agent_name: '', phone_number: '', wrapup_sec: 10, max_calls: 1 });

  const submitQueue = async (e) => { e.preventDefault(); await api(`${API}/voip/queues`, { method: 'POST', body: JSON.stringify(form) }); setShow(false); refresh(); };
  const submitAgent = async (queueId) => {
    await api(`${API}/voip/queues/${queueId}/agents`, { method: 'POST', body: JSON.stringify(agentForm) });
    setAgentForm({ agent_name: '', phone_number: '', wrapup_sec: 10, max_calls: 1 });
    refresh();
  };
  const delQueue = async (id) => { if (confirm('Delete queue?')) { await api(`${API}/voip/queues/${id}`, { method: 'DELETE' }); refresh(); } };
  const toggleAgent = async (id, status) => { await api(`${API}/voip/agents/${id}`, { method: 'PUT', body: { status } }); refresh(); };
  const delAgent = async (id) => { await api(`${API}/voip/agents/${id}`, { method: 'DELETE' }); refresh(); };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Call Queues</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add Queue</button>
      </div>
      {show && (
        <form onSubmit={submitQueue} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-2 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Queue Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <select className="border rounded px-3 py-2" value={form.strategy} onChange={e => setForm({...form, strategy: e.target.value})}>
            <option value="longest-idle">Longest Idle</option>
            <option value="round-robin">Round Robin</option>
            <option value="random">Random</option>
            <option value="fewest-calls">Fewest Calls</option>
          </select>
          <input className="border rounded px-3 py-2" type="number" placeholder="Max Wait (sec)" value={form.max_wait_sec} onChange={e => setForm({...form, max_wait_sec: parseInt(e.target.value)})} />
          <input className="border rounded px-3 py-2" placeholder="Announcement" value={form.announcement} onChange={e => setForm({...form, announcement: e.target.value})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-2">Save Queue</button>
        </form>
      )}
      <div className="space-y-4">
        {queues.map(q => (
          <div key={q.id} className="bg-white rounded-lg shadow">
            <div className="p-5 flex items-center justify-between">
              <div>
                <h4 className="font-semibold">{q.name}</h4>
                <p className="text-sm text-gray-500">{q.strategy} · Max wait: {q.max_wait_sec}s · {q.agents?.length || 0} agents</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setExpanded(e => e === q.id ? null : q.id)} className="text-xs bg-indigo-100 text-indigo-700 px-3 py-1 rounded hover:bg-indigo-200">
                  {expanded === q.id ? 'Hide' : 'Agents'}
                </button>
                <button onClick={() => delQueue(q.id)} className="text-xs bg-red-100 text-red-700 px-3 py-1 rounded">Delete</button>
              </div>
            </div>
            {expanded === q.id && (
              <div className="border-t p-5">
                <div className="mb-3">
                  <h5 className="font-medium text-sm mb-2">Agents</h5>
                  <div className="space-y-2">
                    {q.agents?.map(a => (
                      <div key={a.id} className="flex items-center justify-between bg-gray-50 rounded p-2">
                        <div>
                          <span className="font-medium text-sm">{a.agent_name}</span>
                          <span className="text-xs text-gray-400 ml-2">{a.phone_number}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <select value={a.status} onChange={e => toggleAgent(a.id, e.target.value)} className="text-xs border rounded px-2 py-1">
                            <option value="available">Available</option>
                            <option value="on-call">On Call</option>
                            <option value="wrapup">Wrap-up</option>
                            <option value="offline">Offline</option>
                          </select>
                          <button onClick={() => delAgent(a.id)} className="text-red-500 text-xs">✕</button>
                        </div>
                      </div>
                    ))}
                    {(!q.agents || q.agents.length === 0) && <p className="text-sm text-gray-400">No agents yet.</p>}
                  </div>
                </div>
                <div className="border-t pt-3">
                  <h5 className="font-medium text-sm mb-2">Add Agent</h5>
                  <div className="grid grid-cols-5 gap-2">
                    <input className="border rounded px-2 py-1 text-sm" placeholder="Name" value={agentForm.agent_name} onChange={e => setAgentForm({...agentForm, agent_name: e.target.value})} />
                    <input className="border rounded px-2 py-1 text-sm" placeholder="Phone" value={agentForm.phone_number} onChange={e => setAgentForm({...agentForm, phone_number: e.target.value})} />
                    <input className="border rounded px-2 py-1 text-sm" type="number" placeholder="Wrapup (s)" value={agentForm.wrapup_sec} onChange={e => setAgentForm({...agentForm, wrapup_sec: parseInt(e.target.value)})} />
                    <input className="border rounded px-2 py-1 text-sm" type="number" placeholder="Max calls" value={agentForm.max_calls} onChange={e => setAgentForm({...agentForm, max_calls: parseInt(e.target.value)})} />
                    <button onClick={() => submitAgent(q.id)} className="bg-indigo-600 text-white rounded px-3 py-1 text-sm hover:bg-indigo-700">Add</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Dispositions Tab ─────────────────────────────────────────

function DispositionsTab({ data, refresh }) {
  const items = Array.isArray(data) ? data : [];
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name: '', color: '#3b82f6', sort_order: 99 });

  const submit = async (e) => { e.preventDefault(); await api(`${API}/voip/dispositions`, { method: 'POST', body: JSON.stringify(form) }); setShow(false); setForm({ name: '', color: '#3b82f6', sort_order: 99 }); refresh(); };
  const del = async (id) => { if (confirm('Delete?')) { await api(`${API}/voip/dispositions/${id}`, { method: 'DELETE' }); refresh(); } };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold">Call Dispositions</h3>
        <button onClick={() => setShow(s => !s)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 text-sm">+ Add</button>
      </div>
      {show && (
        <form onSubmit={submit} className="bg-white rounded-lg shadow p-6 mb-6 grid grid-cols-3 gap-3">
          <input className="border rounded px-3 py-2" placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} required />
          <input className="border rounded px-3 py-2" type="color" value={form.color} onChange={e => setForm({...form, color: e.target.value})} />
          <input className="border rounded px-3 py-2" type="number" placeholder="Sort" value={form.sort_order} onChange={e => setForm({...form, sort_order: parseInt(e.target.value)})} />
          <button type="submit" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 col-span-3">Save</button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        {items.map(d => (
          <span key={d.id} className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-white font-medium" style={{ backgroundColor: d.color }}>
            {d.name}
            <button onClick={() => del(d.id)} className="ml-1 hover:text-red-200">✕</button>
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Calls Tab ────────────────────────────────────────────────

function CallsTab({ data, refresh }) {
  const calls = data.calls || [];
  const [filter, setFilter] = useState({ direction: '', status: '', disposition: '', search: '' });
  const [page, setPage] = useState(1);

  const filtered = calls.filter(c => {
    if (filter.direction && c.direction !== filter.direction) return false;
    if (filter.status && c.status !== filter.status) return false;
    if (filter.disposition && c.disposition !== filter.disposition) return false;
    if (filter.search && !c.from_number?.includes(filter.search) && !c.to_number?.includes(filter.search) && !c.notes?.includes(filter.search)) return false;
    return true;
  });

  const updateCall = async (call) => {
    const disp = prompt('Disposition:', call.disposition);
    if (disp === null) return;
    const notes = prompt('Notes:', call.notes || '');
    await api(`${API}/voip/calls/${call.id}`, { method: 'PUT', body: JSON.stringify({ disposition: disp, notes: notes || '' }), headers: { 'Content-Type': 'application/json' } });
    refresh();
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        <select className="border rounded px-3 py-1.5 text-sm" value={filter.direction} onChange={e => setFilter({...filter, direction: e.target.value})}>
          <option value="">All Directions</option>
          <option value="inbound">Inbound</option>
          <option value="outbound">Outbound</option>
        </select>
        <select className="border rounded px-3 py-1.5 text-sm" value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})}>
          <option value="">All Statuses</option>
          <option value="initiated">Initiated</option>
          <option value="ringing">Ringing</option>
          <option value="completed">Completed</option>
          <option value="no-answer">No Answer</option>
          <option value="busy">Busy</option>
          <option value="failed">Failed</option>
        </select>
        <input className="border rounded px-3 py-1.5 text-sm" placeholder="Search..." value={filter.search} onChange={e => setFilter({...filter, search: e.target.value})} />
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-2">Time</th>
              <th className="text-left px-4 py-2">Direction</th>
              <th className="text-left px-4 py-2">From</th>
              <th className="text-left px-4 py-2">To</th>
              <th className="text-left px-4 py-2">Status</th>
              <th className="text-left px-4 py-2">Duration</th>
              <th className="text-left px-4 py-2">Disposition</th>
              <th className="text-left px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(0, page * 50).map(c => (
              <tr key={c.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-2 text-xs">{new Date(c.created_at).toLocaleString()}</td>
                <td className="px-4 py-2"><span className={`px-2 py-0.5 rounded text-xs ${c.direction === 'inbound' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'}`}>{c.direction}</span></td>
                <td className="px-4 py-2 font-mono">{c.from_number}</td>
                <td className="px-4 py-2 font-mono">{c.to_number}</td>
                <td className="px-4 py-2">{c.status}</td>
                <td className="px-4 py-2">{formatDuration(c.duration_sec)}</td>
                <td className="px-4 py-2">{c.disposition || '-'}</td>
                <td className="px-4 py-2">
                  <button onClick={() => updateCall(c)} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">Update</button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={8} className="text-center py-8 text-gray-400">No calls found</td></tr>}
          </tbody>
        </table>
      </div>
      {filtered.length > page * 50 && (
        <div className="text-center mt-3">
          <button onClick={() => setPage(p => p + 1)} className="bg-gray-200 px-4 py-2 rounded hover:bg-gray-300 text-sm">Load More</button>
        </div>
      )}
    </div>
  );
}

// ── Recordings Tab ───────────────────────────────────────────

function RecordingsTab({ data }) {
  const recordings = Array.isArray(data) ? data : [];
  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-gray-600">
          <tr>
            <th className="text-left px-4 py-2">Call</th>
            <th className="text-left px-4 py-2">Recording SID</th>
            <th className="text-left px-4 py-2">Duration</th>
            <th className="text-left px-4 py-2">Size</th>
            <th className="text-left px-4 py-2">Transcription</th>
            <th className="text-left px-4 py-2">Date</th>
          </tr>
        </thead>
        <tbody>
          {recordings.map(r => (
            <tr key={r.id} className="border-t hover:bg-gray-50">
              <td className="px-4 py-2 font-mono text-xs">{r.call_log_id}</td>
              <td className="px-4 py-2 font-mono text-xs">{r.recording_sid}</td>
              <td className="px-4 py-2">{formatDuration(r.duration_sec)}</td>
              <td className="px-4 py-2">{(r.file_size_bytes / 1024).toFixed(0)} KB</td>
              <td className="px-4 py-2 max-w-xs truncate">{r.transcription || '-'}</td>
              <td className="px-4 py-2 text-xs">{new Date(r.created_at).toLocaleString()}</td>
            </tr>
          ))}
          {recordings.length === 0 && <tr><td colSpan={6} className="text-center py-8 text-gray-400">No recordings yet</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

// ── Settings Tab ─────────────────────────────────────────────

function SettingsTab({ data, refresh }) {
  const [form, setForm] = useState(data || {});
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(data || {}); }, [data]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try { await api(`${API}/voip/settings`, { method: 'PUT', body: JSON.stringify(form) }); refresh(); }
    catch (e) { console.error(e); }
    setSaving(false);
  };

  return (
    <form onSubmit={save} className="bg-white rounded-lg shadow p-6 space-y-4 max-w-2xl">
      <h3 className="text-lg font-semibold">VoIP Settings</h3>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.recording_enabled} onChange={e => setForm({...form, recording_enabled: e.target.checked})} /> Enable Call Recording</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.transcription_enabled} onChange={e => setForm({...form, transcription_enabled: e.target.checked})} /> Enable Transcription</label>
      </div>
      <input className="border rounded px-3 py-2 w-full" placeholder="Whisper Message" value={form.whisper_message || ''} onChange={e => setForm({...form, whisper_message: e.target.value})} />
      <input className="border rounded px-3 py-2 w-full" placeholder="Voicemail Email" value={form.voicemail_email || ''} onChange={e => setForm({...form, voicemail_email: e.target.value})} />
      <div className="grid grid-cols-2 gap-3">
        <input className="border rounded px-3 py-2" type="time" value={form.business_hours_start} onChange={e => setForm({...form, business_hours_start: e.target.value})} />
        <input className="border rounded px-3 py-2" type="time" value={form.business_hours_end} onChange={e => setForm({...form, business_hours_end: e.target.value})} />
      </div>
      <textarea className="border rounded px-3 py-2 w-full" rows={2} placeholder="After-hours message" value={form.after_hours_message || ''} onChange={e => setForm({...form, after_hours_message: e.target.value})} />
      <input className="border rounded px-3 py-2 w-full" placeholder="Fallback Number" value={form.fallback_number || ''} onChange={e => setForm({...form, fallback_number: e.target.value})} />
      <button type="submit" disabled={saving} className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700">{saving ? 'Saving...' : 'Save Settings'}</button>
    </form>
  );
}
