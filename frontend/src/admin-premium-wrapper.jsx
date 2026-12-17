/**
 * Admin Premium Wrapper
 * Integrates all premium admin components with theme, search, notifications
 */
import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider, useTheme, injectAnimations } from './theme-engine.jsx';
import { I18nProvider } from './i18n';
import {
  AdminLayout, AdminDashboard, PremiumDataTable, FormBuilder, PageBuilder,
  MediaManager, SettingsPage, NotificationCenter, CommandPalette, ModalPremium,
  EmptyState, ProfileDropdown, BreadcrumbNav
} from './components-admin-premium';

injectAnimations();

// ── Demo Data ──────────────────────────────────────────────

const DEMO_PAGES = [
  { id: 1, name: 'Homepage', slug: '/', status: 'published', views: 12453, bookings: 234 },
  { id: 2, name: 'Services', slug: '/services', status: 'published', views: 8921, bookings: 189 },
  { id: 3, name: 'Pricing', slug: '/pricing', status: 'published', views: 6542, bookings: 156 },
  { id: 4, name: 'About Us', slug: '/about', status: 'draft', views: 3210, bookings: 0 },
  { id: 5, name: 'Contact', slug: '/contact', status: 'published', views: 2100, bookings: 89 },
  { id: 6, name: 'Portfolio', slug: '/portfolio', status: 'draft', views: 0, bookings: 0 },
];

const DEMO_BOOKINGS = [
  { id: 101, customer: 'Sarah Chen', service: 'Consultation', date: '2025-01-20', time: '14:00', status: 'confirmed', amount: 150 },
  { id: 102, customer: 'Marcus Johnson', service: 'Strategy Call', date: '2025-01-20', time: '16:30', status: 'pending', amount: 200 },
  { id: 103, customer: 'Anna Kowalski', service: 'Workshop', date: '2025-01-21', time: '10:00', status: 'confirmed', amount: 500 },
  { id: 104, customer: 'James Wilson', service: 'Demo', date: '2025-01-21', time: '13:00', status: 'completed', amount: 0 },
  { id: 105, customer: 'Emily Davis', service: 'Consultation', date: '2025-01-22', time: '09:00', status: 'pending', amount: 150 },
  { id: 106, customer: 'Robert Brown', service: 'Strategy Call', date: '2025-01-22', time: '11:30', status: 'confirmed', amount: 200 },
];

const DEMO_NOTIFICATIONS = [
  { id: 1, message: 'New booking from Sarah Chen', read: false, created_at: new Date(Date.now() - 300000).toISOString() },
  { id: 2, message: 'Payment received: $150.00', read: false, created_at: new Date(Date.now() - 600000).toISOString() },
  { id: 3, message: 'WhatsApp campaign completed: 89% open rate', read: true, created_at: new Date(Date.now() - 3600000).toISOString() },
  { id: 4, message: 'Server backup completed successfully', read: true, created_at: new Date(Date.now() - 7200000).toISOString() },
  { id: 5, message: 'New customer registered: James Wilson', read: true, created_at: new Date(Date.now() - 10800000).toISOString() },
];

const COMMANDS = [
  { label: 'Go to Dashboard', category: 'Navigation', icon: '📊', action: () => {} },
  { label: 'Create New Page', category: 'Pages', icon: '📄', action: () => {} },
  { label: 'New Booking', category: 'Bookings', icon: '📅', action: () => {} },
  { label: 'Send Campaign', category: 'Marketing', icon: '📣', action: () => {} },
  { label: 'View Messages', category: 'Messages', icon: '💬', action: () => {} },
  { label: 'Analytics Report', category: 'Analytics', icon: '📈', action: () => {} },
  { label: 'Settings', category: 'General', icon: '⚙️', action: () => {} },
  { label: 'Theme Settings', category: 'Settings', icon: '🎨', action: () => {} },
  { label: 'Security Center', category: 'Security', icon: '🔒', action: () => {} },
  { label: 'Video Rooms', category: 'Video', icon: '🎥', action: () => {} },
];

