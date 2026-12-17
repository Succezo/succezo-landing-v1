// ============================================================
//  WEBHOOK MANAGEMENT UI
// ============================================================

import React, { useState, useEffect, useCallback, useRef } from 'react';

const API = (typeof window !== 'undefined' && localStorage.getItem('bookme_api')) || 'http://localhost:3001/api';

async function api(endpoint, options = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('bookme_token') : null;
  const res = await fetch(API + endpoint, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...options.headers
    }
  });
  return res;
}

const STATUS_CONFIG = {
  pending: { label: 'Pending', color: 'bg-gray-100 text-gray-700' },
  sending: { label: 'Sending', color: 'bg-blue-100 text-blue-700' },
  sent: { label: 'Sent', color: 'bg-indigo-100 text-indigo-700' },
  delivered: { label: 'Delivered', color: 'bg-green-100 text-green-700' },
  failed: { label: 'Failed', color: 'bg-red-100 text-red-700' },
  retrying: { label: 'Retrying', color: 'bg-yellow-100 text-yellow-700' },
  dead_letter: { label: 'Dead Letter', color: 'bg-purple-100 text-purple-700' }
};

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  return <span className={'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ' + cfg.color}>{cfg.label}</span>;
}

function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className={'relative bg-white rounded-2xl shadow-xl w-full ' + (wide ? 'max-w-4xl' : 'max-w-lg')}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

function Card({ title, value, subtitle, color }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition">
      <div className={'w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg mb-3 ' + (color || 'bg-brand-500')}></div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{subtitle || title}</p>
    </div>
  );
}

function formatDate(d) { return d ? new Date(d).toLocaleString() : '-'; }
function formatMs(v) { return v ? (v < 1000 ? v + 'ms' : (v / 1000).toFixed(1) + 's') : '-'; }

// ====== WebhookDashboard =====================================

