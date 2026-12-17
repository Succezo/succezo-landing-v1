import { useState, useEffect, useCallback, useRef, useMemo } from 'react';

const PLATFORMS = [
  { key: 'facebook', name: 'Facebook', icon: '📘', color: '#1877F2' },
  { key: 'instagram', name: 'Instagram', icon: '📷', color: '#E4405F' },
  { key: 'linkedin', name: 'LinkedIn', icon: '💼', color: '#0A66C2' },
  { key: 'youtube', name: 'YouTube', icon: '▶️', color: '#FF0000' },
  { key: 'twitter', name: 'X / Twitter', icon: '🐦', color: '#1DA1F2' },
  { key: 'pinterest', name: 'Pinterest', icon: '📌', color: '#BD081C' },
  { key: 'tiktok', name: 'TikTok', icon: '🎵', color: '#000' },
  { key: 'whatsapp', name: 'WhatsApp', icon: '💬', color: '#25D366' },
];

const AI_PERSONAS = [
  { key: 'friendly', label: 'Friendly', desc: 'Warm, casual, uses emojis' },
  { key: 'professional', label: 'Professional', desc: 'Formal, clear, business-appropriate' },
  { key: 'playful', label: 'Playful', desc: 'Fun, energetic, casual' },
  { key: 'expert', label: 'Expert', desc: 'Knowledgeable, helpful' },
  { key: 'empathetic', label: 'Empathetic', desc: 'Caring, understanding, supportive' },
];

const INDUSTRY_REPLIES = {
  ecommerce_retail: {
    greeting: 'Thanks for reaching out! 🛍️ Check our latest collection at {link}',
    follow_up: 'Did you get a chance to see our new arrivals?',
    abandoned_cart: 'Your cart is waiting! Complete purchase: {link}',
  },
  healthcare_pharma: {
    greeting: 'Hello! For medical queries, please consult a doctor. For medication info, visit {link}',
    follow_up: 'How are you feeling today? Remember to take your medication on time.',
    emergency: 'For medical emergencies, please call your local emergency number immediately.',
  },
  real_estate: {
    greeting: 'Thanks for your interest in {project}! Site visits available daily. Book: {link}',
    follow_up: 'Have you finalized your {property_type} decision?',
  },
  hospitality_hotels: {
    greeting: 'Welcome! Book your stay at {hotel}: {link}',
    follow_up: 'How was your experience with us?',
  },
  food_beverage: {
    greeting: 'Thanks for ordering! Estimated delivery: 30 mins',
    follow_up: 'How was your meal? Rate us: {link}',
  },
  education_edtech: {
    greeting: 'Welcome! Join our free demo class: {link}',
    follow_up: 'Have you started your {course} trial?',
  },
  automotive: {
    greeting: 'Thanks! Book your test drive: {link}',
    follow_up: 'Looking forward to delivering your new {vehicle}',
  },
  banking_fintech: {
    greeting: 'Secure your account in minutes: {link}',
    follow_up: 'Your application status: in progress',
  },
  insurance: {
    greeting: 'Get instant quote: {link}',
    follow_up: 'Your policy renews in {days} days. Renew now.',
  },
  ngo_social: {
    greeting: 'Thank you for supporting our cause! Every contribution matters 💝',
    follow_up: 'See how your donation helped: {impact_report}',
  },
};

const WORKFLOW_ACTIONS = [
  'send_message', 'update_contact', 'add_tag', 'create_booking',
  'send_email', 'send_whatsapp', 'webhook', 'wait', 'branch', 'notify_agent',
];

const LIFECYCLE = {
  ecommerce_retail: ['visitor', 'lead', 'prospect', 'first_purchase', 'repeat_buyer', 'loyal_customer', 'advocate'],
  healthcare_pharma: ['visitor', 'inquiry', 'patient', 'active_patient', 'chronic_patient', 'inactive', 'lapsed'],
  real_estate: ['visitor', 'inquiry', 'qualified', 'site_visit', 'negotiation', 'booked', 'handover'],
  education_edtech: ['visitor', 'lead', 'demo_attended', 'enrolled', 'learning', 'completed', 'placed'],
  hospitality_hotels: ['visitor', 'inquiry', 'reservation', 'guest', 'repeat_guest', 'loyalty_member', 'vip'],
  automotive: ['visitor', 'inquiry', 'test_drive', 'negotiation', 'booking', 'owner', 'repeat_buyer'],
  food_beverage: ['visitor', 'first_order', 'regular', 'loyalty_member', 'advocate', 'dormant'],
  banking_fintech: ['visitor', 'lead', 'kyc_started', 'kyc_complete', 'active_user', 'power_user', 'dormant'],
  insurance: ['visitor', 'inquiry', 'quoted', 'policy_holder', 'renewing', 'claimant', 'lapsed'],
  ngo_social: ['visitor', 'subscriber', 'donor', 'recurring_donor', 'major_donor', 'volunteer', 'advocate'],
};

const TRIGGER_TYPES = ['comment', 'dm', 'mention', 'review', 'post', 'follow', 'share', 'click'];

