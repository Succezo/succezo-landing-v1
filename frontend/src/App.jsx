import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, Outlet, useParams } from 'react-router-dom';
import { TemplateGallery, ThemeEditor, AnimationPanel, EnhancedSectionEditor,
  CounterManager, FaqManager, PricingManager, GalleryManager, TeamManager,
  TestimonialManager, PopupManager, VideoSectionEditor, CountdownSectionEditor,
  CustomCodeEditor, SeoEditor, FormBuilder, MediaLibrary, NewSectionTypeModal } from './components-enhanced.jsx';
const IndustryTemplateBuilder = React.lazy(() => import('./components-industry-template-builder.jsx'));
import { SearchBar, SearchResults, SearchFilters, SearchAnalytics, SearchIndexManager, SearchPage } from './components-search.jsx';
import { NotificationCenter, WorkflowBuilder, WebhooksManager, APIManager, AIChatbot, AIContentGenerator, WebhookLogs } from './components-integrations.jsx';
import {
  CrmDashboard, CrmLeads, CrmDeals, CrmTasks, CrmContacts, CrmCompanies,
  CrmCalendar, CrmAdmin, CrmReports
} from './components-crm.jsx';
import {
  AnalyticsPage, SequencesPage, WorkflowsPage, BantScoring, TargetsPage,
  WebhooksPage, SavedViewsPage, CustomFieldsPage, RemindersPage, ActivityLogPage,
  NotificationsPanel
} from './components-crm-advanced.jsx';
import {
  BlogManager, BlogCategories, BlogComments,
  GalleryManager as CmsGalleryManager,
  ProductsManager,
  MarketingDashboard, MarketingCampaigns, MarketingChannels, MarketingTemplates, MarketingAutomations, SMSLogs,
  UICustomizer
} from './components-cms-marketing-ui.jsx';
import {
  AdvancedTemplates, PageVersions, ABTests, PageLanguages, FontsManager, GlobalPageCSS,
  ServicesManager, StaffManager, SchedulesManager, TimeOffManager, WaitlistManager,
  ChatWidgetsManager, CannedResponsesManager, ChatTagsManager, BotFlowsManager,
  WAContactsManager, WATemplatesManager, QuickRepliesManager, WAFlowsManager, WAQRCodes,
  FormTemplatesManager, MediaLibraryEnhanced,
  CouponsManager, TaxRatesManager, InvoicesManager,
  AdminRolesManager, AdminUsersManager, AuditLogsViewer, AdminExportImport
} from './components-enhancements.jsx';

// v3 NEW FEATURES
const FormWizardBuilder = React.lazy(() => import('./components-form-wizard.jsx'));
const MeetingManagement = React.lazy(() => import('./components-meetings.jsx'));
const StaffManagement = React.lazy(() => import('./components-staff.jsx'));
const InvoiceManagement = React.lazy(() => import('./components-invoices.jsx'));
const SurveyManagement = React.lazy(() => import('./components-surveys.jsx'));
const ABTestingPanel = React.lazy(() => import('./components-ab-testing.jsx'));
const NotificationPreferences = React.lazy(() => import('./components-notification-preferences.jsx'));

// v4 VOIP / FUNNEL / BLOG ENHANCED
const VoipDashboard = React.lazy(() => import('./components-voip.jsx'));
const FunnelDashboard = React.lazy(() => import('./components-funnels.jsx'));
const BlogEnhanced = React.lazy(() => import('./components-blog-enhanced.jsx'));

// v5 SECURITY LAYER
const SecurityDashboard = React.lazy(() => import('./components-security.jsx'));
const IntegrationsHub = React.lazy(() => import('./components-integrations-hub.jsx'));
const OnboardingWizard = React.lazy(() => import('./components-onboarding.jsx'));
const InventoryWarehouse = React.lazy(() => import('./components-inventory-warehouse.jsx'));
const POSSystem = React.lazy(() => import('./components-pos-system.jsx'));
const SalesMarketing = React.lazy(() => import('./components-sales-marketing.jsx'));
const PharmaDomain = React.lazy(() => import('./components-pharma-domain.jsx'));
import SocialMediaHub from './components-social-media.jsx';
import SocialMediaAdvanced from './components-social-advanced.jsx';
import SetupWizard from './components-setup-wizard.jsx';
import EcommercePanel from './components-ecommerce.jsx';
import SEOSuite from './components-seo-suite.jsx';
import AnalyticsDashboard from './components-analytics-advanced.jsx';
import CRM360 from './components-crm-360.jsx';
import IntegrationStatus from './IntegrationStatus.jsx';
const GoogleBusinessPanel = import.meta.env.DEV
  ? React.lazy(() => import('./components-google-business.jsx'))
  : () => <IntegrationStatus category="google" />;

// v5 LOGIN + CONTROL CENTER
import EnhancedLoginPage from './components-login-enhanced.jsx';
import ControlCenter from './components-control-center.jsx';

// MISSING FEATURES
import { ToastProvider, ConfirmProvider, NotFoundPage, MaintenancePage, PrivacyPage, TermsPage, DarkModeToggle, ErrorBoundary } from './components-missing-features.jsx';
import PublicBookingPage from './components-public-booking.jsx';
import LandingPreviewPage from './pages-landing-preview.jsx';
import TeamManagement from './components-team-management.jsx';
import CampaignManager from './components-campaign-manager.jsx';
import BackupManager from './components-backup-manager.jsx';
import IntegrationsPanel from './components-integrations-panel.jsx';
import MaintenanceToggle from './components-maintenance-toggle.jsx';
import InviteAcceptPage from './pages-invite-accept.jsx';
import CustomerPortal from './pages-customer-portal.jsx';
const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

// ── Auth Context ───────────────────────────────────────────
const AuthContext = createContext(null);

function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    const storage = sessionStorage.getItem('bookme_token') ? sessionStorage : localStorage;
    try { return storage.getItem('bookme_token') ? JSON.parse(storage.getItem('bookme_admin')) : null; }
    catch { return null; }
  });
  const [token, setToken] = useState(() => (sessionStorage.getItem('bookme_token') || localStorage.getItem('bookme_token')));

  const login = async (email, password) => {
    const r = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const d = await r.json();
    if (r.ok) {
      setAdmin(d.admin); setToken(d.token);
      localStorage.setItem('bookme_admin', JSON.stringify(d.admin));
      localStorage.setItem('bookme_token', d.token);
      return true;
    }
    return d.error || 'Login failed';
  };

  const startSession = (data, remember) => {
    if (!data.token || !data.admin?.id) throw new Error('Incomplete sign-in response');
    const storage = remember ? localStorage : sessionStorage;
    const previous = remember ? sessionStorage : localStorage;
    previous.removeItem('bookme_token');
    previous.removeItem('bookme_admin');
    storage.setItem('bookme_token', data.token);
    storage.setItem('bookme_admin', JSON.stringify(data.admin));
    setAdmin(data.admin);
    setToken(data.token);
  };

  const logout = () => {
    setAdmin(null); setToken(null);
    localStorage.removeItem('bookme_admin');
    localStorage.removeItem('bookme_token');
    sessionStorage.removeItem('bookme_token');
    sessionStorage.removeItem('bookme_admin');
  };

  return (
    <AuthContext.Provider value={{ admin, token, login, logout, startSession }}>
      {children}
    </AuthContext.Provider>
  );
}

function useAuth() { return useContext(AuthContext); }

// ── API helper ─────────────────────────────────────────────
function useApi() {
  const { token } = useAuth();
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
      // Token expired
      localStorage.removeItem('bookme_admin');
      localStorage.removeItem('bookme_token');
    sessionStorage.removeItem('bookme_token');
    sessionStorage.removeItem('bookme_admin');
      window.location.href = '/login';
    }
    return r;
  }, [token]);
}