// ── Admin App ──────────────────────────────────────────────

function AdminInner() {
  const { theme, mode } = useTheme();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [commandPalette, setCommandPalette] = useState(false);
  const [notifications, setNotifications] = useState(DEMO_NOTIFICATIONS);
  const [viewingPage, setViewingPage] = useState(null);
  const [editingBooking, setEditingBooking] = useState(null);

  // Cmd+K shortcut
  useEffect(() => {
    const handler = (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); setCommandPalette(true); } };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard': return <AdminDashboard />;
      case 'pages': return <PagesView pages={DEMO_PAGES} onView={setViewingPage} />;
      case 'bookings': return <BookingsView data={DEMO_BOOKINGS} onEdit={setEditingBooking} />;
      case 'contacts': return <ContactsView />;
      case 'communications': return <CommunicationsView />;
      case 'calendar': return <CalendarView />;
      case 'payments': return <PaymentsView />;
      case 'ecommerce': return <EcommerceView />;
      case 'marketing': return <MarketingView />;
      case 'pipeline': return <PipelineView />;
      case 'analytics': return <AnalyticsView />;
      case 'search': return <SearchAdminView />;
      case 'video': return <VideoView />;
      case 'security': return <SecurityView />;
      case 'settings': return <SettingsPage />;
      default: return <AdminDashboard />;
    }
  };

  return (
    <div className="min-h-screen" data-theme={theme} data-mode={mode}>
      <AdminLayout>
        <div className="flex items-center justify-between mb-6">
          <BreadcrumbNav items={[{ label: 'Admin', href: '#' }, { label: activeTab.charAt(0).toUpperCase() + activeTab.slice(1) }]} />
          <div className="flex items-center gap-3">
            <button onClick={() => setCommandPalette(true)} className="flex items-center gap-2 px-3 py-1.5 rounded-xl glass text-xs text-[var(--muted)] hover:bg-white/5 transition">
              🔍 <span className="hidden md:inline">Search</span><kbd className="px-1 py-0.5 rounded bg-white/10">⌘K</kbd>
            </button>
            <NotificationCenter notifications={notifications} />
            <ProfileDropdown />
          </div>
        </div>
        {renderPage()}
      </AdminLayout>

      {commandPalette && <CommandPalette onClose={() => setCommandPalette(false)} commands={COMMANDS} />}

      <ModalPremium open={!!viewingPage} onClose={() => setViewingPage(null)} title="Page Details" size="lg">
        {viewingPage && <PageDetailView page={viewingPage} onClose={() => setViewingPage(null)} />}
      </ModalPremium>
    </div>
  );
}

export function AdminApp() {
  return (
    <ThemeProvider defaultTheme="midnight">
      <I18nProvider defaultLang="en">
        <AdminInner />
      </I18nProvider>
    </ThemeProvider>
  );
}

// ── Page Sub-Views ─────────────────────────────────────────

function PagesView({ pages, onView }) {
  const columns = [
    { key: 'name', label: 'Page Name', sortable: true },
    { key: 'slug', label: 'URL' },
    { key: 'status', label: 'Status', render: (v) => <BadgePremium variant={v === 'published' ? 'success' : 'warning'}>{v}</BadgePremium> },
    { key: 'views', label: 'Views', sortable: true, render: (v) => v.toLocaleString() },
    { key: 'bookings', label: 'Bookings', render: (v) => <span className={v > 0 ? 'text-green-400' : 'text-[var(--muted)]'}>{v > 0 ? `+${v}` : '-'}</span> },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">📄 Pages</h2>
        <Button3DRipple>+ New Page</Button3DRipple>
      </div>
      <PremiumDataTable columns={columns} data={pages} onRowClick={(row) => onView(row)} loading={false} />
    </div>
  );
}

