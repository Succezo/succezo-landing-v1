import React, { useState, useEffect } from 'react';
const API = '/api';
const api = async (url, opts = {}) => {
  const token = localStorage.getItem('bookme_token');
  const r = await fetch(`${API}${url}`, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.json()).error || 'Failed');
  return r.json();
};

export function IntegrationsHub() {
  const [category, setCategory] = useState('all');
  const [providers, setProviders] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [editing, setEditing] = useState(null);
  const [testing, setTesting] = useState(null);
  const [logs, setLogs] = useState([]);
  const [showLogs, setShowLogs] = useState(false);
  const [search, setSearch] = useState('');

  const categories = ['all', 'chat', 'email', 'sms', 'calendar', 'meeting', 'payment', 'shipping', 'crm', 'messaging', 'analytics', 'storage', 'auth'];
  const categoryIcons = { chat: '💬', email: '📧', sms: '📱', calendar: '📅', meeting: '🎥', payment: '💳', shipping: '📦', crm: '🏢', messaging: '💬', analytics: '📊', storage: '☁️', auth: '🔐' };

  useEffect(() => {
    Promise.all([
      category === 'all' ? api('/integrations/providers') : api(`/integrations/providers?category=${category}`),
      api('/integrations'),
    ]).then(([p, i]) => { setProviders(p); setIntegrations(i); });
  }, [category]);

  const connect = (provider) => setEditing({ provider, config_json: {}, name: '', category: provider.category || category });

  const saveIntegration = async () => {
    if (editing.id) {
      await api(`/integrations/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
    } else {
      await api('/integrations', { method: 'POST', body: JSON.stringify(editing) });
    }
    setEditing(null);
    api('/integrations').then(setIntegrations);
  };

  const testConnection = async (int) => {
    setTesting(int.id);
    try {
      const result = await api(`/integrations/${int.id}/test`, { method: 'POST' });
      alert(`✅ ${int.provider}: ${result.success ? 'Connected!' : result.error || 'Test failed'}`);
    } catch { alert('Test failed'); }
    setTesting(null);
  };

  const disconnect = async (id) => {
    if (!confirm('Disconnect this integration?')) return;
    await api(`/integrations/${id}`, { method: 'DELETE' });
    api('/integrations').then(setIntegrations);
  };

  const activeIntegrations = integrations.filter(i => i.status === 'active');
  const filtered = search ? providers.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.provider.toLowerCase().includes(search.toLowerCase())) : providers;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">🔌 Integrations Hub</h2>
          <p className="text-sm text-gray-600">{activeIntegrations.length} active connections across {new Set(integrations.map(i => i.category)).size} categories</p>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {categories.map(c => (
          <button key={c} onClick={() => setCategory(c)} className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap ${category === c ? 'bg-brand-600 text-white' : 'bg-white border hover:bg-gray-50'}`}>
            {c === 'all' ? 'All' : categoryIcons[c] || c.charAt(0).toUpperCase()} {c === 'all' ? 'Providers' : c.charAt(0).toUpperCase() + c.slice(1)}
            {c !== 'all' && integrations.filter(i => i.category === c && i.status === 'active').length > 0 && <span className="ml-1 text-xs bg-green-100 text-green-800 px-1.5 rounded-full">{integrations.filter(i => i.category === c && i.status === 'active').length}</span>}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Providers grid */}
        <div className="lg:col-span-2 space-y-4">
          <input placeholder="Search providers..." value={search} onChange={e => setSearch(e.target.value)} className="w-full border rounded px-3 py-2" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map(p => {
              const connected = integrations.find(i => i.provider === p.provider && i.category === p.category);
              return (
                <div key={`${p.category}-${p.provider}`} className="bg-white p-4 rounded-lg shadow border">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{p.name}</h3>
                      <p className="text-xs text-gray-500 mt-1">{p.description}</p>
                      <div className="flex gap-1 mt-2">
                        {JSON.parse(p.features || '[]').map(f => <span key={f} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{f}</span>)}
                      </div>
                      <span className="text-xs text-gray-400 mt-2 block">{p.setup_difficulty} setup</span>
                    </div>
                    <div>
                      {connected ? (
                        <div className="flex gap-1">
                          <button onClick={() => testConnection(connected)} disabled={testing === connected.id} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Test</button>
                          <button onClick={() => disconnect(connected.id)} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Disconnect</button>
                        </div>
                      ) : (
                        <button onClick={() => connect(p)} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded hover:bg-green-200">Connect</button>
                      )}
                    </div>
                  </div>
                  {connected && <div className="mt-2"><span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Active</span></div>}
                </div>
              );
            })}
          </div>
        </div>

        {/* Connection form + Active integrations */}
        <div className="space-y-4">
          {editing && (
            <div className="bg-white p-5 rounded-lg shadow border space-y-3">
              <h3 className="font-bold">{editing.id ? 'Edit' : 'Connect'} {editing.provider || providers.find(p => p.provider === editing.provider)?.name}</h3>
              {(() => {
                const provider = providers.find(p => p.provider === editing.provider);
                if (!provider) return null;
                const schema = JSON.parse(provider.config_schema || '{}');
                return (
                  <div className="space-y-3">
                    <input placeholder="Connection Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="w-full border rounded px-3 py-2" />
                    {Object.keys(schema).map(key => (
                      <div key={key}>
                        <label className="block text-xs text-gray-600 capitalize mb-1">{key.replace(/_/g, ' ')}</label>
                        {key.includes('secret') || key.includes('password') || key.includes('token') ? (
                          <input type="password" placeholder={key} value={editing.config_json?.[key] || ''} onChange={e => setEditing({ ...editing, config_json: { ...editing.config_json, [key]: e.target.value } })} className="w-full border rounded px-3 py-2 font-mono text-sm" />
                        ) : (
                          <input placeholder={key} value={editing.config_json?.[key] || ''} onChange={e => setEditing({ ...editing, config_json: { ...editing.config_json, [key]: e.target.value } })} className="w-full border rounded px-3 py-2" />
                        )}
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <button onClick={saveIntegration} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">{editing.id ? 'Update' : 'Connect'}</button>
                      <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded text-sm">Cancel</button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="bg-white p-5 rounded-lg shadow border">
            <h3 className="font-bold mb-3">Active Connections</h3>
            {integrations.filter(i => i.status === 'active').map(int => (
              <div key={int.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <span className="font-medium text-sm">{int.provider_name || int.provider}</span>
                  <span className="text-xs text-gray-500 block capitalize">{int.category}</span>
                </div>
                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Active</span>
              </div>
            ))}
            {!integrations.filter(i => i.status === 'active').length && <p className="text-sm text-gray-500">No active integrations</p>}
          </div>

          <button onClick={() => setShowLogs(!showLogs)} className="text-sm text-brand-600">📋 Integration Logs ({integrations.length > 0 ? 'View' : 'Empty'})</button>
          {showLogs && (
            <div className="bg-white p-4 rounded-lg shadow border max-h-64 overflow-auto">
              {api('/integrations/logs').then(r => r.ok ? r.json().then(l => { setLogs(l); }) : setLogs([]))}
              {logs.map(log => (
                <div key={log.id} className="py-1 border-b text-xs">
                  <span className="text-gray-500">{new Date(log.created_at).toLocaleString()}</span> — <span className={`${log.status === 'success' ? 'text-green-600' : 'text-red-600'}`}>{log.status}</span> {log.provider}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NotificationCenter() {
  const [notifications, setNotifications] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [editing, setEditing] = useState({ name: '', type: 'booking_confirmed', channel: 'email', subject: '', body_template: '', variables: [] });
  const [showSend, setShowSend] = useState(false);
  const [sendForm, setSendForm] = useState({ recipient_email: '', recipient_phone: '', channel: 'email', type: 'general', subject: '', body: '', data: {} });
  const [categories, setCategories] = useState([]);
  const [prefs, setPrefs] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    api('/notifications?limit=50').then(setNotifications);
    api('/notifications/templates').then(setTemplates);
    api('/notifications/categories').then(setCategories);
    api('/notifications/unread-count').then(r => setUnreadCount(r.count));
    api('/notifications/preferences').then(setPrefs);
  }, []);

  const markRead = async (id) => { await api(`/notifications/${id}/read`, { method: 'PUT' }); setNotifications(n => n.map(x => x.id === id ? { ...x, status: 'read' } : x)); };
  const markAllRead = async () => { await api('/notifications/read-all', { method: 'PUT' }); setNotifications(n => n.map(x => ({ ...x, status: 'read' }))); setUnreadCount(0); };

  const sendNotification = async () => {
    await api('/notifications/send', { method: 'POST', body: JSON.stringify(sendForm) });
    setShowSend(false);
    setSendForm({ recipient_email: '', recipient_phone: '', channel: 'email', type: 'general', subject: '', body: '', data: {} });
    api('/notifications?limit=50').then(setNotifications);
  };

  const saveTemplate = async () => {
    if (editing.id) await api(`/notifications/templates/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
    else await api('/notifications/templates', { method: 'POST', body: JSON.stringify(editing) });
    setEditing({ name: '', type: 'booking_confirmed', channel: 'email', subject: '', body_template: '', variables: [] });
    api('/notifications/templates').then(setTemplates);
  };

  const removeTemplate = async (id) => { if (!confirm('Delete template?')) return; await api(`/notifications/templates/${id}`, { method: 'DELETE' }); api('/notifications/templates').then(setTemplates); };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">🔔 Notifications</h2>
          <p className="text-sm text-gray-600">{unreadCount} unread</p>
        </div>
        <div className="flex gap-2">
          <button onClick={markAllRead} className="text-sm text-brand-600">Mark all read</button>
          <button onClick={() => setShowSend(true)} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">+ Send Notification</button>
        </div>
      </div>

      {showSend && (
        <div className="bg-white p-5 rounded-lg shadow space-y-3">
          <h3 className="font-bold">Send Notification</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Recipient Email" value={sendForm.recipient_email} onChange={e => setSendForm({ ...sendForm, recipient_email: e.target.value })} className="border rounded px-3 py-2" />
            <input placeholder="Recipient Phone" value={sendForm.recipient_phone} onChange={e => setSendForm({ ...sendForm, recipient_phone: e.target.value })} className="border rounded px-3 py-2" />
            <select value={sendForm.channel} onChange={e => setSendForm({ ...sendForm, channel: e.target.value })} className="border rounded px-3 py-2">
              <option value="email">Email</option><option value="sms">SMS</option><option value="whatsapp">WhatsApp</option><option value="telegram">Telegram</option><option value="in_app">In-App</option>
            </select>
            <select value={sendForm.type} onChange={e => setSendForm({ ...sendForm, type: e.target.value })} className="border rounded px-3 py-2">
              {categories.map(c => <option key={c.key} value={c.key}>{c.name}</option>)}
            </select>
            <input placeholder="Subject" value={sendForm.subject} onChange={e => setSendForm({ ...sendForm, subject: e.target.value })} className="border rounded px-3 py-2" />
            <div className="col-span-2">
              <textarea placeholder="Message body (use {{name}}, {{date}} etc.)" value={sendForm.body} onChange={e => setSendForm({ ...sendForm, body: e.target.value })} className="w-full border rounded px-3 py-2" rows="3" />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={sendNotification} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Send</button>
            <button onClick={() => setShowSend(false)} className="px-4 py-2 bg-gray-200 rounded text-sm">Cancel</button>
          </div>
        </div>
      )}

      {/* Recent notifications */}
      <div className="bg-white rounded-lg shadow divide-y">
        {notifications.slice(0, 20).map(n => (
          <div key={n.id} className={`p-3 flex items-start justify-between ${n.status !== 'read' ? 'bg-blue-50' : ''}`}>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs bg-gray-100 px-2 py-0.5 rounded capitalize">{n.channel}</span>
                <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{n.type}</span>
                <span className={`text-xs px-2 py-0.5 rounded ${n.status === 'delivered' ? 'bg-green-100 text-green-800' : n.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'}`}>{n.status}</span>
              </div>
              <p className="text-sm mt-1">{n.subject || n.body?.substring(0, 80)}</p>
              <span className="text-xs text-gray-400">{new Date(n.created_at).toLocaleString()}</span>
            </div>
            {n.status !== 'read' && <button onClick={() => markRead(n.id)} className="text-xs text-brand-600 ml-3">Read</button>}
          </div>
        ))}
        {!notifications.length && <p className="p-4 text-center text-gray-500">No notifications yet</p>}
      </div>

      {/* Templates */}
      <div className="space-y-3">
        <h3 className="font-bold">📋 Templates</h3>
        {editing && (
          <div className="bg-white p-4 rounded-lg shadow space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <input placeholder="Template Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
              <select value={editing.type} onChange={e => setEditing({ ...editing, type: e.target.value })} className="border rounded px-3 py-2">
                {categories.map(c => <option key={c.key} value={c.key}>{c.name}</option>)}
              </select>
              <select value={editing.channel} onChange={e => setEditing({ ...editing, channel: e.target.value })} className="border rounded px-3 py-2">
                <option value="email">Email</option><option value="sms">SMS</option><option value="whatsapp">WhatsApp</option>
              </select>
            </div>
            <input placeholder="Subject" value={editing.subject} onChange={e => setEditing({ ...editing, subject: e.target.value })} className="w-full border rounded px-3 py-2" />
            <textarea placeholder="Body template (use {{name}}, {{date}}, {{time}})" value={editing.body_template} onChange={e => setEditing({ ...editing, body_template: e.target.value })} className="w-full border rounded px-3 py-2" rows="4" />
            <div className="flex gap-2">
              <button onClick={saveTemplate} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Save Template</button>
              <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded text-sm">Cancel</button>
            </div>
          </div>
        )}
        <div className="space-y-2">
          {templates.map(t => (
            <div key={t.id} className="bg-white p-3 rounded-lg shadow flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{t.channel}</span>
                  <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{t.type}</span>
                </div>
                <p className="text-sm text-gray-600 mt-1">{t.body_template?.substring(0, 100)}</p>
              </div>
              <div className="flex gap-2 ml-3">
                <button onClick={() => setEditing(t)} className="text-sm text-brand-600">Edit</button>
                <button onClick={() => removeTemplate(t.id)} className="text-sm text-red-600">Delete</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WorkflowBuilder() {
  const [workflows, setWorkflows] = useState([]);
  const [editing, setEditing] = useState({ name: '', trigger_event: '', actions_json: [] });
  const [logs, setLogs] = useState([]);

  useEffect(() => { api('/workflows').then(setWorkflows); }, []);

  const save = async () => {
    if (editing.id) await api(`/workflows/${editing.id}`, { method: 'PUT', body: JSON.stringify(editing) });
    else await api('/workflows', { method: 'POST', body: JSON.stringify(editing) });
    setEditing({ name: '', trigger_event: '', actions_json: [] });
    api('/workflows').then(setWorkflows);
  };

  const toggle = async (w) => { await api(`/workflows/${w.id}`, { method: 'PUT', body: { is_active: w.is_active ? 0 : 1 } }); api('/workflows').then(setWorkflows); };
  const remove = async (id) => { if (!confirm('Delete?')) return; await api(`/workflows/${id}`, { method: 'DELETE' }); api('/workflows').then(setWorkflows); };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">⚡ Workflow Automation</h2>
      {editing && (
        <div className="bg-white p-5 rounded-lg shadow space-y-3">
          <h3 className="font-bold">{editing.id ? 'Edit' : 'New'} Workflow</h3>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Workflow Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2" />
            <select value={editing.trigger_event} onChange={e => setEditing({ ...editing, trigger_event: e.target.value })} className="border rounded px-3 py-2">
              <option value="">Select Trigger...</option>
              <option value="booking_created">Booking Created</option>
              <option value="booking_cancelled">Booking Cancelled</option>
              <option value="booking_completed">Booking Completed</option>
              <option value="lead_created">Lead Created</option>
              <option value="lead_status_changed">Lead Status Changed</option>
              <option value="form_submitted">Form Submitted</option>
              <option value="payment_received">Payment Received</option>
              <option value="waitlist_joined">Waitlist Joined</option>
            </select>
          </div>
          <textarea value={JSON.stringify(editing.actions_json, null, 2)} onChange={e => { try { setEditing({ ...editing, actions_json: JSON.parse(e.target.value) }); } catch {} }} className="w-full border rounded px-3 py-2 font-mono text-sm" rows="8" placeholder='[{"type": "send_email", "to": "{{email}}", "subject": "Booking Confirmed", "body": "Hi {{name}}, your booking is confirmed."}]' />
          <div className="flex gap-2">
            <button onClick={save} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Save</button>
            <button onClick={() => setEditing(null)} className="px-4 py-2 bg-gray-200 rounded text-sm">Cancel</button>
          </div>
        </div>
      )}
      <div className="space-y-3">
        {workflows.map(w => (
          <div key={w.id} className="bg-white p-4 rounded-lg shadow flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{w.name}</h3>
                <button onClick={() => toggle(w)} className={`text-xs px-2 py-1 rounded ${w.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>{w.is_active ? 'Active' : 'Inactive'}</button>
              </div>
              <p className="text-sm text-gray-600 mt-1">Trigger: <code className="text-xs bg-gray-100 px-1 rounded">{w.trigger_event}</code></p>
              <span className="text-xs text-gray-400">{w.execution_count || 0} executions</span>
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

export function WebhooksManager() {
  const [webhooks, setWebhooks] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [editing, setEditing] = useState({ integration_id: '', url: '', secret: '', events: [] });

  useEffect(() => {
    Promise.all([api('/integrations/webhooks'), api('/integrations')]).then(([w, i]) => { setWebhooks(w); setIntegrations(i); });
  }, []);

  const save = async () => {
    await api('/integrations/webhooks', { method: 'POST', body: JSON.stringify(editing) });
    setEditing({ integration_id: '', url: '', secret: '', events: [] });
    api('/integrations/webhooks').then(setWebhooks);
  };

  const remove = async (id) => { if (!confirm('Delete webhook?')) return; await api(`/integrations/webhooks/${id}`, { method: 'DELETE' }); api('/integrations/webhooks').then(setWebhooks); };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">🪝 Webhooks</h2>
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <select value={editing.integration_id} onChange={e => setEditing({ ...editing, integration_id: e.target.value })} className="border rounded px-3 py-2">
            <option value="">Select Integration...</option>
            {integrations.map(i => <option key={i.id} value={i.id}>{i.provider_name || i.provider} ({i.category})</option>)}
          </select>
          <input placeholder="Webhook URL" value={editing.url} onChange={e => setEditing({ ...editing, url: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Secret (optional)" value={editing.secret} onChange={e => setEditing({ ...editing, secret: e.target.value })} className="border rounded px-3 py-2" />
          <input placeholder="Events (comma-separated)" value={(editing.events || []).join(', ')} onChange={e => setEditing({ ...editing, events: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} className="border rounded px-3 py-2" />
        </div>
        <button onClick={save} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Add Webhook</button>
      </div>
      <div className="space-y-2">
        {webhooks.map(w => (
          <div key={w.id} className="bg-white p-3 rounded-lg shadow flex items-center justify-between">
            <div>
              <span className="font-medium text-sm">{w.url}</span>
              <span className="text-xs text-gray-500 ml-2">{w.category}/{w.provider}</span>
              <div className="flex gap-1 mt-1">
                {(w.events || []).map(e => <span key={e} className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{e}</span>)}
              </div>
            </div>
            <button onClick={() => remove(w.id)} className="text-sm text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function APIManager() {
  const [keys, setKeys] = useState([]);
  const [editing, setEditing] = useState({ name: '', scopes: ['*'] });
  const [newKey, setNewKey] = useState(null);

  useEffect(() => { api('/integrations/api-keys').then(setKeys); }, []);

  const createKey = async () => {
    const result = await api('/integrations/api-keys', { method: 'POST', body: JSON.stringify(editing) });
    setNewKey(result.key);
    setEditing({ name: '', scopes: ['*'] });
    api('/integrations/api-keys').then(setKeys);
  };

  const removeKey = async (id) => { if (!confirm('Delete API key?')) return; await api(`/integrations/api-keys/${id}`, { method: 'DELETE' }); api('/integrations/api-keys').then(setKeys); };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">🔑 API Keys</h2>
      {newKey && (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
          <p className="text-sm font-medium">New API Key Created!</p>
          <code className="text-xs bg-white p-2 rounded block mt-1 break-all">{newKey}</code>
          <p className="text-xs text-yellow-800 mt-1">Save this key now. It won't be shown again.</p>
          <button onClick={() => setNewKey(null)} className="text-sm text-brand-600 mt-2">Dismiss</button>
        </div>
      )}
      <div className="bg-white p-4 rounded-lg shadow space-y-3">
        <div className="flex gap-3">
          <input placeholder="Key Name" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} className="border rounded px-3 py-2 flex-1" />
          <button onClick={createKey} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Create Key</button>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow divide-y">
        {keys.map(k => (
          <div key={k.id} className="p-3 flex items-center justify-between">
            <div>
              <span className="font-medium">{k.name}</span>
              <code className="text-xs bg-gray-100 px-2 py-0.5 rounded ml-2">{k.key_prefix}...</code>
              <span className="text-xs text-gray-400 ml-2">Used: {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : 'Never'}</span>
            </div>
            <button onClick={() => removeKey(k.id)} className="text-sm text-red-600">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AIChatbot() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [leadScore, setLeadScore] = useState(null);
  const [smartReplies, setSmartReplies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState(null);

  useEffect(() => { api('/ai/config').then(setConfig); }, []);

  const send = async () => {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    setMessages(m => [...m, userMsg]);
    setLoading(true);
    try {
      const result = await api('/ai/chat', { method: 'POST', body: JSON.stringify({ message: input }) });
      setMessages(m => [...m, { role: 'assistant', content: result.reply }]);
      if (result.lead_score) setLeadScore(result.lead_score);
      if (result.smart_replies) setSmartReplies(result.smart_replies);
    } catch { setMessages(m => [...m, { role: 'assistant', content: 'Sorry, I had trouble responding. Please try again.' }]); }
    setLoading(false);
    setInput('');
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">🤖 AI Chatbot</h2>
      {!config ? (
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
          <p className="text-sm">No AI provider connected. Go to <strong>Integrations Hub</strong> to connect OpenAI, Claude, Gemini, or another AI provider.</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-lg shadow border overflow-hidden">
            <div className="bg-gray-50 p-3 border-b flex items-center justify-between">
              <span className="text-sm font-medium">AI Assistant ({config.provider} / {config.model})</span>
              <a href="/integrations" className="text-xs text-brand-600">Change Provider</a>
            </div>
            <div className="h-96 overflow-y-auto p-4 space-y-3">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-3/4 px-4 py-2 rounded-lg text-sm ${m.role === 'user' ? 'bg-brand-600 text-white' : 'bg-gray-100'}`}>{m.content}</div>
                </div>
              ))}
              {loading && <div className="text-sm text-gray-500">Thinking...</div>}
            </div>
            {smartReplies.length > 0 && (
              <div className="px-4 py-2 border-t flex gap-2">
                {smartReplies.map((r, i) => (
                  <button key={i} onClick={() => { setInput(r); setSmartReplies([]); }} className="text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-full hover:bg-blue-100">{r}</button>
                ))}
              </div>
            )}
            <div className="p-3 border-t flex gap-2">
              <input value={input} onChange={e => setInput(e.target.value)} onKeyPress={e => e.key === 'Enter' && send()} placeholder="Type a message..." className="flex-1 border rounded px-3 py-2 text-sm" />
              <button onClick={send} disabled={loading} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">Send</button>
            </div>
          </div>
          {leadScore && (
            <div className="bg-white p-4 rounded-lg shadow border">
              <span className="text-sm font-medium">Lead Score: </span>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${leadScore}%` }}></div>
              </div>
              <span className="text-xs text-gray-500">{leadScore}/100</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function AIContentGenerator() {
  const [prompt, setPrompt] = useState('');
  const [generations, setGenerations] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { api('/ai/content-generations').then(setGenerations); }, []);

  const generate = async () => {
    setLoading(true);
    try {
      const result = await api('/ai/generate-content', { method: 'POST', body: JSON.stringify({ prompt, type: 'page' }) });
      setGenerations(g => [result, ...g]);
    } catch {}
    setLoading(false);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">✨ AI Content Generator</h2>
      <div className="bg-white p-5 rounded-lg shadow space-y-3">
        <textarea placeholder="Describe your landing page... e.g., 'A landing page for a fitness studio offering personal training, with hero, features, testimonials, and pricing sections'" value={prompt} onChange={e => setPrompt(e.target.value)} className="w-full border rounded px-3 py-2" rows="4" />
        <button onClick={generate} disabled={loading || !prompt} className="px-4 py-2 bg-brand-600 text-white rounded text-sm">{loading ? 'Generating...' : 'Generate Page Content'}</button>
      </div>
      <div className="space-y-3">
        {generations.map(g => (
          <div key={g.id} className="bg-white p-4 rounded-lg shadow">
            <p className="text-xs text-gray-500 mb-2">{new Date(g.created_at).toLocaleString()}</p>
            <pre className="text-sm whitespace-pre-wrap font-mono bg-gray-50 p-3 rounded max-h-64 overflow-auto">{g.generated_content || g.status}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}

export function WebhookLogs() {
  const [logs, setLogs] = useState([]);
  useEffect(() => { api('/integrations/logs?limit=100').then(r => r.ok && r.json().then(l => setLogs(l))); }, []);
  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">📋 Integration Logs</h2>
      <div className="bg-white rounded-lg shadow overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr><th className="p-3 text-left">Time</th><th className="p-3 text-left">Category</th><th className="p-3 text-left">Provider</th><th className="p-3 text-left">Status</th><th className="p-3 text-left">Error</th></tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.id} className="border-t text-sm">
                <td className="p-3 text-xs">{new Date(l.created_at).toLocaleString()}</td>
                <td className="p-3 capitalize">{l.category}</td>
                <td className="p-3">{l.provider}</td>
                <td className="p-3"><span className={`text-xs px-2 py-1 rounded ${l.status === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{l.status}</span></td>
                <td className="p-3 text-xs text-red-600">{l.error_message || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!logs.length && <p className="p-4 text-center text-gray-500">No logs yet</p>}
      </div>
    </div>
  );
}
