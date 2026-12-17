/**
 * Notification Preferences — Admin UI
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function NotificationPreferences({ adminId }) {
  const [preferences, setPreferences] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('preferences');
  const [showTemplate, setShowTemplate] = useState(false);

  const channels = [
    { value: 'email', label: 'Email', icon: '📧', color: 'bg-blue-100 text-blue-700' },
    { value: 'sms', label: 'SMS', icon: '📱', color: 'bg-green-100 text-green-700' },
    { value: 'whatsapp', label: 'WhatsApp', icon: '💬', color: 'bg-green-100 text-green-700' },
    { value: 'push', label: 'Push', icon: '🔔', color: 'bg-orange-100 text-orange-700' },
    { value: 'in_app', label: 'In-App', icon: '📢', color: 'bg-purple-100 text-purple-700' }
  ];

  const categories = ['booking', 'payment', 'reminder', 'marketing', 'system', 'general'];
  const digests = ['immediate', 'hourly', 'daily', 'weekly'];

  useEffect(() => { loadAll(); }, []);

  function loadAll() {
    api.get('/notification-preferences').then(r => setPreferences(r.data || [])).catch(() => {});
    api.get('/notification-templates').then(r => setTemplates(r.data || [])).catch(() => {});
    api.get('/notification-log').then(r => setLogs(r.data.logs || [])).catch(() => {});
    api.get('/notifications/stats').then(r => setStats(r.data)).catch(() => {});
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Notifications</h2>
        <p className="text-sm text-gray-500 mt-1">Configure notification preferences, templates, and view delivery logs</p>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {[['preferences', 'Preferences'], ['templates', 'Templates'], ['logs', 'Delivery Log'], ['stats', 'Statistics']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`px-3 py-1.5 rounded-md text-sm transition ${tab === key ? 'bg-white shadow text-blue-600 font-medium' : 'text-gray-600 hover:text-gray-900'}`}>{label}</button>
        ))}
      </div>

      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-blue-600">{stats.sent}</div><div className="text-xs text-gray-500">Sent</div></div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-green-600">{stats.delivered}</div><div className="text-xs text-gray-500">Delivered</div></div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-red-600">{stats.failed}</div><div className="text-xs text-gray-500">Failed</div></div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-purple-600">{stats.delivery_rate}%</div><div className="text-xs text-gray-500">Delivery Rate</div></div>
        </div>
      )}

      {tab === 'preferences' && (
        <div className="space-y-4">
          {preferences.map(pref => (
            <div key={pref.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-medium">{pref.user_id}</h3>
                  <span className="text-xs text-gray-500 capitalize">{pref.user_type}</span>
                </div>
                <span className={`px-2 py-0.5 rounded text-xs ${pref.unsubscribed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{pref.unsubscribed ? 'Unsubscribed' : 'Active'}</span>
              </div>
              <div className="grid grid-cols-5 gap-3">
                {channels.map(ch => (
                  <label key={ch.value} className={`flex flex-col items-center gap-1 p-3 rounded-lg border cursor-pointer transition ${pref.channels_json?.[ch.value] ? 'border-blue-300 bg-blue-50' : 'border-gray-200'}`}>
                    <input type="checkbox" checked={pref.channels_json?.[ch.value] || false} onChange={async (e) => {
                      const newChannels = { ...pref.channels_json, [ch.value]: e.target.checked };
                      await api.put(`/notification-preferences/${pref.id}`, { ...pref, channels_json: newChannels });
                      loadAll();
                    }} />
                    <span className="text-lg">{ch.icon}</span>
                    <span className="text-xs">{ch.label}</span>
                  </label>
                ))}
              </div>
              <div className="flex items-center gap-3 mt-4 text-sm">
                <div><label className="text-xs text-gray-500 block mb-1">Prior Notify (min before)</label>
                  <input type="number" className="w-20 text-sm border border-gray-200 rounded px-2 py-1" value={pref.prior_notify_minutes} onChange={async (e) => { await api.put(`/notification-preferences/${pref.id}`, { ...pref, prior_notify_minutes: parseInt(e.target.value) }); loadAll(); }} /></div>
                <div><label className="text-xs text-gray-500 block mb-1">Digest Mode</label>
                  <select className="text-sm border border-gray-200 rounded px-2 py-1" value={pref.digest_mode} onChange={async (e) => { await api.put(`/notification-preferences/${pref.id}`, { ...pref, digest_mode: e.target.value }); loadAll(); }}>{digests.map(d => <option key={d} value={d}>{d}</option>)}</select></div>
                {pref.quiet_hours_enabled && <span className="text-xs text-gray-400">🌙 Quiet: {pref.quiet_hours_start}–{pref.quiet_hours_end}</span>}
              </div>
            </div>
          ))}
          {preferences.length === 0 && <p className="text-sm text-gray-400 text-center py-8">No notification preferences configured yet</p>}
        </div>
      )}

      {tab === 'templates' && (
        <div className="space-y-4">
          {showTemplate && <TemplateForm onCreated={() => { setShowTemplate(false); loadAll(); }} onCancel={() => setShowTemplate(false)} channels={channels} />}
          <button onClick={() => setShowTemplate(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ New Template</button>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map(t => (
              <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium">{t.name}</h3>
                  <span className="px-2 py-0.5 rounded text-xs bg-blue-100 text-blue-700 capitalize">{t.category}</span>
                </div>
                <p className="text-sm text-gray-600">{t.subject}</p>
                <p className="text-xs text-gray-400 mt-2 line-clamp-2">{t.body_text?.slice(0, 150)}</p>
                <div className="flex items-center gap-2 mt-3">
                  {(JSON.parse(t.channels_json || '[]')).map(ch => channels.find(c => c.value === ch)?.icon).filter(Boolean).map((icon, i) => <span key={i}>{icon}</span>)}
                  {t.is_default && <span className="text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded">Default</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Channel</th><th className="p-3">Recipient</th><th className="p-3">Subject</th><th className="p-3">Status</th><th className="p-3">Sent</th></tr></thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} className="border-t border-gray-100">
                  <td className="p-3 capitalize">{log.channel}</td>
                  <td className="p-3 text-gray-600 truncate max-w-xs">{log.recipient}</td>
                  <td className="p-3 truncate max-w-sm">{log.subject}</td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${log.status === 'sent' || log.status === 'delivered' || log.status === 'read' ? 'bg-green-100 text-green-700' : log.status === 'failed' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>{log.status}</span></td>
                  <td className="p-3 text-xs text-gray-500">{log.sent_at ? new Date(log.sent_at).toLocaleString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TemplateForm({ onCreated, onCancel, channels }) {
  const [form, setForm] = useState({ name: '', category: 'general', subject: '', body_text: '', channels_json: ['email'] });
  const toggleChannel = (ch) => {
    setForm({ ...form, channels_json: form.channels_json.includes(ch) ? form.channels_json.filter(c => c !== ch) : [...form.channels_json, ch] });
  };
  return (
    <div className="bg-gray-50 rounded-xl p-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Category</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{['booking', 'payment', 'reminder', 'marketing', 'system', 'general'].map(c => <option key={c} value={c}>{c}</option>)}</select></div>
      </div>
      <input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Subject line" />
      <textarea className="w-full text-sm border border-gray-200 rounded-lg p-3" rows="3" value={form.body_text} onChange={e => setForm({ ...form, body_text: e.target.value })} placeholder="Body text (use {{variable}} for variables)" />
      <div className="flex gap-2">
        {channels.map(ch => (
          <button key={ch.value} type="button" onClick={() => toggleChannel(ch.value)} className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm border ${form.channels_json.includes(ch.value) ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200 text-gray-500'}`}>{ch.icon} {ch.label}</button>
        ))}
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.name.trim() || !form.subject.trim()) return; api.post('/notification-templates', form).then(() => onCreated()); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create Template</button>
      </div>
    </div>
  );
}

export default NotificationPreferences;