function PageDetailView({ page, onClose }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div><label className="label">Page Name</label><input className="input bg-white/5" defaultValue={page.name} /></div>
        <div><label className="label">URL Slug</label><input className="input bg-white/5" defaultValue={page.slug} /></div>
        <div><label className="label">Status</label>
          <select className="input bg-white/5"><option>{page.status}</option><option>published</option><option>draft</option></select>
        </div>
        <div><label className="label">Theme</label>
          <select className="input bg-white/5"><option>midnight</option><option>obsidian</option><option>aurora</option><option>nordic</option></select>
        </div>
      </div>
      <div className="flex gap-3">
        <Button3DRipple>Save Changes</Button3DRipple>
        <Button3D variant="secondary" onClick={onClose}>Close</Button3D>
      </div>
    </div>
  );
}

function BookingsView({ data, onEdit }) {
  const columns = [
    { key: 'customer', label: 'Customer', sortable: true },
    { key: 'service', label: 'Service' },
    { key: 'date', label: 'Date', sortable: true },
    { key: 'time', label: 'Time' },
    { key: 'status', label: 'Status', render: (v) => {
      const colors = { confirmed: 'success', pending: 'warning', completed: 'info' };
      return <BadgePremium variant={colors[v] || 'default'}>{v}</BadgePremium>;
    }},
    { key: 'amount', label: 'Amount', render: (v) => v > 0 ? `$${v}` : '—' },
  ];
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">📅 Bookings</h2>
        <div className="flex gap-2">
          <input type="date" className="input bg-white/5 text-sm !py-1.5" />
          <Button3DRipple className="text-sm">+ New Booking</Button3DRipple>
        </div>
      </div>
      <PremiumDataTable columns={columns} data={data} onRowClick={(row) => onEdit(row)} />
    </div>
  );
}

function ContactsView() {
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'source', label: 'Source' },
    { key: 'created_at', label: 'Added', render: (v) => new Date(v).toLocaleDateString() },
  ];
  const data = [
    { id: 1, name: 'Sarah Chen', email: 'sarah@example.com', phone: '+1 555-0101', source: 'Website', created_at: '2025-01-15' },
    { id: 2, name: 'Marcus Johnson', email: 'marcus@example.com', phone: '+1 555-0102', source: 'WhatsApp', created_at: '2025-01-18' },
    { id: 3, name: 'Anna Kowalski', email: 'anna@example.com', phone: '+1 555-0103', source: 'Referral', created_at: '2025-01-20' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">👥 Contacts</h2>
      <PremiumDataTable columns={columns} data={data} />
    </div>
  );
}

function CommunicationsView() {
  const tabs = ['Inbox', 'Outbox', 'Templates', 'Campaigns'];
  const [active, setActive] = useState('Inbox');
  const messages = [
    { from: 'Sarah Chen', subject: 'Booking confirmation', time: '2 min ago', channel: 'whatsapp', unread: true },
    { from: 'Marcus Johnson', subject: 'Schedule change request', time: '15 min ago', channel: 'email', unread: true },
    { from: 'Anna Kowalski', subject: 'Thank you message', time: '1 hour ago', channel: 'sms', unread: false },
    { from: 'James Wilson', subject: 'Payment receipt', time: '3 hours ago', channel: 'email', unread: false },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">💬 Communications</h2>
      <div className="flex gap-1 mb-6 p-1 rounded-xl glass w-fit">
        {tabs.map(t => <button key={t} onClick={() => setActive(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition ${active === t ? 'bg-[var(--primary)] text-white' : 'hover:bg-white/5'}`}>{t}</button>)}
      </div>
      <Card3DGlass>
        <div className="space-y-2">
          {messages.map((m, i) => (
            <div key={i} className={`flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition cursor-pointer ${m.unread ? 'border-l-2 border-[var(--primary)]' : ''}`}>
              <span className="text-xl">{m.channel === 'whatsapp' ? '💬' : m.channel === 'email' ? '📧' : '📱'}</span>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-medium ${m.unread ? '' : 'opacity-70'}`}>{m.from}</p>
                <p className="text-xs text-[var(--muted)] truncate">{m.subject}</p>
              </div>
              <span className="text-xs text-[var(--muted)] shrink-0">{m.time}</span>
              {m.unread && <span className="w-2 h-2 rounded-full bg-[var(--primary)] shrink-0" />}
            </div>
          ))}
        </div>
      </Card3DGlass>
    </div>
  );
}

