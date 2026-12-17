/**
 * Meeting Management — Meeting types, triggers, links, availability, video rooms
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function MeetingManagement({ adminId }) {
  const [tab, setTab] = useState('types');
  const [meetingTypes, setMeetingTypes] = useState([]);
  const [triggers, setTriggers] = useState([]);
  const [links, setLinks] = useState([]);
  const [availability, setAvailability] = useState([]);
  const [showCreateType, setShowCreateType] = useState(false);
  const [showCreateTrigger, setShowCreateTrigger] = useState(false);
  const [showAvailability, setShowAvailability] = useState(false);

  const providers = [
    { value: 'google', label: 'Google Meet', color: 'bg-green-100 text-green-700' },
    { value: 'zoom', label: 'Zoom', color: 'bg-blue-100 text-blue-700' },
    { value: 'teams', label: 'Microsoft Teams', color: 'bg-purple-100 text-purple-700' },
    { value: 'jitsi', label: 'Jitsi', color: 'bg-orange-100 text-orange-700' },
    { value: 'auto', label: 'Auto', color: 'bg-gray-100 text-gray-700' }
  ];

  const triggerEvents = [
    { value: 'booking_confirmed', label: 'Booking Confirmed' },
    { value: 'booking_rescheduled', label: 'Booking Rescheduled' },
    { value: 'reminder_1h', label: '1 Hour Reminder' },
    { value: 'reminder_15m', label: '15 Minute Reminder' },
    { value: 'reminder_1day', label: '1 Day Reminder' },
    { value: 'follow_up_24h', label: '24 Hour Follow-up' },
    { value: 'follow_up_7d', label: '7 Day Follow-up' }
  ];

  const channels = [
    { value: 'email', label: 'Email', icon: '📧' },
    { value: 'sms', label: 'SMS', icon: '📱' },
    { value: 'whatsapp', label: 'WhatsApp', icon: '💬' }
  ];

  useEffect(() => { loadAll(); }, []);

  function loadAll() {
    api.get('/meeting-types').then(r => setMeetingTypes(r.data || [])).catch(() => {});
    api.get('/meeting-triggers').then(r => setTriggers(r.data || [])).catch(() => {});
    api.get('/meetings/links').then(r => setLinks(r.data || [])).catch(() => {});
    api.get('/meeting-availability').then(r => setAvailability(r.data || [])).catch(() => {});
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Meeting System</h2>
        <p className="text-sm text-gray-500 mt-1">Configure meeting types, automatic links, triggers, and notifications</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {[['types', 'Meeting Types'], ['triggers', 'Notifications & Triggers'], ['links', 'Meeting Links'], ['availability', 'Availability'], ['video', 'Video Rooms']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`px-3 py-1.5 rounded-md text-sm transition ${tab === key ? 'bg-white shadow text-blue-600 font-medium' : 'text-gray-600 hover:text-gray-900'}`}>{label}</button>
        ))}
      </div>

      {tab === 'types' && (
        <div className="space-y-4">
          <button onClick={() => setShowCreateType(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ Add Meeting Type</button>
          {showCreateType && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="font-semibold mb-4">New Meeting Type</h3>
              <MeetingTypeForm onCreate={(data) => { api.post('/meeting-types', data).then(() => { setShowCreateType(false); loadAll(); }); }} onCancel={() => setShowCreateType(false)} providers={providers} />
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {meetingTypes.map(mt => (
              <div key={mt.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">{mt.name}</h3>
                  <span className={`px-2 py-0.5 rounded text-xs ${mt.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{mt.is_active ? 'Active' : 'Inactive'}</span>
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>⏱ {mt.duration} minutes</p>
                  <p>📍 {mt.location === 'video' ? 'Video Call' : mt.location}</p>
                  <p>🔗 {providers.find(p => p.value === mt.provider)?.label || mt.provider}</p>
                  {mt.buffer_time > 0 && <p>🔄 {mt.buffer_time} min buffer</p>}
                </div>
                <p className="text-xs text-gray-400 mt-3">{mt.description || ''}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'triggers' && (
        <div className="space-y-4">
          <button onClick={() => setShowCreateTrigger(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ Add Trigger</button>
          {showCreateTrigger && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <TriggerForm onCreate={(data) => { api.post('/meeting-triggers', data).then(() => { setShowCreateTrigger(false); loadAll(); }); }} onCancel={() => setShowCreateTrigger(false)} triggerEvents={triggerEvents} channels={channels} />
            </div>
          )}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Trigger</th><th className="p-3">Event</th><th className="p-3">Channels</th><th className="p-3">Offset</th><th className="p-3">Status</th></tr></thead>
              <tbody>
                {triggers.map(t => (
                  <tr key={t.id} className="border-t border-gray-100">
                    <td className="p-3 font-medium">{t.name}</td>
                    <td className="p-3 text-gray-600">{triggerEvents.find(te => te.value === t.trigger_type)?.label || t.trigger_type}</td>
                    <td className="p-3">{(JSON.parse(t.channels_json || '[]')).map(c => channels.find(ch => ch.value === c)?.icon).join(' ')}</td>
                    <td className="p-3">{t.offset_minutes >= 0 ? `${t.offset_minutes}m before` : `${Math.abs(t.offset_minutes)}m after`}</td>
                    <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${t.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{t.is_active ? 'Active' : 'Inactive'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'links' && <LinksPanel links={links} onRefresh={loadAll} providers={providers} />}
      {tab === 'availability' && <AvailabilityPanel availability={availability} onRefresh={loadAll} showCreate={showAvailability} onCreateSlot={(d) => { api.post('/meeting-availability', d).then(() => loadAll()); }} onToggleCreate={() => setShowAvailability(!showAvailability)} />}
      {tab === 'video' && <VideoRoomsPanel />}
    </div>
  );
}

function MeetingTypeForm({ onCreate, onCancel, providers }) {
  const [form, setForm] = useState({ name: '', duration: 30, buffer_time: 0, location: 'video', provider: 'auto', meeting_passcode: '', description: '' });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Duration (min)</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.duration} onChange={e => setForm({ ...form, duration: parseInt(e.target.value) })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Provider</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}>{providers.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}</select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Location</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })}><option value="video">Video Call</option><option value="phone">Phone</option><option value="in_person">In Person</option></select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Buffer (min)</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.buffer_time} onChange={e => setForm({ ...form, buffer_time: parseInt(e.target.value) })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Passcode</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.meeting_passcode} onChange={e => setForm({ ...form, meeting_passcode: e.target.value })} /></div>
      </div>
      <textarea className="w-full text-sm border border-gray-200 rounded-lg p-3" rows="2" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description..." />
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.name.trim()) return; onCreate(form); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create</button>
      </div>
    </div>
  );
}

function TriggerForm({ onCreate, onCancel, triggerEvents, channels }) {
  const [form, setForm] = useState({ name: '', trigger_type: 'reminder_1h', channels_json: ['email'], notify_customer: true, notify_staff: false, offset_minutes: -60, conditions_json: {} });
  const toggleChannel = (ch) => {
    setForm({ ...form, channels_json: form.channels_json.includes(ch) ? form.channels_json.filter(c => c !== ch) : [...form.channels_json, ch] });
  };
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Trigger Event</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.trigger_type} onChange={e => setForm({ ...form, trigger_type: e.target.value })}>{triggerEvents.map(te => <option key={te.value} value={te.value}>{te.label}</option>)}</select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Offset (minutes)</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.offset_minutes} onChange={e => setForm({ ...form, offset_minutes: parseInt(e.target.value) })} /></div>
      </div>
      <div>
        <label className="text-xs text-gray-500 block mb-2">Channels</label>
        <div className="flex gap-2">
          {channels.map(ch => (
            <button key={ch.value} type="button" onClick={() => toggleChannel(ch.value)} className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm border ${form.channels_json.includes(ch.value) ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-gray-200 text-gray-500'}`}>{ch.icon} {ch.label}</button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.notify_customer} onChange={e => setForm({ ...form, notify_customer: e.target.checked })} /> Notify customer</label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.notify_staff} onChange={e => setForm({ ...form, notify_staff: e.target.checked })} /> Notify staff</label>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.name.trim()) return; onCreate(form); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create Trigger</button>
      </div>
    </div>
  );
}

function LinksPanel({ links, onRefresh, providers }) {
  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Booking</th><th className="p-3">Provider</th><th className="p-3">Meeting URL</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
          <tbody>
            {links.map(link => (
              <tr key={link.id} className="border-t border-gray-100">
                <td className="p-3 font-medium">{link.booking_id?.slice(0, 8)}</td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${providers.find(p => p.value === link.provider)?.color}`}>{link.provider}</span></td>
                <td className="p-3 max-w-xs truncate"><a href={link.meeting_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs">{link.meeting_url}</a></td>
                <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs ${link.status === 'active' ? 'bg-green-100 text-green-700' : link.status === 'completed' ? 'bg-gray-100 text-gray-600' : 'bg-yellow-100 text-yellow-700'}`}>{link.status}</span></td>
                <td className="p-3"><button onClick={() => { navigator.clipboard.writeText(link.meeting_url); }} className="text-xs text-blue-600 hover:underline">Copy</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {links.length === 0 && <p className="text-sm text-gray-400 text-center py-8">Meeting links are auto-generated when bookings are confirmed</p>}
      </div>
    </div>
  );
}

function AvailabilityPanel({ availability, onRefresh, showCreate, onCreateSlot, onToggleCreate }) {
  return (
    <div className="space-y-4">
      <button onClick={onToggleCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">{showCreate ? 'Cancel' : '+ Add Availability Slot'}</button>
      {showCreate && <AvailabilityForm onCreate={onCreateSlot} onCancel={onToggleCreate} />}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {availability.map(slot => (
          <div key={slot.id} className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium text-sm">Day {slot.day_of_week !== null ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][slot.day_of_week] : 'All days'}</span>
                <p className="text-xs text-gray-500">{slot.start_time} — {slot.end_time} ({slot.timezone})</p>
              </div>
              <span className={`px-2 py-0.5 rounded text-xs ${slot.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{slot.is_active ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AvailabilityForm({ onCreate, onCancel }) {
  const [form, setForm] = useState({ day_of_week: null, start_time: '09:00', end_time: '17:00', timezone: 'UTC' });
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Day of Week</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={String(form.day_of_week ?? '')} onChange={e => setForm({ ...form, day_of_week: e.target.value === '' ? null : parseInt(e.target.value) })}><option value="">All days</option>{[0,1,2,3,4,5,6].map(d => <option key={d} value={d}>{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]}</option>)}</select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Start Time</label><input type="time" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">End Time</label><input type="time" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })} /></div>
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => onCreate(form)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Add Slot</button>
      </div>
    </div>
  );
}

function VideoRoomsPanel() {
  const [rooms, setRooms] = useState([]);
  useEffect(() => { api.get('/video-rooms').then(r => setRooms(r.data || [])).catch(() => {}); }, []);
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Room</th><th className="p-3">Provider</th><th className="p-3">URL</th><th className="p-3">Recording</th><th className="p-3">Locked</th></tr></thead>
        <tbody>
          {rooms.map(r => (
            <tr key={r.id} className="border-t border-gray-100">
              <td className="p-3 font-medium">{r.name}</td>
              <td className="p-3 capitalize">{r.provider}</td>
              <td className="p-3"><a href={r.room_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline text-xs">Join</a></td>
              <td className="p-3">{r.is_recording ? '🔴 Recording' : '—'}</td>
              <td className="p-3">{r.is_locked ? '🔒 Locked' : '🔓 Open'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rooms.length === 0 && <p className="text-sm text-gray-400 text-center py-8">Video rooms are created automatically for bookings</p>}
    </div>
  );
}

export default MeetingManagement;
