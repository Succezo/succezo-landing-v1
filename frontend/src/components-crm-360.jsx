import { useState, useEffect, useCallback } from 'react';

const LIFECYCLE_STAGES = {
  ecommerce_retail: ['visitor', 'lead', 'prospect', 'first_purchase', 'repeat_buyer', 'loyal_customer', 'advocate'],
  healthcare_pharma: ['visitor', 'inquiry', 'patient', 'active_patient', 'inactive', 'lapsed'],
  real_estate: ['visitor', 'inquiry', 'qualified', 'site_visit', 'negotiation', 'booked', 'owner'],
  education_edtech: ['visitor', 'lead', 'demo_attended', 'enrolled', 'learning', 'completed', 'placed'],
  hospitality_hotels: ['visitor', 'inquiry', 'reservation', 'guest', 'repeat_guest', 'vip'],
  automotive: ['visitor', 'inquiry', 'test_drive', 'booking', 'owner', 'repeat_buyer'],
  food_beverage: ['visitor', 'first_order', 'regular', 'loyalty_member', 'advocate', 'dormant'],
  banking_fintech: ['visitor', 'lead', 'kyc_started', 'kyc_complete', 'active_user', 'dormant'],
  insurance: ['visitor', 'inquiry', 'quoted', 'policy_holder', 'renewing', 'claimant', 'lapsed'],
  ngo_social: ['visitor', 'subscriber', 'donor', 'recurring_donor', 'major_donor', 'volunteer', 'advocate'],
};

const INSIGHT_TYPES = [
  { key: 'next_best_action', label: 'Next Best Action', icon: '👉', color: 'blue' },
  { key: 'churn_warning', label: 'Churn Warning', icon: '⚠️', color: 'red' },
  { key: 'upsell_opportunity', label: 'Upsell Opportunity', icon: '💰', color: 'green' },
  { key: 'sentiment_shift', label: 'Sentiment Shift', icon: '🎭', color: 'yellow' },
  { key: 'engagement_drop', label: 'Engagement Drop', icon: '📉', color: 'orange' },
  { key: 'hot_lead', label: 'Hot Lead', icon: '🔥', color: 'red' },
  { key: 'dormant_reactivation', label: 'Reactivation Opportunity', icon: '🔄', color: 'purple' },
];

function generateMockContact(i) {
  const industries = ['ecommerce_retail', 'healthcare_pharma', 'real_estate', 'education_edtech', 'automotive', 'food_beverage'];
  const stages = LIFECYCLE_STAGES[industries[0]];
  return {
    id: 'c' + i,
    full_name: ['Priya Sharma', 'Rahul Kumar', 'Anjali Patel', 'Vikram Singh', 'Neha Verma', 'Arjun Reddy', 'Kavya Iyer', 'Rajesh Mehta', 'Pooja Nair', 'Aditya Joshi'][i % 10],
    email: 'user' + i + '@example.com',
    phone: '+91 98' + String(Math.floor(Math.random() * 100000000)).padStart(8, '0'),
    primary_channel: ['email', 'whatsapp', 'sms', 'phone'][i % 4],
    lifecycle_stage: stages[i % stages.length],
    lead_score: Math.floor(Math.random() * 60) + 40,
    engagement_score: Math.floor(Math.random() * 50) + 50,
    health_score: Math.floor(Math.random() * 50) + 50,
    lifetime_value: Math.floor(Math.random() * 50000) + 5000,
    total_orders: Math.floor(Math.random() * 20),
    total_revenue: Math.floor(Math.random() * 100000),
    churn_risk: Math.floor(Math.random() * 70),
    source: ['Website Form', 'WhatsApp', 'Instagram DM', 'Email Signup', 'Referral', 'Manual'][i % 6],
    industry: industries[0],
    city: ['Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Hyderabad', 'Chennai'][i % 6],
    country: 'IN',
    last_activity: ['2 hrs ago', '1 day ago', '3 days ago', '1 week ago', '2 weeks ago', '1 month ago'][i % 6],
    tags: [['VIP', 'Repeat Customer'], ['Lead'], ['Active', 'Newsletter'], ['VIP'], ['Inactive'], ['New Lead']][i % 6],
    duplicates_count: Math.floor(Math.random() * 3),
  };
}

