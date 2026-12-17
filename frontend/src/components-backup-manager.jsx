// ============================================================
//  BACKUP MANAGEMENT UI
// ============================================================

import { useState, useEffect } from 'react';
import { useToast } from './components-missing-features.jsx';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';

export default function BackupManager() {
  const [backups, setBackups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const toast = useToast();

  useEffect(() => { loadBackups(); }, []);

  async function loadBackups() {
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/admin/backups`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setBackups(data);
      }
    } catch (e) { toast.error('Failed to load backups'); }
    finally { setLoading(false); }
  }

  async function createBackup() {
    setCreating(true);
    try {
      const token = localStorage.getItem('bookme_token');
      const res = await fetch(`${API}/admin/backups/create`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) { toast.success('Backup created'); loadBackups(); }
      else toast.error('Failed to create backup');
    } catch (e) { toast.error('Network error'); }
    finally { setCreating(false); }
  }

  async function deleteBackup(filename) {
    if (!confirm('Delete this backup permanently?')) return;
    try {
      const token = localStorage.getItem('bookme_token');
      await fetch(`${API}/admin/backups/${filename}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      toast.success('Backup deleted');
      loadBackups();
    } catch (e) { toast.error('Failed to delete'); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Backup Management</h2>
          <p className="text-sm text-gray-600">Database backups with automatic daily snapshots</p>
        </div>
        <button
          onClick={createBackup}
          disabled={creating}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {creating ? 'Creating...' : '+ Create Backup Now'}
        </button>
      </div>

      {/* Backup info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-200">
          <p className="text-sm text-gray-500">Total Backups</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{backups.length}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-200">
          <p className="text-sm text-gray-500">Schedule</p>
          <p className="text-lg font-bold text-gray-900 mt-1">Daily at 2:00 AM</p>
          <p className="text-xs text-gray-500">7-day retention</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-200">
          <p className="text-sm text-gray-500">Status</p>
          <p className="text-lg font-bold text-green-600 mt-1">● Automated</p>
          <p className="text-xs text-gray-500">Auto-creates daily snapshots</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {backups.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No backups yet. Create your first backup above.</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Filename</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Size</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">Created</th>
                  <th className="text-left px-6 py-3 text-xs font-medium text-gray-500 uppercase">SHA256</th>
                  <th className="text-right px-6 py-3 text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {backups.map(b => (
                  <tr key={b.id || b.filename} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{b.filename}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{b.sizeHuman || (b.size ? (b.size / 1024 / 1024).toFixed(2) + ' MB' : 'N/A')}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{new Date(b.createdAt || b.created_at).toLocaleString()}</td>
                    <td className="px-6 py-4 text-xs text-gray-400 font-mono">{b.sha256?.slice(0, 12)}...</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => deleteBackup(b.filename)}
                        className="text-sm text-red-600 hover:text-red-700"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
