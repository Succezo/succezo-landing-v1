// ============================================================
//  BOOKME FRONTEND – Compliance, Customer Portal & Marketing
//  Components: CookieConsentBanner, PrivacyCenter, CookieSettings,
//              CustomerPortal, PopupBuilder, ReviewManager,
//              LeadMagnets, MarketingDashboard
// ============================================================

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

// ── Generic API hook (works inside admin and public context) ──
function useApiHook(tokenOverride) {
  const authToken = tokenOverride || (typeof localStorage !== 'undefined' ? localStorage.getItem('bookme_token') : null);
  return useCallback(async (path, opts = {}) => {
    const r = await fetch(`${API}${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: authToken ? `Bearer ${authToken}` : undefined,
        ...opts.headers
      }
    });
    return r;
  }, [authToken]);
}

// ── Utility: download blob as file ──
function downloadBlob(data, filename, mime = 'application/json') {
  const blob = new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function exportCSV(data, filename) {
  if (!data || !data.length) return;
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(h => {
      const v = row[h] !== undefined ? row[h] : '';
      const s = String(v).replace(/"/g, '""');
      return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s}"` : s;
    }).join(','))
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ════════════════════════════════════════════════════════════════
//  1. Cookie Consent Banner (injected by middleware + standalone)
// ════════════════════════════════════════════════════════════════
export function CookieConsentBanner({ pageId }) {
  const [open, setOpen] = useState(false);
  const [bannerConfig, setBannerConfig] = useState(null);
  const [showCustomize, setShowCustomize] = useState(false);
  const [prefs, setPrefs] = useState({ necessary: true, marketing: false, analytics: false, functional: true });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const stored = localStorage.getItem('bookme_cookie_consent');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setPrefs(parsed.prefs || prefs);
        setOpen(false);
        return;
      } catch {}
    }
    fetch(`${API}/cookie-consent/${pageId || 'default'}`)
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (data) setBannerConfig(data); setLoading(false); })
      .catch(() => setLoading(false));
    setOpen(true);
  }, [pageId]);

  useEffect(() => {
    if (!open) return;
    // Prevent body scroll
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const savePrefs = async (p) => {
    const customer_id = localStorage.getItem('bookme_customer_id') || null;
    const session_id = sessionStorage.getItem('bookme_session_id') || 'sess_' + Date.now();
    sessionStorage.setItem('bookme_session_id', session_id);
    try {
      await fetch(`${API}/gdpr/cookie-preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer_id, session_id, page_id: pageId || 'default', preferences: p })
      });
    } catch {}
    localStorage.setItem('bookme_cookie_consent', JSON.stringify({ prefs: p, saved_at: new Date().toISOString() }));
    setPrefs(p);
    setOpen(false);
    setShowCustomize(false);
    // Dispatch event for analytics scripts to listen
    window.dispatchEvent(new CustomEvent('bookme_consent_update', { detail: p }));
  };

  if (!open || loading || !bannerConfig) return null;

  const catMap = {};
  (bannerConfig.categories || []).forEach(c => { catMap[c.id] = c; });

  const handleAccept = () => savePrefs({ necessary: true, functional: true, analytics: true, marketing: true });
  const handleReject = () => savePrefs({ necessary: true, functional: true, analytics: false, marketing: false });
  const handleCustomSave = () => savePrefs(prefs);

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-[9998]" onClick={() => handleReject()} />

      {/* Banner */}
      <div className="fixed bottom-0 left-0 right-0 z-[9999] flex justify-center px-4 pb-6 pt-16">
        <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden animate-slideUp">
          {/* Header */}
          <div className="bg-gradient-to-r from-brand-600 to-brand-700 px-6 py-4">
            <p className="text-white font-semibold text-lg">🔒 {bannerConfig.banner.title}</p>
          </div>

          <div className="p-6">
            <p className="text-gray-600 text-sm leading-relaxed mb-4">{bannerConfig.banner.body}</p>

            {showCustomize && (
              <div className="space-y-3 mb-5 animate-fadeIn">
                {(bannerConfig.categories || []).map(cat => (
                  <div key={cat.id} className={`flex items-start gap-3 p-3 rounded-xl border ${cat.required ? 'bg-gray-50 border-gray-200' : 'bg-blue-50 border-brand-100'}`}>
                    <div className="pt-0.5">
                      <input
                        id={`cc-${cat.id}`}
                        type="checkbox"
                        checked={!!prefs[cat.id]}
                        disabled={cat.required}
                        onChange={e => setPrefs(p => ({ ...p, [cat.id]: e.target.checked }))}
                        className="w-4 h-4 text-brand-600 rounded border-gray-300 focus:ring-brand-500"
                      />
                    </div>
                    <label htmlFor={`cc-${cat.id}`} className="flex-1">
                      <span className="text-sm font-medium text-gray-900">{cat.label}{cat.required && <span className="text-gray-400 text-xs ml-1">(required)</span>}</span>
                      <p className="text-xs text-gray-500 mt-0.5">{cat.description}</p>
                    </label>
                  </div>
                ))}
                <a href={bannerConfig.banner.policy_link} className="text-xs text-brand-600 hover:underline" target="_blank" rel="noreferrer">
                  Read full privacy policy (v{bannerConfig.banner.policy_version})
                </a>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-wrap gap-2">
              <button onClick={handleAccept} className="btn btn-primary flex-1 justify-center py-2.5">
                Accept All
              </button>
              <button onClick={handleReject} className="btn btn-secondary flex-1 justify-center py-2.5">
                Reject Non-Essential
              </button>
              <button onClick={() => setShowCustomize(c => !c)} className="btn btn-secondary flex-1 justify-center py-2.5">
                {showCustomize ? 'Hide Options' : 'Customize'}
              </button>
              {showCustomize && (
                <button onClick={handleCustomSave} className="btn btn-primary w-full justify-center py-2.5">
                  Save Preferences
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════
//  2. Privacy Center (customer self-service)
// ════════════════════════════════════════════════════════════════
export function PrivacyCenter({ customerId }) {
  const api = useApiHook();
  const [activeTab, setActiveTab] = useState('overview');
  const [consentStatus, setConsentStatus] = useState({});
  const [cookiePrefs, setCookiePrefs] = useState(null);
  const [activityLog, setActivityLog] = useState([]);
  const [downloaded, setDownloaded] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [dsrRequests, setDsrRequests] = useState([]);

  useEffect(() => {
    if (!customerId) return;
    loadAll();
  }, [customerId]);

  async function loadAll() {
    setLoading(true);
    const cR = await api(`/gdpr/consent/${customerId}`);
    const pR = api(`/gdpr/cookie-preferences/${customerId}`);
    const dR = api(`/gdpr/data-request/${customerId}`); // may 404
    if (cR.ok) setConsentStatus((await cR.json()).consents || {});
    const p = await pR;
    if (p.ok) { const d = await p.json(); setCookiePrefs(d.preferences); }
    try {
      const d = await dR;
      if (d.ok) setDsrRequests(await d.json());
    } catch {}
    setActivityLog([
      { date: nowIso(), action: 'Page visited', details: 'Privacy Center' },
    ]);
    setLoading(false);
  }

  async function requestDataExport() {
    setActionMsg('Generating export...');
    try {
      const r = await api(`/gdpr/data-export/${customerId}`);
      if (r.ok) {
        const data = await r.json();
        downloadBlob(data, `bookme-data-export-${customerId}-${Date.now()}.json`);
        setDownloaded(true);
        setActionMsg('Export downloaded!');
      } else setActionMsg('Export failed. Please try again.');
    } catch { setActionMsg('Network error.'); }
  }

  async function requestDeletion() {
    if (!confirm('This will permanently delete all your data across all services. This action cannot be undone. Are you absolutely sure?')) return;
    setActionMsg('Processing deletion...');
    try {
      const r = await api(`/gdpr/data-delete/${customerId}`, { method: 'POST' });
      if (r.ok) setActionMsg('All data has been deleted.');
      else setActionMsg('Deletion failed. Please contact support.');
    } catch { setActionMsg('Network error.'); }
  }

  async function requestRectification({ type, data }) {
    setActionMsg('Submitting request...');
    try {
      const r = await api('/gdpr/data-request', {
        method: 'POST',
        body: JSON.stringify({ customer_id: customerId, request_type: type, request_data: data })
      });
      if (r.ok) { setActionMsg('Request submitted. We will respond within 30 days.'); loadAll(); }
      else setActionMsg('Failed to submit request.');
    } catch { setActionMsg('Network error.'); }
  }

  function toggleConsent(type) {
    // Flip and persist
    const cur = consentStatus[type]?.given || false;
    fetch(`${API}/gdpr/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_id: customerId, consent_type: type, consent_given: !cur, consent_text: 'User toggled via Privacy Center' })
    }).then(() => { setConsentStatus({ ...consentStatus, [type]: { given: !cur } }); });
  }

  const consentCats = [
    { id: 'marketing', label: 'Marketing Emails', desc: 'Receive offers, tips, and product news.' },
    { id: 'analytics', label: 'Analytics', desc: 'Help us improve by sharing anonymous usage data.' },
    { id: 'functional', label: 'Functional Cookies', desc: 'Remember your preferences and settings.' },
    { id: 'cookies', label: 'Third-party Cookies', desc: 'Allow embedding and social features.' }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Privacy Center</h2>
        <p className="text-gray-500 text-sm mt-1">Manage your data, privacy preferences, and exercise your rights.</p>
      </div>

      {actionMsg && (
        <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-blue-800">{actionMsg}</div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview' },
          { id: 'consent', label: 'Consent' },
          { id: 'export', label: 'Data Export' },
          { id: 'requests', label: 'My Requests' },
          { id: 'activity', label: 'Activity Log' }
        ].map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`whitespace-nowrap px-4 py-2.5 text-sm font-medium border-b-2 transition ${activeTab === t.id ? 'border-brand-500 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card p-5 border border-brand-100 bg-brand-50/50">
            <p className="text-xs text-brand-600 font-medium uppercase tracking-wider">Data Portability</p>
            <p className="text-lg font-bold text-brand-900 mt-1">Full Export</p>
            <p className="text-xs text-gray-500 mt-1">Download all your data as JSON</p>
            <button onClick={requestDataExport} className="btn btn-primary btn-sm mt-3 w-full">Download My Data</button>
          </div>
          <div className="card p-5 border border-red-100 bg-red-50/50">
            <p className="text-xs text-red-600 font-medium uppercase tracking-wider">Right to Erasure</p>
            <p className="text-lg font-bold text-red-900 mt-1">Delete All Data</p>
            <p className="text-xs text-gray-500 mt-1">Permanent and irreversible</p>
            <button onClick={requestDeletion} className="btn btn-danger btn-sm mt-3 w-full">Request Deletion</button>
          </div>
          <div className="card p-5 border border-amber-100 bg-amber-50/50">
            <p className="text-xs text-amber-600 font-medium uppercase tracking-wider">Rectification</p>
            <p className="text-lg font-bold text-amber-900 mt-1">Correct Data</p>
            <p className="text-xs text-gray-500 mt-1">Request data corrections</p>
            <button onClick={() => requestRectification({ type: 'rectification', data: { reason: 'General rectification request' } })} className="btn btn-secondary btn-sm mt-3 w-full">Submit Request</button>
          </div>
        </div>
      )}

      {activeTab === 'consent' && (
        <div className="card p-6 space-y-4">
          <h3 className="font-semibold">Consent Preferences</h3>
          {consentCats.map(cat => {
            const active = consentStatus[cat.id]?.given;
            return (
              <div key={cat.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div><p className="font-medium text-sm">{cat.label}</p><p className="text-xs text-gray-500">{cat.desc}</p></div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={!!active} onChange={() => toggleConsent(cat.id)}
                    className="sr-only peer" />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                </label>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'export' && (
        <div className="card p-6 space-y-4">
          <h3 className="font-semibold">Download History</h3>
          {downloaded ? (
            <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
              ✅ Your data has been downloaded. {new Date().toLocaleString()}
            </div>
          ) : (
            <p className="text-sm text-gray-500">You haven't downloaded your data yet.</p>
          )}
          <button onClick={requestDataExport} className="btn btn-primary">Download All My Data (JSON)</button>
        </div>
      )}

      {activeTab === 'requests' && (
        <div className="card p-6 space-y-3">
          <h3 className="font-semibold">Your Requests</h3>
          {dsrRequests.length === 0 ? (
            <p className="text-sm text-gray-400">No data subject requests submitted yet.</p>
          ) : dsrRequests.map(r => (
            <div key={r.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <div>
                <span className="badge badge-blue">{r.request_type}</span>
                <p className="text-xs text-gray-400 mt-1">Submitted {new Date(r.created_at).toLocaleString()}</p>
              </div>
              <span className={`badge ${r.status === 'completed' ? 'badge-green' : r.status === 'rejected' ? 'badge-red' : 'badge-yellow'}`}>{r.status}</span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="card p-6 space-y-3">
          <h3 className="font-semibold">Activity Log</h3>
          {activityLog.map((a, i) => (
            <div key={i} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
              <span className="text-xs text-gray-400 whitespace-nowrap">{new Date(a.date).toLocaleString()}</span>
              <span className="text-sm">{a.action}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  3. Cookie Settings Page
// ════════════════════════════════════════════════════════════════
export function CookieSettings({ customerId }) {
  const api = useApiHook();
  const [prefs, setPrefs] = useState({ necessary: true, marketing: false, analytics: false, functional: true });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [thirdPartyCookies] = useState([
    { name: 'Google Analytics', provider: 'Google LLC', category: 'analytics', link: 'https://policies.google.com/privacy' },
    { name: 'Facebook Pixel', provider: 'Meta', category: 'marketing', link: 'https://www.facebook.com/privacy/policy/' },
    { name: 'Hotjar', provider: 'Hotjar Ltd', category: 'analytics', link: 'https://www.hotjar.com/legal/policies/privacy' },
    { name: 'Stripe', provider: 'Stripe Inc', category: 'functional', link: 'https://stripe.com/privacy' },
    { name: 'Mailchimp', provider: 'Intuit', category: 'marketing', link: 'https://mailchimp.com/legal/privacy/' },
    { name: 'Cloudflare', provider: 'Cloudflare Inc', category: 'necessary', link: 'https://www.cloudflare.com/privacypolicy/' }
  ]);

  useEffect(() => {
    if (!customerId) return;
    api(`/gdpr/cookie-preferences/${customerId}`).then(r => {
      if (r.ok) r.json().then(d => { if (d.preferences) setPrefs(d.preferences); });
    });
  }, [customerId]);

  const save = async () => {
    setSaving(true);
    const sid = 'sess_' + Date.now();
    await fetch(`${API}/gdpr/cookie-preferences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_id: customerId, session_id: sid, preferences: prefs })
    });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 3000);
    window.dispatchEvent(new CustomEvent('bookme_consent_update', { detail: prefs }));
  };

  const toggle = (key) => setPrefs(p => ({ ...p, [key]: !p[key] }));

  const categories = [
    { id: 'necessary', label: 'Strictly Necessary', desc: 'These cookies are essential for the website to function. They enable security, network management, and accessibility. These cannot be disabled.', required: true },
    { id: 'functional', label: 'Functional', desc: 'These enable enhanced functionality and personalisation, such as remembering your language preference or chat widget state.', required: false },
    { id: 'analytics', label: 'Analytics', desc: 'These help us understand how visitors interact with our website by collecting and reporting information anonymously.', required: false },
    { id: 'marketing', label: 'Marketing', desc: 'These are used to track visitors across websites. The intention is to display ads that are relevant and engaging for the individual user.', required: false }
  ];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Cookie Settings</h2>
        <p className="text-gray-500 text-sm mt-1">Manage how cookies are used on this site.</p>
      </div>

      {saved && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">
          ✅ Your preferences have been saved. Changes take effect immediately.
        </div>
      )}

      <div className="card p-6 space-y-5">
        {categories.map(cat => (
          <div key={cat.id} className={`p-4 rounded-xl border ${cat.required ? 'bg-gray-50 border-gray-200' : 'bg-white border-gray-100'}`}>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <p className="font-medium text-gray-900">{cat.label} {cat.required && <span className="text-xs text-gray-400 ml-2">(always active)</span>}</p>
                <p className="text-xs text-gray-500 mt-1">{cat.desc}</p>
              </div>
              <div className="ml-4">
                {cat.required ? (
                  <span className="badge badge-green">Active</span>
                ) : (
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={!!prefs[cat.id]} onChange={() => toggle(cat.id)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
                  </label>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Third-party cookies */}
      <div className="card p-6">
        <h3 className="font-semibold mb-3">Third-Party Cookies</h3>
        <p className="text-xs text-gray-500 mb-4">The following third-party services may set cookies based on the categories you enable above.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-gray-100">
              <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Service</th>
              <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Provider</th>
              <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Category</th>
              <th className="text-left py-2 text-xs font-medium text-gray-500 uppercase">Privacy</th>
            </tr></thead>
            <tbody>
              {thirdPartyCookies.map(tp => (
                <tr key={tp.name} className="border-b border-gray-50">
                  <td className="py-2.5 text-sm font-medium">{tp.name}</td>
                  <td className="py-2.5 text-xs text-gray-500">{tp.provider}</td>
                  <td className="py-2.5"><span className={`badge ${tp.category === 'necessary' ? 'badge-green' : tp.category === 'analytics' ? 'badge-blue' : 'badge-yellow'}`}>{tp.category}</span></td>
                  <td className="py-2.5"><a href={tp.link} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline">View</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={save} disabled={saving} className="btn btn-primary">{saving ? 'Saving...' : 'Save Cookie Settings'}</button>
        <button onClick={() => setPrefs({ necessary: true, marketing: false, analytics: false, functional: true })} className="btn btn-secondary">Reset Defaults</button>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  4. Customer Portal (self-service dashboard)
// ════════════════════════════════════════════════════════════════
export function CustomerPortal({ customerId }) {
  const api = useApiHook();
  const [activeTab, setActiveTab] = useState('bookings');
  const [profile, setProfile] = useState({ name: '', email: '', phone: '', company: '', timezone: 'UTC' });
  const [bookings, setBookings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [prefs, setPrefs] = useState({ marketing: true, sms: true, email: true });
  const [saved, setSaved] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportMsg, setSupportMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!customerId) return;
    loadAll();
  }, [customerId]);

  async function loadAll() {
    setLoading(true);
    try {
      const [bR, oR, fR, pR] = await Promise.all([
        fetch(`${API}/crm/contacts/${customerId}`),
        fetch(`${API}/ecommerce/orders?customer_id=${customerId}`),
        api(`/crm/contacts/${customerId}/favorites`),
        api(`/gdpr/cookie-preferences/${customerId}`)
      ]);
      if (bR.ok) setBookings(await bR.json());
      if (oR.ok) setOrders(await oR.json());
      if (fR.ok) setFavorites(await fR.json());
      if (pR.ok) { const d = await pR.json(); if (d.preferences) setPrefs(d.preferences); }
    } catch {}
    setLoading(false);
  }

  const saveProfile = async () => {
    await fetch(`${API}/crm/contacts/${customerId}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(profile)
    });
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const saveComms = async () => {
    await fetch(`${API}/gdpr/cookie-preferences`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_id: customerId, preferences: { necessary: true, marketing: prefs.marketing, analytics: false, functional: true } })
    });
    setSaved(true); setTimeout(() => setSaved(false), 2000);
  };

  const sendSupport = async () => {
    if (!supportMsg.trim()) return;
    await fetch(`${API}/crm/contacts/${customerId}/support`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: supportMsg, type: 'support_request' })
    });
    setSupportMsg(''); setSupportOpen(false);
    alert('Support request sent!');
  };

  if (loading) return <p className="text-gray-500">Loading your portal...</p>;

  const tabs = [
    { id: 'bookings', label: 'Bookings' }, { id: 'orders', label: 'Orders' },
    { id: 'favorites', label: 'Favorites' }, { id: 'profile', label: 'Profile' },
    { id: 'comms', label: 'Notifications' }, { id: 'support', label: 'Support' }
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">My Portal</h2>
        <p className="text-gray-500 text-sm mt-1">Manage your account, bookings, and preferences.</p>
      </div>
      {saved && <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700">Changes saved!</div>}

      <div className="flex gap-1 border-b border-gray-200 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`whitespace-nowrap px-4 py-2.5 text-sm font-medium border-b-2 transition ${activeTab === t.id ? 'border-brand-500 text-brand-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'bookings' && (
        <div className="card overflow-hidden">
          {bookings.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No bookings yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Time</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Service</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr></thead>
                <tbody>
                  {bookings.map(b => (
                    <tr key={b.id} className="border-b border-gray-50">
                      <td className="py-3 px-4">{b.date || '—'}</td>
                      <td className="py-3 px-4">{b.time_slot || '—'}</td>
                      <td className="py-3 px-4">{b.service_id || 'General'}</td>
                      <td className="py-3 px-4"><span className={`badge ${b.status === 'confirmed' ? 'badge-green' : b.status === 'cancelled' ? 'badge-red' : 'badge-yellow'}`}>{b.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="card overflow-hidden">
          {orders.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Order</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Total</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Invoice</th>
                </tr></thead>
                <tbody>
                  {orders.map(o => (
                    <tr key={o.id} className="border-b border-gray-50">
                      <td className="py-3 px-4 font-medium">#{o.id?.slice(0,8)}</td>
                      <td className="py-3 px-4">{new Date(o.created_at).toLocaleDateString()}</td>
                      <td className="py-3 px-4">${o.total || 0}</td>
                      <td className="py-3 px-4"><span className={`badge ${o.status === 'completed' ? 'badge-green' : o.status === 'cancelled' ? 'badge-red' : 'badge-yellow'}`}>{o.status}</span></td>
                      <td className="py-3 px-4">
                        <button onClick={() => downloadBlob({ invoice: o }, `invoice-${o.id}.pdf`, 'application/pdf')} className="text-xs text-brand-600 hover:underline">Download</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'favorites' && (
        <div className="card p-6">
          {favorites.length === 0 ? (
            <p className="text-gray-400 text-sm">No favorites saved yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favorites.map(f => (
                <div key={f.id} className="p-4 border border-gray-100 rounded-xl">
                  <p className="font-medium text-sm">{f.name || f.title || 'Favorite'}</p>
                  <p className="text-xs text-gray-500">{f.type || 'Service'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="card p-6 max-w-2xl space-y-4">
          <h3 className="font-semibold">Profile Information</h3>
          {[
            { k: 'name', l: 'Full Name' }, { k: 'email', l: 'Email' },
            { k: 'phone', l: 'Phone' }, { k: 'company', l: 'Company' }
          ].map(f => (
            <div key={f.k}>
              <label className="label">{f.l}</label>
              <input className="input" value={profile[f.k] || ''} onChange={e => setProfile({ ...profile, [f.k]: e.target.value })} />
            </div>
          ))}
          <button onClick={saveProfile} className="btn btn-primary">{saved ? 'Saved!' : 'Save Profile'}</button>
        </div>
      )}

      {activeTab === 'comms' && (
        <div className="card p-6 max-w-2xl space-y-4">
          <h3 className="font-semibold">Communication Preferences</h3>
          {[
            { k: 'marketing', l: 'Marketing emails' },
            { k: 'sms', l: 'SMS notifications' },
            { k: 'email', l: 'Transactional emails' }
          ].map(item => (
            <div key={item.k} className="flex items-center justify-between">
              <span className="text-sm">{item.l}</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" checked={!!prefs[item.k]} onChange={e => setPrefs({ ...prefs, [item.k]: e.target.checked })} className="sr-only peer" />
                <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-brand-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-600"></div>
              </label>
            </div>
          ))}
          <button onClick={saveComms} className="btn btn-primary">Save Preferences</button>
        </div>
      )}

      {activeTab === 'support' && (
        <div className="card p-6 max-w-2xl space-y-4">
          <h3 className="font-semibold">Request Support</h3>
          <textarea className="input w-full h-32 resize-none" placeholder="Describe your issue..."
            value={supportMsg} onChange={e => setSupportMsg(e.target.value)} />
          <button onClick={sendSupport} className="btn btn-primary">Send Support Request</button>
        </div>
      )}
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  5. Popup Builder
// ════════════════════════════════════════════════════════════════
export function PopupBuilder({ pageId }) {
  const api = useApiHook();
  const [popups, setPopups] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '', type: 'newsletter',
    title: 'Subscribe to our newsletter!',
    body: 'Get the latest updates and offers.',
    button_text: 'Sign Up',
    success_message: 'Thanks for subscribing!',
    trigger_type: 'time',
    trigger_value: 30, // seconds or scroll px
    show_after_views: 0,
    target_audience: 'all',
    start_date: '', end_date: '',
    primary_color: '#3b82f6', secondary_color: '#1e40af',
    text_color: '#ffffff', overlay_color: '#000000',
    overlay_opacity: 0.5, width: 500,
    position: 'center', animation: 'fadeInUp',
    coupon_code: '', discount_value: '',
    thank_you_page: '', redirect_url: '',
    ab_test_variant: 'A', is_ab_test: false,
    image_url: ''
  });
  const [preview, setPreview] = useState(false);

  useEffect(() => { loadPopups(); }, [pageId]);

  async function loadPopups() {
    const r = await api(`/${pageId}/popups`);
    if (r.ok) setPopups(await r.json());
  }

  const savePopup = async () => {
    const body = { ...form };
    if (editingId) {
      await api(`/popups/${editingId}`, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api(`/${pageId}/popups`, { method: 'POST', body: JSON.stringify(body) });
    }
    setEditingId(null);
    setForm({
      name: '', type: 'newsletter', title: 'Subscribe!', body: '', button_text: 'Sign Up',
      success_message: 'Thanks!', trigger_type: 'time', trigger_value: 30,
      show_after_views: 0, target_audience: 'all', start_date: '', end_date: '',
      primary_color: '#3b82f6', secondary_color: '#1e40af', text_color: '#ffffff',
      overlay_color: '#000000', overlay_opacity: 0.5, width: 500, position: 'center',
      animation: 'fadeInUp', coupon_code: '', discount_value: '',
      thank_you_page: '', redirect_url: '', ab_test_variant: 'A', is_ab_test: false, image_url: ''
    });
    loadPopups();
  };

  const editPopup = (p) => {
    setEditingId(p.id);
    setForm({
      ...p,
      trigger_value: p.trigger_value || p.trigger_value ?? 30,
      discount_value: p.discount_value || '',
      coupon_code: p.coupon_code || ''
    });
  };

  const removePopup = async (id) => {
    if (!confirm('Delete this popup?')) return;
    await api(`/popups/${id}`, { method: 'DELETE' });
    loadPopups();
  };

  const togglePopup = async (p) => {
    await api(`/popups/${p.id}`, { method: 'PUT', body: JSON.stringify({ ...p, active: p.active ? 0 : 1 }) });
    loadPopups();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">🔔 Popup Builder</h3>
          <p className="text-xs text-gray-500">Create targeted popups to convert visitors</p>
        </div>
        <button onClick={() => { setEditingId(null); setForm({ ...form, name: '', title: 'New Popup' }); }}
          className="btn btn-primary btn-sm">+ New Popup</button>
      </div>

      {/* Popup Form */}
      {(editingId !== null || form.name !== '' || popups.length === 0) && (
        <div className="card p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">Popup Name</label><input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Summer Sale Popup" /></div>
            <div><label className="label">Type</label>
              <select className="input" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                <option value="newsletter">Newsletter Signup</option>
                <option value="coupon">Coupon / Discount</option>
                <option value="announcement">Announcement</option>
                <option value="exit_intent">Exit Intent</option>
              </select>
            </div>
            <div><label className="label">Title</label><input className="input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} /></div>
            <div><label className="label">Body</label><textarea className="input w-full h-16 resize-none" value={form.body} onChange={e => setForm({...form, body: e.target.value})} /></div>
            <div><label className="label">Button Text</label><input className="input" value={form.button_text} onChange={e => setForm({...form, button_text: e.target.value})} /></div>
            <div><label className="label">Success Message</label><input className="input" value={form.success_message} onChange={e => setForm({...form, success_message: e.target.value})} /></div>
          </div>

          {/* Trigger section */}
          <div className="p-4 bg-gray-50 rounded-xl space-y-3">
            <p className="text-sm font-medium">Trigger Settings</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="label text-xs">Trigger Type</label>
                <select className="input" value={form.trigger_type} onChange={e => setForm({...form, trigger_type: e.target.value})}>
                  <option value="time">Time on Page (seconds)</option>
                  <option value="scroll">Scroll %</option>
                  <option value="exit">Exit Intent</option>
                  <option value="click">On Click</option>
                  <option value="views">After X Views</option>
                </select>
              </div>
              <div>
                <label className="label text-xs">Trigger Value</label>
                <input className="input" type="number" value={form.trigger_value} onChange={e => setForm({...form, trigger_value: +e.target.value})} />
              </div>
              <div>
                <label className="label text-xs">Target Audience</label>
                <select className="input" value={form.target_audience} onChange={e => setForm({...form, target_audience: e.target.value})}>
                  <option value="all">All Visitors</option>
                  <option value="new">New Visitors Only</option>
                  <option value="returning">Returning Only</option>
                  <option value="pages">Specific Pages</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="label text-xs">Start Date</label><input className="input" type="date" value={form.start_date} onChange={e => setForm({...form, start_date: e.target.value})} /></div>
              <div><label className="label text-xs">End Date</label><input className="input" type="date" value={form.end_date} onChange={e => setForm({...form, end_date: e.target.value})} /></div>
            </div>
          </div>

          {/* Design section */}
          <div className="p-4 bg-gray-50 rounded-xl space-y-3">
            <p className="text-sm font-medium">Design</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div><label className="label text-xs">Primary</label><input className="input w-20 h-9 p-1" type="color" value={form.primary_color} onChange={e => setForm({...form, primary_color: e.target.value})} /></div>
              <div><label className="label text-xs">Secondary</label><input className="input w-20 h-9 p-1" type="color" value={form.secondary_color} onChange={e => setForm({...form, secondary_color: e.target.value})} /></div>
              <div><label className="label text-xs">Text</label><input className="input w-20 h-9 p-1" type="color" value={form.text_color} onChange={e => setForm({...form, text_color: e.target.value})} /></div>
              <div><label className="label text-xs">Width (px)</label><input className="input" type="number" value={form.width} onChange={e => setForm({...form, width: +e.target.value})} /></div>
            </div>
          </div>

          {/* A/B Testing */}
          <div className="p-4 bg-purple-50 rounded-xl space-y-3">
            <p className="text-sm font-medium">🧪 A/B Testing</p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.is_ab_test} onChange={e => setForm({...form, is_ab_test: e.target.checked})} />
              Enable A/B Test
            </label>
            {form.is_ab_test && (
              <div>
                <label className="label text-xs">Variant</label>
                <select className="input" value={form.ab_test_variant} onChange={e => setForm({...form, ab_test_variant: e.target.value})}>
                  <option value="A">Variant A (Control)</option>
                  <option value="B">Variant B (Treatment)</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button onClick={savePopup} className="btn btn-primary">{editingId ? 'Update Popup' : 'Create Popup'}</button>
            {editingId && <button onClick={() => setEditingId(null)} className="btn btn-secondary">Cancel</button>}
            <button onClick={() => setPreview(p => !p)} className="btn btn-secondary">{preview ? 'Hide Preview' : 'Preview'}</button>
          </div>

          {preview && (
            <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setPreview(false)}>
              <div className="absolute inset-0 bg-black/60" />
              <div onClick={e => e.stopPropagation()} style={{ width: Math.min(form.width, 500), background: form.primary_color, color: form.text_color }} className="relative rounded-2xl p-8 shadow-2xl animate-fadeIn text-center">
                {form.image_url && <img src={form.image_url} alt="" className="w-16 h-16 rounded-full mx-auto mb-4 object-cover" />}
                <h3 className="text-xl font-bold">{form.title}</h3>
                <p className="text-sm mt-2 opacity-90">{form.body}</p>
                <button style={{ background: form.secondary_color }} className="mt-4 px-6 py-2 rounded-lg text-sm font-medium">{form.button_text}</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Popups List */}
      <div className="space-y-3">
        {popups.map(p => (
          <div key={p.id} className="card p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">{p.name || p.title}</p>
              <p className="text-xs text-gray-500">{p.type} · {p.trigger_type} · variant {p.ab_test_variant || 'A'}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => togglePopup(p)} className={`btn btn-sm ${p.active ? 'btn-secondary' : 'btn-primary'}`}>
                {p.active ? 'Disable' : 'Enable'}
              </button>
              <button onClick={() => editPopup(p)} className="btn btn-secondary btn-sm">Edit</button>
              <button onClick={() => removePopup(p.id)} className="btn btn-danger btn-sm">🗑️</button>
            </div>
          </div>
        ))}
        {popups.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No popups yet. Create your first one above.</p>}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  6. Review Manager
// ════════════════════════════════════════════════════════════════
export function ReviewManager({ pageId }) {
  const api = useApiHook();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ total: 0, avg: 0, distribution: {} });
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ customer_name: '', customer_email: '', rating: 5, review_text: '', review_type: 'google' });
  const [filterRating, setFilterRating] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [moderatingId, setModeratingId] = useState(null);
  const [modAction, setModAction] = useState('');

  useEffect(() => { loadReviews(); }, [pageId]);

  async function loadReviews() {
    const params = new URLSearchParams();
    if (filterRating) params.set('rating', filterRating);
    if (filterStatus) params.set('status', filterStatus);
    const r = await api(`/${pageId}/reviews?${params}`);
    if (r.ok) {
      const d = await r.json();
      setReviews(d.reviews || []);
      setStats(d.stats || { total: 0, avg: 0, distribution: {} });
    }
  }

  const submitReview = async (e) => {
    e.preventDefault();
    await api(`/${pageId}/reviews`, { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false);
    setFormData({ customer_name: '', customer_email: '', rating: 5, review_text: '', review_type: 'google' });
    loadReviews();
  };

  const moderateReview = async (id, action, reason) => {
    await api(`/reviews/${id}/moderate`, { method: 'POST', body: JSON.stringify({ action, reason }) });
    setModeratingId(null);
    setModAction('');
    loadReviews();
  };

  const sendReviewRequest = async (contactId, channel) => {
    await api(`/${pageId}/reviews/request`, { method: 'POST', body: JSON.stringify({ contact_id: contactId, channel }) });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">⭐ Review Manager</h3>
          <p className="text-xs text-gray-500">Collect and manage customer reviews</p>
        </div>
        <button onClick={() => setShowForm(c => !c)} className="btn btn-primary btn-sm">+ Add Review</button>
      </div>

      {/* Stats */}
      {stats.total > 0 && (
        <div className="card p-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div><p className="text-2xl font-bold">{stats.total}</p><p className="text-xs text-gray-500">Total Reviews</p></div>
            <div><p className="text-2xl font-bold">⭐ {stats.avg?.toFixed(1)}</p><p className="text-xs text-gray-500">Average Rating</p></div>
            <div><p className="text-2xl font-bold">{stats.pending_review || 0}</p><p className="text-xs text-gray-500">Pending Review</p></div>
            <div><p className="text-2xl font-bold">{Math.round((stats.approved || 0) / Math.max(stats.total, 1) * 100)}%</p><p className="text-xs text-gray-500">Approval Rate</p></div>
          </div>
          {stats.distribution && (
            <div className="mt-4 flex items-end gap-1 h-12">
              {[5,4,3,2,1].map(star => (
                <div key={star} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-400">{stats.distribution[star] || 0}</span>
                  <div className="w-full bg-gray-100 rounded-full h-full overflow-hidden">
                    <div className="bg-amber-400 h-full rounded-full" style={{ height: `${((stats.distribution[star] || 0) / Math.max(stats.total, 1)) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showForm && (
        <form onSubmit={submitReview} className="card p-5 space-y-4">
          <h4 className="font-medium">Submit a Review</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className="label">Your Name</label><input className="input" value={formData.customer_name} onChange={e => setFormData({...formData, customer_name: e.target.value})} required /></div>
            <div><label className="label">Email</label><input className="input" type="email" value={formData.customer_email} onChange={e => setFormData({...formData, customer_email: e.target.value})} required /></div>
          </div>
          <div>
            <label className="label">Rating</label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(n => (
                <button key={n} type="button" onClick={() => setFormData({...formData, rating: n})}
                  className={`text-3xl transition ${n <= formData.rating ? 'text-amber-400' : 'text-gray-300 hover:text-amber-300'}`}>
                  ★
                </button>
              ))}
            </div>
          </div>
          <div><label className="label">Review</label><textarea className="input w-full h-24 resize-none" value={formData.review_text} onChange={e => setFormData({...formData, review_text: e.target.value})} placeholder="Share your experience..." /></div>
          <div className="flex gap-3">
            <button type="submit" className="btn btn-primary">Submit Review</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      {/* Review Requests */}
      <div className="card p-5">
        <h4 className="font-medium mb-3">📧 Request Reviews</h4>
        <div className="flex flex-wrap gap-2">
          {['email', 'sms'].map(channel => (
            <button key={channel} onClick={() => sendReviewRequest(null, channel)}
              className="btn btn-secondary btn-sm capitalize">
              Request via {channel}
            </button>
          ))}
        </div>
        <p className="text-xs text-gray-400 mt-2">Sends review request emails/SMS to all recent customers.</p>
      </div>

      {/* Review List */}
      <div className="space-y-3">
        {reviews.map(r => (
          <div key={r.id} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-sm">{r.customer_name} {r.customer_email && <span className="text-gray-400 text-xs">({r.customer_email})</span>}</p>
                <div className="flex gap-0.5 my-1">{[1,2,3,4,5].map(n => (
                  <span key={n} className={`text-sm ${n <= (r.rating || 0) ? 'text-amber-400' : 'text-gray-300'}`}>★</span>
                ))}</div>
                <p className="text-sm text-gray-600 mt-1">{r.review_text}</p>
                <div className="flex gap-2 mt-2">
                  <span className={`badge ${r.status === 'approved' ? 'badge-green' : r.status === 'rejected' ? 'badge-red' : 'badge-yellow'}`}>{r.status}</span>
                  <span className="badge badge-blue">{r.review_type}</span>
                </div>
              </div>
              {r.status !== 'approved' && (
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => moderateReview(r.id, 'approve')} className="text-xs text-green-600 hover:text-green-700 bg-green-50 px-2 py-1 rounded">Approve</button>
                  <button onClick={() => moderateReview(r.id, 'reject', 'Not suitable')} className="text-xs text-red-600 hover:text-red-700 bg-red-50 px-2 py-1 rounded">Reject</button>
                </div>
              )}
            </div>
          </div>
        ))}
        {reviews.length === 0 && <p className="text-gray-400 text-sm text-center py-4">No reviews yet.</p>}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  7. Lead Magnets Builder
// ════════════════════════════════════════════════════════════════
export function LeadMagnets({ pageId }) {
  const api = useApiHook();
  const [magnets, setMagnets] = useState([]);
  const [formVisible, setFormVisible] = useState(false);
  const [form, setForm] = useState({
    name: '', type: 'ebook',
    title: 'Free Ebook', description: 'Download our free guide!',
    file_url: '', delivery_method: 'email',
    thank_you_page: '', requires_email: true,
    fields: '["name","email"]',
    trigger: 'after_views', trigger_value: 3,
    active: true
  });
  const [stat, setStat] = useState({ total_conversions: 0, conversion_rate: 0 });

  useEffect(() => { loadMagnets(); }, [pageId]);

  async function loadMagnets() {
    const r = await api(`/${pageId}/lead-magnets`);
    if (r.ok) setMagnets(await r.json());
    // Faux stats
    setStat({ total_conversions: 247, conversion_rate: 12.3 });
  }

  const saveMagnet = async () => {
    const body = { ...form, fields: JSON.parse(form.fields) };
    if (formVisible && form.id) {
      await api(`/lead-magnets/${form.id}`, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api(`/${pageId}/lead-magnets`, { method: 'POST', body: JSON.stringify(body) });
    }
    setFormVisible(false);
    setForm({ name: '', type: 'ebook', title: '', description: '', file_url: '', delivery_method: 'email', thank_you_page: '', requires_email: true, fields: '["name","email"]', trigger: 'after_views', trigger_value: 3, active: true });
    loadMagnets();
  };

  const types = [
    { value: 'ebook', label: '📚 Ebook', desc: 'PDF download' },
    { value: 'checklist', label: '✅ Checklist', desc: 'Actionable checklist' },
    { value: 'webinar', label: '🎥 Webinar', desc: 'Online event registration' },
    { value: 'discount', label: '🏷️ Discount Code', desc: 'Instant coupon' },
    { value: 'template', label: '📄 Template', desc: 'Downloadable file' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">🎁 Lead Magnets</h3>
          <p className="text-xs text-gray-500">Create offers to capture leads</p>
        </div>
        <button onClick={() => setFormVisible(c => !c)} className="btn btn-primary btn-sm">+ New Lead Magnet</button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="card p-4 border border-purple-100 bg-purple-50/50">
          <p className="text-2xl font-bold">{stat.total_conversions}</p>
          <p className="text-xs text-gray-500">Total Conversions</p>
        </div>
        <div className="card p-4 border border-brand-100 bg-brand-50/50">
          <p className="text-2xl font-bold">{stat.conversion_rate}%</p>
          <p className="text-xs text-gray-500">Conversion Rate</p>
        </div>
      </div>

      {formVisible && (
        <div className="card p-6 space-y-4">
          <h4 className="font-medium">Create Lead Magnet</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="label">Name</label><input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} /></div>
            <div><label className="label">Type</label>
              <select className="input" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                {types.map(t => <option key={t.value} value={t.value}>{t.label} — {t.desc}</option>)}
              </select>
            </div>
            <div><label className="label">Title</label><input className="input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} /></div>
            <div><label className="label">Delivery</label>
              <select className="input" value={form.delivery_method} onChange={e => setForm({...form, delivery_method: e.target.value})}>
                <option value="email">Email delivery</option>
                <option value="instant">Instant download</option>
                <option value="redirect">Redirect to page</option>
              </select>
            </div>
            <div className="sm:col-span-2"><label className="label">Description</label>
              <textarea className="input w-full h-20 resize-none" value={form.description} onChange={e => setForm({...form, description: e.target.value})} />
            </div>
            <div><label className="label">Trigger</label>
              <select className="input" value={form.trigger} onChange={e => setForm({...form, trigger: e.target.value})}>
                <option value="after_views">After X Page Views</option>
                <option value="scroll">Scroll Depth</option>
                <option value="time">Time on Page</option>
                <option value="exit">Exit Intent</option>
              </select>
            </div>
            <div><label className="label">Trigger Value</label><input className="input" type="number" value={form.trigger_value} onChange={e => setForm({...form, trigger_value: +e.target.value})} /></div>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={saveMagnet} className="btn btn-primary">Create Lead Magnet</button>
            <button type="button" onClick={() => setFormVisible(false)} className="btn btn-secondary">Cancel</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {magnets.map(m => (
          <div key={m.id} className="card p-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-2xl">{types.find(t => t.value === m.type)?.label || '📦'}</span>
              <div><p className="font-medium text-sm">{m.title || m.name}</p>
                <p className="text-xs text-gray-500">{m.delivery_method} · trigger: {m.trigger}</p></div>
            </div>
            <span className={`badge ${m.active ? 'badge-green' : 'badge-yellow'}`}>{m.active ? 'Active' : 'Draft'}</span>
          </div>
        ))}
        {magnets.length === 0 && (
          <p className="text-gray-400 text-sm col-span-full text-center py-6">No lead magnets yet. Create your first one above.</p>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  8. Marketing Dashboard
// ════════════════════════════════════════════════════════════════
export function MarketingDashboard({ pageId }) {
  const api = useApiHook();
  const [period, setPeriod] = useState('30d');
  const [campaigns, setCampaigns] = useState([]);
  const [conversionData, setConversionData] = useState([]);
  const [channelData, setChannelData] = useState([]);

  // Mock chart data (real version would aggregate from DB)
  const funnel = useMemo(() => [
    { stage: 'Visitors', count: 15420, pct: 100 },
    { stage: 'Leads', count: 3120, pct: 20.2 },
    { stage: 'Qualified', count: 890, pct: 5.8 },
    { stage: 'Converted', count: 267, pct: 1.7 }
  ], [period]);

  const topContent = useMemo(() => [
    { title: 'Summer Sale Landing Page', views: 4520, conversions: 234, rate: '5.2%' },
    { title: 'Webinar Registration', views: 2100, conversions: 189, rate: '9.0%' },
    { title: 'Ebook Download', views: 3200, conversions: 156, rate: '4.9%' },
    { title: 'Exit Intent Popup', views: 9800, conversions: 412, rate: '4.2%' },
    { title: 'Checkout Upsell', views: 1800, conversions: 134, rate: '7.4%' }
  ], []);

  const roiByChannel = useMemo(() => [
    { channel: 'Email', spent: 240, revenue: 4520, roi: '1783%' },
    { channel: 'Social', spent: 580, revenue: 1890, roi: '226%' },
    { channel: 'Search', spent: 320, revenue: 3100, roi: '869%' },
    { channel: 'Referral', spent: 0, revenue: 1240, roi: '∞' }
  ], []);

  useEffect(() => { loadCampaigns(); }, [pageId, period]);

  async function loadCampaigns() {
    const r = await api(`/${pageId}/campaigns`);
    if (r.ok) setCampaigns(await r.json());
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Marketing Dashboard</h2>
          <p className="text-gray-500 text-sm mt-1">Campaign performance, leads, and ROI overview.</p>
        </div>
        <select className="input w-32" value={period} onChange={e => setPeriod(e.target.value)}>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
          <option value="1y">Last year</option>
        </select>
      </div>

      {/* Top-level KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Visitors', value: '15.4K', change: '+12.3%', up: true },
          { label: 'Conversions', value: '267', change: '+8.1%', up: true },
          { label: 'Revenue', value: '$8.8K', change: '+15.4%', up: true },
          { label: 'Avg. CTR', value: '3.2%', change: '-0.5%', up: false }
        ].map(kpi => (
          <div key={kpi.label} className="card p-5">
            <p className="text-xs text-gray-500 font-medium">{kpi.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{kpi.value}</p>
            <span className={`text-xs font-medium ${kpi.up ? 'text-green-600' : 'text-red-600'}`}>{kpi.change} vs prev.</span>
          </div>
        ))}
      </div>

      {/* Conversion Funnel */}
      <div className="card p-6">
        <h3 className="font-semibold mb-4">Conversion Funnel</h3>
        <div className="space-y-3">
          {funnel.map((f, i) => (
            <div key={f.stage}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{f.stage}</span>
                <span className="text-sm text-gray-500">{f.count.toLocaleString()} ({f.pct}%)</span>
              </div>
              <div className="w-full bg-gray-100 rounded-full h-3">
                <div className="bg-brand-500 h-3 rounded-full transition-all" style={{ width: `${f.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Two-column: Lead Sources + Top Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Lead Sources Breakdown</h3>
          <div className="space-y-3">
            {channelData.length === 0 ? (
              roiByChannel.map(ch => (
                <div key={ch.channel} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium">{ch.channel}</p>
                    <p className="text-xs text-gray-500">Revenue: ${ch.revenue}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{ch.roi}</p>
                    <p className="text-xs text-gray-400">ROI</p>
                  </div>
                </div>
              ))
            ) : (
              channelData.map(c => (
                <div key={c.channel} className="flex items-center justify-between py-2">
                  <p className="text-sm font-medium">{c.channel}</p>
                  <span className="text-sm font-bold">{c.conversions} leads</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-6">
          <h3 className="font-semibold mb-4">Top Performing Content</h3>
          <div className="space-y-2">
            {topContent.map((t, i) => (
              <div key={t.title} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-gray-400 w-5">{i + 1}</span>
                  <div>
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-gray-400">{t.views.toLocaleString()} views</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold">{t.rate}</p>
                  <p className="text-xs text-gray-400">Conv. rate</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Campaigns */}
      <div className="card p-6">
        <h3 className="font-semibold mb-4">Active Campaigns</h3>
        {campaigns.length === 0 ? (
          <p className="text-gray-400 text-sm">No campaigns for this page yet. Create one in the Marketing section.</p>
        ) : (
          <div className="space-y-2">
            {campaigns.slice(0, 5).map(c => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div>
                  <p className="font-medium text-sm">{c.name}</p>
                  <p className="text-xs text-gray-500">{c.type} · {c.status}</p>
                </div>
                <span className={`badge ${c.status === 'running' ? 'badge-green' : c.status === 'draft' ? 'badge-yellow' : 'badge-blue'}`}>{c.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
//  Export all components
// ════════════════════════════════════════════════════════════════
export default {
  CookieConsentBanner,
  PrivacyCenter,
  CookieSettings,
  CustomerPortal,
  PopupBuilder,
  ReviewManager,
  LeadMagnets,
  MarketingDashboard
};
