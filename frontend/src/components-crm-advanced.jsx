/**
 * CRM ADVANCED Frontend Components
 * Analytics, Email Sequences, Workflows, BANT, Gamification,
 * Targets, Webhooks, Notifications, Reminders, Custom Fields,
 * Tags, Segments, Saved Views, CSV Import, Bulk Actions,
 * Search, Activity Log, CRM Settings, Attachments
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Treemap } from 'recharts';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
function useApi() {
  const token = localStorage.getItem('bookme_token');
  return useCallback(async (path, opts = {}) => {
    const r = await fetch(`${API}${path}`, { ...opts, headers: { 'Content-Type': 'application/json', Authorization: token ? `Bearer ${token}` : undefined, ...opts.headers } });
    if (r.status === 401) { localStorage.removeItem('bookme_admin'); window.location.href = '/login'; }
    return r;
  }, [token]);
}

const COLORS = ['#3b82f6','#8b5cf6','#10b981','#f59e0b','#ef4444','#6366f1','#ec4899','#06b6d4','#84cc16','#f97316'];

// ── Notifications Panel ──────────────────────────────────────

export function NotificationsPanel({ onClose }) {
  const api = useApi();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/crm/notifications').then(r => r.json()).then(data => { setNotifications(data); setLoading(false); });
  }, []);

  const markRead = async (id) => {
    await api.patch(`/api/crm/notifications/${id}/read`);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n));
  };

  const markAllRead = async () => {
    await api.patch('/api/crm/notifications/read-all');
    setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
  };

  const icons = { lead: '🎯', deal: '💰', task: '✅', meeting: '📅', system: '⚙️', workflow: '⚡', custom: '📢' };

  return (
    <div className="fixed inset-0 bg-black/20 z-50 flex justify-end" onClick={onClose}>
      <div className="bg-white w-full max-w-md shadow-2xl h-full overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="p-4 border-b flex items-center justify-between sticky top-0 bg-white z-10">
          <h3 className="font-semibold text-lg">Notifications</h3>
          <div className="flex gap-2">
            <button onClick={markAllRead} className="text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded">Mark all read</button>
            <button onClick={onClose} className="text-gray-400 text-xl">&times;</button>
          </div>
        </div>
        <div className="divide-y">
          {loading && <div className="p-4 text-gray-500 text-center">Loading…</div>}
          {!loading && notifications.length === 0 && <div className="p-8 text-center text-gray-400">No notifications yet</div>}
          {notifications.map(n => (
            <div key={n.id} onClick={() => markRead(n.id)}
              className={`p-4 flex gap-3 cursor-pointer hover:bg-gray-50 transition ${n.read_at ? 'opacity-60' : 'bg-blue-50/50'}`}>
              <span className="text-xl">{icons[n.type] || '📩'}</span>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{n.title}</p>
                {n.message && <p className="text-sm text-gray-600 mt-0.5 line-clamp-2">{n.message}</p>}
                <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
              </div>
              {!n.read_at && <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0 mt-1" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Analytics Pages ──────────────────────────────────────────

export function AnalyticsPage() {
  const api = useApi();
  const [tab, setTab] = useState('overview');
  const [forecast, setForecast] = useState(null);
  const [funnel, setFunnel] = useState(null);
  const [velocity, setVelocity] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [attribution, setAttribution] = useState(null);
  const [activity, setActivity] = useState(null);

  useEffect(() => {
    const load = async () => {
      const [f, fn, v, l, a, act] = await Promise.all([
        api.get('/api/crm/analytics/forecast').then(r => r.json()),
        api.get('/api/crm/analytics/conversion-funnel').then(r => r.json()),
        api.get('/api/crm/analytics/velocity').then(r => r.json()),
        api.get('/api/crm/analytics/leaderboard?period=month').then(r => r.json()),
        api.get('/api/crm/analytics/attribution?days=30').then(r => r.json()),
        api.get('/api/crm/analytics/activities-summary?days=7').then(r => r.json()),
      ]);
      setForecast(f); setFunnel(fn); setVelocity(v); setLeaderboard(l); setAttribution(a); setActivity(act);
    };
    load();
  }, []);

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'forecast', label: 'Forecasting' },
    { id: 'funnel', label: 'Conversion Funnel' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'attribution', label: 'Attribution' },
    { id: 'velocity', label: 'Velocity' },
    { id: 'activity', label: 'Activity' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-1 border-b">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm ${tab === t.id ? 'border-b-2 border-blue-600 text-blue-600 font-medium' : 'text-gray-500'}`}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview' && <AnalyticsOverview forecast={forecast} funnel={funnel} attribution={attribution} activity={activity} />}
      {tab === 'forecast' && <ForecastView forecast={forecast} />}
      {tab === 'funnel' && <FunnelView funnel={funnel} />}
      {tab === 'leaderboard' && <LeaderboardView data={leaderboard} />}
      {tab === 'attribution' && <AttributionView data={attribution} />}
      {tab === 'velocity' && <VelocityView data={velocity} />}
      {tab === 'activity' && <ActivityView data={activity} />}
    </div>
  );
}

function AnalyticsOverview({ forecast, funnel, attribution, activity }) {
  const stages = forecast?.stages || [];
  const total = stages.reduce((s, st) => s + (st.amount || 0), 0);
  const weighted = stages.reduce((s, st) => s + (st.weighted || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Pipeline Value</p>
          <p className="text-3xl font-bold text-gray-900">${total.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">{forecast?.dealCount || 0} open deals</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Weighted Forecast</p>
          <p className="text-3xl font-bold text-green-600">${weighted.toLocaleString()}</p>
          <p className="text-xs text-gray-400 mt-1">Based on stage probabilities</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <p className="text-sm text-gray-500">Conversion Rate</p>
          <p className="text-3xl font-bold text-blue-600">{funnel?.funnel?.length ? ((funnel.funnel[funnel.funnel.length - 1]?.count / (funnel.funnel[0]?.count || 1)) * 100).toFixed(1) : 0}%</p>
          <p className="text-xs text-gray-400 mt-1">{funnel?.funnel?.length || 0} lifecycle stages</p>
        </div>
      </div>

      {attribution?.bySource?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold mb-4">Lead Attribution</h3>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {attribution.bySource.map((s, i) => (
              <div key={i} className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-3 h-3 rounded-full" style={{ background: s.color }} />
                  <span className="text-sm font-medium">{s.name || 'Unknown'}</span>
                </div>
                <p className="text-lg font-bold">{s.leads} leads</p>
                <p className="text-sm text-gray-500">{s.deals || 0} deals · ${(s.revenue || 0).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activity?.byType?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold mb-4">Activity Distribution (Last {activity.days} days)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activity.byType}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="type" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}

function ForecastView({ forecast }) {
  const stages = forecast?.stages || [];
  const COLORS_F = stages.map(s => s.color);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="font-semibold mb-4">Pipeline Forecast</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stages}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(v) => `$${v.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="amount" fill="#3b82f6" name="Total Amount" radius={[4,4,0,0]} />
              <Bar dataKey="weighted" fill="#10b981" name="Weighted Amount" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="font-semibold mb-4">Probability vs Amount</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={stages.filter(s => s.amount > 0)} cx="50%" cy="50%" labelLine={false} label={({ name, amount }) => `${name}: $${(amount/1000).toFixed(0)}K`} outerRadius={120} dataKey="amount">
                {stages.filter(s => s.amount > 0).map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(v) => `$${v.toLocaleString()}`} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

function FunnelView({ funnel }) {
  const data = funnel?.funnel || [];
  const maxCount = data[0]?.count || 1;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-6">Lead Conversion Funnel</h3>
      <div className="space-y-3 max-w-2xl mx-auto">
        {data.map((stage, i) => {
          const width = (stage.count / maxCount) * 100;
          const dropOff = i > 0 ? ((data[i-1].count - stage.count) / data[i-1].count * 100).toFixed(1) : 0;
          return (
            <div key={i} className="relative">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ background: stage.color }} />
                  {stage.name}
                </span>
                <span className="text-sm text-gray-600">{stage.count} leads ({stage.rate}%)</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-8 overflow-hidden">
                <div className="h-full rounded-full flex items-center justify-end pr-2" style={{ width: `${width}%`, background: stage.color }}>
                  <span className="text-xs text-white font-medium">{stage.count}</span>
                </div>
              </div>
              {i > 0 && dropOff > 0 && <span className="text-xs text-red-500 mt-0.5">↓ {dropOff}% drop-off</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LeaderboardView({ data }) {
  const lb = data?.leaderboard || [];
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">{data?.period || 'Monthly'} Leaderboard</h3>
      <div className="space-y-3">
        {lb.map((u, i) => (
          <div key={u.id} className="flex items-center gap-4 p-3 rounded-lg border hover:bg-gray-50">
            <span className="text-2xl w-8 text-center">{u.medal || `#${i+1}`}</span>
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center font-medium text-sm">{u.name[0]}</div>
            <div className="flex-1">
              <p className="font-medium text-sm">{u.name}</p>
              <p className="text-xs text-gray-500">{u.role}</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold text-green-600">${(u.revenue || 0).toLocaleString()}</p>
              <p className="text-xs text-gray-500">{u.deals_won || 0} deals</p>
            </div>
            <div className="text-right text-sm">
              <p className="font-semibold">{u.points?.toLocaleString() || 0} pts</p>
              <p className="text-xs text-gray-500">{u.activities_logged || 0} activities</p>
            </div>
          </div>
        ))}
        {lb.length === 0 && <p className="text-gray-400 text-center py-8">No data yet for this period</p>}
      </div>
    </div>
  );
}

function AttributionView({ data }) {
  const totalRevenue = (data?.bySource || []).reduce((s, x) => s + (x.revenue || 0), 0);
  const totalLeads = (data?.bySource || []).reduce((s, x) => s + (x.leads || 0), 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold mb-4">Leads by Source</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data?.bySource || []} cx="50%" cy="50%" outerRadius={80} dataKey="leads" nameKey="name" label={({ name, leads }) => `${name} (${leads})`}>
                  {(data?.bySource || []).map((entry, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold mb-4">Revenue by Source</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.bySource || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(v) => `$${v.toLocaleString()}`} />
                <Bar dataKey="revenue" fill="#3b82f6" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <div className="grid grid-cols-2 gap-4">
          <div><p className="text-sm text-gray-500">Total Revenue</p><p className="text-2xl font-bold">${totalRevenue.toLocaleString()}</p></div>
          <div><p className="text-sm text-gray-500">Total Leads</p><p className="text-2xl font-bold">{totalLeads}</p></div>
        </div>
      </div>
    </div>
  );
}

function VelocityView({ data }) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Lead Velocity by Stage</h3>
      {data?.stages?.length === 0 && <p className="text-gray-400 text-center py-8">No conversion data yet</p>}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data?.stages || []}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis label={{ value: 'Avg Days', angle: -90, position: 'insideLeft' }} />
            <Tooltip formatter={(v) => [`${v?.toFixed(1)} days`, 'Avg Time']} />
            <Bar dataKey="avg_days" fill="#8b5cf6" radius={[4,4,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ActivityView({ data }) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
        <h3 className="font-semibold mb-4">Activity by Type</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.byType || []}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="type" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#6366f1" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      {data?.byUser?.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
          <h3 className="font-semibold mb-4">Top Active Users</h3>
          <div className="space-y-2">
            {data.byUser.map((u, i) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">{u.name[0]}</div>
                <span className="text-sm flex-1">{u.name}</span>
                <span className="text-sm font-medium">{u.activity_count} activities</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Email Sequences ──────────────────────────────────────────

export function SequencesPage() {
  const api = useApi();
  const [sequences, setSequences] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showEnroll, setShowEnroll] = useState(false);
  const [selectedSeq, setSelectedSeq] = useState(null);
  const [sequenceDetail, setSequenceDetail] = useState(null);
  const [leads, setLeads] = useState([]);

  useEffect(() => {
    loadAll();
  }, []);

  const loadAll = async () => {
    const [seq, tmpl, lds] = await Promise.all([
      api.get('/api/crm/sequences').then(r => r.json()),
      api.get('/api/crm/email-templates').then(r => r.json()),
      api.get('/api/crm/leads').then(r => r.json()),
    ]);
    setSequences(seq); setTemplates(tmpl); setLeads(lds); setLoading(false);
  };

  return (
    <div className="space-y-4">
      {sequenceDetail && <SequenceDetail seq={sequenceDetail} onBack={() => { setSequenceDetail(null); loadAll(); }} enrollments={[]} templates={templates} />}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Email Sequences ({sequences.length})</h3>
        <div className="flex gap-2">
          <button onClick={() => setShowEnroll(true)} className="text-sm border px-3 py-2 rounded-lg hover:bg-gray-50">Bulk Enroll</button>
          <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Sequence</button>
        </div>
      </div>
      {showEnroll && <BulkEnrollModal sequences={sequences} leads={leads} onClose={() => setShowEnroll(false)} refresh={loadAll} />}
      {showForm && <SequenceForm templates={templates} onClose={() => { setShowForm(false); loadAll(); }} />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sequences.map(seq => {
          const stats = JSON.parse(seq.stats_json || '{}');
          return (
            <div key={seq.id} onClick={() => { setSequenceDetail(seq); api.get(`/api/crm/sequences/${seq.id}`).then(r => r.json()).then(d => setSequenceDetail(d)); }}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 cursor-pointer hover:border-blue-300 transition">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium">{seq.name}</h4>
                <span className={`px-2 py-0.5 rounded-full text-xs ${seq.status === 'active' ? 'bg-green-100 text-green-700' : seq.status === 'draft' ? 'bg-gray-100 text-gray-600' : 'bg-yellow-100 text-yellow-700'}`}>{seq.status}</span>
              </div>
              <p className="text-sm text-gray-500 mb-3">{seq.description || 'No description'}</p>
              <div className="flex justify-between text-xs text-gray-400">
                <span>{stats.enrolled || 0} enrolled</span>
                <span>{stats.completed || 0} completed</span>
                <span>{stats.replied || 0} replied</span>
                <span>{stats.bounced || 0} bounced</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SequenceForm({ templates, onClose }) {
  const api = useApi();
  const [form, setForm] = useState({
    name: '', description: '', status: 'draft', trigger_event: 'manual',
    trigger_filter_json: { score_min: 0 }, steps_json: [
      { name: 'Step 1', template_id: '', subject: '', body: '', delay_days: 0, delay_hours: 24 }
    ],
    exit_conditions_json: { on_reply: true, on_bounce: true }
  });

  const updateStep = (idx, field, value) => {
    const steps = [...form.steps_json];
    steps[idx] = { ...steps[idx], [field]: value };
    setForm({ ...form, steps_json: steps });
  };

  const addStep = () => setForm({ ...form, steps_json: [...form.steps_json, { name: `Step ${form.steps_json.length + 1}`, template_id: '', subject: '', body: '', delay_days: 0, delay_hours: 24 }] });
  const removeStep = (idx) => setForm({ ...form, steps_json: form.steps_json.filter((_, i) => i !== idx) });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/sequences', { method: 'POST', body: JSON.stringify(form) });
    onClose();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Email Sequence</h3>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <div>
            <label className="text-xs text-gray-500 block mb-1">Status</label>
            <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              <option value="draft">Draft</option><option value="active">Active</option>
            </select>
          </div>
        </div>
        <Field label="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Steps</label>
            <button type="button" onClick={addStep} className="text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded">+ Add Step</button>
          </div>
          <div className="space-y-3">
            {form.steps_json.map((step, idx) => (
              <div key={idx} className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Step {idx + 1}</span>
                  {form.steps_json.length > 1 && <button type="button" onClick={() => removeStep(idx)} className="text-red-500 text-xs">Remove</button>}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input value={step.name} onChange={e => updateStep(idx, 'name', e.target.value)} className="border rounded px-2 py-1 text-sm" placeholder="Step name" />
                  <select value={step.template_id} onChange={e => updateStep(idx, 'template_id', e.target.value)} className="border rounded px-2 py-1 text-sm">
                    <option value="">Select template</option>
                    {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <input value={step.subject} onChange={e => updateStep(idx, 'subject', e.target.value)} className="border rounded px-2 py-1 text-sm col-span-2" placeholder="Email subject" />
                  <textarea value={step.body} onChange={e => updateStep(idx, 'body', e.target.value)} className="border rounded px-2 py-1 text-sm col-span-2" rows="2" placeholder="Email body (HTML supported)" />
                  <input type="number" value={step.delay_days} onChange={e => updateStep(idx, 'delay_days', parseInt(e.target.value) || 0)} className="border rounded px-2 py-1 text-sm" placeholder="Delay days" />
                  <input type="number" value={step.delay_hours} onChange={e => updateStep(idx, 'delay_hours', parseInt(e.target.value) || 0)} className="border rounded px-2 py-1 text-sm" placeholder="Delay hours" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Sequence</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

function SequenceDetail({ seq, onBack, enrollments, templates }) {
  const api = useApi();
  const [steps, setSteps] = useState([]);

  useEffect(() => {
    setSteps(seq.steps || []);
  }, [seq]);

  const enrollLead = async (leadId) => {
    await api.post(`/api/crm/sequences/${seq.id}/enroll`, { method: 'POST', body: JSON.stringify({ lead_id: leadId }) });
    alert('Lead enrolled!');
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="text-gray-500 hover:text-gray-700 text-sm">← Back to Sequences</button>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg">{seq.name}</h3>
            <p className="text-sm text-gray-500">{seq.description}</p>
          </div>
          <div className="flex gap-2">
            <span className={`px-3 py-1 rounded-full text-sm ${seq.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{seq.status}</span>
            <button onClick={() => { /* trigger logic */ }} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Trigger Workflow</button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Enrolled', value: JSON.parse(seq.stats_json || '{}').enrolled || 0 },
            { label: 'Active', value: JSON.parse(seq.stats_json || '{}').active || 0 },
            { label: 'Completed', value: JSON.parse(seq.stats_json || '{}').completed || 0 },
            { label: 'Replied', value: JSON.parse(seq.stats_json || '{}').replied || 0 },
          ].map((s, i) => (
            <div key={i} className="text-center p-3 rounded-lg bg-gray-50">
              <p className="text-xl font-bold">{s.value}</p>
              <p className="text-xs text-gray-500">{s.label}</p>
            </div>
          ))}
        </div>

        <h4 className="font-medium mb-3">Sequence Steps</h4>
        <div className="space-y-3">
          {steps.map((step, idx) => (
            <div key={idx} className="flex items-center gap-4 border rounded-lg p-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-medium">{idx + 1}</div>
              <div className="flex-1">
                <p className="font-medium text-sm">{step.name || `Step ${idx + 1}`}</p>
                <p className="text-xs text-gray-500">{step.subject || 'No subject'}</p>
                <p className="text-xs text-gray-400">Send after {step.delay_hours || 0}h / {step.delay_days || 0}d</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function BulkEnrollModal({ sequences, leads, onClose, refresh }) {
  const api = useApi();
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [selectedSeq, setSelectedSeq] = useState('');

  const enroll = async () => {
    if (!selectedSeq || selectedLeads.length === 0) return;
    await api.post(`/api/crm/sequences/${selectedSeq}/enroll`, { method: 'POST', body: JSON.stringify({ contact_ids: selectedLeads }) });
    onClose(); refresh();
  };

  const toggleLead = (id) => {
    setSelectedLeads(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Bulk Enroll in Sequence</h3>
      <div className="space-y-4">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Sequence</label>
          <select value={selectedSeq} onChange={e => setSelectedSeq(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="">Select sequence</option>
            {sequences.map(s => <option key={s.id} value={s.id}>{s.name} ({s.status})</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Select Leads ({selectedLeads.length} selected)</label>
          <div className="border rounded-lg max-h-64 overflow-y-auto">
            {leads.map(l => (
              <div key={l.id} onClick={() => toggleLead(l.id)} className={`flex items-center gap-3 p-3 cursor-pointer border-b hover:bg-gray-50 ${selectedLeads.includes(l.id) ? 'bg-blue-50' : ''}`}>
                <div className={`w-4 h-4 rounded border ${selectedLeads.includes(l.id) ? 'bg-blue-600 border-blue-600' : 'border-gray-300'}`} />
                <span className="text-sm">{l.full_name || l.email}</span>
                <span className="text-xs text-gray-400">{l.email}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={enroll} disabled={!selectedSeq || selectedLeads.length === 0} className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm disabled:opacity-50">Enroll ({selectedLeads.length})</button>
          <button onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Workflows Page ───────────────────────────────────────────

export function WorkflowsPage() {
  const api = useApi();
  const [workflows, setWorkflows] = useState([]);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    api.get('/api/crm/workflows').then(r => r.json()).then(w => setWorkflows(w));
  }, []);

  const triggers = [
    { value: 'lead_created', label: 'Lead Created' },
    { value: 'lead_updated', label: 'Lead Updated' },
    { value: 'deal_won', label: 'Deal Won' },
    { value: 'deal_lost', label: 'Deal Lost' },
    { value: 'deal_stage_changed', label: 'Deal Stage Changed' },
    { value: 'meeting_booked', label: 'Meeting Booked' },
    { value: 'form_submitted', label: 'Form Submitted' },
    { value: 'score_changed', label: 'Score Changed' },
    { value: 'email_bounced', label: 'Email Bounced' },
    { value: 'web_lead', label: 'Web Lead Received' },
  ];

  const actions = [
    { value: 'send_email', label: 'Send Email', fields: ['template_id', 'to'] },
    { value: 'send_whatsapp', label: 'Send WhatsApp', fields: ['template_id', 'phone'] },
    { value: 'assign_lead', label: 'Assign Lead', fields: ['user_id', 'strategy'] },
    { value: 'update_status', label: 'Update Status', fields: ['status_id'] },
    { value: 'update_stage', label: 'Update Lifecycle Stage', fields: ['stage_id'] },
    { value: 'add_tag', label: 'Add Tag', fields: ['tag_id'] },
    { value: 'create_task', label: 'Create Task', fields: ['title', 'due_days'] },
    { value: 'create_deal', label: 'Create Deal', fields: ['name', 'pipeline_id', 'stage_id'] },
    { value: 'enroll_sequence', label: 'Enroll in Sequence', fields: ['sequence_id'] },
    { value: 'send_notification', label: 'Send Notification', fields: ['title', 'message', 'user_id'] },
    { value: 'webhook', label: 'Trigger Webhook', fields: ['webhook_id'] },
    { value: 'change_score', label: 'Change Score', fields: ['delta', 'reason'] },
  ];

  const actionLabels = Object.fromEntries(actions.map(a => [a.value, a.label]));
  const triggerLabels = Object.fromEntries(triggers.map(t => [t.value, t.label]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Workflow Automations ({workflows.length})</h3>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Workflow</button>
      </div>
      {showForm && <WorkflowForm triggers={triggers} actions={actions} onClose={() => setShowForm(false)} refresh={() => api.get('/api/crm/workflows').then(r => r.json()).then(w => setWorkflows(w))} />}

      <div className="space-y-3">
        {workflows.map(wf => {
          const conditions = JSON.parse(wf.conditions_json || '{}');
          const actionList = JSON.parse(wf.actions_json || []);
          return (
            <div key={wf.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${wf.active ? 'bg-green-500' : 'bg-gray-400'}`} />
                  <div>
                    <h4 className="font-medium">{wf.name}</h4>
                    <p className="text-sm text-gray-500">{wf.description || 'No description'}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={async () => { await api.post(`/api/crm/workflows/${wf.id}/trigger`, { method: 'POST', body: JSON.stringify({ entity_type: 'lead', entity_id: '' }) }); alert('Workflow triggered!'); }} className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700">▶ Run</button>
                  <button onClick={async () => { await api.patch(`/api/crm/workflows/${wf.id}`); api.get('/api/crm/workflows').then(r => r.json()).then(w => setWorkflows(w)); }} className="text-xs border px-3 py-1 rounded">{wf.active ? '⏸' : '▶'}</button>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs">
                <span className="px-2 py-1 rounded bg-blue-100 text-blue-700">Trigger: {triggerLabels[wf.trigger_type] || wf.trigger_type}</span>
                <span className="text-gray-400">→</span>
                {Object.keys(conditions).length > 0 && <span className="px-2 py-1 rounded bg-purple-100 text-purple-700">{Object.keys(conditions).length} conditions</span>}
                <span className="text-gray-400">→</span>
                <span className="px-2 py-1 rounded bg-green-100 text-green-700">{actionList.length} actions</span>
              </div>
              <div className="mt-2 flex gap-1">
                {actionList.slice(0, 3).map((a, i) => (
                  <span key={i} className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600">{actionLabels[a.type] || a.type}</span>
                ))}
                {actionList.length > 3 && <span className="text-xs text-gray-400">+{actionList.length - 3} more</span>}
              </div>
            </div>
          );
        })}
        {workflows.length === 0 && <div className="text-center text-gray-400 py-12 bg-white rounded-xl border border-dashed">No workflows yet. Create one to automate your sales process.</div>}
      </div>
    </div>
  );
}

function WorkflowForm({ triggers, actions, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({
    name: '', description: '', trigger_type: 'lead_created',
    trigger_config_json: {}, conditions_json: {},
    actions_json: [{ type: 'send_email', config: {} }]
  });

  const updateAction = (idx, field, value) => {
    const actions = [...form.actions_json];
    actions[idx] = { ...actions[idx], [field]: value };
    setForm({ ...form, actions_json: actions });
  };

  const addAction = () => setForm({ ...form, actions_json: [...form.actions_json, { type: 'send_email', config: {} }] });
  const removeAction = (idx) => setForm({ ...form, actions_json: form.actions_json.filter((_, i) => i !== idx) });

  const submit = async (e) => {
    e.preventDefault();
    await api.post('/api/crm/workflows', { method: 'POST', body: JSON.stringify(form) });
    onClose(); refresh();
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Workflow</h3>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          <div>
            <label className="text-xs text-gray-500 block mb-1">Trigger</label>
            <select value={form.trigger_type} onChange={e => setForm({ ...form, trigger_type: e.target.value })} className="border rounded-lg px-3 py-2 text-sm w-full">
              {triggers.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>
        <Field label="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium">Actions</label>
            <button type="button" onClick={addAction} className="text-xs text-blue-600 hover:bg-blue-50 px-2 py-1 rounded">+ Add Action</button>
          </div>
          <div className="space-y-2">
            {form.actions_json.map((action, idx) => (
              <div key={idx} className="flex gap-2 items-center">
                <select value={action.type} onChange={e => updateAction(idx, 'type', e.target.value)} className="border rounded px-2 py-1 text-sm flex-1">
                  {actions.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
                <button type="button" onClick={() => removeAction(idx)} className="text-red-500 text-xs px-2">✕</button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create Workflow</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── BANT Scoring ─────────────────────────────────────────────

export function BantScoring({ lead, onUpdate }) {
  const [bant, setBant] = useState({
    budget: { score: 0, notes: '', has_budget: null, amount: '' },
    authority: { score: 0, notes: '', decision_maker: false, job_title: '' },
    need: { score: 0, notes: '', pain_point: '', urgency: '' },
    timeline: { score: 0, notes: '', buying_window: '', expected_close: '' }
  });

  const scoreCategory = (category) => {
    const cat = bant[category];
    if (cat.score >= 75) return 'bg-green-100 text-green-700';
    if (cat.score >= 50) return 'bg-yellow-100 text-yellow-700';
    if (cat.score > 0) return 'bg-orange-100 text-orange-700';
    return 'bg-gray-100 text-gray-500';
  };

  const totalScore = Object.values(bant).reduce((s, c) => s + (c.score || 0), 0);
  const totalPercent = totalScore / 4;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-semibold text-lg">BANT Qualification</h3>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${totalPercent >= 75 ? 'bg-green-100 text-green-700' : totalPercent >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-gray-100 text-gray-600'}`}>
            {totalPercent >= 75 ? 'Qualified' : totalPercent >= 50 ? 'Partially Qualified' : 'Unqualified'} ({totalPercent}%)
          </span>
        </div>
      </div>

      <div className="h-2 bg-gray-200 rounded-full mb-6">
        <div className={`h-2 rounded-full transition ${totalPercent >= 75 ? 'bg-green-500' : totalPercent >= 50 ? 'bg-yellow-500' : 'bg-gray-400'}`} style={{ width: `${totalPercent}%` }} />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <BantCategory title="💰 Budget" category="budget" bant={bant} setBant={setBant} fields={['has_budget', 'amount']} />
        <BantCategory title="👤 Authority" category="authority" bant={bant} setBant={setBant} fields={['decision_maker', 'job_title']} />
        <BantCategory title="🎯 Need" category="need" bant={bant} setBant={setBant} fields={['pain_point', 'urgency']} />
        <BantCategory title="📅 Timeline" category="timeline" bant={bant} setBant={setBant} fields={['buying_window', 'expected_close']} />
      </div>
    </div>
  );
}

function BantCategory({ title, category, bant, setBant, fields }) {
  const cat = bant[category];
  const update = (key, value) => {
    const newCat = { ...cat, [key]: value };
    // Auto-score
    let score = 0;
    if (category === 'budget') { score = cat.has_budget ? (parseInt(cat.amount) > 0 ? 100 : 50) : 0; }
    if (category === 'authority') { score = cat.decision_maker ? 100 : cat.job_title ? 50 : 0; }
    if (category === 'need') { score = cat.pain_point ? (['high', 'critical'].includes(cat.urgency) ? 100 : 50) : 0; }
    if (category === 'timeline') { score = cat.buying_window ? 100 : cat.expected_close ? 50 : 0; }
    setBant({ ...bant, [category]: { ...newCat, score } });
  };

  const scoreClass = cat.score >= 75 ? 'bg-green-100 text-green-700' : cat.score >= 50 ? 'bg-yellow-100 text-yellow-700' : cat.score > 0 ? 'bg-orange-100 text-orange-700' : 'bg-gray-100 text-gray-500';

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-sm">{title}</h4>
        <span className={`px-2 py-0.5 rounded-full text-xs ${scoreClass}`}>{cat.score}%</span>
      </div>
      <div className="h-1.5 bg-gray-200 rounded-full mb-3">
        <div className={`h-1.5 rounded-full transition ${cat.score >= 75 ? 'bg-green-500' : cat.score >= 50 ? 'bg-yellow-500' : cat.score > 0 ? 'bg-orange-500' : 'bg-gray-400'}`} style={{ width: `${cat.score}%` }} />
      </div>
      <div className="space-y-2">
        {category === 'budget' && (
          <>
            <select value={cat.has_budget || ''} onChange={e => update('has_budget', e.target.value === 'true')} className="border rounded px-2 py-1.5 text-sm w-full">
              <option value="">Has budget?</option><option value="true">Yes</option><option value="false">No</option>
            </select>
            <input value={cat.amount} onChange={e => update('amount', e.target.value)} placeholder="Budget amount ($)" className="border rounded px-2 py-1.5 text-sm w-full" />
          </>
        )}
        {category === 'authority' && (
          <>
            <select value={cat.decision_maker ? 'true' : 'false'} onChange={e => update('decision_maker', e.target.value === 'true')} className="border rounded px-2 py-1.5 text-sm w-full">
              <option value="">Is decision maker?</option><option value="true">Yes</option><option value="false">No</option>
            </select>
            <input value={cat.job_title} onChange={e => update('job_title', e.target.value)} placeholder="Job title / Role" className="border rounded px-2 py-1.5 text-sm w-full" />
          </>
        )}
        {category === 'need' && (
          <>
            <input value={cat.pain_point} onChange={e => update('pain_point', e.target.value)} placeholder="Primary pain point" className="border rounded px-2 py-1.5 text-sm w-full" />
            <select value={cat.urgency} onChange={e => update('urgency', e.target.value)} className="border rounded px-2 py-1.5 text-sm w-full">
              <option value="">Urgency</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
          </>
        )}
        {category === 'timeline' && (
          <>
            <select value={cat.buying_window} onChange={e => update('buying_window', e.target.value)} className="border rounded px-2 py-1.5 text-sm w-full">
              <option value="">Buying window</option><option value="immediate">Immediate</option><option value="1_month">1 month</option><option value="3_months">3 months</option><option value="6_months">6 months</option><option value="exploring">Just exploring</option>
            </select>
            <input type="date" value={cat.expected_close} onChange={e => update('expected_close', e.target.value)} className="border rounded px-2 py-1.5 text-sm w-full" />
          </>
        )}
        <textarea value={cat.notes} onChange={e => { const newCat = { ...cat, notes: e.target.value }; setBant({ ...bant, [category]: newCat }); }} placeholder="Notes" className="border rounded px-2 py-1.5 text-sm w-full" rows="2" />
      </div>
    </div>
  );
}

// ── Targets ──────────────────────────────────────────────────

export function TargetsPage() {
  const api = useApi();
  const [targets, setTargets] = useState([]);
  const [users, setUsers] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [period, setPeriod] = useState('month');

  useEffect(() => {
    Promise.all([
      api.get('/api/crm/targets?period=' + period).then(r => r.json()),
      api.get('/api/crm/users').then(r => r.json()),
    ]).then(([t, u]) => { setTargets(t); setUsers(u); });
  }, [period]);

  const metrics = [
    { key: 'revenue', label: 'Revenue', prefix: '$', icon: '💰' },
    { key: 'deals_won', label: 'Deals Won', icon: '🏆' },
    { key: 'leads', label: 'New Leads', icon: '🎯' },
    { key: 'activities', label: 'Activities', icon: '📊' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {['week', 'month', 'quarter', 'year'].map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1.5 rounded-lg text-sm ${period === p ? 'bg-blue-600 text-white' : 'border hover:bg-gray-50'}`}>{p.charAt(0).toUpperCase() + p.slice(1)}</button>
          ))}
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Set Target</button>
      </div>
      {showForm && <TargetForm users={users} onClose={() => setShowForm(false)} refresh={() => api.get('/api/crm/targets?period=' + period).then(r => r.json()).then(t => setTargets(t))} period={period} />}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map(m => {
          const userTargets = targets.filter(t => t.metric === m.key);
          const totalTarget = userTargets.reduce((s, t) => s + (t.target_value || 0), 0);
          const totalActual = userTargets.reduce((s, t) => s + (t.actual_value || 0), 0);
          const pct = totalTarget > 0 ? Math.min(100, (totalActual / totalTarget) * 100) : 0;
          return (
            <div key={m.key} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-2xl">{m.icon}</span>
                <span className="text-sm text-gray-500">{m.label}</span>
              </div>
              <p className="text-2xl font-bold">{m.prefix}{totalActual.toLocaleString()}</p>
              <p className="text-xs text-gray-400">of {m.prefix}{totalTarget.toLocaleString()} target</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div className={`h-2 rounded-full ${pct >= 100 ? 'bg-green-500' : pct >= 70 ? 'bg-blue-500' : 'bg-yellow-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <p className="text-xs text-gray-400 mt-1">{pct.toFixed(0)}% complete</p>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">User</th><th className="text-left p-3">Metric</th><th className="text-left p-3">Target</th><th className="text-left p-3">Actual</th><th className="text-left p-3">Progress</th><th className="text-left p-3">Actions</th></tr>
          </thead>
          <tbody>
            {targets.map(t => {
              const user = users.find(u => u.id === t.user_id);
              const pct = t.target_value > 0 ? (t.actual_value / t.target_value * 100) : 0;
              return (
                <tr key={t.id} className="border-b hover:bg-gray-50">
                  <td className="p-3">{user?.name || 'Team'}</td>
                  <td className="p-3 capitalize">{t.metric}</td>
                  <td className="p-3">{t.metric === 'revenue' ? '$' : ''}{t.target_value.toLocaleString()}</td>
                  <td className="p-3">{t.metric === 'revenue' ? '$' : ''}{t.actual_value.toLocaleString()}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-gray-200 rounded-full h-2"><div className={`h-2 rounded-full ${pct >= 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
                      <span className="text-xs">{pct.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="p-3">
                    <button onClick={() => { /* inline update */ }} className="text-blue-600 text-xs hover:bg-blue-50 px-2 py-1 rounded">Edit</button>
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

function TargetForm({ users, onClose, refresh, period }) {
  const api = useApi();
  const [form, setForm] = useState({ user_id: '', team_id: '', metric: 'revenue', period, period_start: '', period_end: '', target_value: 0, currency: 'USD' });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/targets', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Set Target</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-gray-500 block mb-1">Assign To</label>
          <select value={form.user_id} onChange={set('user_id')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="">Team</option>
            {users.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500 block mb-1">Metric</label>
          <select value={form.metric} onChange={set('metric')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="revenue">Revenue</option><option value="deals_won">Deals Won</option><option value="leads">New Leads</option><option value="activities">Activities</option>
          </select>
        </div>
        <Field label="Period Start" type="date" value={form.period_start} onChange={set('period_start')} />
        <Field label="Period End" type="date" value={form.period_end} onChange={set('period_end')} />
        <Field label="Target Value" type="number" value={form.target_value} onChange={e => setForm({ ...form, target_value: parseFloat(e.target.value) || 0 })} />
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── Webhooks ─────────────────────────────────────────────────

export function WebhooksPage() {
  const api = useApi();
  const [webhooks, setWebhooks] = useState([]);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    api.get('/api/crm/webhooks').then(r => r.json()).then(w => setWebhooks(w));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Webhooks ({webhooks.length})</h3>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Webhook</button>
      </div>
      {showForm && <WebhookForm onClose={() => setShowForm(false)} refresh={() => api.get('/api/crm/webhooks').then(r => r.json()).then(w => setWebhooks(w))} />}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">Name</th><th className="text-left p-3">URL</th><th className="text-left p-3">Events</th><th className="text-left p-3">Status</th><th className="text-left p-3">Stats</th><th className="text-left p-3">Actions</th></tr>
          </thead>
          <tbody>
            {webhooks.map(w => (
              <tr key={w.id} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{w.name}</td>
                <td className="p-3 text-xs">{w.url}</td>
                <td className="p-3">{JSON.parse(w.events || '[]').length} events</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${w.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{w.active ? 'Active' : 'Inactive'}</span></td>
                <td className="p-3 text-xs">{w.success_count} ok / {w.failure_count} failed</td>
                <td className="p-3">
                  <button onClick={async () => { if (confirm('Delete?')) { await api.delete(`/api/crm/webhooks/${w.id}`); setWebhooks(webhooks.filter(x => x.id !== w.id)); } }} className="text-red-600 text-xs hover:bg-red-50 px-2 py-1 rounded">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function WebhookForm({ onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ name: '', url: '', secret: '', events: [], retry_count: 3, timeout_ms: 30000 });
  const availableEvents = ['lead.created', 'lead.updated', 'lead.deleted', 'deal.created', 'deal.won', 'deal.lost', 'meeting.booked', 'form.submitted', 'contact.created', 'activity.created'];
  const toggleEvent = (e) => setForm({ ...form, events: form.events.includes(e) ? form.events.filter(x => x !== e) : [...form.events, e] });
  const submit = async (ev) => { ev.preventDefault(); await api.post('/api/crm/webhooks', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Webhook</h3>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <Field label="URL" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
        <Field label="Secret (for signing)" value={form.secret} onChange={e => setForm({ ...form, secret: e.target.value })} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Events</label>
          <div className="flex flex-wrap gap-1">
            {availableEvents.map(e => (
              <button key={e} type="button" onClick={() => toggleEvent(e)} className={`px-2 py-1 rounded text-xs ${form.events.includes(e) ? 'bg-blue-600 text-white' : 'border hover:bg-gray-50'}`}>{e}</button>
            ))}
          </div>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── Saved Views ──────────────────────────────────────────────

export function SavedViewsPage({ entityType, onSelect }) {
  const api = useApi();
  const [views, setViews] = useState([]);

  useEffect(() => {
    api.get(`/api/crm/views?entity_type=${entityType}`).then(r => r.json()).then(v => setViews(v));
  }, [entityType]);

  const [showForm, setShowForm] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500">Views:</span>
        {views.map(v => (
          <button key={v.id} onClick={() => onSelect?.(v)} className={`text-xs px-3 py-1.5 rounded-full ${v.is_default ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
            {v.name}
          </button>
        ))}
        <button onClick={() => setShowForm(true)} className="text-xs px-2 py-1 text-blue-600 hover:bg-blue-50 rounded">+ Save current</button>
      </div>
      {showForm && <SaveViewForm entityType={entityType} onClose={() => setShowForm(false)} refresh={() => api.get(`/api/crm/views?entity_type=${entityType}`).then(r => r.json()).then(v => setViews(v))} />}
    </div>
  );
}

function SaveViewForm({ entityType, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ entity_type: entityType, name: '', filters_json: {}, columns_json: [], sort_json: {} });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/views', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  return (
    <div className="bg-white rounded-lg border p-4">
      <form onSubmit={submit} className="flex gap-2 items-end">
        <Field label="View Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
        <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Save</button>
        <button type="button" onClick={onClose} className="border px-4 py-2 rounded-lg text-sm">Cancel</button>
      </form>
    </div>
  );
}

// ── Custom Fields Manager ────────────────────────────────────

export function CustomFieldsPage() {
  const api = useApi();
  const [fields, setFields] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [entityType, setEntityType] = useState('leads');

  const load = async () => {
    const f = await api.get(`/api/crm/custom-fields?entity_type=${entityType}`).then(r => r.json());
    setFields(f);
  };
  useEffect(() => { load(); }, [entityType]);

  const entityTypes = [
    { value: 'leads', label: 'Leads' }, { value: 'contacts', label: 'Contacts' },
    { value: 'companies', label: 'Companies' }, { value: 'deals', label: 'Deals' }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {entityTypes.map(et => (
            <button key={et.value} onClick={() => setEntityType(et.value)} className={`px-3 py-1.5 rounded-lg text-sm ${entityType === et.value ? 'bg-blue-600 text-white' : 'border hover:bg-gray-50'}`}>{et.label}</button>
          ))}
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ Add Field</button>
      </div>
      {showForm && <CustomFieldForm entityType={entityType} onClose={() => { setShowForm(false); load(); }} refresh={load} />}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">Label</th><th className="text-left p-3">Field</th><th className="text-left p-3">Type</th><th className="text-left p-3">Required</th><th className="text-left p-3">Actions</th></tr>
          </thead>
          <tbody>
            {fields.map(f => (
              <tr key={f.id} className="border-b hover:bg-gray-50">
                <td className="p-3 font-medium">{f.label}</td>
                <td className="p-3 text-xs text-gray-500">{f.name}</td>
                <td className="p-3"><span className="px-2 py-0.5 rounded-full text-xs bg-gray-100">{f.field_type}</span></td>
                <td className="p-3">{f.is_required ? 'Yes' : 'No'}</td>
                <td className="p-3">
                  <button onClick={async () => { if (confirm('Delete?')) { await api.delete(`/api/crm/custom-fields/${f.id}`); load(); } }} className="text-red-600 text-xs hover:bg-red-50 px-2 py-1 rounded">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CustomFieldForm({ entityType, onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ entity_type: entityType, name: '', label: '', field_type: 'text', options_json: [], default_value: '', placeholder: '', help_text: '', is_required: false, show_in_list: false });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/custom-fields', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">Add Custom Field</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Label" value={form.label} onChange={set('label')} required />
        <Field label="Field Name" value={form.name} onChange={set('name')} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Type</label>
          <select value={form.field_type} onChange={set('field_type')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="text">Text</option><option value="number">Number</option><option value="email">Email</option><option value="phone">Phone</option><option value="url">URL</option><option value="textarea">Textarea</option><option value="select">Select</option><option value="multiselect">Multi-select</option><option value="date">Date</option><option value="datetime">DateTime</option><option value="checkbox">Checkbox</option>
          </select>
        </div>
        <Field label="Default Value" value={form.default_value} onChange={set('default_value')} />
        <Field label="Placeholder" value={form.placeholder} onChange={set('placeholder')} />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_required} onChange={set('is_required')} /> Required</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.show_in_list} onChange={set('show_in_list')} /> Show in list</label>
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Add Field</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── Reminders ────────────────────────────────────────────────

export function RemindersPage() {
  const api = useApi();
  const [reminders, setReminders] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('upcoming');

  useEffect(() => {
    api.get(`/api/crm/reminders?status=${filter}`).then(r => r.json()).then(d => setReminders(d));
  }, [filter]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {['upcoming', 'pending', 'completed', 'all'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm ${filter === f ? 'bg-blue-600 text-white' : 'border hover:bg-gray-50'}`}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
          ))}
        </div>
        <button onClick={() => setShowForm(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700">+ New Reminder</button>
      </div>
      {showForm && <ReminderForm onClose={() => setShowForm(false)} refresh={() => api.get(`/api/crm/reminders?status=${filter}`).then(r => r.json()).then(d => setReminders(d))} />}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">Remind At</th><th className="text-left p-3">Entity</th><th className="text-left p-3">Channel</th><th className="text-left p-3">Message</th><th className="text-left p-3">Status</th><th className="text-left p-3">Actions</th></tr>
          </thead>
          <tbody>
            {reminders.map(r => (
              <tr key={r.id} className="border-b hover:bg-gray-50">
                <td className="p-3">{new Date(r.remind_at).toLocaleString()}</td>
                <td className="p-3 capitalize">{r.entity_type} #{r.entity_id?.slice(0, 8)}</td>
                <td className="p-3">{r.channel}</td>
                <td className="p-3 text-xs">{r.message || '-'}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${r.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : r.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{r.status}</span></td>
                <td className="p-3">
                  <button onClick={async () => { await api.patch(`/api/crm/reminders/${r.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'completed' }) }); setReminders(reminders.filter(x => x.id !== r.id)); }} className="text-green-600 text-xs hover:bg-green-50 px-2 py-1 rounded">Complete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ReminderForm({ onClose, refresh }) {
  const api = useApi();
  const [form, setForm] = useState({ entity_type: 'lead', entity_id: '', user_id: '', remind_at: '', channel: 'inapp', message: '' });
  const submit = async (e) => { e.preventDefault(); await api.post('/api/crm/reminders', { method: 'POST', body: JSON.stringify(form) }); onClose(); refresh(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h3 className="font-semibold mb-4">New Reminder</h3>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <Field label="Entity Type" value={form.entity_type} onChange={set('entity_type')} />
        <Field label="Entity ID" value={form.entity_id} onChange={set('entity_id')} />
        <Field label="Remind At" type="datetime-local" value={form.remind_at} onChange={set('remind_at')} />
        <div>
          <label className="text-xs text-gray-500 block mb-1">Channel</label>
          <select value={form.channel} onChange={set('channel')} className="border rounded-lg px-3 py-2 text-sm w-full">
            <option value="inapp">In-App</option><option value="email">Email</option><option value="whatsapp">WhatsApp</option>
          </select>
        </div>
        <Field label="Message" value={form.message} onChange={set('message')} />
        <div className="col-span-2 flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-6 py-2 rounded-lg text-sm">Create</button>
          <button type="button" onClick={onClose} className="border px-6 py-2 rounded-lg text-sm">Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ── Activity Log ─────────────────────────────────────────────

export function ActivityLogPage() {
  const api = useApi();
  const [logs, setLogs] = useState([]);
  const [filter, setFilter] = useState({ entity_type: '', from_date: '', to_date: '' });

  const load = async () => {
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => { if (v) params.set(k, v); });
    const r = await api.get(`/api/crm/activity-log?${params}`).then(r => r.json());
    setLogs(r);
  };
  useEffect(() => { load(); }, []);

  const eventColors = { lead_created: 'bg-blue-100 text-blue-700', deal_won: 'bg-green-100 text-green-700', deal_lost: 'bg-red-100 text-red-700', meeting: 'bg-purple-100 text-purple-700', email_sent: 'bg-yellow-100 text-yellow-700', import: 'bg-gray-100 text-gray-700' };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <select value={filter.entity_type} onChange={e => setFilter({ ...filter, entity_type: e.target.value })} className="border rounded-lg px-3 py-2 text-sm">
          <option value="">All Types</option>
          <option value="leads">Leads</option><option value="deals">Deals</option><option value="contacts">Contacts</option><option value="companies">Companies</option><option value="activities">Activities</option>
        </select>
        <Field label="From" type="date" value={filter.from_date} onChange={e => setFilter({ ...filter, from_date: e.target.value })} />
        <Field label="To" type="date" value={filter.to_date} onChange={e => setFilter({ ...filter, to_date: e.target.value })} />
        <button onClick={load} className="border px-4 py-2 rounded-lg text-sm">Filter</button>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr><th className="text-left p-3">Time</th><th className="text-left p-3">Event</th><th className="text-left p-3">Description</th><th className="text-left p-3">Actor</th></tr>
          </thead>
          <tbody>
            {logs.map(l => (
              <tr key={l.id} className="border-b hover:bg-gray-50">
                <td className="p-3 text-xs text-gray-500">{new Date(l.created_at).toLocaleString()}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded-full text-xs ${eventColors[l.event_type] || 'bg-gray-100 text-gray-700'}`}>{l.event_type}</span></td>
                <td className="p-3">{l.description || '-'}</td>
                <td className="p-3 text-xs">{l.actor_user_id?.slice(0, 8) || 'system'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Shared Field Component ───────────────────────────────────

function Field({ label, type = 'text', value, onChange }) {
  return (
    <div>
      <label className="text-xs text-gray-500 block mb-1">{label}</label>
      <input type={type} value={value || ''} onChange={onChange} className="border rounded-lg px-3 py-2 text-sm w-full" />
    </div>
  );
}
