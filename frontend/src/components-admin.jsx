// ============================================================
//  BOOKME – Admin Dashboard Components
//  components-admin.jsx
//  Complete React component library for platform administration
// ============================================================

import React, { useState, useEffect, useCallback, useMemo } from 'react';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

// ── Shared hooks ──────────────────────────────────────────────

function useAuth() {
  const ctx = React.useContext ? React.useContext(React.createContext(null)) : null;
  return ctx || { admin: null, token: localStorage.getItem('bookme_token') };
}

function api(path, opts = {}) {
  const token = localStorage.getItem('bookme_token');
  const base = API;
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {})
  };
  return fetch(`${base}${path}`, { ...opts, headers }).then(r => {
    if (r.status === 401) {
      localStorage.removeItem('bookme_token');
      localStorage.removeItem('bookme_admin');
      window.location.href = '/login';
    }
    return r;
  }).then(r => {
    if (r.status === 204) return null;
    if (r.headers.get('content-type')?.includes('application/json')) return r.json();
    return r.text().then(t => ({ raw: t }));
  });
}

function apiWithCsrf(path, opts = {}) {
  const token = localStorage.getItem('bookme_token');
  const csrfToken = localStorage.getItem('bookme_csrf');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    ...(opts.headers || {})
  };
  return fetch(`${API}${path}`, { ...opts, headers });
}

// ── SVG icon helpers ──────────────────────────────────────────

function Icon({ name, size = 20, color = 'currentColor' }) {
  const paths = {
    shield: 'M12 2L3 7v5c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z',
    key: 'M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.78 7.78 5.5 5.5 0 0 1 7.78-7.78zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4',
    database: 'M12 2C6.48 2 2 3.79 2 6v12c0 2.21 4.48 4 10 4s10-1.79 10-4V6c0-2.21-4.48-4-10-4zm0 2c4.42 0 8 1.34 8 3s-3.58 3-8 3-8-1.34-8-3 3.58-3 8-3zm8 7c0 1.66-3.58 3-8 3s-8-1.34-8-3',
    chart: 'M3 13h4v8H3zm7-8v8h4V5zm7 4h4v4h-4z',
    clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16zm1-13h3v6h-3z',
    download: 'M19 9h-4V3H9v6H5l7 7 7-7zm-8 2V5h2v6h1.17L12 13.17 9.83 11H11zm-4 0h2v6H7v-6z',
    trash: 'M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
    settings: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.58 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z',
    search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z',
    check: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
    close: 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    warning: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-2h2v2z',
    refresh: 'M17.65 6.35A7.95 7.95 0 0 0 12 4a8 8 0 0 0-8 8h2a6 6 0 0 1 12-4.31V14h2V6.35zM21 14v6h-6v-2h4c1.1 0 2-.9 2-2s-.9-2-2-2h-4V8h6v6z',
    eye: 'M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zm0 12.5a5.5 5.5 0 1 1 0-11 5.5 5.5 0 0 1 0 11zm0-8a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d={paths[name] || ''} />
    </svg>
  );
}

// ── Shared UI primitives ──────────────────────────────────────

function Card({ children, className = '', style }) {
  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`} style={style}>
      {children}
    </div>
  );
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

function CardBody({ children, className = '' }) {
  return <div className={`p-6 ${className}`}>{children}</div>;
}

function Badge({ children, color = 'gray' }) {
  const colors = {
    green: 'bg-green-100 text-green-800',
    red: 'bg-red-100 text-red-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    blue: 'bg-blue-100 text-blue-800',
    gray: 'bg-gray-100 text-gray-800',
    purple: 'bg-purple-100 text-purple-800',
    orange: 'bg-orange-100 text-orange-800'
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[color] || colors.gray}`}>
      {children}
    </span>
  );
}