function WebhookDashboard({ pageId }) {
  const [stats, setStats] = useState({ total: 0, sent: 0, failed: 0, retrying: 0, deadLetter: 0, avgResponseTime: 0, deliveriesToday: 0, successRate: 0 });
  const [webhooks, setWebhooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [form, setForm] = useState({ name: '', url: '', event_types: '', method: 'POST', active: true, description: '' });

  useEffect(() => { loadData(); const t = setInterval(loadData, 30000); return () => clearInterval(t); }, [pageId]);

  async function loadData() {
    try {
      const [statsRes, webhooksRes] = await Promise.all([
        api('/api/webhooks/deliveries/stats?page_id=' + pageId),
        api('/api/webhooks?page_id=' + pageId)
      ]);
      if (statsRes.ok) setStats(await statsRes.json());
      if (webhooksRes.ok) setWebhooks((await webhooksRes.json()).webhooks || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function submitForm(e) {
    e.preventDefault();
    try {
      const data = { ...form, page_id: pageId, event_types: form.event_types.split(',').map(s => s.trim()).filter(Boolean) };
      if (editing) {
        await api('/api/webhooks/' + editing.id, { method: 'PUT', body: JSON.stringify(data) });
      } else {
        await api('/api/webhooks', { method: 'POST', body: JSON.stringify(data) });
      }
      setShowForm(false); setEditing(null);
      setForm({ name: '', url: '', event_types: '', method: 'POST', active: true, description: '' });
      loadData();
    } catch (err) { console.error(err); }
  }

  async function testWebhookFor(wh) {
    try {
      const payload = { event: 'test', timestamp: new Date().toISOString() };
      const res = await api('/api/webhooks/test', { method: 'POST', body: JSON.stringify({ url: wh.url, method: wh.method || 'POST', payload }) });
      setTestResult(await res.json());
    } catch (err) { setTestResult({ success: false, error: err.message }); }
  }

  function editWebhook(wh) {
    setEditing(wh);
    setForm({ name: wh.name, url: wh.url, event_types: (wh.event_types || []).join(', '), method: wh.method || 'POST', active: wh.active, description: wh.description || '' });
    setShowForm(true);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card title="Total Webhooks" value={webhooks.length} color="bg-brand-500" />
        <Card title="Deliveries Today" value={stats.deliveriesToday} color="bg-blue-500" subtitle="Today's deliveries" />
        <Card title="Success Rate" value={stats.successRate + '%'} color="bg-green-500" />
        <Card title="Failed" value={stats.failed} color="bg-red-500" subtitle="Failed deliveries" />
      </div>

      {(stats.retrying > 0 || stats.deadLetter > 0) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-center gap-3">
          <span className="text-2xl"></span>
          <div>
            <p className="text-sm font-medium text-yellow-800">Retry Queue Active</p>
            <p className="text-xs text-yellow-600">{stats.retrying} retrying, {stats.deadLetter} dead letter. Avg: {stats.avgResponseTime}ms</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">Webhooks</h3>
          <button onClick={() => { setEditing(null); setForm({ name: '', url: '', event_types: '', method: 'POST', active: true, description: '' }); setShowForm(true); }}
            className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-700 transition">+ New Webhook</button>
        </div>
        {loading ? <div className="p-8 text-center text-gray-400">Loading...</div> :
         webhooks.length === 0 ? <div className="p-8 text-center text-gray-400">No webhooks configured.</div> :
          <div className="divide-y divide-gray-50">
            {webhooks.map(wh => (
              <div key={wh.id} className="px-6 py-4 hover:bg-gray-50 transition">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3">
                      <h4 className="font-medium text-gray-900">{wh.name}</h4>
                      <span className={'text-xs px-2 py-0.5 rounded-full ' + (wh.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>
                        {wh.active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 mt-1 truncate">{wh.url}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {(wh.event_types || []).map(et => <span key={et} className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-md">{et}</span>)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <button onClick={() => testWebhookFor(wh)} className="text-xs bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg hover:bg-gray-200">Test</button>
                    <button onClick={() => editWebhook(wh)} className="text-xs bg-brand-50 text-brand-700 px-3 py-1.5 rounded-lg hover:bg-brand-100">Edit</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        }
      </div>

      <Modal open={!!testResult} onClose={() => setTestResult(null)} title="Webhook Test Result">
        {testResult && (
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className={'px-3 py-1 rounded-full text-sm font-medium ' + (testResult.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                {testResult.success ? 'Success' : 'Failed'}
              </span>
              {testResult.status && <span className="text-sm text-gray-600">HTTP {testResult.status}</span>}
              {testResult.responseTime && <span className="text-sm text-gray-500">{testResult.responseTime}ms</span>}
            </div>
            {testResult.error && <p className="text-sm text-red-600">{testResult.error}</p>}
            {testResult.body && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Response Body</p>
                <pre className="bg-gray-900 text-green-400 text-xs p-3 rounded-lg overflow-auto max-h-48">{typeof testResult.body === 'string' ? testResult.body : JSON.stringify(testResult.body, null, 2)}</pre>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal open={showForm} onClose={() => setShowForm(false)} title={editing ? 'Edit Webhook' : 'Create Webhook'} wide>
        <form onSubmit={submitForm} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500" placeholder="Order Notifications" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">URL</label>
            <input required type="url" value={form.url} onChange={e => setForm({...form, url: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500" placeholder="https://example.com/webhook" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Types (comma-separated)</label>
            <input required value={form.event_types} onChange={e => setForm({...form, event_types: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500" placeholder="booking.created, booking.updated" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
              <select value={form.method} onChange={e => setForm({...form, method: e.target.value})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                <option value="POST">POST</option><option value="PUT">PUT</option><option value="PATCH">PATCH</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={String(form.active)} onChange={e => setForm({...form, active: e.target.value === 'true'})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                <option value="true">Active</option><option value="false">Inactive</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows="2"
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Optional description..." />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-sm text-gray-600">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700">{editing ? 'Save' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ====== WebhookDeliveryLog ==================================

function WebhookDeliveryLog({ pageId }) {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', event_type: '', from: '', to: '' });
  const [selected, setSelected] = useState([]);
  const [detail, setDetail] = useState(null);
  const [page, setPage] = useState(1);
  const perPage = 20;

  useEffect(() => { loadDeliveries(); const t = setInterval(loadDeliveries, 15000); return () => clearInterval(t); }, [pageId, filters, page]);

  async function loadDeliveries() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page_id: pageId, limit: perPage, offset: (page - 1) * perPage, ...filters });
      const res = await api('/api/webhooks/deliveries?' + params.toString());
      if (res.ok) setDeliveries((await res.json()).deliveries || []);
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  function toggleSelect(id) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }

  async function retryDelivery(id) {
    await api('/api/webhooks/deliveries/' + id + '/retry', { method: 'POST' });
    loadDeliveries();
  }

  async function bulkRetry() {
    if (!selected.length) return;
    await api('/api/webhooks/deliveries/bulk-retry', { method: 'POST', body: JSON.stringify({ ids: selected }) });
    setSelected([]); loadDeliveries();
  }

  async function bulkDiscard() {
    if (!selected.length) return;
    if (!confirm('Move ' + selected.length + ' to dead letter queue?')) return;
    await api('/api/webhooks/deliveries/bulk-discard', { method: 'POST', body: JSON.stringify({ ids: selected }) });
    setSelected([]); loadDeliveries();
  }

  async function exportCSV() {
    const res = await api('/api/webhooks/deliveries/export', {
      method: 'POST',
      body: JSON.stringify({ page_id: pageId, ...filters })
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'webhook-deliveries.csv'; a.click();
      URL.revokeObjectURL(url);
    }
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-100 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <select value={filters.status} onChange={e => { setFilters({...filters, status: e.target.value}); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm">
            <option value="">All Statuses</option>
            <option value="pending">Pending</option><option value="sending">Sending</option><option value="sent">Sent</option>
            <option value="delivered">Delivered</option><option value="failed">Failed</option><option value="retrying">Retrying</option><option value="dead_letter">Dead Letter</option>
          </select>
          <input type="text" value={filters.event_type} onChange={e => { setFilters({...filters, event_type: e.target.value}); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Event type..." />
          <input type="datetime-local" value={filters.from} onChange={e => { setFilters({...filters, from: e.target.value}); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <input type="datetime-local" value={filters.to} onChange={e => { setFilters({...filters, to: e.target.value}); setPage(1); }}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm" />
          <button onClick={exportCSV} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm hover:bg-gray-200 transition flex items-center justify-center gap-2">
            Export CSV
          </button>
        </div>
      </div>

      {selected.length > 0 && (
        <div className="bg-brand-50 border border-brand-200 rounded-xl px-4 py-3 flex items-center justify-between">
          <span className="text-sm text-brand-700 font-medium">{selected.length} selected</span>
          <div className="flex gap-2">
            <button onClick={bulkRetry} className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700">Retry Selected</button>
            <button onClick={bulkDiscard} className="bg-red-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-red-700">Discard Selected</button>
            <button onClick={() => setSelected([])} className="text-sm text-gray-600 px-3 py-1.5">Clear</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left"><input type="checkbox" checked={selected.length === deliveries.length && deliveries.length > 0} onChange={() => setSelected(selected.length === deliveries.length ? [] : deliveries.map(d => d.id))} /></th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Timestamp</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">URL</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">HTTP</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attempts</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? <tr><td colSpan="9" className="px-4 py-8 text-center text-gray-400">Loading...</td></tr> :
               deliveries.length === 0 ? <tr><td colSpan="9" className="px-4 py-8 text-center text-gray-400">No deliveries found</td></tr> :
               deliveries.map(d => (
                <tr key={d.id} className={'hover:bg-gray-50 cursor-pointer ' + (selected.includes(d.id) ? 'bg-brand-50' : '')}>
                  <td className="px-4 py-3"><input type="checkbox" checked={selected.includes(d.id)} onChange={() => toggleSelect(d.id)} /></td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(d.created_at)}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{d.event_type}</td>
                  <td className="px-4 py-3 text-gray-500 max-w-[200px] truncate">{d.url}</td>
                  <td className="px-4 py-3"><StatusBadge status={d.status} /></td>
                  <td className="px-4 py-3">{d.http_status ? <span className={'font-mono ' + (d.http_status >= 400 ? 'text-red-600' : 'text-green-600')}>{d.http_status}</span> : '-'}</td>
                  <td className="px-4 py-3 text-gray-500">{formatMs(d.response_time_ms)}</td>
                  <td className="px-4 py-3">{d.attempt_count}/{d.max_attempts}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={(e) => { e.stopPropagation(); setDetail(d); }} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded hover:bg-gray-200">View</button>
                      {(d.status === 'failed' || d.status === 'dead_letter') && (
                        <button onClick={(e) => { e.stopPropagation(); retryDelivery(d.id); }} className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200">Retry</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {deliveries.length >= perPage && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <button onClick={() => setPage(p => p - 1)} disabled={page <= 1} className="text-sm text-gray-600 disabled:opacity-40">Previous</button>
            <span className="text-sm text-gray-500">Page {page}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={deliveries.length < perPage} className="text-sm text-gray-600 disabled:opacity-40">Next</button>
          </div>
        )}
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Delivery Detail" wide>
        {detail && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><p className="text-xs font-medium text-gray-500 mb-1">Delivery ID</p><p className="text-sm font-mono text-gray-800">{detail.id}</p></div>
              <div><p className="text-xs font-medium text-gray-500 mb-1">Status</p><StatusBadge status={detail.status} /></div>
              <div><p className="text-xs font-medium text-gray-500 mb-1">Event Type</p><p className="text-sm text-gray-800">{detail.event_type}</p></div>
              <div><p className="text-xs font-medium text-gray-500 mb-1">HTTP Status</p><p className="text-sm font-mono text-gray-800">{detail.http_status || '-'}</p></div>
              <div><p className="text-xs font-medium text-gray-500 mb-1">Response Time</p><p className="text-sm text-gray-800">{detail.response_time_ms ? detail.response_time_ms + 'ms' : '-'}</p></div>
              <div><p className="text-xs font-medium text-gray-500 mb-1">Attempts</p><p className="text-sm text-gray-800">{detail.attempt_count} / {detail.max_attempts}</p></div>
              {detail.error_message && <div className="col-span-2"><p className="text-xs font-medium text-gray-500 mb-1">Error</p><p className="text-sm text-red-600">{detail.error_message}</p></div>}
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Payload</p>
              <pre className="bg-gray-900 text-green-400 text-xs p-3 rounded-lg overflow-auto max-h-40">{typeof detail.payload === 'string' ? detail.payload : JSON.stringify(detail.payload, null, 2)}</pre>
            </div>
            {detail.response_body && (
              <div>
                <p className="text-xs font-medium text-gray-500 mb-1">Response Body</p>
                <pre className="bg-gray-900 text-green-400 text-xs p-3 rounded-lg overflow-auto max-h-40">{typeof detail.response_body === 'string' ? detail.response_body : JSON.stringify(detail.response_body, null, 2)}</pre>
              </div>
            )}
            {(detail.status === 'failed' || detail.status === 'dead_letter') && (
              <div className="flex gap-2 pt-2">
                <button onClick={() => { retryDelivery(detail.id); setDetail(null); }} className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">Retry Now</button>
                <button onClick={async () => { await api('/api/webhooks/deliveries/' + detail.id + '/replay', { method: 'POST' }); setDetail(null); loadDeliveries(); }}
                  className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700">Replay</button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

// ====== WebhookRetryPanel ===================================

function WebhookRetryPanel({ pageId }) {
  const [retryQueue, setRetryQueue] = useState([]);
  const [deadLetter, setDeadLetter] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [showPolicyForm, setShowPolicyForm] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [policyForm, setPolicyForm] = useState({ name: '', max_attempts: 3, backoff_strategy: 'exponential', initial_delay_seconds: 1, max_delay_seconds: 300, multiplier: 2, retry_on: 'all', active: true });
  const [selectedRetry, setSelectedRetry] = useState([]);
  const [selectedDL, setSelectedDL] = useState([]);

  useEffect(() => { loadData(); const t = setInterval(loadData, 10000); return () => clearInterval(t); }, [pageId]);

  async function loadData() {
    try {
      const [rqRes, dlRes, polRes] = await Promise.all([
        api('/api/webhooks/deliveries?page_id=' + pageId + '&status=retrying'),
        api('/api/webhooks/deliveries/dead-letter?page_id=' + pageId),
        api('/api/webhooks/retry-policies/' + pageId)
      ]);
      if (rqRes.ok) setRetryQueue((await rqRes.json()).deliveries || []);
      if (dlRes.ok) setDeadLetter((await dlRes.json()).deliveries || []);
      if (polRes.ok) setPolicies((await polRes.json()).policies || []);
    } catch (err) { console.error(err); }
  }

  async function submitPolicy(e) {
    e.preventDefault();
    try {
      if (editingPolicy) {
        await api('/api/webhooks/retry-policies/' + editingPolicy.id, { method: 'PUT', body: JSON.stringify(policyForm) });
      } else {
        await api('/api/webhooks/retry-policies', { method: 'POST', body: JSON.stringify({ ...policyForm, page_id: pageId }) });
      }
      setShowPolicyForm(false); setEditingPolicy(null);
      setPolicyForm({ name: '', max_attempts: 3, backoff_strategy: 'exponential', initial_delay_seconds: 1, max_delay_seconds: 300, multiplier: 2, retry_on: 'all', active: true });
      loadData();
    } catch (err) { console.error(err); }
  }

  function editPolicy(p) {
    setEditingPolicy(p);
    setPolicyForm({ name: p.name, max_attempts: p.max_attempts, backoff_strategy: p.backoff_strategy, initial_delay_seconds: p.initial_delay_seconds, max_delay_seconds: p.max_delay_seconds, multiplier: p.multiplier, retry_on: p.retry_on, active: p.active });
    setShowPolicyForm(true);
  }

  async function deletePolicy(id) {
    if (!confirm('Delete this policy?')) return;
    await api('/api/webhooks/retry-policies/' + id, { method: 'DELETE' });
    loadData();
  }

  async function bulkRetrySelected() {
    if (!selectedRetry.length) return;
    await api('/api/webhooks/deliveries/bulk-retry', { method: 'POST', body: JSON.stringify({ ids: selectedRetry }) });
    setSelectedRetry([]); loadData();
  }

  async function bulkReplayDL() {
    if (!selectedDL.length) return;
    for (const id of selectedDL) { await api('/api/webhooks/deliveries/' + id + '/replay', { method: 'POST' }); }
    setSelectedDL([]); loadData();
  }

  async function bulkDiscardDL() {
    if (!selectedDL.length) return;
    if (!confirm('Move ' + selectedDL.length + ' to dead letter?')) return;
    await api('/api/webhooks/deliveries/bulk-discard', { method: 'POST', body: JSON.stringify({ ids: selectedDL }) });
    setSelectedDL([]); loadData();
  }

  function formatNext(d) {
    if (!d) return '-';
    const diff = new Date(d) - new Date();
    if (diff <= 0) return 'Now';
    return Math.floor(diff / 60000) + 'm';
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-100">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">Retry Policies</h3>
          <button onClick={() => { setEditingPolicy(null); setPolicyForm({ name: '', max_attempts: 3, backoff_strategy: 'exponential', initial_delay_seconds: 1, max_delay_seconds: 300, multiplier: 2, retry_on: 'all', active: true }); setShowPolicyForm(true); }}
            className="bg-brand-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-brand-700">+ New Policy</button>
        </div>
        {policies.length === 0 ? <div className="p-6 text-center text-gray-400 text-sm">No retry policies configured.</div> :
          <div className="divide-y divide-gray-50">
            {policies.map(p => (
              <div key={p.id} className="px-6 py-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-medium text-gray-900">{p.name}</h4>
                    <span className={'text-xs px-2 py-0.5 rounded-full ' + (p.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500')}>{p.active ? 'Active' : 'Inactive'}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-1.5 text-xs text-gray-500">
                    <span>Attempts: <strong className="text-gray-700">{p.max_attempts}</strong></span>
                    <span>Strategy: <strong className="text-gray-700">{p.backoff_strategy}</strong></span>
                    <span>Initial: <strong className="text-gray-700">{p.initial_delay_seconds}s</strong></span>
                    <span>Max delay: <strong className="text-gray-700">{p.max_delay_seconds}s</strong></span>
                    {p.multiplier > 0 && <span>Multiplier: <strong className="text-gray-700">{p.multiplier}</strong></span>}
                    <span>Retry on: <strong className="text-gray-700">{p.retry_on}</strong></span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => editPolicy(p)} className="text-xs bg-brand-50 text-brand-700 px-3 py-1.5 rounded-lg hover:bg-brand-100">Edit</button>
                  <button onClick={() => deletePolicy(p.id)} className="text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-lg hover:bg-red-100">Delete</button>
                </div>
              </div>
            ))}
          </div>
        }
      </div>

      <div className="bg-white rounded-xl border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Retry Queue</h3>
          {selectedRetry.length > 0 && <button onClick={bulkRetrySelected} className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700">Retry {selectedRetry.length}</button>}
        </div>
        {retryQueue.length === 0 ? <div className="p-6 text-center text-gray-400 text-sm">No deliveries in retry queue.</div> :
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left"><input type="checkbox" checked={selectedRetry.length === retryQueue.length && retryQueue.length > 0} onChange={() => setSelectedRetry(selectedRetry.length === retryQueue.length ? [] : retryQueue.map(d => d.id))} /></th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">URL</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attempts</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Error</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Next Retry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {retryQueue.map(d => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3"><input type="checkbox" checked={selectedRetry.includes(d.id)} onChange={() => setSelectedRetry(prev => prev.includes(d.id) ? prev.filter(x => x !== d.id) : [...prev, d.id])} /></td>
                    <td className="px-4 py-3 font-medium">{d.event_type}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[250px] truncate">{d.url}</td>
                    <td className="px-4 py-3">{d.attempt_count}/{d.max_attempts}</td>
                    <td className="px-4 py-3 text-red-600 max-w-[200px] truncate">{d.error_message}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatNext(d.next_retry_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </div>

      <div className="bg-white rounded-xl border border-gray-100">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Dead Letter Queue</h3>
          {selectedDL.length > 0 && (
            <div className="flex gap-2">
              <button onClick={bulkReplayDL} className="text-sm bg-green-600 text-white px-3 py-1.5 rounded-lg hover:bg-green-700">Replay {selectedDL.length}</button>
              <button onClick={bulkDiscardDL} className="text-sm bg-red-600 text-white px-3 py-1.5 rounded-lg hover:bg-red-700">Discard {selectedDL.length}</button>
            </div>
          )}
        </div>
        {deadLetter.length === 0 ? <div className="p-6 text-center text-gray-400 text-sm">Dead letter queue is empty.</div> :
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left"><input type="checkbox" checked={selectedDL.length === deadLetter.length && deadLetter.length > 0} onChange={() => setSelectedDL(selectedDL.length === deadLetter.length ? [] : deadLetter.map(d => d.id))} /></th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Event</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">URL</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Attempts</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Error</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {deadLetter.map(d => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3"><input type="checkbox" checked={selectedDL.includes(d.id)} onChange={() => setSelectedDL(prev => prev.includes(d.id) ? prev.filter(x => x !== d.id) : [...prev, d.id])} /></td>
                    <td className="px-4 py-3 font-medium">{d.event_type}</td>
                    <td className="px-4 py-3 text-gray-500 max-w-[250px] truncate">{d.url}</td>
                    <td className="px-4 py-3">{d.attempt_count}/{d.max_attempts}</td>
                    <td className="px-4 py-3 text-red-600 max-w-[200px] truncate">{d.error_message}</td>
                    <td className="px-4 py-3">
                      <button onClick={async () => { await api('/api/webhooks/deliveries/' + d.id + '/replay', { method: 'POST' }); loadData(); }}
                        className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded hover:bg-green-200">Replay</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
      </div>

      <Modal open={showPolicyForm} onClose={() => setShowPolicyForm(false)} title={editingPolicy ? 'Edit Retry Policy' : 'Create Retry Policy'}>
        <form onSubmit={submitPolicy} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Policy Name</label>
            <input required value={policyForm.name} onChange={e => setPolicyForm({...policyForm, name: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" placeholder="Default Retry Policy" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Attempts</label>
              <input type="number" min="1" max="20" value={policyForm.max_attempts} onChange={e => setPolicyForm({...policyForm, max_attempts: parseInt(e.target.value)})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Backoff Strategy</label>
              <select value={policyForm.backoff_strategy} onChange={e => setPolicyForm({...policyForm, backoff_strategy: e.target.value})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
                <option value="exponential">Exponential</option><option value="linear">Linear</option><option value="fixed">Fixed</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Initial Delay (seconds)</label>
              <input type="number" min="1" max="3600" value={policyForm.initial_delay_seconds} onChange={e => setPolicyForm({...policyForm, initial_delay_seconds: parseInt(e.target.value)})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Delay (seconds)</label>
              <input type="number" min="10" max="86400" value={policyForm.max_delay_seconds} onChange={e => setPolicyForm({...policyForm, max_delay_seconds: parseInt(e.target.value)})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          {policyForm.backoff_strategy === 'exponential' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Multiplier</label>
              <input type="number" min="1" max="10" step="0.1" value={policyForm.multiplier} onChange={e => setPolicyForm({...policyForm, multiplier: parseFloat(e.target.value)})}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Retry On</label>
            <select value={policyForm.retry_on} onChange={e => setPolicyForm({...policyForm, retry_on: e.target.value})}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm">
              <option value="all">All Errors</option><option value="5xx">5xx Server Errors</option><option value="timeout">Timeouts</option><option value="network_error">Network Errors</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="pol_active" checked={policyForm.active} onChange={e => setPolicyForm({...policyForm, active: e.target.checked})} />
            <label htmlFor="pol_active" className="text-sm text-gray-700">Active</label>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowPolicyForm(false)} className="px-4 py-2 text-sm text-gray-600">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm hover:bg-brand-700">{editingPolicy ? 'Update' : 'Create'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

// ====== WebhookTester =======================================

function WebhookTester() {
  const [url, setUrl] = useState('');
  const [method, setMethod] = useState('POST');
  const [customHeaders, setCustomHeaders] = useState('');
  const [payload, setPayload] = useState(JSON.stringify({ event: 'test', timestamp: new Date().toISOString(), data: { test: true } }, null, 2));
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  async function runTest() {
    setLoading(true); setResult(null);
    try {
      const headers = {};
      if (customHeaders.trim()) {
        customHeaders.split('\n').forEach(line => {
          const parts = line.split(':');
          if (parts.length === 2) headers[parts[0].trim()] = parts[1].trim();
        });
      }
      let parsedPayload = {};
      try { parsedPayload = JSON.parse(payload); } catch(e) {}
      const res = await api('/api/webhooks/test', { method: 'POST', body: JSON.stringify({ url, method, headers, payload: parsedPayload }) });
      const data = await res.json();
      setResult(data);
      setHistory(prev => [{ url, method, status: data.status, success: data.success, time: data.responseTime, timestamp: new Date().toISOString() }, ...prev].slice(0, 20));
    } catch (err) { setResult({ success: false, error: err.message }); }
    setLoading(false);
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-4">
        <div className="flex gap-3">
          <select value={method} onChange={e => setMethod(e.target.value)} className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-24">
            <option value="GET">GET</option><option value="POST">POST</option><option value="PUT">PUT</option><option value="PATCH">PATCH</option><option value="DELETE">DELETE</option>
          </select>
          <input type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com/webhook"
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Headers (one per line: Key: Value)</label>
          <textarea value={customHeaders} onChange={e => setCustomHeaders(e.target.value)} rows="2"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono" placeholder="Authorization: Bearer token123" />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Payload (JSON)</label>
          <textarea value={payload} onChange={e => setPayload(e.target.value)} rows="8"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm font-mono" />
        </div>
        <button onClick={runTest} disabled={!url || loading}
          className="w-full bg-brand-600 text-white py-2.5 rounded-lg text-sm hover:bg-brand-700 disabled:opacity-50 transition">
          {loading ? 'Sending...' : 'Send Test Request'}
        </button>
      </div>

      {result && (
        <div className="bg-white rounded-xl border border-gray-100 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <span className={'px-3 py-1 rounded-full text-sm font-medium ' + (result.success ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
              {result.success ? 'Success' : 'Failed'}
            </span>
            {result.status && <span className="text-sm text-gray-600">HTTP {result.status}</span>}
            {result.responseTime && <span className="text-sm text-gray-500">{result.responseTime}ms</span>}
          </div>
          {result.error && <p className="text-sm text-red-600">{result.error}</p>}
          {result.headers && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Response Headers</p>
              <pre className="bg-gray-100 text-gray-700 text-xs p-3 rounded-lg overflow-auto max-h-32">{JSON.stringify(result.headers, null, 2)}</pre>
            </div>
          )}
          {result.body && (
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1">Response Body</p>
              <pre className="bg-gray-900 text-green-400 text-xs p-3 rounded-lg overflow-auto max-h-60">{typeof result.body === 'string' ? result.body : JSON.stringify(result.body, null, 2)}</pre>
            </div>
          )}
        </div>
      )}

      {history.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100">
          <div className="px-6 py-4 border-b border-gray-100"><h3 className="text-sm font-semibold text-gray-900">Test History</h3></div>
          <div className="divide-y divide-gray-50">
            {history.map((h, i) => (
              <div key={i} className="px-6 py-3 flex items-center justify-between text-sm">
                <div className="flex items-center gap-3">
                  <span className={'w-2 h-2 rounded-full ' + (h.success ? 'bg-green-500' : 'bg-red-500')} />
                  <span className="text-gray-500">{h.method}</span>
                  <span className="text-gray-700 max-w-[200px] truncate">{h.url}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-500">
                  {h.status && <span className={'font-mono ' + (h.status >= 400 ? 'text-red-600' : '')}>{h.status}</span>}
                  <span>{h.time}ms</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ====== WebhookAnalytics ====================================

function WebhookAnalytics({ pageId }) {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);

  useEffect(() => { loadAnalytics(); }, [pageId, days]);

  async function loadAnalytics() {
    setLoading(true);
    try {
      const res = await api('/api/webhooks/deliveries/analytics?page_id=' + pageId + '&days=' + days);
      if (res.ok) setAnalytics(await res.json());
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  if (loading) return <div className="p-8 text-center text-gray-400">Loading analytics...</div>;
  if (!analytics) return <div className="p-8 text-center text-gray-400">No analytics data available.</div>;

  const maxVol = analytics.volumeByDay.length > 0 ? Math.max(...analytics.volumeByDay.map(d => d.count)) : 1;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card title="Success Rate" value={analytics.successRate + '%'} color="bg-green-500" subtitle="Overall delivery success rate" />
        <Card title="Total Deliveries" value={analytics.volumeByDay.reduce((s, d) => s + d.count, 0)} color="bg-brand-500" subtitle="In selected period" />
        <Card title="Avg Response" value={analytics.avgResponseByWebhook.length > 0 ? Math.round(analytics.avgResponseByWebhook.reduce((s, d) => s + d.avg_ms, 0) / analytics.avgResponseByWebhook.length) + 'ms' : '-'} color="bg-blue-500" subtitle="Average across all webhooks" />
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Delivery Volume (Daily)</h3>
        {analytics.volumeByDay.length === 0 ? <p className="text-sm text-gray-400 text-center py-8">No delivery data for this period.</p> :
          <div>
            <div className="flex items-end gap-1 h-48 overflow-x-auto pb-2">
              {analytics.volumeByDay.map(d => {
                const dayLabel = new Date(d.day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                const barH = Math.max(2, (d.count / maxVol) * 100);
                const successPct = d.count > 0 ? (d.success / d.count * 100) : 0;
                return (
                  <div key={d.day} className="flex flex-col items-center min-w-[40px] flex-1">
                    <div className="w-full max-w-[36px] flex flex-col items-center justify-end h-full">
                      <div className="w-full rounded-t-md bg-green-400" style={{ height: (barH * successPct / 100) + '%' }} title={d.success + ' successful'}/>
                      <div className="w-full rounded-t-md bg-red-300" style={{ height: (barH * (100 - successPct) / 100) + '%' }} title={(d.count - d.success) + ' failed'}/>
                    </div>
                    <span className="text-[10px] text-gray-400 mt-1 whitespace-nowrap">{dayLabel}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-center gap-6 mt-3">
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-green-400" /><span className="text-xs text-gray-500">Successful</span></div>
              <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm bg-red-300" /><span className="text-xs text-gray-500">Failed</span></div>
            </div>
          </div>
        }
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-4">Error Breakdown</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-red-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-red-700">{analytics.errorBreakdown.server_errors || 0}</p>
            <p className="text-xs text-red-600 mt-1">5xx Errors</p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-yellow-700">{analytics.errorBreakdown.timeouts || 0}</p>
            <p className="text-xs text-yellow-600 mt-1">Timeouts</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-orange-700">{analytics.errorBreakdown.network_errors || 0}</p>
            <p className="text-xs text-orange-600 mt-1">Network Errors</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 text-center">
            <p className="text-2xl font-bold text-green-700">{analytics.errorBreakdown.successful || 0}</p>
            <p className="text-xs text-green-600 mt-1">Successful</p>
          </div>
        </div>
      </div>

      {analytics.topFailures && analytics.topFailures.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Top Failing Webhooks</h3>
          <div className="space-y-3">
            {analytics.topFailures.map((f, i) => (
              <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-900">{f.webhook_id}</p>
                  <p className="text-xs text-red-500 mt-0.5">{f.sample_error}</p>
                </div>
                <span className="text-sm font-bold text-red-600">{f.failure_count} failures</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {analytics.topEvents && analytics.topEvents.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Top Event Types</h3>
          <div className="space-y-3">
            {analytics.topEvents.map((e, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-sm text-gray-700 w-40 truncate">{e.event_type}</span>
                <div className="flex-1 h-4 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-500 rounded-full relative" style={{ width: '100%' }}>
                    <div className="absolute inset-y-0 left-0 bg-green-400 rounded-full" style={{ width: (e.success / e.count * 100) + '%' }} />
                  </div>
                </div>
                <span className="text-xs text-gray-500 w-16 text-right">{e.count}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {analytics.avgResponseByWebhook && analytics.avgResponseByWebhook.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-5">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Response Time by Webhook</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 border-b border-gray-100">
                  <th className="text-left py-2 px-3 font-medium">Webhook</th>
                  <th className="text-right py-2 px-3 font-medium">Min</th>
                  <th className="text-right py-2 px-3 font-medium">Avg</th>
                  <th className="text-right py-2 px-3 font-medium">Max</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {analytics.avgResponseByWebhook.map((r, i) => (
                  <tr key={i}>
                    <td className="py-2 px-3 text-gray-700 max-w-[200px] truncate">{r.webhook_id}</td>
                    <td className="py-2 px-3 text-right text-gray-500">{Math.round(r.min_ms)}ms</td>
                    <td className="py-2 px-3 text-right font-medium text-gray-900">{Math.round(r.avg_ms)}ms</td>
                    <td className="py-2 px-3 text-right text-gray-500">{Math.round(r.max_ms)}ms</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ====== WebhookManager (Tab Container) ======================

function WebhookManager({ pageId }) {
  const [tab, setTab] = useState('dashboard');

  const tabs = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'deliveries', label: 'Delivery Log' },
    { id: 'retry', label: 'Retry & Dead Letter' },
    { id: 'test', label: 'Test' },
    { id: 'analytics', label: 'Analytics' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={'px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition ' + (tab === t.id ? 'bg-white text-brand-700 shadow-sm' : 'text-gray-500 hover:text-gray-700')}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && <WebhookDashboard pageId={pageId} />}
      {tab === 'deliveries' && <WebhookDeliveryLog pageId={pageId} />}
      {tab === 'retry' && <WebhookRetryPanel pageId={pageId} />}
      {tab === 'test' && <WebhookTester />}
      {tab === 'analytics' && <WebhookAnalytics pageId={pageId} />}
    </div>
  );
}

export { WebhookDashboard, WebhookDeliveryLog, WebhookRetryPanel, WebhookTester, WebhookAnalytics, WebhookManager, StatusBadge, Card, Modal };
