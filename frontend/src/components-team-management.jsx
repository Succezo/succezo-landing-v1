// ============================================================
//  TEAM MANAGEMENT (Admin)
//  Team list, invitations, roles
// ============================================================

import { useState, useEffect } from 'react';
import { useToast } from './components-missing-features.jsx';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

export default function TeamManagement() {
  const [admins, setAdmins] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', name: '', role: 'viewer' });
  const toast = useToast();

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const token = localStorage.getItem('bookme_token');
      const [adminsRes, invitesRes] = await Promise.all([
        fetch(`${API}/admin-users`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${API}/team/invitations`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      const adminsData = await adminsRes.json();
      const invitesData = await invitesRes.json();
      if (adminsData.rows) setAdmins(adminsData.rows);
      if (invitesData) setInvitations(invitesData);
    } catch (e) {
      toast.error('Failed to load team data');
    } finally {
      setLoading(false);
    }
  }

  async function sendInvite() {
    if (!inviteForm.email) { toast.error('Email is required'); return; }
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/team/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(inviteForm),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Invitation sent!');
        setShowInvite(false);
        setInviteForm({ email: '', name: '', role: 'viewer' });
        loadData();
      } else {
        toast.error(data.error || 'Failed to send invitation');
      }
    } catch (e) {
      toast.error('Network error');
    }
  }

  async function revokeInvite(id) {
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/team/invitations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast.success('Invitation revoked');
        loadData();
      } else {
        toast.error('Failed to revoke');
      }
    } catch (e) {
      toast.error('Network error');
    }
  }

  if (loading) return <div className="text-center py-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Team Management</h2>
          <p className="text-sm text-gray-600">Manage your team members and invitations</p>
        </div>
        <button
          onClick={() => setShowInvite(!showInvite)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          {showInvite ? 'Cancel' : '+ Invite Member'}
        </button>
      </div>

      {/* Invite form */}
      {showInvite && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold mb-4">Invite Team Member</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              type="email"
              placeholder="Email address"
              value={inviteForm.email}
              onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            />
            <input
              type="text"
              placeholder="Name (optional)"
              value={inviteForm.name}
              onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            />
            <select
              value={inviteForm.role}
              onChange={(e) => setInviteForm({ ...inviteForm, role: e.target.value })}
              className="px-3 py-2 border border-gray-300 rounded-lg"
            >
              <option value="admin">Admin</option>
              <option value="manager">Manager</option>
              <option value="agent">Agent</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <button onClick={sendInvite} className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Send Invitation
          </button>
        </div>
      )}

      {/* Team Members */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Team Members</h3>
        </div>
        {admins.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No team members yet</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {admins.map(admin => (
              <div key={admin.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                    {(admin.name || admin.email || 'A').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{admin.name || admin.email}</p>
                    <p className="text-sm text-gray-500">{admin.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded capitalize">{admin.role || 'admin'}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Invitations */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Pending Invitations</h3>
        </div>
        {invitations.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No pending invitations</div>
        ) : (
          <div className="divide-y divide-gray-200">
            {invitations.map(inv => (
              <div key={inv.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">{inv.name || inv.email}</p>
                  <p className="text-sm text-gray-500">{inv.email} · {inv.role} · Expires: {new Date(inv.expires_at).toLocaleDateString()}</p>
                </div>
                <div className="flex items-center gap-2">
                  {inv.accepted ? (
                    <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded">Accepted</span>
                  ) : (
                    <>
                      <button
                        onClick={() => revokeInvite(inv.id)}
                        className="text-xs px-2 py-1 bg-red-50 text-red-700 rounded hover:bg-red-100"
                      >
                        Revoke
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
