// ============================================================
//  BOOKME – Pharma Domain Components
//  components-pharma-domain.jsx
//  12-tab pharmaceutical/medical management interface
// ============================================================

import React, { useState, useEffect, useMemo } from 'react';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Failed'); }
  return r.json();
};

const navigate = useNavigate;

// ── Shared UI

function Card({ children, className = '', style }) {
  return <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`} style={style}>{children}</div>;
}
function CardHeader({ title, subtitle, action }) {
  return (
    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
function Badge({ children, color = 'gray' }) {
  const colors = {
    green: 'bg-green-100 text-green-700', red: 'bg-red-100 text-red-700',
    orange: 'bg-orange-100 text-orange-700', yellow: 'bg-yellow-100 text-yellow-700',
    blue: 'bg-blue-100 text-blue-700', gray: 'bg-gray-100 text-gray-600',
    purple: 'bg-purple-100 text-purple-700',
  };
  return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[color] || colors.gray}`}>{children}</span>;
}
function Modal({ open, onClose, title, children, wide }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className={`bg-white rounded-xl shadow-2xl w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} max-h-[90vh] overflow-y-auto`} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
function Field({ label, children }) {
  return <div className="mb-3"><label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>{children}</div>;
}
function Input({ ...props }) {
  return <input {...props} className={`w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent ${props.className || ''}`} />;
}
function Select({ children, ...props }) {
  return <select {...props} className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent">{children}</select>;
}
function Textarea({ ...props }) {
  return <textarea {...props} rows={3} className={`w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent ${props.className || ''}`} />;
}
function Toggle({ checked, onChange }) {
  return <button type="button" onClick={() => onChange(!checked)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? 'bg-green-600' : 'bg-gray-300'}`}><span className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} /></button>;
}
function Button({ children, onClick, variant = 'primary', size = 'md', className = '', ...props }) {
  const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2';
  const variants = { primary: 'bg-green-600 text-white hover:bg-green-700', secondary: 'bg-gray-200 text-gray-700 hover:bg-gray-300', danger: 'bg-red-600 text-white hover:bg-red-700', warning: 'bg-orange-500 text-white hover:bg-orange-600' };
  const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' };
  return <button onClick={onClick} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>{children}</button>;
}

function Section({ title, description, action, children }) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-900">{title}</h2>
          {description && <p className="text-sm text-gray-500 mt-0.5">{description}</p>}
        </div>
        {action && <div>{action}</div>}
      </div>
      {children}
    </div>
  );
}

// ── Tab: 1. Drug Catalog ────────────────────────────────────

function DrugCatalog({ onClose }) {
  const [drugs, setDrugs] = useState([]);
  const [q, setQ] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [formFilter, setFormFilter] = useState('');
  const [controlledOnly, setControlledOnly] = useState(false);
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ name:'', genericName:'', brandName:'', ndc:'', rxnormCode:'', drugClass:'', therapeuticClass:'', dosageForm:'tablet', strength:'', unit:'', route:'oral', controlled:false, schedule:'', prescriptionRequired:true, otcCategory:'', pregnancyCategory:'', sideEffects:'', contraindications:'', interactions:'', storageConditions:'', temperatureRange:'', lightSensitive:false, shelfLife:'', manufacturer:'' });
  const [loading, setLoading] = useState(false);
  const nav = (path) => { window.location.href = path; };

  const load = useCallback(async () => {
    setLoading(true); try { const d = await api('/pharma/drugs'); setDrugs(d); } catch(e) { console.error(e); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => {
    return drugs.filter(d => {
      const ql = q.toLowerCase();
      const match = !q || d.name?.toLowerCase().includes(ql) || d.genericName?.toLowerCase().includes(ql) || d.ndc?.includes(ql) || d.rxnormCode?.includes(ql);
      if (!match) return false;
      if (classFilter && d.drugClass !== classFilter) return false;
      if (formFilter && d.dosageForm !== formFilter) return false;
      if (controlledOnly && !d.controlled) return false;
      return true;
    });
  }, [drugs, q, classFilter, controlledOnly, classFilter, formFilter]);

  const submit = async e => { e.preventDefault(); try { await api('/pharma/drugs', { method:'POST', body: JSON.stringify(form) }); setModal(false); setForm({ name:'', genericName:'', brandName:'', ndc:'', rxnormCode:'', drugClass:'', therapeuticClass:'', dosageForm:'tablet', strength:'', unit:'', route:'oral', controlled:false, schedule:'', prescriptionRequired:true, otcCategory:'', pregnancyCategory:'', sideEffects:'', contraindications:'', interactions:'', storageConditions:'', temperatureRange:'', lightSensitive:false, shelfLife:'', manufacturer:'' }); load(); } catch(e) { alert(e.message); } };

  return (
    <div>
      <Section title="Drug Catalog" description="Manage pharmaceutical products" action={<Button onClick={() => setModal(true)}>+ Add Drug</Button>}>
        <div className="flex flex-wrap gap-3 mb-4">
          <div className="flex-1 min-w-[240px]"><Input placeholder="Search by name, generic, NDC, RxNorm..." value={q} onChange={e => setQ(e.target.value)} /></div>
          <Select value={classFilter} onChange={e => setClassFilter(e.target.value)} className="w-48"><option value="">All Classes</option>{['Antibiotic','Analgesic','Antihypertensive','Antidiabetic','Antidepressant','Antihistamine','Anticoagulant','Bronchodilator','Steroid','Other'].map(c => <option key={c} value={c}>{c}</option>)}</Select>
          <Select value={formFilter} onChange={e => setFormFilter(e.target.value)} className="w-40"><option value="">All Forms</option>{['tablet','capsule','suspension','cream','ointment','injection','inhaler','patch','suppository','drops'].map(f => <option key={f} value={f}>{f}</option>)}</Select>
          <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer"><input type="checkbox" checked={controlledOnly} onChange={e => setControlledOnly(e.target.checked)} className="rounded text-green-600" /> Controlled only</label>
        </div>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th><th className="px-4 py-3 text-left font-medium text-gray-600">Generic</th><th className="px-4 py-3 text-left font-medium text-gray-600">NDC</th><th className="px-4 py-3 text-left font-medium text-gray-600">Class</th><th className="px-4 py-3 text-left font-medium text-gray-600">Form</th><th className="px-4 py-3 text-left font-medium text-gray-600">Strength</th><th className="px-4 py-3 text-left font-medium text-gray-600">Controlled</th><th className="px-4 py-3 text-left font-medium text-gray-600">Rx</th><th className="px-4 py-3 text-left font-medium text-gray-600">Status</th><th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {filtered.map(d => <tr key={d.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{d.name}</td><td className="px-4 py-3">{d.genericName}</td><td className="px-4 py-3">{d.ndc}</td><td className="px-4 py-3">{d.drugClass}</td><td className="px-4 py-3 capitalize">{d.dosageForm}</td><td className="px-4 py-3">{d.strength}</td>
                <td className="px-4 py-3">{d.controlled ? <Badge color="orange">Schedule {d.schedule}</Badge> : <Badge color="gray">No</Badge>}</td>
                <td className="px-4 py-3">{d.prescriptionRequired ? <Badge color="blue">Rx</Badge> : <Badge color="green">OTC</Badge>}</td>
                <td className="px-4 py-3"><Badge color={d.status === 'active' ? 'green' : 'gray'}>{d.status}</Badge></td>
                <td className="px-4 py-3"><button onClick={() => setDetail(d)} className="text-green-600 hover:text-green-800 text-sm">View</button></td>
              </tr>)}
              {filtered.length === 0 && <tr><td colSpan={10} className="px-4 py-8 text-center text-gray-400">No drugs found</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>

      <Modal open={modal} onClose={() => setModal(false)} title="Add Drug" wide>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3">
          <Field label="Name *"><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} required /></Field>
          <Field label="Generic Name"><Input value={form.genericName} onChange={e => setForm({...form, genericName: e.target.value})} /></Field>
          <Field label="Brand Name"><Input value={form.brandName} onChange={e => setForm({...form, brandName: e.target.value})} /></Field>
          <Field label="NDC"><Input value={form.ndc} onChange={e => setForm({...form, ndc: e.target.value})} /></Field>
          <Field label="RxNorm Code"><Input value={form.rxnormCode} onChange={e => setForm({...form, rxnormCode: e.target.value})} /></Field>
          <Field label="Drug Class"><Input value={form.drugClass} onChange={e => setForm({...form, drugClass: e.target.value})} /></Field>
          <Field label="Therapeutic Class"><Input value={form.therapeuticClass} onChange={e => setForm({...form, therapeuticClass: e.target.value})} /></Field>
          <Field label="Dosage Form"><Select value={form.dosageForm} onChange={e => setForm({...form, dosageForm: e.target.value})}>{['tablet','capsule','suspension','cream','ointment','injection','inhaler','patch','suppository','drops'].map(f => <option key={f} value={f}>{f}</option>)}</Select></Field>
          <Field label="Strength"><Input value={form.strength} onChange={e => setForm({...form, strength: e.target.value})} /></Field>
          <Field label="Unit"><Input value={form.unit} onChange={e => setForm({...form, unit: e.target.value})} /></Field>
          <Field label="Route"><Select value={form.route} onChange={e => setForm({...form, route: e.target.value})}>{['oral','topical','intravenous','intramuscular','subcutaneous','inhalation','ophthalmic','otic','rectal','vaginal'].map(r => <option key={r} value={r}>{r}</option>)}</Select></Field>
          <Field label="Controlled Substance"><div className="flex items-center gap-2"><Toggle checked={form.controlled} onChange={v => setForm({...form, controlled: v, schedule: v ? form.schedule : ''})} /><span className="text-sm text-gray-500">{form.controlled ? 'Yes' : 'No'}</span></div></Field>
          {form.controlled && <Field label="Schedule (I-V)"><Select value={form.schedule} onChange={e => setForm({...form, schedule: e.target.value})}><option value="">Select</option>{['I','II','III','IV','V'].map(s => <option key={s} value={s}>{s}</option>)}</Select></Field>}
          <Field label="Prescription Required"><div className="flex items-center gap-2"><Toggle checked={form.prescriptionRequired} onChange={v => setForm({...form, prescriptionRequired: v})} /><span className="text-sm text-gray-500">{form.prescriptionRequired ? 'Yes' : 'No'}</span></div></Field>
          <Field label="Pregnancy Category"><Select value={form.pregnancyCategory} onChange={e => setForm({...form, pregnancyCategory: e.target.value})}><option value="">Select</option>{['A','B','C','D','X','N'].map(c => <option key={c} value={c}>{c}</option>)}</Select></Field>
          <Field label="Side Effects"><Textarea value={form.sideEffects} onChange={e => setForm({...form, sideEffects: e.target.value})} placeholder="One per line" /></Field>
          <Field label="Contraindications"><Textarea value={form.contraindications} onChange={e => setForm({...form, contraindications: e.target.value})} /></Field>
          <Field label="Storage Conditions"><Input value={form.storageConditions} onChange={e => setForm({...form, storageConditions: e.target.value})} /></Field>
          <Field label="Temperature Range"><Input value={form.temperatureRange} onChange={e => setForm({...form, temperatureRange: e.target.value})} /></Field>
          <Field label="Light Sensitive"><Toggle checked={form.lightSensitive} onChange={v => setForm({...form, lightSensitive: v})} /></Field>
          <Field label="Shelf Life"><Input value={form.shelfLife} onChange={e => setForm({...form, shelfLife: e.target.value})} /></Field>
          <Field label="Manufacturer"><Input value={form.manufacturer} onChange={e => setForm({...form, manufacturer: e.target.value})} /></Field>
          <div className="col-span-2 flex justify-end gap-3 mt-4"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Save Drug</Button></div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={detail?.name || 'Drug Details'} wide>
        {detail && (<div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-gray-500">Generic:</span> <span className="ml-2">{detail.genericName}</span></div>
            <div><span className="text-gray-500">Brand:</span> <span className="ml-2">{detail.brandName}</span></div>
            <div><span className="text-gray-500">NDC:</span> <span className="ml-2">{detail.ndc}</span></div>
            <div><span className="text-gray-500">RxNorm:</span> <span className="ml-2">{detail.rxnormCode}</span></div>
            <div><span className="text-gray-500">Class:</span> <span className="ml-2">{detail.drugClass} / {detail.therapeuticClass}</span></div>
            <div><span className="text-gray-500">Form:</span> <span className="ml-2 capitalize">{detail.dosageForm}</span></div>
            <div><span className="text-gray-500">Strength:</span> <span className="ml-2">{detail.strength} {detail.unit}</span></div>
            <div><span className="text-gray-500">Route:</span> <span className="ml-2 capitalize">{detail.route}</span></div>
            <div><span className="text-gray-500">Pregnancy:</span> <span className="ml-2">{detail.pregnancyCategory}</span></div>
            <div><span className="text-gray-500">Manufacturer:</span> <span className="ml-2">{detail.manufacturer}</span></div>
            <div><span className="text-gray-500">Storage:</span> <span className="ml-2">{detail.storageConditions}</span></div>
            <div><span className="text-gray-500">Shelf Life:</span> <span className="ml-2">{detail.shelfLife}</span></div>
          </div>
          {detail.sideEffects && <div><span className="font-medium text-gray-700">Side Effects:</span><p className="text-gray-600 mt-1">{detail.sideEffects}</p></div>}
          {detail.contraindications && <div><span className="font-medium text-gray-700">Contraindications:</span><p className="text-gray-600 mt-1">{detail.contraindications}</p></div>}
          {detail.interactions && <div><span className="font-medium text-gray-700">Interactions:</span><p className="text-red-600 mt-1">{detail.interactions}</p></div>}
          <div className="flex gap-3 pt-2">
            <Button onClick={() => { nav('/pharma/batches'); setDetail(null); }} variant="secondary">View Batches</Button>
            <Button onClick={() => setDetail(null)}>Close</Button>
          </div>
        </div>)}
      </Modal>
    </div>
  );
}

// ── Tab: 2. Batches & Inventory ─────────────────────────────

function BatchesInventory({ onClose }) {
  const [batches, setBatches] = useState([]);
  const [modal, setModal] = useState(false);
  const [qcModal, setQcModal] = useState(null);
  const [qcNotes, setQcNotes] = useState('');
  const [form, setForm] = useState({ drugId:'', batchNumber:'', lotNumber:'', manufacturer:'', quantity:0, manufactureDate:'', expiryDate:'' });
  const [drugs, setDrugs] = useState([]);
  const [expDays, setExpDays] = useState(30);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => { setLoading(true); try { const [b, d] = await Promise.all([api('/pharma/batches'), api('/pharma/drugs')]); setBatches(b); setDrugs(d); } catch(e) { console.error(e); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);

  const submit = async e => { e.preventDefault(); try { await api('/pharma/batches', { method:'POST', body: JSON.stringify(form) }); setModal(false); setForm({ drugId:'', batchNumber:'', lotNumber:'', manufacturer:'', quantity:0, manufactureDate:'', expiryDate:'' }); load(); } catch(e) { alert(e.message); } };
  const qcTest = async (status) => { try { await api(`/pharma/batches/${qcModal.id}/qc`, { method:'POST', body: JSON.stringify({ status, notes: qcNotes }) }); setQcModal(null); setQcNotes(''); load(); } catch(e) { alert(e.message); } };

  const getDrug = (id) => drugs.find(d => d.id === id);
  const today = new Date();
  const daysUntil = (exp) => { if (!exp) return 999; return Math.ceil((new Date(exp) - today) / 86400000); };
  const expBadge = (exp) => { const d = daysUntil(exp); if (d < 0) return <Badge color="red">Expired</Badge>; if (d <= expDays) return <Badge color="orange">Expiring in {d}d</Badge>; return null; };
  const qcColors = { pending: 'yellow', passed: 'green', failed: 'red', quarantined: 'orange' };

  return (
    <div>
      <Section title="Batches & Inventory" description="Track batch numbers, expiry, and QC status" action={<Button onClick={() => setModal(true)}>+ Add Batch</Button>}>
        <div className="flex gap-3 mb-4 items-center">
          <label className="text-sm text-gray-600">Expiry warning:</label>
          <Select value={expDays} onChange={e => setExpDays(Number(e.target.value))} className="w-24">
            <option value={30}>30 days</option><option value={60}>60 days</option><option value={90}>90 days</option>
          </Select>
        </div>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Drug</th><th className="px-4 py-3 text-left font-medium text-gray-600">Batch</th><th className="px-4 py-3 text-left font-medium text-gray-600">Lot</th><th className="px-4 py-3 text-left font-medium text-gray-600">Manufacturer</th><th className="px-4 py-3 text-left font-medium text-gray-600">Qty</th><th className="px-4 py-3 text-left font-medium text-gray-600">Mfg Date</th><th className="px-4 py-3 text-left font-medium text-gray-600">Expiry</th><th className="px-4 py-3 text-left font-medium text-gray-600">QC</th><th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
            </tr></thead>
            <tbody>
              {batches.map(b => {
                const drug = getDrug(b.drugId);
                const recalled = b.recalled;
                return (
                  <tr key={b.id} className={`border-b hover:bg-gray-50 ${recalled ? 'bg-red-50' : ''}`}>
                    <td className="px-4 py-3 font-medium">{drug?.name || 'Unknown'}</td><td className="px-4 py-3">{b.batchNumber}</td><td className="px-4 py-3">{b.lotNumber}</td><td className="px-4 py-3">{b.manufacturer}</td><td className="px-4 py-3">{b.quantity}</td><td className="px-4 py-3">{b.manufactureDate}</td><td className="px-4 py-3">{b.expiryDate} {expBadge(b.expiryDate)}</td>
                    <td className="px-4 py-3"><Badge color={qcColors[b.qcStatus] || 'gray'}>{b.qcStatus}</Badge></td>
                    <td className="px-4 py-3">{recalled ? <Badge color="red">Recalled</Badge> : <Badge color="green">Active</Badge>}</td>
                  </tr>
                );
              })}
              {batches.length === 0 && <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-400">No batches</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>

      <Modal open={modal} onClose={() => setModal(false)} title="Add Batch">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Drug *"><Select value={form.drugId} onChange={e => setForm({...form, drugId: e.target.value})} required><option value="">Select drug</option>{drugs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Batch Number *"><Input value={form.batchNumber} onChange={e => setForm({...form, batchNumber: e.target.value})} required /></Field>
            <Field label="Lot Number *"><Input value={form.lotNumber} onChange={e => setForm({...form, lotNumber: e.target.value})} required /></Field>
            <Field label="Manufacturer"><Input value={form.manufacturer} onChange={e => setForm({...form, manufacturer: e.target.value})} /></Field>
            <Field label="Quantity *"><Input type="number" value={form.quantity} onChange={e => setForm({...form, quantity: Number(e.target.value)})} required /></Field>
            <Field label="Manufacture Date"><Input type="date" value={form.manufactureDate} onChange={e => setForm({...form, manufactureDate: e.target.value})} /></Field>
            <Field label="Expiry Date *"><Input type="date" value={form.expiryDate} onChange={e => setForm({...form, expiryDate: e.target.value})} required /></Field>
          </div>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Save Batch</Button></div>
        </form>
      </Modal>

      <Modal open={!!qcModal} onClose={() => setQcModal(null)} title={`QC Test - ${qcModal?.batchNumber || ''}`}>
        <div className="space-y-3">
          <Field label="QC Notes"><Textarea value={qcNotes} onChange={e => setQcNotes(e.target.value)} placeholder="Enter QC test observations..." /></Field>
          <div className="flex gap-3">
            <Button onClick={() => qcTest('passed')} variant="primary">Mark Passed</Button>
            <Button onClick={() => qcTest('failed')} variant="danger">Mark Failed</Button>
            <Button onClick={() => { setQcModal(null); setQcNotes(''); }} variant="secondary">Cancel</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ── Tab: 3. Prescriptions ──────────────────────────────────

function Prescriptions({ onClose }) {
  const [list, setList] = useState([]);
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [patients, setPatients] = useState([]);
  const [drugs, setDrugs] = useState([]);
  const [drugItems, setDrugItems] = useState([{ drugId:'', dosage:'', frequency:'', route:'oral', quantity:0, refills:0, instructions:'', substitutionAllowed:true }]);
  const [form, setForm] = useState({ patientId:'', patientName:'', dob:'', gender:'', weight:'', height:'', allergies:'', conditions:'', currentMedications:'', doctorName:'', doctorLicense:'', diagnosis:'', refillsAuthorized:0, expiryDate:'', notes:'' });
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => { setLoading(true); try { const [p, d, rx] = await Promise.all([api('/customers?limit=200'), api('/pharma/drugs'), api('/pharma/prescriptions')]); setPatients(p); setDrugs(d); setList(rx); } catch(e) { console.error(e); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);

  const rxStatus = (s) => ({ pending:'yellow', verified:'blue', filled:'green', partial:'orange', cancelled:'red', expired:'gray' })[s] || 'gray';
  const addItem = () => setDrugItems([...drugItems, { drugId:'', dosage:'', frequency:'', route:'oral', quantity:0, refills:0, instructions:'', substitutionAllowed:true }]);
  const updateItem = (i, f, v) => { const n = [...drugItems]; n[i][f] = v; setDrugItems(n); };

  const submit = async e => {
    e.preventDefault();
    try {
      const items = drugItems.filter(i => i.drugId);
      await api('/pharma/prescriptions', { method:'POST', body: JSON.stringify({ ...form, items }) });
      setModal(false);
      setForm({ patientId:'', patientName:'', dob:'', gender:'', weight:'', height:'', allergies:'', conditions:'', currentMedications:'', doctorName:'', doctorLicense:'', diagnosis:'', refillsAuthorized:0, expiryDate:'', notes:'' });
      setDrugItems([{ drugId:'', dosage:'', frequency:'', route:'oral', quantity:0, refills:0, instructions:'', substitutionAllowed:true }]);
      load();
    } catch(e) { alert(e.message); }
  };

  const statusAction = async (rx, status) => {
    try { await api(`/pharma/prescriptions/${rx.id}/status`, { method:'PATCH', body: JSON.stringify({ status }) }); load(); } catch(e) { alert(e.message); }
  };

  return (
    <div>
      <Section title="Prescriptions" description="Manage prescription orders and fulfillment" action={<Button onClick={() => setModal(true)}>+ New Prescription</Button>}>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Rx #</th><th className="px-4 py-3 text-left font-medium text-gray-600">Patient</th><th className="px-4 py-3 text-left font-medium text-gray-600">Doctor</th><th className="px-4 py-3 text-left font-medium text-gray-600">Date</th><th className="px-4 py-3 text-left font-medium text-gray-600">Refills</th><th className="px-4 py-3 text-left font-medium text-gray-600">Status</th><th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {list.map(rx => <tr key={rx.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{rx.number || `RX-${rx.id?.slice(0,6)}`}</td>
                <td className="px-4 py-3">{rx.patientName}</td><td className="px-4 py-3">{rx.doctorName}</td><td className="px-4 py-3">{rx.date}</td><td className="px-4 py-3">{rx.refillsAuthorized}</td>
                <td className="px-4 py-3"><Badge color={rxStatus(rx.status)}>{rx.status}</Badge></td>
                <td className="px-4 py-3"><button onClick={() => setDetail(rx)} className="text-green-600 hover:text-green-800 text-sm">View</button></td>
              </tr>)}
              {list.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No prescriptions</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>

      <Modal open={modal} onClose={() => setModal(false)} title="New Prescription" wide>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Patient Name *"><Input value={form.patientName} onChange={e => setForm({...form, patientName: e.target.value})} required /></Field>
            <Field label="Date of Birth"><Input type="date" value={form.dob} onChange={e => setForm({...form, dob: e.target.value})} /></Field>
            <Field label="Gender"><Select value={form.gender} onChange={e => setForm({...form, gender: e.target.value})}><option value="">Select</option>{['male','female','other'].map(g => <option key={g} value={g}>{g}</option>)}</Select></Field>
            <Field label="Weight"><Input value={form.weight} onChange={e => setForm({...form, weight: e.target.value})} placeholder="kg" /></Field>
            <Field label="Height"><Input value={form.height} onChange={e => setForm({...form, height: e.target.value})} placeholder="cm" /></Field>
            <Field label="Allergies"><Input value={form.allergies} onChange={e => setForm({...form, allergies: e.target.value})} /></Field>
          </div>
          <Field label="Current Conditions"><Textarea value={form.conditions} onChange={e => setForm({...form, conditions: e.target.value})} /></Field>
          <Field label="Current Medications"><Input value={form.currentMedications} onChange={e => setForm({...form, currentMedications: e.target.value})} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prescribing Doctor *"><Input value={form.doctorName} onChange={e => setForm({...form, doctorName: e.target.value})} required /></Field>
            <Field label="Doctor License"><Input value={form.doctorLicense} onChange={e => setForm({...form, doctorLicense: e.target.value})} /></Field>
          </div>
          <Field label="Diagnosis"><Input value={form.diagnosis} onChange={e => setForm({...form, diagnosis: e.target.value})} /></Field>
          <div className="border rounded-lg p-3">
            <h4 className="font-medium text-sm mb-2">Drug Items</h4>
            {drugItems.map((item, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 mb-2 items-end">
                <Select value={item.drugId} onChange={e => updateItem(i, 'drugId', e.target.value)} className="col-span-2"><option value="">Select drug</option>{drugs.map(d => <option key={d.id} value={d.id}>{d.name} {d.strength}{d.unit}</option>)}</Select>
                <Input placeholder="Dosage" value={item.dosage} onChange={e => updateItem(i, 'dosage', e.target.value)} />
                <Input placeholder="Frequency" value={item.frequency} onChange={e => updateItem(i, 'frequency', e.target.value)} />
                <Input placeholder="Qty" type="number" value={item.quantity} onChange={e => updateItem(i, 'quantity', Number(e.target.value))} />
                <Select value={item.route} onChange={e => updateItem(i, 'route', e.target.value)}>{['oral','topical','intravenous','intramuscular','subcutaneous','inhalation','ophthalmic'].map(r => <option key={r} value={r}>{r}</option>)}</Select>
                <Input placeholder="Refills" type="number" value={item.refills} onChange={e => updateItem(i, 'refills', Number(e.target.value))} />
                <Input placeholder="Instructions" value={item.instructions} onChange={e => updateItem(i, 'instructions', e.target.value)} className="col-span-2" />
              </div>
            ))}
            <Button type="button" size="sm" variant="secondary" onClick={addItem}>+ Add Drug</Button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Refills Authorized"><Input type="number" value={form.refillsAuthorized} onChange={e => setForm({...form, refillsAuthorized: Number(e.target.value)})} /></Field>
            <Field label="Expiry Date"><Input type="date" value={form.expiryDate} onChange={e => setForm({...form, expiryDate: e.target.value})} /></Field>
          </div>
          <Field label="Notes"><Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Create Prescription</Button></div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Prescription ${detail?.number || ''}`} wide>
        {detail && (<div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-gray-500">Patient:</span> <span className="ml-2">{detail.patientName}</span></div>
            <div><span className="text-gray-500">Doctor:</span> <span className="ml-2">{detail.doctorName}</span></div>
            <div><span className="text-gray-500">Date:</span> <span className="ml-2">{detail.date}</span></div>
            <div><span className="text-gray-500">Refills:</span> <span className="ml-2">{detail.refillsAuthorized}</span></div>
            <div><span className="text-gray-500">Diagnosis:</span> <span className="ml-2">{detail.diagnosis}</span></div>
            <div><span className="text-gray-500">Status:</span> <span className="ml-2"><Badge color={rxStatus(detail.status)}>{detail.status}</Badge></span></div>
          </div>
          {detail.items?.length > 0 && (<div>
            <h4 className="font-medium mt-4 mb-2">Line Items</h4>
            <table className="min-w-full text-sm border rounded-lg overflow-hidden">
              <thead><tr className="bg-gray-50"><th className="px-3 py-2 text-left">Drug</th><th className="px-3 py-2 text-left">Dosage</th><th className="px-3 py-2 text-left">Frequency</th><th className="px-3 py-2 text-left">Route</th><th className="px-3 py-2 text-left">Qty</th><th className="px-3 py-2 text-left">Refills</th></tr></thead>
              <tbody>{detail.items.map((it, i) => <tr key={i} className="border-t"><td className="px-3 py-2">{it.drugName || it.drugId}</td><td className="px-3 py-2">{it.dosage}</td><td className="px-3 py-2">{it.frequency}</td><td className="px-3 py-2 capitalize">{it.route}</td><td className="px-3 py-2">{it.quantity}</td><td className="px-3 py-2">{it.refills}</td></tr>)}</tbody>
            </table>
          </div>)}
          <div className="flex gap-3 pt-2">
            {detail.status === 'pending' && <><Button onClick={() => statusAction(detail, 'verified')} variant="primary">Verify</Button></>}
            {detail.status === 'verified' && <><Button onClick={() => statusAction(detail, 'filled')} variant="primary">Fill</Button></>}
            <Button onClick={() => statusAction(detail, 'cancelled')} variant="danger">Cancel</Button>
            <Button onClick={() => setDetail(null)} variant="secondary">Close</Button>
          </div>
        </div>)}
      </Modal>
    </div>
  );
}

