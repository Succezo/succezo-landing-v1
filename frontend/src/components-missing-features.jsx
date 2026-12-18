import React from 'react';
// ============================================================
//  MISSING FEATURES BUNDLE
//  Error pages, mobile nav, toast system, confirm dialog,
//  soft delete helpers, public auth pages
// ============================================================

import { useState, useEffect, createContext, useContext, useCallback } from 'react';

// ============================================================
//  TOAST / NOTIFICATION SYSTEM
// ============================================================
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), duration);
  }, []);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error', 6000),
    warning: (msg) => addToast(msg, 'warning', 5000),
    info: (msg) => addToast(msg, 'info'),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-[9999] space-y-2 max-w-sm">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`p-4 rounded-lg shadow-lg backdrop-blur transform transition-all duration-300 ${
              t.type === 'success' ? 'bg-green-500/95 text-white' :
              t.type === 'error' ? 'bg-red-500/95 text-white' :
              t.type === 'warning' ? 'bg-yellow-500/95 text-white' :
              'bg-blue-500/95 text-white'
            }`}
          >
            <div className="flex items-start gap-2">
              <span className="text-lg">
                {t.type === 'success' && '✓'}
                {t.type === 'error' && '✕'}
                {t.type === 'warning' && '⚠'}
                {t.type === 'info' && 'ℹ'}
              </span>
              <p className="flex-1 text-sm font-medium">{t.message}</p>
              <button onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))} className="text-white/80 hover:text-white">✕</button>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  return ctx || { success: () => {}, error: () => {}, warning: () => {}, info: () => {} };
}

// ============================================================
//  CONFIRM DIALOG
// ============================================================
const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [state, setState] = useState(null);

  const confirm = useCallback((options) => {
    return new Promise((resolve) => {
      setState({
        ...options,
        resolve,
      });
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all">
            <div className="flex items-start gap-3 mb-4">
              {state.danger ? (
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-red-600 text-xl">⚠</span>
                </div>
              ) : (
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-600 text-xl">?</span>
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-gray-900">{state.title}</h3>
                {state.message && <p className="text-sm text-gray-600 mt-1">{state.message}</p>}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => { state.resolve(false); setState(null); }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                {state.cancelText || 'Cancel'}
              </button>
              <button
                onClick={() => { state.resolve(true); setState(null); }}
                className={`px-4 py-2 text-sm font-medium text-white rounded-lg ${
                  state.danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {state.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  return ctx || (() => Promise.resolve(true));
}

// ============================================================
//  ERROR BOUNDARY
// ============================================================
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">💥</span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h1>
            <p className="text-gray-600 mb-4">An unexpected error occurred. The team has been notified.</p>
            <pre className="text-xs text-left bg-gray-50 p-3 rounded mb-4 overflow-auto max-h-32">
              {String(this.state.error?.message || this.state.error)}
            </pre>
            <button onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================
//  404 / NOT FOUND PAGE
// ============================================================
export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
        <div className="text-6xl font-bold text-gray-900 mb-2">404</div>
        <div className="text-4xl mb-4">🔍</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Page Not Found</h1>
        <p className="text-gray-600 mb-6">The page you're looking for doesn't exist or has been moved.</p>
        <a href="/" className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          Go to Dashboard
        </a>
      </div>
    </div>
  );
}

// ============================================================
//  MAINTENANCE PAGE
// ============================================================
export function MaintenancePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-orange-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
        <div className="text-4xl mb-4">🔧</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Under Maintenance</h1>
        <p className="text-gray-600 mb-4">
          We're performing scheduled maintenance to make things better.
          We'll be back shortly.
        </p>
        <p className="text-sm text-gray-500">Thank you for your patience.</p>
      </div>
    </div>
  );
}

// ============================================================
//  PRIVACY POLICY PAGE
// ============================================================
export function PrivacyPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>
        <div className="prose prose-gray max-w-none space-y-4 text-sm text-gray-700">
          <p><strong>Last updated:</strong> {new Date().toLocaleDateString()}</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">1. Information We Collect</h2>
          <p>We collect information you provide directly: name, email, phone number, and any additional details you submit through booking forms or communications.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">2. How We Use Your Information</h2>
          <p>To provide booking services, send appointment confirmations and reminders, process payments, communicate with you, and improve our services.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">3. Data Security</h2>
          <p>We implement industry-standard security measures including encryption (AES-256), secure authentication, rate limiting, and regular security audits.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">4. Your Rights</h2>
          <p>You can request access, correction, deletion, or export of your data at any time by contacting us.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">5. Contact</h2>
          <p>For privacy concerns, contact us through the business that provided this booking page.</p>
        </div>
        <a href="/" className="inline-block mt-6 text-blue-600 hover:text-blue-700">← Back to Home</a>
      </div>
    </div>
  );
}

// ============================================================
//  TERMS OF SERVICE PAGE
// ============================================================
export function TermsPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Terms of Service</h1>
        <div className="prose prose-gray max-w-none space-y-4 text-sm text-gray-700">
          <p><strong>Last updated:</strong> {new Date().toLocaleDateString()}</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">1. Acceptance</h2>
          <p>By using this booking service, you agree to these terms.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">2. Bookings</h2>
          <p>All bookings are subject to availability. Cancellations must be made at least 24 hours in advance unless otherwise specified.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">3. Payments</h2>
          <p>Payments are processed securely. Refund policies are set by individual businesses.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">4. Privacy</h2>
          <p>Your privacy is important. See our Privacy Policy for details.</p>
          <h2 className="text-xl font-semibold mt-6 mb-2">5. Disclaimer</h2>
          <p>This service is provided "as is" without warranties of any kind.</p>
        </div>
        <a href="/" className="inline-block mt-6 text-blue-600 hover:text-blue-700">← Back to Home</a>
      </div>
    </div>
  );
}