// ── Layout ─────────────────────────────────────────────────
function Sidebar({ children }) {
  const { admin, logout } = useAuth();
  const location = useLocation();
  const [showNotif, setShowNotif] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = (sessionStorage.getItem('bookme_token') || localStorage.getItem('bookme_token'));
    if (token) fetch('/api/crm/notifications', { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.json()).then(d => setNotifCount(d.filter(n => !n.read_at).length));
  }, []);

  // Close mobile nav on route change
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  const isActive = (p) => location.pathname === p || location.pathname.startsWith(p + '/');

  const nav = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/pages', label: 'Landing Pages', icon: '📄' },
    { path: '/bookings', label: 'Bookings', icon: '📅' },
    { path: '/chats', label: 'Live Chat', icon: '💬' },
    { path: '/leads', label: 'Leads', icon: '🎯' },
    { path: '/search', label: 'Search', icon: '🔍' },
    { path: '/payments', label: 'Payments', icon: '💳' },
    { path: '/shipments', label: 'Shipments', icon: '📦' },
    { path: '/blog', label: 'Blog CMS', icon: '📝' },
    { path: '/gallery', label: 'Gallery', icon: '🖼️' },
    { path: '/products', label: 'Products', icon: '📦' },
    { path: '/marketing', label: 'Marketing', icon: '📢' },
    { path: '/ui-customize', label: 'UI Customize', icon: '🎨' },
    { path: '/crm', label: 'CRM', icon: '🏢' },
    { path: '/integrations', label: 'Integrations', icon: '🔌' },
    { path: '/security', label: 'Security', icon: '🛡️' },
    { path: '/notifications', label: 'Notifications', icon: '🔔' },
    { path: '/workflows', label: 'Workflows', icon: '⚡' },
    { path: '/webhooks', label: 'Webhooks', icon: '🪝' },
    { path: '/api-keys', label: 'API Keys', icon: '🔑' },
    { path: '/ai-chatbot', label: 'AI Chatbot', icon: '🤖' },
    { path: '/ai-content', label: 'AI Content', icon: '✨' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
    // v3 NEW FEATURES
    { path: '/form-wizards', label: 'Form Builder', icon: '📋' },
    { path: '/meetings', label: 'Meetings', icon: '📅' },
    { path: '/staff-management', label: 'Staff', icon: '👥' },
    { path: '/invoices-management', label: 'Invoices', icon: '🧾' },
    { path: '/surveys', label: 'Surveys', icon: '📊' },
    { path: '/ab-testing', label: 'A/B Tests', icon: '🧪' },
    { path: '/notification-settings', label: 'Notifications', icon: '🔔' },
    { path: '/inventory', label: 'Inventory', icon: '📦' },
    { path: '/pos', label: 'Point of Sale', icon: '💰' },
    { path: '/marketing', label: 'Marketing', icon: '📢' },
    { path: '/pharma', label: 'Pharmacy', icon: '💊' },
    { path: '/industry-templates', label: 'Industry Templates', icon: '🏭' },
    { path: '/social-media', label: 'Social Media', icon: '📱' },
    { path: '/social-advanced', label: 'Social Advanced', icon: '🚀' },
    { path: '/integrations', label: 'Integrations', icon: '🔌' },
    { path: '/omnichannel', label: 'Omnichannel', icon: '📡' },
    { path: '/ecommerce', label: 'E-Commerce', icon: '🛒' },
    { path: '/seo-suite', label: 'SEO Suite', icon: '🔍' },
    { path: '/analytics-advanced', label: 'Analytics', icon: '📊' },
    { path: '/crm-360', label: 'CRM 360°', icon: '🎯' },
    { path: '/google-business', label: 'Google Business', icon: '⭐' },
  ];

  return (
    <div className="flex h-screen">
      {/* Mobile hamburger */}
      <div className="md:hidden fixed top-3 left-3 z-[9995]">
        <button onClick={() => setMobileOpen(true)} className="p-2 bg-gray-900 text-white rounded-lg shadow-lg">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {/* Mobile overlay nav */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[9990] md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 h-full bg-gray-900 text-white flex flex-col animate-slide-in">
            <div className="p-5 border-b border-gray-800 flex justify-between items-center">
              <h1 className="text-xl font-bold">🚀 BookMe</h1>
              <button onClick={() => setMobileOpen(false)} className="p-1 text-gray-400 hover:text-white">✕</button>
            </div>
            <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
              {nav.map(item => (
                <Link key={item.path} to={item.path}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm ${isActive(item.path) ? 'bg-brand-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
                  <span>{item.icon}</span><span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 bg-gray-900 text-white flex-col shrink-0">
        <div className="p-5 border-b border-gray-800">
          <h1 className="text-xl font-bold tracking-tight">🚀 BookMe</h1>
          <p className="text-xs text-gray-400 mt-1">Landing Page Platform</p>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {nav.map(item => (
            <Link key={item.path} to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${isActive(item.path) ? 'bg-brand-600 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}>
              <span>{item.icon}</span><span>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-sm font-bold">
              {(admin?.name || admin?.email || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{admin?.name || 'Admin'}</p>
              <p className="text-xs text-gray-400 truncate">{admin?.email}</p>
            </div>
            <button onClick={() => setShowNotif(true)} className="relative text-gray-400 hover:text-white p-1">
              <span>🔔</span>
              {notifCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">{notifCount}</span>}
            </button>
            <DarkModeToggle />
            <button onClick={logout} className="text-gray-400 hover:text-white transition text-sm" title="Logout">↪</button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="p-6 lg:p-8 max-w-7xl">
          {/* Mobile header spacer */}
          <div className="md:hidden h-6" />
          {children}
        </div>
      </main>
    </div>
  );
}

// ── Protected Route ────────────────────────────────────────
function Protected({ children }) {
  const { admin } = useAuth();
  if (!admin) return <Navigate to="/login" replace />;
  return children;
}

// ── Pages ──────────────────────────────────────────────────

function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    const result = await login(email, password);
    if (result === true) window.location.href = '/dashboard';
    else { setError(result); setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-600 via-brand-700 to-indigo-800">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4">
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">🚀</div>
          <h1 className="text-2xl font-bold text-gray-900">BookMe Admin</h1>
          <p className="text-gray-500 text-sm mt-1">Sign in to manage your landing pages</p>
        </div>
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="label">Password</label>
            <input className="input" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full justify-center py-3">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}

function DashboardPage() {
  const api = useApi();
  const [stats, setStats] = useState({ pages: 0, bookings: 0, chats: 0, leads: 0 });
  const [pages, setPages] = useState([]);
  const [recentBookings, setRecentBookings] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const pR = await api('/pages');
    const pages = pR.ok ? await pR.json() : [];
    setPages(pages);

    let totalBookings = 0, totalChats = 0, totalLeads = 0;
    const recent = [];
    for (const page of pages.slice(0, 3)) {
      const bR = await api(`/${page.id}/bookings?limit=5`);
      if (bR.ok) {
        const bs = await bR.json();
        totalBookings += bs.length;
        bs.forEach(b => recent.push({ ...b, pageTitle: page.title }));
      }
      const cR = await api(`/${page.id}/chats`);
      if (cR.ok) { const cs = await cR.json(); totalChats += cs.length; }
      const lR = await api(`/${page.id}/submissions`);
      if (lR.ok) { const ls = await lR.json(); totalLeads += ls.length; }
    }
    setStats({ pages: pages.length, bookings: totalBookings, chats: totalChats, leads: totalLeads });
    recent.sort((a, b) => (b.date || '') > (a.date || '') ? 1 : -1);
    setRecentBookings(recent.slice(0, 8));
  }

  const statCards = [
    { label: 'Landing Pages', value: stats.pages, icon: '📄', color: 'bg-blue-50 text-blue-700 border-blue-200' },
    { label: 'Total Bookings', value: stats.bookings, icon: '📅', color: 'bg-green-50 text-green-700 border-green-200' },
    { label: 'Chat Sessions', value: stats.chats, icon: '💬', color: 'bg-purple-50 text-purple-700 border-purple-200' },
    { label: 'Form Leads', value: stats.leads, icon: '🎯', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Dashboard</h2>
      <p className="text-gray-500 text-sm mb-6">Welcome back! Here's your platform overview.</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(s => (
          <div key={s.label} className={`card p-5 border ${s.color}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium opacity-70 uppercase tracking-wider">{s.label}</p>
                <p className="text-3xl font-bold mt-1">{s.value}</p>
              </div>
              <span className="text-3xl">{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h3 className="font-semibold text-gray-900 mb-4">Recent Bookings</h3>
        {recentBookings.length === 0 ? (
          <p className="text-gray-400 text-sm py-4 text-center">No bookings yet. Create a landing page to get started.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Visitor</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Page</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Time</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr></thead>
              <tbody>
                {recentBookings.map(b => (
                  <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{b.visitor_name}</td>
                    <td className="py-3 px-4 text-gray-500">{b.pageTitle}</td>
                    <td className="py-3 px-4">{b.date}</td>
                    <td className="py-3 px-4">{b.time_slot}</td>
                    <td className="py-3 px-4"><span className={`badge ${b.status === 'confirmed' ? 'badge-green' : b.status === 'cancelled' ? 'badge-red' : 'badge-yellow'}`}>{b.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function PagesPage() {
  const api = useApi();
  const [pages, setPages] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ title: '', slug: '' });
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState([]);

  useEffect(() => { loadPages(); }, []);

  async function loadPages() {
    const r = await api('/pages');
    if (r.ok) setPages(await r.json());
  }

  const createPage = async (e) => {
    e.preventDefault();
    await api('/pages', { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false); setFormData({ title: '', slug: '' });
    loadPages();
  };

  const createFromTemplate = async (templateId) => {
    const title = prompt('Page title:') || 'My Page';
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const r = await api('/pages/from-template', { method: 'POST', body: JSON.stringify({ template_id: templateId, title, slug }) });
    if (r.ok) { setShowTemplates(false); loadPages(); }
  };

  const togglePublish = async (page) => {
    await api(`/${page.id}`, { method: 'PUT', body: JSON.stringify({ ...page, is_published: !page.is_published }) });
    loadPages();
  };

  const deletePage = async (id) => {
    if (!confirm('Delete this page and all its data?')) return;
    await api(`/${id}`, { method: 'DELETE' });
    loadPages();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div><h2 className="text-2xl font-bold text-gray-900">Landing Pages</h2>
          <p className="text-gray-500 text-sm">Create and manage your landing pages</p></div>
        <div className="flex gap-2">
          <button onClick={() => setShowTemplates(true)} className="btn btn-secondary">🎨 Templates</button>
          <button onClick={() => setShowForm(!showForm)} className="btn btn-primary">+ New Page</button>
        </div>
      </div>

      {showTemplates && (
        <div className="mb-8">
          <TemplateGallery onSelect={(tpl) => { createFromTemplate(tpl.id); }} />
        </div>
      )}

      {showForm && (
        <form onSubmit={createPage} className="card p-6 mb-6 space-y-4">
          <h3 className="font-semibold">Create New Landing Page</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">Page Title</label>
              <input className="input" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} placeholder="My Awesome Page" required /></div>
            <div><label className="label">URL Slug</label>
              <input className="input" value={formData.slug} onChange={e => setFormData({...formData, slug: e.target.value.replace(/[^a-z0-9-]/g, '')})} placeholder="my-awesome-page" required /></div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary">Create Page</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {pages.map(page => (
          <div key={page.id} className="card p-5 hover:shadow-md transition">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-gray-900">{page.title}</h3>
                <p className="text-sm text-gray-500 mt-1">/{page.slug}</p>
              </div>
              <span className={`badge ${page.is_published ? 'badge-green' : 'badge-yellow'}`}>
                {page.is_published ? 'Published' : 'Draft'}
              </span>
            </div>
            <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
              <Link to={`/pages/${page.id}`} className="btn btn-secondary btn-sm flex-1 justify-center">✏️ Edit</Link>
              <button onClick={() => togglePublish(page)} className="btn btn-secondary btn-sm">
                {page.is_published ? 'Unpublish' : 'Publish'}
              </button>
              <button onClick={() => deletePage(page.id)} className="btn btn-danger btn-sm">🗑️</button>
            </div>
          </div>
        ))}
        {pages.length === 0 && (
          <div className="col-span-full text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">📄</div>
            <p>No landing pages yet. Create your first one!</p>
          </div>
        )}
      </div>
    </div>
  );
}

function PageEditorPage() {
  const api = useApi();
  const { id } = useParams();
  const [page, setPage] = useState(null);
  const [sections, setSections] = useState([]);
  const [services, setServices] = useState([]);
  const [widget, setWidget] = useState(null);
  const [activeTab, setActiveTab] = useState('content');
  const [loading, setLoading] = useState(true);
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [editingAnimationFor, setEditingAnimationFor] = useState(null);
  const [extraData, setExtraData] = useState({ counters: [], faqs: [], pricing: [], gallery: [], testimonials: [], team: [], popups: [], media: [] });

  useEffect(() => { loadPage(); }, [id]);

  async function loadPage() {
    setLoading(true);
    const r = await api(`/${id}`);
    if (r.ok) {
      const d = await r.json();
      setPage(d); setSections(d.sections || []);
      setServices(d.services || []); setWidget(d.widgetSettings || {});
    }
    // Load all sub-resources
    const [counters, faqs, pricing, gallery, testimonials, team, popups] = await Promise.all([
      api(`/${id}/counters`), api(`/${id}/faqs`), api(`/${id}/pricing`), api(`/${id}/gallery`),
      api(`/${id}/testimonials`), api(`/${id}/team`), api(`/${id}/popups`)
    ]);
    setExtraData({
      counters: counters.ok ? await counters.json() : [],
      faqs: faqs.ok ? await faqs.json() : [],
      pricing: pricing.ok ? await pricing.json() : [],
      gallery: gallery.ok ? await gallery.json() : [],
      testimonials: testimonials.ok ? await testimonials.json() : [],
      team: team.ok ? await team.json() : [],
      popups: popups.ok ? await popups.json() : []
    });
    setLoading(false);
  }

  async function addSection(type) {
    setShowSectionModal(false);
    await api(`/${id}/sections`, { method: 'POST', body: JSON.stringify({ type, content: {}, sort_order: sections.length }) });
    loadPage();
  }

  async function updateSection(sectionId, updates) {
    const sec = sections.find(s => s.id === sectionId);
    await api(`/sections/${sectionId}`, { method: 'PUT', body: JSON.stringify({ ...sec, ...updates }) });
    loadPage();
  }

  async function deleteSection(sectionId) {
    if (!confirm('Delete this section?')) return;
    await api(`/sections/${sectionId}`, { method: 'DELETE' });
    loadPage();
  }

  if (loading) return <p className="text-gray-500">Loading...</p>;

  const tabs = [
    { id: 'content', label: '📝 Content' },
    { id: 'theme', label: '🎨 Theme' },
    { id: 'sections', label: '📐 Sections' },
    { id: 'services', label: '💼 Services' },
    { id: 'forms', label: '📋 Forms' },
    { id: 'gallery', label: '🖼️ Gallery' },
    { id: 'testimonials', label: '💬 Reviews' },
    { id: 'team', label: '👥 Team' },
    { id: 'pricing', label: '💰 Pricing' },
    { id: 'faq', label: '❓ FAQ' },
    { id: 'counters', label: '📊 Stats' },
    { id: 'popups', label: '🔔 Popups' },
    { id: 'media', label: '📁 Media' },
    { id: 'widget', label: '💬 Chat Widget' },
    { id: 'versions', label: '📄 Versions' },
    { id: 'ab-tests', label: '🧪 A/B Tests' },
    { id: 'languages', label: '🌐 Languages' },
    { id: 'seo', label: '🔍 SEO' },
    { id: 'code', label: '💻 Custom Code' },
    { id: 'settings', label: '⚙️ Settings' }
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link to="/pages" className="text-sm text-brand-600 hover:text-brand-700">← Back to Pages</Link>
          <h2 className="text-2xl font-bold text-gray-900 mt-1">Edit: {page.title}</h2>
        </div>
        <div className="flex gap-3">
          <a href={`/${page.slug}`} target="_blank" rel="noreferrer" className="btn btn-secondary">🌐 View Page</a>
          <a href={`/api/pages/${page.id}/qrcode`} target="_blank" rel="noreferrer" className="btn btn-secondary">📱 QR Code</a>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-gray-200 mb-6 overflow-x-auto">
        {tabs.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap ${activeTab === tab.id ? 'tab-active' : 'tab'}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'content' && (
        <div className="space-y-4">
          {sections.map(s => (
            <EnhancedSectionEditor
              key={s.id}
              section={s}
              onUpdate={(updates) => updateSection(s.id, updates)}
              onDelete={() => deleteSection(s.id)}
              onAnimEdit={(sectionId) => setEditingAnimationFor(sectionId)}
            />
          ))}
          {sections.length === 0 && <p className="text-gray-400 text-sm">No sections yet.</p>}
        </div>
      )}

      {activeTab === 'theme' && (
        <ThemeEditor pageId={id} api={api} theme={null} onSave={async (theme) => {
          await api(`/${id}/theme`, { method: 'PUT', body: JSON.stringify(theme) });
        }} />
      )}

      {activeTab === 'sections' && (
        <div>
          <button onClick={() => setShowSectionModal(true)} className="btn btn-primary mb-4">+ Add New Section</button>
          {sections.length === 0 && <p className="text-gray-400 text-sm">No sections yet.</p>}
        </div>
      )}

      {activeTab === 'services' && (
        <ServiceManager pageId={id} services={services} refresh={loadPage} api={api} />
      )}

      {activeTab === 'forms' && (
        <div className="card p-5 space-y-6">
          <h3 className="font-semibold">📋 Form Builder</h3>
          <FormBuilderSection pageId={id} api={api} />
        </div>
      )}

      {activeTab === 'gallery' && (
        <div className="card p-5">
          <GalleryManager pageId={id} items={extraData.gallery} api={api} />
        </div>
      )}

      {activeTab === 'testimonials' && (
        <div className="card p-5">
          <TestimonialManager pageId={id} items={extraData.testimonials} api={api} />
        </div>
      )}

      {activeTab === 'team' && (
        <div className="card p-5">
          <TeamManager pageId={id} items={extraData.team} api={api} />
        </div>
      )}

      {activeTab === 'pricing' && (
        <div className="card p-5">
          <PricingManager pageId={id} plans={extraData.pricing} api={api} />
        </div>
      )}

      {activeTab === 'faq' && (
        <div className="card p-5">
          <FaqManager pageId={id} faqs={extraData.faqs} api={api} />
        </div>
      )}

      {activeTab === 'counters' && (
        <div className="card p-5">
          <CounterManager pageId={id} counters={extraData.counters} api={api} />
        </div>
      )}

      {activeTab === 'popups' && (
        <div className="card p-5">
          <PopupManager pageId={id} popups={extraData.popups} api={api} />
        </div>
      )}

      {activeTab === 'media' && (
        <div className="card p-5">
          <MediaLibrary pageId={id} media={extraData.media} api={api} />
        </div>
      )}

      {activeTab === 'widget' && (
        <WidgetSettings pageId={id} widget={widget} api={api} refresh={loadPage} />
      )}

      {activeTab === 'versions' && (
        <PageVersions pageId={id} />
      )}

      {activeTab === 'ab-tests' && (
        <ABTests pageId={id} />
      )}

      {activeTab === 'languages' && (
        <PageLanguages pageId={id} />
      )}

      {activeTab === 'seo' && (
        <SeoSection pageId={id} api={api} />
      )}

      {activeTab === 'code' && (
        <CustomCodeEditor pageId={id} api={api} />
      )}

      {activeTab === 'settings' && (
        <PageSettings page={page} api={api} refresh={loadPage} />
      )}

      {showSectionModal && (
        <NewSectionTypeModal onClose={() => setShowSectionModal(false)} onAdd={addSection} />
      )}

      {editingAnimationFor && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setEditingAnimationFor(null)}>
          <div onClick={e => e.stopPropagation()}>
            <AnimationPanel sectionId={editingAnimationFor} api={api} onClose={() => setEditingAnimationFor(null)} />
          </div>
        </div>
      )}
    </div>
  );
}

function FormBuilderSection({ pageId, api }) {
  const [fields, setFields] = useState([]);
  useEffect(() => {
    api(`/${pageId}/form-fields`).then(r => r.ok && r.json().then(setFields));
  }, [pageId]);
  return <FormBuilder pageId={pageId} fields={fields} api={api} />;
}

function SeoSection({ pageId, api }) {
  const [seo, setSeo] = useState(null);
  useEffect(() => {
    api(`/${pageId}/seo`).then(r => r.ok && r.json().then(setSeo));
  }, [pageId]);
  if (!seo) return <p className="text-gray-500">Loading...</p>;
  return <SeoEditor pageId={pageId} seo={seo} api={api} />;
}

function ServiceManager({ pageId, services, refresh, api }) {
  const [name, setName] = useState('');
  const [dur, setDur] = useState(30);
  const [price, setPrice] = useState(0);
  const [color, setColor] = useState('#3b82f6');

  const addService = async () => {
    await api(`/${pageId}/services`, { method: 'POST', body: JSON.stringify({ name, duration_min: dur, price, color }) });
    setName(''); setDur(30); setPrice(0); refresh();
  };

  const removeService = async (id) => {
    if (!confirm('Delete this service?')) return;
    await api(`/services/${id}`, { method: 'DELETE' });
    refresh();
  };

  return (
    <div>
      <div className="card p-5 mb-4">
        <h3 className="font-semibold mb-3">Add Service</h3>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input className="input" placeholder="Service name" value={name} onChange={e => setName(e.target.value)} />
          <input className="input" type="number" placeholder="Duration (min)" value={dur} onChange={e => setDur(+e.target.value)} />
          <input className="input" type="number" placeholder="Price ($)" value={price} onChange={e => setPrice(+e.target.value)} />
          <input className="input" type="color" value={color} onChange={e => setColor(e.target.value)} />
        </div>
        <button onClick={addService} className="btn btn-primary mt-3">Add Service</button>
      </div>
      <div className="space-y-2">
        {services.map(s => (
          <div key={s.id} className="card p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full" style={{ background: s.color }}></div>
              <div>
                <p className="font-medium text-sm">{s.name}</p>
                <p className="text-xs text-gray-500">{s.duration_min} min · {s.price > 0 ? `$${s.price}` : 'Free'}</p>
              </div>
            </div>
            <button onClick={() => removeService(s.id)} className="btn btn-danger btn-sm">Delete</button>
          </div>
        ))}
        {services.length === 0 && <p className="text-gray-400 text-sm">No services configured.</p>}
      </div>
    </div>
  );
}

function BookingSettings({ pageId, api }) {
  const [slots, setSlots] = useState([]);
  const [blackouts, setBlackouts] = useState([]);
  const [newSlot, setNewSlot] = useState({ day: 1, start: '09:00', end: '17:00' });
  const [newBlackout, setNewBlackout] = useState({ date: '', reason: '' });
  const [refresh, setRefresh] = useState(0);
  const [notifications, setNotifications] = useState({});

  useEffect(() => { loadData(); }, [pageId, refresh]);

  async function loadData() {
    const r = await api(`/${pageId}/availability`);
    if (r.ok) { const d = await r.json(); setSlots(d.slots || []); setBlackouts(d.blackouts || []); }
    const nR = await api('/notifications');
    if (nR.ok) { const n = await nR.json(); const obj = {}; n.forEach(x => obj[x.event] = x); setNotifications(obj); }
  }

  const addSlot = async () => {
    await api(`/${pageId}/availability`, { method: 'POST', body: JSON.stringify(newSlot) });
    setRefresh(x => x + 1);
  };

  const addBlackout = async () => {
    await api(`/${pageId}/blackouts`, { method: 'POST', body: JSON.stringify(newBlackout) });
    setNewBlackout({ date: '', reason: '' }); setRefresh(x => x + 1);
  };

  const removeBlackout = async (id) => {
    await api(`/blackouts/${id}`, { method: 'DELETE' });
    setRefresh(x => x + 1);
  };

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      <div className="card p-5">
        <h3 className="font-semibold mb-3">📋 Available Time Slots</h3>
        <p className="text-sm text-gray-500 mb-3">Define which days and times visitors can book.</p>
        <div className="space-y-2 mb-4">
          {slots.map(s => (
            <div key={s.id} className="flex items-center justify-between text-sm bg-gray-50 p-3 rounded-lg">
              <span>{days[s.day_of_week]} · {s.start_time} – {s.end_time}</span>
              <span className="text-xs text-gray-400">ID: {s.id.slice(0, 6)}</span>
            </div>
          ))}
          {slots.length === 0 && <p className="text-sm text-gray-400">No slots configured. Default: Mon-Fri 9am-5pm.</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select className="input" value={newSlot.day} onChange={e => setNewSlot({...newSlot, day: +e.target.value})}>
            {days.map((d, i) => <option key={i} value={i}>{d}</option>)}
          </select>
          <input className="input" type="time" value={newSlot.start} onChange={e => setNewSlot({...newSlot, start: e.target.value})} />
          <input className="input" type="time" value={newSlot.end} onChange={e => setNewSlot({...newSlot, end: e.target.value})} />
          <button onClick={addSlot} className="btn btn-primary">+ Add Slot</button>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-3">🚫 Blocked Dates</h3>
        <div className="space-y-2 mb-4">
          {blackouts.map(b => (
            <div key={b.id} className="flex items-center justify-between text-sm bg-red-50 p-3 rounded-lg">
              <span>{b.date} {b.reason ? `— ${b.reason}` : ''}</span>
              <button onClick={() => removeBlackout(b.id)} className="text-red-600 hover:text-red-700 text-xs">Remove</button>
            </div>
          ))}
          {blackouts.length === 0 && <p className="text-sm text-gray-400">No blocked dates.</p>}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input className="input" type="date" value={newBlackout.date} onChange={e => setNewBlackout({...newBlackout, date: e.target.value})} />
          <input className="input" placeholder="Reason (optional)" value={newBlackout.reason} onChange={e => setNewBlackout({...newBlackout, reason: e.target.value})} />
          <button onClick={addBlackout} className="btn btn-danger">+ Block Date</button>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-3">🔔 Reminders & Notifications</h3>
        <p className="text-sm text-gray-500 mb-3">Visitors get automatic reminders before their booking.</p>
        {Object.entries(notifications).map(([key, n]) => (
          <div key={key} className="flex items-center justify-between py-2">
            <span className="text-sm capitalize">{key.replace(/_/g, ' ')}</span>
            <span className="text-sm text-gray-500">Reminder: {n.trigger_before_min || 60} min before</span>
          </div>
        ))}
        {Object.keys(notifications).length === 0 && <p className="text-sm text-gray-400">Default: reminders sent 60 min before booking.</p>}
      </div>
    </div>
  );
}

function WidgetSettings({ pageId, widget, api, refresh }) {
  const [w, setW] = useState(widget || {});
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await api(`/${pageId}/widget`, { method: 'PUT', body: JSON.stringify(w) });
    setSaving(false);
    alert('Widget settings saved!');
  };

  return (
    <div className="card p-6 max-w-2xl space-y-4">
      <h3 className="font-semibold mb-3">💬 Chat Widget Appearance</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="label">Widget Color</label>
          <div className="flex items-center gap-2">
            <input className="input w-20" type="color" value={w.color || '#3b82f6'} onChange={e => setW({...w, color: e.target.value})} />
            <span className="text-sm text-gray-500">{w.color || '#3b82f6'}</span>
          </div></div>
        <div><label className="label">Position</label>
          <select className="input" value={w.position || 'bottom-right'} onChange={e => setW({...w, position: e.target.value})}>
            <option value="bottom-right">Bottom Right</option>
            <option value="bottom-left">Bottom Left</option>
          </select></div>
      </div>
      <div><label className="label">Greeting Message</label>
        <input className="input" value={w.greeting || ''} onChange={e => setW({...w, greeting: e.target.value})} /></div>
      <div className="flex items-center gap-4 pt-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!w.auto_open} onChange={e => setW({...w, auto_open: e.target.checked})} />
          Auto-open on page load
        </label>
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!w.collect_name} onChange={e => setW({...w, collect_name: e.target.checked})} />
          Collect visitor name
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!w.collect_email} onChange={e => setW({...w, collect_email: e.target.checked})} />
          Collect email
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!w.collect_phone} onChange={e => setW({...w, collect_phone: e.target.checked})} />
          Collect phone
        </label>
      </div>
      <button onClick={save} className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Widget Settings'}</button>
    </div>
  );
}

function PageSettings({ page, api, refresh }) {
  const [p, setP] = useState(page);
  const save = async () => {
    await api(`/${p.id}`, { method: 'PUT', body: JSON.stringify(p) });
    refresh();
    alert('Page settings saved!');
  };
  return (
    <div className="card p-6 max-w-2xl space-y-4">
      <h3 className="font-semibold mb-3">⚙️ Page Settings</h3>
      <div><label className="label">Title</label>
        <input className="input" value={p.title} onChange={e => setP({...p, title: e.target.value})} /></div>
      <div><label className="label">URL Slug</label>
        <input className="input" value={p.slug} onChange={e => setP({...p, slug: e.target.value.replace(/[^a-z0-9-]/g, '')})} /></div>
      <div><label className="label">Custom Domain</label>
        <input className="input" value={p.domain || ''} onChange={e => setP({...p, domain: e.target.value})} placeholder="yourdomain.com" /></div>
      <div className="flex items-center gap-2">
        <input type="checkbox" id="pub" checked={!!p.is_published} onChange={e => setP({...p, is_published: e.target.checked})} />
        <label htmlFor="pub" className="text-sm">Published</label>
      </div>
      <button onClick={save} className="btn btn-primary">Save Settings</button>
    </div>
  );
}

function BookingsPage() {
  const api = useApi();
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState('');
  const [bookings, setBookings] = useState([]);

  useEffect(() => { api('/pages').then(r => r.ok && r.json().then(setPages)); }, []);

  useEffect(() => {
    if (!selectedPage) return;
    api(`/${selectedPage}/bookings`).then(r => r.ok && r.json().then(setBookings));
  }, [selectedPage]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Bookings</h2>
      <p className="text-gray-500 text-sm mb-4">Manage all calendar bookings across your pages.</p>

      <select className="input max-w-xs mb-4" value={selectedPage} onChange={e => setSelectedPage(e.target.value)}>
        <option value="">-- Select a page --</option>
        {pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select>

      {bookings.length > 0 && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Visitor</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Phone</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Time</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Meet Link</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr></thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{b.visitor_name}</td>
                    <td className="py-3 px-4">{b.visitor_email}</td>
                    <td className="py-3 px-4">{b.visitor_phone || '—'}</td>
                    <td className="py-3 px-4">{b.date}</td>
                    <td className="py-3 px-4">{b.time_slot}</td>
                    <td className="py-3 px-4">{b.meet_link ? <a href={b.meet_link} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline text-xs">Join</a> : '—'}</td>
                    <td className="py-3 px-4">
                      <select className="input input-sm" value={b.status} onChange={async e => {
                        await api(`/bookings/${b.id}`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) });
                        setBookings(prev => prev.map(x => x.id === b.id ? { ...x, status: e.target.value } : x));
                      }}>
                        <option value="confirmed">Confirmed</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="completed">Completed</option>
                        <option value="no-show">No Show</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <button onClick={async () => {
                        if (!confirm('Cancel this booking? Notification will be sent to visitor.')) return;
                        await api(`/bookings/${b.id}`, { method: 'PUT', body: JSON.stringify({ status: 'cancelled' }) });
                        setBookings(prev => prev.map(x => x.id === b.id ? { ...x, status: 'cancelled' } : x));
                      }} className="btn btn-danger btn-sm">Cancel</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {selectedPage && bookings.length === 0 && <p className="text-gray-400 text-sm py-8 text-center">No bookings for this page yet.</p>}
    </div>
  );
}

function ChatsPage() {
  const api = useApi();
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState('');
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [msgInput, setMsgInput] = useState('');
  const [ws, setWs] = useState(null);

  useEffect(() => { api('/pages').then(r => r.ok && r.json().then(setPages)); }, []);

  useEffect(() => {
    if (!selectedPage) return;
    api(`/${selectedPage}/chats`).then(r => r.ok && r.json().then(setChats));
  }, [selectedPage]);

  useEffect(() => {
    if (!activeChat) return;
    api(`/chats/${activeChat}/messages`).then(r => r.ok && r.json().then(setMessages));
  }, [activeChat]);

  // WebSocket for live messages
  useEffect(() => {
    if (!activeChat) return;
    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(`${proto}://${window.location.host}/ws`);
    socket.onopen = () => {
      const { admin } = JSON.parse(localStorage.getItem('bookme_admin') || '{}');
      socket.send(JSON.stringify({ type: 'auth', adminId: admin?.id, role: 'admin', pageId: selectedPage }));
    };
    socket.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === 'chat_message' && msg.data?.chat_id === activeChat) {
        setMessages(prev => [...prev, msg.data]);
      }
    };
    setWs(socket);
    return () => socket.close();
  }, [activeChat, selectedPage]);

  const sendMessage = () => {
    if (!msgInput.trim() || !activeChat) return;
    api(`/chats/${activeChat}/reply`, { method: 'POST', body: JSON.stringify({ message: msgInput }) });
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'chat_message', chatId: activeChat, message: msgInput, pageId: selectedPage }));
    }
    setMessages(prev => [...prev, { sender_type: 'agent', message: msgInput, created_at: new Date().toISOString() }]);
    setMsgInput('');
  };

  const selectedPageTitle = pages.find(p => p.id === selectedPage)?.title;

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Live Chat</h2>
      <p className="text-gray-500 text-sm mb-4">Real-time chat with visitors across your pages.</p>

      {!selectedPage ? (
        <select className="input max-w-xs" value={selectedPage} onChange={e => setSelectedPage(e.target.value)}>
          <option value="">-- Select a page --</option>
          {pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[calc(100vh-220px)] min-h-[400px]">
          <div className="card overflow-hidden flex flex-col">
            <div className="p-3 border-b border-gray-100 flex items-center justify-between">
              <span className="font-medium text-sm">{selectedPageTitle}</span>
              <button onClick={() => { setSelectedPage(''); setActiveChat(null); }} className="text-xs text-gray-500 hover:text-gray-700">Change</button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {chats.map(c => (
                <div key={c.id} onClick={() => setActiveChat(c.id)}
                  className={`p-3 border-b border-gray-50 cursor-pointer hover:bg-gray-50 transition ${activeChat === c.id ? 'bg-brand-50 border-l-2 border-l-brand-500' : ''}`}>
                  <p className="font-medium text-sm">{c.visitor_name || 'Anonymous'}</p>
                  <p className="text-xs text-gray-400">{c.status} · {new Date(c.created_at).toLocaleString()}</p>
                </div>
              ))}
              {chats.length === 0 && <p className="text-sm text-gray-400 p-4">No chat sessions yet.</p>}
            </div>
          </div>
          <div className="lg:col-span-2 card overflow-hidden flex flex-col">
            {activeChat ? (
              <>
                <div className="p-3 border-b border-gray-100">
                  <p className="font-medium text-sm">Chat {activeChat.slice(0, 6)}</p>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map(m => (
                    <div key={m.id} className={`flex ${m.sender_type === 'agent' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[70%] px-4 py-2.5 rounded-2xl text-sm ${m.sender_type === 'agent' ? 'bg-brand-500 text-white rounded-br-md' : 'bg-gray-100 text-gray-800 rounded-bl-md'}`}>
                        {m.sender_type === 'agent' && <p className="text-xs opacity-70 mb-1">You</p>}
                        {m.message}
                        <p className={`text-xs mt-1 ${m.sender_type === 'agent' ? 'text-blue-200' : 'text-gray-400'}`}>{new Date(m.created_at).toLocaleTimeString()}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3 border-t border-gray-100 flex gap-2">
                  <input className="input flex-1" placeholder="Type a message..." value={msgInput} onChange={e => setMsgInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} />
                  <button onClick={sendMessage} className="btn btn-primary">Send</button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                <div className="text-center"><p className="text-4xl mb-2">💬</p><p>Select a chat to respond</p></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function LeadsPage() {
  const api = useApi();
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState('');
  const [leads, setLeads] = useState([]);

  useEffect(() => { api('/pages').then(r => r.ok && r.json().then(setPages)); }, []);

  useEffect(() => {
    if (!selectedPage) return;
    api(`/${selectedPage}/submissions`).then(r => r.ok && r.json().then(setLeads));
  }, [selectedPage]);

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Form Leads</h2>
      <p className="text-gray-500 text-sm mb-4">Contact form submissions from your landing pages.</p>

      <select className="input max-w-xs mb-4" value={selectedPage} onChange={e => setSelectedPage(e.target.value)}>
        <option value="">-- Select a page --</option>
        {pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select>

      {selectedPage && (
        <div className="card overflow-hidden">
          {leads.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No form submissions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Data</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr></thead>
                <tbody>
                  {leads.map(l => (
                    <tr key={l.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4 text-xs text-gray-500">{new Date(l.created_at).toLocaleString()}</td>
                      <td className="py-3 px-4"><span className="badge badge-blue">{l.form_type}</span></td>
                      <td className="py-3 px-4"><pre className="text-xs bg-gray-50 p-2 rounded max-w-xs overflow-auto">{JSON.stringify(JSON.parse(l.data), null, 2)}</pre></td>
                      <td className="py-3 px-4"><span className={`badge ${l.status === 'new' ? 'badge-green' : l.status === 'contacted' ? 'badge-yellow' : 'badge-blue'}`}>{l.status}</span></td>
                      <td className="py-3 px-4">
                        <select className="input input-sm" value={l.status} onChange={async e => {
                          await api(`/submissions/${l.id}/status`, { method: 'PUT', body: JSON.stringify({ status: e.target.value }) });
                          setLeads(prev => prev.map(x => x.id === l.id ? { ...x, status: e.target.value } : x));
                        }}>
                          <option value="new">New</option>
                          <option value="contacted">Contacted</option>
                          <option value="qualified">Qualified</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SettingsPage() {
  const api = useApi();
  const [tab, setTab] = useState('general');
  const [settings, setSettings] = useState({});
  const [users, setUsers] = useState([]);
  const [whatsapp, setWhatsapp] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api('/settings').then(r => r.ok && r.json().then(s => setSettings(s)));
    api('/admins').then(r => r.ok && r.json().then(setUsers));
  }, []);

  const saveSettings = async () => {
    await api('/settings', { method: 'PUT', body: JSON.stringify(settings) });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Settings</h2>
      <p className="text-gray-500 text-sm mb-6">Configure your platform, users, and integrations.</p>

      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {['general', 'users', 'whatsapp', 'notifications'].map(t => (
          <button key={t} onClick={() => setTab(t)} className={`${tab === t ? 'tab-active' : 'tab'}`}>
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'general' && (
        <div className="card p-6 max-w-2xl space-y-4">
          <h3 className="font-semibold mb-3">General Settings</h3>
          {[
            { key: 'site_name', label: 'Site Name', placeholder: 'My Business' },
            { key: 'site_tagline', label: 'Tagline', placeholder: 'Short description' },
            { key: 'primary_color', label: 'Primary Color', type: 'color' },
            { key: 'base_url', label: 'Base URL', placeholder: 'https://yourdomain.com' },
          ].map(f => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              {f.type === 'color'
                ? <div className="flex items-center gap-2">
                    <input className="input w-20" type="color" value={settings[f.key] || '#3b82f6'} onChange={e => setSettings({...settings, [f.key]: e.target.value})} />
                    <span className="text-sm text-gray-500">{settings[f.key] || '#3b82f6'}</span>
                  </div>
                : <input className="input" placeholder={f.placeholder} value={settings[f.key] || ''} onChange={e => setSettings({...settings, [f.key]: e.target.value})} />}
            </div>
          ))}
          <button onClick={saveSettings} className="btn btn-primary">{saved ? '✓ Saved!' : 'Save Settings'}</button>
        </div>
      )}

      {tab === 'users' && (
        <div>
          <div className="card p-6 max-w-2xl">
            <h3 className="font-semibold mb-4">Team Members ({users.length})</h3>
            <div className="space-y-2">
              {users.map(u => (
                <div key={u.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm">{u.name || u.email}</p>
                    <p className="text-xs text-gray-500">{u.email} · {u.role}</p>
                  </div>
                  <span className="badge badge-blue">{u.role}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'whatsapp' && (
        <WhatsAppSettings pageId="" api={api} settings={whatsapp} setSettings={setWhatsapp} />
      )}

      {tab === 'notifications' && (
        <div className="card p-6 max-w-2xl">
          <h3 className="font-semibold mb-4">Email Notifications</h3>
          <p className="text-sm text-gray-500 mb-4">Configure SMTP in backend .env file to enable email notifications.</p>
          {['Booking Confirmation', 'Booking Reminder', 'Booking Cancellation', 'New Lead Notification', 'Chat Transcript'].map(t => (
            <div key={t} className="flex items-center justify-between py-3 border-b border-gray-50">
              <span className="text-sm">{t}</span>
              <span className="badge badge-green">Enabled</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WhatsAppSettings({ pageId, api, settings, setSettings }) {
  const [wa, setWa] = useState(settings || {});
  const [saved, setSaved] = useState(false);

  const save = async () => {
    await api(`/${pageId}/whatsapp`, { method: 'PUT', body: JSON.stringify(wa) });
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="card p-6 max-w-2xl space-y-4">
      <h3 className="font-semibold mb-3">📱 WhatsApp Integration</h3>
      <p className="text-sm text-gray-500 mb-4">Connect WhatsApp Business API to receive booking & chat notifications on WhatsApp.</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label className="label">Provider</label>
          <select className="input" value={wa.provider || 'twilio'} onChange={e => setWa({...wa, provider: e.target.value})}>
            <option value="twilio">Twilio</option>
            <option value="wati">Wati</option>
            <option value="360dialog">360dialog</option>
            <option value="baileys">Baileys (Self-hosted)</option>
          </select></div>
        <div><label className="label">WhatsApp Number</label>
          <input className="input" placeholder="+1234567890" value={wa.phone_number || ''} onChange={e => setWa({...wa, phone_number: e.target.value})} /></div>
        <div><label className="label">API Key</label>
          <input className="input" placeholder="Your API key" value={wa.api_key || ''} onChange={e => setWa({...wa, api_key: e.target.value})} /></div>
        <div><label className="label">API Secret</label>
          <input className="input" placeholder="Your API secret" type="password" value={wa.api_secret || ''} onChange={e => setWa({...wa, api_secret: e.target.value})} /></div>
      </div>
      <div className="flex items-center gap-4 pt-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!wa.active} onChange={e => setWa({...wa, active: e.target.checked})} />
          Enable WhatsApp notifications
        </label>
      </div>
      <button onClick={save} className="btn btn-primary">{saved ? '✓ Saved!' : 'Save WhatsApp Settings'}</button>
    </div>
  );
}

// ── Search Page Wrapper ───────────────────────────────────
function SearchPageWrapper() {
  const api = useApi();
  const [pages, setPages] = useState([]);
  const [selectedPage, setSelectedPage] = useState('');
  const [tab, setTab] = useState('search');

  useEffect(() => {
    api('/pages').then(r => r.ok && r.json().then(pages => {
      setPages(pages);
      if (pages.length > 0 && !selectedPage) setSelectedPage(pages[0].id);
    }));
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">🔍 Search</h2>
          <p className="text-gray-500 text-sm mt-1">Search across all entities and view analytics.</p>
        </div>
        <select value={selectedPage} onChange={e => setSelectedPage(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white">
          <option value="">All Pages</option>
          {pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      </div>

      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {[
          { key: 'search', label: '🔍 Search' },
          { key: 'analytics', label: '📊 Analytics' },
          { key: 'index', label: '⚙️ Index Management' },
        ].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.key ? 'border-brand-600 text-brand-600' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'search' && <SearchPage pageId={selectedPage} />}
      {tab === 'analytics' && <SearchAnalytics pageId={selectedPage} />}
      {tab === 'index' && <SearchIndexManager pageId={selectedPage} />}
    </div>
  );
}

function ModulePage({ title, icon, children }) {
  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">{icon} {title}</h2>
      <p className="text-gray-500 text-sm mb-6">Manage your {title.toLowerCase()} settings and operations.</p>
      {children}
    </div>
  );
}

const PaymentShipmentCrmRouter = import.meta.env.DEV
  ? React.lazy(() => import('./components-payment-shipment-crm.jsx').then(m => ({ default: m.PaymentShipmentCrmRouter })))
  : ({ module }) => <IntegrationStatus category={module === 'payments' ? 'payment' : 'shipping'} />;

function PaymentsPage() {
  const location = useLocation();
  const subTab = location.pathname.split('/').pop() || 'dashboard';
  return <ModulePage title="Payments" icon="💳"><PaymentShipmentCrmRouter module="payments" subTab={subTab} onSubChange={tab => window.location.assign(location.pathname.split('/').slice(0,2).join('/') + '/' + tab)} /></ModulePage>;
}

function ShipmentsPage() {
  const location = useLocation();
  const subTab = location.pathname.split('/').pop() || 'dashboard';
  return <ModulePage title="Shipments" icon="📦"><PaymentShipmentCrmRouter module="shipments" subTab={subTab} onSubChange={tab => window.location.assign(location.pathname.split('/').slice(0,2).join('/') + '/' + tab)} /></ModulePage>;
}

function CrmPage() {
  const location = useLocation();
  const subTab = location.pathname.split('/').pop() || 'dashboard';
  const subRoutes = {
    'dashboard': <CrmDashboard />,
    'leads': <CrmLeads />,
    'deals': <CrmDeals />,
    'tasks': <CrmTasks />,
    'contacts': <CrmContacts />,
    'companies': <CrmCompanies />,
    'calendar': <CrmCalendar />,
    'admin': <CrmAdmin />,
    'reports': <CrmReports />,
    'analytics': <AnalyticsPage />,
    'sequences': <SequencesPage />,
    'workflows': <WorkflowsPage />,
    'bant': <BantScoring />,
    'targets': <TargetsPage />,
    'webhooks': <WebhooksPage />,
    'custom-fields': <CustomFieldsPage />,
    'reminders': <RemindersPage />,
    'activity-log': <ActivityLogPage />,
    'saved-views': <SavedViewsPage />,
  };

  const subNav = [
    { path: '/crm/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/crm/leads', label: 'Leads', icon: '🎯' },
    { path: '/crm/deals', label: 'Deals', icon: '💰' },
    { path: '/crm/tasks', label: 'Tasks', icon: '✅' },
    { path: '/crm/contacts', label: 'Contacts', icon: '👥' },
    { path: '/crm/companies', label: 'Companies', icon: '🏭' },
    { path: '/crm/calendar', label: 'Calendar', icon: '📅' },
    { path: '/crm/sequences', label: 'Sequences', icon: '📧' },
    { path: '/crm/workflows', label: 'Workflows', icon: '⚡' },
    { path: '/crm/analytics', label: 'Analytics', icon: '📈' },
    { path: '/crm/bant', label: 'BANT', icon: '💡' },
    { path: '/crm/targets', label: 'Targets', icon: '🏆' },
    { path: '/crm/activity-log', label: 'Activity', icon: '📋' },
    { path: '/crm/reminders', label: 'Reminders', icon: '🔔' },
    { path: '/crm/webhooks', label: 'Webhooks', icon: '🔗' },
    { path: '/crm/custom-fields', label: 'Fields', icon: '📝' },
    { path: '/crm/saved-views', label: 'Views', icon: '👁' },
    { path: '/crm/admin', label: 'Admin', icon: '⚙️' },
  ];

  return (
    <>
      <div className="bg-white border-b border-gray-200 overflow-x-auto">
        <div className="flex gap-0.5 px-4 py-1 min-w-max">
          {subNav.map(item => (
            <Link key={item.path} to={item.path} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs whitespace-nowrap ${location.pathname === item.path ? 'bg-blue-600 text-white font-medium' : 'text-gray-600 hover:bg-gray-100'}`}>
              <span>{item.icon}</span>{item.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-auto bg-gray-50">
        {subRoutes[subTab] || <CrmDashboard />}
      </div>
    </>
  );
}

// ── Root App ───────────────────────────────────────────────
function AppContent() {
  const { startSession } = useAuth();
  return (
    <Routes>
      {/* PUBLIC ROUTES (no auth required) */}
      <Route path="/book/:pageId" element={<PublicBookingPage />} />
      <Route path="/manage/:token" element={<PublicBookingPage />} />
      <Route path="/booking/:token" element={<CustomerPortal />} />
      <Route path="/invite/accept" element={<InviteAcceptPage />} />
      <Route path="/password-reset" element={<EnhancedLoginPage startSession={startSession} view="reset" />} />
      <Route path="/forgot-password" element={<EnhancedLoginPage startSession={startSession} view="forgot" />} />
      <Route path="/verify-email" element={<EnhancedLoginPage startSession={startSession} />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/terms" element={<TermsPage />} />
      <Route path="/maintenance" element={<MaintenancePage />} />
      <Route path="*" element={<AdminRoutes />} />
    </Routes>
  );
}

function AdminRoutes() {
  const { admin, startSession } = useAuth();
  const setupDone = localStorage.getItem('bookme_setup');

  if (!admin) {
    return <Routes><Route path="/login" element={<EnhancedLoginPage startSession={startSession} />} /><Route path="*" element={<Navigate to="/login" replace />} /></Routes>;
  }

  if (!setupDone) {
    return <Routes><Route path="/setup" element={<SetupWizard onComplete={(config) => { localStorage.setItem('bookme_setup', JSON.stringify(config)); window.location.href = '/dashboard'; }} />} /><Route path="*" element={<Navigate to="/setup" replace />} /></Routes>;
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/dashboard" />} />
      <Route path="/" element={<Protected><Sidebar><Outlet /></Sidebar></Protected>}>
        <Route index element={<Navigate to="/dashboard" />} />
        <Route path="dashboard" element={<ControlCenter />} />
        <Route path="pages" element={<PagesPage />} />
        <Route path="pages/:id" element={<PageEditorPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="chats" element={<ChatsPage />} />
        <Route path="leads" element={<LeadsPage />} />
        <Route path="search" element={<SearchPageWrapper />} />
        <Route path="payments/*" element={<PaymentsPage />} />
        <Route path="shipments/*" element={<ShipmentsPage />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="gallery" element={<CmsGalleryPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="marketing" element={<MarketingPage />} />
        <Route path="ui-customize" element={<UICustomizer />} />
        <Route path="templates" element={<ModulePage title="Page Templates" icon="🎨"><AdvancedTemplates /></ModulePage>} />
        <Route path="industry-templates" element={<ModulePage title="Industry Templates" icon="🏭"><IndustryTemplateBuilder /></ModulePage>} />
        <Route path="social-media" element={<ModulePage title="Social Media Hub" icon="📱"><SocialMediaHub /></ModulePage>} />
        <Route path="ecommerce" element={<ModulePage title="E-Commerce" icon="🛒"><EcommercePanel /></ModulePage>} />
        <Route path="seo-suite" element={<ModulePage title="SEO & Search Console" icon="🔍"><SEOSuite /></ModulePage>} />
        <Route path="analytics-advanced" element={<ModulePage title="Analytics Dashboard" icon="📊"><AnalyticsDashboard /></ModulePage>} />
        <Route path="social-advanced" element={<ModulePage title="Social Advanced" icon="🚀"><SocialMediaAdvanced /></ModulePage>} />
        <Route path="omnichannel" element={<ModulePage title="Omnichannel Communication" icon="📡"><div className="text-center p-8"><h2 className="text-xl font-bold">Omnichannel Communication Hub</h2><p className="text-gray-500 mt-2">Email · SMS · WhatsApp · Push · Voice · In-App · Social DM</p><p className="text-sm text-gray-400 mt-4">Unified inbox with 11 database tables and 79 API routes</p></div></ModulePage>} />
        <Route path="crm-360" element={<ModulePage title="CRM 360° Engine" icon="🎯"><CRM360 /></ModulePage>} />
        <Route path="google-business" element={<ModulePage title="Google Business" icon="⭐"><GoogleBusinessPanel /></ModulePage>} />
        <Route path="fonts" element={<ModulePage title="Fonts" icon="🔤"><FontsManager /></ModulePage>} />
        <Route path="global-css" element={<GlobalPageCSS />} />
        <Route path="services" element={<ModulePage title="Services" icon="📋"><ServicesManager /></ModulePage>} />
        <Route path="staff" element={<ModulePage title="Staff" icon="👥"><StaffManager /></ModulePage>} />
        <Route path="time-off" element={<ModulePage title="Time Off" icon="🏖️"><TimeOffManager /></ModulePage>} />
        <Route path="waitlist" element={<ModulePage title="Waitlist" icon="⏳"><WaitlistManager /></ModulePage>} />
        <Route path="chat-widgets" element={<ModulePage title="Chat Widgets" icon="💬"><ChatWidgetsManager /></ModulePage>} />
        <Route path="canned-responses" element={<ModulePage title="Canned Responses" icon="⚡"><CannedResponsesManager /></ModulePage>} />
        <Route path="chat-tags" element={<ModulePage title="Chat Tags" icon="🏷️"><ChatTagsManager /></ModulePage>} />
        <Route path="bot-flows" element={<ModulePage title="Bot Flows" icon="🤖"><BotFlowsManager /></ModulePage>} />
        <Route path="wa-contacts" element={<ModulePage title="WA Contacts" icon="📱"><WAContactsManager /></ModulePage>} />
        <Route path="wa-templates" element={<ModulePage title="WA Templates" icon="💬"><WATemplatesManager /></ModulePage>} />
        <Route path="quick-replies" element={<ModulePage title="Quick Replies" icon="💬"><QuickRepliesManager /></ModulePage>} />
        <Route path="wa-flows" element={<ModulePage title="WA Flows" icon="🔄"><WAFlowsManager /></ModulePage>} />
        <Route path="qr-codes" element={<ModulePage title="QR Codes" icon="📲"><WAQRCodes /></ModulePage>} />
        <Route path="form-templates" element={<ModulePage title="Form Templates" icon="📋"><FormTemplatesManager /></ModulePage>} />
        <Route path="media-enhanced" element={<MediaLibraryEnhanced />} />
        <Route path="coupons" element={<ModulePage title="Coupons" icon="🎟️"><CouponsManager /></ModulePage>} />
        <Route path="taxes" element={<ModulePage title="Tax Rates" icon="💰"><TaxRatesManager /></ModulePage>} />
        <Route path="invoices" element={<ModulePage title="Invoices" icon="🧾"><InvoicesManager /></ModulePage>} />
        <Route path="admin-roles" element={<ModulePage title="Admin Roles" icon="🔐"><AdminRolesManager /></ModulePage>} />
        <Route path="admin-users" element={<ModulePage title="Admin Users" icon="👤"><AdminUsersManager /></ModulePage>} />
        <Route path="audit-logs" element={<AuditLogsViewer />} />
        <Route path="export-import" element={<AdminExportImport />} />
        <Route path="crm/*" element={<CrmPage />} />
        <Route path="integrations" element={<ModulePage title="Integrations" icon="🔌"><IntegrationsPanel /></ModulePage>} />
        <Route path="notifications" element={<ModulePage title="Notifications" icon="🔔"><NotificationCenter /></ModulePage>} />
        <Route path="workflows" element={<ModulePage title="Workflows" icon="⚡"><WorkflowBuilder /></ModulePage>} />
        <Route path="webhooks" element={<ModulePage title="Webhooks" icon="🪝"><WebhooksManager /></ModulePage>} />
        <Route path="api-keys" element={<ModulePage title="API Keys" icon="🔑"><APIManager /></ModulePage>} />
        <Route path="ai-chatbot" element={<ModulePage title="AI Chatbot" icon="🤖"><AIChatbot /></ModulePage>} />
        <Route path="ai-content" element={<ModulePage title="AI Content" icon="✨"><AIContentGenerator /></ModulePage>} />
        <Route path="webhook-logs" element={<ModulePage title="Webhook Logs" icon="📋"><WebhookLogs /></ModulePage>} />
        <Route path="settings" element={<SettingsPage />} />
        {/* v3 NEW FEATURES */}
        <Route path="form-wizards" element={<ModulePage title="Form Builder" icon="📋"><FormWizardBuilder /></ModulePage>} />
        <Route path="meetings" element={<ModulePage title="Meetings" icon="📅"><MeetingManagement /></ModulePage>} />
        <Route path="staff-management" element={<ModulePage title="Staff & Resources" icon="👥"><StaffManagement /></ModulePage>} />
        <Route path="invoices-management" element={<ModulePage title="Invoices" icon="🧾"><InvoiceManagement /></ModulePage>} />
        <Route path="surveys" element={<ModulePage title="Surveys & Feedback" icon="📊"><SurveyManagement /></ModulePage>} />
        <Route path="ab-testing" element={<ModulePage title="A/B Testing" icon="🧪"><ABTestingPanel /></ModulePage>} />
        <Route path="notification-settings" element={<ModulePage title="Notifications" icon="🔔"><NotificationPreferences /></ModulePage>} />
        {/* v4 NEW MODULES */}
        <Route path="voip/*" element={<VoipDashboard />} />
        <Route path="funnels/*" element={<FunnelDashboard />} />
        <Route path="blog-enhanced/*" element={<BlogEnhanced />} />
        {/* v5 SECURITY */}
        <Route path="security/*" element={<SecurityDashboard />} />
        {/* v6 INTEGRATIONS HUB */}
        <Route path="integrations/*" element={<IntegrationsHub />} />
        {/* v7 INDUSTRY ONBOARDING */}
        <Route path="onboarding" element={<OnboardingWizard />} />
        {/* v8 INVENTORY & WAREHOUSE */}
        <Route path="inventory/*" element={<ModulePage title="Inventory & Warehouse" icon="📦"><InventoryWarehouse /></ModulePage>} />
        {/* v9 POS SYSTEM */}
        <Route path="pos/*" element={<ModulePage title="Point of Sale" icon="💰"><POSSystem /></ModulePage>} />
        {/* v10 SALES & MARKETING */}
        <Route path="marketing/*" element={<ModulePage title="Sales & Marketing" icon="📢"><SalesMarketing /></ModulePage>} />
        {/* v11 PHARMA DOMAIN */}
        <Route path="pharma/*" element={<ModulePage title="Pharmacy & Pharma" icon="💊"><PharmaDomain /></ModulePage>} />
        <Route path="pages/:id/preview" element={<LandingPreviewPage />} />
        <Route path="backups" element={<ModulePage title="Backups" icon="💾"><BackupManager /></ModulePage>} />
        <Route path="team-management" element={<TeamManagement />} />
        <Route path="maintenance-toggle" element={<MaintenanceToggle />} />
        <Route path="campaigns" element={<ModulePage title="Campaigns & Newsletters" icon="📧"><CampaignManager /></ModulePage>} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ToastProvider>
          <ConfirmProvider>
            <AuthProvider>
              <React.Suspense fallback={<p role="status">Loading…</p>}><AppContent /></React.Suspense>
            </AuthProvider>
          </ConfirmProvider>
        </ToastProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}

// ── Module wrapper pages ────────────────────────────────────
function BlogPage() {
  const tab = location.pathname.split('/').pop() || 'posts';
  const Comp = { posts: BlogManager, categories: BlogCategories, comments: BlogComments }[tab] || BlogManager;
  return <ModulePage title="Blog CMS" icon="📝"><Comp /></ModulePage>;
}
function CmsGalleryPage() {
  return <ModulePage title="Gallery" icon="🖼️"><CmsGalleryManager /></ModulePage>;
}
function ProductsPage() {
  return <ModulePage title="Products / Services" icon="📦"><ProductsManager /></ModulePage>;
}
function MarketingPage() {
  const tab = location.pathname.split('/').pop() || 'dashboard';
  const Comp = { dashboard: MarketingDashboard, campaigns: MarketingCampaigns, channels: MarketingChannels, templates: MarketingTemplates, automations: MarketingAutomations, logs: SMSLogs }[tab] || MarketingDashboard;
  return <ModulePage title="Marketing" icon="📢"><Comp /></ModulePage>;
}
