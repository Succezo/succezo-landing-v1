/**
 * A/B Testing Engine — Landing page variant testing, conversion tracking
 */
import { useState, useEffect } from 'react';
import { api } from '../../utils/api-client';

export function ABTestingPanel({ adminId }) {
  const [tests, setTests] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [selectedTest, setSelectedTest] = useState(null);

  useEffect(() => { loadTests(); }, []);

  function loadTests() {
    api.get('/ab-tests').then(r => setTests(r.data || [])).catch(() => {});
  }

  const statusBadge = { draft: 'bg-gray-100 text-gray-700', running: 'bg-green-100 text-green-700', paused: 'bg-yellow-100 text-yellow-700', completed: 'bg-blue-100 text-blue-700' };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">A/B Testing</h2>
          <p className="text-sm text-gray-500 mt-1">Test landing page variants and optimize conversions</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">+ New A/B Test</button>
      </div>

      {showCreate && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold mb-4">Create A/B Test</h3>
          <CreateTestForm onCreate={(id) => { setShowCreate(false); loadTests(); }} onCancel={() => setShowCreate(false)} />
        </div>
      )}

      {selectedTest && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[85vh] overflow-auto">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="font-semibold text-lg">{selectedTest.name}</h3>
              <div className="flex gap-2">
                {selectedTest.status === 'draft' && <button onClick={() => { api.put(`/ab-tests/${selectedTest.id}`, { ...selectedTest, status: 'running' }).then(() => loadTests()); }} className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-sm">▶ Start Test</button>}
                {selectedTest.status === 'running' && <button onClick={() => { api.put(`/ab-tests/${selectedTest.id}`, { ...selectedTest, status: 'paused' }).then(() => loadTests()); }} className="px-3 py-1.5 bg-yellow-600 text-white rounded-lg text-sm">⏸ Pause</button>}
                {selectedTest.status === 'running' && <button onClick={() => { api.put(`/ab-tests/${selectedTest.id}`, { ...selectedTest, status: 'completed' }).then(() => loadTests()); }} className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm">Complete</button>}
                <button onClick={() => { setSelectedTest(null); loadTests(); }} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>
            </div>
            <TestDetail test={selectedTest} onRefresh={() => { api.get(`/ab-tests/${selectedTest.id}`).then(r => setSelectedTest(r.data)); }} />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {tests.map(test => (
          <div key={test.id} onClick={() => { api.get(`/ab-tests/${test.id}`).then(r => setSelectedTest(r.data)).catch(() => {}); }} className="bg-white rounded-xl border border-gray-200 p-5 cursor-pointer hover:shadow-md transition">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">{test.name}</h3>
              <span className={`px-2 py-0.5 rounded text-xs ${statusBadge[test.status] || 'bg-gray-100'}`}>{test.status}</span>
            </div>
            <p className="text-sm text-gray-500">{test.page_id ? `Page: ${test.page_id.slice(0, 8)}` : 'No page assigned'}</p>
            <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
              <span className="capitalize">Goal: {test.goal_metric?.replace(/_/g, ' ')}</span>
              <span>Min: {test.min_sample_size} samples</span>
            </div>
          </div>
        ))}
      </div>
      {tests.length === 0 && <div className="text-center py-12 text-gray-400"><div className="text-4xl mb-2">🧪</div><p>No A/B tests yet. Create one to start testing.</p></div>}
    </div>
  );
}

function CreateTestForm({ onCreate, onCancel }) {
  const [form, setForm] = useState({ name: '', goal_metric: 'booking', min_sample_size: 100, confidence_level: 0.95 });
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="text-xs text-gray-500 block mb-1">Test Name</label><input className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Goal Metric</label><select className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.goal_metric} onChange={e => setForm({ ...form, goal_metric: e.target.value })}><option value="booking">Booking</option><option value="form_submit">Form Submit</option><option value="purchase">Purchase</option><option value="page_view">Page View</option></select></div>
        <div><label className="text-xs text-gray-500 block mb-1">Min Sample Size</label><input type="number" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.min_sample_size} onChange={e => setForm({ ...form, min_sample_size: parseInt(e.target.value) })} /></div>
        <div><label className="text-xs text-gray-500 block mb-1">Confidence Level</label><input type="number" step="0.01" className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2" value={form.confidence_level} onChange={e => setForm({ ...form, confidence_level: parseFloat(e.target.value) })} /></div>
      </div>
      <div className="flex gap-2 justify-end">
        <button onClick={onCancel} className="px-4 py-2 text-sm border border-gray-300 rounded-lg">Cancel</button>
        <button onClick={() => { if (!form.name.trim()) return; api.post('/ab-tests', form).then(r => onCreate(r.data.id)); }} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Create Test</button>
      </div>
    </div>
  );
}

function TestDetail({ test, onRefresh }) {
  const [variants, setVariants] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => { loadData(); }, []);

  function loadData() {
    api.get(`/ab-tests/${test.id}/analytics`).then(r => {
      setVariants(r.data.variants || []);
      setStats(r.data.totals);
    }).catch(() => {});
  }

  return (
    <div className="p-6 space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-xl p-4 text-center"><div className="text-2xl font-bold text-blue-600">{stats?.visitors || 0}</div><div className="text-xs text-gray-600">Total Visitors</div></div>
        <div className="bg-green-50 rounded-xl p-4 text-center"><div className="text-2xl font-bold text-green-600">{stats?.conversions || 0}</div><div className="text-xs text-gray-600">Conversions</div></div>
        <div className="bg-purple-50 rounded-xl p-4 text-center"><div className="text-2xl font-bold text-purple-600">{stats?.overall_rate || 0}%</div><div className="text-xs text-gray-600">Conversion Rate</div></div>
      </div>

      <div>
        <h4 className="font-medium mb-3">Variants</h4>
        <div className="grid grid-cols-2 gap-4">
          {variants.map(v => (
            <div key={v.variant} className={`rounded-xl border p-5 ${v.is_control ? 'border-blue-300 bg-blue-50' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between mb-3">
                <h5 className="font-semibold">Variant {v.variant} {v.is_control && <span className="text-xs bg-blue-200 text-blue-700 px-1.5 py-0.5 rounded ml-1">Control</span>}</h5>
                {v.is_winner && <span className="text-xs bg-green-200 text-green-700 px-1.5 py-0.5 rounded">🏆 Winner</span>}
              </div>
              <div className="text-sm space-y-1">
                <p>Visitors: <strong>{v.visitors}</strong></p>
                <p>Conversions: <strong>{v.conversions}</strong></p>
                <p>Rate: <strong>{v.conversion_rate_pct}%</strong></p>
              </div>
              <div className="mt-3 bg-gray-200 rounded-full h-2">
                <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${v.conversion_rate_pct}%` }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ABTestingPanel;
