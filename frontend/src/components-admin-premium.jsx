/**
 * Premium Admin Panel — Glass morphism, 3D effects, motion graphics
 * 15 production components
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card3D, Card3DGlass, Card3DShine, Button3D, Button3DRipple,
  MotionWrapper, StaggerContainer, GradientText, GlowText, ShimmerText,
  TypewriterText, AnimatedCounter, ScrollReveal, GradientOrb, BlobBackground,
  DotPattern, BadgePremium, StatCard3D, SectionDivider, LoadingSpinner, LoadingDots, SkeletonCard, SkeletonText
} from './design-system';

export {
  AdminLayout, AdminDashboard, PremiumDataTable, FormBuilder, PageBuilder,
  MediaManager, SettingsPage, NotificationCenter, CommandPalette,
  EmptyState, ModalPremium, ProfileDropdown, BreadcrumbNav, ContextMenu, ThemeCustomizer
};

// ── Admin Layout ───────────────────────────────────────────

function AdminLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const { theme, setTheme, toggleMode, mode } = useTheme();

  const navItems = [
    { id: 'dashboard', icon: '📊', label: 'Dashboard' },
    { id: 'pages', icon: '📄', label: 'Pages' },
    { id: 'bookings', icon: '📅', label: 'Bookings' },
    { id: 'contacts', icon: '👥', label: 'Contacts' },
    { id: 'communications', icon: '💬', label: 'Messages' },
    { id: 'calendar', icon: '📆', label: 'Calendar' },
    { id: 'payments', icon: '💳', label: 'Payments' },
    { id: 'ecommerce', icon: '🛒', label: 'Store' },
    { id: 'marketing', icon: '📣', label: 'Marketing' },
    { id: 'pipeline', icon: '🎯', label: 'Pipeline' },
    { id: 'analytics', icon: '📈', label: 'Analytics' },
    { id: 'search', icon: '🔍', label: 'Search' },
    { id: 'settings', icon: '⚙️', label: 'Settings' },
    { id: 'security', icon: '🔒', label: 'Security' },
    { id: 'video', icon: '🎥', label: 'Video' },
  ];

  return (
    <div className="flex min-h-screen" data-theme={theme} data-mode={mode}>
      {/* Sidebar */}
      <aside className={`fixed top-0 left-0 h-full z-40 transition-all duration-500 glass-strong ${sidebarOpen ? 'w-64' : 'w-16'}`}>
        <div className="p-4">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white font-bold text-lg shadow-lg">
              B
            </div>
            {sidebarOpen && <GlowText className="text-xl font-bold">BookMe</GlowText>}
          </div>

          <nav className="space-y-1">
            {navItems.map(item => (
              <button key={item.id} onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-300 ${
                  activeTab === item.id
                    ? 'bg-[var(--primary)]/20 text-[var(--primary)] shadow-lg shadow-[var(--primary)]/10'
                    : 'text-[var(--muted)] hover:bg-white/5 hover:text-[var(--text)]'
                }`}>
                <span className="text-lg">{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
                {activeTab === item.id && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--primary)] shadow-[0_0_8px_var(--primary)]" />
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/5">
          <div className="flex items-center gap-2">
            <button onClick={toggleMode} className="flex-1 p-2 rounded-lg glass hover:bg-white/5 text-sm">
              {mode === 'dark' ? '☀️' : '🌙'}
            </button>
            <select value={theme} onChange={e => setTheme(e.target.value)}
              className="flex-1 bg-transparent text-xs p-2 rounded-lg glass border-0 outline-none text-[var(--muted)]">
              {Object.entries(THEMES).map(([k, t]) => <option key={k} value={k}>{t.name}</option>)}
            </select>
          </div>
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full mt-2 p-2 rounded-lg glass hover:bg-white/5 text-xs text-[var(--muted)]">
            {sidebarOpen ? '← Collapse' : '→'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className={`flex-1 transition-all duration-500 ${sidebarOpen ? 'ml-64' : 'ml-16'}`}>
        <main className="min-h-screen relative">
          <BlobBackground className="opacity-50" />
          <div className="relative z-10 p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}

// ── Admin Dashboard ────────────────────────────────────────

function AdminDashboard() {
  const stats = [
    { icon: '👁️', label: 'Total Views', value: 24853, change: '+12.5%', color: '#3b82f6' },
    { icon: '📅', label: 'Bookings', value: 1247, change: '+8.2%', color: '#6366f1' },
    { icon: '💰', label: 'Revenue', value: 48290, prefix: '$', change: '+24.1%', color: '#10b981' },
    { icon: '👥', label: 'New Visitors', value: 3492, change: '+15.3%', color: '#f59e0b' },
    { icon: '💬', label: 'Messages', value: 891, change: '-2.1%', color: '#ec4899' },
    { icon: '⭐', label: 'Satisfaction', value: 98, suffix: '%', change: '+1.2%', color: '#8b5cf6' },
  ];

  const recent = [
    { name: 'Sarah Chen', email: 'sarah@example.com', service: 'Consultation', date: 'Today, 2:00 PM', status: 'confirmed' },
    { name: 'Marcus Johnson', email: 'marcus@example.com', service: 'Strategy Call', date: 'Today, 4:30 PM', status: 'pending' },
    { name: 'Anna Kowalski', email: 'anna@example.com', service: 'Workshop', date: 'Tomorrow, 10:00 AM', status: 'confirmed' },
    { name: 'James Wilson', email: 'james@example.com', service: 'Demo', date: 'Tomorrow, 1:00 PM', status: 'completed' },
  ];

  const statusColors = { confirmed: 'bg-green-500/10 text-green-400 border-green-500/20', pending: 'bg-amber-500/10 text-amber-400 border-amber-500/20', completed: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };

  return (
    <div>
      <div className="flex items-end justify-between mb-8">
        <div>
          <MotionWrapper animation="fadeInDown">
            <h1 className="text-3xl font-bold mb-1"><GradientText>Dashboard</GradientText></h1>
            <p className="text-[var(--muted)]">Welcome back! Here's what's happening.</p>
          </MotionWrapper>
        </div>
        <Button3D variant="primary" className="text-sm">+ New Page</Button3D>
      </div>

      <StaggerContainer className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8" stagger={80}>
        {stats.map((s, i) => <StatCard3D key={i} {...s} delay={i} />)}
      </StaggerContainer>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Bookings */}
        <Card3DGlass className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg">📅 Recent Bookings</h3>
            <button className="text-sm text-[var(--primary)] hover:underline">View All</button>
          </div>
          <div className="space-y-3">
            {recent.map((r, i) => (
              <ScrollReveal key={i}>
                <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white font-bold text-sm">
                    {r.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{r.name}</p>
                    <p className="text-xs text-[var(--muted)] truncate">{r.service} · {r.date}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-0.5 rounded-full border ${statusColors[r.status]}`}>{r.status}</span>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </Card3DGlass>

        {/* Quick Actions */}
        <Card3DGlass>
          <h3 className="font-bold text-lg mb-6">⚡ Quick Actions</h3>
          <div className="space-y-3">
            {[
              { icon: '📄', label: 'Create Page', action: 'pages' },
              { icon: '📅', label: 'New Booking', action: 'bookings' },
              { icon: '📣', label: 'Send Campaign', action: 'marketing' },
              { icon: '💬', label: 'View Messages', action: 'communications' },
              { icon: '📈', label: 'Analytics', action: 'analytics' },
              { icon: '⚙️', label: 'Settings', action: 'settings' },
            ].map((a, i) => (
              <Card3D key={i} className="!p-3 flex items-center gap-3 cursor-pointer">
                <span className="text-xl">{a.icon}</span>
                <span className="text-sm font-medium">{a.label}</span>
                <span className="ml-auto text-[var(--muted)]">→</span>
              </Card3D>
            ))}
          </div>
        </Card3DGlass>
      </div>
    </div>
  );
}