function generateDuplicates() {
  return [
    { primary: 'c0', duplicate: 'c12', matchType: 'Exact Email', score: 0.99, fields: ['email'], status: 'pending' },
    { primary: 'c3', duplicate: 'c17', matchType: 'Fuzzy Name', score: 0.87, fields: ['first_name', 'last_name', 'city'], status: 'pending' },
    { primary: 'c5', duplicate: 'c19', matchType: 'Phone Match', score: 0.95, fields: ['phone'], status: 'reviewed' },
    { primary: 'c7', duplicate: 'c21', matchType: 'Composite', score: 0.78, fields: ['name', 'address'], status: 'pending' },
  ];
}

function generateJourney(i) {
  const types = ['page_view', 'email_open', 'email_click', 'sms_sent', 'form_submit', 'purchase', 'review', 'booking_made', 'social_follow', 'dm', 'comment'];
  return {
    type: types[i % types.length],
    source: ['Website', 'Email', 'SMS', 'WhatsApp', 'Social', 'Manual'][i % 6],
    detail: ['Browsed product page', 'Opened Welcome Email', 'Clicked discount link', 'Sent order confirmation', 'Submitted contact form', 'Purchased Premium Package', 'Left 5-star review', 'Booked consultation', 'Followed on Instagram', 'DM inquiry sent', 'Replied to comment'][i % 11],
    timestamp: ['2 min ago', '15 min ago', '1 hr ago', '3 hrs ago', '1 day ago', '2 days ago', '1 week ago'][i % 7],
    score_change: i % 3 === 0 ? 5 : i % 3 === 1 ? 3 : -2,
  };
}

const SEQUENCES = ['New Lead Welcome', 'Re-engagement Flow', 'VIP Onboarding', 'Abandoned Cart Recovery', 'Birthday Wishes', 'Renewal Reminder'];