function Button({ children, onClick, variant = 'primary', size = 'md', disabled, title, className = '' }) {
  const variants = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100',
    outline: 'border border-gray-300 text-gray-700 hover:bg-gray-50'
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${variants[variant]} ${sizes[size]} rounded-lg font-medium transition-colors disabled:cursor-not-allowed ${className}`}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <div
        className={`relative w-10 h-5 rounded-full transition-colors ${checked ? 'bg-indigo-600' : 'bg-gray-300'}`}
        onClick={() => onChange(!checked)}
      >
        <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </div>
      {label && <span className="text-sm text-gray-700">{label}</span>}
    </label>
  );
}

function TabNav({ tabs, active, onChange }) {
  return (
    <div className="border-b border-gray-200">
      <nav className="flex gap-1 -mb-px overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
              active === tab.key
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function Modal({ open, onClose, title, children, maxWidth = 'md' }) {
  if (!open) return null;
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className={`relative bg-white rounded-xl shadow-2xl ${widths[maxWidth]} w-full max-h-[90vh] overflow-hidden flex flex-col`}
        onClick={e => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between flex-shrink-0">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full">
            <Icon name="close" size={20} />
          </button>
        </div>
        <div className="overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

function Table({ columns, rows, empty = 'No data' }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50">
            {columns.map(col => (
              <th key={col.key} className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.length === 0 ? (
            <tr><td colSpan={columns.length} className="px-4 py-8 text-center text-gray-400">{empty}</td></tr>
          ) : rows.map((row, i) => (
            <tr key={i} className="hover:bg-gray-50 transition-colors">
              {columns.map(col => (
                <td key={col.key} className="px-4 py-3">
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Input({ label, value, onChange, placeholder, type = 'text', error, required, className = '' }) {
  return (
    <div className={`${className}`}>
      {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}{required && <span className="text-red-500 ml-1">*</span>}</label>}
      <input
        type={type}
        value={value || ''}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${error ? 'border-red-500' : 'border-gray-300'}`}
      />
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function Select({ label, value, onChange, options, placeholder }) {
  return (
    <div>
      {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
      <select
        value={value || ''}
        onChange={onChange}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

function TextArea({ label, value, onChange, rows = 4 }) {
  return (
    <div>
      {label && <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>}
      <textarea
        value={value || ''}
        onChange={onChange}
        rows={rows}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />
    </div>
  );
}

function Spinner({ size = 24 }) {
  return (
    <div className="flex justify-center">
      <svg className="animate-spin text-indigo-600" width={size} height={size} viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  );
}

function EmptyState({ icon, title, description }) {
  return (
    <div className="text-center py-12">
      {icon && <div className="text-gray-300 mb-3">{icon}</div>}
      <h4 className="text-sm font-medium text-gray-600">{title}</h4>
      {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
    </div>
  );
}

// ============================================================
//  1. AdminDashboard – Main overview
// ============================================================

function StatCard({ title, value, unit, change, changeLabel, icon, color = 'indigo' }) {
  const colors = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
    yellow: 'bg-yellow-50 text-yellow-600',
    blue: 'bg-blue-50 text-blue-600'
  };
  return (
    <Card>
      <CardBody>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-500 font-medium">{title}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {typeof value === 'number' ? value.toLocaleString() : value}
              {unit && <span className="text-sm text-gray-500 ml-1">{unit}</span>}
            </p>
            {change !== undefined && (
              <p className={`text-xs mt-1 ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {change >= 0 ? '+' : ''}{change} {changeLabel || ''}
              </p>
            )}
          </div>
          {icon && (
            <div className={`p-3 rounded-lg ${colors[color] || colors.indigo}`}>
              <Icon name={icon} size={24} />
            </div>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

function AdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [auditLog, setAuditLog] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api('/admin/metrics/overview'),
      api('/admin/security/audit-log?limit=10')
    ]).then(([m, a]) => {
      setMetrics(m);
      setAuditLog(a.rows || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      {/* Metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Pages" value={metrics?.pages || 0} icon="chart" color="indigo" />
        <StatCard title="Bookings" value={metrics?.bookings || 0} icon="clock" color="green" />
        <StatCard title="Cache Hit Rate" value={metrics?.cache?.entries || 0} unit="entries" icon="database" color="blue" />
        <StatCard title="Uptime" value={Math.floor((metrics?.uptime || 0) / 3600)} unit="hrs" icon="refresh" color="yellow" />
      </div>

      {/* Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Recent Activity" subtitle="Latest 10 actions" action={
            <Button size="sm" variant="ghost" onClick={() => api('/admin/security/audit-log?limit=50').then(d => setAuditLog(d.rows))}>
              View All
            </Button>
          } />
          <CardBody className="p-0">
            <Table
              columns={[
                { key: 'action', label: 'Action' },
                { key: 'entity_type', label: 'Type' },
                { key: 'created_at', label: 'Time', render: v => new Date(v).toLocaleString() }
              ]}
              rows={auditLog}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="System Health" />
          <CardBody>
            {metrics && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Memory Usage</span>
                  <span className="text-sm font-medium">{metrics.memory?.heapUsed}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-indigo-600 h-2 rounded-full transition-all"
                    style={{ width: `${Math.min(100, (parseFloat(metrics.memory?.heapUsed) / (parseFloat(metrics.memory?.heapTotal) || 1)) * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Database Size</span>
                  <span className="text-sm font-medium">{metrics.database?.size_mb}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Error Rate</span>
                  <span className={`text-sm font-medium ${metrics.requests?.errorRate > 5 ? 'text-red-600' : 'text-green-600'}`}>
                    {metrics.requests?.errorRate}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">WebSocket Connections</span>
                  <span className="text-sm font-medium">{metrics.websocket?.connections}</span>
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

// ============================================================
//  2. SecurityCenter – Security management
// ============================================================

function SecurityCenter() {
  const [tfa, setTfa] = useState(null);
  const [failedLogins, setFailedLogins] = useState([]);
  const [blacklist, setBlacklist] = useState([]);
  const [setupResult, setSetupResult] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [newBlock, setNewBlock] = useState({ ip_address: '', reason: '', expires_at: '' });

  useEffect(() => {
    if (activeTab === 'overview') {
      Promise.all([
        api('/admin/security/2fa/status'),
        api('/admin/security/failed-logins?limit=20'),
        api('/admin/security/blacklist')
      ]).then(([t, f, b]) => {
        setTfa(t);
        setFailedLogins(f || []);
        setBlacklist(b || []);
      });
    }
  }, [activeTab]);

  const setup2FA = async () => {
    try {
      const res = await api('/api/auth/2fa/setup', { method: 'POST' });
      setSetupResult(res);
    } catch (e) {
      alert('Failed to setup 2FA: ' + e.error);
    }
  };

  const verify2FA = async () => {
    const token = prompt('Enter 6-digit code from authenticator app:');
    if (!token) return;
    try {
      await api('/api/auth/2fa/verify', { method: 'POST', body: JSON.stringify({ token }) });
      setTfa({ enabled: true });
      setSetupResult(null);
      alert('2FA verified successfully');
    } catch (e) {
      alert('Invalid code: ' + e.error);
    }
  };

  const disable2FA = async () => {
    if (!confirm('Are you sure you want to disable 2FA?')) return;
    try {
      await api('/api/auth/2fa/disable', { method: 'POST' });
      setTfa({ enabled: false });
      alert('2FA disabled');
    } catch (e) {
      alert('Failed: ' + e.error);
    }
  };

  const addToBlacklist = async () => {
    if (!newBlock.ip_address) return;
    try {
      await api('/api/admin/security/blacklist', { method: 'POST', body: JSON.stringify(newBlock) });
      setBlacklist(prev => [{ ...newBlock, id: Date.now().toString() }, ...prev]);
      setNewBlock({ ip_address: '', reason: '', expires_at: '' });
    } catch (e) {
      alert('Failed: ' + e.error);
    }
  };

  const removeFromBlacklist = async (id) => {
    try {
      await api(`/api/admin/security/blacklist/${id}`, { method: 'DELETE' });
      setBlacklist(prev => prev.filter(b => b.id !== id));
    } catch (e) {
      alert('Failed: ' + e.error);
    }
  };

  const tabs = [
    { key: 'overview', label: 'Overview' },
    { key: '2fa', label: 'Two-Factor Auth' },
    { key: 'blacklist', label: 'IP Blacklist' },
    { key: 'logins', label: 'Failed Logins' }
  ];

  return (
    <div className="space-y-6">
      <TabNav tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card><CardBody>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900">{blacklist.length}</div>
              <p className="text-sm text-gray-500 mt-1">IPs Blacklisted</p>
            </div>
          </CardBody></Card>
          <Card><CardBody>
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-900">{failedLogins.length}</div>
              <p className="text-sm text-gray-500 mt-1">Failed Attempts</p>
            </div>
          </CardBody></Card>
          <Card><CardBody>
            <div className="text-center">
              <Badge color={tfa?.enabled ? 'green' : 'yellow'}>
                {tfa?.enabled ? '2FA Enabled' : '2FA Disabled'}
              </Badge>
              <p className="text-sm text-gray-500 mt-2">Authentication Status</p>
            </div>
          </CardBody></Card>
        </div>
      )}

      {activeTab === '2fa' && (
        <Card>
          <CardHeader title="Two-Factor Authentication" subtitle="TOTP-based 2FA for admin accounts" />
          <CardBody>
            {setupResult ? (
              <div className="text-center space-y-4">
                <p className="text-sm text-gray-600">Scan this QR code with your authenticator app:</p>
                {setupResult.qrDataUrl && (
                  <img src={setupResult.qrDataUrl} alt="2FA QR Code" className="mx-auto border rounded-lg" width={200} height={200} />
                )}
                <p className="text-xs text-gray-500 font-mono break-all">{setupResult.otpauth}</p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-800 font-medium">Backup Codes (save these!):</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {setupResult.backupCodes?.map((c, i) => (
                      <code key={i} className="bg-yellow-100 px-2 py-1 rounded text-xs font-mono">{c}</code>
                    ))}
                  </div>
                </div>
                <Button onClick={verify2FA}>Verify & Enable 2FA</Button>
                <Button variant="ghost" onClick={() => setSetupResult(null)}>Cancel</Button>
              </div>
            ) : tfa?.enabled ? (
              <div className="text-center space-y-4">
                <div className="text-green-600">
                  <Icon name="check" size={48} />
                </div>
                <p className="text-sm text-gray-600">Two-factor authentication is enabled for your account.</p>
                <p className="text-xs text-gray-500">Last used: {tfa.last_used_at ? new Date(tfa.last_used_at).toLocaleString() : 'Never'}</p>
                <Button variant="danger" onClick={disable2FA}>Disable 2FA</Button>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <div className="text-gray-400">
                  <Icon name="shield" size={48} />
                </div>
                <p className="text-sm text-gray-600">Two-factor authentication is not enabled. Enable it for extra account security.</p>
                <Button onClick={setup2FA}>Enable 2FA</Button>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {activeTab === 'blacklist' && (
        <Card>
          <CardHeader title="IP Blacklist" subtitle="Block suspicious IP addresses" />
          <CardBody>
            <div className="flex gap-2 mb-4 flex-wrap">
              <Input label="IP Address" value={newBlock.ip_address} onChange={e => setNewBlock({ ...newBlock, ip_address: e.target.value })}
                placeholder="192.168.1.1" className="flex-1 min-w-[200px]" />
              <Input label="Reason" value={newBlock.reason} onChange={e => setNewBlock({ ...newBlock, reason: e.target.value })}
                placeholder="Suspicious activity" className="flex-1 min-w-[200px]" />
              <Input label="Expires (optional)" value={newBlock.expires_at} onChange={e => setNewBlock({ ...newBlock, expires_at: e.target.value })}
                placeholder="2026-01-01T00:00:00Z" type="datetime-local" className="w-48" />
              <div className="flex items-end"><Button onClick={addToBlacklist}><Icon name="plus" size={16} /> Block</Button></div>
            </div>
            <Table
              columns={[
                { key: 'ip_address', label: 'IP Address' },
                { key: 'reason', label: 'Reason' },
                { key: 'expires_at', label: 'Expires', render: v => v || 'Never' },
                { key: 'created_at', label: 'Created', render: v => new Date(v).toLocaleString() },
                {
                  key: 'actions', label: '', render: (_, row) => (
                    <Button size="sm" variant="danger" onClick={() => removeFromBlacklist(row.id)} title="Remove">
                      <Icon name="close" size={14} />
                    </Button>
                  )
                }
              ]}
              rows={blacklist}
            />
          </CardBody>
        </Card>
      )}

      {activeTab === 'logins' && (
        <Card>
          <CardHeader title="Failed Login Attempts" subtitle="Recent failed login attempts" />
          <CardBody className="p-0">
            <Table
              columns={[
                { key: 'ip_address', label: 'IP Address' },
                { key: 'email', label: 'Email' },
                { key: 'user_agent', label: 'User Agent', render: v => v?.substring(0, 50) + '...' || '-' },
                { key: 'attempted_at', label: 'Time', render: v => new Date(v).toLocaleString() }
              ]}
              rows={failedLogins}
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}

// ============================================================
//  3. APIManager – API key management
// ============================================================

function APIManager() {
  const [keys, setKeys] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newKey, setNewKey] = useState({ name: '', page_id: '', permissions: ['pages:read'], expires_at: '', rate_limit_per_hour: 1000 });
  const [createdKey, setCreatedKey] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [testKey, setTestKey] = useState({ key: '', endpoint: '/api/pages' });

  useEffect(() => {
    api('/admin/api-keys').then(d => setKeys(d || []));
  }, []);

  const createKey = async () => {
    try {
      const res = await api('/admin/api-keys', { method: 'POST', body: JSON.stringify(newKey) });
      setCreatedKey(res);
      api('/admin/api-keys').then(d => setKeys(d || []));
      setNewKey({ name: '', page_id: '', permissions: ['pages:read'], expires_at: '', rate_limit_per_hour: 1000 });
    } catch (e) {
      alert('Failed: ' + e.error);
    }
  };

  const revokeKey = async (id) => {
    try {
      await api(`/admin/api-keys/${id}`, { method: 'PUT', body: JSON.stringify({ active: false }) });
      setKeys(prev => prev.map(k => k.id === id ? { ...k, active: 0 } : k));
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const deleteKey = async (id) => {
    if (!confirm('Permanently delete this API key?')) return;
    try {
      await api(`/admin/api-keys/${id}`, { method: 'DELETE' });
      setKeys(prev => prev.filter(k => k.id !== id));
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const testEndpoint = async () => {
    setTestResult(null);
    try {
      const res = await fetch(`${API}${testKey.endpoint}`, {
        headers: { 'X-API-Key': testKey.key }
      });
      const data = await res.json().catch(() => ({}));
      setTestResult({ status: res.status, data });
    } catch (e) {
      setTestResult({ error: e.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">API Keys</h2>
        <Button onClick={() => setShowCreate(true)}><Icon name="plus" size={16} /> New Key</Button>
      </div>

      {/* Create Modal */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setCreatedKey(null); }} title="Create API Key" maxWidth="lg">
        {createdKey ? (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-sm font-medium text-green-800">API Key Created!</p>
              <p className="text-xs text-green-600 mt-1">Copy this key now. You will not be able to see it again.</p>
              <code className="block mt-2 p-2 bg-green-100 rounded text-xs break-all font-mono">{createdKey.fullKey}</code>
            </div>
            <div className="text-xs text-gray-500 space-y-1">
              <p><strong>Prefix:</strong> {createdKey.prefix}</p>
              <p><strong>Permissions:</strong> {JSON.stringify(createdKey.permissions)}</p>
              <p><strong>Rate Limit:</strong> {createdKey.rate_limit_per_hour}/hour</p>
            </div>
            <Button onClick={() => setShowCreate(false)}>Done</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <Input label="Name" value={newKey.name} onChange={e => setNewKey({ ...newKey, name: e.target.value })} placeholder="Production API Key" required />
            <Input label="Page ID (optional)" value={newKey.page_id} onChange={e => setNewKey({ ...newKey, page_id: e.target.value })} placeholder="Leave blank for global" />
            <Input label="Permissions (comma-separated)" value={newKey.permissions.join(',')} onChange={e => setNewKey({ ...newKey, permissions: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })} placeholder="pages:read, bookings:write" />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Expires (optional)" value={newKey.expires_at} onChange={e => setNewKey({ ...newKey, expires_at: e.target.value })} type="datetime-local" />
              <Input label="Rate Limit (per hour)" type="number" value={newKey.rate_limit_per_hour} onChange={e => setNewKey({ ...newKey, rate_limit_per_hour: parseInt(e.target.value) || 1000 })} />
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button onClick={createKey} disabled={!newKey.name}>Create Key</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Test Endpoint */}
      <Card>
        <CardHeader title="Test Endpoint" subtitle="Verify an API key works" />
        <CardBody>
          <div className="flex gap-2 flex-wrap">
            <Input label="API Key" value={testKey.key} onChange={e => setTestKey({ ...testKey, key: e.target.value })}
              placeholder="bk_xxxxx_xxxxx" className="flex-1 min-w-[300px]" />
            <Input label="Endpoint" value={testKey.endpoint} onChange={e => setTestKey({ ...testKey, endpoint: e.target.value })}
              className="flex-1 min-w-[200px]" />
            <div className="flex items-end"><Button onClick={testEndpoint}>Test</Button></div>
          </div>
          {testResult && (
            <div className="mt-3 p-3 rounded-lg bg-gray-50">
              <p className="text-xs font-medium">Status: {testResult.error ? 'Error' : testResult.status}</p>
              <pre className="text-xs text-gray-600 mt-1 overflow-auto max-h-40">{testResult.error || JSON.stringify(testResult.data, null, 2)}</pre>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Keys Table */}
      <Card>
        <CardBody className="p-0">
          <Table
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'prefix', label: 'Prefix', render: v => <code className="text-xs bg-gray-100 px-2 py-1 rounded">{v}</code> },
              { key: 'permissions', label: 'Permissions', render: v => v?.join(', ') || '-' },
              { key: 'rate_limit_per_hour', label: 'Rate Limit', render: v => `${v}/hr` },
              { key: 'last_used_at', label: 'Last Used', render: v => v ? new Date(v).toLocaleString() : 'Never' },
              { key: 'active', label: 'Status', render: v => <Badge color={v ? 'green' : 'red'}>{v ? 'Active' : 'Revoked'}</Badge> },
              {
                key: 'actions', label: '', render: (_, row) => (
                  <div className="flex gap-1">
                    {row.active && <Button size="sm" variant="danger" onClick={() => revokeKey(row.id)} title="Revoke">Revoke</Button>}
                    {!row.active && <Button size="sm" variant="ghost" onClick={() => deleteKey(row.id)} title="Delete"><Icon name="trash" size={14} /></Button>}
                  </div>
                )
              }
            ]}
            rows={keys}
            empty="No API keys created yet"
          />
        </CardBody>
      </Card>
    </div>
  );
}

// ============================================================
//  4. BackupManager – Backup management
// ============================================================

function BackupManager() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/admin/backups').then(d => { setBackups(d || []); setLoading(false); });
  }, []);

  const createBackup = async (type) => {
    try {
      await api('/admin/backups/create', { method: 'POST', body: JSON.stringify({ type }) });
      setTimeout(() => api('/admin/backups').then(d => setBackups(d || [])), 2000);
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const downloadBackup = async (id) => {
    try {
      const res = await fetch(`${API}/admin/backups/${id}/download`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('bookme_token')}` }
      });
      if (!res.ok) { alert(res.status === 404 ? 'Backup file not found' : 'Backup not ready'); return; }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup-${id}.db`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) { alert('Download failed'); }
  };

  const deleteBackup = async (id) => {
    if (!confirm('Delete this backup permanently?')) return;
    try {
      await api(`/admin/backups/${id}`, { method: 'DELETE' });
      setBackups(prev => prev.filter(b => b.id !== id));
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Backups</h2>
        <div className="flex gap-2">
          <Button onClick={() => createBackup('full')} size="sm"><Icon name="download" size={16} /> Full Backup</Button>
          <Button onClick={() => createBackup('config')} size="sm" variant="secondary">Config Backup</Button>
        </div>
      </div>

      {loading ? <Spinner /> : (
        <Card>
          <CardBody className="p-0">
            <Table
              columns={[
                { key: 'type', label: 'Type', render: v => <Badge color={v === 'full' ? 'blue' : v === 'config' ? 'green' : 'yellow'}>{v}</Badge> },
                { key: 'size_bytes', label: 'Size', render: v => formatSize(v) },
                { key: 'status', label: 'Status', render: v => {
                  const c = { completed: 'green', pending: 'yellow', failed: 'red' };
                  return <Badge color={c[v] || 'gray'}>{v}</Badge>;
                }},
                { key: 'created_at', label: 'Created', render: v => new Date(v).toLocaleString() },
                {
                  key: 'actions', label: '', render: (_, row) => (
                    <div className="flex gap-1">
                      {row.status === 'completed' && (
                        <Button size="sm" variant="secondary" onClick={() => downloadBackup(row.id)} title="Download">
                          <Icon name="download" size={14} />
                        </Button>
                      )}
                      <Button size="sm" variant="danger" onClick={() => deleteBackup(row.id)} title="Delete">
                        <Icon name="trash" size={14} />
                      </Button>
                    </div>
                  )
                }
              ]}
              rows={backups}
              empty="No backups yet. Create one to get started."
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}

// ============================================================
//  5. ScheduledTasksPanel – Cron task manager
// ============================================================

function ScheduledTasksPanel() {
  const [tasks, setTasks] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newTask, setNewTask] = useState({ name: '', task_type: 'backup', cron_expression: '0 2 * * *', payload: {} });

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = () => api('/admin/scheduled-tasks').then(d => setTasks(d || []));
  const createTask = async () => {
    try {
      await api('/admin/scheduled-tasks', { method: 'POST', body: JSON.stringify(newTask) });
      setShowCreate(false);
      setNewTask({ name: '', task_type: 'backup', cron_expression: '0 2 * * *', payload: {} });
      loadTasks();
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const toggleTask = async (id, active) => {
    try {
      await api(`/admin/scheduled-tasks/${id}`, { method: 'PUT', body: JSON.stringify({ active: !active }) });
      loadTasks();
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const runTask = async (id) => {
    try {
      await api(`/admin/scheduled-tasks/${id}/run`, { method: 'POST' });
      loadTasks();
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const deleteTask = async (id) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api(`/admin/scheduled-tasks/${id}`, { method: 'DELETE' });
      loadTasks();
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const statusColor = { success: 'green', failed: 'red', running: 'yellow', never: 'gray', pending: 'blue' };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Scheduled Tasks</h2>
        <Button onClick={() => setShowCreate(true)}><Icon name="plus" size={16} /> New Task</Button>
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create Scheduled Task" maxWidth="md">
        <div className="space-y-4">
          <Input label="Name" value={newTask.name} onChange={e => setNewTask({ ...newTask, name: e.target.value })} placeholder="Daily Backup" required />
          <Select label="Task Type" value={newTask.task_type} onChange={e => setNewTask({ ...newTask, task_type: e.target.value })}
            options={[
              { value: 'backup', label: 'Backup' },
              { value: 'cleanup', label: 'Cleanup' },
              { value: 'notification', label: 'Notification' },
              { value: 'custom', label: 'Custom' }
            ]} />
          <Input label="Cron Expression" value={newTask.cron_expression} onChange={e => setNewTask({ ...newTask, cron_expression: e.target.value })}
            placeholder="0 2 * * *" help="minute hour day month weekday" />
          <p className="text-xs text-gray-500">Examples: "0 2 * * *" (daily at 2am), "*/5 * * * *" (every 5 min), "0 0 * * 1" (weekly Monday)</p>
          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={createTask} disabled={!newTask.name}>Create</Button>
          </div>
        </div>
      </Modal>

      <Card>
        <CardBody className="p-0">
          <Table
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'task_type', label: 'Type', render: v => <Badge color="blue">{v}</Badge> },
              { key: 'cron_expression', label: 'Schedule', render: v => <code className="text-xs bg-gray-100 px-2 py-1 rounded">{v}</code> },
              { key: 'last_status', label: 'Last Status', render: v => <Badge color={statusColor[v] || 'gray'}>{v}</Badge> },
              { key: 'last_run_at', label: 'Last Run', render: v => v ? new Date(v).toLocaleString() : 'Never' },
              { key: 'active', label: 'Active', render: v => v ? 'Yes' : 'No' },
              {
                key: 'actions', label: '', render: (_, row) => (
                  <div className="flex gap-1">
                    <Toggle checked={row.active} onChange={() => toggleTask(row.id, row.active)} />
                    <Button size="sm" variant="secondary" onClick={() => runTask(row.id)} title="Run Now">
                      <Icon name="refresh" size={14} />
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => deleteTask(row.id)} title="Delete">
                      <Icon name="trash" size={14} />
                    </Button>
                  </div>
                )
              }
            ]}
            rows={tasks}
            empty="No scheduled tasks"
          />
        </CardBody>
      </Card>
    </div>
  );
}

// ============================================================
//  6. PerformanceMetricsPage – Performance dashboard
// ============================================================

function PerformanceMetricsPage() {
  const [overview, setOverview] = useState(null);
  const [responseTimes, setResponseTimes] = useState([]);
  const [chartData, setChartData] = useState({ labels: [], datasets: [] });
  const [timeRange, setTimeRange] = useState('24');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api(`/admin/metrics/overview`),
      api(`/admin/metrics?metric_name=http_response_time&hours=${timeRange}`)
    ]).then(([ov, rt]) => {
      setOverview(ov);
      setResponseTimes(rt || []);
      buildChartData(rt || [], timeRange);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [timeRange]);

  const buildChartData = (data, hours) => {
    const labels = [];
    const values = [];
    const now = new Date();
    const buckets = {};
    const bucketSize = Math.max(1, Math.floor(parseInt(hours) / 24));

    data.forEach(d => {
      const t = new Date(d.created_at);
      const bucket = new Date(t);
      bucket.setMinutes(Math.floor(t.getMinutes() / bucketSize) * bucketSize);
      const key = bucket.toISOString();
      if (!buckets[key]) buckets[key] = [];
      buckets[key].push(d.value);
    });

    Object.keys(buckets).sort().forEach(key => {
      const vals = buckets[key];
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      labels.push(new Date(key).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      values.push(Math.round(avg * 100) / 100);
    });

    setChartData({ labels, values });
  };

  if (loading) return <div className="p-8"><Spinner size={32} /></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Performance Metrics</h2>
        <Select value={timeRange} onChange={e => setTimeRange(e.target.value)}
          options={[
            { value: '1', label: 'Last Hour' },
            { value: '6', label: 'Last 6 Hours' },
            { value: '24', label: 'Last 24 Hours' },
            { value: '168', label: 'Last 7 Days' }
          ]} className="w-40" />
      </div>

      {/* Overview cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardBody>
          <p className="text-sm text-gray-500">Heap Used</p>
          <p className="text-xl font-bold">{overview?.memory?.heapUsed}</p>
        </CardBody></Card>
        <Card><CardBody>
          <p className="text-sm text-gray-500">DB Size</p>
          <p className="text-xl font-bold">{overview?.database?.size_mb}</p>
        </CardBody></Card>
        <Card><CardBody>
          <p className="text-sm text-gray-500">Error Rate</p>
          <p className="text-xl font-bold text-green-600">{overview?.requests?.errorRate}</p>
        </CardBody></Card>
        <Card><CardBody>
          <p className="text-sm text-gray-500">WS Connections</p>
          <p className="text-xl font-bold">{overview?.websocket?.connections}</p>
        </CardBody></Card>
      </div>

      {/* Response time chart */}
      <Card>
        <CardHeader title="API Response Times" subtitle={`Average response time over last ${timeRange} hours`} />
        <CardBody>
          {chartData.labels.length > 0 ? (
            <div className="h-64 flex items-end gap-1">
              {chartData.values.map((v, i) => {
                const max = Math.max(...chartData.values, 1);
                const height = (v / max) * 100;
                return (
                  <div key={i} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full bg-indigo-600 rounded-t hover:bg-indigo-700 transition-colors relative group" style={{ height: `${Math.max(4, height)}%` }}>
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap pointer-events-none">
                        {v}ms
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 rotate-45 origin-top-left whitespace-nowrap">{chartData.labels[i]}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-gray-400 text-center py-8">No response time data available yet. Data will appear as requests are made.</p>
          )}
        </CardBody>
      </Card>

      {/* Detailed metrics table */}
      <Card>
        <CardHeader title="Response Time Details" />
        <CardBody className="p-0">
          <Table
            columns={[
              { key: 'metric_name', label: 'Metric' },
              { key: 'value', label: 'Value', render: v => `${v} ms` },
              { key: 'created_at', label: 'Time', render: v => new Date(v).toLocaleString() }
            ]}
            rows={responseTimes.slice(0, 50)}
            empty="No metrics data"
          />
        </CardBody>
      </Card>
    </div>
  );
}

// ============================================================
//  7. SystemSettings – Tabbed settings page
// ============================================================

const SETTING_CATEGORIES = [
  { key: 'general', label: 'General', fields: ['site_name', 'site_url', 'max_upload_mb', 'auto_backup_enabled', 'auto_backup_retention_days'] },
  { key: 'email', label: 'Email', fields: ['smtp_host', 'smtp_port', 'smtp_user'] },
  { key: 'security', label: 'Security', fields: ['max_login_attempts', 'lockout_duration_minutes', 'jwt_expiry_hours', 'default_csp', 'default_xfo'] },
  { key: 'billing', label: 'Billing', fields: ['stripe_public_key'] },
  { key: 'integrations', label: 'Integrations', fields: [] }
];

function SystemSettings() {
  const [activeTab, setActiveTab] = useState('general');
  const [settings, setSettings] = useState({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api('/admin/settings').then(d => setSettings(d || {}));
  }, []);

  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      await api('/admin/settings', { method: 'PUT', body: JSON.stringify({ settings }) });
      setDirty(false);
      alert('Settings saved');
    } catch (e) {
      alert('Failed: ' + e.error);
    }
    setSaving(false);
  };

  const tabs = SETTING_CATEGORIES.map(c => ({ key: c.key, label: c.label }));

  const currentCategory = SETTING_CATEGORIES.find(c => c.key === activeTab);

  const renderField = (key) => {
    const val = settings[key];
    const isTextarea = typeof val === 'string' && val.length > 50;
    return (
      <div key={key} className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
        </label>
        {isTextarea ? (
          <textarea
            value={val || ''}
            onChange={e => updateSetting(key, e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        ) : (
          <input
            type={key === 'max_upload_mb' || key.includes('minutes') || key.includes('hours') || key.includes('attempts') ? 'number' : 'text'}
            value={val ?? ''}
            onChange={e => {
              const v = e.target.type === 'number' ? parseFloat(e.target.value) : e.target.value;
              updateSetting(key, v);
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">System Settings</h2>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => { api('/admin/settings').then(d => { setSettings(d); setDirty(false); }); }} disabled={!dirty}>
            Reset
          </Button>
          <Button onClick={saveSettings} disabled={!dirty || saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <Card>
        <TabNav tabs={tabs} active={activeTab} onChange={setActiveTab} />
        <CardBody>
          {currentCategory?.fields.length > 0 ? (
            currentCategory.fields.map(field => renderField(field))
          ) : (
            <p className="text-sm text-gray-400 text-center py-8">No configurable settings for this category.</p>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

// ============================================================
//  8. SEODashboard – SEO management
// ============================================================

function SEODashboard() {
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [schemaType, setSchemaType] = useState('Organization');
  const [schemaData, setSchemaData] = useState({ name: '', url: '', description: '' });
  const [activeTab, setActiveTab] = useState('pages');

  useEffect(() => {
    api('/api/pages').then(d => setPages(d || []));
  }, []);

  const loadPreview = async (pageId) => {
    const d = await api(`/admin/seo/preview?page_id=${pageId}`);
    setPreview(d);
  };

  const tabs = [
    { key: 'pages', label: 'Page SEO' },
    { key: 'schema', label: 'Schema Generator' },
    { key: 'tools', label: 'Tools' }
  ];

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold">SEO Dashboard</h2>

      <TabNav tabs={tabs} active={activeTab} onChange={setActiveTab} />

      {activeTab === 'pages' && (
        <Card>
          <CardHeader title="Pages" subtitle="Manage SEO settings for each page" />
          <CardBody className="p-0">
            <Table
              columns={[
                { key: 'title', label: 'Page Title' },
                { key: 'slug', label: 'Slug' },
                { key: 'is_published', label: 'Published', render: v => <Badge color={v ? 'green' : 'yellow'}>{v ? 'Yes' : 'Draft'}</Badge> },
                {
                  key: 'actions', label: '', render: (_, row) => (
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" onClick={() => { setSelectedPage(row.id); loadPreview(row.id); }}>
                        SEO
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { setSelectedPage(row.id); loadPreview(row.id); }}>
                        <Icon name="eye" size={14} />
                      </Button>
                    </div>
                  )
                }
              ]}
              rows={pages}
            />
          </CardBody>
        </Card>
      )}

      {/* SEO Preview Panel */}
      {preview && (
        <Card>
          <CardHeader title="SEO Preview" subtitle={`For: ${preview.url}`} />
          <CardBody>
            <div className="space-y-4">
              <div>
                <p className="text-xs text-gray-500 mb-1">Search Result Preview</p>
                <div className="bg-white border border-gray-200 rounded-lg p-4">
                  <p className="text-blue-600 text-lg hover:underline cursor-pointer">{preview.ogTitle || preview.title}</p>
                  <p className="text-green-700 text-sm">{preview.url}</p>
                  <p className="text-gray-600 text-sm mt-1">{preview.description}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Social Preview (Open Graph)</p>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  {preview.ogImage && <img src={preview.ogImage.startsWith('http') ? preview.ogImage : `${API}${preview.ogImage}`} alt="OG" className="w-full h-48 object-cover" />}
                  <div className="p-3 bg-gray-50">
                    <p className="text-sm font-medium text-gray-900">{preview.ogTitle || preview.title}</p>
                    <p className="text-xs text-gray-500">{preview.ogDescription || preview.description}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === 'schema' && (
        <Card>
          <CardHeader title="Schema.org JSON-LD Generator" subtitle="Generate structured data for search engines" />
          <CardBody>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <Select label="Schema Type" value={schemaType} onChange={e => setSchemaType(e.target.value)}
                  options={[
                    { value: 'Organization', label: 'Organization' },
                    { value: 'LocalBusiness', label: 'Local Business' },
                    { value: 'Service', label: 'Service' },
                    { value: 'Product', label: 'Product' },
                    { value: 'FAQPage', label: 'FAQ Page' },
                    { value: 'Article', label: 'Article' }
                  ]} />
                <Input label="Name" value={schemaData.name} onChange={e => setSchemaData({ ...schemaData, name: e.target.value })} placeholder="Business Name" />
                <Input label="URL" value={schemaData.url} onChange={e => setSchemaData({ ...schemaData, url: e.target.value })} placeholder="https://example.com" />
                <TextArea label="Description" value={schemaData.description} onChange={e => setSchemaData({ ...schemaData, description: e.target.value })} rows={3} />
                {schemaType === 'FAQPage' && (
                  <TextArea label="Questions (JSON)" value={schemaData.questions || ''} onChange={e => setSchemaData({ ...schemaData, questions: e.target.value })}
                    rows={4} placeholder='[{"question":"...", "answer":"..."}]' />
                )}
                {schemaType === 'Article' && (
                  <Input label="Author" value={schemaData.author} onChange={e => setSchemaData({ ...schemaData, author: e.target.value })} />
                )}
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-2">Generated JSON-LD</p>
                <pre className="bg-gray-900 text-green-400 p-4 rounded-lg text-xs overflow-auto max-h-80">
                  {JSON.stringify(
                    schemaType === 'FAQPage'
                      ? { '@context': 'https://schema.org', '@type': 'FAQPage',
                          mainEntity: JSON.parse(schemaData.questions || '[]').map(q => ({
                            '@type': 'Question', name: q.question,
                            acceptedAnswer: { '@type': 'Answer', text: q.answer }
                          }))
                        }
                      : { '@context': 'https://schema.org', '@type': schemaType, ...schemaData },
                    null, 2
                  )}
                </pre>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {activeTab === 'tools' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader title="Sitemap" />
            <CardBody>
              <p className="text-sm text-gray-600 mb-3">Your public sitemap is available at:</p>
              <code className="block p-3 bg-gray-100 rounded-lg text-sm break-all">{(process.env.SITE_URL || 'http://localhost:3001')}/sitemap.xml</code>
              <Button size="sm" variant="secondary" className="mt-3" onClick={() => window.open(`${API.replace('/api', '')}/sitemap.xml`, '_blank')}>
                Open Sitemap
              </Button>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Robots.txt" />
            <CardBody>
              <p className="text-sm text-gray-600 mb-3">Your robots.txt file:</p>
              <pre className="bg-gray-100 p-3 rounded-lg text-xs overflow-auto">
{`User-agent: *
Allow: /
Disallow: /api/
Disallow: /uploads/
Disallow: /admin/

Sitemap: ${process.env.SITE_URL || 'http://localhost:3001'}/sitemap.xml`}
              </pre>
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

// ============================================================
//  9. AuditLog – Read-only audit log with filters
// ============================================================

function AuditLog() {
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState({ action: '', entity_type: '', page_id: '', limit: 50, offset: 0 });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
    const d = await api(`/admin/security/audit-log?${params}`);
    setRows(d?.rows || []);
    setTotal(d?.total || 0);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const exportCSV = () => {
    const headers = ['ID', 'Action', 'Entity', 'Entity ID', 'User', 'IP', 'Time'];
    const csv = [
      headers.join(','),
      ...rows.map(r => [r.id, r.action, r.entity_type, r.entity_id, r.user_id, r.ip_address, r.created_at].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'audit-log.csv';
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Audit Log</h2>
        <Button variant="secondary" size="sm" onClick={exportCSV}><Icon name="download" size={14} /> Export CSV</Button>
      </div>

      <Card>
        <CardBody>
          <div className="flex gap-3 flex-wrap">
            <Select label="Action" value={filters.action} onChange={e => setFilters({ ...filters, action: e.target.value })}
              options={[
                { value: '', label: 'All Actions' },
                { value: 'create', label: 'Create' }, { value: 'update', label: 'Update' },
                { value: 'delete', label: 'Delete' }, { value: 'login', label: 'Login' },
                { value: 'logout', label: 'Logout' }, { value: 'export', label: 'Export' },
                { value: 'import', label: 'Import' }, { value: 'refund', label: 'Refund' }, { value: 'cancel', label: 'Cancel' }
              ]}
              className="w-40" />
            <Input label="Entity Type" value={filters.entity_type} onChange={e => setFilters({ ...filters, entity_type: e.target.value })}
              placeholder="pages, bookings..." className="w-40" />
            <Input label="Page ID" value={filters.page_id} onChange={e => setFilters({ ...filters, page_id: e.target.value })}
              className="w-40" />
            <div className="flex items-end"><Button onClick={load}><Icon name="search" size={14} /> Filter</Button></div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <div className="px-4 py-2 bg-gray-50 border-b border-gray-100 text-sm text-gray-600">
          {total} total records
        </div>
        <CardBody className="p-0">
          {loading ? <Spinner /> : (
            <Table
              columns={[
                { key: 'action', label: 'Action', render: v => <Badge color={v === 'delete' ? 'red' : v === 'create' ? 'green' : 'blue'}>{v}</Badge> },
                { key: 'entity_type', label: 'Entity' },
                { key: 'entity_id', label: 'ID', render: v => <span className="font-mono text-xs">{v?.substring(0, 8)}</span> },
                { key: 'user_id', label: 'User', render: v => v ? v.substring(0, 8) : 'system' },
                { key: 'ip_address', label: 'IP', render: v => v || '-' },
                { key: 'created_at', label: 'Timestamp', render: v => new Date(v).toLocaleString() }
              ]}
              rows={rows}
              empty="No audit log entries found"
            />
          )}
        </CardBody>
      </Card>
    </div>
  );
}

// ============================================================
//  10. UserPermissions – Role/permission manager
// ============================================================

const ROLE_PRESETS = {
  super_admin: ['*'],
  admin: ['pages:read', 'pages:write', 'bookings:read', 'bookings:write', 'settings:read', 'settings:write', 'users:read', 'users:write', 'security:read'],
  editor: ['pages:read', 'pages:write', 'bookings:read', 'services:read', 'services:write'],
  viewer: ['pages:read', 'bookings:read', 'analytics:read'],
  support: ['bookings:read', 'bookings:write', 'chats:read', 'chats:write']
};

const ALL_PERMISSIONS = [
  'pages:read', 'pages:write', 'pages:delete',
  'bookings:read', 'bookings:write', 'bookings:delete',
  'services:read', 'services:write',
  'settings:read', 'settings:write',
  'users:read', 'users:write',
  'security:read', 'security:write',
  'analytics:read', 'analytics:write',
  'chats:read', 'chats:write',
  'media:read', 'media:write'
];

function UserPermissions() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({ id: '', name: '', email: '', role: 'editor', permissions: [] });
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'editor' });

  useEffect(() => {
    api('/api/admins').then(d => setUsers(d || []));
  }, []);

  const loadUser = (user) => {
    setEditForm({
      id: user.id,
      name: user.name || '',
      email: user.email,
      role: user.role,
      permissions: ROLE_PRESETS[user.role]?.filter(p => p !== '*') || ALL_PERMISSIONS.slice(0, 5)
    });
    setSelectedUser(user);
    setShowEdit(true);
  };

  const saveUser = async () => {
    try {
      await api(`/api/admins/${editForm.id}`, {
        method: 'PUT',
        body: JSON.stringify({ name: editForm.name, role: editForm.role, permissions: editForm.permissions })
      });
      setShowEdit(false);
      api('/api/admins').then(d => setUsers(d || []));
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const createUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      alert('Name, email, and password are required');
      return;
    }
    try {
      const bcrypt = await import('https://cdn.jsdelivr.net/npm/bcryptjs@2.4.3/+esm');
      const hash = await bcrypt.default.hash(newUser.password, 10);
      const id = crypto.randomUUID();
      await api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email: newUser.email, password: hash, name: newUser.name, role: newUser.role })
      });
      setNewUser({ name: '', email: '', password: '', role: 'editor' });
      api('/api/admins').then(d => setUsers(d || []));
    } catch (e) { alert('Failed: ' + (e.error || e.message)); }
  };

  const deleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    try {
      await api(`/api/admins/${id}`, { method: 'DELETE' });
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch (e) { alert('Failed: ' + e.error); }
  };

  const togglePermission = (perm) => {
    setEditForm(prev => ({
      ...prev,
      permissions: prev.permissions.includes(perm)
        ? prev.permissions.filter(p => p !== perm)
        : [...prev.permissions, perm]
    }));
  };

  const applyRolePreset = (role) => {
    setEditForm(prev => ({
      ...prev,
      role,
      permissions: ROLE_PRESETS[role]?.filter(p => p !== '*') || []
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Team Members</h2>
        <div className="flex gap-2">
          <Input label="Name" value={newUser.name} onChange={e => setNewUser({ ...newUser, name: e.target.value })}
            placeholder="Name" className="w-40" />
          <Input label="Email" value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })}
            placeholder="email@example.com" className="w-48" />
          <Input label="Password" type="password" value={newUser.password} onChange={e => setNewUser({ ...newUser, password: e.target.value })}
            placeholder="Password" className="w-36" />
          <Select value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value })}
            options={Object.keys(ROLE_PRESETS).map(r => ({ value: r, label: r.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) }))}
            className="w-36" />
          <div className="flex items-end"><Button onClick={createUser}>Add</Button></div>
        </div>
      </div>

      <Card>
        <CardBody className="p-0">
          <Table
            columns={[
              { key: 'name', label: 'Name' },
              { key: 'email', label: 'Email' },
              { key: 'role', label: 'Role', render: v => <Badge color="blue">{v}</Badge> },
              { key: 'created_at', label: 'Joined', render: v => new Date(v).toLocaleDateString() },
              {
                key: 'actions', label: '', render: (_, row) => (
                  <div className="flex gap-1">
                    <Button size="sm" variant="secondary" onClick={() => loadUser(row)}>Edit Permissions</Button>
                    {row.role !== 'super_admin' && (
                      <Button size="sm" variant="danger" onClick={() => deleteUser(row.id)}>
                        <Icon name="trash" size={14} />
                      </Button>
                    )}
                  </div>
                )
              }
            ]}
            rows={users}
          />
        </CardBody>
      </Card>

      {/* Edit Permissions Modal */}
      <Modal open={showEdit} onClose={() => setShowEdit(false)} title={`Edit: ${editForm.name}`} maxWidth="lg">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Name" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Role Preset</label>
              <select
                value={editForm.role}
                onChange={e => { setEditForm({ ...editForm, role: e.target.value }); applyRolePreset(e.target.value); }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
              >
                {Object.keys(ROLE_PRESETS).map(r => (
                  <option key={r} value={r}>{r.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Permissions</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {ALL_PERMISSIONS.map(perm => (
                <label key={perm} className="flex items-center gap-2 p-2 rounded border cursor-pointer hover:bg-gray-50">
                  <input
                    type="checkbox"
                    checked={editForm.permissions.includes(perm)}
                    onChange={() => togglePermission(perm)}
                    className="rounded text-indigo-600"
                  />
                  <span className="text-xs font-mono">{perm}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button variant="ghost" onClick={() => setShowEdit(false)}>Cancel</Button>
            <Button onClick={saveUser}>Save Changes</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ============================================================
//  EXPORT ALL COMPONENTS
// ============================================================

export {
  AdminDashboard,
  SecurityCenter,
  APIManager,
  BackupManager,
  ScheduledTasksPanel,
  PerformanceMetricsPage,
  SystemSettings,
  SEODashboard,
  AuditLog,
  UserPermissions,
  // Shared primitives
  Card, CardHeader, CardBody, Badge, Button, Toggle, TabNav, Modal,
  Table, Input, Select, TextArea, Spinner, EmptyState, Icon,
  StatCard, api, useAuth
};
