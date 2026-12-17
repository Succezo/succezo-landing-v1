// ============================================================
//  INTEGRATIONS PANEL
//  Third-party integrations: Slack, Zapier, QuickBooks, Google Calendar, Microsoft Teams, SendGrid, Twilio, Trello, Asana
// ============================================================

import { useState, useEffect } from 'react';
import { useToast } from './components-missing-features.jsx';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

const INTEGRATIONS = [
  { id: 'slack', name: 'Slack', icon: '💬', desc: 'Send notifications to Slack channels', color: '#4A154B', fields: [
    { key: 'webhook_url', label: 'Webhook URL', type: 'url', required: true },
    { key: 'channel', label: 'Default Channel', type: 'text', placeholder: '#general' },
  ]},
  { id: 'zapier', name: 'Zapier', icon: '⚡', desc: 'Trigger workflows via Zapier webhooks', color: '#FF4A00', fields: [
    { key: 'webhook_url', label: 'Zapier Webhook URL', type: 'url', required: true },
  ]},
  { id: 'quickbooks', name: 'QuickBooks', icon: '💰', desc: 'Sync invoices and payments to QuickBooks', color: '#2CA01C', fields: [
    { key: 'client_id', label: 'Client ID', type: 'text', required: true },
    { key: 'client_secret', label: 'Client Secret', type: 'password', required: true },
    { key: 'realm_id', label: 'Realm ID', type: 'text', required: true },
  ]},
  { id: 'google-calendar', name: 'Google Calendar', icon: '📅', desc: 'Sync bookings to Google Calendar', color: '#4285F4', fields: [
    { key: 'client_id', label: 'Client ID', type: 'text', required: true },
    { key: 'client_secret', label: 'Client Secret', type: 'password', required: true },
  ]},
  { id: 'microsoft-teams', name: 'Microsoft Teams', icon: '👥', desc: 'Post notifications to Teams channels', color: '#6264A7', fields: [
    { key: 'webhook_url', label: 'Webhook URL', type: 'url', required: true },
  ]},
  { id: 'sendgrid', name: 'SendGrid', icon: '📧', desc: 'Use SendGrid for transactional emails', color: '#1A82E2', fields: [
    { key: 'api_key', label: 'API Key', type: 'password', required: true },
    { key: 'sender_email', label: 'Sender Email', type: 'email', required: true },
  ]},
  { id: 'twilio', name: 'Twilio', icon: '📱', desc: 'Send SMS notifications via Twilio', color: '#F22F46', fields: [
    { key: 'account_sid', label: 'Account SID', type: 'text', required: true },
    { key: 'auth_token', label: 'Auth Token', type: 'password', required: true },
    { key: 'from_number', label: 'From Number', type: 'text', placeholder: '+1234567890', required: true },
  ]},
  { id: 'trello', name: 'Trello', icon: '📋', desc: 'Create cards from bookings on Trello', color: '#0079BF', fields: [
    { key: 'api_key', label: 'API Key', type: 'text', required: true },
    { key: 'token', label: 'Token', type: 'password', required: true },
    { key: 'board_id', label: 'Board ID', type: 'text', required: true },
    { key: 'list_id', label: 'List ID', type: 'text', required: true },
  ]},
  { id: 'asana', name: 'Asana', icon: '✅', desc: 'Create tasks in Asana for new bookings', color: '#F06A6A', fields: [
    { key: 'access_token', label: 'Access Token', type: 'password', required: true },
    { key: 'project_id', label: 'Project ID', type: 'text', required: true },
  ]},
];

export default function IntegrationsPanel() {
  const [connected, setConnected] = useState({});
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [showConfig, setShowConfig] = useState(null);
  const toast = useToast();

  useEffect(() => { loadSettings(); }, []);

  async function loadSettings() {
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/integrations`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setConnected(data.connected || {});
        setSettings(data.settings || {});
      }
    } catch (e) { toast.error('Failed to load integrations'); }
    finally { setLoading(false); }
  }

  async function saveIntegration(integrationId) {
    try {
      const token = localStorage.getItem('bookme_token');
      const fields = INTEGRATIONS.find(i => i.id === integrationId)?.fields || [];
      const formData = {};
      fields.forEach(f => { formData[f.key] = settings[integrationId]?.[f.key] || ''; });

      const res = await fetch(`${API}/integrations/${integrationId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ config: formData, enabled: true }),
      });

      if (res.ok) {
        toast.success('Integration saved');
        setShowConfig(null);
        loadSettings();
      } else {
        toast.error('Failed to save integration');
      }
    } catch (e) { toast.error('Network error'); }
  }

  async function toggleIntegration(id) {
    try {
      const token = localStorage.getItem('bookme_token');
      await fetch(`${API}/integrations/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ enabled: !connected[id] }),
      });
      loadSettings();
    } catch (e) { toast.error('Failed to toggle'); }
  }

  function updateSetting(integrationId, key, value) {
    setSettings(s => ({
      ...s,
      [integrationId]: { ...(s[integrationId] || {}), [key]: value },
    }));
  }

  if (loading) return <div className="text-center py-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Integrations</h2>
          <p className="text-sm text-gray-600">Connect your favorite tools and services</p>
        </div>
        <p className="text-sm text-gray-500">{Object.values(connected).filter(Boolean).length} connected</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {INTEGRATIONS.map(int => {
          const isConnected = connected[int.id];
          return (
            <div key={int.id} className={`bg-white rounded-xl shadow-sm border-2 transition-all ${isConnected ? 'border-green-300 bg-green-50' : 'border-gray-200 hover:border-blue-300'}`}>
              <div className="p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl" style={{ backgroundColor: int.color + '20' }}>
                      {int.icon}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{int.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">{int.desc}</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={!!isConnected} onChange={() => toggleIntegration(int.id)} className="sr-only peer" />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500"></div>
                  </label>
                </div>
                {isConnected && (
                  <div className="mt-3 flex items-center gap-1 text-xs text-green-700">
                    <span>●</span> Connected
                  </div>
                )}
              </div>
              <div className="px-5 pb-4">
                <button
                  onClick={() => setShowConfig(showConfig === int.id ? null : int.id)}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  {isConnected ? 'Configure' : 'Connect'}
                </button>
              </div>
              {showConfig === int.id && (
                <div className="border-t border-gray-200 p-5 bg-gray-50 rounded-b-xl space-y-3">
                  <h4 className="text-sm font-semibold text-gray-700">Configure {int.name}</h4>
                  {int.fields.map(field => (
                    <div key={field.key}>
                      <label className="block text-xs font-medium text-gray-600 mb-1">{field.label}{field.required && ' *'}</label>
                      <input
                        type={field.type}
                        value={settings[int.id]?.[field.key] || ''}
                        onChange={(e) => updateSetting(int.id, field.key, e.target.value)}
                        placeholder={field.placeholder || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      />
                    </div>
                  ))}
                  <button
                    onClick={() => saveIntegration(int.id)}
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                  >
                    Save Integration
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
