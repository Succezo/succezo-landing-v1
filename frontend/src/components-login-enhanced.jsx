import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

const api = async (url, opts = {}) => {
  const r = await fetch(url, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  if (!r.ok) {
    let message = 'Request failed';
    try {
      const e = await r.json();
      if (e.error) message = e.error;
    } catch { /* use fallback */ }
    if (r.status === 429) message = 'Too many attempts. Please wait a few minutes.';
    if (r.status === 403) message = 'Your IP has been blocked due to suspicious activity.';
    if (r.status === 401) message = 'Invalid email or password';
    throw new Error(message);
  }
  return r.json();
};

function EyeIcon({ open }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {open ? (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      )}
    </svg>
  );
}

function Spinner() {
  return (
    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

export default function EnhancedLoginPage({ view: initialView = 'login' }) {
  const navigate = useNavigate();

  const [view, setView] = useState(initialView); // login | 2fa | forgot | reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [code, setCode] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(false);

  const codeRef = useRef(null);
  const fadeRef = useRef(null);

  useEffect(() => {
    if (view === '2fa' && codeRef.current) codeRef.current.focus();
  }, [view]);

  useEffect(() => {
    let timer;
    if (cooldown) {
      timer = setTimeout(() => setCooldown(false), 30000);
    }
    return () => clearTimeout(timer);
  }, [cooldown]);

  const validateEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const validatePassword = (v) => v.length >= 8;

  const storeToken = (token) => {
    if (rememberMe) localStorage.setItem('bookme_token', token);
    else sessionStorage.setItem('bookme_token', token);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateEmail(email)) { setError('Please enter a valid email address'); return; }
    if (!validatePassword(password)) { setError('Password must be at least 8 characters'); return; }

    setLoading(true);
    try {
      const res = await api(`${API}/auth/login`, {
        method: 'POST',
        body: JSON.stringify({ email, password, remember_me: rememberMe }),
      });

      if (res.requires_2fa) {
        setView('2fa');
        setCode('');
        setError('');
        setFailedAttempts(0);
      } else if (res.token) {
        storeToken(res.token);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message);
      setFailedAttempts((p) => {
        const next = p + 1;
        if (next >= 3) setCooldown(true);
        return next;
      });
    } finally {
      setLoading(false);
    }
  };

  const handle2FA = async (e) => {
    e.preventDefault();
    setError('');

    const codeStr = String(code).trim();
    if (codeStr.length < 6) { setError('Please enter the full 6-digit code'); return; }

    setLoading(true);
    try {
      const res = await api(`${API}/auth/2fa/verify`, {
        method: 'POST',
        body: JSON.stringify({ token: codeStr, temp_token: undefined }),
      });
      storeToken(res.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
      setCode('');
      if (codeRef.current) codeRef.current.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setError('');
    if (!validateEmail(resetEmail)) { setError('Please enter a valid email address'); return; }

    setLoading(true);
    try {
      await api(`${API}/auth/forgot-password`, {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });
      setSuccess('If an account exists with that email, you will receive a password reset link.');
      setView('reset');
      setResetEmail('');
    } catch (err) {
      // Always show success message even on error to prevent email enumeration
      setSuccess('If an account exists with that email, you will receive a password reset link.');
      setView('reset');
      setResetEmail('');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!validatePassword(newPassword)) { setError('Password must be at least 8 characters'); return; }
    if (newPassword !== confirmPassword) { setError('Passwords do not match'); return; }

    setLoading(true);
    try {
      const url = new URL(window.location.href);
      const token = url.searchParams.get('token');
      if (!token) { setError('Invalid or expired reset link'); setLoading(false); return; }

      await api(`${API}/auth/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ token, password: newPassword }),
      });
      setSuccess('Password reset successful! You can now log in.');
      setView('login');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCodeChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
    setCode(val);
    setError('');
  };

  const fadeTransition = (content) => (
    <div
      ref={fadeRef}
      key={view}
      className="animate-fadeIn"
      style={{ animation: 'fadeIn 0.3s ease-out' }}
    >
      {content}
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 px-4">
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        .input-transition { transition: border-color 0.2s, box-shadow 0.2s; }
      `}</style>

      <div className="w-full max-w-md">
        {fadeTransition(
          <div className="bg-white rounded-2xl shadow-2xl p-8 sm:p-10">
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-indigo-100 text-indigo-600 mb-4">
                <span className="text-2xl">{view === '2fa' ? '🔑' : view === 'forgot' || view === 'reset' ? '🔒' : '🔐'}</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">
                {view === 'login' && 'Welcome back'}
                {view === '2fa' && 'Two-Factor Authentication'}
                {view === 'forgot' && 'Reset password'}
                {view === 'reset' && 'Set new password'}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                {view === 'login' && 'Sign in to your BookMe account'}
                {view === '2fa' && 'Enter the 6-digit code from your authenticator app'}
                {view === 'forgot' && 'We will send you a reset link'}
                {view === 'reset' && 'Choose a strong password'}
              </p>
            </div>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
                <span className="text-base leading-none">!</span>
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                {success}
              </div>
            )}

            {view === 'login' && (
              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    id="email" type="email" required
                    value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 input-transition
                      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="you@example.com"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                  <div className="relative">
                    <input
                      id="password" type={showPassword ? 'text' : 'password'} required
                      value={password} onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-4 py-2.5 pr-10 rounded-lg border border-gray-300 input-transition
                        focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                      placeholder="••••••••"
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}>
                      <EyeIcon open={showPassword} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500" />
                    <span className="text-sm text-gray-600">Remember me for 30 days</span>
                  </label>
                  <button type="button" onClick={() => { setView('forgot'); setError(''); setSuccess(''); }}
                    className="text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                    Forgot password?
                  </button>
                </div>

                {rememberMe && (
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <span>🔒</span> You will stay signed in for 30 days
                  </p>
                )}

                <button
                  type="submit" disabled={loading || cooldown}
                  className="w-full py-2.5 rounded-lg font-semibold text-white
                    bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400
                    focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2
                    flex items-center justify-center gap-2 transition-colors">
                  {loading ? <><Spinner /> Signing in...</> : cooldown ? 'Please wait...' : 'Sign In'}
                </button>

                {failedAttempts >= 3 && cooldown && (
                  <p className="text-center text-xs text-amber-600">
                    Too many failed attempts. Please wait before trying again.
                  </p>
                )}
              </form>
            )}

            {view === '2fa' && (
              <form onSubmit={handle2FA} className="space-y-5">
                <div>
                  <label htmlFor="code" className="block text-sm font-medium text-gray-700 mb-1">
                    {useBackupCode ? 'Backup Code' : 'Verification Code'}
                  </label>
                  <input
                    ref={codeRef}
                    id="code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={handleCodeChange}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 input-transition
                      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
                      text-center text-2xl tracking-widest font-mono"
                    placeholder={useBackupCode ? 'Enter code' : '000000'}
                    autoComplete="one-time-code"
                  />
                </div>

                <button type="button"
                  onClick={() => { setUseBackupCode(!useBackupCode); setCode(''); setError(''); }}
                  className="text-sm text-indigo-600 hover:text-indigo-800">
                  {useBackupCode ? 'Use authenticator app instead' : 'Use a backup code instead'}
                </button>

                <div className="flex gap-3">
                  <button type="button" onClick={() => { setView('login'); setCode(''); setError(''); }}
                    className="flex-1 py-2.5 rounded-lg font-semibold border border-gray-300 text-gray-700
                      hover:bg-gray-50 transition-colors">
                    Back
                  </button>
                  <button type="submit" disabled={loading}
                    className="flex-1 py-2.5 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700
                      disabled:bg-indigo-400 flex items-center justify-center gap-2 transition-colors">
                    {loading ? <><Spinner /> Verifying...</> : 'Verify'}
                  </button>
                </div>
              </form>
            )}

            {view === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-5">
                <div>
                  <label htmlFor="resetEmail" className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                  <input
                    id="resetEmail" type="email" required
                    value={resetEmail} onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 input-transition
                      focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="you@example.com"
                  />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => { setView('login'); setError(''); setSuccess(''); }}
                    className="flex-1 py-2.5 rounded-lg font-semibold border border-gray-300 text-gray-700
                      hover:bg-gray-50 transition-colors">
                    Back to login
                  </button>
                  <button type="submit" disabled={loading}
                    className="flex-1 py-2.5 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700
                      disabled:bg-indigo-400 flex items-center justify-center gap-2 transition-colors">
                    {loading ? <><Spinner /> Sending...</> : 'Send Reset Link'}
                  </button>
                </div>
              </form>
            )}

            {view === 'reset' && (
              <div className="space-y-5">
                {success ? (
                  <div className="text-center space-y-4">
                    <div className="p-4 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
                      {success}
                    </div>
                    <button onClick={() => { setView('login'); setSuccess(''); setError(''); }}
                      className="w-full py-2.5 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700
                        focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors">
                      Go to Login
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleReset} className="space-y-5">
                    <div>
                      <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                      <input
                        id="newPassword" type="password" required
                        value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 input-transition
                          focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="••••••••"
                      />
                    </div>
                    <div>
                      <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">Confirm Password</label>
                      <input
                        id="confirmPassword" type="password" required
                        value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 input-transition
                          focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                        placeholder="••••••••"
                      />
                    </div>
                    <div className="flex gap-3">
                      <button type="button" onClick={() => { setView('forgot'); setError(''); setSuccess(''); }}
                        className="flex-1 py-2.5 rounded-lg font-semibold border border-gray-300 text-gray-700
                          hover:bg-gray-50 transition-colors">
                        Back
                      </button>
                      <button type="submit" disabled={loading}
                        className="flex-1 py-2.5 rounded-lg font-semibold text-white bg-indigo-600 hover:bg-indigo-700
                          disabled:bg-indigo-400 flex items-center justify-center gap-2 transition-colors">
                        {loading ? <><Spinner /> Resetting...</> : 'Reset Password'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