// ── Premium Data Table ─────────────────────────────────────

function PremiumDataTable({ columns, data, onRowClick, loading = false }) {
  const [sort, setSort] = useState({ column: null, direction: 'asc' });
  const [selected, setSelected] = useState(new Set());
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  const handleSort = (col) => {
    setSort(s => ({ column: col, direction: s.column === col && s.direction === 'asc' ? 'desc' : 'asc' }));
  };

  const filtered = data?.filter(row =>
    Object.values(row).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  ) || [];

  const sorted = [...filtered].sort((a, b) => {
    if (!sort.column) return 0;
    const aVal = a[sort.column]; const bVal = b[sort.column];
    if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const paginated = sorted.slice((page - 1) * perPage, page * perPage);
  const totalPages = Math.ceil(sorted.length / perPage);

  return (
    <Card3DGlass>
      {/* Search & Filters */}
      <div className="flex gap-3 mb-4">
        <input type="text" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
          placeholder="🔍 Search..."
          className="flex-1 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm outline-none focus:border-[var(--primary)] transition" />
        {selected.size > 0 && (
          <span className="text-sm text-[var(--primary)] self-center">{selected.size} selected</span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              <th className="p-3"><input type="checkbox" onChange={(e) => {
                const s = new Set();
                if (e.target.checked) paginated.forEach(r => s.add(r.id));
                setSelected(s);
              }} /></th>
              {columns.map(col => (
                <th key={col.key} onClick={() => col.sortable && handleSort(col.key)}
                  className={`text-left p-3 text-xs uppercase tracking-wider text-[var(--muted)] ${col.sortable ? 'cursor-pointer hover:text-[var(--text)]' : ''}`}>
                  <div className="flex items-center gap-1">
                    {col.label}
                    {sort.column === col.key && <span>{sort.direction === 'asc' ? '↑' : '↓'}</span>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i}><td colSpan={columns.length + 1}><SkeletonText lines={1} /></td></tr>
              ))
            ) : paginated.map(row => (
              <tr key={row.id} onClick={() => onRowClick?.(row)}
                className="border-b border-white/3 hover:bg-white/5 transition cursor-pointer">
                <td className="p-3"><input type="checkbox" checked={selected.has(row.id)} onChange={() => {
                  const s = new Set(selected);
                  s.has(row.id) ? s.delete(row.id) : s.add(row.id);
                  setSelected(s);
                }} /></td>
                {columns.map(col => (
                  <td key={col.key} className="p-3">
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-xs text-[var(--muted)]">Page {page} of {totalPages}</p>
          <div className="flex gap-1">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-3 py-1.5 rounded-lg glass text-sm disabled:opacity-30">←</button>
            {Array.from({ length: totalPages }).slice(0, 5).map((_, i) => (
              <button key={i} onClick={() => setPage(i + 1)}
                className={`w-8 h-8 rounded-lg text-sm ${page === i + 1 ? 'bg-[var(--primary)] text-white' : 'glass hover:bg-white/5'}`}>
                {i + 1}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg glass text-sm disabled:opacity-30">→</button>
          </div>
        </div>
      )}
    </Card3DGlass>
  );
}

// ── Command Palette ────────────────────────────────────────

function CommandPalette({ onClose, commands }) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
    const handler = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const filtered = commands.filter(c =>
    c.label.toLowerCase().includes(query.toLowerCase()) ||
    c.category.toLowerCase().includes(query.toLowerCase())
  );

  const grouped = filtered.reduce((acc, c) => { (acc[c.category] ||= []).push(c); return acc; }, {});

  const handleKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex(i => Math.min(filtered.length - 1, i + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex(i => Math.max(0, i - 1)); }
    if (e.key === 'Enter' && filtered[selectedIndex]) { filtered[selectedIndex].action(); onClose?.(); }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-[15vh]" onClick={onClose}>
      <div className="w-full max-w-lg bg-[var(--surface)] rounded-2xl shadow-2xl border border-white/10 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center gap-3 p-4 border-b border-white/5">
          <span className="text-xl">🔍</span>
          <input ref={inputRef} value={query} onChange={e => { setQuery(e.target.value); setSelectedIndex(0); }}
            onKeyDown={handleKey} placeholder="Type a command..."
            className="flex-1 bg-transparent outline-none text-[var(--text)] placeholder:text-[var(--muted)]" />
          <kbd className="text-xs px-2 py-1 rounded bg-white/10 text-[var(--muted)]">ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {Object.entries(grouped).map(([cat, cmds]) => (
            <div key={cat}>
              <p className="px-3 py-1.5 text-xs font-semibold text-[var(--muted)] uppercase">{cat}</p>
              {cmds.map((cmd, i) => {
                const idx = filtered.indexOf(cmd);
                return (
                  <button key={cmd.label} onClick={() => { cmd.action(); onClose?.(); }}
                    className={`w-full text-left flex items-center gap-3 px-3 py-2.5 rounded-xl transition ${idx === selectedIndex ? 'bg-[var(--primary)]/20 text-[var(--primary)]' : 'hover:bg-white/5'}`}>
                    <span>{cmd.icon}</span>
                    <span className="flex-1 text-sm">{cmd.label}</span>
                    {cmd.shortcut && <kbd className="text-xs px-1.5 py-0.5 rounded bg-white/10 text-[var(--muted)]">{cmd.shortcut}</kbd>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Theme Customizer ───────────────────────────────────────

function ThemeCustomizer() {
  const { theme, setTheme, mode, toggleMode } = useTheme();
  const [localColors, setLocalColors] = useState({});

  return (
    <Card3DGlass className="!p-6">
      <h3 className="font-bold text-lg mb-6">🎨 Theme Customizer</h3>

      <div className="space-y-5">
        <div>
          <label className="label">Preset Theme</label>
          <div className="grid grid-cols-5 gap-2">
            {Object.entries(THEMES).map(([key, t]) => (
              <button key={key} onClick={() => setTheme(key)}
                className={`p-2 rounded-xl text-xs transition-all ${theme === key ? 'ring-2 ring-[var(--primary)] scale-110' : 'opacity-70 hover:opacity-100'}`}
                style={{ background: t.gradient }}>
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Mode</label>
          <div className="flex gap-2">
            <Button3D variant={mode === 'dark' ? 'primary' : 'secondary'} onClick={() => {}} className="flex-1">🌙 Dark</Button3D>
            <Button3D variant={mode === 'light' ? 'primary' : 'secondary'} onClick={toggleMode} className="flex-1">☀️ Light</Button3D>
          </div>
        </div>

        <div>
          <label className="label">Border Radius</label>
          <input type="range" min="0" max="24" defaultValue="12" className="w-full accent-[var(--primary)]" />
        </div>

        <div>
          <label className="label">Animation Speed</label>
          <div className="flex gap-2">
            {['Slow', 'Normal', 'Fast', 'Off'].map(s => (
              <button key={s} className={`flex-1 px-3 py-1.5 rounded-lg text-xs glass ${s === 'Normal' ? 'bg-[var(--primary)]/20 text-[var(--primary)]' : ''}`}>{s}</button>
            ))}
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <Button3D variant="primary" className="flex-1">Save Theme</Button3D>
          <Button3D variant="secondary" className="flex-1">Reset</Button3D>
        </div>
      </div>
    </Card3DGlass>
  );
}

// ── Modal Premium ──────────────────────────────────────────

export function ModalPremium({ open, onClose, children, size = 'md', title }) {
  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl', fullscreen: 'max-w-[95vw] h-[90vh]' };

  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn" onClick={onClose}>
      <div onClick={e => e.stopPropagation()} className={`${sizes[size]} w-full bg-[var(--surface)] rounded-2xl shadow-2xl border border-white/10 animate-scaleIn overflow-hidden`}>
        {title && (
          <div className="flex items-center justify-between p-6 border-b border-white/5">
            <h3 className="font-bold text-lg">{title}</h3>
            <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-white/5 flex items-center justify-center">×</button>
          </div>
        )}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: size === 'fullscreen' ? '80vh' : '60vh' }}>{children}</div>
      </div>
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────

export function EmptyState({ icon, title, description, action, onAction }) {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4 animate-float">{icon || '📭'}</div>
      <h3 className="text-xl font-bold mb-2">{title || 'Nothing here yet'}</h3>
      <p className="text-[var(--muted)] mb-6 max-w-md mx-auto">{description || 'Get started by creating your first item.'}</p>
      {action && onAction && (
        <Button3DRipple onClick={onAction}>{action}</Button3DRipple>
      )}
    </div>
  );
}

// ── Notification Center ────────────────────────────────────

export function NotificationCenter({ notifications }) {
  const [open, setOpen] = useState(false);
  const unread = notifications?.filter(n => !n.read)?.length || 0;

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative p-2 rounded-xl hover:bg-white/5 transition">
        🔔
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-bounce">{unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-96 bg-[var(--surface)] rounded-2xl shadow-2xl border border-white/10 overflow-hidden z-50 animate-fadeIn">
          <div className="p-4 border-b border-white/5 flex items-center justify-between">
            <h4 className="font-bold">Notifications</h4>
            <button onClick={() => setOpen(false)} className="text-xs text-[var(--primary)]">Clear all</button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {!notifications?.length ? (
              <div className="text-center py-8 text-[var(--muted)] text-sm">No notifications</div>
            ) : notifications.map(n => (
              <div key={n.id} className={`p-3 border-b border-white/3 hover:bg-white/5 transition ${n.read ? 'opacity-50' : ''}`}>
                <p className="text-sm">{n.message}</p>
                <p className="text-xs text-[var(--muted)] mt-1">{new Date(n.created_at).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Context Menu ───────────────────────────────────────────

export function ContextMenu({ x, y, items, onClose }) {
  useEffect(() => {
    const h = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute bg-[var(--surface)] rounded-xl shadow-2xl border border-white/10 py-2 min-w-48 animate-fadeIn"
        style={{ left: x, top: y }}>
        {items.map((item, i) => (
          <button key={i} onClick={() => { item.action?.(); onClose?.(); }}
            className={`w-full text-left flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/5 transition ${item.danger ? 'text-red-400' : 'text-[var(--text)]'}`}>
            {item.icon && <span>{item.icon}</span>}
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Profile Dropdown ───────────────────────────────────────

export function ProfileDropdown() {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 hover:bg-white/5 rounded-xl p-1.5 transition">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">AD</div>
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-56 bg-[var(--surface)] rounded-xl shadow-2xl border border-white/10 py-2 z-50 animate-fadeIn">
          <div className="px-4 py-3 border-b border-white/5">
            <p className="font-semibold text-sm">Admin User</p>
            <p className="text-xs text-[var(--muted)]">admin@bookme.app</p>
            <span className="inline-block mt-1 text-xs px-2 py-0.5 rounded-full bg-[var(--primary)]/20 text-[var(--primary)]">Super Admin</span>
          </div>
          {[['👤','Profile'],['⚙️','Settings'],['🎨','Themes'],['🔒','Security'],['❓','Help']].map(([icon, label]) => (
            <button key={label} className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/5 transition">
              <span>{icon}</span>{label}
            </button>
          ))}
          <div className="border-t border-white/5 mt-1 pt-1">
            <button className="w-full text-left flex items-center gap-2 px-4 py-2 text-sm text-red-400 hover:bg-white/5 transition">🚪 Logout</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Breadcrumb Nav ─────────────────────────────────────────

export function BreadcrumbNav({ items }) {
  return (
    <nav className="flex items-center gap-2 text-sm">
      {items.map((item, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="text-[var(--muted)] text-xs">›</span>}
          {i === items.length - 1 ? (
            <span className="text-[var(--primary)] font-medium">{item.label}</span>
          ) : (
            <a href={item.href} className="text-[var(--muted)] hover:text-[var(--text)] transition">{item.label}</a>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

// ── Form Builder ───────────────────────────────────────────

function FormBuilder() {
  const [fields, setFields] = useState([]);
  const [drag, setDrag] = useState(null);
  const fieldTypes = [
    { type: 'text', icon: '📝', label: 'Text' },
    { type: 'email', icon: '📧', label: 'Email' },
    { type: 'phone', icon: '📞', label: 'Phone' },
    { type: 'textarea', icon: '📋', label: 'Text Area' },
    { type: 'select', icon: '📋', label: 'Dropdown' },
    { type: 'date', icon: '📅', label: 'Date' },
    { type: 'file', icon: '📎', label: 'File' },
    { type: 'rating', icon: '⭐', label: 'Rating' },
  ];

  const addField = (type) => setFields(prev => [...prev, { id: Date.now() + Math.random(), type, label: fieldTypes.find(f => f.type === type)?.label || type }]);

  return (
    <div>
      <div className="flex gap-2 mb-6 flex-wrap">
        {fieldTypes.map(ft => (
          <button key={ft.type} onClick={() => addField(ft.type)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass text-sm hover:bg-white/5 transition hover:scale-105 active:scale-95">
            <span>{ft.icon}</span>{ft.label}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {fields.map((f, i) => (
          <Card3D key={f.id} draggable onDragStart={(e) => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => {
            if (drag === null || drag === i) return;
            const arr = [...fields]; [arr[drag], arr[i]] = [arr[i], arr[drag]]; setFields(arr); setDrag(null);
          }} className="!p-4 flex items-center gap-4">
            <span className="text-gray-400 cursor-grab">⋮⋮</span>
            <span className="text-2xl">{fieldTypes.find(t => t.type === f.type)?.icon || '📝'}</span>
            <div className="flex-1">
              <input className="bg-transparent border-b border-white/10 outline-none text-sm py-1 w-full" defaultValue={f.label} />
            </div>
            <button onClick={() => setFields(fields.filter(ff => ff.id !== f.id))} className="text-red-400 text-sm">🗑️</button>
          </Card3D>
        ))}
      </div>
      {fields.length === 0 && <EmptyState icon="📋" title="No form fields" description="Use the buttons above to add fields." />}
    </div>
  );
}

// ── Page Builder ───────────────────────────────────────────

function PageBuilder() {
  const [sections, setSections] = useState([]);
  const [selected, setSelected] = useState(null);

  const sectionTypes = [
    { type: 'hero', icon: '🏠', label: 'Hero' },
    { type: 'features', icon: '⭐', label: 'Features' },
    { type: 'pricing', icon: '💰', label: 'Pricing' },
    { type: 'testimonials', icon: '💬', label: 'Testimonials' },
    { type: 'faq', icon: '❓', label: 'FAQ' },
    { type: 'contact', icon: '📋', label: 'Contact' },
    { type: 'gallery', icon: '🖼️', label: 'Gallery' },
    { type: 'cta_banner', icon: '📢', label: 'CTA' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2">
        <div className="flex gap-2 mb-4 flex-wrap">
          {sectionTypes.map(s => (
            <button key={s.type} onClick={() => setSections([...sections, { id: Date.now() + Math.random(), type: s.type }])}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl glass text-sm hover:bg-white/5 transition hover:scale-105 active:scale-95">
              <span>{s.icon}</span>{s.label}
            </button>
          ))}
        </div>
        <div className="space-y-4">
          {sections.map((s, i) => (
            <Card3D key={s.id} onClick={() => setSelected(s)}
              className={`!p-5 cursor-pointer ${selected?.id === s.id ? 'ring-2 ring-[var(--primary)]' : ''}`}>
              <div className="flex items-center gap-3">
                <span className="text-2xl">{sectionTypes.find(st => st.type === s.type)?.icon}</span>
                <span className="font-medium capitalize">{s.type.replace('_', ' ')}</span>
                <span className="text-xs text-[var(--muted)] ml-auto">#{i + 1}</span>
              </div>
            </Card3D>
          ))}
        </div>
      </div>
      <div>
        <Card3DGlass>
          <h4 className="font-bold mb-4">Properties</h4>
          {selected ? (
            <div className="space-y-4">
              <div><label className="label">Section ID</label><input className="input bg-white/5" value={selected.id} readOnly /></div>
              <div><label className="label">Type</label><input className="input bg-white/5" value={selected.type} readOnly /></div>
              <div><label className="label">Animation</label>
                <select className="input bg-white/5"><option>fadeInUp</option><option>slideUp</option><option>scaleIn</option><option>bounceIn</option></select>
              </div>
              <Button3D variant="secondary" className="w-full" onClick={() => setSections(sections.filter(s => s.id !== selected.id))}>Delete Section</Button3D>
            </div>
          ) : <p className="text-sm text-[var(--muted)]">Select a section to edit properties.</p>}
        </Card3DGlass>
      </div>
    </div>
  );
}

// ── Settings Page ──────────────────────────────────────────

function SettingsPage() {
  const [activeTab, setActiveTab] = useState('general');
  const [saved, setSaved] = useState(false);

  const tabs = [
    { id: 'general', label: 'General', icon: '⚙️' },
    { id: 'email', label: 'Email', icon: '📧' },
    { id: 'security', label: 'Security', icon: '🔒' },
    { id: 'billing', label: 'Billing', icon: '💳' },
    { id: 'integrations', label: 'Integrations', icon: '🔌' },
  ];

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Settings</h2>
      <div className="flex gap-1 mb-6 p-1 rounded-xl glass w-fit">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${activeTab === t.id ? 'bg-[var(--primary)] text-white' : 'hover:bg-white/5'}`}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>
      <Card3DGlass className="max-w-2xl">
        {activeTab === 'general' && (
          <div className="space-y-4">
            <div><label className="label">Site Name</label><input className="input" defaultValue="BookMe" /></div>
            <div><label className="label">Site URL</label><input className="input" defaultValue="https://bookme.app" /></div>
            <div><label className="label">Timezone</label>
              <select className="input"><option>UTC</option><option>America/New_York</option><option>Europe/London</option><option>Asia/Tokyo</option></select>
            </div>
            <div><label className="label">Language</label>
              <select className="input"><option>English</option><option>Spanish</option><option>French</option><option>German</option></select>
            </div>
          </div>
        )}
        {activeTab === 'email' && (
          <div className="space-y-4">
            <div><label className="label">SMTP Host</label><input className="input" placeholder="smtp.gmail.com" /></div>
            <div><label className="label">SMTP Port</label><input className="input" type="number" placeholder="587" /></div>
            <div><label className="label">From Email</label><input className="input" type="email" /></div>
          </div>
        )}
        {activeTab === 'security' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div><p className="font-medium">Two-Factor Authentication</p><p className="text-xs text-[var(--muted)]">Add extra security to your account</p></div>
              <div className="w-12 h-6 bg-[var(--primary)] rounded-full relative cursor-pointer"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow" /></div>
            </div>
            <div className="flex items-center justify-between">
              <div><p className="font-medium">Login Notifications</p><p className="text-xs text-[var(--muted)]">Get notified of new logins</p></div>
              <div className="w-12 h-6 bg-[var(--primary)] rounded-full relative cursor-pointer"><div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow" /></div>
            </div>
          </div>
        )}
        {activeTab === 'billing' && (
          <div className="space-y-4">
            <div><label className="label">Currency</label>
              <select className="input"><option>USD ($)</option><option>EUR (€)</option><option>GBP (£)</option><option>INR (₹)</option></select>
            </div>
            <div><label className="label">Tax Rate (%)</label><input className="input" type="number" placeholder="0" /></div>
          </div>
        )}
        {activeTab === 'integrations' && (
          <div className="space-y-4">
            {[['Stripe', '💳', 'Connected'], ['WhatsApp', '📱', 'Not Connected'], ['Google Calendar', '📆', 'Connected'], ['Zoom', '🎥', 'Not Connected']].map(([name, icon, status]) => (
              <div key={name} className="flex items-center justify-between p-4 rounded-xl glass">
                <div className="flex items-center gap-3"><span className="text-2xl">{icon}</span><span className="font-medium">{name}</span></div>
                <span className={`text-xs px-2.5 py-1 rounded-full ${status === 'Connected' ? 'bg-green-500/10 text-green-400' : 'bg-gray-500/10 text-gray-400'}`}>{status}</span>
              </div>
            ))}
          </div>
        )}
        <div className="mt-6 flex gap-3">
          <Button3DRipple onClick={handleSave}>{saved ? '✓ Saved!' : 'Save Changes'}</Button3DRipple>
          <Button3D variant="secondary">Reset</Button3D>
        </div>
      </Card3DGlass>
    </div>
  );
}

// ── Media Manager ──────────────────────────────────────────

function MediaManager() {
  const [view, setView] = useState('grid');
  const files = Array.from({ length: 12 }, (_, i) => ({
    id: i, url: `https://picsum.photos/400/300?random=${i + 50}`, name: `image-${i + 1}.jpg`, size: Math.floor(Math.random() * 2000 + 100) + 'KB',
  }));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-lg">📁 Media Library</h3>
        <div className="flex gap-2">
          <button onClick={() => setView('grid')} className={`p-2 rounded-lg ${view === 'grid' ? 'bg-[var(--primary)]/20 text-[var(--primary)]' : 'glass'}`}>⊞</button>
          <button onClick={() => setView('list')} className={`p-2 rounded-lg ${view === 'list' ? 'bg-[var(--primary)]/20 text-[var(--primary)]' : 'glass'}`}>☰</button>
          <Button3D variant="primary" className="text-sm">Upload</Button3D>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {files.map(f => (
            <Card3D key={f.id} className="!p-0 overflow-hidden cursor-pointer">
              <div className="aspect-square bg-[var(--surface)]">
                <img src={f.url} alt={f.name} loading="lazy" className="w-full h-full object-cover" />
              </div>
              <div className="!p-3"><p className="text-sm font-medium truncate">{f.name}</p><p className="text-xs text-[var(--muted)]">{f.size}</p></div>
            </Card3D>
          ))}
        </div>
      ) : (
        <Card3DGlass>
          <div className="space-y-2">
            {files.map(f => (
              <div key={f.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-white/5 transition">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-[var(--surface)]"><img src={f.url} className="w-full h-full object-cover" /></div>
                <div className="flex-1"><p className="text-sm font-medium">{f.name}</p><p className="text-xs text-[var(--muted)]">{f.size}</p></div>
                <div className="flex gap-1">
                  <button className="p-2 hover:bg-white/5 rounded-lg transition">📋</button>
                  <button className="p-2 hover:bg-white/5 rounded-lg transition">🗑️</button>
                </div>
              </div>
            ))}
          </div>
        </Card3DGlass>
      )}
    </div>
  );
}

// ── Premium Admin Exports ──────────────────────────────────

export { AdminLayout, AdminDashboard, PremiumDataTable, FormBuilder, PageBuilder, MediaManager, SettingsPage };
