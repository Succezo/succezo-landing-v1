// ============================================================
//  CAMPAIGN & NEWSLETTER MANAGEMENT UI
// ============================================================

import { useState, useEffect } from 'react';
import { useToast } from './components-missing-features.jsx';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

export default function CampaignManager() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [sending, setSending] = useState(null);
  const toast = useToast();
  const [form, setForm] = useState({ name: '', type: 'drip', trigger_type: 'manual', trigger_event: '', audience: 'all', subject: '', body: '', start_date: '', end_date: '' });

  useEffect(() => { loadCampaigns(); }, []);

  async function loadCampaigns() {
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/campaigns`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setCampaigns(data);
      }
    } catch (e) { toast.error('Failed to load campaigns'); }
    finally { setLoading(false); }
  }

  async function saveCampaign() {
    if (!form.name) { toast.error('Campaign name required'); return; }
    try {
      const token = localStorage.getItem('bookme_token');
      const isEdit = form.id;
      const url = isEdit ? `${API}/campaigns/${form.id}` : `${API}/campaigns`;
      const method = isEdit ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        toast.success(isEdit ? 'Campaign updated' : 'Campaign created');
        setShowForm(false);
        setForm({ name: '', type: 'drip', trigger_type: 'manual', trigger_event: '', audience: 'all', subject: '', body: '', start_date: '', end_date: '' });
        loadCampaigns();
      } else {
        const data = await res.json();
        toast.error(data.error || 'Failed');
      }
    } catch (e) { toast.error('Network error'); }
  }

  async function sendCampaign(id) {
    if (!confirm('Send this campaign to all recipients?')) return;
    setSending(id);
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/campaigns/${id}/send`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) toast.success(data.message || 'Campaign sent');
      else toast.error(data.error || 'Failed');
    } catch (e) { toast.error('Network error'); }
    finally { setSending(null); }
  }

  const statusColors = { draft: 'bg-gray-100 text-gray-700', active: 'bg-green-100 text-green-700', sending: 'bg-blue-100 text-blue-700' };
  const typeIcons = { drip: '💧', newsletter: '📰', automated: '⚡' };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Campaigns & Newsletters</h2>
          <p className="text-sm text-gray-600">Email campaigns, drip sequences, and newsletters</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
          {showForm ? 'Cancel' : '+ New Campaign'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 space-y-4">
          <h3 className="text-lg font-semibold">New Campaign</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input placeholder="Campaign name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="px-3 py-2 border border-gray-300 rounded-lg" />
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="px-3 py-2 border border-gray-300 rounded-lg">
              <option value="drip">Drip Sequence</option>
              <option value="newsletter">Newsletter</option>
              <option value="automated">Automated</option>
            </select>
            <select value={form.trigger_type} onChange={e => setForm({ ...form, trigger_type: e.target.value })} className="px-3 py-2 border border-gray-300 rounded-lg">
              <option value="manual">Manual</option>
              <option value="signup">On Signup</option>
              <option value="booking_confirmed">After Booking</option>
              <option value="booking_cancelled">On Cancellation</option>
              <option value="payment_completed">After Payment</option>
            </select>
            <select value={form.audience} onChange={e => setForm({ ...form, audience: e.target.value })} className="px-3 py-2 border border-gray-300 rounded-lg">
              <option value="all">All Contacts</option>
              <option value="new_leads">New Leads</option>
              <option value="active_bookings">Active Bookings</option>
              <option value="past_customers">Past Customers</option>
              <option value="inactive">Inactive Users</option>
            </select>
            <input placeholder="Subject" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} className="px-3 py-2 border border-gray-300 rounded-lg md:col-span-2" />
            <textarea placeholder="Email body (HTML supported)" value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} rows={4} className="px-3 py-2 border border-gray-300 rounded-lg md:col-span-2" />
          </div>
          <div className="flex gap-2">
            <button onClick={saveCampaign} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save Campaign</button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {campaigns.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No campaigns yet. Create your first campaign above.</div>
          ) : (
            <div className="divide-y divide-gray-200">
              {campaigns.map(c => (
                <div key={c.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{typeIcons[c.type] || '📧'}</span>
                    <div>
                      <p className="font-medium text-gray-900">{c.name}</p>
                      <p className="text-sm text-gray-500">{c.audience} · {c.trigger_type}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs px-2 py-1 rounded ${statusColors[c.status] || 'bg-gray-100'}`}>{c.status}</span>
                    {c.status === 'draft' && (
                      <button onClick={() => sendCampaign(c.id)} disabled={sending === c.id} className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                        {sending === c.id ? 'Sending...' : 'Send'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
