// ============================================================
//  BOOKME – Security Management Dashboard
//  components-security.jsx
//  Tabs: Overview, 2FA, Sessions, IP Blocks, Password Policy,
//        Audit Log, Encryption
// ============================================================

import React, { useState, useEffect, useCallback } from 'react';

const API = '/api';

// ── API helpers ────────────────────────────────────────────────
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.json()).error || 'Request failed');
  if (r.status === 204) return null;
  const ct = r.headers.get('content-type');
  return ct && ct.includes('application/json') ? r.json() : r.text();
};

// ── UI primitives ──────────────────────────────────────────────

function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-xl shadow-sm border border-gray-200 ${className}`}>{children}</div>;
}

function CardHeader({ title, subtitle, action }) {
  return (
    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

function Badge({ children, color = 'gray' }) {
  const map = {
    green: 'bg-green-100 text-green-700',
    red: 'bg-red-100 text-red-700',
    yellow: 'bg-yellow-100 text-yellow-700',
    blue: 'bg-blue-100 text-blue-700',
    gray: 'bg-gray-100 text-gray-600',
    purple: 'bg-purple-100 text-purple-700',
    orange: 'bg-orange-100 text-orange-700',
  };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${map[color] || map.gray}`}>{children}</span>;
}

function Spinner() {
  return <div className="inline-block w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />;
}

