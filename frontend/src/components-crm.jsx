/**
 * CRM Suite — Full Multi-User CRM Frontend Components
 * Integrates into the existing admin panel via App.jsx routing
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

// ── Shared hooks ──────────────────────────────────────────────

function useApi() {
  const token = localStorage.getItem('bookme_token');
  return useCallback(async (path, opts = {}) => {
    const r = await fetch(`${API}${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
        ...opts.headers
      }
    });
    if (r.status === 401) {
      localStorage.removeItem('bookme_admin');
      localStorage.removeItem('bookme_token');
      window.location.href = '/login';
    }
    return r;
  }, [token]);
}

function usePage() {
  const [pageId, setPageId] = useState(() => localStorage.getItem('bookme_page') || 'all');
  return [pageId, setPageId];
}

// ── CrmDashboard ──────────────────────────────────────────────

export function CrmDashboard({ setPage }) {
  const api = useApi();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/crm/dashboard').then(r => r.json()).then(d => { setData(d); setLoading(false); });
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading dashboard…</div>;
  if (!data) return <div className="p-8 text-center text-red-500">Failed to load dashboard</div>;

  const { leads, deals, tasks, activities, performers, recentActivity, notifications } = data;

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="Total Leads" value={leads.total} subtitle={`${leads.newToday} new today`} icon="🎯" color="blue" />
        <KpiCard title="Hot Leads" value={leads.hot} subtitle="Active prospects" icon="🔥" color="red" />
        <KpiCard title="Open Deals" value={deals.open} subtitle={`$${(deals.pipelineValue/1000).toFixed(0)}K pipeline`} icon="💰" color="green" />
        <KpiCard title="My Tasks" value={tasks.myTasks} subtitle={`${tasks.overdue} overdue`} icon="✅" color="yellow" />
      </div>

      {/* Pipeline + Conversion */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">Deal Pipeline</h3>
          {deals.pipelineStats?.length ? (
            <div className="space-y-2">
              {deals.pipelineStats.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: s.color }} />
                  <span className="text-sm flex-1">{s.stage_name}</span>
                  <span className="text-sm font-medium">{s.cnt}</span>
                  <span className="text-xs text-gray-500">${(s.total || 0).toLocaleString()}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-gray-400 text-sm">No open deals</p>}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">Conversion</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Win Rate</span><span className="font-medium">{deals.winRate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-green-500 h-2 rounded-full" style={{ width: `${deals.winRate}%` }} /></div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Conversion</span><span className="font-medium">{deals.conversionRate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2"><div className="bg-blue-500 h-2 rounded-full" style={{ width: `${deals.conversionRate}%` }} /></div>
            </div>
            <div className="pt-2 text-sm">
              <span className="text-gray-600">Avg Deal Size: </span>
              <span className="font-semibold">${deals.avgDealSize.toFixed(0)}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">Top Performers</h3>
          {performers?.length ? (
            <div className="space-y-2">
              {performers.map((p, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">{p.name[0]}</div>
                  <span className="text-sm flex-1">{p.name}</span>
                  <span className="text-sm font-medium">${(p.revenue || 0).toLocaleString()}</span>
                  <span className="text-xs text-gray-500">{p.deals} deals</span>
                </div>
              ))}
            </div>
          ) : <p className="text-gray-400 text-sm">No closed deals this period</p>}
        </div>
      </div>

      {/* Lead Sources + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">Lead Sources</h3>
          {leads.sources?.length ? (
            <div className="space-y-2">
              {leads.sources.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: s.color || '#6366f1' }} />
                  <span className="text-sm flex-1">{s.name || 'Unknown'}</span>
                  <span className="text-sm font-medium">{s.cnt}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-gray-400 text-sm">No leads yet</p>}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-3">Recent Activity</h3>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {recentActivity?.map((a, i) => (
              <div key={i} className="flex items-start gap-2 text-sm">
                <span className="text-gray-400 shrink-0">{new Date(a.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                <span className="text-gray-600">{a.description || a.event_type}</span>
              </div>
            )) || <p className="text-gray-400 text-sm">No recent activity</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon, color }) {
  const colors = { blue: 'bg-blue-50 text-blue-600', red: 'bg-red-50 text-red-600', green: 'bg-green-50 text-green-600', yellow: 'bg-yellow-50 text-yellow-600', purple: 'bg-purple-50 text-purple-600' };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
          <p className="text-xs text-gray-400 mt-1">{subtitle}</p>
        </div>
        <span className={`text-3xl p-3 rounded-xl ${colors[color] || colors.blue}`}>{icon}</span>
      </div>
    </div>
  );
}

// ── CrmLeads ─────────────────────────────────────────────────

export function CrmLeads({ setPage }) {
  const api = useApi();
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [users, setUsers] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [stages, setStages] = useState([]);
  const [sources, setSources] = useState([]);
  const [filter, setFilter] = useState({});

  useEffect(() => {
    Promise.all([
      api.get('/api/crm/leads').then(r => r.json()),
      api.get('/api/crm/users').then(r => r.json()),
      api.get('/api/crm/lead-statuses').then(r => r.json()),
      api.get('/api/crm/lifecycle-stages').then(r => r.json()),
      api.get('/api/crm/lead-sources').then(r => r.json()),
    ]).then(([l, u, st, lc, so]) => {
      setLeads(l); setUsers(u); setStatuses(st); setStages(lc); setSources(so); setLoading(false);
    });
  }, []);

  const refresh = () => {
    setLoading(true);
    api.get('/api/crm/leads').then(r => r.json()).then(l => { setLeads(l); setLoading(false); });
  };

  const assignLead = async (leadId, userId) => {
    await api.post(`/api/crm/leads/${leadId}/assign`, { method: 'POST', body: JSON.stringify({ user_id: userId, reason: 'Assigned from admin' }) });
    refresh();
  };

  const deleteLead = async (id) => {
    if (!confirm('Delete this lead?')) return;
    await api.delete(`/api/crm/leads/${id}`);
    refresh();
  };

  if (selected) return <LeadDetail lead={selected} setSelected={setSelected} refresh={refresh} users={users} statuses={statuses} stages={stages} sources={sources} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <input type="text" placeholder="Search leads…" value={search} onChange={e => setSearch(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm w-64" />
          <select value={filter.status_id || ''} onChange={e => setFilter({ ...filter, status_id: e.target.value })}
            className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Statuses</option>
            {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Lead</button>
      </div>

      {showForm && <LeadForm onClose={() => setShowForm(false)} refresh={refresh} users={users} statuses={statuses} stages={stages} sources={sources} />}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Email</th>
              <th className="text-left p-3">Company</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Stage</th>
              <th className="text-left p-3">Score</th>
              <th className="text-left p-3">Owner</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.length === 0 && <tr><td colSpan="8" className="p-8 text-center text-gray-400">No leads found. Add your first lead to get started.</td></tr>}
            {leads.filter(l => !search || l.full_name?.toLowerCase().includes(search.toLowerCase()) || l.email?.toLowerCase().includes(search.toLowerCase()) || l.company?.toLowerCase().includes(search.toLowerCase()))
              .map(l => {
                const status = statuses.find(s => s.id === l.status_id);
                const stage = stages.find(s => s.id === l.lifecycle_stage_id);
                const owner = users.find(u => u.id === l.owner_user_id);
                return (
                  <tr key={l.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setSelected(l)}>
                    <td className="p-3 font-medium">{l.full_name || l.email}</td>
                    <td className="p-3 text-gray-600">{l.email}</td>
                    <td className="p-3">{l.company || '-'}</td>
                    <td className="p-3"><span className="px-2 py-1 rounded-full text-xs" style={{ background: (status?.color || '#94a3b8') + '20', color: status?.color || '#64748b' }}>{status?.name || 'New'}</span></td>
                    <td className="p-3"><span className="px-2 py-1 rounded-full text-xs" style={{ background: (stage?.color || '#6366f1') + '20', color: stage?.color || '#6366f1' }}>{stage?.name || '-'}</span></td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-1.5"><div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${l.score}%` }} /></div>
                        <span className="text-xs">{l.score}</span>
                      </div>
                    </td>
                    <td className="p-3">{owner?.name || '-'}</td>
                    <td className="p-3">
                      <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setSelected(l)} className="text-blue-600 hover:bg-blue-50 px-2 py-1 rounded text-xs">View</button>
                        <button onClick={() => deleteLead(l.id)} className="text-red-600 hover:bg-red-50 px-2 py-1 rounded text-xs">Delete</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LeadDetail({ lead, setSelected, refresh, users, statuses, stages, sources }) {
  const api = useApi();
  const [tab, setTab] = useState('details');
  const [activities, setActivities] = useState([]);
  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [newNote, setNewNote] = useState('');

  useEffect(() => {
    Promise.all([
      api.get(`/api/crm/activities?lead_id=${lead.id}`).then(r => r.json()),
      api.get(`/api/crm/notes?lead_id=${lead.id}`).then(r => r.json()),
      api.get(`/api/crm/tasks?lead_id=${lead.id}`).then(r => r.json()),
    ]).then(([a, n, t]) => { setActivities(a); setNotes(n); setTasks(t); });
  }, [lead.id]);

  const updateLead = async (data) => {
    await api.put(`/api/crm/leads/${lead.id}`, { method: 'PUT', body: JSON.stringify(data) });
    refresh();
  };

  const addNote = async () => {
    if (!newNote.trim()) return;
    await api.post('/api/crm/notes', { method: 'POST', body: JSON.stringify({ content: newNote, lead_id: lead.id }) });
    setNewNote('');
    const n = await api.get(`/api/crm/notes?lead_id=${lead.id}`).then(r => r.json());
    setNotes(n);
  };

  const addActivity = async (type, subject, desc) => {
    await api.post('/api/crm/activities', { method: 'POST', body: JSON.stringify({ type, subject, description: desc, lead_id: lead.id, status: 'completed' }) });
    const a = await api.get(`/api/crm/activities?lead_id=${lead.id}`).then(r => r.json());
    setActivities(a);
  };

  const tabs = [
    { id: 'details', label: 'Details' },
    { id: 'activities', label: `Activity (${activities.length})` },
    { id: 'notes', label: `Notes (${notes.length})` },
    { id: 'tasks', label: `Tasks (${tasks.length})` },
    { id: 'history', label: 'History' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => { setSelected(null); refresh(); }} className="text-gray-500 hover:text-gray-700 text-sm">← Back to Leads</button>
        <div className="flex gap-2">
          <button onClick={() => addActivity('call', 'Quick Call', 'Logged a quick call with lead')} className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-green-700">📞 Log Call</button>
          <button onClick={() => addActivity('email', 'Email Sent', 'Sent email to lead')} className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-blue-700">✉️ Log Email</button>
          <button onClick={() => addActivity('meeting', 'Meeting', 'Scheduled a meeting')} className="bg-purple-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-purple-700">📅 Log Meeting</button>
        </div>
      </div>

      <div className="flex gap-1 border-b">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm ${tab === t.id ? 'border-b-2 border-blue-600 text-blue-600 font-medium' : 'text-gray-500'}`}>{t.label}</button>
        ))}
      </div>

      {tab === 'details' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Full Name" value={lead.full_name} onChange={v => updateLead({ full_name: v })} />
            <Field label="Email" value={lead.email} onChange={v => updateLead({ email: v })} />
            <Field label="Phone" value={lead.phone} onChange={v => updateLead({ phone: v })} />
            <Field label="Company" value={lead.company} onChange={v => updateLead({ company: v })} />
            <Field label="Job Title" value={lead.job_title} onChange={v => updateLead({ job_title: v })} />
            <Field label="Website" value={lead.website} onChange={v => updateLead({ website: v })} />
            <div>
              <label className="text-xs text-gray-500 block mb-1">Status</label>
              <select value={lead.status_id || ''} onChange={e => updateLead({ status_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
                <option value="">Select status</option>
                {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Lifecycle Stage</label>
              <select value={lead.lifecycle_stage_id || ''} onChange={e => updateLead({ lifecycle_stage_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
                <option value="">Select stage</option>
                {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Owner</label>
              <select value={lead.owner_user_id || ''} onChange={e => updateLead({ owner_user_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
                <option value="">Unassigned</option>
                {users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Source</label>
              <select value={lead.source_id || ''} onChange={e => updateLead({ source_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
                <option value="">Select source</option>
                {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Estimated Value ($)</label>
              <input type="number" value={lead.estimated_value || 0} onChange={e => updateLead({ estimated_value: parseFloat(e.target.value) || 0 })} className="border rounded-lg px-3 py-2 text-sm w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-500 block mb-1">Score ({lead.score}/100)</label>
              <input type="range" min="0" max="100" value={lead.score || 0} onChange={e => api.post(`/api/crm/leads/${lead.id}/score`, { method: 'POST', body: JSON.stringify({ delta: parseInt(e.target.value) - (lead.score || 0), reason: 'Manual' }) }).then(refresh)} className="w-full" />
            </div>
          </div>
        </div>
      )}

      {tab === 'activities' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-semibold mb-3">Activity Timeline</h3>
          {activities.length === 0 && <p className="text-gray-400 text-sm">No activities yet.</p>}
          <div className="space-y-3">
            {activities.map(a => (
              <div key={a.id} className="flex gap-3 text-sm border-l-2 pl-3" style={{ borderColor: activityColor(a.type) }}>
                <div className="flex-1">
                  <span className="font-medium">{a.subject || a.type}</span>
                  <span className="text-gray-400 ml-2">{new Date(a.created_at).toLocaleString()}</span>
                  {a.description && <p className="text-gray-600 mt-0.5">{a.description}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-3">
          <h3 className="font-semibold mb-3">Notes</h3>
          <div className="flex gap-2">
            <input value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="Add a note…" className="border rounded-lg px-3 py-2 text-sm flex-1" onKeyDown={e => e.key === 'Enter' && addNote()} />
            <button onClick={addNote} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Add</button>
          </div>
          {notes.map(n => (
            <div key={n.id} className="border rounded-lg p-3 text-sm">
              <p>{n.content}</p>
              <span className="text-xs text-gray-400">{new Date(n.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-semibold mb-3">Related Tasks</h3>
          {tasks.length === 0 && <p className="text-gray-400 text-sm">No tasks for this lead.</p>}
          <div className="space-y-2">
            {tasks.map(t => (
              <div key={t.id} className="border rounded-lg p-3 flex items-center justify-between">
                <div>
                  <span className="font-medium text-sm">{t.title}</span>
                  <span className="text-xs text-gray-400 ml-2">{t.status} · {t.due_date || 'no date'}</span>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-xs ${taskStatusColor(t.status)}`}>{t.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-semibold mb-3">Assignment & Score History</h3>
          <div className="space-y-2">
            {lead.history?.map(h => (
              <div key={h.id} className="text-sm border-b pb-2">
                <span className="text-gray-500">{new Date(h.assigned_at).toLocaleString()}</span> — {h.reason}
              </div>
            ))}
            {lead.history?.length === 0 && <p className="text-gray-400 text-sm">No history yet.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function LeadForm({ onClose, refresh, users, statuses, stages, sources }) {
  const api = useApi();
  const [form, setForm] = useState({ first_name: '', last_name: '', full_name: '', email: '', phone: '', company: '', job_title: '', status_id: '', lifecycle_stage_id: '', owner_user_id: '', source_id: '', estimated_value: 0 });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/leads', { method: 'POST', body: JSON.stringify(form) });
    onClose(); refresh();
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Add New Lead</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="First Name" value={form.first_name} onChange={set('first_name')} />
        <Field label="Last Name" value={form.last_name} onChange={set('last_name')} />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} />
        <Field label="Phone" value={form.phone} onChange={set('phone')} />
        <Field label="Company" value={form.company} onChange={set('company')} />
        <Field label="Job Title" value={form.job_title} onChange={set('job_title')} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Status</label>
          <select value={form.status_id} onChange={set('status_id')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="">Select status</option>
            {statuses.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Lifecycle Stage</label>
          <select value={form.lifecycle_stage_id} onChange={set('lifecycle_stage_id')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="">Select stage</option>
            {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Owner</label>
          <select value={form.owner_user_id} onChange={set('owner_user_id')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="">Unassigned</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Source</label>
          <select value={form.source_id} onChange={set('source_id')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="">Select source</option>
            {sources.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div className="col-span-2 flex gap-2 mt-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm hover:bg-blue-700">Create Lead</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, type = 'text', value, onChange }) {
  return (
    <div>
      <label className="text-xs text-gray-500 block mb-1">{label}</label>
      <input type={type} value={value || ''} onChange={onChange} className="border rounded-lg px-3 py-2 text-sm w-full" />
    </div>
  );
}

// ── CrmDeals (Pipeline Kanban) ───────────────────────────────

export function CrmDeals({ setPage }) {
  const api = useApi();
  const [pipelines, setPipelines] = useState([]);
  const [deals, setDeals] = useState([]);
  const [selectedDeal, setSelectedDeal] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [activePipeline, setActivePipeline] = useState('');

  useEffect(() => {
    api.get('/api/crm/pipelines').then(r => r.json()).then(p => {
      setPipelines(p);
      if (p.length > 0 && !activePipeline) setActivePipeline(p[0].id);
    });
  }, []);

  useEffect(() => {
    if (!activePipeline) return;
    api.get(`/api/crm/deals?pipeline_id=${activePipeline}`).then(r => r.json()).then(d => setDeals(d));
  }, [activePipeline]);

  const pipeline = pipelines.find(p => p.id === activePipeline);
  const stages = pipeline?.stages || [];

  const stageDeals = (stageId) => deals.filter(d => d.stage_id === stageId);
  const totalValue = (ds) => ds.reduce((s, d) => s + (parseFloat(d.amount) || 0), 0);

  if (selectedDeal) return <DealDetail deal={selectedDeal} setSelected={setSelectedDeal} refresh={() => { api.get(`/api/crm/deals?pipeline_id=${activePipeline}`).then(r => r.json()).then(d => setDeals(d)); setSelectedDeal(null); }} pipelines={pipelines} stages={stages} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <select value={activePipeline} onChange={e => setActivePipeline(e.target.value)} className="border rounded-lg px-3 py-2 text-sm">
            {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <span className="text-sm text-gray-500">{deals.length} deals · ${totalValue(deals).toLocaleString()}</span>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Deal</button>
      </div>

      {showForm && <DealForm pipelines={pipelines} stages={stages} onClose={() => setShowForm(false)} refresh={() => api.get(`/api/crm/deals?pipeline_id=${activePipeline}`).then(r => r.json()).then(d => setDeals(d))} />}

      <div className="flex gap-3 overflow-x-auto pb-4">
        {stages.map(stage => {
          const sd = stageDeals(stage.id);
          const total = totalValue(sd);
          return (
            <div key={stage.id} className="min-w-[280px] bg-gray-50 rounded-xl p-3">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: stage.color }} />
                  <span className="font-medium text-sm">{stage.name}</span>
                  <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded-full">{sd.length}</span>
                </div>
                <span className="text-xs text-gray-500">${total.toLocaleString()}</span>
              </div>
              <div className="space-y-2">
                {sd.map(deal => (
                  <div key={deal.id} onClick={() => setSelectedDeal(deal)} className="bg-white rounded-lg p-3 shadow-sm border cursor-pointer hover:border-blue-300 transition">
                    <p className="font-medium text-sm">{deal.name}</p>
                    <p className="text-xs text-gray-500 mt-1">${(parseFloat(deal.amount) || 0).toLocaleString()} · {deal.probability}%</p>
                    {deal.next_step && <p className="text-xs text-blue-600 mt-1">{deal.next_step}</p>}
                  </div>
                ))}
                {sd.length === 0 && <p className="text-xs text-gray-400 text-center py-4">No deals</p>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DealDetail({ deal, setSelected, refresh, pipelines, stages }) {
  const api = useApi();
  const [history, setHistory] = useState([]);

  useEffect(() => {
    api.get(`/api/crm/deals/${deal.id}`).then(r => r.json()).then(d => {
      setSelected(d);
      setHistory(d.history || []);
    });
  }, [deal.id]);

  const updateDeal = async (data) => {
    await api.put(`/api/crm/deals/${deal.id}`, { method: 'PUT', body: JSON.stringify(data) });
    refresh();
  };

  return (
    <div className="space-y-4">
      <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-gray-700 text-sm">← Back to Pipeline</button>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-lg">{deal.name}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Amount ($)</label>
            <input type="number" value={deal.amount || 0} onChange={e => updateDeal({ amount: parseFloat(e.target.value) || 0 })} className="border rounded-lg px-3 py-2 text-sm w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Probability %</label>
            <input type="number" value={deal.probability || 50} onChange={e => updateDeal({ probability: parseInt(e.target.value) })} className="border rounded-lg px-3 py-2 text-sm w-full" />
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Stage</label>
            <select value={deal.stage_id} onChange={e => updateDeal({ stage_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Status</label>
            <select value={deal.status} onChange={e => updateDeal({ status: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              <option value="open">Open</option><option value="won">Won</option><option value="lost">Lost</option><option value="abandoned">Abandoned</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-500 block mb-1">Next Step</label>
            <input value={deal.next_step || ''} onChange={e => updateDeal({ next_step: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full" />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-gray-500 block mb-1">Priority</label>
            <select value={deal.priority || 'medium'} onChange={e => updateDeal({ priority: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <div className="border-t pt-3">
          <h4 className="text-sm font-medium mb-2">History</h4>
          {history.map(h => (
            <div key={h.id} className="text-sm text-gray-600 border-b pb-1">
              {new Date(h.created_at).toLocaleString()} — {h.event_type}: {h.description}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DealForm({ pipelines, stages, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ name: '', pipeline_id: pipelines[0]?.id, stage_id: pipelines[0]?.stages?.[0]?.id, amount: 0, description: '', next_step: '', priority: 'medium' });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/deals', { method: 'POST', body: JSON.stringify(form) });
    onClose(); refresh();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Deal</h3>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Deal Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Pipeline</label>
            <select value={form.pipeline_id} onChange={e => { setForm({ ...form, pipeline_id: e.target.value, stage_id: '' }); }} className="border rounded-lg px-3 py-2 text-sm w-full">
              {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Stage</label>
            <select value={form.stage_id} onChange={e => setForm({ ...form, stage_id: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              {pipelines.find(p => p.id === form.pipeline_id)?.stages?.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <Field label="Amount" type="number" value={form.amount} onChange={e => setForm({ ...form, amount: parseFloat(e.target.value) || 0 })} />
        <Field label="Next Step" value={form.next_step} onChange={e => setForm({ ...form, next_step: e.target.value })} />
        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Deal</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── CrmTasks ─────────────────────────────────────────────────

export function CrmTasks({ setPage }) {
  const api = useApi();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState({ status: '', priority: '' });
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/api/crm/tasks').then(r => r.json()),
      api.get('/api/crm/users').then(r => r.json()),
    ]).then(([t, u]) => { setTasks(t); setUsers(u); setLoading(false); });
  }, []);

  const refresh = () => api.get('/api/crm/tasks').then(r => r.json()).then(t => setTasks(t));

  const filtered = tasks.filter(t => {
    if (filter.status && t.status !== filter.status) return false;
    if (filter.priority && t.priority !== filter.priority) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Status</option>
            <option value="pending">Pending</option><option value="in_progress">In Progress</option><option value="completed">Completed</option><option value="overdue">Overdue</option>
          </select>
          <select value={filter.priority} onChange={e => setFilter({ ...filter, priority: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
            <option value="">All Priority</option>
            <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
          </select>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Task</button>
      </div>

      {showForm && <TaskForm users={users} onClose={() => setShowForm(false)} refresh={refresh} />}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left p-3">Task</th>
              <th className="text-left p-3">Priority</th>
              <th className="text-left p-3">Assigned To</th>
              <th className="text-left p-3">Due Date</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan="6" className="p-8 text-center text-gray-400">No tasks found.</td></tr>}
            {filtered.map(t => (
              <tr key={t.id} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{t.title}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${taskPriorityColor(t.priority)}`}>{t.priority}</span></td>
                <td className="p-3">{users.find(u => u.id === t.assigned_to)?.name || '-'}</td>
                <td className="p-3">{t.due_date || '-'}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${taskStatusColor(t.status)}`}>{t.status}</span></td>
                <td className="p-3">
                  <button onClick={async () => {
                    if (t.status === 'completed') return;
                    await api.put(`/api/crm/tasks/${t.id}`, { method: 'PUT', body: JSON.stringify({ status: 'completed' }) });
                    refresh();
                  }} className="text-green-600 hover:bg-green-50 px-2 py-1 rounded text-xs">Complete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function TaskForm({ users, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ title: '', description: '', type: 'general', assigned_to: users[0]?.id || '', priority: 'normal', due_date: '' });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/tasks', { method: 'POST', body: JSON.stringify(form) });
    onClose(); refresh();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Task</h3>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <Field label="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Assigned To</label>
            <select value={form.assigned_to} onChange={e => setForm({ ...form, assigned_to: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Priority</label>
            <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              <option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Due Date</label>
            <input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full" />
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Task</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── CrmContacts ──────────────────────────────────────────────

export function CrmContacts({ setPage }) {
  const api = useApi();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api.get('/api/crm/contacts').then(r => r.json()).then(c => { setContacts(c); setLoading(false); });
  }, []);

  const refresh = () => api.get('/api/crm/contacts').then(r => r.json()).then(c => setContacts(c));

  const deleteContact = async (id) => {
    if (!confirm('Delete this contact?')) return;
    await api.delete(`/api/crm/contacts/${id}`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <input type="text" placeholder="Search contacts…" value={search} onChange={e => setSearch(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-64" />
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Contact</button>
      </div>
      {showForm && <ContactForm onClose={() => setShowForm(false)} refresh={refresh} />}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {contacts.filter(c => !search || c.full_name?.toLowerCase().includes(search.toLowerCase()) || c.email?.toLowerCase().includes(search.toLowerCase()))
          .map(c => (
            <div key={c.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-lg font-medium">{c.full_name?.[0] || '?'}</div>
                <div>
                  <p className="font-medium">{c.full_name}</p>
                  <p className="text-xs text-gray-500">{c.job_title} {c.company && `· ${c.company}`}</p>
                </div>
              </div>
              <div className="mt-3 text-sm text-gray-600 space-y-1">
                {c.email && <p>✉️ {c.email}</p>}
                {c.phone && <p>📞 {c.phone}</p>}
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => deleteContact(c.id)} className="text-red-600 text-xs hover:bg-red-50 px-2 py-1 rounded">Delete</button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

function ContactForm({ onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ first_name: '', last_name: '', email: '', phone: '', mobile: '', job_title: '', company_id: '' });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/contacts', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Add Contact</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="First Name" value={form.first_name} onChange={set('first_name')} />
        <Field label="Last Name" value={form.last_name} onChange={set('last_name')} />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} />
        <Field label="Phone" value={form.phone} onChange={set('phone')} />
        <Field label="Mobile" value={form.mobile} onChange={set('mobile')} />
        <Field label="Job Title" value={form.job_title} onChange={set('job_title')} />
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Contact</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── CrmCompanies ─────────────────────────────────────────────

export function CrmCompanies({ setPage }) {
  const api = useApi();
  const [companies, setCompanies] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => { api.get('/api/crm/companies').then(r => r.json()).then(c => setCompanies(c)); }, []);

  const refresh = () => api.get('/api/crm/companies').then(r => r.json()).then(c => setCompanies(c));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <input type="text" placeholder="Search companies…" value={search} onChange={e => setSearch(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-64" />
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Company</button>
      </div>
      {showForm && <CompanyForm onClose={() => setShowForm(false)} refresh={refresh} />}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">Company</th><th className="text-left p-3">Industry</th><th className="text-left p-3">Size</th><th className="text-left p-3">Email</th><th className="text-left p-3">Actions</th></tr>
          </thead>
          <tbody>
            {companies.filter(c => !search || c.name?.toLowerCase().includes(search.toLowerCase())).map(c => (
              <tr key={c.id} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{c.name}</td>
                <td className="p-3">{c.industry || '-'}</td>
                <td className="p-3">{c.size || '-'}</td>
                <td className="p-3">{c.email || '-'}</td>
                <td className="p-3"><button onClick={async () => { if (confirm('Delete?')) { await api.delete(`/api/crm/companies/${c.id}`); refresh(); } }} className="text-red-600 text-xs hover:bg-red-50 px-2 py-1 rounded">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CompanyForm({ onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ name: '', industry: '', size: '', email: '', phone: '', website: '', description: '' });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/companies', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Add Company</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" value={form.name} onChange={set('name')} />
        <Field label="Industry" value={form.industry} onChange={set('industry')} />
        <Field label="Size" value={form.size} onChange={set('size')} />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} />
        <Field label="Phone" value={form.phone} onChange={set('phone')} />
        <Field label="Website" value={form.website} onChange={set('website')} />
        <div className="col-span-2">
          <label className="text-xs text-gray-500 block mb-1">Description</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full" rows="3" />
        </div>
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Company</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── CrmCalendar ──────────────────────────────────────────────

export function CrmCalendar({ setPage }) {
  const api = useApi();
  const [events, setEvents] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [viewDate, setViewDate] = useState(new Date());

  useEffect(() => {
    const from = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).toISOString().split('T')[0];
    const to = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).toISOString().split('T')[0];
    api.get(`/api/crm/calendar?from=${from}&to=${to}`).then(r => r.json()).then(e => setEvents(e));
  }, [viewDate]);

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();
  const monthName = viewDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const getEventsForDay = (day) => {
    const dateStr = `${viewDate.getFullYear()}-${String(viewDate.getMonth()+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return events.filter(e => e.start_at?.startsWith(dateStr));
  };

  const eventColors = { meeting: '#3b82f6', demo: '#8b5cf6', call: '#10b981', task_block: '#f59e0b', reminder: '#ef4444', event: '#6366f1' };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))} className="border px-3 py-1 rounded text-sm">←</button>
          <h3 className="font-semibold">{monthName}</h3>
          <button onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))} className="border px-3 py-1 rounded text-sm">→</button>
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Event</button>
      </div>

      {showForm && <CalendarForm onClose={() => setShowForm(false)} refresh={refreshEvents} />}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="grid grid-cols-7 border-b">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="p-2 text-center text-xs font-medium text-gray-500 border-r">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} className="min-h-[80px] bg-gray-50 border-r border-b" />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const dayEvents = getEventsForDay(day);
            const isToday = day === new Date().getDate() && viewDate.getMonth() === new Date().getMonth() && viewDate.getFullYear() === new Date().getFullYear();
            return (
              <div key={day} className={`min-h-[80px] p-1 border-r border-b ${isToday ? 'bg-blue-50' : 'bg-white'}`}>
                <span className={`text-xs ${isToday ? 'font-bold text-blue-600' : 'text-gray-600'}`}>{day}</span>
                <div className="mt-1 space-y-0.5">
                  {dayEvents.map(e => (
                    <div key={e.id} className="text-xs px-1.5 py-0.5 rounded text-white truncate" style={{ background: eventColors[e.type] || '#6366f1' }}>
                      {e.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function refreshEvents() {
  // Trigger re-fetch through parent state - simplified for this implementation
  window.location.reload();
}

function CalendarForm({ onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ title: '', type: 'meeting', start_at: '', end_at: '', description: '', meeting_url: '' });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/calendar', { method: 'POST', body: JSON.stringify(form) });
    onClose(); refresh();
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Event</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Title" value={form.title} onChange={set('title')} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Type</label>
          <select value={form.type} onChange={set('type')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="meeting">Meeting</option><option value="demo">Demo</option><option value="call">Call</option><option value="task_block">Task Block</option><option value="reminder">Reminder</option>
          </select>
        </div>
        <Field label="Start" type="datetime-local" value={form.start_at} onChange={set('start_at')} />
        <Field label="End" type="datetime-local" value={form.end_at} onChange={set('end_at')} />
        <Field label="Meeting URL" value={form.meeting_url} onChange={set('meeting_url')} />
        <div className="col-span-2">
          <label className="text-xs text-gray-500 block mb-1">Description</label>
          <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full" rows="2" />
        </div>
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Event</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── CrmAdmin (Team + Settings) ───────────────────────────────

export function CrmAdmin({ setPage }) {
  const api = useApi();
  const [tab, setTab] = useState('users');
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [pipelines, setPipelines] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [sources, setSources] = useState([]);
  const [stages, setStages] = useState([]);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showTeamForm, setShowTeamForm] = useState(false);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = () => {
    Promise.all([
      api.get('/api/crm/users').then(r => r.json()),
      api.get('/api/crm/teams').then(r => r.json()),
      api.get('/api/crm/pipelines').then(r => r.json()),
      api.get('/api/crm/lead-statuses').then(r => r.json()),
      api.get('/api/crm/lead-sources').then(r => r.json()),
      api.get('/api/crm/lifecycle-stages').then(r => r.json()),
    ]).then(([u, t, p, s, so, lc]) => { setUsers(u); setTeams(t); setPipelines(p); setStatuses(s); setSources(so); setStages(lc); });
  };

  const tabs = [
    { id: 'users', label: 'Team Users', count: users.length },
    { id: 'teams', label: 'Teams', count: teams.length },
    { id: 'pipelines', label: 'Pipelines', count: pipelines.length },
    { id: 'statuses', label: 'Lead Statuses', count: statuses.length },
    { id: 'sources', label: 'Lead Sources', count: sources.length },
    { id: 'lifecycle', label: 'Lifecycle Stages', count: stages.length },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm ${tab === t.id ? 'border-b-2 border-blue-600 text-blue-600 font-medium' : 'text-gray-500'}`}>{t.label} ({t.count})</button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="space-y-4">
          {showUserForm && <UserForm users={users} onClose={() => setShowUserForm(false)} refresh={loadAll} />}
          <div className="flex justify-between items-center">
            <h3 className="font-semibold">Team Members</h3>
            <button onClick={() => setShowUserForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add User</button>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr><th className="text-left p-3">Name</th><th className="text-left p-3">Email</th><th className="text-left p-3">Role</th><th className="text-left p-3">Department</th><th className="text-left p-3">Status</th><th className="text-left p-3">Actions</th></tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b hover:bg-gray-50">
                    <td className="p-3 font-medium">{u.name}</td>
                    <td className="p-3">{u.email}</td>
                    <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs bg-gray-100">{u.role}</span></td>
                    <td className="p-3">{u.department || '-'}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${u.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{u.status}</span></td>
                    <td className="p-3">
                      <button onClick={async () => { if (confirm('Delete this user?')) { await api.delete(`/api/crm/users/${u.id}`); loadAll(); } }} className="text-red-600 text-xs hover:bg-red-50 px-2 py-1 rounded">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'teams' && (
        <div className="space-y-4">
          {showTeamForm && <TeamForm teams={teams} onClose={() => setShowTeamForm(false)} refresh={loadAll} />}
          <div className="flex justify-between items-center">
            <h3 className="font-semibold">Teams & Departments</h3>
            <button onClick={() => setShowTeamForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Team</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teams.map(t => (
              <div key={t.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-4 h-4 rounded-full" style={{ background: t.color }} />
                  <h4 className="font-medium">{t.name}</h4>
                </div>
                <p className="text-sm text-gray-500">{t.description || 'No description'}</p>
                <p className="text-xs text-gray-400 mt-2">{t.type} · {t.territory || 'No territory'}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'pipelines' && <PipelinesManager pipelines={pipelines} refresh={loadAll} />}
      {tab === 'statuses' && <StatusesManager statuses={statuses} refresh={loadAll} />}
      {tab === 'sources' && <SourcesManager sources={sources} refresh={loadAll} />}
      {tab === 'lifecycle' && <LifecycleStagesManager stages={stages} refresh={loadAll} />}
    </div>
  );
}

function UserForm({ users, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ email: '', password: '', name: '', phone: '', job_title: '', department: '', role: 'agent', status: 'active' });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/users', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Add Team Member</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" value={form.name} onChange={set('name')} />
        <Field label="Email" type="email" value={form.email} onChange={set('email')} />
        <Field label="Password" type="password" value={form.password} onChange={set('password')} />
        <Field label="Phone" value={form.phone} onChange={set('phone')} />
        <Field label="Job Title" value={form.job_title} onChange={set('job_title')} />
        <Field label="Department" value={form.department} onChange={set('department')} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Role</label>
          <select value={form.role} onChange={set('role')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="agent">Agent</option><option value="sales_manager">Sales Manager</option><option value="team_lead">Team Lead</option><option value="admin">Admin</option><option value="super_admin">Super Admin</option><option value="support">Support</option><option value="readonly">Read Only</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Status</label>
          <select value={form.status} onChange={set('status')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="active">Active</option><option value="inactive">Inactive</option><option value="pending">Pending</option>
          </select>
        </div>
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Add User</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

function TeamForm({ teams, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ name: '', description: '', color: '#6366f1', type: 'sales' });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/teams', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Add Team</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Field label="Color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Type</label>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="sales">Sales</option><option value="support">Support</option><option value="marketing">Marketing</option><option value="operations">Operations</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Description</label>
          <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full" />
        </div>
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Add Team</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

function PipelinesManager({ pipelines, refresh }) {
  const api = useApi();
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const deletePipeline = async (id) => {
    if (!confirm('Delete this pipeline?')) return;
    await api.delete(`/api/crm/pipelines/${id}`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Sales Pipelines</h3>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Pipeline</button>
      </div>
      {showForm && <PipelineForm onClose={() => setShowForm(false)} refresh={refresh} />}
      {editing && <PipelineForm pipeline={editing} onClose={() => setEditing(null)} refresh={refresh} />}
      <div className="space-y-3">
        {pipelines.map(p => (
          <div key={p.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-medium">{p.name}</h4>
                <p className="text-sm text-gray-500">{p.description || 'No description'}</p>
                <p className="text-xs text-gray-400 mt-1">{p.stages?.length || 0} stages</p>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setEditing(p)} className="text-blue-600 text-sm hover:bg-blue-50 px-3 py-1 rounded">Edit</button>
                <button onClick={() => deletePipeline(p.id)} className="text-red-600 text-sm hover:bg-red-50 px-3 py-1 rounded">Delete</button>
              </div>
            </div>
            {p.stages?.length > 0 && (
              <div className="flex gap-2 mt-3">
                {p.stages.map(s => (
                  <span key={s.id} className="px-2 py-1 rounded-full text-xs text-white" style={{ background: s.color }}>{s.name} ({s.probability}%)</span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function PipelineForm({ pipeline, onClose, refresh }) {
  const api = useApi();
  const isEdit = !!pipeline;
  const [form, setForm] = useState({
    name: pipeline?.name || '',
    description: pipeline?.description || '',
    stages: pipeline?.stages?.map(s => ({ ...s })) || [
      { name: 'New', probability: 10, color: '#94a3b8', sla_hours: 24 },
      { name: 'Contacted', probability: 25, color: '#3b82f6', sla_hours: 48 },
      { name: 'Qualified', probability: 50, color: '#6366f1', sla_hours: 72 },
      { name: 'Proposal', probability: 75, color: '#f59e0b', sla_hours: 168 },
      { name: 'Negotiation', probability: 85, color: '#ec4899', sla_hours: 72 },
      { name: 'Won', probability: 100, color: '#10b981' },
      { name: 'Lost', probability: 0, color: '#ef4444' },
    ]
  });

  const updateStage = (idx, field, value) => {
    const stages = [...form.stages];
    stages[idx] = { ...stages[idx], [field]: value };
    setForm({ ...form, stages });
  };

  const addStage = () => setForm({ ...form, stages: [...form.stages, { name: 'New Stage', probability: 50, color: '#6366f1' }] });

  const removeStage = (idx) => setForm({ ...form, stages: form.stages.filter((_, i) => i !== idx) });

  const submit = async (e) => {
    e.preventDefault();
    if (isEdit) {
      await api.put(`/api/crm/pipelines/${pipeline.id}`, { method: 'PUT', body: JSON.stringify(form) });
    } else {
      await api.post('/api/crm/pipelines', { method: 'POST', body: JSON.stringify(form) });
    }
    onClose(); refresh();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">{isEdit ? 'Edit Pipeline' : 'New Pipeline'}</h3>
      <form onSubmit={submit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          <Field label="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Stages</label>
            <button type="button" onClick={addStage} className="text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded">+ Add Stage</button>
          </div>
          <div className="space-y-2">
            {form.stages.map((s, i) => (
              <div key={i} className="flex gap-2 items-center">
                <input value={s.name} onChange={e => updateStage(i, 'name', e.target.value)} className="border rounded px-2 py-1 text-sm flex-1" placeholder="Stage name" />
                <input type="number" value={s.probability} onChange={e => updateStage(i, 'probability', parseInt(e.target.value))} className="border rounded px-2 py-1 text-sm w-16" placeholder="%" />
                <input type="color" value={s.color} onChange={e => updateStage(i, 'color', e.target.value)} className="w-8 h-8 rounded cursor-pointer" />
                <button type="button" onClick={() => removeStage(i)} className="text-red-500 text-xs px-2">✕</button>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">{isEdit ? 'Update' : 'Create'}</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

function StatusesManager({ statuses, refresh }) {
  const api = useApi();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#6366f1');

  const add = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/lead-statuses', { method: 'POST', body: JSON.stringify({ name, color }) });
    setName(''); refresh();
  };

  const remove = async (id) => {
    if (!confirm('Delete?')) return;
    await api.delete(`/api/crm/lead-statuses/${id}`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Lead Statuses</h3>
      <form onSubmit={add} className="flex gap-2 items-end">
        <Field label="Status Name" value={name} onChange={e => setName(e.target.value)} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Color</label>
          <input type="color" value={color} onChange={e => setColor(e.target.value)} className="w-12 h-10 rounded cursor-pointer" />
        </div>
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Add</button>
      </form>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap gap-2">
          {statuses.map(s => (
            <span key={s.id} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm text-white" style={{ background: s.color }}>
              {s.name}
              <button onClick={() => remove(s.id)} className="ml-1 text-white/80 hover:text-white">✕</button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SourcesManager({ sources, refresh }) {
  const api = useApi();
  const [name, setName] = useState('');

  const add = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/lead-sources', { method: 'POST', body: JSON.stringify({ name }) });
    setName(''); refresh();
  };

  const remove = async (id) => {
    if (!confirm('Delete?')) return;
    await api.delete(`/api/crm/lead-sources/${id}`);
    refresh();
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Lead Sources</h3>
      <form onSubmit={add} className="flex gap-2 items-end">
        <Field label="Source Name" value={name} onChange={e => setName(e.target.value)} />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Add</button>
      </form>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap gap-2">
          {sources.map(s => (
            <span key={s.id} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm bg-gray-100 text-gray-700">
              {s.name}
              <button onClick={() => remove(s.id)} className="ml-1 text-gray-400 hover:text-red-600">✕</button>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function LifecycleStagesManager({ stages, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ name: '', color: '#6366f1', score_min: 0, score_max: 100 });
  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/lifecycle-stages', { method: 'POST', body: JSON.stringify(form) });
    setForm({ name: '', color: '#6366f1', score_min: 0, score_max: 100 });
    refresh();
  };

  return (
    <div className="space-y-4">
      <h3 className="font-semibold">Lifecycle Stages</h3>
      <form onSubmit={submit} className="flex gap-2 items-end">
        <Field label="Stage Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <div><label className="text-xs text-gray-500 block mb-1">Color</label><input type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })} className="w-10 h-10 rounded cursor-pointer" /></div>
        <Field label="Min Score" type="number" value={form.score_min} onChange={e => setForm({ ...form, score_min: parseInt(e.target.value) })} />
        <Field label="Max Score" type="number" value={form.score_max} onChange={e => setForm({ ...form, score_max: parseInt(e.target.value) })} />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Add</button>
      </form>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex flex-wrap gap-2">
          {stages.map(s => (
            <span key={s.id} className="flex items-center gap-1 px-3 py-1.5 rounded-full text-sm text-white" style={{ background: s.color }}>
              {s.name} ({s.score_min}-{s.score_max})
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── CrmReports ───────────────────────────────────────────────

export function CrmReports({ setPage }) {
  const api = useApi();
  const [reports, setReports] = useState([]);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    api.get('/api/crm/reports').then(r => r.json()).then(r => setReports(r));
  }, []);

  const runReport = async (id) => {
    const result = await api.get(`/api/crm/reports/${id}/run`).then(r => r.json());
    alert(`${result.report.name}: ${result.count} records found.`);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="font-semibold">Reports</h3>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Report</button>
      </div>
      {showForm && <ReportForm onClose={() => setShowForm(false)} refresh={() => api.get('/api/crm/reports').then(r => r.json()).then(r => setReports(r))} />}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">Report Name</th><th className="text-left p-3">Type</th><th className="text-left p-3">Chart</th><th className="text-left p-3">Last Run</th><th className="text-left p-3">Actions</th></tr>
          </thead>
          <tbody>
            {reports.length === 0 && <tr><td colSpan="4" className="p-8 text-center text-gray-400">No reports yet. Create your first report.</td></tr>}
            {reports.map(r => (
              <tr key={r.id} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{r.name}</td>
                <td className="p-3">{r.entity_type}</td>
                <td className="p-3">{r.chart_type}</td>
                <td className="p-3">{r.last_run_at ? new Date(r.last_run_at).toLocaleDateString() : 'Never'}</td>
                <td className="p-3 flex gap-2">
                  <button onClick={() => runReport(r.id)} className="text-blue-600 text-xs hover:bg-blue-50 px-2 py-1 rounded">Run</button>
                  <button onClick={async () => { if (confirm('Delete?')) { await api.delete(`/api/crm/reports/${r.id}`); setReports(reports.filter(x => x.id !== r.id)); } }} className="text-red-600 text-xs hover:bg-red-50 px-2 py-1 rounded">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReportForm({ onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ name: '', description: '', entity_type: 'leads', chart_type: 'table' });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/reports', { method: 'POST', body: JSON.stringify(form) });
    onClose(); refresh();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Report</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Entity Type</label>
          <select value={form.entity_type} onChange={e => setForm({ ...form, entity_type: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="leads">Leads</option><option value="deals">Deals</option><option value="contacts">Contacts</option><option value="companies">Companies</option>
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Chart Type</label>
          <select value={form.chart_type} onChange={e => setForm({ ...form, chart_type: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="table">Table</option><option value="bar">Bar Chart</option><option value="line">Line Chart</option><option value="pie">Pie Chart</option>
          </select>
        </div>
        <div className="col-span-2">
          <label className="text-xs text-gray-500 block mb-1">Description</label>
          <input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full" />
        </div>
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Report</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────────

function activityColor(type) {
  const map = { call: '#10b981', email: '#3b82f6', meeting: '#8b5cf6', task: '#f59e0b', note: '#94a3b8', demo: '#ec4899', follow_up: '#6366f1', whatsapp: '#22c55e' };
  return map[type] || '#6366f1';
}

function taskStatusColor(status) {
  const map = { pending: 'bg-gray-100 text-gray-700', in_progress: 'bg-blue-100 text-blue-700', completed: 'bg-green-100 text-green-700', overdue: 'bg-red-100 text-red-700', cancelled: 'bg-gray-100 text-gray-500' };
  return map[status] || 'bg-gray-100 text-gray-700';
}

function taskPriorityColor(priority) {
  const map = { low: 'bg-gray-100 text-gray-600', normal: 'bg-blue-100 text-blue-700', high: 'bg-orange-100 text-orange-700', urgent: 'bg-red-100 text-red-700' };
  return map[priority] || 'bg-gray-100 text-gray-700';
}