// ── Tab: 4. Interactions Checker ───────────────────────────

function InteractionsChecker() {
  const [interactions, setInteractions] = useState([]);
  const [drugs, setDrugs] = useState([]);
  const [selected, setSelected] = useState([]);
  const [results, setResults] = useState([]);
  const [q, setQ] = useState('');
  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState({ drugA:'', drugB:'', severity:'moderate', description:'', management:'' });

  const load = useCallback(async () => { try { const [i, d] = await Promise.all([api('/pharma/interactions'), api('/pharma/drugs')]); setInteractions(i); setDrugs(d); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);

  const check = () => {
    const found = interactions.filter(ix => (selected.includes(ix.drugA) && selected.includes(ix.drugB)) || (selected.includes(ix.drugB) && selected.includes(ix.drugA)));
    setResults(found.length ? found : interactions.filter(ix => selected.includes(ix.drugA) || selected.includes(ix.drugB)));
  };
  const submit = async e => { e.preventDefault(); try { await api('/pharma/interactions', { method:'POST', body: JSON.stringify(form) }); setAddModal(false); setForm({ drugA:'', drugB:'', severity:'moderate', description:'', management:'' }); load(); } catch(e) { alert(e.message); } };
  const sevColor = { contraindicated:'red', major:'red', moderate:'orange', minor:'yellow' };

  return (
    <div>
      <Section title="Interactions Checker" description="Check drug-drug interactions" action={<Button onClick={() => setAddModal(true)}>+ Add Interaction</Button>}>
        <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h4 className="font-medium text-blue-900 mb-2">Severity Legend</h4>
          <div className="flex gap-4 text-sm">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500"></span> Contraindicated</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-400"></span> Major</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-orange-400"></span> Moderate</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-400"></span> Minor</span>
          </div>
        </div>
        <div className="flex gap-3 mb-4">
          <select multiple value={selected} onChange={e => setSelected(Array.from(e.target.selectedOptions, o => o.value))} className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-64 h-32">
            {drugs.map(d => <option key={d.id} value={d.id}>{d.name} ({d.genericName})</option>)}
          </select>
          <div className="flex flex-col gap-2">
            <Button onClick={check} size="sm">Check Interactions</Button>
            <span className="text-xs text-gray-400">{selected.length} selected</span>
          </div>
        </div>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Drug A</th><th className="px-4 py-3 text-left font-medium text-gray-600">Drug B</th><th className="px-4 py-3 text-left font-medium text-gray-600">Severity</th><th className="px-4 py-3 text-left font-medium text-gray-600">Description</th><th className="px-4 py-3 text-left font-medium text-gray-600">Management</th>
            </tr></thead>
            <tbody>
              {results.map(ix => { const dA = drugs.find(d => d.id === ix.drugA); const dB = drugs.find(d => d.id === ix.drugB); return (
                <tr key={ix.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">{dA?.name || ix.drugA}</td><td className="px-4 py-3">{dB?.name || ix.drugB}</td>
                  <td className="px-4 py-3"><Badge color={sevColor[ix.severity] || 'yellow'}>{ix.severity}</Badge></td>
                  <td className="px-4 py-3">{ix.description}</td><td className="px-4 py-3">{ix.management}</td>
                </tr>
              ); })}
              {results.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Select drugs to check interactions</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>
      <Modal open={addModal} onClose={() => setAddModal(false)} title="Add Interaction">
        <form onSubmit={submit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Drug A"><Select value={form.drugA} onChange={e => setForm({...form, drugA: e.target.value})} required><option value="">Select</option>{drugs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
            <Field label="Drug B"><Select value={form.drugB} onChange={e => setForm({...form, drugB: e.target.value})} required><option value="">Select</option>{drugs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          </div>
          <Field label="Severity"><Select value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>{['minor','moderate','major','contraindicated'].map(s => <option key={s} value={s}>{s}</option>)}</Select></Field>
          <Field label="Description"><Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></Field>
          <Field label="Management"><Textarea value={form.management} onChange={e => setForm({...form, management: e.target.value})} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setAddModal(false)}>Cancel</Button><Button type="submit">Save</Button></div>
        </form>
      </Modal>
    </div>
  );
}

// ── Tab: 5. Adherence Tracking ─────────────────────────────

function AdherenceTracking() {
  const [records, setRecords] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerFilter, setCustomerFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [viewDate, setViewDate] = useState(new Date());

  const load = useCallback(async () => { try { const [r, c] = await Promise.all([api('/pharma/adherence'), api('/customers?limit=200')]); setRecords(r); setCustomers(c); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    return records.filter(r => {
      if (customerFilter && r.customerId !== customerFilter) return false;
      if (dateFrom && r.date < dateFrom) return false;
      if (dateTo && r.date > dateTo) return false;
      return true;
    });
  }, [records, customerFilter, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const total = filtered.length;
    const taken = filtered.filter(r => r.status === 'taken').length;
    const missed = filtered.filter(r => r.status === 'missed').length;
    const pending = filtered.filter(r => r.status === 'pending').length;
    return { total, taken, missed, pending, rate: total > 0 ? Math.round((taken / total) * 100) : 0 };
  }, [filtered]);

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const monthRecords = useMemo(() => {
    const y = viewDate.getFullYear(), m = viewDate.getMonth();
    return filtered.filter(r => { const d = new Date(r.date); return d.getFullYear() === y && d.getMonth() === m; });
  }, [filtered, viewDate]);

  const getDayStatus = (day) => {
    const dateStr = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const rec = monthRecords.find(r => r.date === dateStr);
    if (!rec) return 'empty';
    return rec.status;
  };

  const mark = async (id, status) => { try { await api(`/pharma/adherence/${id}`, { method:'PATCH', body: JSON.stringify({ status }) }); load(); } catch(e) { alert(e.message); } };

  const statusColor = (s) => ({ taken: 'bg-green-100 border-green-400 text-green-800', missed: 'bg-red-100 border-red-400 text-red-800', pending: 'bg-gray-100 border-gray-300 text-gray-500', empty: 'bg-white border-gray-200' })[s] || '';

  return (
    <div>
      <Section title="Adherence Tracking" description="Monitor medication adherence and dose compliance">
        <div className="flex gap-3 mb-4">
          <Select value={customerFilter} onChange={e => setCustomerFilter(e.target.value)} className="w-56"><option value="">All Customers</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4"><p className="text-sm text-gray-500">Adherence Rate</p><p className="text-3xl font-bold text-green-600">{stats.rate}%</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Total Doses</p><p className="text-3xl font-bold">{stats.total}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Taken</p><p className="text-3xl font-bold text-green-600">{stats.taken}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Missed</p><p className="text-3xl font-bold text-red-600">{stats.missed}</p></Card>
        </div>
        <Card className="p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-medium">{viewDate.toLocaleString('default', { month:'long', year:'numeric' })}</h3>
            <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1))}>&lt;</Button><Button size="sm" variant="secondary" onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1))}>&gt;</Button></div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => <div key={d}>{d}</div>)}</div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay() }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const status = getDayStatus(day);
              const dateStr = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const rec = monthRecords.find(r => r.date === dateStr);
              return (
                <div key={day} className={`border rounded p-1 min-h-[40px] flex flex-col items-center ${statusColor(status)}`}>
                  <span className="text-xs">{day}</span>
                  {rec && status !== 'empty' && <div className="flex gap-1 mt-1">
                    <button onClick={() => mark(rec.id, 'taken')} className="text-green-600 hover:text-green-800 text-xs">&#10003;</button>
                    <button onClick={() => mark(rec.id, 'missed')} className="text-red-600 hover:text-red-800 text-xs">&#10007;</button>
                  </div>}
                </div>
              );
            })}
          </div>
          <div className="flex gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 border border-green-400"></span> Taken</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-100 border border-red-400"></span> Missed</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-100 border border-gray-300"></span> Pending</span>
          </div>
        </Card>
        <Card>
          <h3 className="font-medium mb-3">Dose Records</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead><tr className="border-b bg-gray-50"><th className="px-4 py-2 text-left">Customer</th><th className="px-4 py-2 text-left">Prescription</th><th className="px-4 py-2 text-left">Date</th><th className="px-4 py-2 text-left">Status</th><th className="px-4 py-2 text-left">Action</th></tr></thead>
              <tbody>
                {filtered.slice(0, 20).map(r => <tr key={r.id} className="border-b"><td className="px-4 py-2">{r.customerName}</td><td className="px-4 py-2">{r.prescriptionNumber}</td><td className="px-4 py-2">{r.date}</td>
                  <td className="px-4 py-2"><Badge color={r.status === 'taken' ? 'green' : r.status === 'missed' ? 'red' : 'gray'}>{r.status}</Badge></td>
                  <td className="px-4 py-2"><button onClick={() => mark(r.id, r.status === 'taken' ? 'missed' : 'taken')} className="text-green-600 hover:text-green-800 text-xs">Toggle</button></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </Card>
      </Section>
    </div>
  );
}

