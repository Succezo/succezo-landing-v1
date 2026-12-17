/**
 * Staff & Resource Management
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function StaffManagement({ adminId }) {
  const [staff, setStaff] = useState([]);
  const [resources, setResources] = useState([]);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [showResourceForm, setShowResourceForm] = useState(false);
  const [tab, setTab] = useState('staff');

  useEffect(() => { loadAll(); }, []);

  function loadAll() {
    api.get('/staff').then(r => setStaff(r.data || [])).catch(() => {});
    api.get(`/resources/public/${adminId}`).then(r => setResources(r.data || [])).catch(() => {});
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Staff & Resources</h2>
          <p className="text-sm text-gray-500 mt-1">Manage your team, availability, and bookable resources</p>
        </div>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {[['staff', 'Staff Members'], ['resources', 'Resources'], ['performance', 'Performance']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`px-3 py-1.5 rounded-md text-sm transition ${tab === key ? 'bg-white shadow text-blue-600 font-medium' : 'text-gray-600 hover:text-gray-900'}`}>{label}</button>
        ))}
      </div>

      {tab === 'staff' && (
        <div className="space-y-4">
          <button onClick={() => setShowStaffForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ Add Staff Member</button>
          {showStaffForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold mb-4">New Staff Member</h3>
              <StaffForm onCreate={(data) => { api.post('/staff', data).then(() => { setShowStaffForm(false); loadAll(); }); }} onCancel={() => setShowStaffForm(false)} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {staff.map(s => (
              <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold">{s.name?.[0]?.toUpperCase() || '?'}</div>
                  <div><h3 className="font-semibold">{s.name}</h3><span className="text-xs text-gray-500 capitalize">{s.role}</span></div>
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  {s.email && <p>📧 {s.email}</p>}
                  {s.phone && <p>📞 {s.phone}</p>}
                  <p>📅 Max {s.max_bookings_per_day} bookings/day</p>
                  {s.commission_pct > 0 && <p>💰 {s.commission_pct}% commission</p>}
                </div>
                {(s.skills_json || []).length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">{(s.skills_json || []).map(skill => <span key={skill} className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs">{skill}</span>)}</div>
                )}
                <div className="flex gap-2 mt-4">
                  <button onClick={() => { window.location.hash = `staff-${s.id}`; }} className="text-xs text-blue-600 hover:underline">View Details</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'resources' && (
        <div className="space-y-4">
          <button onClick={() => setShowResourceForm(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ Add Resource</button>
          {showResourceForm && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold mb-4">New Resource</h3>
              <ResourceForm onCreate={(data) => { api.post('/resources', data).then(() => { setShowResourceForm(false); loadAll(); }); }} onCancel={() => setShowResourceForm(false)} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resources.map(r => (
              <div key={r.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <h3 className="font-semibold">{r.name}</h3>
                <span className="text-xs text-gray-500 capitalize">{r.type}</span>
                <p className="text-sm text-gray-600 mt-2">{r.description || 'No description'}</p>
                {r.location && <p className="text-sm text-gray-600">📍 {r.location}</p>}
                <div className="flex items-center justify-between mt-3 text-xs text-gray-500">
                  <span>Capacity: {r.capacity}</span>
                  <span>${r.price_per_hour}/hr</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'performance' && <PerformancePanel staff={staff} />}
    </div>
  );
}

function StaffForm({ onCreate, onCancel }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', role: 'agent', color: '#3B82F6', max_bookings_per_day: 10, commission_pct: 0, skills_json: [], services_json: [] });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Email</label><input type="email" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Phone</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Role</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}><option value="agent">Agent</option><option value="manager">Manager</option><option value="specialist">Specialist</option><option value="admin">Admin</option></select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Max Bookings/Day</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.max_bookings_per_day} onChange={e => setForm({ ...form, max_bookings_per_day: parseInt(e.target.value) })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Commission %</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.commission_pct} onChange={e => setForm({ ...form, commission_pct: parseFloat(e.target.value) })} /></div>
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.name.trim()) return; onCreate(form); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Add Staff</button>
      </div>
    </div>
  );
}

function ResourceForm({ onCreate, onCancel }) {
  const [form, setForm] = useState({ name: '', type: 'room', description: '', location: '', capacity: 1, price_per_hour: 0 });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Type</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option value="room">Room</option><option value="equipment">Equipment</option><option value="vehicle">Vehicle</option></select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Capacity</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.capacity} onChange={e => setForm({ ...form, capacity: parseInt(e.target.value) })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Price/Hour ($)</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.price_per_hour} onChange={e => setForm({ ...form, price_per_hour: parseFloat(e.target.value) })} /></div>
      </div>
      <textarea className="w-full text-sm border border-gray-200 rounded-lg p-3" rows="2" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description..." />
      <input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} placeholder="Location" />
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.name.trim()) return; onCreate(form); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Add Resource</button>
      </div>
    </div>
  );
}

function PerformancePanel({ staff }) {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    api.get('/staff/stats').then(r => setStats(r.data)).catch(() => {});
  }, []);
  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-gray-900">{stats.total_staff}</div><div className="text-xs text-gray-500">Total Staff</div></div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-green-600">{stats.active_staff}</div><div className="text-xs text-gray-500">Active</div></div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-blue-600">{stats.upcoming_appointments}</div><div className="text-xs text-gray-500">Upcoming</div></div>
          <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-purple-600">${stats.monthly_revenue?.toFixed(0) || 0}</div><div className="text-xs text-gray-500">Monthly Revenue</div></div>
        </div>
      )}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Staff</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
          <tbody>
            {staff.map(s => (
              <tr key={s.id} className="border-t border-gray-100">
                <td className="p-3 font-medium">{s.name}</td>
                <td className="p-3 capitalize">{s.role}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${s.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{s.is_active ? 'Active' : 'Inactive'}</span></td>
                <td className="p-3"><button onClick={() => api.post(`/staff/${s.id}/performance/recalculate`).then(() => alert('Performance recalculated'))} className="text-xs text-blue-600 hover:underline">Recalculate</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default StaffManagement;