function CalendarView() {
  const [current, setCurrent] = useState(new Date());
  const daysInMonth = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
  const firstDay = new Date(current.getFullYear(), current.getMonth(), 1).getDay();
  const bookings = [5, 12, 15, 22, 28]; // days with bookings

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold">📆 Calendar</h2>
        <div className="flex gap-2">
          <button onClick={() => setCurrent(new Date(current.getFullYear(), current.getMonth() - 1))} className="p-2 rounded-xl glass text-sm">←</button>
          <span className="px-4 py-2 text-sm font-medium">{current.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setCurrent(new Date(current.getFullYear(), current.getMonth() + 1))} className="p-2 rounded-xl glass text-sm">→</button>
        </div>
      </div>
      <Card3DGlass>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d} className="text-center text-xs text-[var(--muted)] p-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((d, i) => (
            <div key={i} className={`aspect-square flex items-center justify-center rounded-lg text-sm transition ${d ? (bookings.includes(d) ? 'bg-[var(--primary)]/20 text-[var(--primary)] font-medium' : 'hover:bg-white/5') : ''}`}>
              {d}
            </div>
          ))}
        </div>
      </Card3DGlass>
    </div>
  );
}

function PaymentsView() {
  const columns = [
    { key: 'id', label: 'ID' },
    { key: 'customer', label: 'Customer' },
    { key: 'amount', label: 'Amount', render: (v) => `$${v}` },
    { key: 'method', label: 'Method', render: (v) => <BadgePremium variant={v === 'stripe' ? 'info' : v === 'paypal' ? 'neon' : 'default'}>{v}</BadgePremium> },
    { key: 'status', label: 'Status', render: (v) => <BadgePremium variant={v === 'completed' ? 'success' : v === 'pending' ? 'warning' : 'error'}>{v}</BadgePremium> },
    { key: 'date', label: 'Date' },
  ];
  const data = [
    { id: 'TXN-001', customer: 'Sarah Chen', amount: 150, method: 'stripe', status: 'completed', date: '2025-01-20' },
    { id: 'TXN-002', customer: 'Marcus Johnson', amount: 200, method: 'paypal', status: 'pending', date: '2025-01-20' },
    { id: 'TXN-003', customer: 'Anna Kowalski', amount: 500, method: 'stripe', status: 'completed', date: '2025-01-21' },
    { id: 'TXN-004', customer: 'James Wilson', amount: 75, method: 'razorpay', status: 'failed', date: '2025-01-21' },
  ];
  return <div><h2 className="text-2xl font-bold mb-6">💳 Payments</h2><PremiumDataTable columns={columns} data={data} /></div>;
}

function EcommerceView() {
  const columns = [
    { key: 'id', label: 'Order ID' },
    { key: 'customer', label: 'Customer' },
    { key: 'items', label: 'Items' },
    { key: 'total', label: 'Total', render: (v) => `$${v}` },
    { key: 'status', label: 'Status', render: (v) => <BadgePremium variant={v === 'delivered' ? 'success' : v === 'shipped' ? 'info' : 'warning'}>{v}</BadgePremium> },
  ];
  const data = [
    { id: 'ORD-101', customer: 'Sarah Chen', items: 3, total: 249, status: 'delivered' },
    { id: 'ORD-102', customer: 'Marcus Johnson', items: 1, total: 99, status: 'shipped' },
    { id: 'ORD-103', customer: 'Anna Kowalski', items: 2, total: 189, status: 'processing' },
    { id: 'ORD-104', customer: 'James Wilson', items: 5, total: 599, status: 'delivered' },
  ];
  return <div><h2 className="text-2xl font-bold mb-6">🛒 Store</h2><PremiumDataTable columns={columns} data={data} /></div>;
}