function TabButton({ active, onClick, icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
        active ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 1 – Overview / Dashboard
// ════════════════════════════════════════════════════════════════

function OverviewTab({ events, stats }) {
  const scoreColor = stats.score >= 80 ? 'text-green-600' : stats.score >= 50 ? 'text-yellow-600' : 'text-red-600';
  const scoreBg = stats.score >= 80 ? 'bg-green-50' : stats.score >= 50 ? 'bg-yellow-50' : 'bg-red-50';

  return (
    <div className="space-y-6">
      {/* Score ring + stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className={`flex flex-col items-center justify-center py-6 ${scoreBg}`}>
          <svg viewBox="0 0 36 36" className="w-24 h-24">
            <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#e5e7eb" strokeWidth="3" />
            <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke={stats.score >= 80 ? '#16a34a' : stats.score >= 50 ? '#ca8a04' : '#dc2626'} strokeWidth="3" strokeDasharray={`${stats.score}, 100`} />
          </svg>
          <span className={`text-3xl font-bold mt-2 ${scoreColor}`}>{stats.score}</span>
          <span className="text-sm text-gray-500">Security Score</span>
        </Card>

        <Card className="p-4 flex flex-col">
          <span className="text-sm text-gray-500">Active Sessions</span>
          <span className="text-2xl font-bold text-gray-900 mt-1">{stats.activeSessions}</span>
        </Card>
        <Card className="p-4 flex flex-col">
          <span className="text-sm text-gray-500">Blocked IPs</span>
          <span className="text-2xl font-bold text-gray-900 mt-1">{stats.blockedIps}</span>
        </Card>
        <Card className="p-4 flex flex-col">
          <span className="text-sm text-gray-500">Failed Logins Today</span>
          <span className="text-2xl font-bold text-red-600 mt-1">{stats.failedLogins}</span>
        </Card>
        <Card className="p-4 flex flex-col">
          <span className="text-sm text-gray-500">2FA Status</span>
          <span className="mt-1">{stats.twoFactorEnabled ? <Badge color="green">Enabled</Badge> : <Badge color="red">Disabled</Badge>}</span>
        </Card>
      </div>

      {/* Recent events */}
      <Card>
        <CardHeader title="Recent Security Events" subtitle="Last 20 security-related activities" />
        <div className="divide-y divide-gray-100">
          {events.length === 0 ? (
            <p className="p-6 text-center text-gray-400 text-sm">No events recorded.</p>
          ) : (
            events.slice(0, 20).map(ev => (
              <div key={ev.id} className="px-6 py-3 flex items-center justify-between hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <Badge color={
                    ev.severity === 'critical' ? 'red' : ev.severity === 'warning' ? 'yellow' : ev.severity === 'info' ? 'blue' : 'gray'
                  }>{ev.severity}</Badge>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{ev.event_type?.replace(/_/g, ' ')}</p>
                    <p className="text-xs text-gray-500">{ev.details || ''} &middot; {ev.ip || ''}</p>
                  </div>
                </div>
                <span className="text-xs text-gray-400">{new Date(ev.created_at).toLocaleString()}</span>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 2 – Two-Factor Auth
// ════════════════════════════════════════════════════════════════

function TwoFactorTab() {
  const [status, setStatus] = useState(null);
  const [setup, setSetup] = useState(null);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const loadStatus = useCallback(async () => {
    try { setStatus(await api('/api/auth/2fa/status')); } catch {}
  }, []);

  useEffect(() => { loadStatus(); }, [loadStatus]);

  const doSetup = async () => {
    setBusy(true); setMsg('');
    try {
      const data = await api('/api/auth/2fa/setup', { method: 'POST' });
      setSetup(data);
      setMsg('2FA setup initiated. Scan the QR code and save your backup codes.');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const doEnable = async () => {
    setBusy(true); setMsg('');
    try {
      await api('/api/auth/2fa/enable', { method: 'POST', body: JSON.stringify({ token }) });
      setStatus({ enabled: true }); setSetup(null); setToken('');
      setMsg('Two-factor authentication enabled.');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const doDisable = async () => {
    if (!confirm('Are you sure you want to disable 2FA?')) return;
    setBusy(true); setMsg('');
    try {
      await api('/api/auth/2fa/disable', { method: 'POST', body: JSON.stringify({ token }) });
      setStatus({ enabled: false }); setMsg('Two-factor authentication disabled.');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const copyCodes = () => {
    if (setup?.backup_codes) {
      navigator.clipboard.writeText(setup.backup_codes.join('\n'));
      setCopied(true); setTimeout(() => setCopied(false), 2000);
    }
  };

  const enabled = status?.enabled;

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader
          title="Two-Factor Authentication"
          subtitle={enabled ? '2FA is currently protecting your account' : 'Add an extra layer of security'}
        />
        <div className="p-6">
          {enabled ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">✅</span>
                <div>
                  <p className="font-medium text-gray-900">Enabled</p>
                  <p className="text-sm text-gray-500">Your account requires a verification code at sign-in.</p>
                </div>
              </div>
              <button onClick={doDisable} disabled={busy} className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm hover:bg-red-100 disabled:opacity-50">
                {busy ? <Spinner /> : 'Disable 2FA'}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-2xl">🔓</span>
                <div>
                  <p className="font-medium text-gray-900">Not Protected</p>
                  <p className="text-sm text-gray-500">Enable 2FA to secure your account with a one-time code.</p>
                </div>
              </div>
              <button onClick={doSetup} disabled={busy} className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50">
                {busy ? <Spinner /> : 'Setup 2FA'}
              </button>
            </div>
          )}
        </div>
      </Card>

      {setup && (
        <Card>
          <CardHeader title="Scan QR Code" subtitle="Use your authenticator app" />
          <div className="p-6 flex flex-col md:flex-row items-center gap-6">
            {setup.qr_code && (
              <div className="bg-white p-2 border rounded-lg">
                <img src={setup.qr_code} alt="2FA QR Code" className="w-40 h-40" />
              </div>
            )}
            <div className="flex-1 space-y-3">
              <p className="text-sm text-gray-600">1. Open your authenticator app (Google Authenticator, Authy, etc.)</p>
              <p className="text-sm text-gray-600">2. Scan the QR code or enter the key manually:</p>
              {setup.secret && (
                <code className="block bg-gray-50 px-3 py-2 rounded text-sm font-mono break-all">{setup.secret}</code>
              )}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Verification Code</label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="000000"
                  value={token}
                  onChange={e => setToken(e.target.value.replace(/\D/g, ''))}
                  className="w-32 px-3 py-2 border rounded-lg text-center text-lg tracking-widest"
                />
              </div>
              <button onClick={doEnable} disabled={busy || token.length !== 6} className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50">
                {busy ? <Spinner /> : 'Verify & Enable'}
              </button>
            </div>
          </div>
          {setup.backup_codes && (
            <div className="px-6 pb-6">
              <p className="text-sm font-medium text-gray-700 mb-2">Backup Codes <span className="text-gray-400 font-normal">(save these somewhere safe)</span></p>
              <div className="bg-gray-50 rounded-lg p-4 font-mono text-sm text-gray-700 break-all">
                {setup.backup_codes.join('\n')}
              </div>
              <button onClick={copyCodes} className="mt-2 text-sm text-gray-600 hover:text-gray-900">
                {copied ? 'Copied!' : 'Copy to clipboard'}
              </button>
            </div>
          )}
        </Card>
      )}

      {msg && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{msg}</p>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 3 – Sessions
// ════════════════════════════════════════════════════════════════

function SessionsTab() {
  const [sessions, setSessions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try { setSessions(await api('/api/auth/sessions')); } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const revoke = async (id) => {
    setBusy(true); setMsg('');
    try {
      await api(`/api/auth/sessions/${id}`, { method: 'DELETE' });
      setMsg('Session revoked.');
      load();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const revokeOthers = async () => {
    if (!confirm('Revoke all sessions except the current one?')) return;
    setBusy(true); setMsg('');
    try {
      await api('/api/auth/sessions', { method: 'DELETE' });
      setMsg('All other sessions revoked.');
      load();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader
          title="Active Sessions"
          subtitle={`${sessions.length} session${sessions.length !== 1 ? 's' : ''} found`}
          action={
            <button onClick={revokeOthers} disabled={busy} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-sm hover:bg-red-100 disabled:opacity-50">
              {busy ? <Spinner /> : 'Revoke All Others'}
            </button>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-left">
                <th className="px-6 py-3 font-medium">IP Address</th>
                <th className="px-6 py-3 font-medium">User Agent</th>
                <th className="px-6 py-3 font-medium">Created</th>
                <th className="px-6 py-3 font-medium">Last Active</th>
                <th className="px-6 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sessions.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">No active sessions.</td></tr>
              ) : sessions.map(s => (
                <tr key={s.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-xs">{s.ip_address || '—'}</td>
                  <td className="px-6 py-3 text-xs text-gray-600 max-w-xs truncate">{s.user_agent || '—'}</td>
                  <td className="px-6 py-3 text-xs">{s.created_at ? new Date(s.created_at).toLocaleString() : '—'}</td>
                  <td className="px-6 py-3 text-xs">{s.last_active_at ? new Date(s.last_active_at).toLocaleString() : '—'}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => revoke(s.id)} disabled={busy} className="text-red-600 hover:text-red-800 text-sm disabled:opacity-50">Revoke</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {msg && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{msg}</p>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 4 – IP Blocks
// ════════════════════════════════════════════════════════════════

function IpBlocksTab() {
  const [blocks, setBlocks] = useState([]);
  const [form, setForm] = useState({ ip_address: '', reason: '', permanent: false, blocked_until: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    try { setBlocks(await api('/api/security/ip-blocks')); } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const addBlock = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      const body = { ...form };
      if (!body.permanent) body.blocked_until = body.blocked_until || new Date(Date.now() + 86400000).toISOString();
      else delete body.blocked_until;
      await api('/api/security/ip-blocks', { method: 'POST', body: JSON.stringify(body) });
      setForm({ ip_address: '', reason: '', permanent: false, blocked_until: '' });
      setMsg('IP blocked successfully.');
      load();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  const unblock = async (id) => {
    if (!confirm('Unblock this IP?')) return;
    setBusy(true);
    try {
      await api(`/api/security/ip-blocks/${id}`, { method: 'DELETE' });
      setMsg('IP unblocked.');
      load();
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Card>
        <CardHeader title="Block IP Address" subtitle="Block an IP from accessing the platform" />
        <form onSubmit={addBlock} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">IP Address</label>
              <input type="text" required value={form.ip_address} onChange={e => setForm({ ...form, ip_address: e.target.value })} placeholder="192.168.1.1" className="w-full px-3 py-2 border rounded-lg" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Block Until (optional if permanent)</label>
              <input type="datetime-local" value={form.blocked_until} onChange={e => setForm({ ...form, blocked_until: e.target.value })} className="w-full px-3 py-2 border rounded-lg" disabled={form.permanent} />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
            <input type="text" required value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="Suspicious activity" className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.permanent} onChange={e => setForm({ ...form, permanent: e.target.checked })} className="rounded" />
            <span className="text-sm text-gray-700">Permanent block</span>
          </label>
          <button type="submit" disabled={busy} className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50">
            {busy ? <Spinner /> : 'Block IP'}
          </button>
        </form>
      </Card>

      <Card>
        <CardHeader title="Blocked IPs" subtitle={`${blocks.length} blocked`} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-left">
                <th className="px-6 py-3 font-medium">IP Address</th>
                <th className="px-6 py-3 font-medium">Reason</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium">Blocked Until</th>
                <th className="px-6 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {blocks.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-8 text-center text-gray-400">No blocked IPs.</td></tr>
              ) : blocks.map(b => (
                <tr key={b.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3 font-mono text-xs">{b.ip_address}</td>
                  <td className="px-6 py-3 text-xs">{b.reason || '—'}</td>
                  <td className="px-6 py-3">{b.permanent ? <Badge color="red">Permanent</Badge> : <Badge color="orange">Temporary</Badge>}</td>
                  <td className="px-6 py-3 text-xs">{b.blocked_until ? new Date(b.blocked_until).toLocaleString() : '—'}</td>
                  <td className="px-6 py-3">
                    <button onClick={() => unblock(b.id)} className="text-green-600 hover:text-green-800 text-sm">Unblock</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {msg && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{msg}</p>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 5 – Password Policy
// ════════════════════════════════════════════════════════════════

const POLICY_FIELDS = [
  { key: 'min_length', label: 'Minimum Length', type: 'number', min: 6 },
  { key: 'require_uppercase', label: 'Require Uppercase Letter', type: 'checkbox' },
  { key: 'require_lowercase', label: 'Require Lowercase Letter', type: 'checkbox' },
  { key: 'require_number', label: 'Require Number', type: 'checkbox' },
  { key: 'require_special', label: 'Require Special Character', type: 'checkbox' },
  { key: 'max_age_days', label: 'Password Max Age (days, 0 = never)', type: 'number', min: 0 },
  { key: 'prevent_reuse', label: 'Prevent Password Reuse', type: 'checkbox' },
  { key: 'lockout_attempts', label: 'Lockout After Failed Attempts', type: 'number', min: 1 },
  { key: 'lockout_minutes', label: 'Lockout Duration (minutes)', type: 'number', min: 1 },
];

function PasswordPolicyTab() {
  const [policy, setPolicy] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState({});

  const load = useCallback(async () => {
    try {
      const data = await api('/api/security/password-policy');
      setPolicy(data);
      setForm(data || {});
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setBusy(true); setMsg('');
    try {
      await api('/api/security/password-policy', { method: 'PUT', body: JSON.stringify(form) });
      setMsg('Password policy updated successfully.');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  if (!policy) return <Card className="p-6"><p className="text-center text-gray-400">Loading...</p></Card>;

  return (
    <div className="space-y-6 max-w-3xl">
      <Card>
        <CardHeader title="Password Policy" subtitle="Configure security requirements for user passwords" />
        <div className="p-6 space-y-5">
          {POLICY_FIELDS.map(f => (
            <div key={f.key} className="flex items-center justify-between">
              <label className="text-sm font-medium text-gray-700">{f.label}</label>
              {f.type === 'checkbox' ? (
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!!form[f.key]}
                    onChange={e => setForm({ ...form, [f.key]: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-gray-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gray-900"></div>
                </label>
              ) : (
                <input
                  type="number"
                  min={f.min}
                  value={form[f.key] ?? ''}
                  onChange={e => setForm({ ...form, [f.key]: parseInt(e.target.value) || 0 })}
                  className="w-24 px-3 py-1.5 border rounded-lg text-right text-sm"
                />
              )}
            </div>
          ))}
        </div>
        <div className="px-6 pb-6">
          <button onClick={save} disabled={busy} className="px-5 py-2.5 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50">
            {busy ? <Spinner /> : 'Save Policy'}
          </button>
        </div>
      </Card>
      {msg && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{msg}</p>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 6 – Audit Log
// ════════════════════════════════════════════════════════════════

function AuditLogTab() {
  const [logs, setLogs] = useState([]);
  const [filterType, setFilterType] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setBusy(true); setMsg('');
    try {
      const qs = new URLSearchParams();
      if (filterType) qs.set('event_type', filterType);
      if (filterFrom) qs.set('from', filterFrom);
      if (filterTo) qs.set('to', filterTo);
      const data = await api(`/api/security/audit-log?${qs.toString()}`);
      setLogs(Array.isArray(data) ? data : data?.data || data?.logs || []);
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  }, [filterType, filterFrom, filterTo]);

  useEffect(() => { load(); }, [load]);

  const eventTypes = useMemo(() => Array.from(new Set(logs.map(l => l.event_type).filter(Boolean))), [logs]);

  const severityColor = (s) => s === 'critical' ? 'red' : s === 'warning' ? 'yellow' : s === 'info' ? 'blue' : 'gray';

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader title="Filters" />
        <div className="p-4 flex flex-wrap items-end gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Event Type</label>
            <select value={filterType} onChange={e => setFilterType(e.target.value)} className="px-3 py-2 border rounded-lg text-sm">
              <option value="">All</option>
              {eventTypes.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">From</label>
            <input type="datetime-local" value={filterFrom} onChange={e => setFilterFrom(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">To</label>
            <input type="datetime-local" value={filterTo} onChange={e => setFilterTo(e.target.value)} className="px-3 py-2 border rounded-lg text-sm" />
          </div>
          <button onClick={load} disabled={busy} className="px-4 py-2 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50">
            {busy ? <Spinner /> : 'Apply Filters'}
          </button>
        </div>
      </Card>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-left">
                <th className="px-6 py-3 font-medium">Severity</th>
                <th className="px-6 py-3 font-medium">Event</th>
                <th className="px-6 py-3 font-medium">Admin</th>
                <th className="px-6 py-3 font-medium">IP</th>
                <th className="px-6 py-3 font-medium">Time</th>
                <th className="px-6 py-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-400">No audit logs found.</td></tr>
              ) : logs.map(l => (
                <tr key={l.id} className="hover:bg-gray-50">
                  <td className="px-6 py-3"><Badge color={severityColor(l.severity)}>{l.severity}</Badge></td>
                  <td className="px-6 py-3 text-xs font-medium text-gray-900">{l.event_type?.replace(/_/g, ' ')}</td>
                  <td className="px-6 py-3 text-xs">{l.admin_id || 'system'}</td>
                  <td className="px-6 py-3 font-mono text-xs">{l.ip || '—'}</td>
                  <td className="px-6 py-3 text-xs">{l.timestamp ? new Date(l.timestamp).toLocaleString() : l.created_at ? new Date(l.created_at).toLocaleString() : '—'}</td>
                  <td className="px-6 py-3 text-xs text-gray-600 max-w-xs truncate">{l.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {msg && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{msg}</p>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  TAB 7 – Encryption
// ════════════════════════════════════════════════════════════════

function EncryptionTab() {
  const [keyName, setKeyName] = useState('default');
  const [plaintext, setPlaintext] = useState('');
  const [ciphertext, setCiphertext] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState('encrypt'); // 'encrypt' | 'decrypt'
  const [msg, setMsg] = useState('');

  const handleSubmit = async () => {
    setBusy(true); setMsg(''); setResult(null);
    try {
      const endpoint = mode === 'encrypt' ? '/api/security/encrypt' : '/api/security/decrypt';
      const body = { key_name: keyName, [mode === 'encrypt' ? 'plaintext' : 'ciphertext']: mode === 'encrypt' ? plaintext : ciphertext };
      const data = await api(endpoint, { method: 'POST', body: JSON.stringify(body) });
      setResult(data);
      if (mode === 'encrypt') setCiphertext(data.ciphertext || data.encrypted || '');
      else setPlaintext(data.plaintext || data.decrypted || '');
    } catch (e) { setMsg(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <Card>
        <CardHeader title="Encryption Utility" subtitle="Encrypt or decrypt data using your key store" />
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Key Name</label>
            <input type="text" value={keyName} onChange={e => setKeyName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" placeholder="default" />
          </div>

          <div className="flex gap-2">
            <button onClick={() => { setMode('encrypt'); setResult(null); setMsg(''); }} className={`px-4 py-2 rounded-lg text-sm ${mode === 'encrypt' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'}`}>Encrypt</button>
            <button onClick={() => { setMode('decrypt'); setResult(null); setMsg(''); }} className={`px-4 py-2 rounded-lg text-sm ${mode === 'decrypt' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700'}`}>Decrypt</button>
          </div>

          {mode === 'encrypt' ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Plaintext</label>
              <textarea value={plaintext} onChange={e => setPlaintext(e.target.value)} rows={3} className="w-full px-3 py-2 border rounded-lg font-mono text-sm" placeholder="Enter text to encrypt..." />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ciphertext</label>
              <textarea value={ciphertext} onChange={e => setCiphertext(e.target.value)} rows={3} className="w-full px-3 py-2 border rounded-lg font-mono text-sm" placeholder="Enter ciphertext to decrypt..." />
            </div>
          )}

          <button onClick={handleSubmit} disabled={busy} className="px-5 py-2.5 bg-gray-900 text-white rounded-lg text-sm hover:bg-gray-800 disabled:opacity-50">
            {busy ? <Spinner /> : mode === 'encrypt' ? 'Encrypt' : 'Decrypt'}
          </button>
        </div>
      </Card>

      {result && (
        <Card>
          <CardHeader title="Result" action={
            <button onClick={() => { navigator.clipboard.writeText(mode === 'encrypt' ? result.ciphertext || result.encrypted : result.plaintext || result.decrypted); }} className="text-sm text-gray-600 hover:text-gray-900">Copy</button>
          } />
          <div className="p-6">
            <pre className="bg-gray-50 p-4 rounded-lg text-sm font-mono text-gray-800 whitespace-pre-wrap break-all">
              {mode === 'encrypt' ? result.ciphertext || result.encrypted : result.plaintext || result.decrypted}
            </pre>
          </div>
        </Card>
      )}

      {msg && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{msg}</p>}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ════════════════════════════════════════════════════════════════

export default function SecurityDashboard() {
  const [tab, setTab] = useState('overview');
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({ score: 0, activeSessions: 0, blockedIps: 0, failedLogins: 0, twoFactorEnabled: false });

  useEffect(() => {
    // Load overview data in parallel
    Promise.all([
      api('/api/security/audit-log').catch(() => []),
      api('/api/security/ip-blocks').catch(() => []),
      api('/api/auth/sessions').catch(() => []),
      api('/api/auth/2fa/status').catch(() => ({ enabled: false })),
    ]).then(([evts, ips, sess, twofa]) => {
      setEvents(Array.isArray(evts) ? evts : []);
      const failed = (evts || []).filter(e => e.event_type === 'login_failed' && new Date(e.created_at).toDateString() === new Date().toDateString()).length;
      setStats({
        score: Math.max(0, 100 - ((ips?.length || 0) * 5 + failed * 2 + (!twofa?.enabled ? 15 : 0))),
        activeSessions: sess?.length || 0,
        blockedIps: ips?.length || 0,
        failedLogins: failed,
        twoFactorEnabled: !!twofa?.enabled,
      });
    }).catch(() => {});
  }, []);

  const tabs = [
    { key: 'overview', icon: '📊', label: 'Overview' },
    { key: 'twofactor', icon: '🔐', label: '2FA' },
    { key: 'sessions', icon: '🖥️', label: 'Sessions' },
    { key: 'ipblocks', icon: '🚫', label: 'IP Blocks' },
    { key: 'password', icon: '🔑', label: 'Password' },
    { key: 'audit', icon: '📋', label: 'Audit Log' },
    { key: 'encryption', icon: '🔒', label: 'Encryption' },
  ];

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200">
        <div className="flex flex-wrap gap-1">
          {tabs.map(t => (
            <TabButton key={t.key} active={tab === t.key} onClick={() => setTab(t.key)} icon={t.icon} label={t.label} />
          ))}
        </div>
      </div>
      {tab === 'overview' && <OverviewTab events={events} stats={stats} />}
      {tab === 'twofactor' && <TwoFactorTab />}
      {tab === 'sessions' && <SessionsTab />}
      {tab === 'ipblocks' && <IpBlocksTab />}
      {tab === 'password' && <PasswordPolicyTab />}
      {tab === 'audit' && <AuditLogTab />}
      {tab === 'encryption' && <EncryptionTab />}
    </div>
  );
}
