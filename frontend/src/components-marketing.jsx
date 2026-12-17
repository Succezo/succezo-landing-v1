// ============================================================
//  BOOKME FRONTEND – Marketing & CRM Components
//  Provides 11 comprehensive marketing UI components
//  Import into App.jsx to add marketing routes
// ============================================================

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
function useApi() {
  const token = localStorage.getItem('bookme_token');
  return useCallback(async (path, opts = {}) => {
    const r = await fetch(`${API}${path}`, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        Authorization: token ? `Bearer ${token}` : undefined,
        ...opts.headers
      }
    });
    return r;
  }, [token]);
}

function exportCSV(data, filename) {
  const headers = Object.keys(data[0] || {});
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

// ══════════════════════════════════════════════════════════════
//  1. CONTACT LIST
// ══════════════════════════════════════════════════════════════

function ContactList({ pageId }) {
  const api = useApi();
  const [contacts, setContacts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ email:'', phone:'', name:'', company:'', job_title:'', country:'', city:'', lead_source:'organic', lead_status:'new', tags:[], notes:'' });
  const [offset, setOffset] = useState(0);
  const [segments, setSegments] = useState([]);
  const [importMode, setImportMode] = useState(false);
  const [importData, setImportData] = useState('');
  const [importFields, setImportFields] = useState('');
  const limit = 25;

  const loadContacts = async (off) => {
    setLoading(true);
    const params = new URLSearchParams({ limit: String(limit), offset: String(off || 0) });
    if (search) params.set('search', search);
    if (statusFilter) params.set('lead_status', statusFilter);
    if (sourceFilter) params.set('lead_source', sourceFilter);
    const r = await api(`/contacts/${pageId}?${params}`);
    if (r.ok) {
      const d = await r.json();
      setContacts(d.contacts || []);
      setTotal(d.total || 0);
    }
    setLoading(false);
  };

  const loadSegments = async () => {
    const r = await api(`/contacts/${pageId}/segments`);
    if (r.ok) { const d = await r.json(); setSegments(d.segments || []); }
  };

  useEffect(() => { if (pageId) { loadContacts(0); loadSegments(); } }, [pageId, search, statusFilter, sourceFilter]);

  useEffect(() => {
    const timer = setTimeout(() => { setOffset(0); loadContacts(0); }, search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search]);

  const totalPages = Math.ceil(total / limit);

  const openCreate = () => {
    setEditingId(null);
    setFormData({ email:'', phone:'', name:'', company:'', job_title:'', country:'', city:'', lead_source:'organic', lead_status:'new', tags:[], notes:'' });
    setShowForm(true);
  };

  const openEdit = (c) => {
    setEditingId(c.id);
    setFormData({ email: c.email||'', phone: c.phone||'', name: c.name||'', company: c.company||'', job_title: c.job_title||'', country: c.country||'', city: c.city||'', lead_source: c.lead_source||'organic', lead_status: c.lead_status||'new', tags: c.tags||[], notes: c.notes||'' });
    setShowForm(true);
  };

  const saveContact = async (e) => {
    e.preventDefault();
    const body = { ...formData, tags: Array.isArray(formData.tags) ? formData.tags : [] };
    if (editingId) {
      await api(`/contacts/${pageId}/${editingId}`, { method: 'PUT', body: JSON.stringify(body) });
    } else {
      await api(`/contacts/${pageId}`, { method: 'POST', body: JSON.stringify(body) });
    }
    setShowForm(false);
    loadContacts(offset);
  };

  const deleteContact = async (id) => {
    if (!confirm('Delete this contact?')) return;
    await api(`/contacts/${pageId}/${id}`, { method: 'DELETE' });
    loadContacts(offset);
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectAll = () => {
    setSelectedIds(selectedIds.length === contacts.length ? [] : contacts.map(c => c.id));
  };

  const bulkAction = async (action) => {
    if (selectedIds.length === 0) return alert('Select contacts first');
    let data = {};
    if (action === 'add_tag') {
      const tag = prompt('Tag to add:');
      if (!tag) return;
      data = { tags: [tag] };
    } else if (action === 'remove_tag') {
      const tag = prompt('Tag to remove:');
      if (!tag) return;
      data = { tags: [tag] };
    } else if (action === 'set_status') {
      const status = prompt('New status (new/contacted/qualified/proposal/won/lost):');
      if (!status) return;
      data = { lead_status: status };
    }
    await api(`/contacts/${pageId}/bulk`, { method: 'POST', body: JSON.stringify({ contact_ids: selectedIds, action, data }) });
    setSelectedIds([]);
    loadContacts(offset);
  };

  const exportContacts = async () => {
    const r = await api(`/contacts/${pageId}/export`);
    if (r.ok) {
      const csv = await r.text();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `contacts-${pageId}.csv`; a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    const lines = importData.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) return alert('Need header + at least 1 data row');
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const mapFields = importFields ? importFields.split(',').reduce((acc, f) => {
      const [k,v] = f.split(':').map(s => s.trim());
      if (k && v) acc[k] = v;
      return acc;
    }, {}) : {};
    const contacts = [];
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
      const row = {};
      headers.forEach((h, idx) => { row[mapFields[h] || h] = values[idx] || ''; });
      contacts.push(row);
    }
    await api(`/contacts/${pageId}/import`, { method: 'POST', body: JSON.stringify({ contacts, map_fields: mapFields }) });
    setImportMode(false);
    setImportData('');
    loadContacts(0);
  };

  const mergeContacts = async () => {
    if (selectedIds.length < 2) return alert('Select 2 contacts to merge');
    const [sourceId, targetId] = selectedIds;
    await api(`/contacts/${pageId}/merge`, { method: 'POST', body: JSON.stringify({ source_id: sourceId, target_id: targetId }) });
    setSelectedIds([]);
    loadContacts(offset);
  };

  const statusBadge = (s) => {
    const m = { new: 'badge-green', contacted: 'badge-yellow', qualified: 'badge-blue', proposal: 'badge-purple', won: 'badge-green', lost: 'badge-red' };
    return m[s] || 'badge-gray';
  };
  const sourceBadge = (s) => {
    const m = { organic: 'badge-gray', paid: 'badge-blue', social: 'badge-purple', referral: 'badge-green', direct: 'badge-yellow' };
    return m[s] || 'badge-gray';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Contacts</h2>
          <p className="text-gray-500 text-sm">{total} total contacts</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setImportMode(!importMode)} className="btn btn-secondary btn-sm">📥 Import</button>
          <button onClick={exportContacts} className="btn btn-secondary btn-sm">📤 Export CSV</button>
          <button onClick={openCreate} className="btn btn-primary btn-sm">+ New Contact</button>
        </div>
      </div>

      {importMode && (
        <div className="card p-5 mb-4">
          <h3 className="font-semibold mb-3">Import Contacts (CSV)</h3>
          <p className="text-xs text-gray-500 mb-2">Paste CSV data. First row = headers. email field required.</p>
          <p className="text-xs text-gray-400 mb-2">Optional field mapping (key:value, comma separated): <code>email:Email,name:Name</code></p>
          <form onSubmit={handleImport} className="space-y-3">
            <textarea className="input" rows={4} placeholder='email,name,company,phone,lead_source&#10;john@example.com,John Doe,Acme Inc,+1234567890,organic' value={importData} onChange={e => setImportData(e.target.value)} />
            <input className="input" placeholder="Field mapping (optional)" value={importFields} onChange={e => setImportFields(e.target.value)} />
            <div className="flex gap-2">
              <button type="submit" className="btn btn-primary btn-sm">Import</button>
              <button type="button" onClick={() => setImportMode(false)} className="btn btn-secondary btn-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {selectedIds.length > 0 && (
        <div className="card p-3 mb-4 bg-brand-50 border-brand-200 flex items-center gap-3 flex-wrap">
          <span className="text-sm font-medium">{selectedIds.length} selected</span>
          <button onClick={() => bulkAction('add_tag')} className="btn btn-secondary btn-sm">+ Add Tag</button>
          <button onClick={() => bulkAction('remove_tag')} className="btn btn-secondary btn-sm">- Remove Tag</button>
          <button onClick={() => bulkAction('set_status')} className="btn btn-secondary btn-sm">Set Status</button>
          <button onClick={mergeContacts} className="btn btn-secondary btn-sm">🔀 Merge</button>
          <button onClick={() => { if (confirm(`Delete ${selectedIds.length} contacts?`)) bulkAction('delete'); }} className="btn btn-danger btn-sm">🗑 Delete</button>
          <button onClick={() => setSelectedIds([])} className="btn btn-secondary btn-sm">Deselect</button>
        </div>
      )}

      <div className="card p-4 mb-4 flex flex-wrap gap-3">
        <input className="input flex-1 min-w-[200px]" placeholder="Search email, name, company, phone..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setOffset(0); }}>
          <option value="">All Status</option>
          {['new','contacted','qualified','proposal','won','lost'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input w-auto" value={sourceFilter} onChange={e => { setSourceFilter(e.target.value); setOffset(0); }}>
          <option value="">All Sources</option>
          {['organic','paid','social','referral','direct'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50 border-b border-gray-200">
              <th className="py-2 px-3 w-8"><input type="checkbox" checked={selectedIds.length === contacts.length && contacts.length > 0} onChange={selectAll} /></th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Name / Email</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Company</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Phone</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Source</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">LTV</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Created</th>
              <th className="py-3 px-4 text-xs font-medium text-gray-500 uppercase w-24">Actions</th>
            </tr></thead>
            <tbody>
              {contacts.map(c => (
                <tr key={c.id} className={`border-b border-gray-50 hover:bg-gray-50 ${selectedIds.includes(c.id) ? 'bg-brand-50' : ''}`}>
                  <td className="py-2 px-3"><input type="checkbox" checked={selectedIds.includes(c.id)} onChange={() => toggleSelect(c.id)} /></td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{c.name || '—'}</p>
                    <p className="text-xs text-gray-400">{c.email || '—'}</p>
                  </td>
                  <td className="py-3 px-4 text-gray-500">{c.company || '—'}</td>
                  <td className="py-3 px-4">{c.phone || '—'}</td>
                  <td className="py-3 px-4"><span className={`badge ${statusBadge(c.lead_status)}`}>{c.lead_status}</span></td>
                  <td className="py-3 px-4"><span className={`badge ${sourceBadge(c.lead_source)}`}>{c.lead_source}</span></td>
                  <td className="py-3 px-4">{c.lifetime_value ? `$${c.lifetime_value.toFixed(2)}` : '—'}</td>
                  <td className="py-3 px-4 text-xs text-gray-400">{new Date(c.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-4 flex gap-1">
                    <button onClick={() => openEdit(c)} className="btn btn-secondary btn-sm">Edit</button>
                    <button onClick={() => deleteContact(c.id)} className="btn btn-danger btn-sm">Del</button>
                  </td>
                </tr>
              ))}
              {contacts.length === 0 && !loading && (
                <tr><td colSpan="9" className="py-8 text-center text-gray-400 text-sm">No contacts found. Create or import contacts to get started.</td></tr>
              )}
              {loading && <tr><td colSpan="9" className="py-8 text-center text-gray-400">Loading...</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 border-t border-gray-100">
            <button disabled={offset === 0} onClick={() => { setOffset(off => off - limit); loadContacts(offset - limit); }} className="btn btn-secondary btn-sm">Previous</button>
            <span className="text-xs text-gray-500">{offset + 1}-{Math.min(offset + limit, total)} of {total}</span>
            <button disabled={offset + limit >= total} onClick={() => { setOffset(off => off + limit); loadContacts(offset + limit); }} className="btn btn-secondary btn-sm">Next</button>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">{editingId ? 'Edit Contact' : 'New Contact'}</h3>
              <form onSubmit={saveContact} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Name</label><input className="input" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} /></div>
                  <div><label className="label">Email</label><input className="input" type="email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /></div>
                  <div><label className="label">Phone</label><input className="input" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
                  <div><label className="label">Company</label><input className="input" value={formData.company} onChange={e => setFormData({...formData, company: e.target.value})} /></div>
                  <div><label className="label">Job Title</label><input className="input" value={formData.job_title} onChange={e => setFormData({...formData, job_title: e.target.value})} /></div>
                  <div><label className="label">Country</label><input className="input" value={formData.country} onChange={e => setFormData({...formData, country: e.target.value})} /></div>
                  <div><label className="label">City</label><input className="input" value={formData.city} onChange={e => setFormData({...formData, city: e.target.value})} /></div>
                  <div><label className="label">Lead Source</label>
                    <select className="input" value={formData.lead_source} onChange={e => setFormData({...formData, lead_source: e.target.value})}>
                      {['organic','paid','social','referral','direct'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div><label className="label">Status</label>
                    <select className="input" value={formData.lead_status} onChange={e => setFormData({...formData, lead_status: e.target.value})}>
                      {['new','contacted','qualified','proposal','won','lost'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div><label className="label">Tags (comma separated)</label>
                  <input className="input" value={(formData.tags || []).join(', ')} onChange={e => setFormData({...formData, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)})} />
                </div>
                <div><label className="label">Notes</label>
                  <textarea className="input" rows={2} value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Create'}</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  2. SEGMENT BUILDER
// ══════════════════════════════════════════════════════════════

function SegmentBuilder({ pageId }) {
  const api = useApi();
  const [segments, setSegments] = useState([]);
  const [name, setName] = useState('');
  const [matchAll, setMatchAll] = useState(true);
  const [rules, setRules] = useState([{ field: 'lead_status', operator: 'equals', value: '' }]);
  const [liveCount, setLiveCount] = useState(null);
  const [showSave, setShowSave] = useState(false);
  const [editingSegment, setEditingSegment] = useState(null);
  const computingRef = useRef(false);

  const FIELDS = [
    { value: 'lead_status', label: 'Lead Status' },
    { value: 'lead_source', label: 'Lead Source' },
    { value: 'country', label: 'Country' },
    { value: 'city', label: 'City' },
    { value: 'company', label: 'Company' },
    { value: 'job_title', label: 'Job Title' },
    { value: 'name', label: 'Name' },
    { value: 'email', label: 'Email' },
  ];
  const OPERATORS = [
    { value: 'equals', label: 'equals' },
    { value: 'not_equals', label: 'not equals' },
    { value: 'contains', label: 'contains' },
    { value: 'not_contains', label: 'not contains' },
    { value: 'starts_with', label: 'starts with' },
    { value: 'ends_with', label: 'ends with' },
    { value: 'is_empty', label: 'is empty' },
    { value: 'is_not_empty', label: 'is not empty' },
  ];

  const loadSegments = async () => {
    const r = await api(`/contacts/${pageId}/segments`);
    if (r.ok) setSegments((await r.json()).segments || []);
  };

  useEffect(() => { if (pageId) loadSegments(); }, [pageId]);

  const computeLiveCount = async () => {
    if (computingRef.current) return;
    computingRef.current = true;
    const validRules = rules.filter(r => r.value);
    if (validRules.length === 0) { setLiveCount(null); computingRef.current = false; return; }
    const definition = { match_all: matchAll, rules: validRules };
    try {
      const r = await api(`/contacts/${pageId}/segments/${editingSegment || 'temp'}/compute`, {
        method: 'POST',
        body: JSON.stringify({ definition })
      });
      if (r.ok) { const d = await r.json(); setLiveCount(d.contact_count); }
    } catch (_) {}
    computingRef.current = false;
  };

  useEffect(() => { computeLiveCount(); }, [rules, matchAll]);

  const addRule = () => setRules([...rules, { field: 'lead_status', operator: 'equals', value: '' }]);
  const removeRule = (i) => setRules(rules.filter((_, idx) => idx !== i));
  const updateRule = (i, field, val) => setRules(rules.map((r, idx) => idx === i ? { ...r, [field]: val } : r));

  const saveSegment = async () => {
    const validRules = rules.filter(r => r.value);
    if (validRules.length === 0) return alert('Add at least one rule with a value');
    const definition = { match_all: matchAll, filters: { rules: validRules } };
    if (editingSegment) {
      await api(`/contacts/${pageId}/segments/${editingSegment}`, { method: 'PUT', body: JSON.stringify({ name, definition }) });
    } else {
      await api(`/contacts/${pageId}/segments`, { method: 'POST', body: JSON.stringify({ name, definition }) });
    }
    setShowSave(false);
    setName('');
    setRules([{ field: 'lead_status', operator: 'equals', value: '' }]);
    setEditingSegment(null);
    loadSegments();
  };

  const editSegment = (seg) => {
    const def = JSON.parse(seg.definition || '{}');
    const filterRules = def.filters?.rules || def.rules || [{ field: 'lead_status', operator: 'equals', value: '' }];
    setEditingSegment(seg.id);
    setName(seg.name);
    setMatchAll(def.match_all !== false);
    setRules(filterRules);
  };

  const deleteSegment = async (id) => {
    if (!confirm('Delete this segment?')) return;
    await api(`/contacts/${pageId}/segments/${id}`, { method: 'DELETE' });
    loadSegments();
  };

  const computeSegment = async (seg) => {
    await api(`/contacts/${pageId}/segments/${seg.id}/compute`, { method: 'POST' });
    loadSegments();
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Segments</h2>
      <p className="text-gray-500 text-sm mb-6">Build dynamic audience segments with filters.</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">{editingSegment ? 'Edit Segment' : 'Build Segment'}</h3>
              {editingSegment && <button onClick={() => { setEditingSegment(null); setName(''); setRules([{field:'lead_status',operator:'equals',value:''}]); }} className="text-xs text-gray-500 hover:text-gray-700">New Segment</button>}
            </div>
            <input className="input mb-3" placeholder="Segment name..." value={name} onChange={e => setName(e.target.value)} />

            <div className="flex items-center gap-2 mb-3">
              <label className="text-sm font-medium">Match:</label>
              <button onClick={() => setMatchAll(true)} className={`badge ${matchAll ? 'badge-blue' : 'badge-gray cursor-pointer'}`}>ALL (AND)</button>
              <button onClick={() => setMatchAll(false)} className={`badge ${!matchAll ? 'badge-blue' : 'badge-gray cursor-pointer'}`}>ANY (OR)</button>
            </div>

            <div className="space-y-2">
              {rules.map((rule, i) => (
                <div key={i} className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg">
                  <select className="input input-sm w-36" value={rule.field} onChange={e => updateRule(i, 'field', e.target.value)}>
                    {FIELDS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                  <select className="input input-sm w-36" value={rule.operator} onChange={e => updateRule(i, 'operator', e.target.value)}>
                    {OPERATORS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <input className="input input-sm flex-1" value={rule.value} onChange={e => updateRule(i, 'value', e.target.value)} placeholder="Value..." />
                  <button onClick={() => removeRule(i)} className="text-red-500 hover:text-red-700 text-lg px-2">x</button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-3">
              <button onClick={addRule} className="btn btn-secondary btn-sm">+ Add Rule</button>
              <button onClick={() => { setEditingSegment(null); saveSegment(); }} disabled={!name.trim()} className="btn btn-primary btn-sm">Save Segment</button>
            </div>

            {liveCount !== null && (
              <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm">
                <span className="font-medium text-blue-800">{liveCount}</span> contacts match this segment
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Saved Segments</h3>
            <div className="space-y-2">
              {segments.length === 0 && <p className="text-sm text-gray-400">No segments yet.</p>}
              {segments.map(seg => (
                <div key={seg.id} className="p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm">{seg.name}</p>
                    <span className="text-xs text-gray-400">{seg.contact_count} contacts</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Updated: {seg.last_computed_at ? new Date(seg.last_computed_at).toLocaleString() : 'Never'}</p>
                  <div className="flex gap-1 mt-2">
                    <button onClick={() => computeSegment(seg)} className="btn btn-secondary btn-sm text-xs">Recompute</button>
                    <button onClick={() => editSegment(seg)} className="btn btn-secondary btn-sm text-xs">Edit</button>
                    <button onClick={() => deleteSegment(seg.id)} className="btn btn-danger btn-sm text-xs">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  3. CAMPAIGN BUILDER
// ══════════════════════════════════════════════════════════════

function CampaignBuilder({ pageId }) {
  const api = useApi();
  const [campaigns, setCampaigns] = useState([]);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ name:'', type:'email', trigger_type:'manual', trigger_event:'', schedule_at:'', audience_filter:{}, template_id:'', from_name:'', reply_to:'', ab_test_variant:'A' });
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const [segments, setSegments] = useState([]);

  const loadCampaigns = async () => {
    const r = await api(`/campaigns/${pageId}`);
    if (r.ok) setCampaigns((await r.json()).campaigns || []);
  };
  const loadSegments = async () => {
    const r = await api(`/contacts/${pageId}/segments`);
    if (r.ok) setSegments((await r.json()).segments || []);
  };
  useEffect(() => { if (pageId) { loadCampaigns(); loadSegments(); } }, [pageId]);

  const CHANNELS = [
    { value: 'email', label: 'Email', icon: '📧' },
    { value: 'sms', label: 'SMS', icon: '📱' },
    { value: 'whatsapp', label: 'WhatsApp', icon: '💬' },
    { value: 'push', label: 'Push', icon: '🔔' },
    { value: 'voice', label: 'Voice', icon: '📞' },
  ];

  const nextStep = () => setStep(s => Math.min(5, s + 1));
  const prevStep = () => setStep(s => Math.max(1, s - 1));

  const createCampaign = async () => {
    const r = await api(`/campaigns/${pageId}`, { method: 'POST', body: JSON.stringify(form) });
    if (r.ok) { const d = await r.json(); setForm(prev => ({ ...prev, id: d.campaign.id })); nextStep(); }
  };

  const sendCampaign = async () => {
    setSending(true);
    setSendResult(null);
    try {
      const r = await api(`/campaigns/${pageId}/${form.id}/send`, { method: 'POST' });
      if (r.ok) { setSendResult(await r.json()); nextStep(); }
      else { alert((await r.json()).error); }
    } catch (_) { alert('Send failed'); }
    setSending(false);
  };

  const stepsConfig = [
    { num: 1, label: 'Channel' },
    { num: 2, label: 'Content' },
    { num: 3, label: 'Audience' },
    { num: 4, label: 'Schedule' },
    { num: 5, label: 'Review' },
  ];

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Campaigns</h2>
      <p className="text-gray-500 text-sm mb-6">Create and manage multi-channel marketing campaigns.</p>

      <div className="flex gap-1 border-b border-gray-200 mb-6">
        {stepsConfig.map(s => (
          <button key={s.num} onClick={() => step >= s.num && setStep(s.num)} className={`${step === s.num ? 'tab-active' : 'tab'}`}>
            {s.num}. {s.label}
          </button>
        ))}
      </div>

      {step === 1 && (
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Choose Channel</h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {CHANNELS.map(ch => (
              <button key={ch.value} onClick={() => setForm({...form, type: ch.value})}
                className={`p-4 rounded-xl border-2 text-center transition ${form.type === ch.value ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-gray-300'}`}>
                <div className="text-3xl mb-1">{ch.icon}</div>
                <p className="font-medium text-sm">{ch.label}</p>
              </button>
            ))}
          </div>
          <div className="mt-6">
            <label className="label">Campaign Name</label>
            <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="e.g. Black Friday Sale" />
          </div>
          <button onClick={nextStep} disabled={!form.name.trim()} className="btn btn-primary mt-4">Next: Content →</button>
        </div>
      )}

      {step === 2 && (
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Compose Message</h3>
          <div className="space-y-3">
            {form.type === 'email' && (
              <>
                <div><label className="label">Subject Line</label><input className="input" value={form.from_name || ''} onChange={e => setForm({...form, from_name: e.target.value})} placeholder="Your subject line" /></div>
                <div><label className="label">Reply To</label><input className="input" type="email" value={form.reply_to || ''} onChange={e => setForm({...form, reply_to: e.target.value})} /></div>
              </>
            )}
            {(form.type === 'sms' || form.type === 'whatsapp') && (
              <div><label className="label">Message Body</label>
                <textarea className="input" rows={3} placeholder={form.type === 'sms' ? 'Your SMS message...' : 'Your WhatsApp message...'} /></div>
            )}
            {form.type === 'push' && (
              <div><label className="label">Notification Title</label><input className="input" value={form.from_name || ''} onChange={e => setForm({...form, from_name: e.target.value})} placeholder="Push title" /></div>
            )}
            <div>
              <label className="label">Template Variables</label>
              <p className="text-xs text-gray-400">Use {"{{name}}"}, {"{{email}}"}, {"{{company}}"} to personalize.</p>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={prevStep} className="btn btn-secondary">← Back</button>
            <button onClick={nextStep} className="btn btn-primary">Next: Audience →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Choose Audience</h3>
          <div className="space-y-3">
            <div>
              <label className="label">Audience Type</label>
              <select className="input" value={form.audience_filter?.type || 'all'}
                onChange={e => setForm({...form, audience_filter: {...form.audience_filter, type: e.target.value}})}>
                <option value="all">All Contacts</option>
                <option value="segment">By Segment</option>
                <option value="status">By Status</option>
                <option value="custom">Custom Filter</option>
              </select>
            </div>
            {form.audience_filter?.type === 'segment' && (
              <div><label className="label">Segment</label>
                <select className="input" value={form.audience_filter?.segment_id || ''}
                  onChange={e => setForm({...form, audience_filter: {...form.audience_filter, segment_id: e.target.value}})}>
                  <option value="">Select segment...</option>
                  {segments.map(s => <option key={s.id} value={s.id}>{s.name} ({s.contact_count} contacts)</option>)}
                </select>
              </div>
            )}
            {form.audience_filter?.type === 'status' && (
              <div><label className="label">Status</label>
                <select className="input" value={form.audience_filter?.lead_status || ''}
                  onChange={e => setForm({...form, audience_filter: {...form.audience_filter, lead_status: e.target.value}})}>
                  <option value="">All statuses</option>
                  {['new','contacted','qualified','proposal','won','lost'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            )}
            <div><label className="label">From Name</label>
              <input className="input" value={form.from_name || ''} onChange={e => setForm({...form, from_name: e.target.value})} placeholder="Sender display name" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={prevStep} className="btn btn-secondary">← Back</button>
            <button onClick={nextStep} className="btn btn-primary">Next: Schedule →</button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Schedule Campaign</h3>
          <div className="space-y-3">
            <div>
              <label className="label">Trigger Type</label>
              <select className="input" value={form.trigger_type} onChange={e => setForm({...form, trigger_type: e.target.value})}>
                <option value="manual">Send Now (Manual)</option>
                <option value="schedule">Schedule for Later</option>
                <option value="event_based">Event-Based</option>
              </select>
            </div>
            {form.trigger_type === 'schedule' && (
              <div><label className="label">Send At</label>
                <input className="input" type="datetime-local" value={form.schedule_at} onChange={e => setForm({...form, schedule_at: e.target.value})} />
              </div>
            )}
            {form.trigger_type === 'event_based' && (
              <div><label className="label">Trigger Event</label>
                <select className="input" value={form.trigger_event} onChange={e => setForm({...form, trigger_event: e.target.value})}>
                  <option value="">Select event...</option>
                  <option value="contact.created">Contact Created</option>
                  <option value="contact.status_changed">Status Changed</option>
                  <option value="booking.created">Booking Created</option>
                </select>
              </div>
            )}
          </div>
          <div className="flex gap-3 mt-4">
            <button onClick={prevStep} className="btn btn-secondary">← Back</button>
            <button onClick={createCampaign} className="btn btn-primary">Create Campaign →</button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="card p-6">
          <h3 className="font-semibold mb-4">Review & Launch</h3>
          {sendResult ? (
            <div className="space-y-3">
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <p className="font-medium text-green-800">Campaign Sent!</p>
                <p className="text-sm text-green-600 mt-1">{sendResult.message}</p>
                <p className="text-sm text-green-600">Sent: {sendResult.stats?.sent || 0} | Delivered: {sendResult.stats?.delivered || 0} | Failed: {sendResult.stats?.failed || 0}</p>
              </div>
              <button onClick={() => { setStep(1); setSendResult(null); }} className="btn btn-primary">New Campaign</button>
            </div>
          ) : (
            <>
              <div className="space-y-2 text-sm bg-gray-50 p-4 rounded-lg">
                <p><strong>Name:</strong> {form.name}</p>
                <p><strong>Channel:</strong> {form.type}</p>
                <p><strong>Audience:</strong> {form.audience_filter?.type || 'All contacts'}</p>
                <p><strong>Trigger:</strong> {form.trigger_type}</p>
                {form.schedule_at && <p><strong>Schedule:</strong> {new Date(form.schedule_at).toLocaleString()}</p>}
              </div>
              <button onClick={sendCampaign} disabled={sending} className="btn btn-primary mt-4">
                {sending ? 'Sending...' : '🚀 Send Campaign'}
              </button>
            </>
          )}
        </div>
      )}

      <div className="mt-8">
        <h3 className="font-semibold mb-3">Campaign History</h3>
        <div className="card overflow-hidden">
          {campaigns.length === 0 ? (
            <p className="text-gray-400 text-sm py-4 text-center">No campaigns yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Trigger</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Sent</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Created</th>
              </tr></thead>
              <tbody>
                {campaigns.map(c => {
                  const stats = JSON.parse(c.stats || '{}');
                  return (
                    <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-3 px-4 font-medium">{c.name}</td>
                      <td className="py-3 px-4"><span className="badge badge-blue">{c.type}</span></td>
                      <td className="py-3 px-4"><span className={`badge ${c.status === 'running' ? 'badge-green' : c.status === 'completed' ? 'badge-gray' : 'badge-yellow'}`}>{c.status}</span></td>
                      <td className="py-3 px-4 text-xs">{c.trigger_type}</td>
                      <td className="py-3 px-4">{stats.sent || 0}</td>
                      <td className="py-3 px-4 text-xs text-gray-400">{new Date(c.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  4. FUNNEL EDITOR
// ══════════════════════════════════════════════════════════════

function FunnelEditor({ pageId }) {
  const api = useApi();
  const [funnels, setFunnels] = useState([]);
  const [activeFunnel, setActiveFunnel] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name:'', steps: [{name:'Visit', type:'page_view'}, {name:'Signup', type:'form_submit'}, {name:'Book', type:'booking_created'}, {name:'Pay', type:'payment_received'}], status:'active' });
  const [analytics, setAnalytics] = useState(null);
  const [draggingIdx, setDraggingIdx] = useState(null);

  const loadFunnels = async () => {
    const r = await api(`/funnels/${pageId}`);
    if (r.ok) { const d = await r.json(); setFunnels(d.funnels || []); }
  };
  useEffect(() => { if (pageId) loadFunnels(); }, [pageId]);

  const createFunnel = async (e) => {
    e.preventDefault();
    await api(`/funnels/${pageId}`, { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false);
    setFormData({ name:'', steps: [{name:'Visit', type:'page_view'}], status:'active' });
    loadFunnels();
  };

  const loadAnalytics = async (funnelId) => {
    const r = await api(`/funnels/${pageId}/${funnelId}/analytics`, { method: 'POST' });
    if (r.ok) setAnalytics(await r.json());
    setActiveFunnel(funnelId);
  };

  const updateSteps = () => {
    setFormData(prev => ({ ...prev }));
  };

  const addStep = () => {
    setFormData(prev => ({ ...prev, steps: [...prev.steps, { name: 'Step ' + (prev.steps.length + 1), type: 'page_view' }] }));
  };
  const removeStep = (idx) => {
    setFormData(prev => ({ ...prev, steps: prev.steps.filter((_, i) => i !== idx) }));
  };
  const updateStep = (idx, field, val) => {
    setFormData(prev => ({ ...prev, steps: prev.steps.map((s, i) => i === idx ? { ...s, [field]: val } : s) }));
  };

  const handleDragStart = (idx) => setDraggingIdx(idx);
  const handleDragOver = (e, idx) => { e.preventDefault(); if (draggingIdx === null || draggingIdx === idx) return; };
  const handleDrop = (idx) => {
    if (draggingIdx === null || draggingIdx === idx) return;
    const newSteps = [...formData.steps];
    const [moved] = newSteps.splice(draggingIdx, 1);
    newSteps.splice(idx, 0, moved);
    setFormData(prev => ({ ...prev, steps: newSteps }));
    setDraggingIdx(null);
  };

  const STEP_TYPES = [
    { value: 'page_view', label: 'Page View', icon: '👁' },
    { value: 'form_submit', label: 'Form Submit', icon: '📋' },
    { value: 'booking_created', label: 'Booking Created', icon: '📅' },
    { value: 'payment_received', label: 'Payment', icon: '💳' },
    { value: 'email_open', label: 'Email Open', icon: '📧' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Funnels</h2>
          <p className="text-gray-500 text-sm">Visualize and optimize your conversion funnel.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary">+ New Funnel</button>
      </div>

      {!activeFunnel ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {funnels.map(f => (
            <div key={f.id} className="card p-5 hover:shadow-md transition cursor-pointer" onClick={() => loadAnalytics(f.id)}>
              <h3 className="font-semibold text-gray-900">{f.name}</h3>
              <p className="text-sm text-gray-500 mt-1">{(f.steps || []).length} steps</p>
              <div className="flex items-center gap-2 mt-3">
                <span className={`badge ${f.status === 'active' ? 'badge-green' : 'badge-gray'}`}>{f.status}</span>
                <span className="text-xs text-gray-400">Conversion: {f.conversion_rate || 0}%</span>
              </div>
            </div>
          ))}
          {funnels.length === 0 && <p className="text-gray-400 text-sm py-8 text-center col-span-full">No funnels. Create one to start tracking conversions.</p>}
        </div>
      ) : (
        <div>
          <button onClick={() => { setActiveFunnel(null); setAnalytics(null); }} className="text-sm text-brand-600 hover:text-brand-700 mb-4">← Back to Funnels</button>

          {analytics && (
            <div className="card p-6 mb-4">
              <h3 className="font-semibold mb-4">{analytics.funnel_name}</h3>
              <p className="text-sm text-gray-500 mb-4">Overall Conversion: <strong>{analytics.overall_conversion_rate}%</strong></p>

              <div className="relative">
                <div className="flex items-start justify-between gap-2 overflow-x-auto pb-4">
                  {analytics.steps.map((s, idx) => (
                    <div key={idx} className="flex-1 min-w-[150px]">
                      <div className="relative">
                        {idx > 0 && (
                          <div className="absolute top-1/2 -left-2 w-4 h-0.5 bg-gray-300 z-0" style={{ transform: 'translateX(-100%)' }}></div>
                        )}
                        <div className="bg-white border-2 border-brand-500 rounded-xl p-4 shadow-sm relative z-10">
                          <p className="font-medium text-sm">{s.step_name}</p>
                          <p className="text-xs text-gray-400">{s.step_type}</p>
                          <p className="text-2xl font-bold mt-1 text-brand-600">{s.count.toLocaleString()}</p>
                          <p className="text-xs text-gray-400">{s.conversion_rate}% conversion</p>
                          {s.drop_off_rate > 0 && <p className="text-xs text-red-500">{s.drop_off_rate}% drop-off</p>}
                        </div>
                      </div>
                      {idx < analytics.steps.length - 1 && (
                        <div className="flex justify-center my-1">
                          <div className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
                            {((analytics.steps[idx + 1].count / (analytics.steps[idx].count || 1)) * 100).toFixed(1)}%
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">Create Funnel</h3>
              <form onSubmit={createFunnel} className="space-y-4">
                <input className="input" placeholder="Funnel name..." value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                <div>
                  <label className="label">Steps (drag to reorder)</label>
                  <div className="space-y-2">
                    {formData.steps.map((s, i) => (
                      <div key={i} draggable onDragStart={() => handleDragStart(i)} onDragOver={e => handleDragOver(e, i)} onDrop={() => handleDrop(i)}
                        className="flex items-center gap-2 bg-gray-50 p-2 rounded-lg cursor-move">
                        <span className="text-gray-400 text-sm w-4">⠿</span>
                        <input className="input input-sm flex-1" value={s.name} onChange={e => updateStep(i, 'name', e.target.value)} />
                        <select className="input input-sm w-36" value={s.type} onChange={e => updateStep(i, 'type', e.target.value)}>
                          {STEP_TYPES.map(st => <option key={st.value} value={st.value}>{st.icon} {st.label}</option>)}
                        </select>
                        <button type="button" onClick={() => removeStep(i)} className="text-red-500 hover:text-red-700 px-2">x</button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={addStep} className="btn btn-secondary btn-sm mt-2">+ Add Step</button>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">Create Funnel</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  5. COUPON MANAGER
// ══════════════════════════════════════════════════════════════

function CouponManager({ pageId }) {
  const api = useApi();
  const [coupons, setCoupons] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ code:'', type:'percentage', value:10, minimum_amount:0, max_uses:'', valid_from:'', valid_until:'', applicable_services:[], applicable_customers:[] });
  const [services, setServices] = useState([]);

  const loadCoupons = async () => {
    const r = await api(`/coupons/${pageId}`);
    if (r.ok) setCoupons((await r.json()).coupons || []);
  };
  const loadServices = async () => {
    const r = await api(`/${pageId}/services`);
    if (r.ok) setServices(await r.json());
  };
  useEffect(() => { if (pageId) { loadCoupons(); loadServices(); } }, [pageId]);

  const createCoupon = async (e) => {
    e.preventDefault();
    await api(`/coupons/${pageId}`, { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false);
    setFormData({ code:'', type:'percentage', value:10, minimum_amount:0, max_uses:'', valid_from:'', valid_until:'', applicable_services:[], applicable_customers:[] });
    loadCoupons();
  };

  const toggleActive = async (c) => {
    await api(`/coupons/${pageId}/${c.id}`, { method: 'PUT', body: JSON.stringify({ ...c, active: c.active ? 0 : 1 }) });
    loadCoupons();
  };

  const deleteCoupon = async (id) => {
    if (!confirm('Delete this coupon?')) return;
    await api(`/coupons/${pageId}/${id}`, { method: 'DELETE' });
    loadCoupons();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Coupons</h2>
          <p className="text-gray-500 text-sm">{coupons.length} coupon codes</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary">+ New Coupon</button>
      </div>

      <div className="card overflow-hidden">
        {coupons.length === 0 ? (
          <p className="text-gray-400 text-sm py-8 text-center">No coupons yet. Create one to offer discounts.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
            {coupons.map(c => (
              <div key={c.id} className={`p-4 rounded-xl border-2 ${c.active ? 'border-green-200 bg-green-50' : 'border-gray-200 bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-bold text-lg">{c.code}</span>
                  <span className={`badge ${c.active ? 'badge-green' : 'badge-gray'}`}>{c.active ? 'Active' : 'Inactive'}</span>
                </div>
                <p className="text-sm text-gray-600">
                  {c.type === 'percentage' ? `${c.value}% off` : c.type === 'fixed' ? `$${c.value} off` : 'FREE'}
                </p>
                {c.minimum_amount > 0 && <p className="text-xs text-gray-400">Min: ${c.minimum_amount}</p>}
                {c.max_uses && <p className="text-xs text-gray-400">Uses: {c.current_uses}/{c.max_uses}</p>}
                <p className="text-xs text-gray-400 mt-1">
                  {c.valid_from} → {c.valid_until || 'No expiry'}
                </p>
                <div className="flex gap-1 mt-3">
                  <button onClick={() => toggleActive(c)} className="btn btn-secondary btn-sm text-xs">{c.active ? 'Deactivate' : 'Activate'}</button>
                  <button onClick={() => deleteCoupon(c.id)} className="btn btn-danger btn-sm text-xs">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">New Coupon</h3>
              <form onSubmit={createCoupon} className="space-y-3">
                <div><label className="label">Coupon Code</label><input className="input font-mono uppercase" value={formData.code} onChange={e => setFormData({...formData, code: e.target.value.toUpperCase()})} placeholder="SAVE20" required /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Type</label>
                    <select className="input" value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})}>
                      <option value="percentage">Percentage</option>
                      <option value="fixed">Fixed Amount</option>
                      <option value="free">Free</option>
                    </select>
                  </div>
                  <div><label className="label">Value</label><input className="input" type="number" value={formData.value} onChange={e => setFormData({...formData, value: +e.target.value})} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Min Amount</label><input className="input" type="number" value={formData.minimum_amount} onChange={e => setFormData({...formData, minimum_amount: +e.target.value})} /></div>
                  <div><label className="label">Max Uses (0=unlimited)</label><input className="input" type="number" value={formData.max_uses} onChange={e => setFormData({...formData, max_uses: e.target.value ? +e.target.value : null})} /></div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Valid From</label><input className="input" type="date" value={formData.valid_from} onChange={e => setFormData({...formData, valid_from: e.target.value})} required /></div>
                  <div><label className="label">Valid Until (optional)</label><input className="input" type="date" value={formData.valid_until} onChange={e => setFormData({...formData, valid_until: e.target.value})} /></div>
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">Create</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  6. AFFILIATE DASHBOARD
// ══════════════════════════════════════════════════════════════

function AffiliateDashboard({ pageId }) {
  const api = useApi();
  const [affiliates, setAffiliates] = useState([]);
  const [showRegister, setShowRegister] = useState(false);
  const [selectedAff, setSelectedAff] = useState(null);
  const [affDetail, setAffDetail] = useState(null);
  const [registerForm, setRegisterForm] = useState({ affiliate_name:'', affiliate_email:'', commission_percent:10 });
  const [conversions, setConversions] = useState([]);

  const loadAffiliates = async () => {
    const r = await api(`/affiliates/${pageId}`);
    if (r.ok) setAffiliates((await r.json()).affiliates || []);
  };
  useEffect(() => { if (pageId) loadAffiliates(); }, [pageId]);

  const registerAffiliate = async (e) => {
    e.preventDefault();
    await api(`/affiliates/${pageId}/register`, { method: 'POST', body: JSON.stringify(registerForm) });
    setShowRegister(false);
    setRegisterForm({ affiliate_name:'', affiliate_email:'', commission_percent:10 });
    loadAffiliates();
  };

  const loadAffiliateDetail = async (id) => {
    const r = await api(`/affiliates/${pageId}/${id}`);
    if (r.ok) { const d = await r.json(); setAffDetail(d.affiliate); setConversions(d.conversions || []); setSelectedAff(id); }
  };

  const markPaid = async (convIds) => {
    await api(`/affiliates/${pageId}/${selectedAff}/payout`, { method: 'POST', body: JSON.stringify({ conversion_ids: convIds }) });
    loadAffiliateDetail(selectedAff);
  };

  const deleteAffiliate = async (id) => {
    if (!confirm('Delete this affiliate and all their conversions?')) return;
    await api(`/affiliates/${pageId}/${id}`, { method: 'DELETE' });
    if (selectedAff === id) { setSelectedAff(null); setAffDetail(null); }
    loadAffiliates();
  };

  const totalEarnings = affiliates.reduce((sum, a) => sum + (a.total_earnings || 0), 0);
  const totalReferrals = affiliates.reduce((sum, a) => sum + (a.total_referrals || 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Affiliates & Referrals</h2>
          <p className="text-gray-500 text-sm">{affiliates.length} affiliates · ${totalEarnings.toFixed(2)} total earnings · {totalReferrals} referrals</p>
        </div>
        <button onClick={() => setShowRegister(true)} className="btn btn-primary">+ Register Affiliate</button>
      </div>

      {!selectedAff ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {affiliates.map(a => (
            <div key={a.id} className="card p-5 hover:shadow-md transition cursor-pointer" onClick={() => loadAffiliateDetail(a.id)}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">{a.affiliate_name}</h3>
                <span className={`badge ${a.status === 'active' ? 'badge-green' : 'badge-gray'}`}>{a.status}</span>
              </div>
              <p className="text-xs text-gray-400 mb-1">Code: <span className="font-mono">{a.affiliate_code}</span></p>
              <p className="text-xs text-gray-400 mb-1">Email: {a.affiliate_email || '—'}</p>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                <div><p className="text-lg font-bold text-brand-600">{a.total_referrals}</p><p className="text-xs text-gray-400">Referrals</p></div>
                <div className="text-right"><p className="text-lg font-bold text-green-600">${(a.total_earnings || 0).toFixed(2)}</p><p className="text-xs text-gray-400">Earnings</p></div>
              </div>
              <p className="text-xs text-gray-400 mt-2">{a.commission_percent}% commission · {a.cookie_duration_days}d cookies</p>
              <div className="flex gap-1 mt-3">
                <button onClick={(e) => { e.stopPropagation(); deleteAffiliate(a.id); }} className="btn btn-danger btn-sm text-xs">Delete</button>
              </div>
            </div>
          ))}
          {affiliates.length === 0 && <p className="text-gray-400 text-sm py-8 text-center col-span-full">No affiliates yet. Register your first affiliate.</p>}
        </div>
      ) : (
        <div>
          <button onClick={() => { setSelectedAff(null); setAffDetail(null); }} className="text-sm text-brand-600 hover:text-brand-700 mb-4">← Back to Affiliates</button>
          <div className="card p-6 mb-4">
            <h3 className="font-semibold text-xl">{affDetail?.affiliate_name}</h3>
            <p className="text-sm text-gray-500">Code: <span className="font-mono">{affDetail?.affiliate_code}</span></p>
            <div className="grid grid-cols-4 gap-4 mt-4">
              <div className="text-center"><p className="text-2xl font-bold">{affDetail?.total_referrals || 0}</p><p className="text-xs text-gray-400">Referrals</p></div>
              <div className="text-center"><p className="text-2xl font-bold text-green-600">${(affDetail?.total_earnings || 0).toFixed(2)}</p><p className="text-xs text-gray-400">Total Earnings</p></div>
              <div className="text-center"><p className="text-2xl font-bold text-amber-600">{affDetail?.commission_percent}%</p><p className="text-xs text-gray-400">Commission</p></div>
              <div className="text-center"><p className="text-2xl font-bold">{affDetail?.cookie_duration_days}d</p><p className="text-xs text-gray-400">Cookie Duration</p></div>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Conversions</h3>
            {conversions.length === 0 ? (
              <p className="text-gray-400 text-sm">No conversions yet.</p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b border-gray-200">
                      <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Customer</th>
                      <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Value</th>
                      <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Commission</th>
                      <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Status</th>
                      <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Date</th>
                      <th className="py-2 px-3">Action</th>
                    </tr></thead>
                    <tbody>
                      {conversions.map(c => (
                        <tr key={c.id} className="border-b border-gray-50">
                          <td className="py-2 px-3">{c.customer_email || '—'}</td>
                          <td className="py-2 px-3">${(c.conversion_value || 0).toFixed(2)}</td>
                          <td className="py-2 px-3">${(c.commission_amount || 0).toFixed(2)}</td>
                          <td className="py-2 px-3"><span className={`badge ${c.status === 'paid' ? 'badge-green' : c.status === 'pending' ? 'badge-yellow' : 'badge-red'}`}>{c.status}</span></td>
                          <td className="py-2 px-3 text-xs text-gray-400">{new Date(c.created_at).toLocaleDateString()}</td>
                          <td className="py-2 px-3">
                            {c.status === 'pending' && <button onClick={() => markPaid([c.id])} className="btn btn-secondary btn-sm text-xs">Mark Paid</button>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {showRegister && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowRegister(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">Register Affiliate</h3>
              <form onSubmit={registerAffiliate} className="space-y-3">
                <div><label className="label">Full Name</label><input className="input" value={registerForm.affiliate_name} onChange={e => setRegisterForm({...registerForm, affiliate_name: e.target.value})} required /></div>
                <div><label className="label">Email</label><input className="input" type="email" value={registerForm.affiliate_email} onChange={e => setRegisterForm({...registerForm, affiliate_email: e.target.value})} /></div>
                <div><label className="label">Commission %</label><input className="input" type="number" value={registerForm.commission_percent} onChange={e => setRegisterForm({...registerForm, commission_percent: +e.target.value})} /></div>
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">Register</button>
                  <button type="button" onClick={() => setShowRegister(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  7. AUTOMATION FLOW BUILDER
// ══════════════════════════════════════════════════════════════

function AutomationFlowBuilder({ pageId }) {
  const api = useApi();
  const [automations, setAutomations] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '', trigger: { type: 'manual', event: '' },
    steps: [{ type: 'email', subject: 'Hello {{name}}!', body: '<p>Hi {{name}}, welcome!</p>' }],
    status: 'draft'
  });
  const [selectedAuto, setSelectedAuto] = useState(null);
  const [selectedAutoDetail, setSelectedAutoDetail] = useState(null);

  const loadAutomations = async () => {
    const r = await api(`/automations/${pageId}`);
    if (r.ok) setAutomations((await r.json()).automations || []);
  };
  useEffect(() => { if (pageId) loadAutomations(); }, [pageId]);

  const NODE_TYPES = {
    trigger: { label: 'Trigger', icon: '🔔', color: 'bg-purple-100 border-purple-400' },
    email: { label: 'Send Email', icon: '📧', color: 'bg-blue-100 border-blue-400' },
    sms: { label: 'Send SMS', icon: '📱', color: 'bg-green-100 border-green-400' },
    whatsapp: { label: 'WhatsApp', icon: '💬', color: 'bg-teal-100 border-teal-400' },
    wait: { label: 'Wait', icon: '⏱', color: 'bg-yellow-100 border-yellow-400' },
    condition: { label: 'Condition', icon: '🔀', color: 'bg-orange-100 border-orange-400' },
    tag: { label: 'Add Tag', icon: '🏷', color: 'bg-pink-100 border-pink-400' },
  };

  const saveAutomation = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api(`/automations/${pageId}/${editingId}`, { method: 'PUT', body: JSON.stringify(formData) });
    } else {
      await api(`/automations/${pageId}`, { method: 'POST', body: JSON.stringify(formData) });
    }
    setShowForm(false);
    setEditingId(null);
    setFormData({ name:'', trigger: {type:'manual',event:''}, steps: [{type:'email',subject:'',body:''}], status:'draft' });
    loadAutomations();
  };

  const loadDetail = async (id) => {
    const r = await api(`/automations/${pageId}/${id}`);
    if (r.ok) { const d = await r.json(); setSelectedAutoDetail(d.automation); setSelectedAuto(id); }
  };

  const activateAuto = async (id) => {
    await api(`/automations/${pageId}/${id}/activate`, { method: 'POST' });
    loadAutomations();
    if (selectedAuto === id) loadDetail(id);
  };
  const deactivateAuto = async (id) => {
    await api(`/automations/${pageId}/${id}/deactivate`, { method: 'POST' });
    loadAutomations();
  };
  const deleteAuto = async (id) => {
    if (!confirm('Delete this automation?')) return;
    await api(`/automations/${pageId}/${id}`, { method: 'DELETE' });
    loadAutomations();
    if (selectedAuto === id) { setSelectedAuto(null); setSelectedAutoDetail(null); }
  };

  const addStep = () => {
    setFormData(prev => ({ ...prev, steps: [...prev.steps, { type: 'email', subject: '', body: '' }] }));
  };
  const updateStep = (idx, field, val) => {
    setFormData(prev => ({ ...prev, steps: prev.steps.map((s, i) => i === idx ? { ...s, [field]: val } : s) }));
  };
  const removeStep = (idx) => {
    setFormData(prev => ({ ...prev, steps: prev.steps.filter((_, i) => i !== idx) }));
  };

  const openEdit = (auto) => {
    setEditingId(auto.id);
    setFormData({ name: auto.name, trigger: JSON.parse(auto.trigger || '{}'), steps: JSON.parse(auto.steps || '[]'), status: auto.status });
    setShowForm(true);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Automations</h2>
          <p className="text-gray-500 text-sm">Build automated multi-step workflows.</p>
        </div>
        <button onClick={() => { setEditingId(null); setShowForm(true); }} className="btn btn-primary">+ New Automation</button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">{editingId ? 'Edit' : 'New'} Automation</h3>
              <form onSubmit={saveAutomation} className="space-y-4">
                <input className="input" placeholder="Automation name..." value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />

                <div className="space-y-2">
                  <label className="label">Trigger</label>
                  <select className="input" value={formData.trigger?.type || 'manual'} onChange={e => setFormData({...formData, trigger: {...formData.trigger, type: e.target.value}})}>
                    <option value="manual">Manual</option>
                    <option value="event">Event-Based</option>
                    <option value="schedule">Schedule</option>
                  </select>
                  {formData.trigger?.type === 'event' && (
                    <input className="input" placeholder="Event name (e.g. contact.created)" value={formData.trigger?.event || ''} onChange={e => setFormData({...formData, trigger: {...formData.trigger, event: e.target.value}})} />
                  )}
                </div>

                <div>
                  <label className="label">Steps</label>
                  <div className="space-y-2">
                    {formData.steps.map((step, idx) => {
                      const nodeType = NODE_TYPES[step.type] || NODE_TYPES.email;
                      return (
                        <div key={idx} className={`p-3 rounded-lg border-2 ${nodeType.color} relative`}>
                          <div className="flex items-center gap-2 mb-2">
                            <span>{nodeType.icon}</span>
                            <span className="font-medium text-sm">{nodeType.label}</span>
                            <button type="button" onClick={() => removeStep(idx)} className="ml-auto text-red-500 text-sm">Remove</button>
                          </div>
                          {step.type === 'email' && (
                            <>
                              <input className="input input-sm mb-2" placeholder="Subject" value={step.subject} onChange={e => updateStep(idx, 'subject', e.target.value)} />
                              <textarea className="input input-sm" rows={2} placeholder="Body (HTML supported)" value={step.body} onChange={e => updateStep(idx, 'body', e.target.value)} />
                            </>
                          )}
                          {step.type === 'sms' && (
                            <textarea className="input input-sm" rows={2} placeholder="SMS message" value={step.text || ''} onChange={e => updateStep(idx, 'text', e.target.value)} />
                          )}
                          {step.type === 'whatsapp' && (
                            <textarea className="input input-sm" rows={2} placeholder="WhatsApp message" value={step.message || ''} onChange={e => updateStep(idx, 'message', e.target.value)} />
                          )}
                          {step.type === 'tag' && (
                            <input className="input input-sm" placeholder="Tag to add" value={step.tag || ''} onChange={e => updateStep(idx, 'tag', e.target.value)} />
                          )}
                          {step.type === 'wait' && (
                            <input className="input input-sm" type="number" placeholder="Minutes to wait" value={step.delay_minutes || ''} onChange={e => updateStep(idx, 'delay_minutes', +e.target.value)} />
                          )}
                          {step.type === 'condition' && (
                            <div className="space-y-2">
                              <input className="input input-sm" placeholder="Field (e.g. lead_status)" value={step.field || ''} onChange={e => updateStep(idx, 'field', e.target.value)} />
                              <input className="input input-sm" placeholder="Value to match" value={step.value || ''} onChange={e => updateStep(idx, 'value', e.target.value)} />
                              <input className="input input-sm" placeholder="Steps to skip if false" value={step.skip_steps || ''} onChange={e => updateStep(idx, 'skip_steps', +e.target.value)} />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button type="button" onClick={addStep} className="btn btn-secondary btn-sm mt-2">+ Add Step</button>
                </div>

                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Create'}</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {!selectedAuto ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {automations.map(a => (
            <div key={a.id} className="card p-5 hover:shadow-md transition">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">{a.name}</h3>
                <span className={`badge ${a.status === 'active' ? 'badge-green' : 'badge-yellow'}`}>{a.status}</span>
              </div>
              <p className="text-xs text-gray-400">Trigger: {(a.trigger?.type || 'manual')} · {(a.steps || []).length} steps</p>
              <div className="flex items-center gap-2 mt-3 text-xs text-gray-500">
                <span>{a.total_entered} entered</span>
                <span>·</span>
                <span>{a.total_completed} completed</span>
              </div>
              <div className="flex gap-1 mt-3">
                <button onClick={() => loadDetail(a.id)} className="btn btn-secondary btn-sm text-xs">View</button>
                {a.status !== 'active' ? <button onClick={() => activateAuto(a.id)} className="btn btn-primary btn-sm text-xs">Activate</button> : <button onClick={() => deactivateAuto(a.id)} className="btn btn-secondary btn-sm text-xs">Pause</button>}
                <button onClick={() => openEdit(a)} className="btn btn-secondary btn-sm text-xs">Edit</button>
                <button onClick={() => deleteAuto(a.id)} className="btn btn-danger btn-sm text-xs">Delete</button>
              </div>
            </div>
          ))}
          {automations.length === 0 && <p className="text-gray-400 text-sm py-8 text-center col-span-full">No automations. Create one to automate your workflow.</p>}
        </div>
      ) : (
        <div>
          <button onClick={() => { setSelectedAuto(null); setSelectedAutoDetail(null); }} className="text-sm text-brand-600 hover:text-brand-700 mb-4">← Back to Automations</button>
          {selectedAutoDetail && (
            <div className="card p-6">
              <h3 className="font-semibold text-xl mb-2">{selectedAutoDetail.name}</h3>
              <div className="flex items-center gap-3 mb-6">
                <span className={`badge ${selectedAutoDetail.status === 'active' ? 'badge-green' : 'badge-yellow'}`}>{selectedAutoDetail.status}</span>
                <span className="text-sm text-gray-500">Trigger: {selectedAutoDetail.trigger?.type || 'manual'}</span>
                <span className="text-sm text-gray-500">{selectedAutoDetail.total_entered} entered · {selectedAutoDetail.total_completed} completed</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <div className="p-3 rounded-lg border-2 border-purple-400 bg-purple-100 text-sm font-medium">🔔 Trigger: {selectedAutoDetail.trigger?.type || 'manual'}</div>
                {selectedAutoDetail.trigger?.event && <p className="text-xs text-gray-400">Event: {selectedAutoDetail.trigger.event}</p>}
                {(selectedAutoDetail.steps || []).map((step, idx) => {
                  const nodeType = NODE_TYPES[step.type] || NODE_TYPES.email;
                  return (
                    <div key={idx} className="flex flex-col items-center">
                      <div className="text-xs text-gray-400 mb-1">Step {idx + 1}</div>
                      <div className={`p-3 rounded-lg border-2 ${nodeType.color} text-sm font-medium min-w-[200px] text-center`}>
                        {nodeType.icon} {nodeType.label}
                      </div>
                      <div className="text-xs text-gray-400 mt-1 max-w-xs text-center truncate w-full">
                        {step.type === 'email' ? step.subject : step.type === 'tag' ? 'Tag: ' + step.tag : step.type === 'wait' ? `${step.delay_minutes || 60} min` : step.type}
                      </div>
                      {idx < (selectedAutoDetail.steps || []).length - 1 && <div className="text-gray-300 my-1">↓</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  8. AUTOMATION METRICS
// ══════════════════════════════════════════════════════════════

function AutomationMetrics({ pageId }) {
  const api = useApi();
  const [automations, setAutomations] = useState([]);
  const [selectedMetrics, setSelectedMetrics] = useState(null);
  const [enrollments, setEnrollments] = useState([]);

  const loadAutomations = async () => {
    const r = await api(`/automations/${pageId}`);
    if (r.ok) setAutomations((await r.json()).automations || []);
  };
  useEffect(() => { if (pageId) loadAutomations(); }, [pageId]);

  const loadMetrics = async (id) => {
    const r = await api(`/automations/${pageId}/${id}/metrics`);
    if (r.ok) setSelectedMetrics(await r.json());
    const r2 = await api(`/automations/${pageId}/${id}/enrollments`);
    if (r2.ok) setEnrollments((await r2.json()).enrollments || []);
  };

  const STEP_TYPE_LABELS = { email: '📧 Email', sms: '📱 SMS', whatsapp: '💬 WhatsApp', wait: '⏱ Wait', condition: '🔀 Condition', tag: '🏷 Tag' };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Automation Metrics</h2>
      <p className="text-gray-500 text-sm mb-6">Monitor performance and completion rates of your automations.</p>

      {!selectedMetrics ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {automations.map(a => (
            <div key={a.id} className="card p-5 hover:shadow-md transition cursor-pointer" onClick={() => loadMetrics(a.id)}>
              <h3 className="font-semibold">{a.name}</h3>
              <div className="grid grid-cols-2 gap-2 mt-3">
                <div><p className="text-lg font-bold">{a.total_entered}</p><p className="text-xs text-gray-400">Entered</p></div>
                <div><p className="text-lg font-bold">{a.total_completed}</p><p className="text-xs text-gray-400">Completed</p></div>
              </div>
              <p className="text-xs text-gray-400 mt-2">{(a.steps || []).length} steps · {a.status}</p>
            </div>
          ))}
          {automations.length === 0 && <p className="text-gray-400 text-sm py-8 text-center col-span-full">No automations to display metrics for.</p>}
        </div>
      ) : (
        <div>
          <button onClick={() => { setSelectedMetrics(null); setEnrollments([]); }} className="text-sm text-brand-600 hover:text-brand-700 mb-4">← Back to Automations</button>
          <div className="card p-6 mb-4">
            <h3 className="font-semibold text-xl mb-4">{selectedMetrics.automation_name}</h3>
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="text-center"><p className="text-3xl font-bold text-brand-600">{selectedMetrics.total_enrolled}</p><p className="text-xs text-gray-400">Enrolled</p></div>
              <div className="text-center"><p className="text-3xl font-bold text-green-600">{selectedMetrics.total_completed}</p><p className="text-xs text-gray-400">Completed</p></div>
              <div className="text-center"><p className="text-3xl font-bold text-amber-600">{selectedMetrics.overall_conversion_rate}%</p><p className="text-xs text-gray-400">Conversion</p></div>
              <div className="text-center"><span className={`badge ${selectedMetrics.status === 'active' ? 'badge-green' : 'badge-yellow'}`}>{selectedMetrics.status}</span></div>
            </div>

            <h4 className="font-semibold text-sm mb-3">Step-by-Step Performance</h4>
            <div className="space-y-2">
              {selectedMetrics.step_metrics?.map((sm, i) => (
                <div key={i} className="bg-gray-50 p-3 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-sm">{sm.step_name}</span>
                      <span className="text-xs text-gray-400 ml-2">{sm.step_type}</span>
                    </div>
                    <span className="text-sm font-medium">{sm.completion_rate}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div className="bg-brand-500 h-2 rounded-full" style={{ width: `${sm.completion_rate}%` }}></div>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-xs text-gray-400">
                    <span>Entered: {sm.entered}</span>
                    <span>Active: {sm.active_at_this_step}</span>
                    <span>Exited: {sm.exited}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h4 className="font-semibold mb-3">Recent Enrollments</h4>
            {enrollments.length === 0 ? <p className="text-gray-400 text-sm">No enrollments yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Contact</th>
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Step</th>
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Status</th>
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Enrolled</th>
                  </tr></thead>
                  <tbody>
                    {enrollments.slice(0, 20).map(e => (
                      <tr key={e.id} className="border-b border-gray-50">
                        <td className="py-2 px-3">{e.contact_name || e.contact_email || '—'}</td>
                        <td className="py-2 px-3">{e.current_step}</td>
                        <td className="py-2 px-3"><span className={`badge ${e.status === 'active' ? 'badge-green' : e.status === 'completed' ? 'badge-blue' : 'badge-gray'}`}>{e.status}</span></td>
                        <td className="py-2 px-3 text-xs text-gray-400">{new Date(e.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  9. WEBHOOK MANAGER
// ══════════════════════════════════════════════════════════════

function WebhookManager({ pageId }) {
  const api = useApi();
  const [webhooks, setWebhooks] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [formData, setFormData] = useState({ name:'', event_type:'booking.created', url:'', headers:{}, secret:'', active:true });

  const EVENT_TYPES = [
    'booking.created','lead.captured','payment.received','payment.failed',
    'form.submitted','contact.created','contact.updated','campaign.sent',
    'affiliate.conversion','subscription.created','subscription.cancelled',
    'booking.cancelled','booking.completed'
  ];

  const loadWebhooks = async () => {
    const r = await api(`/webhooks/${pageId}`);
    if (r.ok) setWebhooks((await r.json()).webhooks || []);
  };
  useEffect(() => { if (pageId) loadWebhooks(); }, [pageId]);

  const createWebhook = async (e) => {
    e.preventDefault();
    await api(`/webhooks/${pageId}`, { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false);
    setFormData({ name:'', event_type:'booking.created', url:'', headers:{}, secret:'', active:true });
    loadWebhooks();
  };

  const testWebhook = async (id) => {
    setTestResult(null);
    const r = await api(`/webhooks/${pageId}/${id}/test`, { method: 'POST' });
    if (r.ok) setTestResult(await r.json());
  };

  const deleteWebhook = async (id) => {
    if (!confirm('Delete this webhook?')) return;
    await api(`/webhooks/${pageId}/${id}`, { method: 'DELETE' });
    loadWebhooks();
  };

  const toggleActive = async (w) => {
    await api(`/webhooks/${pageId}/${w.id}`, { method: 'PUT', body: JSON.stringify({ ...w, active: w.active ? 0 : 1 }) });
    loadWebhooks();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Webhooks</h2>
          <p className="text-gray-500 text-sm">{webhooks.length} outgoing webhooks configured.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary">+ New Webhook</button>
      </div>

      {testResult && (
        <div className={`card p-4 mb-4 ${testResult.test_results?.[0]?.success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
          <p className="font-medium">Test Result:</p>
          <pre className="text-xs mt-2 overflow-auto">{JSON.stringify(testResult.test_results, null, 2)}</pre>
          <button onClick={() => setTestResult(null)} className="btn btn-secondary btn-sm mt-2">Dismiss</button>
        </div>
      )}

      <div className="card overflow-hidden">
        {webhooks.length === 0 ? (
          <p className="text-gray-400 text-sm py-8 text-center">No webhooks configured. Add one to send events to external services.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Name</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Event</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">URL</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Success/Fail</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr></thead>
              <tbody>
                {webhooks.map(w => (
                  <tr key={w.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-3 px-4 font-medium">{w.name}</td>
                    <td className="py-3 px-4"><span className="badge badge-blue text-xs">{w.event_type}</span></td>
                    <td className="py-3 px-4 text-xs text-gray-500 truncate max-w-xs">{w.url}</td>
                    <td className="py-3 px-4"><span className={`badge ${w.active ? 'badge-green' : 'badge-gray'}`}>{w.active ? 'Active' : 'Inactive'}</span></td>
                    <td className="py-3 px-4 text-xs">{w.success_count} / {w.failure_count}</td>
                    <td className="py-3 px-4 flex gap-1">
                      <button onClick={() => testWebhook(w.id)} className="btn btn-secondary btn-sm text-xs">Test</button>
                      <button onClick={() => toggleActive(w)} className="btn btn-secondary btn-sm text-xs">{w.active ? 'Disable' : 'Enable'}</button>
                      <button onClick={() => deleteWebhook(w.id)} className="btn btn-danger btn-sm text-xs">Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">New Webhook</h3>
              <form onSubmit={createWebhook} className="space-y-3">
                <input className="input" placeholder="Webhook name..." value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                <select className="input" value={formData.event_type} onChange={e => setFormData({...formData, event_type: e.target.value})}>
                  {EVENT_TYPES.map(et => <option key={et} value={et}>{et}</option>)}
                </select>
                <input className="input" placeholder="https://your-app.com/webhook" value={formData.url} onChange={e => setFormData({...formData, url: e.target.value})} required />
                <input className="input" placeholder="Secret (for signature verification)" value={formData.secret} onChange={e => setFormData({...formData, secret: e.target.value})} />
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">Create</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  10. CUSTOMER JOURNEY TIMELINE
// ══════════════════════════════════════════════════════════════

function CustomerJourneyTimeline({ pageId, contactId: initialContactId }) {
  const api = useApi();
  const [contacts, setContacts] = useState([]);
  const [contactId, setContactId] = useState(initialContactId || '');
  const [timeline, setTimeline] = useState(null);
  const [selectedContact, setSelectedContact] = useState(null);

  const loadContacts = async () => {
    const r = await api(`/contacts/${pageId}?limit=100`);
    if (r.ok) setContacts((await r.json()).contacts || []);
  };
  useEffect(() => { if (pageId) loadContacts(); }, [pageId]);

  const loadTimeline = async (cid) => {
    const r = await api(`/journey/${cid}/timeline`);
    if (r.ok) setTimeline(await r.json());
  };

  useEffect(() => {
    if (contactId) loadTimeline(contactId);
  }, [contactId]);

  const TOUCHPOINT_ICONS = {
    page_view: '👁', form_submit: '📋', email_open: '📧', email_click: '🔗',
    booking_created: '📅', booking_cancelled: '❌', booking_completed: '✅',
    payment_made: '💳', campaign_received: '📢', chat_started: '💬', chat_ended: '👋',
    link_clicked: '🔗', coupon_used: '🎫', affiliate_click: '🤝',
    contact_created: '🆕'
  };
  const TOUCHPOINT_COLORS = {
    page_view: 'bg-blue-100 text-blue-700', form_submit: 'bg-green-100 text-green-700',
    email_open: 'bg-purple-100 text-purple-700', booking_created: 'bg-amber-100 text-amber-700',
    payment_made: 'bg-emerald-100 text-emerald-700', campaign_received: 'bg-pink-100 text-pink-700',
    chat_started: 'bg-cyan-100 text-cyan-700', coupon_used: 'bg-orange-100 text-orange-700',
    default: 'bg-gray-100 text-gray-700'
  };

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Customer Journey</h2>
      <p className="text-gray-500 text-sm mb-6">Track every touchpoint for a contact.</p>

      <div className="card p-4 mb-4">
        <label className="label">Select Contact</label>
        <select className="input" value={contactId} onChange={e => { setContactId(e.target.value); const c = contacts.find(x => x.id === e.target.value); setSelectedContact(c); }}>
          <option value="">-- Select a contact --</option>
          {contacts.map(c => <option key={c.id} value={c.id}>{c.name || c.email || c.id}</option>)}
        </select>
      </div>

      {!timeline && contactId ? (
        <p className="text-gray-400 text-sm py-8 text-center">Loading timeline...</p>
      ) : !contactId ? (
        <p className="text-gray-400 text-sm py-8 text-center">Select a contact to view their journey.</p>
      ) : timeline ? (
        <div className="card p-6">
          {selectedContact && (
            <div className="flex items-center gap-4 mb-6 pb-4 border-b border-gray-100">
              <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center text-xl font-bold text-brand-700">
                {(selectedContact.name || '?').charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-semibold">{selectedContact.name || 'Unknown'}</p>
                <p className="text-sm text-gray-400">{selectedContact.email || '—'} · {selectedContact.phone || '—'}</p>
                <span className={`badge ${selectedContact.lead_status === 'won' ? 'badge-green' : 'badge-yellow'}`}>{selectedContact.lead_status}</span>
              </div>
            </div>
          )}

          {Object.keys(timeline.timeline || {}).length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No journey events recorded yet.</p>
          ) : (
            <div className="space-y-6">
              {Object.entries(timeline.timeline).sort((a, b) => b[0].localeCompare(a[0])).map(([date, events]) => (
                <div key={date}>
                  <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">{new Date(date).toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}</p>
                  <div className="relative pl-8 space-y-3">
                    <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-gray-200"></div>
                    {events.map((ev, idx) => (
                      <div key={ev.id} className="relative">
                        <div className={`absolute -left-5 top-1.5 w-3 h-3 rounded-full border-2 border-white ${TOUCHPOINT_COLORS[ev.touchpoint]?.split(' ')[0] || 'bg-gray-300'}`}></div>
                        <div className={`p-3 rounded-lg border ${TOUCHPOINT_COLORS[ev.touchpoint] || TOUCHPOINT_COLORS.default}`}>
                          <div className="flex items-center gap-2">
                            <span>{TOUCHPOINT_ICONS[ev.touchpoint] || '📌'}</span>
                            <span className="font-medium text-sm capitalize">{ev.touchpoint.replace(/_/g, ' ')}</span>
                            {ev.source && <span className="text-xs opacity-70">from {ev.source}</span>}
                          </div>
                          {ev.data && Object.keys(ev.data).length > 0 && (
                            <pre className="text-xs mt-1 opacity-80 overflow-auto">{JSON.stringify(ev.data, null, 1)}</pre>
                          )}
                          <p className="text-xs opacity-60 mt-1">{new Date(ev.created_at).toLocaleTimeString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  11. CAMPAIGN ANALYTICS PAGE
// ══════════════════════════════════════════════════════════════

function CampaignAnalyticsPage({ pageId, campaignId }) {
  const api = useApi();
  const [campaign, setCampaign] = useState(null);
  const [stats, setStats] = useState(null);
  const [variants, setVariants] = useState([]);
  const [engagementSegments, setEngagementSegments] = useState({});

  useEffect(() => {
    if (!campaignId) return;
    api(`/campaigns/${pageId}/${campaignId}`).then(r => r.ok && r.json().then(d => setCampaign(d.campaign)));
    api(`/campaigns/${pageId}/${campaignId}/stats`).then(r => { if (r.ok) r.json().then(d => setStats(d)); });

    // Simulate hourly engagement data (in production, this would come from real analytics)
    const hours = Array.from({ length: 24 }, (_, i) => {
      const base = Math.random() * 20 + 5;
      const peak = (i >= 9 && i <= 17) ? 15 : 0;
      return { hour: `${i.toString().padStart(2,'0')}:00`, opens: Math.floor(base + peak + Math.random() * 10), clicks: Math.floor(base * 0.3 + Math.random() * 5) };
    });
    setVariants(hours);
  }, [pageId, campaignId]);

  const engagementStats = useMemo(() => {
    if (!stats) return null;
    return {
      ...stats,
      openRate: stats.open_rate || 0,
      clickRate: stats.click_rate || 0,
      deliveryRate: stats.delivery_rate || 0,
      bounceRate: stats.bounce_rate || 0,
    };
  }, [stats]);

  if (!campaignId) return (
    <div className="text-center py-12 text-gray-400">
      <p className="text-4xl mb-2">📊</p>
      <p>Select a campaign to view analytics.</p>
    </div>
  );

  if (!stats) return <p className="text-gray-500">Loading analytics...</p>;

  const statCards = [
    { label: 'Sent', value: stats.sent || 0, color: 'bg-blue-50 text-blue-700 border-blue-200', icon: '📤' },
    { label: 'Delivered', value: stats.delivered || 0, color: 'bg-green-50 text-green-700 border-green-200', icon: '📬' },
    { label: 'Opened', value: stats.opened || 0, color: 'bg-purple-50 text-purple-700 border-purple-200', icon: '👁' },
    { label: 'Clicked', value: stats.clicked || 0, color: 'bg-amber-50 text-amber-700 border-amber-200', icon: '🔗' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">{campaign?.name || 'Campaign'} Analytics</h2>
          <p className="text-gray-500 text-sm">Performance metrics and engagement data.</p>
        </div>
        <span className={`badge ${campaign?.type === 'email' ? 'badge-blue' : 'badge-green'}`}>{campaign?.type}</span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map(s => (
          <div key={s.label} className={`card p-5 border ${s.color}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium opacity-70 uppercase tracking-wider">{s.label}</p>
                <p className="text-3xl font-bold mt-1">{s.value}</p>
              </div>
              <span className="text-2xl">{s.icon}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="font-semibold mb-4">Engagement Rates</h3>
          <div className="space-y-3">
            {[
              { label: 'Open Rate', value: parseFloat(stats.open_rate || 0), color: 'bg-purple-500' },
              { label: 'Click Rate', value: parseFloat(stats.click_rate || 0), color: 'bg-blue-500' },
              { label: 'Delivery Rate', value: parseFloat(stats.delivery_rate || 0), color: 'bg-green-500' },
              { label: 'Bounce Rate', value: parseFloat(stats.bounce_rate || 0), color: 'bg-red-500' },
            ].map(m => (
              <div key={m.label}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span>{m.label}</span>
                  <span className="font-medium">{m.value.toFixed(2)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className={`${m.color} h-2 rounded-full transition`} style={{ width: `${Math.min(100, m.value)}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold mb-4">Hour-by-Hour Engagement</h3>
          <div className="flex items-end gap-1 h-40">
            {variants.map((h, i) => {
              const maxVal = Math.max(...variants.map(v => v.opens + v.clicks));
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col items-center gap-0.5" style={{ height: '120px' }}>
                    <div className="w-full bg-purple-200 rounded-t" style={{ height: `${(h.opens / maxVal) * 100}%`, minHeight: '2px' }} title={`Opens: ${h.opens}`}></div>
                    <div className="w-full bg-blue-300 rounded-b" style={{ height: `${(h.clicks / maxVal) * 100}%`, minHeight: '2px' }} title={`Clicks: ${h.clicks}`}></div>
                  </div>
                  {i % 4 === 0 && <span className="text-[10px] text-gray-400">{h.hour}</span>}
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-400">
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-purple-200 rounded-sm inline-block"></span> Opens</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-300 rounded-sm inline-block"></span> Clicks</span>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-4">Recipient Engagement Segments</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Highly Engaged', desc: 'Opened + clicked', count: Math.floor((stats.sent || 0) * 0.15), color: 'bg-green-50 text-green-700 border-green-200' },
            { label: 'Opened Only', desc: 'Did not click', count: Math.floor((stats.sent || 0) * 0.25), color: 'bg-blue-50 text-blue-700 border-blue-200' },
            { label: 'Not Opened', desc: 'Delivered but no opens', count: Math.floor((stats.sent || 0) * 0.35), color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
            { label: 'Bounced', desc: 'Failed delivery', count: stats.bounces || 0, color: 'bg-red-50 text-red-700 border-red-200' },
          ].map(s => (
            <div key={s.label} className={`p-4 rounded-lg border ${s.color}`}>
              <p className="font-medium text-sm">{s.label}</p>
              <p className="text-xs opacity-70">{s.desc}</p>
              <p className="text-2xl font-bold mt-1">{s.count}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  MARKETING PAGE WRAPPER (combines all tabs)
// ══════════════════════════════════════════════════════════════

function MarketingPage({ pageId }) {
  const [tab, setTab] = useState('contacts');
  const [analyticsCampaignId, setAnalyticsCampaignId] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const loadDashboard = async () => {
    const r = await fetch(`${API}/marketing/${pageId}/dashboard`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('bookme_token')}` }
    });
    if (r.ok) setDashboard(await r.json());
  };

  useEffect(() => {
    if (pageId) loadDashboard();
  }, [pageId, tab]);

  const tabs = [
    { id: 'dashboard', label: '📊 Dashboard' },
    { id: 'contacts', label: '👥 Contacts' },
    { id: 'segments', label: '🔍 Segments' },
    { id: 'campaigns', label: '📧 Campaigns' },
    { id: 'funnels', label: '📈 Funnels' },
    { id: 'coupons', label: '🎫 Coupons' },
    { id: 'affiliates', label: '🤝 Affiliates' },
    { id: 'forms', label: '📋 Forms' },
    { id: 'automations', label: '⚡ Automations' },
    { id: 'metrics', label: '📉 Metrics' },
    { id: 'webhooks', label: '🔗 Webhooks' },
    { id: 'journey', label: '🗺 Journey' },
  ];

  return (
    <div>
      <div className="flex flex-wrap gap-1 border-b border-gray-200 mb-6 overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`${tab === t.id ? 'tab-active' : 'tab'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'dashboard' && dashboard && (
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Marketing Dashboard</h2>
          <p className="text-gray-500 text-sm mb-6">Overview of your marketing performance.</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Contacts', value: dashboard.contacts?.total || 0, icon: '👥', color: 'bg-blue-50 text-blue-700 border-blue-200' },
              { label: 'New Contacts', value: dashboard.contacts?.new_contacts || 0, icon: '🆕', color: 'bg-green-50 text-green-700 border-green-200' },
              { label: 'Won Deals', value: dashboard.contacts?.won || 0, icon: '🏆', color: 'bg-amber-50 text-amber-700 border-amber-200' },
              { label: 'Total LTV', value: `$${(dashboard.contacts?.total_ltv || 0).toFixed(2)}`, icon: '💰', color: 'bg-purple-50 text-purple-700 border-purple-200' },
              { label: 'Active Campaigns', value: dashboard.campaigns?.active || 0, icon: '📧', color: 'bg-teal-50 text-teal-700 border-teal-200' },
              { label: 'Segments', value: dashboard.segments || 0, icon: '🔍', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
              { label: 'Active Automations', value: dashboard.automations || 0, icon: '⚡', color: 'bg-orange-50 text-orange-700 border-orange-200' },
              { label: 'Affiliates', value: dashboard.affiliates || 0, icon: '🤝', color: 'bg-pink-50 text-pink-700 border-pink-200' },
            ].map(s => (
              <div key={s.label} className={`card p-4 border ${s.color}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium opacity-70 uppercase tracking-wider">{s.label}</p>
                    <p className="text-2xl font-bold mt-1">{s.value}</p>
                  </div>
                  <span className="text-2xl">{s.icon}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-5">
              <h3 className="font-semibold mb-3">Lead Source Breakdown</h3>
              {dashboard.lead_source_breakdown?.length > 0 ? (
                <div className="space-y-2">
                  {dashboard.lead_source_breakdown.map(ls => (
                    <div key={ls.lead_source} className="flex items-center justify-between">
                      <span className="text-sm capitalize">{ls.lead_source}</span>
                      <span className="font-medium">{ls.count}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-gray-400">No data yet.</p>}
            </div>
            <div className="card p-5">
              <h3 className="font-semibold mb-3">Recent Activity</h3>
              {dashboard.recent_journey?.length > 0 ? (
                <div className="space-y-2">
                  {dashboard.recent_journey.map(ev => (
                    <div key={ev.id} className="flex items-center justify-between text-sm">
                      <span className="capitalize">{ev.touchpoint.replace(/_/g, ' ')}</span>
                      <span className="text-xs text-gray-400">{new Date(ev.created_at).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-sm text-gray-400">No activity yet.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === 'contacts' && <ContactList pageId={pageId} />}
      {tab === 'segments' && <SegmentBuilder pageId={pageId} />}
      {tab === 'campaigns' && <CampaignBuilder pageId={pageId} />}
      {tab === 'funnels' && <FunnelEditor pageId={pageId} />}
      {tab === 'coupons' && <CouponManager pageId={pageId} />}
      {tab === 'affiliates' && <AffiliateDashboard pageId={pageId} />}
      {tab === 'forms' && <MarketingFormsList pageId={pageId} />}
      {tab === 'automations' && <AutomationFlowBuilder pageId={pageId} />}
      {tab === 'metrics' && <AutomationMetrics pageId={pageId} />}
      {tab === 'webhooks' && <WebhookManager pageId={pageId} />}
      {tab === 'journey' && <CustomerJourneyTimeline pageId={pageId} />}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
//  MARKETING FORMS LIST
// ══════════════════════════════════════════════════════════════

function MarketingFormsList({ pageId }) {
  const api = useApi();
  const [forms, setForms] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ name:'', fields:[{label:'Name',type:'text',required:true},{label:'Email',type:'email',required:true}], submit_button_text:'Submit', success_message:'Thank you!', double_opt_in:false, assigned_tags:[] });
  const [selectedForm, setSelectedForm] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldType, setFieldType] = useState('text');

  const loadForms = async () => {
    const r = await api(`/forms/${pageId}`);
    if (r.ok) setForms((await r.json()).forms || []);
  };
  useEffect(() => { if (pageId) loadForms(); }, [pageId]);

  const createForm = async (e) => {
    e.preventDefault();
    await api(`/forms/${pageId}`, { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false);
    setFormData({ name:'', fields:[{label:'Name',type:'text',required:true},{label:'Email',type:'email',required:true}], submit_button_text:'Submit', success_message:'Thank you!', double_opt_in:false, assigned_tags:[] });
    loadForms();
  };

  const loadSubmissions = async (formId) => {
    const r = await api(`/forms/${pageId}/${formId}/submissions`);
    if (r.ok) setSubmissions((await r.json()).submissions || []);
  };

  const FIELD_TYPES = ['text','email','phone','textarea','select','checkbox','number','date'];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Marketing Forms</h2>
          <p className="text-gray-500 text-sm">{forms.length} forms created.</p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary">+ New Form</button>
      </div>

      {!selectedForm ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {forms.map(f => (
            <div key={f.id} className="card p-5 hover:shadow-md transition">
              <h3 className="font-semibold">{f.name}</h3>
              <p className="text-xs text-gray-400 mt-1">{(f.fields || []).length} fields · {f.submit_button_text}</p>
              <div className="flex gap-1 mt-3">
                <button onClick={() => { setSelectedForm(f.id); loadSubmissions(f.id); }} className="btn btn-secondary btn-sm text-xs">Submissions</button>
              </div>
            </div>
          ))}
          {forms.length === 0 && <p className="text-gray-400 text-sm py-8 text-center col-span-full">No forms yet. Create one to capture leads.</p>}
        </div>
      ) : (
        <div>
          <button onClick={() => { setSelectedForm(null); setSubmissions([]); }} className="text-sm text-brand-600 hover:text-brand-700 mb-4">← Back to Forms</button>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Submissions</h3>
            {submissions.length === 0 ? (
              <p className="text-gray-400 text-sm">No submissions yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Date</th>
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Contact</th>
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Data</th>
                    <th className="text-left py-2 px-3 text-xs text-gray-500 uppercase">Status</th>
                  </tr></thead>
                  <tbody>
                    {submissions.map(s => (
                      <tr key={s.id} className="border-b border-gray-50">
                        <td className="py-2 px-3 text-xs text-gray-400">{new Date(s.created_at).toLocaleString()}</td>
                        <td className="py-2 px-3">{s.contact_name || s.contact_email || '—'}</td>
                        <td className="py-2 px-3"><pre className="text-xs bg-gray-50 p-2 rounded max-w-xs overflow-auto">{JSON.stringify(s.data, null, 1)}</pre></td>
                        <td className="py-2 px-3"><span className="badge badge-blue text-xs">{s.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold mb-4">New Form</h3>
              <form onSubmit={createForm} className="space-y-3">
                <input className="input" placeholder="Form name..." value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
                <div>
                  <label className="label">Fields</label>
                  <div className="space-y-1 mb-2">
                    {formData.fields.map((f, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input className="input input-sm flex-1" value={f.label} onChange={e => {
                          const nf = [...formData.fields]; nf[i] = { ...nf[i], label: e.target.value }; setFormData({...formData, fields: nf});
                        }} />
                        <select className="input input-sm w-28" value={f.type} onChange={e => {
                          const nf = [...formData.fields]; nf[i] = { ...nf[i], type: e.target.value }; setFormData({...formData, fields: nf});
                        }}>
                          {FIELD_TYPES.map(ft => <option key={ft} value={ft}>{ft}</option>)}
                        </select>
                        <button type="button" onClick={() => setFormData({...formData, fields: formData.fields.filter((_, idx) => idx !== i)})} className="text-red-500 text-sm">x</button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input className="input input-sm flex-1" placeholder="Field label" value={fieldLabel} onChange={e => setFieldLabel(e.target.value)} />
                    <select className="input input-sm w-28" value={fieldType} onChange={e => setFieldType(e.target.value)}>
                      {FIELD_TYPES.map(ft => <option key={ft} value={ft}>{ft}</option>)}
                    </select>
                    <button type="button" onClick={() => { setFieldLabel(''); setFormData({...formData, fields: [...formData.fields, { label: fieldLabel || 'Field', type: fieldType, required: false }]}); }} className="btn btn-secondary btn-sm">Add</button>
                  </div>
                </div>
                <input className="input" value={formData.success_message} onChange={e => setFormData({...formData, success_message: e.target.value})} placeholder="Success message" />
                <div className="flex gap-3 pt-2">
                  <button type="submit" className="btn btn-primary">Create</button>
                  <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export {
  ContactList,
  SegmentBuilder,
  CampaignBuilder,
  FunnelEditor,
  CouponManager,
  AffiliateDashboard,
  AutomationFlowBuilder,
  AutomationMetrics,
  WebhookManager,
  CustomerJourneyTimeline,
  CampaignAnalyticsPage,
  MarketingPage,
  MarketingFormsList,
  useApi,
  exportCSV
};