function MarketingView() {
  const [campaigns] = useState([
    { name: 'Summer Sale', channel: 'email', sent: 12400, opens: 8640, clicks: 1245, status: 'active' },
    { name: 'New Product Launch', channel: 'whatsapp', sent: 3500, opens: 2890, clicks: 567, status: 'active' },
    { name: 'Winter Campaign', channel: 'sms', sent: 8900, opens: 6230, clicks: 890, status: 'paused' },
  ]);
  return (
    <div>
      <div className="flex items-center justify-between mb-6"><h2 className="text-2xl font-bold">📣 Marketing</h2><Button3DRipple>+ Campaign</Button3DRipple></div>
      <div className="grid gap-4">
        {campaigns.map((c, i) => (
          <Card3DGlass key={i} className="!p-5">
            <div className="flex items-center justify-between mb-4">
              <div><h3 className="font-bold text-lg">{c.name}</h3><p className="text-xs text-[var(--muted)]">{c.channel} campaign</p></div>
              <BadgePremium variant={c.status === 'active' ? 'success' : 'warning'}>{c.status}</BadgePremium>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 rounded-xl glass"><p className="text-xl font-bold">{c.sent.toLocaleString()}</p><p className="text-xs text-[var(--muted)]">Sent</p></div>
              <div className="text-center p-3 rounded-xl glass"><p className="text-xl font-bold text-blue-400">{((c.opens/c.sent)*100).toFixed(1)}%</p><p className="text-xs text-[var(--muted)]">Open Rate</p></div>
              <div className="text-center p-3 rounded-xl glass"><p className="text-xl font-bold text-green-400">{((c.clicks/c.sent)*100).toFixed(1)}%</p><p className="text-xs text-[var(--muted)]">Click Rate</p></div>
            </div>
          </Card3DGlass>
        ))}
      </div>
    </div>
  );
}

function PipelineView() {
  const stages = ['Leads', 'Qualified', 'Proposal', 'Negotiation', 'Won'];
  const deals = stages.map((stage, i) => ({
    stage,
    count: Math.floor(Math.random() * 8) + 1,
    value: Math.floor(Math.random() * 50000) + 10000,
  }));

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">🎯 Sales Pipeline</h2>
      <div className="grid grid-cols-5 gap-3">
        {deals.map((d, i) => (
          <Card3D key={i} className="!p-4">
            <h4 className="text-sm font-semibold mb-3 text-[var(--muted)]">{d.stage}</h4>
            <p className="text-2xl font-bold mb-1">{d.count}</p>
            <p className="text-xs text-[var(--muted)]">${d.value.toLocaleString()}</p>
            <div className="mt-3 h-1.5 rounded-full bg-white/5">
              <div className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--accent)]" style={{ width: `${(d.count / 10) * 100}%` }} />
            </div>
          </Card3D>
        ))}
      </div>
    </div>
  );
}

function AnalyticsView() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">📈 Analytics</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Page Views', value: '24.8K', change: '+12%', up: true },
          { label: 'Unique Visitors', value: '8.2K', change: '+8%', up: true },
          { label: 'Bounce Rate', value: '32%', change: '-5%', up: false },
          { label: 'Avg. Session', value: '4m 32s', change: '+15%', up: true },
        ].map((s, i) => (
          <StatCard3D key={i} icon="📊" label={s.label} value={s.value} change={s.up ? `+${s.change}` : s.change} delay={i} />
        ))}
      </div>
    </div>
  );
}

