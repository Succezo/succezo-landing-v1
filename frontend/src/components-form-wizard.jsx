/**
 * Form Wizard Builder — Admin UI
 * Multi-step forms, chat wizard mode, field builder, submission tracking
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function FormWizardBuilder({ adminId }) {
  const [forms, setForms] = useState([]);
  const [showForm, setShowForm] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [fields, setFields] = useState([]);
  const [steps, setSteps] = useState([{ id: 'step1', title: 'Step 1', fields: [] }]);
  const [preview, setPreview] = useState(null);
  const [tab, setTab] = useState('all');

  const fieldTypes = [
    { value: 'text', label: 'Text Input', icon: 'T' },
    { value: 'email', label: 'Email', icon: '@' },
    { value: 'phone', label: 'Phone', icon: '📞' },
    { value: 'textarea', label: 'Long Text', icon: '¶' },
    { value: 'select', label: 'Dropdown', icon: '▼' },
    { value: 'radio', label: 'Multiple Choice', icon: '◉' },
    { value: 'checkbox', label: 'Checkboxes', icon: '☑' },
    { value: 'number', label: 'Number', icon: '#' },
    { value: 'date', label: 'Date', icon: '📅' },
    { value: 'time', label: 'Time', icon: '🕐' },
    { value: 'rating', label: 'Star Rating', icon: '⭐' },
    { value: 'file', label: 'File Upload', icon: '📎' },
    { value: 'address', label: 'Address', icon: '📍' }
  ];

  useEffect(() => { loadForms(); }, []);

  function loadForms() {
    api.get('/form-wizards').then(r => setForms(r.data)).catch(() => {});
  }

  function loadForm(id) {
    api.get(`/form-wizards/${id}`).then(r => {
      setShowForm(r.data);
      setFields(r.data.fields || []);
      setSteps(r.data.steps_json || [{ id: 'step1', title: 'Step 1', fields: [] }]);
      setPreview(null);
    }).catch(() => {});
  }

  function createForm(data) {
    const modes = ['form', 'wizard', 'chat', 'inline'];
    return api.post('/form-wizards', { ...data, mode: modes[data.mode] || 'form', steps_json: steps, style_json: { primary_color: '#3B82F6' } });
  }

  function updateForm(id, data) {
    return api.put(`/form-wizards/${id}`, { ...data, steps_json: steps, style_json: showForm.style_json });
  }

  function addField(type) {
    const field = {
      id: `field_${Date.now()}`,
      type,
      label: fieldTypes.find(f => f.value === type)?.label || type,
      placeholder: '',
      required: false,
      width: 'full',
      sort_order: fields.length
    };
    setFields([...fields, field]);
  }

  function updateField(id, updates) {
    setFields(fields.map(f => f.id === id ? { ...f, ...updates } : f));
  }

  function removeField(id) {
    setFields(fields.filter(f => f.id !== id));
  }

  function addStep() {
    setSteps([...steps, { id: `step${steps.length + 1}`, title: `Step ${steps.length + 1}`, fields: [] }]);
  }

  function updateStepTitle(index, title) {
    setSteps(steps.map((s, i) => i === index ? { ...s, title } : s));
  }

  function moveField(fieldId, direction) {
    const idx = fields.findIndex(f => f.id === fieldId);
    if (idx < 0) return;
    const newFields = [...fields];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= newFields.length) return;
    [newFields[idx], newFields[swapIdx]] = [newFields[swapIdx], newFields[idx]];
    newFields.forEach((f, i) => f.sort_order = i);
    setFields(newFields);
  }

  function getFilteredForms() {
    if (tab === 'all') return forms;
    return forms.filter(f => f.mode === tab);
  }

  function renderPreview() {
    setPreview({ fields: JSON.parse(showForm.fields_json || '[]') || fields });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Form Builder</h2>
          <p className="text-sm text-gray-500 mt-1">Create multi-step forms, chat wizards, and inline forms</p>
        </div>
        <button onClick={() => { setShowCreate(true); setFields([]); setSteps([{ id: 'step1', title: 'Step 1', fields: [] }]); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">+ New Form</button>
      </div>

      {/* Mode tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {['all', 'form', 'wizard', 'chat', 'inline'].map(m => (
          <button key={m} onClick={() => setTab(m)} className={`px-3 py-1.5 rounded-md text-sm capitalize transition ${tab === m ? 'bg-white shadow text-blue-600 font-medium' : 'text-gray-600 hover:text-gray-900'}`}>{m === 'all' ? 'All Forms' : m + 's'}</button>
        ))}
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold mb-4">Create New Form</h3>
          <FormCreate onCreate={(data) => { createForm(data).then(() => { setShowCreate(false); loadForms(); }); }} onCancel={() => setShowCreate(false)} />
        </div>
      )}

      {!showForm ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {getFilteredForms().map(form => (
            <div key={form.id} onClick={() => loadForm(form.id)} className="bg-white rounded-xl border border-gray-200 p-5 cursor-pointer hover:shadow-md transition group">
              <div className="flex items-center justify-between mb-3">
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-700">{form.mode}</span>
                <span className={`px-2 py-0.5 rounded text-xs ${form.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{form.is_active ? 'Active' : 'Draft'}</span>
              </div>
              <h3 className="font-semibold text-gray-900 group-hover:text-blue-600">{form.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{form.description || 'No description'}</p>
              <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
                <span>{form.is_multi_step ? `📋 ${form.steps_json?.length || 0} steps` : '📝 Single step'}</span>
                <span>{fields.filter(f => f.form_id === form.id).length || form.fields?.length || 0} fields</span>
              </div>
            </div>
          ))}
          {getFilteredForms().length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-400">
              <div className="text-4xl mb-2">📋</div>
              <p>No forms found. Create your first form to get started.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Builder panel */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-lg">{showForm.title}</h3>
                <div className="flex gap-2">
                  <button onClick={renderPreview} className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">👁 Preview</button>
                  <button onClick={() => updateForm(showForm.id, { ...showForm, is_active: !showForm.is_active })} className={`px-3 py-1.5 rounded-lg text-sm ${showForm.is_active ? 'border border-yellow-300 text-yellow-700 hover:bg-yellow-50' : 'bg-green-600 text-white hover:bg-green-700'}`}>{showForm.is_active ? '⏸ Pause' : '▶ Activate'}</button>
                  <button onClick={() => { setShowForm(null); loadForms(); }} className="text-gray-400 hover:text-gray-600">✕</button>
                </div>
              </div>

              <input className="w-full text-lg font-medium border-0 border-b border-gray-200 pb-2 mb-4 focus:ring-0" value={showForm.title} onChange={e => setShowForm({ ...showForm, title: e.target.value })} />
              <textarea className="w-full text-sm text-gray-600 border border-gray-200 rounded-lg p-3" rows="2" value={showForm.description || ''} onChange={e => setShowForm({ ...showForm, description: e.target.value })} placeholder="Form description..." />

              {/* Step tabs */}
              {showForm.is_multi_step && (
                <div className="mt-6">
                  <div className="flex items-center gap-2 mb-4">
                    {steps.map((step, i) => (
                      <div key={step.id} className="flex items-center gap-2">
                        <input className="text-sm font-medium border border-gray-200 rounded px-2 py-1 w-32" value={step.title} onChange={e => updateStepTitle(i, e.target.value)} />
                        <span className="text-xs text-gray-400">Step {i + 1}</span>
                        {steps.length > 1 && <button onClick={() => setSteps(steps.filter((_, j) => j !== i))} className="text-red-400 text-xs">✕</button>}
                      </div>
                    ))}
                    <button onClick={addStep} className="text-blue-600 text-sm hover:underline">+ Add Step</button>
                  </div>
                </div>
              )}

              {/* Field palette */}
              <div className="mt-4">
                <h4 className="text-sm font-medium text-gray-700 mb-2">Add Fields</h4>
                <div className="flex flex-wrap gap-2">
                  {fieldTypes.map(ft => (
                    <button key={ft.value} onClick={() => addField(ft.value)} className="flex items-center gap-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition" title={ft.label}>{ft.icon} {ft.label}</button>
                  ))}
                </div>
              </div>

              {/* Field list */}
              <div className="mt-6 space-y-3">
                {fields.map((field, i) => (
                  <div key={field.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-xs text-gray-500 block mb-1">Label</label>
                          <input className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={field.label} onChange={e => updateField(field.id, { label: e.target.value })} />
                        </div>
                        <div>
                          <label className="text-xs text-gray-500 block mb-1">Placeholder</label>
                          <input className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={field.placeholder || ''} onChange={e => updateField(field.id, { placeholder: e.target.value })} />
                        </div>
                        {(field.type === 'select' || field.type === 'radio' || field.type === 'checkbox') && (
                          <div className="col-span-2">
                            <label className="text-xs text-gray-500 block mb-1">Options (one per line)</label>
                            <textarea className="w-full text-sm border border-gray-200 rounded px-2 py-1" rows="2" value={(field.options_json || []).join('\n')} onChange={e => updateField(field.id, { options_json: e.target.value.split('\n').filter(Boolean) })} />
                          </div>
                        )}
                        <div className="col-span-2 flex items-center gap-4">
                          <label className="flex items-center gap-1.5 text-sm text-gray-600"><input type="checkbox" checked={field.required} onChange={e => updateField(field.id, { required: e.target.checked })} /> Required</label>
                          <label className="flex items-center gap-1.5 text-sm text-gray-600"><input type="checkbox" checked={field.hidden} onChange={e => updateField(field.id, { hidden: e.target.checked })} /> Hidden</label>
                          <select className="text-sm border border-gray-200 rounded px-2 py-1" value={field.width} onChange={e => updateField(field.id, { width: e.target.value })}><option value="full">Full Width</option><option value="half">Half Width</option></select>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1">
                        <button onClick={() => moveField(field.id, 'up')} className="text-gray-400 hover:text-gray-600 text-xs p-1">↑</button>
                        <button onClick={() => moveField(field.id, 'down')} className="text-gray-400 hover:text-gray-600 text-xs p-1">↓</button>
                        <button onClick={() => removeField(field.id)} className="text-red-400 hover:text-red-600 text-xs p-1">🗑</button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h4 className="font-medium text-sm mb-3">Form Settings</h4>
              <div className="space-y-3">
                <div><label className="text-xs text-gray-500 block mb-1">Welcome Message</label><textarea className="w-full text-sm border border-gray-200 rounded p-2" rows="2" value={showForm.welcome_message || ''} onChange={e => setShowForm({ ...showForm, welcome_message: e.target.value })} /></div>
                <div><label className="text-xs text-gray-500 block mb-1">Thank You Message</label><textarea className="w-full text-sm border border-gray-200 rounded p-2" rows="2" value={showForm.thank_you_message || ''} onChange={e => setShowForm({ ...showForm, thank_you_message: e.target.value })} /></div>
                <div><label className="text-xs text-gray-500 block mb-1">Redirect URL After Submit</label><input className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={showForm.redirect_url || ''} onChange={e => setShowForm({ ...showForm, redirect_url: e.target.value })} /></div>
                <div><label className="text-xs text-gray-500 block mb-1">Webhook URL</label><input className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={showForm.webhook_url || ''} onChange={e => setShowForm({ ...showForm, webhook_url: e.target.value })} /></div>
                <div><label className="text-xs text-gray-500 block mb-1">Notification Email</label><input type="email" className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={showForm.email_notify || ''} onChange={e => setShowForm({ ...showForm, email_notify: e.target.value })} /></div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showForm.auto_respond} onChange={e => setShowForm({ ...showForm, auto_respond: e.target.checked })} /> Send auto-response</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showForm.progress_bar} onChange={e => setShowForm({ ...showForm, progress_bar: e.target.checked })} /> Show progress bar</label>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showForm.captcha_enabled} onChange={e => setShowForm({ ...showForm, captcha_enabled: e.target.checked })} /> Enable captcha</label>
              </div>
              <button onClick={() => { updateForm(showForm.id, showForm); }} className="w-full mt-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save Changes</button>
            </div>

            {/* Embed code */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h4 className="font-medium text-sm mb-2">Embed Code</h4>
              <code className="block bg-gray-900 text-green-400 text-xs p-3 rounded-lg break-all">{`<div data-form-id="${showForm.id}"></div>\n<script src="${window.location.origin}/embed/forms.js" async></script>`}</code>
              <button onClick={() => navigator.clipboard.writeText(`<div data-form-id="${showForm.id}"></div>\n<script src="${window.location.origin}/embed/forms.js" async></script>`)} className="mt-2 text-xs text-blue-600 hover:underline">Copy embed code</button>
            </div>

            {/* Submissions */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h4 className="font-medium text-sm mb-2">Recent Submissions</h4>
              {showForm.id && <SubmissionsList formId={showForm.id} />}
            </div>
          </div>
        </div>
      )}

      {preview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200"><h3 className="font-semibold">Form Preview</h3><button onClick={() => setPreview(null)} className="text-gray-400 hover:text-gray-600">✕</button></div>
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">{showForm.title}</h2>
              <p className="text-gray-600 mb-4">{showForm.welcome_message}</p>
              {preview.fields.map(f => (
                <div key={f.id} className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">{f.label} {f.required && <span className="text-red-500">*</span>}</label>
                  {f.type === 'textarea' ? <textarea className="w-full border border-gray-300 rounded-lg p-3 text-sm" placeholder={f.placeholder} disabled /> : f.type === 'select' ? <select className="w-full border border-gray-300 rounded-lg p-3 text-sm" disabled><option>Select...</option></select> : <input type={f.type} className="w-full border border-gray-300 rounded-lg p-3 text-sm" placeholder={f.placeholder} disabled />}
                </div>
              ))}
              <button className="w-full py-3 bg-blue-600 text-white rounded-lg font-medium">{showForm.submit_text}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FormCreate({ onCreate, onCancel }) {
  const [form, setForm] = useState({ title: '', description: '', mode: 'wizard', is_multi_step: true });
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div><label className="text-xs text-gray-500 block mb-1">Form Title</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Mode</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.mode} onChange={e => setForm({ ...form, mode: e.target.value })}><option value="form">Classic Form</option><option value="wizard">Multi-Step Wizard</option><option value="chat">Chat Wizard</option><option value="inline">Inline</option></select></div>
      </div>
      <textarea className="w-full text-sm border border-gray-200 rounded-lg p-3" rows="2" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description..." />
      <label className="flex items-center gap-2 text-sm text-gray-600"><input type="checkbox" checked={form.is_multi_step} onChange={e => setForm({ ...form, is_multi_step: e.target.checked })} /> Multi-step wizard</label>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50">Cancel</button>
        <button onClick={() => { if (!form.title.trim()) return; onCreate(form); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create Form</button>
      </div>
    </div>
  );
}

function SubmissionsList({ formId }) {
  const [submissions, setSubmissions] = useState([]);
  useEffect(() => { api.get(`/form-wizards/${formId}/submissions?limit=10`).then(r => setSubmissions(r.data.submissions || [])).catch(() => {}); }, [formId]);
  return (
    <div className="space-y-2 max-h-64 overflow-auto">
      {submissions.map(s => (
        <div key={s.id} className="text-xs border border-gray-100 rounded p-2">
          <div className="flex items-center justify-between"><span className="font-medium">{new Date(s.created_at).toLocaleDateString()}</span><span className={`px-1.5 py-0.5 rounded ${s.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{s.status}</span></div>
          <pre className="text-gray-500 mt-1 truncate">{JSON.stringify(s.data_json)}</pre>
        </div>
      ))}
      {submissions.length === 0 && <p className="text-xs text-gray-400 text-center py-4">No submissions yet</p>}
    </div>
  );
}

export default FormWizardBuilder;
