// ============================================================
//  MAINTENANCE MODE TOGGLE UI
// ============================================================

import { useState, useEffect } from 'react';
import { useToast } from './components-missing-features.jsx';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

export default function MaintenanceToggle() {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => { loadStatus(); }, []);

  async function loadStatus() {
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/admin/maintenance`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setEnabled(data.enabled);
        setMessage(data.message || '');
      }
    } catch (e) { toast.error('Failed to load maintenance status'); }
    finally { setLoading(false); }
  }

  async function toggle() {
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/admin/maintenance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ enabled: !enabled, message }),
      });
      if (res.ok) {
        setEnabled(!enabled);
        toast.success(enabled ? 'Maintenance mode disabled' : 'Maintenance mode enabled');
      } else {
        toast.error('Failed to toggle');
      }
    } catch (e) { toast.error('Network error'); }
  }

  if (loading) return <div className="text-center py-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div></div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Maintenance Mode</h2>
        <p className="text-sm text-gray-600">Take your site offline for updates and maintenance</p>
      </div>

      <div className={`rounded-xl p-6 ${enabled ? 'bg-red-50 border-2 border-red-300' : 'bg-green-50 border-2 border-green-300'}`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <span className={`w-3 h-3 rounded-full ${enabled ? 'bg-red-500' : 'bg-green-500'}`}></span>
              {enabled ? 'Maintenance Mode Active' : 'Site Online'}
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              {enabled
                ? 'Public visitors will see a maintenance page. Admins can still access the dashboard.'
                : 'Your site is live and accessible to all visitors.'}
            </p>
          </div>
          <button
            onClick={toggle}
            className={`px-6 py-2 rounded-lg font-medium ${
              enabled ? 'bg-red-600 text-white hover:bg-red-700' : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {enabled ? 'Disable' : 'Enable Maintenance'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-3">
        <h4 className="text-sm font-semibold text-gray-700">Maintenance Message</h4>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
          placeholder="We are performing scheduled maintenance. Please check back soon."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
        />
        <p className="text-xs text-gray-500">This message will be displayed to visitors while maintenance mode is active.</p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <h4 className="text-sm font-semibold text-blue-900 mb-2">📋 Tips</h4>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Scheduled maintenance: Enable mode, perform updates, then disable</li>
          <li>Admins can always access the dashboard while maintenance is active</li>
          <li>Bookmark pages will still resolve correctly</li>
          <li>Public booking pages will show the maintenance message</li>
        </ul>
      </div>
    </div>
  );
}