export default function CRM360() {
  const [view, setView] = useState('overview');
  const [industryKey, setIndustryKey] = useState('ecommerce_retail');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [scoreMin, setScoreMin] = useState(0);
  const [contacts, setContacts] = useState(Array.from({ length: 30 }, (_, i) => generateMockContact(i)));
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [duplicates] = useState(generateDuplicates());
  const [segments] = useState([
    { id: 'seg1', name: 'High-Value Customers', type: 'dynamic', count: 145, rules: 'CLV > ₹20,000 AND order_count >= 3' },
    { id: 'seg2', name: 'At-Risk', type: 'dynamic', count: 28, rules: 'last_activity > 30d AND churn_risk > 70' },
    { id: 'seg3', name: 'New Leads', type: 'dynamic', count: 312, rules: 'lifecycle_stage IN (visitor, lead) AND created_at > 7d' },
    { id: 'seg4', name: 'Newsletter Subscribers', type: 'static', count: 890, rules: 'subscribed_to_newsletter = true' },
    { id: 'seg5', name: 'Lookalike: High-Value', type: 'lookalike', count: 432, rules: 'Behavioral match to High-Value segment' },
  ]);
  const [sources] = useState([
    { id: 's1', name: 'Website Form', type: 'website_form', count: 1245, synced: true },
    { id: 's2', name: 'WhatsApp', type: 'whatsapp', count: 823, synced: true },
    { id: 's3', name: 'Instagram DM', type: 'social_dm', count: 567, synced: true },
    { id: 's4', name: 'Email Signup', type: 'email_signup', count: 2104, synced: true },
    { id: 's5', name: 'E-commerce', type: 'ecommerce', count: 489, synced: true },
    { id: 's6', name: 'Referrals', type: 'referral', count: 234, synced: true },
  ]);

  const stages = LIFECYCLE_STAGES[industryKey] || LIFECYCLE_STAGES.ecommerce_retail;
  const filteredContacts = contacts.filter(c => {
    if (searchQuery && !c.full_name.toLowerCase().includes(searchQuery.toLowerCase()) && !c.email.includes(searchQuery)) return false;
    if (stageFilter !== 'all' && c.lifecycle_stage !== stageFilter) return false;
    if (c.lead_score < scoreMin) return false;
    return true;
  });

  const selectedContact = contacts.find(c => c.id === selectedContactId);

  const stats = {
    total: contacts.length,
    leads: contacts.filter(c => ['visitor', 'lead'].includes(c.lifecycle_stage)).length,
    active: contacts.filter(c => !['inactive', 'lapsed', 'dormant'].includes(c.lifecycle_stage)).length,
    high_value: contacts.filter(c => c.lifetime_value > 20000).length,
    at_risk: contacts.filter(c => c.churn_risk > 70).length,
    duplicates: duplicates.filter(d => d.status === 'pending').length,
    total_revenue: contacts.reduce((a, c) => a + c.total_revenue, 0),
    avg_clv: Math.round(contacts.reduce((a, c) => a + c.lifetime_value, 0) / contacts.length),
  };

  const nav = [
    { key: 'overview', label: 'Overview', icon: '📊' },
    { key: 'contacts', label: 'All Contacts', icon: '👥' },
    { key: 'contact-360', label: '360° View', icon: '🔍' },
    { key: 'journey', label: 'Journey', icon: '🗺️' },
    { key: 'scores', label: 'Scoring', icon: '📈' },
    { key: 'segments', label: 'Segments', icon: '🎯' },
    { key: 'lifecycle', label: 'Lifecycle', icon: '🔄' },
    { key: 'dedup', label: 'Dedup', icon: '🔗' },
    { key: 'clv', label: 'CLV', icon: '💎' },
    { key: 'churn', label: 'Churn', icon: '⚠️' },
    { key: 'insights', label: 'AI Insights', icon: '🧠' },
    { key: 'sources', label: 'Sources', icon: '📡' },
    { key: 'audit', label: 'Audit Log', icon: '📜' },
  ];

  return (
    <div className="flex h-screen">
      <aside className="w-64 bg-gray-900 text-white flex flex-col shrink-0">
        <div className="p-5 border-b border-gray-800">
          <h1 className="text-xl font-bold">🎯 CRM 360°</h1>
          <p className="text-xs text-gray-400 mt-1">Unified Contact Intelligence</p>
        </div>
        <div className="p-3 border-b border-gray-800">
          <select value={industryKey} onChange={e => setIndustryKey(e.target.value)} className="w-full bg-gray-800 text-white border border-gray-700 rounded px-2 py-1 text-sm">
            {Object.keys(LIFECYCLE_STAGES).map(k => <option key={k} value={k}>{k.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {nav.map(n => (
            <button key={n.key} onClick={() => setView(n.key)} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${view === n.key ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-800'}`}>
              <span>{n.icon}</span><span>{n.label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-y-auto bg-gray-50 p-8">
        {view === 'overview' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">CRM Overview</h2>
            <p className="text-sm text-gray-500 mb-6">Universal customer view · No duplication · Industry: {industryKey.replace(/_/g, ' ')}</p>
            <div className="grid grid-cols-4 gap-4 mb-6">
              {[{ label: 'Total Contacts', value: stats.total, icon: '👥', color: 'blue' }, { label: 'Total Revenue', value: '₹' + stats.total_revenue.toLocaleString(), icon: '💰', color: 'green' }, { label: 'Avg CLV', value: '₹' + stats.avg_clv.toLocaleString(), icon: '💎', color: 'purple' }, { label: 'Active', value: stats.active, icon: '✓', color: 'emerald' }].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5"><div className="text-3xl mb-2">{s.icon}</div><div className="text-2xl font-bold">{s.value}</div><div className="text-sm text-gray-500">{s.label}</div></div>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-4 mb-6">
              {[{ label: 'Leads', value: stats.leads, icon: '🌱' }, { label: 'High Value', value: stats.high_value, icon: '⭐' }, { label: 'At Risk', value: stats.at_risk, icon: '⚠️' }, { label: 'Duplicates Pending', value: stats.duplicates, icon: '🔗' }].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-4"><div className="text-2xl">{s.icon}</div><div className="text-xl font-bold">{s.value}</div><div className="text-xs text-gray-500">{s.label}</div></div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Lifecycle Funnel — {industryKey.replace(/_/g, ' ')}</h3>
              <div className="flex gap-1 h-32">
                {stages.map((stage, i) => {
                  const count = contacts.filter(c => c.lifecycle_stage === stage).length;
                  const colorClass = ['bg-blue-300', 'bg-blue-400', 'bg-blue-500', 'bg-blue-600', 'bg-blue-700', 'bg-blue-800', 'bg-blue-900'][i] || 'bg-blue-500';
                  return (
                    <div key={stage} className="flex-1 flex flex-col items-center">
                      <div className="flex-1 w-full flex flex-col justify-end">
                        <div className={`${colorClass} w-full rounded-t text-white text-xs flex flex-col items-center pt-2`} style={{ height: Math.max(8, (count / 12) * 100) + '%', minHeight: '24px' }}>
                          <span className="font-bold">{count}</span>
                        </div>
                      </div>
                      <span className="text-xs mt-2 text-center">{stage.replace(/_/g, ' ')}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'contacts' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">All Contacts</h2>
              <div className="flex gap-2">
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">+ New Contact</button>
                <button className="bg-gray-200 px-4 py-2 rounded-lg text-sm">Import CSV</button>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-4 mb-4">
              <div className="grid grid-cols-4 gap-4">
                <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search by name or email..." className="border rounded-lg px-4 py-2 text-sm" />
                <select value={stageFilter} onChange={e => setStageFilter(e.target.value)} className="border rounded-lg px-4 py-2 text-sm">
                  <option value="all">All Stages</option>
                  {stages.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                </select>
                <div className="flex items-center gap-2"><label className="text-sm">Min Score:</label><input type="number" value={scoreMin} onChange={e => setScoreMin(parseInt(e.target.value) || 0)} className="border rounded-lg px-3 py-2 text-sm w-20" /></div>
                <select className="border rounded-lg px-4 py-2 text-sm">
                  <option>All Sources</option><option>Website Form</option><option>WhatsApp</option><option>Instagram</option><option>Email</option><option>Referral</option>
                </select>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b bg-gray-50">
                  <th className="text-left p-3">Name</th><th className="text-left p-3">Email</th><th className="text-left p-3">Stage</th>
                  <th className="text-left p-3">Score</th><th className="text-left p-3">Health</th><th className="text-left p-3">CLV</th>
                  <th className="text-left p-3">Orders</th><th className="text-left p-3">Source</th><th className="text-left p-3">Last Activity</th><th className="text-left p-3"></th>
                </tr></thead>
                <tbody>
                  {filteredContacts.slice(0, 20).map(c => (
                    <tr key={c.id} className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => { setSelectedContactId(c.id); setView('contact-360'); }}>
                      <td className="p-3 font-medium">{c.full_name}{c.duplicates_count > 0 && <span className="ml-1 text-xs text-yellow-600">⚠️{c.duplicates_count}</span>}</td>
                      <td className="p-3 text-gray-600">{c.email}</td>
                      <td className="p-3"><span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">{c.lifecycle_stage.replace(/_/g, ' ')}</span></td>
                      <td className="p-3"><div className="flex items-center gap-2"><div className="w-12 h-2 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-blue-500" style={{ width: c.lead_score + '%' }} /></div><span className="text-xs">{c.lead_score}</span></div></td>
                      <td className="p-3"><span className={`text-xs px-2 py-0.5 rounded ${c.health_score > 70 ? 'bg-green-100 text-green-700' : c.health_score > 40 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>{c.health_score}</span></td>
                      <td className="p-3">₹{c.lifetime_value.toLocaleString()}</td>
                      <td className="p-3">{c.total_orders}</td>
                      <td className="p-3 text-gray-600">{c.source}</td>
                      <td className="p-3 text-gray-500 text-xs">{c.last_activity}</td>
                      <td className="p-3"><button className="text-blue-600 text-xs">View →</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === 'contact-360' && selectedContact && (
          <div>
            <button onClick={() => setView('contacts')} className="text-blue-600 text-sm mb-3">← Back to All Contacts</button>
            <div className="bg-white rounded-xl shadow p-6 mb-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white text-2xl font-bold">{selectedContact.full_name.split(' ').map(n => n[0]).join('')}</div>
                  <div>
                    <h2 className="text-xl font-bold">{selectedContact.full_name}</h2>
                    <p className="text-sm text-gray-500">{selectedContact.email} · {selectedContact.phone}</p>
                    <div className="flex gap-2 mt-2">
                      <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">{selectedContact.lifecycle_stage.replace(/_/g, ' ')}</span>
                      {selectedContact.tags.map((t, i) => <span key={i} className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded text-xs">{t}</span>)}
                    </div>
                  </div>
                </div>
                <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm">Edit</button>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-4 mb-4">
              {[
                { label: 'Lead Score', value: selectedContact.lead_score, icon: '📈', color: 'blue' },
                { label: 'Engagement', value: selectedContact.engagement_score, icon: '⚡', color: 'green' },
                { label: 'Health Score', value: selectedContact.health_score, icon: '❤️', color: 'red' },
                { label: 'Churn Risk', value: selectedContact.churn_risk + '%', icon: '⚠️', color: 'orange' },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-4">
                  <div className="text-2xl">{s.icon}</div><div className="text-xl font-bold">{s.value}</div><div className="text-xs text-gray-500">{s.label}</div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2"><div className={`bg-${s.color}-500 h-1.5 rounded-full`} style={{ width: typeof s.value === 'number' ? s.value + '%' : '70%' }} /></div>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-4 mb-4">
              <div className="bg-white rounded-xl shadow p-4">
                <h3 className="font-semibold mb-3">Financials</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Lifetime Value</span><span className="font-bold">₹{selectedContact.lifetime_value.toLocaleString()}</span></div>
                  <div className="flex justify-between"><span>Predicted CLV</span><span className="font-bold">₹{Math.round(selectedContact.lifetime_value * 1.5).toLocaleString()}</span></div>
                  <div className="flex justify-between"><span>Total Orders</span><span className="font-bold">{selectedContact.total_orders}</span></div>
                  <div className="flex justify-between"><span>Total Revenue</span><span className="font-bold">₹{selectedContact.total_revenue.toLocaleString()}</span></div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow p-4">
                <h3 className="font-semibold mb-3">Identifiers</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>📧 Email</span><span className="text-green-600">✓ Verified</span></div>
                  <div className="flex justify-between"><span>📱 Phone</span><span className="text-green-600">✓ Verified</span></div>
                  <div className="flex justify-between"><span>💬 WhatsApp</span><span className="text-green-600">✓ Linked</span></div>
                  <div className="flex justify-between"><span>📷 Instagram</span><span className="text-green-600">✓ Linked</span></div>
                  <div className="flex justify-between"><span>🌐 Source</span><span>{selectedContact.source}</span></div>
                  <div className="flex justify-between"><span>📍 Location</span><span>{selectedContact.city}, {selectedContact.country}</span></div>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow p-4">
                <h3 className="font-semibold mb-3">Preferences</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span>Preferred Channel</span><span className="font-medium">{selectedContact.primary_channel}</span></div>
                  <div className="flex justify-between"><span>Industry</span><span className="font-medium">{selectedContact.industry.replace(/_/g, ' ')}</span></div>
                  <div className="flex justify-between"><span>Time Zone</span><span className="font-medium">Asia/Kolkata</span></div>
                  <div className="flex justify-between"><span>Language</span><span className="font-medium">English</span></div>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6 mb-4">
              <h3 className="font-semibold mb-3">Recent Interactions</h3>
              <div className="space-y-3">
                {Array.from({ length: 8 }, (_, i) => generateJourney(i)).map((j, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 bg-blue-500 rounded-full" />
                      <div>
                        <div className="font-medium text-sm">{j.detail}</div>
                        <div className="text-xs text-gray-500">{j.type.replace(/_/g, ' ')} · {j.source}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`text-xs ${j.score_change > 0 ? 'text-green-600' : 'text-red-600'}`}>{j.score_change > 0 ? '+' : ''}{j.score_change} score</span>
                      <span className="text-xs text-gray-400">{j.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-blue-50 rounded-xl p-6">
              <h3 className="font-semibold text-blue-900 mb-3">🤖 AI Insights for {selectedContact.full_name.split(' ')[0]}</h3>
              <div className="space-y-2">
                {INSIGHT_TYPES.slice(0, 4).map((insight, i) => (
                  <div key={insight.key} className={`bg-white rounded-lg p-3 flex items-start gap-3`}>
                    <span className="text-xl">{insight.icon}</span>
                    <div className="flex-1">
                      <div className="font-medium text-sm">{insight.label}</div>
                      <div className="text-xs text-gray-600 mt-1">{['Send personalized offer for next order', 'Customer showing declining engagement — schedule check-in', 'Recommend premium tier based on usage patterns', 'Recent sentiment trending positive — escalate to VIP team'][i]}</div>
                    </div>
                    <button className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">Apply</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'segments' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Customer Segments</h2>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">+ Create Segment</button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {segments.map(seg => (
                <div key={seg.id} className="bg-white rounded-xl shadow p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{seg.name}</h3>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{seg.type}</span>
                  </div>
                  <div className="text-sm text-gray-600 mb-3">Rules: <code className="text-xs bg-gray-100 px-2 py-1 rounded">{seg.rules}</code></div>
                  <div className="text-2xl font-bold">{seg.count.toLocaleString()}</div>
                  <div className="text-xs text-gray-500">contacts in segment</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'dedup' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Deduplication Center</h2>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Run Auto-Merge</button>
            </div>
            <div className="bg-white rounded-xl shadow p-6 mb-6">
              <div className="grid grid-cols-4 gap-4 text-center">
                <div><div className="text-3xl font-bold text-yellow-600">{duplicates.length}</div><div className="text-xs text-gray-500">Pending Review</div></div>
                <div><div className="text-3xl font-bold text-green-600">{duplicates.filter(d => d.status === 'merged').length}</div><div className="text-xs text-gray-500">Auto-Merged</div></div>
                <div><div className="text-3xl font-bold text-blue-600">{duplicates.filter(d => d.status === 'reviewed').length}</div><div className="text-xs text-gray-500">Reviewed</div></div>
                <div><div className="text-3xl font-bold text-red-600">{duplicates.filter(d => d.status === 'rejected').length}</div><div className="text-xs text-gray-500">Rejected</div></div>
              </div>
            </div>
            <div className="space-y-3">
              {duplicates.map((d, i) => {
                const primary = contacts.find(c => c.id === d.primary);
                const duplicate = contacts.find(c => c.id === d.duplicate);
                return (
                  <div key={i} className="bg-white rounded-xl shadow p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <span className="font-medium text-sm">Match Type: <span className="text-blue-600">{d.matchType}</span></span>
                        <span className="ml-4 text-sm text-gray-500">Score: <span className="font-bold text-lg ml-1">{d.score}</span></span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-xs ${d.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-blue-100 text-blue-700'}`}>{d.status}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-blue-50 p-3 rounded"><div className="text-xs text-blue-700 mb-1">PRIMARY</div><div className="font-medium">{primary?.full_name}</div><div className="text-xs text-gray-600">{primary?.email}</div></div>
                      <div className="bg-orange-50 p-3 rounded"><div className="text-xs text-orange-700 mb-1">DUPLICATE</div><div className="font-medium">{duplicate?.full_name}</div><div className="text-xs text-gray-600">{duplicate?.email}</div></div>
                    </div>
                    <div className="text-xs text-gray-500 mt-2">Matched fields: {d.fields.join(', ')}</div>
                    <div className="flex gap-2 mt-3">
                      <button className="bg-green-600 text-white px-3 py-1 rounded text-xs">Merge</button>
                      <button className="bg-red-600 text-white px-3 py-1 rounded text-xs">Reject</button>
                      <button className="bg-gray-200 px-3 py-1 rounded text-xs">View Both</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {view === 'scores' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Lead Scoring Distribution</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[
                { label: 'Hot (80-100)', count: contacts.filter(c => c.lead_score >= 80).length, color: 'bg-red-500' },
                { label: 'Warm (60-79)', count: contacts.filter(c => c.lead_score >= 60 && c.lead_score < 80).length, color: 'bg-orange-500' },
                { label: 'Cold (<60)', count: contacts.filter(c => c.lead_score < 60).length, color: 'bg-yellow-500' },
              ].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5">
                  <div className="text-sm text-gray-500">{s.label}</div>
                  <div className="text-3xl font-bold mt-1">{s.count}</div>
                  <div className={`mt-2 w-full ${s.color} rounded-full h-2`} />
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-3">Top Scored Contacts</h3>
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left p-2">Contact</th><th className="text-right p-2">Lead</th><th className="text-right p-2">Engagement</th><th className="text-right p-2">Health</th></tr></thead>
                <tbody>
                  {[...contacts].sort((a, b) => b.lead_score - a.lead_score).slice(0, 10).map(c => (
                    <tr key={c.id} className="border-b"><td className="p-2">{c.full_name}</td><td className="text-right p-2 font-bold">{c.lead_score}</td><td className="text-right p-2">{c.engagement_score}</td><td className="text-right p-2"><span className={`px-2 rounded text-xs ${c.health_score > 70 ? 'bg-green-100 text-green-700' : 'bg-yellow-100'}`}>{c.health_score}</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === 'lifecycle' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Lifecycle Stages — {industryKey.replace(/_/g, ' ')}</h2>
            <p className="text-sm text-gray-500 mb-6">Industry-specific customer journey stages</p>
            <div className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between">
                {stages.map((stage, i) => (
                  <div key={stage} className="flex-1 text-center">
                    <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center text-white font-bold ${['bg-blue-300', 'bg-blue-400', 'bg-blue-500', 'bg-blue-600', 'bg-blue-700', 'bg-blue-800', 'bg-blue-900'][i]}`}>{i + 1}</div>
                    <div className="mt-2 text-sm font-medium">{stage.replace(/_/g, ' ')}</div>
                    <div className="text-xs text-gray-500">{contacts.filter(c => c.lifecycle_stage === stage).length}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'clv' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Customer Lifetime Value</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[{ label: 'Avg CLV', value: '₹' + stats.avg_clv.toLocaleString(), icon: '💎' }, { label: 'Top 10% CLV', value: '₹' + Math.round(stats.avg_clv * 4.5).toLocaleString(), icon: '⭐' }, { label: 'Predicted Total Next Year', value: '₹' + Math.round(stats.total_revenue * 1.3).toLocaleString(), icon: '📈' }].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5"><div className="text-2xl">{s.icon}</div><div className="text-xl font-bold">{s.value}</div><div className="text-xs text-gray-500">{s.label}</div></div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-3">Top by Predicted CLV</h3>
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left p-2">Contact</th><th className="text-right p-2">Current CLV</th><th className="text-right p-2">Predicted (12mo)</th><th className="text-right p-2">Confidence</th></tr></thead>
                <tbody>
                  {[...contacts].sort((a, b) => b.lifetime_value - a.lifetime_value).slice(0, 8).map(c => (
                    <tr key={c.id} className="border-b"><td className="p-2">{c.full_name}</td><td className="text-right p-2">₹{c.lifetime_value.toLocaleString()}</td><td className="text-right p-2 font-bold text-green-600">₹{Math.round(c.lifetime_value * 1.4).toLocaleString()}</td><td className="text-right p-2"><span className="text-xs bg-green-100 text-green-700 px-2 rounded">{Math.floor(Math.random() * 30) + 70}%</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === 'churn' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Churn Risk Analysis</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[{ label: 'Critical Risk', count: contacts.filter(c => c.churn_risk > 80).length, color: 'bg-red-500' }, { label: 'High Risk', count: contacts.filter(c => c.churn_risk > 60 && c.churn_risk <= 80).length, color: 'bg-orange-500' }, { label: 'Medium Risk', count: contacts.filter(c => c.churn_risk > 40 && c.churn_risk <= 60).length, color: 'bg-yellow-500' }].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5"><div className={`w-3 h-3 rounded-full ${s.color} mb-2`} /><div className="text-2xl font-bold">{s.count}</div><div className="text-sm text-gray-500">{s.label}</div></div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-3">High-Risk Contacts (Recommended Action: Re-engagement)</h3>
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left p-2">Contact</th><th className="text-right p-2">Risk %</th><th className="text-right p-2">Last Active</th><th className="text-right p-2">Action</th></tr></thead>
                <tbody>
                  {contacts.filter(c => c.churn_risk > 60).slice(0, 8).map(c => (
                    <tr key={c.id} className="border-b"><td className="p-2">{c.full_name}</td><td className="text-right p-2"><span className={`px-2 py-0.5 rounded text-xs ${c.churn_risk > 80 ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>{c.churn_risk}%</span></td><td className="text-right p-2 text-gray-500">{c.last_activity}</td><td className="text-right p-2"><button className="bg-blue-600 text-white px-2 py-1 rounded text-xs">Intervene</button></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === 'insights' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">AI Insights & Recommendations</h2>
            <div className="grid grid-cols-2 gap-4">
              {INSIGHT_TYPES.map((insight, i) => (
                <div key={insight.key} className="bg-white rounded-xl shadow p-5">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{insight.icon}</span>
                      <h3 className="font-semibold">{insight.label}</h3>
                    </div>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">{Math.floor(Math.random() * 50) + 10} contacts</span>
                  </div>
                  <p className="text-sm text-gray-600">{['Identify contacts ready for next engagement', 'Detect customers at risk of churning', 'Spot upsell opportunities based on usage', 'Track sentiment changes across interactions', 'Monitor engagement decline', 'Find hot leads ready to convert', 'Reactivate dormant contacts'][i]}</p>
                  <button className="mt-3 text-blue-600 text-xs">View List →</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'sources' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Data Sources & Mappings</h2>
            <div className="bg-white rounded-xl shadow p-6 mb-4">
              <h3 className="font-semibold mb-3">Active Sources (No Duplication Guarantee)</h3>
              <div className="grid grid-cols-3 gap-4">
                {sources.map(s => (
                  <div key={s.id} className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{s.name}</h4>
                      <span className={`w-2 h-2 rounded-full ${s.synced ? 'bg-green-500' : 'bg-red-500'}`} />
                    </div>
                    <div className="text-2xl font-bold">{s.count.toLocaleString()}</div>
                    <div className="text-xs text-gray-500">contacts from this source</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-3">Field Mappings</h3>
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left p-2">Source</th><th className="text-left p-2">Source Field</th><th className="text-left p-2">Canonical Field</th></tr></thead>
                <tbody>
                  {[['Website Form', 'email_address', 'primary_email'], ['Website Form', 'full_name', 'full_name'], ['WhatsApp', 'wa_id', 'phone (channel: whatsapp)'], ['Instagram DM', 'ig_username', 'social_profiles.instagram'], ['Email Signup', 'subscriber_email', 'primary_email'], ['E-commerce', 'customer_id', 'custom_fields.ec_id']].map((m, i) => (
                    <tr key={i} className="border-b"><td className="p-2">{m[0]}</td><td className="p-2"><code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{m[1]}</code></td><td className="p-2 font-medium">{m[2]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === 'audit' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">360° Audit Log</h2>
            <div className="bg-white rounded-xl shadow p-6">
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left p-2">Time</th><th className="text-left p-2">User</th><th className="text-left p-2">Action</th><th className="text-left p-2">Contact</th><th className="text-left p-2">Changes</th></tr></thead>
                <tbody>
                  {[['2 min ago', 'admin@bookme.in', 'merged', 'Priya Sharma', 'c12 → c0 (email match)'], ['15 min ago', 'system', 'score_change', 'Rahul Kumar', 'lead_score: 65 → 72'], ['1 hour ago', 'agent@bookme.in', 'edit', 'Anjali Patel', 'phone updated'], ['3 hours ago', 'system', 'view', 'Vikram Singh', '360 viewed'], ['1 day ago', 'admin@bookme.in', 'stage_change', 'Neha Verma', 'lead → customer'], ['3 days ago', 'system', 'auto_dedup', 'Arjun Reddy', 'c19 auto-merged into c5']].map((row, i) => (
                    <tr key={i} className="border-b"><td className="p-2 text-gray-500">{row[0]}</td><td className="p-2">{row[1]}</td><td className="p-2"><span className="text-xs bg-gray-100 px-2 py-0.5 rounded">{row[2]}</span></td><td className="p-2">{row[3]}</td><td className="p-2 text-gray-600">{row[4]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {view === 'journey' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Customer Journey Events</h2>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-3">Event Aggregator — All Channels</h3>
              <div className="space-y-2">
                {Array.from({ length: 12 }, (_, i) => generateJourney(i)).map((e, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div className="flex items-center gap-3">
                      <span className="w-3 h-3 bg-blue-500 rounded-full" />
                      <div><div className="text-sm font-medium">{e.detail}</div><div className="text-xs text-gray-500">{e.type} · {e.source}</div></div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className={`text-xs ${e.score_change > 0 ? 'text-green-600' : 'text-red-600'}`}>{e.score_change > 0 ? '+' : ''}{e.score_change}</span>
                      <span className="text-xs text-gray-400">{e.timestamp}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
