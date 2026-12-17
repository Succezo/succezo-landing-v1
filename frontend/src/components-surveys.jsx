/**
 * Survey & Feedback Builder — Admin UI
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function SurveyManagement({ adminId }) {
  const [surveys, setSurveys] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [tab, setTab] = useState('surveys');
  const [selectedSurvey, setSelectedSurvey] = useState(null);

  const surveyTypes = [
    { value: 'survey', label: 'Survey', icon: '📋' },
    { value: 'poll', label: 'Poll', icon: '📊' },
    { value: 'feedback', label: 'Feedback', icon: '💬' },
    { value: 'nps', label: 'NPS', icon: '⭐' }
  ];

  const questionTypes = [
    { value: 'text', label: 'Short Text' },
    { value: 'textarea', label: 'Long Text' },
    { value: 'radio', label: 'Multiple Choice' },
    { value: 'checkbox', label: 'Checkboxes' },
    { value: 'select', label: 'Dropdown' },
    { value: 'rating', label: 'Star Rating (1-5)' },
    { value: 'nps', label: 'NPS (0-10)' },
    { value: 'number', label: 'Number' }
  ];

  useEffect(() => { loadSurveys(); }, []);

  function loadSurveys() {
    api.get('/surveys').then(r => setSurveys(r.data || [])).catch(() => {});
  }

  function loadFeedback() {
    api.get('/feedback').then(r => setFeedback(r.data.feedback || [])).catch(() => {});
  }

  useEffect(() => { if (tab === 'feedback') loadFeedback(); }, [tab]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Surveys & Feedback</h2>
          <p className="text-sm text-gray-500 mt-1">Create surveys, polls, and manage customer feedback</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ New Survey</button>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit">
        {[['surveys', 'Surveys'], ['feedback', 'Feedback', '💬'], ['analytics', 'Analytics']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`px-3 py-1.5 rounded-md text-sm transition ${tab === key ? 'bg-white shadow text-blue-600 font-medium' : 'text-gray-600 hover:text-gray-900'}`}>{label}</button>
        ))}
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold mb-4">Create Survey</h3>
          <SurveyForm onCreate={(id) => { setShowCreate(false); loadSurveys(); }} onCancel={() => setShowCreate(false)} types={surveyTypes} />
        </div>
      )}

      {selectedSurvey && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="font-semibold text-lg">{selectedSurvey.title}</h3>
              <button onClick={() => setSelectedSurvey(null)} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="p-6">
              <SurveyDetail survey={selectedSurvey} />
            </div>
          </div>
        </div>
      )}

      {tab === 'surveys' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {surveys.map(s => (
            <div key={s.id} onClick={() => setSelectedSurvey(s)} className="bg-white rounded-xl border border-gray-200 p-5 cursor-pointer hover:shadow-md transition">
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{surveyTypes.find(t => t.value === s.type)?.icon || '📋'}</span>
                <span className={`px-2 py-0.5 rounded text-xs ${s.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{s.is_active ? 'Active' : 'Draft'}</span>
              </div>
              <h3 className="font-semibold text-gray-900">{s.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{s.description || 'No description'}</p>
              <p className="text-xs text-gray-400 mt-2 capitalize">Type: {s.type} · {s.is_anonymous ? 'Anonymous' : 'Attributed'}</p>
            </div>
          ))}
          {surveys.length === 0 && <div className="col-span-full text-center py-12 text-gray-400"><div className="text-4xl mb-2">📋</div><p>No surveys yet. Create your first survey.</p></div>}
        </div>
      )}

      {tab === 'feedback' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50 text-left text-gray-500"><th className="p-3">Rating</th><th className="p-3">Category</th><th className="p-3">Message</th><th className="p-3">Status</th><th className="p-3">Priority</th><th className="p-3">Date</th></tr></thead>
            <tbody>
              {feedback.map(f => (
                <tr key={f.id} className="border-t border-gray-100">
                  <td className="p-3">{f.rating ? `⭐ ${f.rating}/5` : f.nps_score ? `${f.nps_score}/10` : '-'}</td>
                  <td className="p-3 capitalize">{f.category}</td>
                  <td className="p-3 max-w-xs truncate">{f.message}</td>
                  <td className="p-3"><span className={`px-2 py-0.5 rounded text-xs capitalize ${f.status === 'resolved' ? 'bg-green-100 text-green-700' : f.status === 'new' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>{f.status}</span></td>
                  <td className="p-3 capitalize">{f.priority}</td>
                  <td className="p-3 text-xs text-gray-500">{new Date(f.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {feedback.length === 0 && <p className="text-sm text-gray-400 text-center py-8">No feedback entries yet</p>}
        </div>
      )}

      {tab === 'analytics' && <SurveyAnalytics adminId={adminId} />}
    </div>
  );
}

function SurveyForm({ onCreate, onCancel, types }) {
  const [form, setForm] = useState({ title: '', description: '', type: 'survey', is_anonymous: false, allow_multiple: false });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Title</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Type</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{types.map(t => <option key={t.value} value={t.value}>{t.icon} {t.label}</option>)}</select></div>
      </div>
      <textarea className="w-full text-sm border border-gray-200 rounded-lg p-3" rows="2" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Description..." />
      <div className="flex gap-4">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_anonymous} onChange={e => setForm({ ...form, is_anonymous: e.target.checked })} /> Anonymous</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.allow_multiple} onChange={e => setForm({ ...form, allow_multiple: e.target.checked })} /> Allow multiple responses</label>
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.title.trim()) return; api.post('/surveys', form).then(r => onCreate(r.data.id)); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create Survey</button>
      </div>
    </div>
  );
}

function SurveyDetail({ survey }) {
  const [questions, setQuestions] = useState([]);
  const [responses, setResponses] = useState([]);
  const [showAddQ, setShowAddQ] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const questionTypes = [
    { value: 'text', label: 'Short Text' },
    { value: 'textarea', label: 'Long Text' },
    { value: 'radio', label: 'Multiple Choice' },
    { value: 'rating', label: 'Star Rating' },
    { value: 'nps', label: 'NPS' },
    { value: 'select', label: 'Dropdown' }
  ];

  useEffect(() => { loadData(); }, []);

  function loadData() {
    api.get(`/surveys/${survey.id}`).then(r => {
      setQuestions(r.data.questions || []);
      setAnalytics(r.data);
    }).catch(() => {});
    api.get(`/surveys/${survey.id}/responses`).then(r => setResponses(r.data.responses || [])).catch(() => {});
  }

  function addQuestion(data) {
    api.post(`/surveys/${survey.id}/questions`, data).then(() => loadData()).catch(() => {});
  }

  return (
    <div className="space-y-6">
      <div className="flex gap-4 text-sm">
        <div className="bg-blue-50 rounded-lg px-4 py-2"><span className="font-bold text-blue-600">{analytics?.responseCount || 0}</span> <span className="text-gray-600">responses</span></div>
        <div className="bg-green-50 rounded-lg px-4 py-2"><span className="font-bold text-green-600">{analytics?.completion_rate || 0}%</span> <span className="text-gray-600">completion</span></div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="font-medium">Questions ({questions.length})</h4>
          <button onClick={() => setShowAddQ(true)} className="text-sm text-blue-600 hover:underline">+ Add Question</button>
        </div>
        {showAddQ && (
          <QuestionForm onAdd={(data) => { addQuestion(data); setShowAddQ(false); }} onCancel={() => setShowAddQ(false)} types={questionTypes} />
        )}
        <div className="space-y-2">
          {questions.map((q, i) => (
            <div key={q.id} className="border border-gray-200 rounded-lg p-3 flex items-center justify-between">
              <div><span className="text-xs text-gray-400 mr-2">Q{i + 1}</span><span className="text-sm font-medium">{q.label}</span><span className="text-xs text-gray-500 ml-2 capitalize">({q.type}{q.required ? ' · required' : ''})</span></div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-medium mb-3">Responses ({responses.length})</h4>
        <div className="space-y-2 max-h-64 overflow-auto">
          {responses.map(r => (
            <div key={r.id} className="border border-gray-100 rounded p-2">
              <pre className="text-xs text-gray-600">{JSON.stringify(r.data_json, null, 2)}</pre>
              <span className="text-xs text-gray-400">{new Date(r.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function QuestionForm({ onAdd, onCancel, types }) {
  const [form, setForm] = useState({ type: 'text', label: '', required: false, options_json: [] });
  return (
    <div className="space-y-3 border border-gray-200 rounded-lg p-4">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Type</label><select className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{types.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Question</label><input className="w-full text-sm border border-gray-200 rounded px-2 py-1" value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} /></div>
      </div>
      {(form.type === 'radio' || form.type === 'select') && (
        <div><label className="text-xs text-gray-500 block mb-1">Options (one per line)</label><textarea className="w-full text-sm border border-gray-200 rounded p-2" rows="2" value={form.options_json.join('\n')} onChange={e => setForm({ ...form, options_json: e.target.value.split('\n').filter(Boolean) })} /></div>
      )}
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.required} onChange={e => setForm({ ...form, required: e.target.checked })} /> Required</label>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.label.trim()) return; onAdd(form); }} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm">Add</button>
      </div>
    </div>
  );
}

function SurveyAnalytics({ adminId }) {
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/feedback/analytics').then(r => setData(r.data)).catch(() => {}); }, []);
  if (!data) return <div className="text-center py-12 text-gray-400">Loading analytics...</div>;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold">{data.total}</div><div className="text-xs text-gray-500">Total Feedback</div></div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-blue-600">{data.recent}</div><div className="text-xs text-gray-500">Last 30 Days</div></div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-yellow-600">{data.avgRating?.toFixed(1) || '-'}</div><div className="text-xs text-gray-500">Avg Rating</div></div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 text-center"><div className="text-2xl font-bold text-green-600">{Math.round((data.byStatus?.find(s => s.status === 'resolved')?.count || 0) / (data.total || 1) * 100)}%</div><div className="text-xs text-gray-500">Resolution Rate</div></div>
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h4 className="font-medium mb-3">By Category</h4>
          {data.byCategory?.map(c => (
            <div key={c.category} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <span className="text-sm capitalize">{c.category}</span>
              <span className="font-medium">{c.count}</span>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h4 className="font-medium mb-3">By Status</h4>
          {data.byStatus?.map(s => (
            <div key={s.status} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
              <span className="text-sm capitalize">{s.status}</span>
              <span className="font-medium">{s.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SurveyManagement;