// ── Tab: 6. Adverse Events ─────────────────────────────────

function AdverseEvents() {
  const [events, setEvents] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ customerId:'', prescriptionId:'', drugId:'', eventType:'side_effect', severity:'moderate', description:'', onsetDate:'' });
  const [customers, setCustomers] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');

  const load = useCallback(async () => { try { const [e, c] = await Promise.all([api('/pharma/adverse-events'), api('/customers?limit=200')]); setEvents(e); setCustomers(c); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);

  const submit = async e => { e.preventDefault(); try { await api('/pharma/adverse-events', { method:'POST', body: JSON.stringify(form) }); setModal(false); setForm({ customerId:'', prescriptionId:'', drugId:'', eventType:'side_effect', severity:'moderate', description:'', onsetDate:'' }); load(); } catch(e) { alert(e.message); } };
  const resolve = async (id) => { try { await api(`/pharma/adverse-events/${id}/resolve`, { method:'PATCH' }); load(); } catch(e) { alert(e.message); } };
  const sevColor = { mild:'green', moderate:'orange', severe:'red', life_threatening:'red' };

  const filtered = typeFilter ? events.filter(e => e.eventType === typeFilter) : events;
  const stats = useMemo(() => {
    const total = events.length;
    const open = events.filter(e => e.status === 'open').length;
    const resolved = events.filter(e => e.status === 'resolved').length;
    const bySev = {};
    events.forEach(e => { bySev[e.severity] = (bySev[e.severity] || 0) + 1; });
    return { total, open, resolved, bySev };
  }, [events]);

  return (
    <div>
      <Section title="Adverse Events" description="Track and manage adverse drug reactions" action={<Button onClick={() => setModal(true)}>+ Report Event</Button>}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-4"><p className="text-sm text-gray-500">Total Events</p><p className="text-2xl font-bold">{stats.total}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Open</p><p className="text-2xl font-bold text-orange-600">{stats.open}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Resolved</p><p className="text-2xl font-bold text-green-600">{stats.resolved}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">By Severity</p><div className="text-xs mt-1">{Object.entries(stats.bySev).map(([k, v]) => <div key={k}><Badge color={sevColor[k]}>{k}:</Badge> {v}</div>)}</div></Card>
        </div>
        <div className="flex gap-3 mb-4">
          <Select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="w-48"><option value="">All Types</option>{['side_effect','allergic_reaction','overdose','ineffective','other'].map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</Select>
        </div>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">#</th><th className="px-4 py-3 text-left font-medium text-gray-600">Patient</th><th className="px-4 py-3 text-left font-medium text-gray-600">Type</th><th className="px-4 py-3 text-left font-medium text-gray-600">Severity</th><th className="px-4 py-3 text-left font-medium text-gray-600">Description</th><th className="px-4 py-3 text-left font-medium text-gray-600">Date</th><th className="px-4 py-3 text-left font-medium text-gray-600">Status</th><th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {filtered.map(e => <tr key={e.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">{e.number}</td><td className="px-4 py-3">{e.patientName}</td>
                <td className="px-4 py-3 capitalize">{e.eventType?.replace(/_/g, ' ')}</td>
                <td className="px-4 py-3"><Badge color={sevColor[e.severity] || 'gray'}>{e.severity}</Badge></td>
                <td className="px-4 py-3">{e.description?.slice(0, 60)}</td><td className="px-4 py-3">{e.onsetDate}</td>
                <td className="px-4 py-3"><Badge color={e.status === 'resolved' ? 'green' : 'orange'}>{e.status}</Badge></td>
                <td className="px-4 py-3">{e.status === 'open' && <button onClick={() => resolve(e.id)} className="text-green-600 hover:text-green-800 text-xs">Resolve</button>}</td>
              </tr>)}
              {filtered.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No adverse events</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>

      <Modal open={modal} onClose={() => setModal(false)} title="Report Adverse Event">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Customer"><Select value={form.customerId} onChange={e => setForm({...form, customerId: e.target.value})}><option value="">Select</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Event Type"><Select value={form.eventType} onChange={e => setForm({...form, eventType: e.target.value})}>{['side_effect','allergic_reaction','overdose','ineffective','other'].map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</Select></Field>
          <Field label="Severity"><Select value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>{['mild','moderate','severe','life_threatening'].map(s => <option key={s} value={s}>{s}</option>)}</Select></Field>
          <Field label="Onset Date"><Input type="date" value={form.onsetDate} onChange={e => setForm({...form, onsetDate: e.target.value})} /></Field>
          <Field label="Description"><Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Report</Button></div>
        </form>
      </Modal>
    </div>
  );
}

// ── Tab: 7. Recalls ────────────────────────────────────────

function Recalls() {
  const [recalls, setRecalls] = useState([]);
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ drugId:'', batchId:'', recallType:'voluntary', severity:'class_III', reason:'', affectedQuantity:0 });
  const [drugs, setDrugs] = useState([]);
  const [batches, setBatches] = useState([]);

  const load = useCallback(async () => { try { const [r, d, b] = await Promise.all([api('/pharma/recalls'), api('/pharma/drugs'), api('/pharma/batches')]); setRecalls(r); setDrugs(d); setBatches(b); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);
  const submit = async e => { e.preventDefault(); try { await api('/pharma/recalls', { method:'POST', body: JSON.stringify(form) }); setModal(false); load(); } catch(e) { alert(e.message); } };
  const notify = async (id) => { try { await api(`/pharma/recalls/${id}/notify`, { method:'POST' }); load(); } catch(e) { alert(e.message); } };
  const sevColor = { class_I:'red', class_II:'orange', class_III:'yellow' };

  return (
    <div>
      <Section title="Recalls" description="Track drug recalls and customer notifications" action={<Button onClick={() => setModal(true)}>+ Initiate Recall</Button>}>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">#</th><th className="px-4 py-3 text-left font-medium text-gray-600">Drug</th><th className="px-4 py-3 text-left font-medium text-gray-600">Batch</th><th className="px-4 py-3 text-left font-medium text-gray-600">Type</th><th className="px-4 py-3 text-left font-medium text-gray-600">Severity</th><th className="px-4 py-3 text-left font-medium text-gray-600">Reason</th><th className="px-4 py-3 text-left font-medium text-gray-600">Status</th><th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {recalls.map(r => { const drug = drugs.find(d => d.id === r.drugId); return (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3">{r.number}</td><td className="px-4 py-3">{drug?.name || r.drugId}</td><td className="px-4 py-3">{r.batchId}</td>
                  <td className="px-4 py-3 capitalize">{r.recallType}</td><td className="px-4 py-3"><Badge color={sevColor[r.severity] || 'gray'}>{r.severity}</Badge></td>
                  <td className="px-4 py-3">{r.reason?.slice(0, 50)}</td><td className="px-4 py-3"><Badge color={r.status === 'completed' ? 'green' : 'orange'}>{r.status}</Badge></td>
                  <td className="px-4 py-3 flex gap-2">
                    <button onClick={() => setDetail(r)} className="text-green-600 text-xs">View</button>
                    {r.status !== 'completed' && <button onClick={() => notify(r.id)} className="text-blue-600 text-xs">Notify</button>}
                  </td>
                </tr>
              ); })}
              {recalls.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">No recalls</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>
      <Modal open={modal} onClose={() => setModal(false)} title="Initiate Recall">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Drug"><Select value={form.drugId} onChange={e => setForm({...form, drugId: e.target.value})} required><option value="">Select</option>{drugs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></Field>
          <Field label="Batch"><Select value={form.batchId} onChange={e => setForm({...form, batchId: e.target.value})} required><option value="">Select</option>{batches.map(b => <option key={b.id} value={b.id}>{b.batchNumber} - {b.lotNumber}</option>)}</Select></Field>
          <Field label="Recall Type"><Select value={form.recallType} onChange={e => setForm({...form, recallType: e.target.value})}>{['voluntary','fda_mandated'].map(t => <option key={t} value={t}>{t}</option>)}</Select></Field>
          <Field label="Severity"><Select value={form.severity} onChange={e => setForm({...form, severity: e.target.value})}>{['class_I','class_II','class_III'].map(s => <option key={s} value={s}>{s}</option>)}</Select></Field>
          <Field label="Reason"><Textarea value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} /></Field>
          <Field label="Affected Quantity"><Input type="number" value={form.affectedQuantity} onChange={e => setForm({...form, affectedQuantity: Number(e.target.value)})} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Initiate Recall</Button></div>
        </form>
      </Modal>
      <Modal open={!!detail} onClose={() => setDetail(null)} title={`Recall ${detail?.number || ''}`} wide>
        {detail && (<div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-gray-500">Type:</span> <span className="ml-2 capitalize">{detail.recallType}</span></div>
            <div><span className="text-gray-500">Severity:</span> <span className="ml-2"><Badge color={sevColor[detail.severity]}>{detail.severity}</Badge></span></div>
            <div><span className="text-gray-500">Reason:</span> <span className="ml-2">{detail.reason}</span></div>
            <div><span className="text-gray-500">Affected Qty:</span> <span className="ml-2">{detail.affectedQuantity}</span></div>
            <div><span className="text-gray-500">Status:</span> <span className="ml-2">{detail.status}</span></div>
            <div><span className="text-gray-500">Notifications:</span> <span className="ml-2">{detail.notificationsSent || 0}</span></div>
          </div>
          <Button onClick={() => { notify(detail.id); }} variant="primary" disabled={detail.status === 'completed'}>Send Notifications</Button>
        </div>)}
      </Modal>
    </div>
  );
}