function SearchAdminView() {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">🔍 Search Management</h2>
      <div className="grid gap-4">
        <Card3DGlass><h3 className="font-bold mb-4">Search Index</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 rounded-xl glass"><p className="text-2xl font-bold">1,247</p><p className="text-xs text-[var(--muted)]">Pages Indexed</p></div>
            <div className="text-center p-4 rounded-xl glass"><p className="text-2xl font-bold">3,891</p><p className="text-xs text-[var(--muted)]">Services Indexed</p></div>
            <div className="text-center p-4 rounded-xl glass"><p className="text-2xl font-bold">892</p><p className="text-xs text-[var(--muted)]">FAQs Indexed</p></div>
          </div>
          <div className="mt-4 flex gap-3"><Button3D variant="primary" className="text-sm">Rebuild Index</Button3D><Button3D variant="secondary" className="text-sm">Manage Synonyms</Button3D></div>
        </Card3DGlass>
        <Card3DGlass><h3 className="font-bold mb-4">Search Analytics</h3>
          <div className="space-y-3">
            {[['form builder', 342, '12.4%'], ['pricing page', 289, '10.5%'], ['contact', 198, '7.2%'], ['demo', 156, '5.7%'], ['features', 134, '4.9%']].map(([q, c, r], i) => (
              <div key={i} className="flex items-center gap-4">
                <span className="text-sm flex-1">{q}</span>
                <span className="text-xs text-[var(--muted)] w-12 text-right">{c}</span>
                <div className="w-24 h-2 rounded-full bg-white/5"><div className="h-full rounded-full bg-[var(--primary)]" style={{ width: r }} /></div>
              </div>
            ))}
          </div>
        </Card3DGlass>
      </div>
    </div>
  );
}

function VideoView() {
  const [rooms] = useState([
    { id: 1, name: 'Client Consultation', participants: 2, status: 'active', duration: '45m' },
    { id: 2, name: 'Team Standup', participants: 5, status: 'ended', duration: '15m' },
    { id: 3, name: 'Demo Session', participants: 1, status: 'waiting', duration: '—' },
  ]);
  return (
    <div>
      <div className="flex items-center justify-between mb-6"><h2 className="text-2xl font-bold">🎥 Video Rooms</h2><Button3DRipple>+ New Room</Button3DRipple></div>
      <div className="grid gap-4">
        {rooms.map(r => (
          <Card3DGlass key={r.id} className="!p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white text-xl">🎥</div>
            <div className="flex-1"><p className="font-medium">{r.name}</p><p className="text-xs text-[var(--muted)]">{r.participants} participants · {r.duration}</p></div>
            <BadgePremium variant={r.status === 'active' ? 'success' : r.status === 'waiting' ? 'warning' : 'default'}>{r.status}</BadgePremium>
            <Button3D variant="secondary" className="text-sm">{r.status === 'waiting' ? 'Join' : 'Details'}</Button3D>
          </Card3DGlass>
        ))}
      </div>
    </div>
  );
}

function SecurityView() {
  const checks = [
    { name: 'SSL Certificate', status: 'valid', detail: 'Valid until Mar 2026' },
    { name: 'Firewall', status: 'active', detail: 'All ports secured' },
    { name: 'Two-Factor Auth', status: 'enabled', detail: '2FA active for all admins' },
    { name: 'Data Encryption', status: 'active', detail: 'AES-256 at rest, TLS 1.3 in transit' },
    { name: 'GDPR Compliance', status: 'compliant', detail: 'Consent management active' },
    { name: 'Backup Status', status: 'healthy', detail: 'Last backup: 2 hours ago' },
  ];
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">🔒 Security Center</h2>
      <div className="grid gap-3">
        {checks.map((c, i) => (
          <Card3D key={i} className="!p-4 flex items-center gap-4">
            <span className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-400">✓</span>
            <div className="flex-1"><p className="font-medium text-sm">{c.name}</p><p className="text-xs text-[var(--muted)]">{c.detail}</p></div>
            <BadgePremium variant="success">{c.status}</BadgePremium>
          </Card3D>
        ))}
      </div>
    </div>
  );
}
