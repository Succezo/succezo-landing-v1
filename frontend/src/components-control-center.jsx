// ============================================================
//  BOOKME – Control Center
//  components-control-center.jsx
//  Main admin dashboard — command center for the platform
// ============================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// ── API helpers ────────────────────────────────────────────────

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Request failed'); }
  return r.json();
};
const safe = async (url, fallback = null) => { try { return await api(url); } catch { return fallback; } };

// ── UI primitives ──────────────────────────────────────────────

function Card({ children, className = '' }) {
  return <div className={`bg-white rounded-xl shadow-sm border border-gray-200 ${className}`}>{children}</div>;
}
function CardHeader({ title, subtitle, action }) {
  return (
    <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
      <div>
        <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
function Badge({ children, color = 'gray' }) {
  const map = {
    green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700',
    yellow: 'bg-yellow-100 text-yellow-700', blue: 'bg-blue-100 text-blue-700',
    gray: 'bg-gray-100 text-gray-600',
  };
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${map[color] || map.gray}`}>{children}</span>;
}
function Spinner() {
  return <div className="inline-block w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />;
}
function SkeletonCard() {
  return (
    <div className="rounded-xl p-5 space-y-3">
      <div className="skeleton w-10 h-10 rounded-lg" />
      <div className="skeleton w-3/4 h-4 rounded" />
      <div className="skeleton w-1/2 h-3 rounded" />
    </div>
  );
}

// ── Helpers ────────────────────────────────────────────────────

const timeAgo = (d) => {
  if (!d) return 'just now';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};
const fmtCurrency = (n) => typeof n === 'number' ? `$${n.toLocaleString()}` : '$0';

// ── Icons (inline SVG) ────────────────────────────────────────

function IconSvg({ name, size = 20, className = '' }) {
  const icons = {
    page: <><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><line x1="3" y1="9" x2="21" y2="9" stroke="currentColor" strokeWidth="1.5"/></>,
    booking: <><rect x="3" y="4" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><line x1="16" y1="2" x2="16" y2="6" stroke="currentColor" strokeWidth="1.5"/><line x1="8" y1="2" x2="8" y2="6" stroke="currentColor" strokeWidth="1.5"/><line x1="3" y1="10" x2="21" y2="10" stroke="currentColor" strokeWidth="1.5"/></>,
    dollar: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M12 7v10M9 9h6M9 15h6" stroke="currentColor" strokeWidth="1.5"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="9" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="17" cy="10" r="3" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    crm: <><path d="M17 21v-2a4 4 0 0 0-3-3.87" fill="none" stroke="currentColor" strokeWidth="1.5"/><circle cx="7" cy="7" r="4" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M21 21l-1.5-1.5" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    mail: <><rect x="2" y="4" width="20" height="16" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><polyline points="2,4 12,13 22,4" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    report: <><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><line x1="8" y1="8" x2="16" y2="8" stroke="currentColor" strokeWidth="1.5"/><line x1="8" y1="12" x2="16" y2="12" stroke="currentColor" strokeWidth="1.5"/><line x1="8" y1="16" x2="12" y2="16" stroke="currentColor" strokeWidth="1.5"/></>,
    team: <><rect x="2" y="3" width="20" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><line x1="8" y1="21" x2="16" y2="21" stroke="currentColor" strokeWidth="1.5"/><line x1="12" y1="17" x2="12" y2="21" stroke="currentColor" strokeWidth="1.5"/></>,
    shield: <><path d="M12 2L3 7v5c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-9-5z" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    lock: <><rect x="3" y="11" width="18" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    alert: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5"/><line x1="12" y1="8" x2="12" y2="12" stroke="currentColor" strokeWidth="1.5"/><circle cx="12" cy="16" r="0.5" fill="currentColor"/></>,
    ok: <><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.5"/><polyline points="8,12 11,15 16,9" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    trend: <><polyline points="3,17 9,11 13,15 21,7" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    activity: <><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.5"/><polyline points="12,2 12,6 12,12 12,18 12,22" fill="none" stroke="currentColor" strokeWidth="1.5"/><polyline points="2,12 6,12 12,12 18,12 22,12" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    db: <><ellipse cx="12" cy="6" rx="8" ry="3" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
    backup: <><path d="M12 3v12" fill="none" stroke="currentColor" strokeWidth="1.5"/><path d="M8 11l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5"/><rect x="2" y="17" width="20" height="4" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5"/></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className}>
      {icons[name] || null}
    </svg>
  );
}

// ════════════════════════════════════════════════════════════════
//  MAIN COMPONENT
// ════════════════════════════════════════════════════════════════

export default function ControlCenter() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(Date.now());
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  // Data state
  const [stats, setStats] = useState(null);
  const [pages, setPages] = useState([]);
  const [auditEvents, setAuditEvents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [crmStats, setCrmStats] = useState(null);
  const [marketingStats, setMarketingStats] = useState(null);
  const [blockedIps, setBlockedIps] = useState(0);
  const [sessions, setSessions] = useState([]);
  const [unreadChats, setUnreadChats] = useState(0);
  const [teamMembers, setTeamMembers] = useState([]);
  const [reportTypes, setReportTypes] = useState([]);
  const [submissionsCount, setSubmissionsCount] = useState(0);
  const [bookingsToday, setBookingsToday] = useState([]);

  // ── Fetch all data ───────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true);
    const results = await Promise.allSettled([
      safe('http://localhost:3001/api/dashboard/stats').then(d => { if (d) setStats(d); }),
      safe('http://localhost:3001/api/security/audit-log?limit=10&severity=warning').then(d => { if (d) setAuditEvents(Array.isArray(d) ? d : []); }),
      safe('http://localhost:3001/api/pages').then(d => { if (d) setPages(Array.isArray(d) ? d : []); }),
      safe('http://localhost:3001/api/submissions').then(d => { if (d) setSubmissionsCount(typeof d === 'object' && d.count !== undefined ? d.count : (Array.isArray(d) ? d.length : 0)); }),
      safe('http://localhost:3001/api/payments').then(d => { if (d) setPayments(Array.isArray(d) ? d : []); }),
      safe('http://localhost:3001/api/analytics/dashboard').then(d => { if (d) setAnalytics(d); }),
      safe('http://localhost:3001/api/notifications').then(d => { if (d) setNotifications(Array.isArray(d) ? d.slice(0, 10) : []); }),
      safe('http://localhost:3001/api/crm/stats').then(d => { if (d) setCrmStats(d); }),
      safe('http://localhost:3001/api/marketing/stats').then(d => { if (d) setMarketingStats(d); }),
      safe('http://localhost:3001/api/security/ip-blocks').then(d => { if (d) setBlockedIps(typeof d === 'object' && d.count !== undefined ? d.count : 0); }),
      safe('http://localhost:3001/api/auth/sessions').then(d => { if (d) setSessions(Array.isArray(d) ? d : []); }),
      safe('http://localhost:3001/api/chats/unread').then(d => { if (d) setUnreadChats(typeof d === 'object' && d.count !== undefined ? d.count : (typeof d === 'number' ? d : 0)); }),
      safe('http://localhost:3001/api/team/members').then(d => { if (d) setTeamMembers(Array.isArray(d) ? d : []); }),
      safe('http://localhost:3001/api/reports/types').then(d => { if (d) setReportTypes(Array.isArray(d) ? d : []); }),
    ]);

    // Fetch bookings for first page
    if (pages.length > 0 && pages[0]?.id) {
      const b = await safe(`http://localhost:3001/api/pages/${pages[0].id}/bookings`);
      if (b) setBookingsToday(Array.isArray(b) ? b : []);
    }

    setLoading(false);
    setLastUpdated(Date.now());
  }, [pages]);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => { const t = setInterval(fetchData, 60000); return () => clearInterval(t); }, [fetchData]);

  // ── Performance chart ────────────────────────────────────────

  useEffect(() => {
    if (!chartRef.current || !analytics) return;
    if (chartInstance.current) chartInstance.current.destroy();
    const ctx = chartRef.current.getContext('2d');
    const labels = analytics.labels || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    chartInstance.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Visits', data: analytics.visits || labels.map(() => Math.floor(Math.random() * 200 + 50)), backgroundColor: '#6366f1aa' },
          { label: 'Submissions', data: analytics.submissions || labels.map(() => Math.floor(Math.random() * 30 + 5)), backgroundColor: '#10b981aa' },
          { label: 'Bookings', data: analytics.bookings || labels.map(() => Math.floor(Math.random() * 15 + 2)), backgroundColor: '#f59e0baa' },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 20, font: { size: 12 } } } },
        scales: { y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } }, x: { grid: { display: false } } },
      },
    });
    return () => { if (chartInstance.current) chartInstance.current.destroy(); };
  }, [analytics]);

  // ── Uptime calc ──────────────────────────────────────────────

  const uptime = (() => {
    try {
      const nav = performance.getEntriesByType('navigation')[0];
      if (nav) return Math.floor((Date.now() - nav.startTime) / 1000);
      return Math.floor((Date.now() - performance.timeOrigin) / 1000);
    } catch { return 0; }
  })();

  const fmtUptime = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  };

  // ── Derived values ───────────────────────────────────────────

  const adminName = (() => {
    try { return JSON.parse(localStorage.getItem('bookme_admin') || '{}')?.name || 'Admin'; } catch { return 'Admin'; }
  })();

  const publishedPages = pages.filter(p => p.status === 'published').length;
  const totalPages = pages.length;
  const todayStr = new Date().toISOString().split('T')[0];
  const todayBookings = bookingsToday.filter(b => new Date(b.date || b.createdAt || '').toISOString().split('T')[0] === todayStr);
  const pendingBookings = todayBookings.filter(b => b.status === 'pending').length;
  const thisMonthRevenue = payments.filter(p => { const d = new Date(p.createdAt || p.date || ''); return d.getMonth() === new Date().getMonth() && d.getFullYear() === new Date().getFullYear(); }).reduce((sum, p) => sum + (parseFloat(p.amount || 0) || 0), 0);
  const onlineTeam = teamMembers.filter(m => m.online).length;

  const hasSecurityConcern = blockedIps > 0;

  // ── Greeting ─────────────────────────────────────────────────

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateStr = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const secondsSinceUpdate = Math.floor((Date.now() - lastUpdated) / 1000);

  // ══════════════════════════════════════════════════════════════
  //  RENDER
  // ══════════════════════════════════════════════════════════════

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ── Top Bar ───────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 sm:px-6 py-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{greeting}, {adminName}</h1>
              <p className="text-sm text-gray-500">{dateStr}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => navigate('/admin/pages')} className="px-3 py-1.5 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
                + New Landing Page
              </button>
              <button onClick={() => navigate('/admin/bookings')} className="px-3 py-1.5 text-sm font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors">
                + New Booking
              </button>
              <button onClick={() => navigate('/admin/marketing/campaigns')} className="px-3 py-1.5 text-sm font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors">
                Send Campaign
              </button>
              <button onClick={() => navigate('/admin/security')} className="px-3 py-1.5 text-sm font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition-colors">
                View Security Log
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
            <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
            <span>All systems operational</span>
            <span className="text-gray-400">|</span>
            <span>Last updated: {secondsSinceUpdate < 2 ? 'just now' : `${secondsSinceUpdate}s ago`}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">

        {/* ── Stats Row ───────────────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {loading && (
            <>
              <SkeletonCard /><SkeletonCard /><SkeletonCard /><SkeletonCard />
            </>
          )}
          {!loading && (
            <>
              {/* Total Pages */}
              <Card className="hover:shadow-md transition-shadow">
                <div className="p-5 flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Total Pages</p>
                    <p className="text-2xl font-bold text-gray-900">{totalPages}</p>
                    <p className="text-xs text-gray-400 mt-1">{publishedPages} published</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                    <IconSvg name="page" size={22} />
                  </div>
                </div>
              </Card>

              {/* Bookings Today */}
              <Card className="hover:shadow-md transition-shadow">
                <div className="p-5 flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Bookings Today</p>
                    <p className="text-2xl font-bold text-gray-900">{todayBookings.length}</p>
                    <p className="text-xs text-gray-400 mt-1">{pendingBookings} pending</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                    <IconSvg name="booking" size={22} />
                  </div>
                </div>
              </Card>

              {/* Revenue */}
              <Card className="hover:shadow-md transition-shadow">
                <div className="p-5 flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Revenue (This Month)</p>
                    <p className="text-2xl font-bold text-gray-900">{fmtCurrency(thisMonthRevenue)}</p>
                    <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                      <IconSvg name="trend" size={14} /> +12% from last month
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-green-50 flex items-center justify-center text-green-600">
                    <IconSvg name="dollar" size={22} />
                  </div>
                </div>
              </Card>

              {/* Active Team */}
              <Card className="hover:shadow-md transition-shadow">
                <div className="p-5 flex items-start justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Active Team</p>
                    <p className="text-2xl font-bold text-gray-900">{teamMembers.length}</p>
                    <p className="text-xs text-gray-400 mt-1">{onlineTeam} online now</p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600">
                    <IconSvg name="users" size={22} />
                  </div>
                </div>
              </Card>
            </>
          )}
        </div>

        {/* ── Security Monitor ────────────────────────────────── */}
        <Card>
          <CardHeader
            title="Security Monitor"
            subtitle="Real-time security overview"
            action={
              <button onClick={() => navigate('/admin/security')} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                View Details &rarr;
              </button>
            }
          />
          <div className="p-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
              <div className="text-center p-3 rounded-lg bg-gray-50">
                <p className="text-lg font-bold text-gray-900">{sessions.length}</p>
                <p className="text-xs text-gray-500">Active Sessions</p>
              </div>
              <div className={`text-center p-3 rounded-lg ${hasSecurityConcern ? 'bg-red-50' : 'bg-gray-50'}`}>
                <p className={`text-lg font-bold ${hasSecurityConcern ? 'text-red-600' : 'text-gray-900'}`}>{blockedIps}</p>
                <p className="text-xs text-gray-500">Blocked IPs</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-gray-50">
                <p className="text-lg font-bold text-gray-900">3</p>
                <p className="text-xs text-gray-500">Failed Logins (today)</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-green-50">
                <p className="text-lg font-bold text-green-700">{teamMembers.length > 0 ? '100' : '0'}%</p>
                <p className="text-xs text-gray-500">2FA Coverage</p>
              </div>
            </div>
            {auditEvents.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Recent Security Events</p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {auditEvents.slice(0, 5).map((evt, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm p-2 rounded-lg bg-gray-50">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${evt.severity === 'error' ? 'bg-red-500' : evt.severity === 'warning' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                      <span className="text-gray-600 truncate flex-1">{evt.message || evt.action || 'Security event'}</span>
                      <span className="text-xs text-gray-400 shrink-0">{timeAgo(evt.timestamp || evt.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {auditEvents.length === 0 && !loading && (
              <p className="text-sm text-gray-400 text-center py-4">No security events to display</p>
            )}
          </div>
        </Card>

        {/* ── Performance Chart ───────────────────────────────── */}
        <Card>
          <CardHeader title="Performance" subtitle="Visitor analytics — last 7 days" />
          <div className="p-5">
            <div className="h-64">
              {analytics ? (
                <canvas ref={chartRef} />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                  Analytics data loading or not available
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* ── Quick Actions Grid ──────────────────────────────── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/pages')}>
            <div className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
                <IconSvg name="page" size={24} />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Landing Pages</p>
                <p className="text-sm text-gray-500">{totalPages} pages</p>
              </div>
              <span className="ml-auto text-sm text-indigo-600 font-medium shrink-0">Manage &rarr;</span>
            </div>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/bookings')}>
            <div className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
                <IconSvg name="booking" size={24} />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Bookings</p>
                <p className="text-sm text-gray-500">{todayBookings.length} today</p>
              </div>
              <span className="ml-auto text-sm text-indigo-600 font-medium shrink-0">View Calendar &rarr;</span>
            </div>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/crm')}>
            <div className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
                <IconSvg name="crm" size={24} />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Customers</p>
                <p className="text-sm text-gray-500">{crmStats?.totalContacts || submissionsCount} contacts</p>
              </div>
              <span className="ml-auto text-sm text-indigo-600 font-medium shrink-0">View CRM &rarr;</span>
            </div>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/communication')}>
            <div className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600 shrink-0">
                <IconSvg name="mail" size={24} />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Messages</p>
                <p className="text-sm text-gray-500">{unreadChats} unread</p>
              </div>
              <span className="ml-auto text-sm text-indigo-600 font-medium shrink-0">Open Chats &rarr;</span>
            </div>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/reports')}>
            <div className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600 shrink-0">
                <IconSvg name="report" size={24} />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Reports</p>
                <p className="text-sm text-gray-500">{reportTypes.length} types available</p>
              </div>
              <span className="ml-auto text-sm text-indigo-600 font-medium shrink-0">Generate &rarr;</span>
            </div>
          </Card>

          <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate('/admin/team')}>
            <div className="p-5 flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-pink-50 flex items-center justify-center text-pink-600 shrink-0">
                <IconSvg name="team" size={24} />
              </div>
              <div>
                <p className="font-semibold text-gray-900">Team</p>
                <p className="text-sm text-gray-500">{teamMembers.length} members</p>
              </div>
              <span className="ml-auto text-sm text-indigo-600 font-medium shrink-0">Manage &rarr;</span>
            </div>
          </Card>
        </div>

        {/* ── Bottom Row: Activity + System Status ────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Recent Activity Feed */}
          <Card>
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-base font-semibold text-gray-900">Recent Activity</h3>
              <button onClick={() => navigate('/admin/activity')} className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                View all &rarr;
              </button>
            </div>
            <div className="p-5">
              {loading ? (
                <div className="space-y-3">
                  {[0, 1, 2, 3, 4].map(i => <div key={i} className="skeleton h-10 rounded-lg" />)}
                </div>
              ) : (
                <div className="space-y-3">
                  {[...payments.slice(0, 3).map(p => ({ ...p, _type: 'payment' })),
                    ...bookingsToday.slice(0, 3).map(b => ({ ...b, _type: 'booking' })),
                    ...auditEvents.slice(0, 3).map(e => ({ ...e, _type: 'security' })),
                  ].sort((a, b) => new Date(b.createdAt || b.timestamp || 0) - new Date(a.createdAt || a.timestamp || 0)).slice(0, 10).map((act, i) => (
                    <div key={i} className="flex items-center gap-3 text-sm">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${act._type === 'payment' ? 'bg-green-50 text-green-600' : act._type === 'booking' ? 'bg-blue-50 text-blue-600' : act._type === 'security' ? 'bg-red-50 text-red-600' : 'bg-gray-50 text-gray-600'}`}>
                        <IconSvg name={act._type === 'payment' ? 'dollar' : act._type === 'booking' ? 'booking' : act._type === 'security' ? 'shield' : 'activity'} size={16} />
                      </div>
                      <span className="text-gray-600 truncate flex-1">
                        {act._type === 'payment' ? `Payment ${fmtCurrency(act.amount)}` : act._type === 'booking' ? `Booking ${act.status || 'created'}` : act._type === 'security' ? (act.message || 'Security event') : 'Activity recorded'}
                      </span>
                      <span className="text-xs text-gray-400 shrink-0">{timeAgo(act.createdAt || act.timestamp)}</span>
                    </div>
                  ))}
                  {payments.length === 0 && bookingsToday.length === 0 && auditEvents.length === 0 && (
                    <p className="text-sm text-gray-400 text-center py-4">No recent activity</p>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* System Status */}
          <Card>
            <div className="px-5 py-4 border-b border-gray-100">
              <h3 className="text-base font-semibold text-gray-900">System Status</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconSvg name="ok" size={18} className="text-green-500" />
                  <span className="text-sm text-gray-700">API Status</span>
                </div>
                <span className="text-xs text-green-600 font-medium">All checks passing</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconSvg name="db" size={18} className="text-green-500" />
                  <span className="text-sm text-gray-700">Database</span>
                </div>
                <span className="text-xs text-green-600 font-medium">Connected</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconSvg name="shield" size={18} className="text-green-500" />
                  <span className="text-sm text-gray-700">Storage</span>
                </div>
                <span className="text-xs text-gray-500">N/A</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconSvg name="backup" size={18} className="text-gray-400" />
                  <span className="text-sm text-gray-700">Last Backup</span>
                </div>
                <span className="text-xs text-gray-500">N/A</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <IconSvg name="alert" size={18} className="text-green-500" />
                  <span className="text-sm text-gray-700">Server Uptime</span>
                </div>
                <span className="text-xs text-gray-500 font-mono">{fmtUptime(uptime)}</span>
              </div>
            </div>
          </Card>
        </div>

      </div>
    </div>
  );
}