// ── Tab: 8. Cold Chain ─────────────────────────────────────

function ColdChain() {
  const [logs, setLogs] = useState([]);
  const [batches, setBatches] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ batchId:'', warehouse:'', temperature:'', humidity:'', timestamp:'' });
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [minTemp] = useState('2');
  const [maxTemp] = useState('8');
  const [batchFilter, setBatchFilter] = useState('');

  const load = useCallback(async () => { try { const [l, b] = await Promise.all([api('/pharma/cold-chain'), api('/pharma/batches')]); setLogs(l); setBatches(b); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);

  const submit = async e => { e.preventDefault(); try { await api('/pharma/cold-chain', { method:'POST', body: JSON.stringify(form) }); setModal(false); setForm({ batchId:'', warehouse:'', temperature:'', humidity:'', timestamp:'' }); load(); } catch(e) { alert(e.message); } };

  const filtered = logs.filter(l => { if (batchFilter && l.batchId !== batchFilter) return false; if (dateFrom && l.timestamp < dateFrom) return false; if (dateTo && l.timestamp > dateTo) return false; return true; });
  const temps = filtered.slice(-30).map(l => Number(l.temperature)).filter(t => !isNaN(t));
  const min = temps.length ? Math.min(...temps) : 0;
  const max = temps.length ? Math.max(...temps) : 0;
  const range = max - min || 1;
  const compliance = filtered.length > 0 ? Math.round(filtered.filter(l => { const t = Number(l.temperature); return t >= Number(minTemp) && t <= Number(maxTemp); }).length / filtered.length * 100) : 100;

  return (
    <div>
      <Section title="Cold Chain Monitoring" description="Temperature and humidity tracking for cold chain compliance" action={<Button onClick={() => setModal(true)}>+ Log Temperature</Button>}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4"><p className="text-sm text-gray-500">Compliance Rate</p><p className={`text-3xl font-bold ${compliance >= 95 ? 'text-green-600' : compliance >= 80 ? 'text-orange-600' : 'text-red-600'}`}>{compliance}%</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Temp Range</p><p className="text-lg font-medium">{minTemp} - {maxTemp}&deg;C</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Total Logs</p><p className="text-3xl font-bold">{filtered.length}</p></Card>
        </div>
        <Card className="p-4 mb-4">
          <h3 className="font-medium mb-2">Temperature Trend (last 30 readings)</h3>
          {temps.length > 0 && (
            <div className="flex items-end gap-1 h-24 border-b border-gray-200 pb-1">
              {temps.map((t, i) => {
                const pct = Math.min(100, Math.max(0, ((t - min) / range) * 100));
                const out = t < Number(minTemp) || t > Number(maxTemp);
                return <div key={i} className="flex-1 min-w-[8px]" style={{ height: `${pct}%` }} title={`${t}&deg;C`}><div className={`w-full rounded-t ${out ? 'bg-red-500' : 'bg-green-500'} opacity-70`} /></div>;
              })}
            </div>
          )}
          <div className="flex justify-between text-xs text-gray-400 mt-1"><span>{minTemp}&deg;C min</span><span>{maxTemp}&deg;C max</span></div>
        </Card>
        <div className="flex gap-3 mb-4">
          <Select value={batchFilter} onChange={e => setBatchFilter(e.target.value)} className="w-56"><option value="">All Batches</option>{batches.map(b => <option key={b.id} value={b.id}>{b.batchNumber}</option>)}</Select>
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Batch</th><th className="px-4 py-3 text-left font-medium text-gray-600">Warehouse</th><th className="px-4 py-3 text-left font-medium text-gray-600">Temp (&deg;C)</th><th className="px-4 py-3 text-left font-medium text-gray-600">Humidity</th><th className="px-4 py-3 text-left font-medium text-gray-600">Timestamp</th><th className="px-4 py-3 text-left font-medium text-gray-600">Alert</th>
            </tr></thead>
            <tbody>
              {filtered.slice(0, 50).map(l => {
                const t = Number(l.temperature);
                const out = t < Number(minTemp) || t > Number(maxTemp);
                return (
                  <tr key={l.id} className={`border-b ${out ? 'bg-red-50' : 'hover:bg-gray-50'}`}>
                    <td className="px-4 py-3">{l.batchId}</td><td className="px-4 py-3">{l.warehouse}</td>
                    <td className="px-4 py-3 font-medium">{l.temperature}&deg;C</td><td className="px-4 py-3">{l.humidity}%</td><td className="px-4 py-3">{l.timestamp}</td>
                    <td className="px-4 py-3">{out ? <Badge color="red">Out of Range</Badge> : <Badge color="green">OK</Badge>}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No cold chain logs</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>
      <Modal open={modal} onClose={() => setModal(false)} title="Log Temperature">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Batch"><Select value={form.batchId} onChange={e => setForm({...form, batchId: e.target.value})} required><option value="">Select</option>{batches.map(b => <option key={b.id} value={b.id}>{b.batchNumber}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Warehouse"><Input value={form.warehouse} onChange={e => setForm({...form, warehouse: e.target.value})} /></Field>
            <Field label="Temperature (&deg;C)"><Input value={form.temperature} onChange={e => setForm({...form, temperature: e.target.value})} /></Field>
            <Field label="Humidity (%)"><Input value={form.humidity} onChange={e => setForm({...form, humidity: e.target.value})} /></Field>
            <Field label="Timestamp"><Input type="datetime-local" value={form.timestamp} onChange={e => setForm({...form, timestamp: e.target.value})} /></Field>
          </div>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Save Log</Button></div>
        </form>
      </Modal>
    </div>
  );
}

// ── Tab: 9. Controlled Substances ──────────────────────────

function ControlledSubstances() {
  const [logs, setLogs] = useState([]);
  const [controlledDrugs, setControlledDrugs] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ drugId:'', transactionType:'received', quantity:0, balanceAfter:0, deaFormUsed:'', referenceNumber:'', witnessName:'', notes:'' });
  const [drugs, setDrugs] = useState([]);
  const [txFilter, setTxFilter] = useState('');

  const load = useCallback(async () => { try { const [l, d] = await Promise.all([api('/pharma/controlled-logs'), api('/pharma/drugs')]); setLogs(l); setDrugs(d); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);
  const submit = async e => { e.preventDefault(); try { await api('/pharma/controlled-logs', { method:'POST', body: JSON.stringify(form) }); setModal(false); load(); } catch(e) { alert(e.message); } };

  const filtered = txFilter ? logs.filter(l => l.transactionType === txFilter) : logs;
  const balances = useMemo(() => {
    const map = {};
    controlledDrugs.forEach(d => { map[d.id] = { name: d.name, schedule: d.schedule, balance: 0 }; });
    filtered.forEach(l => { if (map[l.drugId]) { map[l.drugId].balance = l.balanceAfter || 0; } });
    return Object.values(map);
  }, [controlledDrugs, filtered]);

  return (
    <div>
      <Section title="Controlled Substances" description="Track controlled substance transactions and DEA compliance" action={<Button onClick={() => setModal(true)}>+ Log Transaction</Button>}>
        <div className="flex gap-3 mb-4">
          <Select value={txFilter} onChange={e => setTxFilter(e.target.value)} className="w-48"><option value="">All Types</option>{['received','dispensed','destroyed','adjusted'].map(t => <option key={t} value={t}>{t}</option>)}</Select>
          <Button onClick={() => { const csv = 'Drug,Transaction Type,Quantity,Balance,DEA Form,Reference\n' + filtered.map(l => `${l.drugId},${l.transactionType},${l.quantity},${l.balanceAfter},${l.deaFormUsed},${l.referenceNumber}`).join('\n'); const blob = new Blob([csv], { type:'text/csv' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = 'controlled_substances.csv'; a.click(); }} variant="secondary" size="sm">Export DEA Report (CSV)</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card><CardHeader title="Current Balances" />
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="border-b bg-gray-50"><th className="px-4 py-2 text-left">Drug</th><th className="px-4 py-2 text-left">Schedule</th><th className="px-4 py-2 text-left">Balance</th></tr></thead>
                <tbody>{balances.map(b => <tr key={b.name} className="border-b"><td className="px-4 py-2">{b.name}</td><td className="px-4 py-2"><Badge color="orange">{b.schedule}</Badge></td><td className="px-4 py-2 font-medium">{b.balance}</td></tr>)}</tbody>
              </table>
            </div>
          </Card>
          <Card><CardHeader title="Transaction Log" />
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="border-b bg-gray-50"><th className="px-4 py-2 text-left">Drug</th><th className="px-4 py-2 text-left">Type</th><th className="px-4 py-2 text-left">Qty</th><th className="px-4 py-2 text-left">Balance</th><th className="px-4 py-2 text-left">DEA Form</th><th className="px-4 py-2 text-left">Ref</th><th className="px-4 py-2 text-left">Witness</th></tr></thead>
                <tbody>
                  {filtered.slice(0, 30).map(l => { const d = drugs.find(dd => dd.id === l.drugId); return (
                    <tr key={l.id} className="border-b"><td className="px-4 py-2">{d?.name || l.drugId}</td><td className="px-4 py-2 capitalize">{l.transactionType}</td><td className="px-4 py-2">{l.quantity}</td><td className="px-4 py-2">{l.balanceAfter}</td><td className="px-4 py-2">{l.deaFormUsed}</td><td className="px-4 py-2">{l.referenceNumber}</td><td className="px-4 py-2">{l.witnessName}</td></tr>
                  ); })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </Section>
      <Modal open={modal} onClose={() => setModal(false)} title="Log Controlled Substance Transaction">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Drug"><Select value={form.drugId} onChange={e => setForm({...form, drugId: e.target.value})} required><option value="">Select</option>{drugs.filter(d => d.controlled).map(d => <option key={d.id} value={d.id}>{d.name} (Schedule {d.schedule})</option>)}</Select></Field>
          <Field label="Transaction Type"><Select value={form.transactionType} onChange={e => setForm({...form, transactionType: e.target.value})} required>{['received','dispensed','destroyed','adjusted'].map(t => <option key={t} value={t}>{t}</option>)}</Select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quantity"><Input type="number" value={form.quantity} onChange={e => setForm({...form, quantity: Number(e.target.value)})} /></Field>
            <Field label="Balance After"><Input type="number" value={form.balanceAfter} onChange={e => setForm({...form, balanceAfter: Number(e.target.value)})} /></Field>
            <Field label="DEA Form Used"><Input value={form.deaFormUsed} onChange={e => setForm({...form, deaFormUsed: e.target.value})} placeholder="e.g., DEA-222" /></Field>
            <Field label="Reference Number"><Input value={form.referenceNumber} onChange={e => setForm({...form, referenceNumber: e.target.value})} /></Field>
          </div>
          <Field label="Witness Name"><Input value={form.witnessName} onChange={e => setForm({...form, witnessName: e.target.value})} /></Field>
          <Field label="Notes"><Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Log Transaction</Button></div>
        </form>
      </Modal>
    </div>
  );
}

// ── Tab: 10. Vaccinations ──────────────────────────────────

function Vaccinations() {
  const [list, setList] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ customerId:'', vaccineName:'', manufacturer:'', lotNumber:'', expiryDate:'', doseNumber:1, totalDoses:2, site:'', route:'intramuscular', nextDoseDue:'' });

  const load = useCallback(async () => { try { const [v, c] = await Promise.all([api('/pharma/vaccinations'), api('/customers?limit=200')]); setList(v); setCustomers(c); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);

  const submit = async e => { e.preventDefault(); try { await api('/pharma/vaccinations', { method:'POST', body: JSON.stringify(form) }); setModal(false); load(); } catch(e) { alert(e.message); } };

  return (
    <div>
      <Section title="Vaccinations" description="Manage vaccination records and schedules" action={<Button onClick={() => setModal(true)}>+ Administer Vaccine</Button>}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4"><p className="text-sm text-gray-500">Total Vaccinations</p><p className="text-2xl font-bold">{list.length}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Upcoming Doses</p><p className="text-2xl font-bold text-orange-600">{list.filter(v => v.nextDoseDue && new Date(v.nextDoseDue) > new Date()).length}</p></Card>
          <Card className="p-4"><p className="text-sm text-gray-500">Completed Series</p><p className="text-2xl font-bold text-green-600">{list.filter(v => v.doseNumber >= v.totalDoses).length}</p></Card>
        </div>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Customer</th><th className="px-4 py-3 text-left font-medium text-gray-600">Vaccine</th><th className="px-4 py-3 text-left font-medium text-gray-600">Manufacturer</th><th className="px-4 py-3 text-left font-medium text-gray-600">Lot</th><th className="px-4 py-3 text-left font-medium text-gray-600">Dose</th><th className="px-4 py-3 text-left font-medium text-gray-600">Date</th><th className="px-4 py-3 text-left font-medium text-gray-600">Next Due</th>
            </tr></thead>
            <tbody>
              {list.map(v => <tr key={v.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">{v.customerName}</td><td className="px-4 py-3">{v.vaccineName}</td><td className="px-4 py-3">{v.manufacturer}</td><td className="px-4 py-3">{v.lotNumber}</td>
                <td className="px-4 py-3">{v.doseNumber}/{v.totalDoses}</td><td className="px-4 py-3">{v.administeredDate}</td><td className="px-4 py-3">{v.nextDoseDue ? <span className={v.nextDoseDue && new Date(v.nextDoseDue) < new Date() ? 'text-red-600 font-medium' : ''}>{v.nextDoseDue}</span> : 'Completed'}</td>
              </tr>)}
              {list.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No vaccinations</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>
      <Modal open={modal} onClose={() => setModal(false)} title="Administer Vaccine">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Customer"><Select value={form.customerId} onChange={e => setForm({...form, customerId: e.target.value})} required><option value="">Select</option>{customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
          <Field label="Vaccine Name *"><Input value={form.vaccineName} onChange={e => setForm({...form, vaccineName: e.target.value})} required /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Manufacturer"><Input value={form.manufacturer} onChange={e => setForm({...form, manufacturer: e.target.value})} /></Field>
            <Field label="Lot Number"><Input value={form.lotNumber} onChange={e => setForm({...form, lotNumber: e.target.value})} /></Field>
            <Field label="Expiry Date"><Input type="date" value={form.expiryDate} onChange={e => setForm({...form, expiryDate: e.target.value})} /></Field>
            <Field label="Administered Date"><Input type="date" value={form.administeredDate || new Date().toISOString().split('T')[0]} onChange={e => setForm({...form, administeredDate: e.target.value})} /></Field>
            <Field label="Dose Number"><Input type="number" value={form.doseNumber} onChange={e => setForm({...form, doseNumber: Number(e.target.value)})} /></Field>
            <Field label="Total Doses"><Input type="number" value={form.totalDoses} onChange={e => setForm({...form, totalDoses: Number(e.target.value)})} /></Field>
            <Field label="Site"><Input value={form.site} onChange={e => setForm({...form, site: e.target.value})} placeholder="e.g., Left deltoid" /></Field>
            <Field label="Route"><Select value={form.route} onChange={e => setForm({...form, route: e.target.value})}>{['intramuscular','subcutaneous','intradermal','oral','intranasal'].map(r => <option key={r} value={r}>{r}</option>)}</Select></Field>
          </div>
          <Field label="Next Dose Due"><Input type="date" value={form.nextDoseDue} onChange={e => setForm({...form, nextDoseDue: e.target.value})} /></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Administer</Button></div>
        </form>
      </Modal>
    </div>
  );
}

// ── Tab: 11. DUR Checks ────────────────────────────────────

function DURChecks() {
  const [checks, setChecks] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [modal, setModal] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ prescriptionId:'', checkType:'automated' });
  const [customers, setCustomers] = useState([]);

  const load = useCallback(async () => { try { const [c, rx] = await Promise.all([api('/pharma/dur-checks'), api('/pharma/prescriptions')]); setChecks(c); setPrescriptions(rx); } catch(e) { console.error(e); } }, []);
  useEffect(() => { load(); }, []);
  const submit = async e => { e.preventDefault(); try { await api('/pharma/dur-checks', { method:'POST', body: JSON.stringify(form) }); setModal(false); load(); } catch(e) { alert(e.message); } };
  const override = async (id, reason) => { try { await api(`/pharma/dur-checks/${id}/override`, { method:'PATCH', body: JSON.stringify({ reason }) }); load(); } catch(e) { alert(e.message); } };

  return (
    <div>
      <Section title="DUR Checks" description="Drug Utilization Review checks for prescriptions" action={<Button onClick={() => setModal(true)}>+ Run DUR</Button>}>
        <Card><div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead><tr className="border-b bg-gray-50">
              <th className="px-4 py-3 text-left font-medium text-gray-600">Prescription</th><th className="px-4 py-3 text-left font-medium text-gray-600">Customer</th><th className="px-4 py-3 text-left font-medium text-gray-600">Check Type</th><th className="px-4 py-3 text-left font-medium text-gray-600">Findings</th><th className="px-4 py-3 text-left font-medium text-gray-600">Date</th><th className="px-4 py-3 text-left font-medium text-gray-600">Status</th><th className="px-4 py-3"></th>
            </tr></thead>
            <tbody>
              {checks.map(c => <tr key={c.id} className="border-b hover:bg-gray-50">
                <td className="px-4 py-3">{c.prescriptionNumber}</td><td className="px-4 py-3">{c.customerName}</td>
                <td className="px-4 py-3 capitalize">{c.checkType?.replace(/_/g, ' ')}</td><td className="px-4 py-3">{c.findingsCount || 0} found</td>
                <td className="px-4 py-3">{c.date}</td><td className="px-4 py-3"><Badge color={c.passed ? 'green' : 'red'}>{c.passed ? 'Passed' : 'Failed'}</Badge></td>
                <td className="px-4 py-3"><button onClick={() => setDetail(c)} className="text-green-600 hover:text-green-800 text-sm">View</button></td>
              </tr>)}
              {checks.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">No DUR checks</td></tr>}
            </tbody>
          </table>
        </div></Card>
      </Section>
      <Modal open={modal} onClose={() => setModal(false)} title="Run DUR Check">
        <form onSubmit={submit} className="space-y-3">
          <Field label="Prescription"><Select value={form.prescriptionId} onChange={e => setForm({...form, prescriptionId: e.target.value})} required><option value="">Select</option>{prescriptions.map(rx => <option key={rx.id} value={rx.id}>{rx.number || `RX-${rx.id?.slice(0,6)}`} - {rx.patientName}</option>)}</Select></Field>
          <Field label="Check Type"><Select value={form.checkType} onChange={e => setForm({...form, checkType: e.target.value})}>{['automated','pharmacist_review'].map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}</Select></Field>
          <div className="flex justify-end gap-3"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit">Run DUR</Button></div>
        </form>
      </Modal>
      <Modal open={!!detail} onClose={() => setDetail(null)} title={`DUR Check - ${detail?.prescriptionNumber || ''}`} wide>
        {detail && (<div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div><span className="text-gray-500">Customer:</span> <span className="ml-2">{detail.customerName}</span></div>
            <div><span className="text-gray-500">Check Type:</span> <span className="ml-2 capitalize">{detail.checkType?.replace(/_/g, ' ')}</span></div>
            <div><span className="text-gray-500">Date:</span> <span className="ml-2">{detail.date}</span></div>
            <div><span className="text-gray-500">Result:</span> <span className="ml-2"><Badge color={detail.passed ? 'green' : 'red'}>{detail.passed ? 'Passed' : 'Failed'}</Badge></span></div>
          </div>
          {detail.findings?.length > 0 && (<div>
            <h4 className="font-medium mt-4 mb-2">Findings</h4>
            <ul className="space-y-1">{detail.findings.map((f, i) => <li key={i} className="p-2 bg-red-50 border border-red-200 rounded text-red-800">{f}</li>)}</ul>
          </div>)}
          {!detail.passed && (<div className="flex gap-3 pt-2">
            <Button onClick={() => { const reason = prompt('Override reason:'); if (reason) override(detail.id, reason); }} variant="warning">Override with Reason</Button>
          </div>)}
          <Button onClick={() => setDetail(null)} variant="secondary">Close</Button>
        </div>)}
      </Modal>
    </div>
  );
}

// ── Tab: 12. Reports ───────────────────────────────────────

function Reports() {
  const [report, setReport] = useState('inventory');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [stats, setStats] = useState(null);

  const run = async () => {
    try { const r = await api(`/pharma/reports/${report}?from=${dateFrom}&to=${dateTo}`); setStats(r); } catch(e) { console.error(e); setStats(null); }
  };
  useEffect(() => { run(); }, [report]);

  const exportCsv = () => {
    if (!stats?.data) return;
    const headers = Object.keys(stats.data[0] || {});
    const csv = [headers.join(','), ...stats.data.map(r => headers.map(h => JSON.stringify(r[h] || '')).join(','))].join('\n');
    const blob = new Blob([csv], { type:'text/csv' });
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = `${report}_report.csv`; a.click();
  };

  const reportCards = [
    { id: 'inventory', label: 'Inventory', icon: '📦', desc: 'Stock levels, expiry, batch status' },
    { id: 'prescriptions', label: 'Prescriptions', icon: '📋', desc: 'Volume, status breakdown, trends' },
    { id: 'adherence', label: 'Adherence', icon: '📊', desc: 'Patient compliance metrics' },
    { id: 'adverse-events', label: 'Adverse Events', icon: '🚨', desc: 'Event summary by type and severity' },
    { id: 'controlled-substances', label: 'Controlled Substances', icon: '🧪', desc: 'Transaction log and balance summary' },
    { id: 'cold-chain', label: 'Cold Chain', icon: '🌡️', desc: 'Temperature compliance and alerts' },
  ];

  return (
    <div>
      <Section title="Reports" description="Generate and export pharmaceutical reports">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {reportCards.map(r => (
            <button key={r.id} onClick={() => setReport(r.id)} className={`p-4 rounded-lg border-2 text-left transition-colors ${report === r.id ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-green-300'}`}>
              <div className="text-2xl mb-1">{r.icon}</div>
              <div className="font-medium">{r.label}</div>
              <div className="text-xs text-gray-500 mt-1">{r.desc}</div>
            </button>
          ))}
        </div>
        <div className="flex gap-3 mb-4">
          <Input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
          <Input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To" />
          <Button onClick={run} variant="secondary">Generate</Button>
          {stats?.data?.length > 0 && <Button onClick={exportCsv} variant="secondary">Export CSV</Button>}
        </div>
        {stats && (<Card>
          <CardHeader title={`${report.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} Report`} subtitle={stats.summary} />
          {stats.data?.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead><tr className="border-b bg-gray-50">
                  {Object.keys(stats.data[0]).map(h => <th key={h} className="px-4 py-2 text-left font-medium text-gray-600 capitalize">{h}</th>)}
                </tr></thead>
                <tbody>{stats.data.map((r, i) => <tr key={i} className="border-b">{Object.values(r).map((v, j) => <td key={j} className="px-4 py-2">{String(v)}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
          {stats.summaryStats && (<div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
            {Object.entries(stats.summaryStats).map(([k, v]) => <div key={k}><p className="text-sm text-gray-500 capitalize">{k}</p><p className="text-xl font-bold">{v}</p></div>)}
          </div>)}
        </Card>)}
      </Section>
    </div>
  );
}

// ── Main PharmaDomain Component ────────────────────────────

const tabs = [
  { id: 'drug-catalog', label: 'Drug Catalog', icon: '💊', component: DrugCatalog },
  { id: 'batches', label: 'Batches & Inventory', icon: '📦', component: BatchesInventory },
  { id: 'prescriptions', label: 'Prescriptions', icon: '📋', component: Prescriptions },
  { id: 'interactions', label: 'Interactions Checker', icon: '⚠️', component: InteractionsChecker },
  { id: 'adherence', label: 'Adherence Tracking', icon: '📊', component: AdherenceTracking },
  { id: 'adverse-events', label: 'Adverse Events', icon: '🚨', component: AdverseEvents },
  { id: 'recalls', label: 'Recalls', icon: '📢', component: Recalls },
  { id: 'cold-chain', label: 'Cold Chain', icon: '🌡️', component: ColdChain },
  { id: 'controlled-substances', label: 'Controlled Substances', icon: '🧪', component: ControlledSubstances },
  { id: 'vaccinations', label: 'Vaccinations', icon: '💉', component: Vaccinations },
  { id: 'dur-checks', label: 'DUR Checks', icon: '🔬', component: DURChecks },
  { id: 'reports', label: 'Reports', icon: '📈', component: Reports },
];

export default function PharmaDomain() {
  const [activeTab, setActiveTab] = useState(tabs[0].id);
  const ActiveComponent = tabs.find(t => t.id === activeTab)?.component;

  return (
    <div className="flex h-screen bg-gray-50">
      <aside className="w-72 bg-gray-900 text-white flex flex-col flex-shrink-0">
        <div className="px-6 py-5 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="text-3xl">💊</div>
            <div>
              <h1 className="text-lg font-bold">Pharma Domain</h1>
              <p className="text-xs text-gray-400">Medical Management</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`w-full text-left px-4 py-2.5 mx-2 rounded-lg mb-0.5 flex items-center gap-3 transition-colors text-sm ${activeTab === tab.id ? 'bg-green-600 text-white font-medium' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}>
              <span className="text-base">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
        <div className="px-4 py-3 border-t border-gray-800">
          <p className="text-xs text-gray-500">BookMe Pharma v1.0</p>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">
        {ActiveComponent && <ActiveComponent />}
      </main>
    </div>
  );
}