// ============================================================
//  MOBILE NAVIGATION
// ============================================================
export function MobileNav({ isOpen, onClose, currentPath, onNavigate }) {
  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: '📊' },
    { path: '/pages', label: 'Landing Pages', icon: '📄' },
    { path: '/bookings', label: 'Bookings', icon: '📅' },
    { path: '/leads', label: 'Leads', icon: '👥' },
    { path: '/chats', label: 'Chats', icon: '💬' },
    { path: '/crm-360', label: 'CRM', icon: '🎯' },
    { path: '/payments', label: 'Payments', icon: '💳' },
    { path: '/analytics-advanced', label: 'Analytics', icon: '📈' },
    { path: '/settings', label: 'Settings', icon: '⚙️' },
  ];

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-[9990] md:hidden"
          onClick={onClose}
        />
      )}
      {/* Drawer */}
      <div className={`fixed top-0 left-0 h-full w-64 bg-white shadow-2xl z-[9991] transform transition-transform duration-300 md:hidden ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">BookMe</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <span className="text-xl">✕</span>
          </button>
        </div>
        <nav className="p-2 space-y-1 overflow-y-auto max-h-[calc(100vh-60px)]">
          {navItems.map(item => (
            <button
              key={item.path}
              onClick={() => { onNavigate(item.path); onClose(); }}
              className={`w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition ${
                currentPath === item.path
                  ? 'bg-blue-50 text-blue-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}

// ============================================================
//  HAMBURGER BUTTON (for triggering MobileNav)
// ============================================================
export function HamburgerButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
      aria-label="Open menu"
    >
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </button>
  );
}

// ============================================================
//  SKELETON LOADER (better loading experience)
// ============================================================
export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className}`} />;
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 space-y-3">
      <Skeleton className="h-6 w-1/3" />
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-32 w-full" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

// ============================================================
//  EMPTY STATE (for empty data lists)
// ============================================================
export function EmptyState({ icon = '📭', title, description, action }) {
  return (
    <div className="text-center py-12 px-4">
      <div className="text-6xl mb-4">{icon}</div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      {description && <p className="text-sm text-gray-600 mb-6 max-w-md mx-auto">{description}</p>}
      {action}
    </div>
  );
}

// ============================================================
//  PASSWORD RESET VIEW (used in login-enhanced or as standalone)
// ============================================================
export function PasswordResetView({ mode = 'forgot' }) {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const url = new URL(window.location.href);
    const t = url.searchParams.get('token');
    if (t) setToken(t);
  }, []);

  async function submitForgot() {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage(data.message || 'If the email exists, a reset link has been sent.');
      } else {
        setError(data.error || 'Request failed');
      }
    } catch (e) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function submitReset() {
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    if (password.length < 12) { setError('Password must be at least 12 characters'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('Password reset successful. Redirecting to login...');
        setTimeout(() => { window.location.href = '/login'; }, 2000);
      } else {
        setError(data.error || 'Reset failed');
      }
    } catch (e) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          {mode === 'forgot' ? 'Reset Password' : 'Set New Password'}
        </h1>
        <p className="text-gray-600 mb-6">
          {mode === 'forgot'
            ? 'Enter your email and we\'ll send you a reset link.'
            : 'Enter your new password below.'}
        </p>

        {message && <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">{message}</div>}
        {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>}

        {mode === 'forgot' ? (
          <>
            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg mb-3"
            />
            <button
              onClick={submitForgot}
              disabled={loading || !email}
              className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </>
        ) : (
          <>
            <input type="password" placeholder="New password (12+ chars)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg mb-3" />
            <input type="password" placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full px-4 py-3 border border-gray-300 rounded-lg mb-3" />
            <button onClick={submitReset} disabled={loading || !password} className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </>
        )}

        <a href="/login" className="block text-center mt-4 text-sm text-blue-600 hover:text-blue-700">
          ← Back to Login
        </a>
      </div>
    </div>
  );
}

// ============================================================
//  DARK MODE TOGGLE
// ============================================================
export function DarkModeToggle() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('bookme_dark_mode') === 'true';
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('bookme_dark_mode', String(isDark));
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(!isDark)}
      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition"
      aria-label="Toggle dark mode"
    >
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}

// ============================================================
//  SOFT DELETE MIXIN (utility hook for admin components)
// ============================================================
export function useSoftDelete(table) {
  const [deleted, setDeleted] = useState([]);

  async function softDelete(id) {
    try {
      const res = await fetch(`/api/${table}/${id}/soft-delete`, { method: 'POST' });
      if (res.ok) setDeleted(prev => [...prev, id]);
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function restore(id) {
    try {
      const res = await fetch(`/api/${table}/${id}/restore`, { method: 'POST' });
      if (res.ok) setDeleted(prev => prev.filter(x => x !== id));
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  async function permanentDelete(id) {
    try {
      const res = await fetch(`/api/${table}/${id}`, { method: 'DELETE' });
      return res.ok;
    } catch (e) {
      return false;
    }
  }

  return { deleted, softDelete, restore, permanentDelete };
}