function mockReply() {
  return {
    id: 'r' + Math.random().toString(36).slice(2, 9),
    name: '',
    trigger_type: 'comment',
    trigger_keywords: [],
    platforms: ['facebook', 'instagram'],
    response_type: 'text',
    response_content: '',
    ai_enabled: true,
    ai_personality: 'friendly',
    active: true,
    impressions: Math.floor(Math.random() * 5000),
    triggers: Math.floor(Math.random() * 500),
    conversions: Math.floor(Math.random() * 50),
  };
}

function mockConversation() {
  const channels = ['facebook', 'instagram', 'whatsapp', 'twitter', 'linkedin'];
  return {
    id: 'c' + Math.random().toString(36).slice(2, 9),
    customer_name: ['Priya S.', 'Rahul K.', 'Anjali M.', 'Vikram P.', 'Neha T.', 'Arjun R.', 'Kavya D.', 'Rajesh S.'][Math.floor(Math.random() * 8)],
    customer_handle: '@user' + Math.floor(Math.random() * 1000),
    platform: channels[Math.floor(Math.random() * channels.length)],
    last_message: ['Thanks for the info!', 'I have a question about pricing', 'Can you help with my order?', 'When is the next event?', 'Interested in your service', 'What are the payment options?', 'Can I schedule a visit?', 'Looking forward to it!'][Math.floor(Math.random() * 8)],
    unread_count: Math.floor(Math.random() * 5),
    status: ['open', 'in_progress', 'resolved'][Math.floor(Math.random() * 3)],
    sentiment_avg: Math.random() * 2 - 1,
    messages_count: Math.floor(Math.random() * 30) + 1,
    agent_assigned: '',
  };
}

function mockNurturing() {
  return {
    id: 'n' + Math.random().toString(36).slice(2, 9),
    name: '',
    trigger_event: 'lead_captured',
    platforms: ['email', 'whatsapp'],
    active: true,
    total_enrolled: Math.floor(Math.random() * 500) + 10,
    total_completed: Math.floor(Math.random() * 300) + 5,
    total_converted: Math.floor(Math.random() * 50) + 1,
  };
}

function mockWorkflow() {
  return {
    id: 'w' + Math.random().toString(36).slice(2, 9),
    name: '',
    trigger_event: 'new_follower',
    active: true,
    run_count: Math.floor(Math.random() * 200),
    success_count: Math.floor(Math.random() * 150),
    last_run_at: new Date(Date.now() - Math.random() * 86400000 * 7).toISOString().slice(0, 10),
  };
}

function mockImpression() {
  return {
    date: new Date(Date.now() - Math.random() * 86400000 * 30).toISOString().slice(0, 10),
    impressions: Math.floor(Math.random() * 50000) + 1000,
    reach: Math.floor(Math.random() * 20000) + 500,
    paid_impressions: Math.floor(Math.random() * 10000),
    organic_impressions: Math.floor(Math.random() * 40000),
    ctr: (Math.random() * 5).toFixed(2),
    spend: Math.floor(Math.random() * 10000),
  };
}

function mockCompetitor() {
  return {
    handle: '@competitor' + Math.floor(Math.random() * 100),
    followers: Math.floor(Math.random() * 100000) + 1000,
    engagement: (Math.random() * 8).toFixed(2),
    posts: Math.floor(Math.random() * 500) + 10,
    top_post: '🔥 Amazing deal! Check this out...',
  };
}

export default function SocialMediaAdvanced() {
  const [view, setView] = useState('overview');
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [autoReplies, setAutoReplies] = useState(Array.from({ length: 8 }, mockReply).map((r, i) => ({ ...r, id: 'r' + i, name: ['Welcome Reply', 'FAQ - Pricing', 'Follow Up #1', 'Appointment Handler', 'Order Inquiry', 'Support Escalation', 'Promo Auto-Reply', 'DM Welcome'][i] })));
  const [pendingComments, setPendingComments] = useState(Array.from({ length: 10 }, () => ({
    id: 'cm' + Math.random().toString(36).slice(2, 6),
    author: ['@user' + Math.floor(Math.random() * 999), '@customer' + Math.floor(Math.random() * 99), '@fan' + Math.floor(Math.random() * 50)][Math.floor(Math.random() * 3)],
    text: ['Great product! How much does it cost?', 'When will you restock?', 'Is this available in Mumbai?', 'Love this! ❤️', 'Can I get a discount?', 'When is the sale ending?', 'Is delivery free?', 'Do you have this in other colors?', 'Just placed my order! Excited 😊', 'Do you ship internationally?'][Math.floor(Math.random() * 10)],
    platform: ['facebook', 'instagram', 'twitter'][Math.floor(Math.random() * 3)],
    sentiment: ['positive', 'neutral', 'negative'][Math.floor(Math.random() * 3)],
    spam: Math.floor(Math.random() * 30),
    toxicity: Math.floor(Math.random() * 10),
    status: 'pending',
  })));
  const [conversations, setConversations] = useState(Array.from({ length: 12 }, mockConversation));
  const [nurturing, setNurturing] = useState(Array.from({ length: 4 }, mockNurturing).map((n, i) => ({ ...n, id: 'n' + i, name: ['New Lead Welcome', 'Re-engagement Flow', 'VIP Onboarding', 'Abandoned Cart Recovery'][i] })));
  const [workflows, setWorkflows] = useState(Array.from({ length: 4 }, mockWorkflow).map((w, i) => ({ ...w, id: 'w' + i, name: ['Welcome New Followers', 'Lead → Booking', 'Post-Purchase Follow Up', 'Review Request'][i] })));
  const [impressions, setImpressions] = useState(Array.from({ length: 30 }, mockImpression));
  const [competitors, setCompetitors] = useState(Array.from({ length: 3 }, mockCompetitor));
  const [contentSuggestions, setContentSuggestions] = useState([
    { id: 1, topic: 'Summer Sale 2025', caption: '🔥 The wait is over! Our biggest summer sale is here. Up to 70% off on all categories. Limited time only!', hashtags: ['#SummerSale', '#Discount', '#ShopNow', '#LimitedOffer'], best_platform: 'instagram', estimated: 8.5 },
    { id: 2, topic: 'New Product Launch', caption: 'Introducing something special ✨ Our most anticipated product is finally here. Be the first to experience it.', hashtags: ['#NewLaunch', '#ComingSoon', '#Exclusive', '#ProductLaunch'], best_platform: 'linkedin', estimated: 6.2 },
    { id: 3, topic: 'Customer Testimonial', caption: 'Hear from our amazing customers! 📣 Real stories, real experiences. Thank you for trusting us.', hashtags: ['#Testimonial', '#CustomerLove', '#Reviews', '#ThankYou'], best_platform: 'facebook', estimated: 7.1 },
  ]);
  const [insightsReports, setInsightsReports] = useState([
    { id: 1, period: 'Last 30 Days', summary: 'Engagement increased by 23% driven by reel content. Instagram remains top performer. Competitor X gained 12% followers in same period.', insights: ['Video content drives 3x more engagement than static posts', 'Best posting time: Wed 11AM, Fri 1PM', 'Comment response rate improved from 45% to 78%'], recommendations: ['Increase video content to 60% of posts', 'Respond to all comments within 2 hours', 'Test carousel ads for product showcases'], anomalies: ['Unusual spike in negative sentiment on July 15 - linked to delivery delay announcement'] },
  ]);
  const [topicInput, setTopicInput] = useState('');
  const [replyForm, setReplyForm] = useState({ name: '', trigger_type: 'comment', response_content: '', ai_enabled: true, ai_personality: 'friendly' });
  const [replyIndustries, setReplyIndustries] = useState(Object.keys(INDUSTRY_REPLIES));
  const [convFilter, setConvFilter] = useState('all');
  const [workflowSteps, setWorkflowSteps] = useState([]);
  const [workflowName, setWorkflowName] = useState('');
  const [workflowTrigger, setWorkflowTrigger] = useState('');

  const togglePlatform = (key) => {
    setSelectedPlatforms(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
  };

  const nav = [
    { key: 'overview', label: 'Overview', icon: '📊' },
    { key: 'auto-replies', label: 'Auto-Replies', icon: '🤖' },
    { key: 'comments', label: 'Comments', icon: '💬' },
    { key: 'dms', label: 'DMs', icon: '📩' },
    { key: 'nurturing', label: 'Nurturing', icon: '🌱' },
    { key: 'workflows', label: 'Workflows', icon: '⚡' },
    { key: 'impressions', label: 'Impressions', icon: '👁️' },
    { key: 'sentiment', label: 'Sentiment', icon: '😊' },
    { key: 'competitors', label: 'Competitors', icon: '🔍' },
    { key: 'content-ai', label: 'Content AI', icon: '✨' },
    { key: 'insights', label: 'Insights', icon: '🧠' },
    { key: 'webhooks', label: 'Webhooks', icon: '🔗' },
  ];

  const filteredConvs = convFilter === 'all' ? conversations : conversations.filter(c => c.status === convFilter);
  const totalReplies = autoReplies.reduce((a, r) => a + r.triggers, 0);
  const totalDMs = conversations.reduce((a, c) => a + c.messages_count, 0);
  const avgSentiment = conversations.reduce((a, c) => a + c.sentiment_avg, 0) / (conversations.length || 1);
  const sentimentColor = avgSentiment > 0.3 ? 'text-green-600' : avgSentiment < -0.3 ? 'text-red-600' : 'text-yellow-600';

  function handleGenerateContent() {
    if (!topicInput.trim()) return;
    const platforms = ['instagram', 'linkedin', 'facebook', 'twitter', 'youtube'];
    const suggestions = [
      { topic: topicInput, caption: `✨ ${topicInput} — Discover something extraordinary. Join thousands who already made the switch!`, hashtags: ['#Innovation', '#NewBeginnings', '#DiscoverMore', '#TrendingNow'], best_platform: platforms[Math.floor(Math.random() * platforms.length)], estimated: (Math.random() * 8 + 2).toFixed(1) },
      { topic: topicInput + ' Benefits', caption: `Why ${topicInput} matters: 3 reasons you need to know. Tap to learn more! 🔍`, hashtags: ['#Benefits', '#WhyItMatters', '#LearnMore', '#Tips'], best_platform: 'linkedin', estimated: (Math.random() * 6 + 3).toFixed(1) },
    ];
    setContentSuggestions([...suggestions, ...contentSuggestions]);
    setTopicInput('');
  }

  function handleApproveComment(id) {
    setPendingComments(prev => prev.map(c => c.id === id ? { ...c, status: 'approved' } : c));
  }
  function handleHideComment(id) {
    setPendingComments(prev => prev.map(c => c.id === id ? { ...c, status: 'hidden' } : c));
  }

  const statCards = [
    { label: 'Auto-Replies Sent', value: totalReplies.toLocaleString(), icon: '🤖', change: '+12%' },
    { label: 'DMs Handled', value: totalDMs.toLocaleString(), icon: '📩', change: '+8%' },
    { label: 'Avg Sentiment', value: (avgSentiment > 0 ? '+' : '') + avgSentiment.toFixed(2), icon: '😊', color: sentimentColor },
    { label: 'Active Sequences', value: nurturing.filter(n => n.active).length.toString(), icon: '🌱', change: '+' + nurturing.length },
  ];

  return (
    <div className="flex h-screen">
      <aside className="w-64 bg-gray-900 text-white flex flex-col shrink-0">
        <div className="p-5 border-b border-gray-800">
          <h1 className="text-xl font-bold">🚀 Social Advanced</h1>
          <p className="text-xs text-gray-400 mt-1">Automation & Lead Nurturing</p>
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
        {/* OVERVIEW */}
        {view === 'overview' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Social Media Advanced — Overview</h2>
            <div className="grid grid-cols-4 gap-4 mb-8">
              {statCards.map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5">
                  <div className="text-3xl mb-2">{s.icon}</div>
                  <div className="text-2xl font-bold">{s.value}</div>
                  <div className="text-sm text-gray-500">{s.label}</div>
                  {s.change && <div className="text-xs text-green-600 mt-1">{s.change} vs last period</div>}
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6 mb-6">
              <h3 className="font-semibold text-lg mb-4">Recent Activity Feed</h3>
              <div className="space-y-3">
                {[{ action: 'Auto-reply sent', detail: 'Welcome Reply → @priya_sharma on Instagram', time: '2 min ago' }, { action: 'Comment moderated', detail: 'Spam comment hidden on Facebook post #1234', time: '5 min ago' }, { action: 'New lead nurtured', detail: 'Contact #4823 completed Welcome sequence', time: '15 min ago' }, { action: 'Workflow triggered', detail: 'Lead → Booking workflow started for @rahul_k', time: '30 min ago' }, { action: 'Sentiment alert', detail: 'Negative sentiment spike detected on Twitter', time: '1 hr ago' }, { action: 'Content generated', detail: 'AI generated 3 caption suggestions for Summer Sale', time: '2 hrs ago' }].map((a, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <div className="font-medium text-sm">{a.action}</div>
                      <div className="text-xs text-gray-500">{a.detail}</div>
                    </div>
                    <div className="text-xs text-gray-400">{a.time}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* AUTO-REPLIES */}
        {view === 'auto-replies' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">AI Auto-Replies</h2>
            <div className="grid grid-cols-3 gap-4">
              {autoReplies.map(reply => (
                <div key={reply.id} className="bg-white rounded-xl shadow p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{reply.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs ${reply.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>{reply.active ? 'Active' : 'Paused'}</span>
                  </div>
                  <div className="text-sm text-gray-600 mb-2">Trigger: <span className="font-medium">{reply.trigger_type}</span> · {reply.ai_enabled ? `AI (${reply.ai_personality})` : 'Manual'}</div>
                  <div className="text-sm text-gray-600 mb-3">Platforms: {reply.platforms.map(p => <span key={p} className="mr-1">{PLATFORMS.find(x => x.key === p)?.icon}</span>)}</div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="text-center p-2 bg-blue-50 rounded"><div className="font-bold">{reply.impressions.toLocaleString()}</div><div className="text-gray-500">Impressions</div></div>
                    <div className="text-center p-2 bg-green-50 rounded"><div className="font-bold">{reply.triggers}</div><div className="text-gray-500">Triggers</div></div>
                    <div className="text-center p-2 bg-purple-50 rounded"><div className="font-bold">{reply.conversions}</div><div className="text-gray-500">Conversions</div></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Add Auto-Reply</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium">Name</label>
                  <input value={replyForm.name} onChange={e => setReplyForm({ ...replyForm, name: e.target.value })} className="w-full border rounded-lg p-2 mt-1" placeholder="e.g., Welcome Reply" />
                </div>
                <div>
                  <label className="text-sm font-medium">Trigger Type</label>
                  <select value={replyForm.trigger_type} onChange={e => setReplyForm({ ...replyForm, trigger_type: e.target.value })} className="w-full border rounded-lg p-2 mt-1">
                    {TRIGGER_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="text-sm font-medium">Response Content</label>
                  <textarea value={replyForm.response_content} onChange={e => setReplyForm({ ...replyForm, response_content: e.target.value })} className="w-full border rounded-lg p-2 mt-1" rows={3} placeholder="Enter response message..." />
                </div>
                <div>
                  <label className="text-sm font-medium">AI Persona</label>
                  <select value={replyForm.ai_personality} onChange={e => setReplyForm({ ...replyForm, ai_personality: e.target.value })} className="w-full border rounded-lg p-2 mt-1">
                    {AI_PERSONAS.map(p => <option key={p.key} value={p.key}>{p.label} — {p.desc}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Industry Preset</label>
                  <select value={replyIndustries[0]} onChange={e => {
                    const key = e.target.value;
                    setReplyIndustries([key]);
                    const preset = INDUSTRY_REPLIES[key];
                    if (preset) setReplyForm(f => ({ ...f, response_content: preset.greeting }));
                  }} className="w-full border rounded-lg p-2 mt-1">
                    {Object.keys(INDUSTRY_REPLIES).map(k => <option key={k} value={k}>{k.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Save Auto-Reply</button>
                <button className="bg-gray-200 px-4 py-2 rounded-lg text-sm">Preview</button>
              </div>
            </div>
          </div>
        )}

        {/* COMMENTS */}
        {view === 'comments' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Comment Moderation</h2>
              <div className="flex gap-2">
                <button onClick={() => setPendingComments(prev => prev.map(c => c.status === 'pending' ? { ...c, status: 'approved' } : c))} className="bg-green-600 text-white px-3 py-1 rounded text-sm">Approve All Pending</button>
                <button onClick={() => setPendingComments(prev => prev.map(c => c.spam > 50 ? { ...c, status: 'hidden' } : c))} className="bg-red-600 text-white px-3 py-1 rounded text-sm">Hide All Spam</button>
              </div>
            </div>
            <div className="space-y-3">
              {pendingComments.map(comment => (
                <div key={comment.id} className={`bg-white rounded-xl shadow p-4 ${comment.status !== 'pending' ? 'opacity-60' : ''}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{PLATFORMS.find(p => p.key === comment.platform)?.icon}</span>
                      <span className="font-medium text-sm">{comment.author}</span>
                      <span className="text-xs text-gray-400">on {comment.platform}</span>
                    </div>
                    <div className="flex gap-1">
                      {['bg-green-100 text-green-700', 'bg-yellow-100 text-yellow-700', 'bg-red-100 text-red-700'][['positive', 'neutral', 'negative'].indexOf(comment.sentiment)].split(' ').map((c, i) => <span key={i} className={`px-2 py-1 rounded text-xs ${i === 0 ? c : ''}`}>{comment.sentiment}</span>)}
                    </div>
                  </div>
                  <p className="text-sm mt-2 text-gray-700">"{comment.text}"</p>
                  <div className="flex items-center gap-4 mt-3">
                    <div className="text-xs text-gray-500">Spam: {comment.spam}%</div>
                    <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-orange-400" style={{ width: comment.spam + '%' }} /></div>
                    <div className="text-xs text-gray-500">Toxicity: {comment.toxicity}%</div>
                    <div className="flex gap-2 ml-auto">
                      {comment.status === 'pending' && (
                        <>
                          <button onClick={() => handleApproveComment(comment.id)} className="bg-green-600 text-white px-3 py-1 rounded text-xs">Approve</button>
                          <button onClick={() => handleHideComment(comment.id)} className="bg-red-600 text-white px-3 py-1 rounded text-xs">Hide</button>
                          <button className="bg-blue-600 text-white px-3 py-1 rounded text-xs">Reply</button>
                        </>
                      )}
                      {comment.status === 'approved' && <span className="text-xs text-green-600 font-medium">✓ Approved</span>}
                      {comment.status === 'hidden' && <span className="text-xs text-red-600 font-medium">Hidden</span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DMs */}
        {view === 'dms' && (
          <div className="flex h-[calc(100vh-100px)]">
            <div className="w-80 bg-white rounded-xl shadow mr-4 flex flex-col">
              <div className="p-4 border-b">
                <h3 className="font-semibold">Conversations ({conversations.length})</h3>
                <select value={convFilter} onChange={e => setConvFilter(e.target.value)} className="w-full border rounded-lg p-2 mt-2 text-sm">
                  <option value="all">All</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div className="flex-1 overflow-y-auto">
                {filteredConvs.map(conv => (
                  <div key={conv.id} className={`p-3 border-b cursor-pointer hover:bg-gray-50 ${conv.status === 'open' ? 'bg-blue-50' : ''}`}>
                    <div className="flex items-center gap-2">
                      <span>{PLATFORMS.find(p => p.key === conv.platform)?.icon}</span>
                      <span className="font-medium text-sm flex-1">{conv.customer_name}</span>
                      {conv.unread_count > 0 && <span className="bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">{conv.unread_count}</span>}
                    </div>
                    <p className="text-xs text-gray-500 mt-1 truncate">{conv.last_message}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded ${conv.status === 'open' ? 'bg-blue-100 text-blue-700' : conv.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{conv.status}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex-1 bg-white rounded-xl shadow flex flex-col">
              <div className="p-4 border-b flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Priya Sharma</h3>
                  <p className="text-xs text-gray-500">@priya_sharma · Instagram · Active now</p>
                </div>
                <select className="border rounded-lg px-3 py-1 text-sm">
                  <option>Open</option><option>In Progress</option><option>Resolved</option><option>Escalate</option>
                </select>
              </div>
              <div className="flex-1 p-4 overflow-y-auto space-y-3">
                {['Hi, I have a question about your product', 'Sure! I\'d love to help. What would you like to know?', 'Do you have this in size M?', 'Yes! We have it in all sizes. Let me send you the link', 'Thanks! I\'ll check it out'].map((msg, i) => (
                  <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-md px-4 py-2 rounded-lg text-sm ${i % 2 === 0 ? 'bg-gray-100' : 'bg-blue-600 text-white'}`}>
                      {msg}
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4 border-t flex gap-2">
                <input className="flex-1 border rounded-lg px-4 py-2 text-sm" placeholder="Type a message..." />
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">Send</button>
              </div>
            </div>
          </div>
        )}

        {/* NURTURING */}
        {view === 'nurturing' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Lead Nurturing Sequences</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {nurturing.map(seq => (
                <div key={seq.id} className="bg-white rounded-xl shadow p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{seq.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs ${seq.active ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{seq.active ? 'Active' : 'Paused'}</span>
                  </div>
                  <div className="text-sm text-gray-600 mb-1">Trigger: {seq.trigger_event.replace(/_/g, ' ')}</div>
                  <div className="text-sm text-gray-600 mb-3">Channels: {seq.platforms.join(', ')}</div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-center">
                    <div className="p-2 bg-blue-50 rounded"><div className="font-bold">{seq.total_enrolled}</div><div className="text-gray-500">Enrolled</div></div>
                    <div className="p-2 bg-green-50 rounded"><div className="font-bold">{seq.total_completed}</div><div className="text-gray-500">Completed</div></div>
                    <div className="p-2 bg-purple-50 rounded"><div className="font-bold">{((seq.total_converted / Math.max(seq.total_enrolled, 1)) * 100).toFixed(0)}%</div><div className="text-gray-500">Conversion</div></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Create Nurturing Sequence</h3>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm font-medium">Sequence Name</label><input className="w-full border rounded-lg p-2 mt-1" placeholder="e.g., New Lead Welcome Flow" /></div>
                <div><label className="text-sm font-medium">Trigger Event</label><select className="w-full border rounded-lg p-2 mt-1"><option>new_follower</option><option>lead_captured</option><option>comment</option><option>dm</option><option>sign_up</option><option>post_interaction</option></select></div>
              </div>
              <p className="text-xs text-gray-500 mt-2">Channels: email, whatsapp, sms, push, social_dm. Steps are added after creation.</p>
            </div>
          </div>
        )}

        {/* WORKFLOWS */}
        {view === 'workflows' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Workflow Automation</h2>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">+ New Workflow</button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {workflows.map(wf => (
                <div key={wf.id} className="bg-white rounded-xl shadow p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{wf.name}</h3>
                    <span className={`px-2 py-1 rounded-full text-xs ${wf.active ? 'bg-green-100 text-green-700' : 'bg-gray-100'}`}>{wf.active ? 'Active' : 'Paused'}</span>
                  </div>
                  <div className="text-sm text-gray-600">Trigger: {wf.trigger_event}</div>
                  <div className="grid grid-cols-3 gap-2 mt-3 text-xs text-center">
                    <div className="p-2 bg-blue-50 rounded"><div className="font-bold">{wf.run_count}</div><div>Runs</div></div>
                    <div className="p-2 bg-green-50 rounded"><div className="font-bold">{wf.success_count}</div><div>Success</div></div>
                    <div className="p-2 bg-gray-50 rounded"><div className="font-bold">{wf.last_run_at}</div><div>Last Run</div></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Quick Workflow Builder</h3>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-sm font-medium">Workflow Name</label><input value={workflowName} onChange={e => setWorkflowName(e.target.value)} className="w-full border rounded-lg p-2 mt-1" placeholder="e.g., Lead to Customer" /></div>
                <div><label className="text-sm font-medium">Trigger Event</label><select value={workflowTrigger} onChange={e => setWorkflowTrigger(e.target.value)} className="w-full border rounded-lg p-2 mt-1"><option>new_follower</option><option>lead_captured</option><option>order_placed</option><option>booking_made</option><option>review_posted</option><option>cart_abandoned</option></select></div>
              </div>
              <div className="mt-4">
                <label className="text-sm font-medium">Actions (click to add):</label>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {WORKFLOW_ACTIONS.map(a => (
                    <button key={a} onClick={() => setWorkflowSteps(prev => [...prev, { action: a, delay: 0 }])} className="bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded text-xs">{a}</button>
                  ))}
                </div>
              </div>
              {workflowSteps.length > 0 && (
                <div className="mt-4">
                  <label className="text-sm font-medium">Workflow Steps:</label>
                  <div className="mt-2 space-y-2">
                    {workflowSteps.map((step, i) => (
                      <div key={i} className="flex items-center gap-2 p-2 bg-gray-50 rounded text-sm">
                        <span className="font-bold text-gray-400">{i + 1}</span>
                        <span className="font-medium">{step.action}</span>
                        <input type="number" value={step.delay} onChange={e => { const s = [...workflowSteps]; s[i] = { ...s[i], delay: parseInt(e.target.value) || 0 }; setWorkflowSteps(s); }} className="w-20 border rounded px-2 py-0.5 text-xs" placeholder="Delay(min)" />
                        <button onClick={() => setWorkflowSteps(prev => prev.filter((_, idx) => idx !== i))} className="text-red-500 text-xs">Remove</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* IMPRESSIONS */}
        {view === 'impressions' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Impression Tracking</h2>
            <div className="grid grid-cols-4 gap-4 mb-6">
              {[{ label: 'Total Impressions', value: impressions.reduce((a, i) => a + i.impressions, 0).toLocaleString(), icon: '👁️' }, { label: 'Total Reach', value: impressions.reduce((a, i) => a + i.reach, 0).toLocaleString(), icon: '📡' }, { label: 'Avg CTR', value: (impressions.reduce((a, i) => a + parseFloat(i.ctr), 0) / impressions.length).toFixed(2) + '%', icon: '👆' }, { label: 'Total Spend', value: '₹' + impressions.reduce((a, i) => a + i.spend, 0).toLocaleString(), icon: '💸' }].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5"><div className="text-2xl mb-1">{s.icon}</div><div className="text-xl font-bold">{s.value}</div><div className="text-sm text-gray-500">{s.label}</div></div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Impressions Over Time</h3>
              <div className="flex items-end gap-1 h-40">
                {impressions.slice(0, 30).map((d, i) => (
                  <div key={i} className="flex-1 bg-blue-500 hover:bg-blue-600 rounded-t relative group" style={{ height: Math.max(5, (d.impressions / 50000) * 100) + '%' }}>
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 whitespace-nowrap z-10">{d.impressions.toLocaleString()}</div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-xs text-gray-400 mt-2"><span>30 days ago</span><span>Today</span></div>
            </div>
          </div>
        )}

        {/* SENTIMENT */}
        {view === 'sentiment' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Sentiment Analysis</h2>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[{ label: 'Positive', pct: 62, color: 'bg-green-500', textColor: 'text-green-600' }, { label: 'Neutral', pct: 28, color: 'bg-yellow-400', textColor: 'text-yellow-600' }, { label: 'Negative', pct: 10, color: 'bg-red-500', textColor: 'text-red-600' }].map((s, i) => (
                <div key={i} className="bg-white rounded-xl shadow p-5">
                  <div className="text-sm text-gray-500 mb-2">{s.label}</div>
                  <div className="text-3xl font-bold mb-2">{s.pct}%</div>
                  <div className="w-full bg-gray-200 rounded-full h-4"><div className={`${s.color} h-4 rounded-full transition-all`} style={{ width: s.pct + '%' }} /></div>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Top Keywords</h3>
              <div className="flex flex-wrap gap-2">
                {['great product', 'fast delivery', 'excellent service', 'quality', 'recommend', 'love it', 'poor quality', 'delayed', 'expensive', 'friendly staff', 'amazing', 'worth it'].map((kw, i) => (
                  <span key={i} className={`px-3 py-1 rounded-full text-sm ${kw.match(/poor|delayed|expensive/) ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>{kw}</span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* COMPETITORS */}
        {view === 'competitors' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Competitor Benchmarking</h2>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">+ Add Competitor</button>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {competitors.map((c, i) => {
                const ourFollowers = 45230;
                const ourEngagement = 4.8;
                return (
                  <div key={i} className="bg-white rounded-xl shadow p-5">
                    <h3 className="font-semibold">{c.handle}</h3>
                    <div className="grid grid-cols-2 gap-2 mt-3 text-sm">
                      <div><span className="text-gray-500">Followers:</span> <span className="font-medium">{c.followers.toLocaleString()}</span></div>
                      <div><span className="text-gray-500">Engagement:</span> <span className="font-medium">{c.engagement}%</span></div>
                      <div><span className="text-gray-500">Posts:</span> <span className="font-medium">{c.posts}</span></div>
                      <div><span className="text-gray-500">Gap:</span> <span className="font-medium text-red-600">{((c.followers - ourFollowers) / ourFollowers * 100).toFixed(0)}%</span></div>
                    </div>
                    <div className="mt-3 p-2 bg-gray-50 rounded text-xs text-gray-600">Top: "{c.top_post}"</div>
                  </div>
                );
              })}
            </div>
            <div className="bg-white rounded-xl shadow p-6">
              <h3 className="font-semibold mb-4">Comparison Table</h3>
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2">Metric</th><th className="text-right py-2">You</th><th className="text-right py-2">Competitor Avg</th><th className="text-right py-2">Industry Avg</th><th className="text-right py-2">Gap</th></tr></thead>
                <tbody>
                  {[['Followers', '45,230', '52,100', '40,000', '+7,230'], ['Engagement Rate', '4.8%', '3.2%', '4.5%', '+1.6%'], ['Posts/Month', '42', '35', '30', '+12'], ['Avg Likes', '2,150', '1,670', '1,800', '+350'], ['Avg Comments', '180', '120', '140', '+40']].map((row, i) => (
                    <tr key={i} className="border-b"><td className="py-2">{row[0]}</td><td className="text-right py-2 font-medium">{row[1]}</td><td className="text-right py-2">{row[2]}</td><td className="text-right py-2 text-gray-500">{row[3]}</td><td className={`text-right py-2 font-medium ${parseInt(row[4]) > 0 ? 'text-green-600' : 'text-red-600'}`}>{row[4]}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CONTENT AI */}
        {view === 'content-ai' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">AI Content Generator</h2>
            <div className="flex gap-2 mb-6">
              <input value={topicInput} onChange={e => setTopicInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleGenerateContent()} className="flex-1 border rounded-lg px-4 py-2" placeholder="Enter a topic, e.g., 'Summer Sale 2025'" />
              <button onClick={handleGenerateContent} className="bg-purple-600 text-white px-6 py-2 rounded-lg text-sm">✨ Generate</button>
            </div>
            <div className="space-y-4">
              {contentSuggestions.map(s => (
                <div key={s.id} className="bg-white rounded-xl shadow p-6">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{s.topic}</h3>
                    <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">Best: {s.best_platform} · Est. {s.estimated}% engagement</span>
                  </div>
                  <p className="text-gray-700 mb-3">{s.caption}</p>
                  <div className="flex flex-wrap gap-1 mb-3">{s.hashtags.map((h, i) => <span key={i} className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs">#{h.replace('#', '')}</span>)}</div>
                  <div className="flex gap-2">
                    <button className="bg-green-600 text-white px-3 py-1 rounded text-xs">Use This</button>
                    <button className="bg-gray-200 px-3 py-1 rounded text-xs">Save</button>
                    <button className="bg-gray-200 px-3 py-1 rounded text-xs">Regenerate</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* INSIGHTS */}
        {view === 'insights' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">AI Insights Reports</h2>
              <button className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">+ Generate Report</button>
            </div>
            {insightsReports.map(report => (
              <div key={report.id} className="bg-white rounded-xl shadow p-6 mb-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-lg">Performance Report — {report.period}</h3>
                  <span className="text-xs text-gray-500">Generated today</span>
                </div>
                <div className="bg-blue-50 rounded-lg p-4 mb-4">
                  <h4 className="font-medium text-sm text-blue-900 mb-2">🤖 AI Summary</h4>
                  <p className="text-sm text-blue-800">{report.summary}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-sm mb-2">Key Insights</h4>
                    <ul className="space-y-1">{report.insights.map((ins, i) => <li key={i} className="text-sm text-gray-600 flex items-start gap-2"><span className="text-blue-500">•</span>{ins}</li>)}</ul>
                  </div>
                  <div>
                    <h4 className="font-medium text-sm mb-2">Recommendations</h4>
                    <ul className="space-y-1">{report.recommendations.map((rec, i) => <li key={i} className="text-sm text-gray-600 flex items-start gap-2"><span className="text-green-500">✓</span>{rec}</li>)}</ul>
                  </div>
                </div>
                <div className="mt-4 p-3 bg-yellow-50 rounded">
                  <h4 className="font-medium text-sm text-yellow-800 mb-1">⚠️ Anomalies Detected</h4>
                  <p className="text-sm text-yellow-700">{report.anomalies[0]}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* WEBHOOKS */}
        {view === 'webhooks' && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Webhook Events</h2>
            <div className="bg-white rounded-xl shadow p-6">
              <table className="w-full text-sm">
                <thead><tr className="border-b"><th className="text-left py-2">Event Type</th><th className="text-left py-2">Platform</th><th className="text-left py-2">Status</th><th className="text-left py-2">Received At</th></tr></thead>
                <tbody>
                  {[{ type: 'post.created', platform: 'facebook', status: 'processed', time: '2 min ago' }, { type: 'comment.created', platform: 'instagram', status: 'processed', time: '5 min ago' }, { type: 'message.created', platform: 'whatsapp', status: 'processed', time: '8 min ago' }, { type: 'follow.created', platform: 'twitter', status: 'pending', time: '10 min ago' }, { type: 'like.created', platform: 'facebook', status: 'processed', time: '15 min ago' }].map((e, i) => (
                    <tr key={i} className="border-b"><td className="py-2 font-medium">{e.type}</td><td className="py-2">{PLATFORMS.find(p => p.key === e.platform)?.icon} {e.platform}</td><td className="py-2"><span className={`px-2 py-0.5 rounded text-xs ${e.status === 'processed' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>{e.status}</span></td><td className="py-2 text-gray-500">{e.time}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PLACEHOLDERS for remaining views */}
        {(view === 'nurturing' || view === 'workflows' || view === 'impressions' || view === 'sentiment' || view === 'competitors' || view === 'content-ai' || view === 'insights' || view === 'webhooks') && false ? null : null}
      </main>
    </div>
  );
}
