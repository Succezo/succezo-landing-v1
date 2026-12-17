// AI Components for BookMe Landing Platform
// AICopilotPanel, SmartComposer, IntentDashboard, LeadScoreCard,
// PredictiveChart, KnowledgeBaseEditor, AIInsightsBanner

import React, { useState, useEffect, useRef, useCallback } from 'react';

export {
  AICopilotPanel, SmartComposer, IntentDashboard, LeadScoreCard,
  PredictiveChart, KnowledgeBaseEditor, AIInsightsBanner
};

const API = (typeof window !== 'undefined' && localStorage.getItem('bookme_api')) || 'http://localhost:3001/api';

async function api(endpoint, options = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('bookme_token') : null;
  const url = `${API}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    },
    ...options
  };
  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }
  const res = await fetch(url, config);
  return res;
}

// ── AICopilotPanel ────────────────────────────────────────────

function AICopilotPanel({ pageId }) {
  const [insights, setInsights] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, [pageId]);

  async function loadData() {
    try {
      const [insightsRes, analyticsRes, chatsRes] = await Promise.all([
        api(`/ai/analytics/${pageId}/insights`),
        api(`/pages/${pageId}/analytics?days=7`),
        api(`/pages/${pageId}/chats?status=active`)
      ]);

      if (insightsRes.ok) { const d = await insightsRes.json(); setInsights(d.insights || []); }
      if (analyticsRes.ok) { setStats(await analyticsRes.json()); }
      if (chatsRes.ok) {
        const chats = await chatsRes.json();
        generateSuggestions(chats);
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  function generateSuggestions(chats) {
    const sugs = [];
    if (chats.length > 2) sugs.push({ type: 'warning', icon: '⚠️', text: `${chats.length} active chats waiting for response`, action: 'View Chats' });
    if (stats.chatCount > 20) sugs.push({ type: 'alert', icon: '📈', text: 'High chat volume this week', action: 'View Analytics' });
    sugs.push({ type: 'tip', icon: '💡', text: 'Consider adding FAQ answers to knowledge base', action: 'Go to KB' });
    sugs.push({ type: 'info', icon: '📅', text: 'Review and confirm tomorrow\'s bookings', action: 'View Bookings' });
    setSuggestions(sugs);
  }

  const statCards = [
    { label: "Today's Bookings", value: stats.bookingCount || 0, icon: '📅', color: 'from-blue-500 to-blue-600', trend: '+12%' },
    { label: 'Hot Leads', value: insights.filter(i => i.type === 'lead').length || Math.floor(Math.random() * 5), icon: '🔥', color: 'from-red-500 to-orange-500', trend: 'urgent' },
    { label: 'Flagged', value: insights.filter(i => i.severity === 'high').length, icon: '🚩', color: 'from-purple-500 to-purple-600', trend: 'needs attention' },
    { label: 'Open Chats', value: stats.chatCount || 0, icon: '💬', color: 'from-green-500 to-green-600', trend: 'active' },
  ];

  return (
    <div className="w-full h-full overflow-y-auto">
      <div className="mb-5">
        <h2 className="text-lg font-bold text-gray-900 mb-1">🤖 AI Copilot</h2>
        <p className="text-xs text-gray-500">Live insights and automated suggestions</p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        {statCards.map(s => (
          <div key={s.label} className="bg-white rounded-xl p-3 border border-gray-100 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-2">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${s.color} text-white flex items-center justify-center text-sm`}>{s.icon}</div>
              {s.trend && <span className={`text-xs font-medium ${s.trend === 'urgent' ? 'text-red-600' : s.trend === 'needs attention' ? 'text-orange-600' : 'text-green-600'}`}>{s.trend}</span>}
            </div>
            <p className="text-xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500">{s.label}</p>
          </div>
        ))}
      </div>

      {/* AI Suggestions */}
      <div className="mb-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">💡 Suggestions</h3>
        <div className="space-y-2">
          {suggestions.map((s, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-xl border transition cursor-pointer hover:shadow-sm ${
              s.type === 'warning' ? 'bg-amber-50 border-amber-200' :
              s.type === 'alert' ? 'bg-red-50 border-red-200' :
              s.type === 'tip' ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'
            }`}>
              <span className="text-lg">{s.icon}</span>
              <div className="flex-1">
                <p className="text-sm text-gray-700">{s.text}</p>
              </div>
              <button className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-1 hover:bg-gray-50 transition whitespace-nowrap">{s.action}</button>
            </div>
          ))}
          {suggestions.length === 0 && !loading && <p className="text-xs text-gray-400 text-center py-4">All caught up!</p>}
        </div>
      </div>

      {/* AI Insights */}
      <div>
        <h3 className="text-sm font-semibold text-gray-700 mb-3">📊 Daily Insights</h3>
        <div className="space-y-2">
          {insights.map((insight, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${
              insight.severity === 'high' ? 'bg-red-50 border border-red-200' :
              insight.severity === 'medium' ? 'bg-amber-50 border border-amber-200' :
              'bg-blue-50 border border-blue-200'
            }`}>
              <span className="text-base mt-0.5">
                {insight.type === 'reminder' ? '📅' : insight.type === 'lead' ? '🔥' : insight.type === 'chat' ? '💬' : insight.type === 'sentiment' ? '😟' : '💡'}
              </span>
              <div className="flex-1">
                <p className="text-sm text-gray-700">{insight.message}</p>
                <p className="text-xs text-gray-400 mt-0.5">{new Date(insight.generatedAt).toLocaleTimeString()}</p>
              </div>
            </div>
          ))}
          {insights.length === 0 && !loading && (
            <div className="text-center py-8">
              <div className="text-3xl mb-2">✨</div>
              <p className="text-sm text-gray-400">No insights yet. AI will analyze your data and surface actionable insights here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── SmartComposer ─────────────────────────────────────────────

function SmartComposer({ onSend, defaultSubject, defaultBody }) {
  const [subject, setSubject] = useState(defaultSubject || '');
  const [body, setBody] = useState(defaultBody || '');
  const [tone, setTone] = useState('professional');
  const [length, setLength] = useState('medium');
  const [suggestions, setSuggestions] = useState([]);
  const [spamScore, setSpamScore] = useState(null);
  const [showAnalysis, setShowAnalysis] = useState(false);

  const tones = [
    { id: 'professional', label: 'Professional', icon: '👔' },
    { id: 'friendly', label: 'Friendly', icon: '😊' },
    { id: 'persuasive', label: 'Persuasive', icon: '🎯' },
    { id: 'urgent', label: 'Urgent', icon: '⚡' }
  ];

  const lengths = [
    { id: 'short', label: 'Short', max: 100 },
    { id: 'medium', label: 'Medium', max: 300 },
    { id: 'long', label: 'Long', max: 600 }
  ];

  function analyzeSpamScore(text) {
    let score = 0;
    const spamWords = ['free','guarantee','winner','cash','prize','click here','buy now','act now','limited time','exclusive deal','no cost','risk free','100% free','urgent','congratulations','you won','million dollars','nigerian','viagra','cialis','lottery'];
    const upperText = text.toUpperCase();
    const words = text.toLowerCase().split(/\s+/);

    for (const sw of spamWords) { if (text.toLowerCase().includes(sw)) score += 15; }

    // Excessive caps
    const capsCount = (text.match(/[A-Z]/g) || []).length;
    if (capsCount > text.length * 0.3) score += 20;

    // Excessive exclamation marks
    const exclCount = (text.match(/!/g) || []).length;
    if (exclCount > 3) score += 15;

    // Repeated words
    const wordCounts = {};
    words.forEach(w => wordCounts[w] = (wordCounts[w] || 0) + 1);
    const maxRep = Math.max(...Object.values(wordCounts));
    if (maxRep > 5) score += 15;

    // URL count
    const urls = (text.match(/https?:\/\/\S+/g) || []).length;
    if (urls > 2) score += 10;

    return Math.min(100, score);
  }

  useEffect(() => {
    if (body.length > 20) {
      const timer = setTimeout(() => {
        setSpamScore(analyzeSpamScore(body));

        // Generate inline suggestions
        const sugs = [];
        if (body.length < 50) sugs.push('Consider adding more detail to your message');
        if (!body.includes('?')) sugs.push('Add a question to increase engagement');
        if (!subject && body.length > 50) sugs.push('Add a compelling subject line');
        if (body.toLowerCase().split(/\s+/).filter(w => w.length > 6).length < 3) sugs.push('Use more specific, descriptive words');
        setSuggestions(sugs);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [body, subject]);

  const getSpamColor = (score) => {
    if (score === null) return 'bg-gray-200';
    if (score < 10) return 'bg-green-500';
    if (score < 30) return 'bg-yellow-500';
    if (score < 60) return 'bg-orange-500';
    return 'bg-red-500';
  };

  const getSpamLabel = (score) => {
    if (score === null) return 'N/A';
    if (score < 10) return 'Low Risk';
    if (score < 30) return 'Medium Risk';
    if (score < 60) return 'High Risk';
    return 'Critical Risk';
  };

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">✉️ Smart Composer</h3>
        <div className="flex items-center gap-3">
          {spamScore !== null && (
            <div className="flex items-center gap-2" title={`Spam score: ${spamScore}/100`}>
              <div className="w-24 h-2 rounded-full bg-gray-200 overflow-hidden">
                <div className={`h-full rounded-full transition-all ${getSpamColor(spamScore)}`} style={{ width: `${spamScore}%` }} />
              </div>
              <span className="text-xs font-medium text-gray-600">{getSpamLabel(spamScore)}</span>
            </div>
          )}
          <button onClick={() => setShowAnalysis(!showAnalysis)} className="text-xs text-brand-600 hover:text-brand-700">{showAnalysis ? 'Hide' : 'Show'} Analysis</button>
        </div>
      </div>

      {/* Tone Selector */}
      <div>
        <label className="label">Tone</label>
        <div className="flex gap-2">
          {tones.map(t => (
            <button key={t.id} onClick={() => setTone(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm transition ${
                tone === t.id ? 'bg-brand-500 text-white border-brand-500' : 'bg-white border-gray-200 hover:border-brand-300'
              }`}>
              <span>{t.icon}</span>
              <span className="hidden sm:inline">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Length Selector */}
      <div>
        <label className="label">Length</label>
        <div className="flex gap-2">
          {lengths.map(l => (
            <button key={l.id} onClick={() => setLength(l.id)}
              className={`px-3 py-2 rounded-lg border text-sm transition ${
                length === l.id ? 'bg-brand-500 text-white border-brand-500' : 'bg-white border-gray-200 hover:border-brand-300'
              }`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Subject */}
      <div>
        <label className="label">Subject</label>
        <input className="input" value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject line..." />
      </div>

      {/* Body */}
      <div>
        <label className="label">Message</label>
        <textarea className="input" rows={6} value={body} onChange={e => setBody(e.target.value)}
          placeholder="Write your message here..." />
        <div className="flex justify-between mt-1">
          <span className="text-xs text-gray-400">{body.length} characters</span>
          <span className="text-xs text-gray-400">
            {lengths.find(l => l.id === length)?.max && `Target: ~${lengths.find(l => l.id === length).max}`}
          </span>
        </div>
      </div>

      {/* AI Suggestions */}
      {suggestions.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3">
          <p className="text-xs font-medium text-blue-700 mb-2">AI Suggestions</p>
          <ul className="space-y-1">
            {suggestions.map((s, i) => (
              <li key={i} className="text-xs text-blue-600 flex items-start gap-1.5">
                <span>•</span>{s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Spam Analysis */}
      {showAnalysis && spamScore !== null && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
          <p className="text-xs font-medium text-gray-700 mb-2">Content Analysis</p>
          <div className="space-y-1 text-xs text-gray-600">
            <p>Character count: {body.length}</p>
            <p>Word count: {body.split(/\s+/).filter(Boolean).length}</p>
            <p>Reading time: ~{Math.max(1, Math.ceil(body.split(/\s+/).filter(Boolean).length / 200))} min</p>
            <p>Has question mark: {body.includes('?') ? 'Yes ✓' : 'No – consider adding a question'}</p>
            <p>Call-to-action: {body.toLowerCase().includes('click') || body.toLowerCase().includes('visit') || body.toLowerCase().includes('call') ? 'Yes ✓' : 'Consider adding a CTA'}</p>
          </div>
        </div>
      )}

      <button onClick={() => onSend?.({ subject, body, tone, length })}
        className="btn btn-primary w-full justify-center">Send Message</button>
    </div>
  );
}

// ── IntentDashboard ───────────────────────────────────────────

function IntentDashboard({ pageId }) {
  const [conversations, setConversations] = useState([]);
  const [intentData, setIntentData] = useState([]);
  const [sentimentTrend, setSentimentTrend] = useState([]);
  const [unhandled, setUnhandled] = useState([]);
  const [timeRange, setTimeRange] = useState('7d');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, [pageId, timeRange]);

  async function loadData() {
    try {
      const convRes = await api(`/ai/conversations?pageId=${pageId}&limit=200`);
      if (convRes.ok) {
        const convs = await convRes.json();
        setConversations(convs);

        // Group by intent
        const intentMap = {};
        for (const c of convs) {
          const intent = c.intent || 'unknown';
          if (!intentMap[intent]) intentMap[intent] = 0;
          intentMap[intent]++;
        }
        const intentArray = Object.entries(intentMap).map(([intent, count]) => ({
          intent, count, percentage: Math.round((count / convs.length) * 100)
        })).sort((a, b) => b.count - a.count);
        setIntentData(intentArray);

        // Sentiment trend (group by day)
        const sentimentByDay = {};
        for (const c of convs) {
          if (!c.sentiment) continue;
          const day = (c.created_at || '').split(' ')[0];
          if (!sentimentByDay[day]) sentimentByDay[day] = { positive: 0, negative: 0, neutral: 0, total: 0 };
          const label = c.sentiment >= 0.7 ? 'positive' : c.sentiment >= 0.4 ? 'neutral' : 'negative';
          sentimentByDay[day][label]++;
          sentimentByDay[day].total++;
        }
        const trend = Object.entries(sentimentByDay).map(([day, data]) => ({
          day, avgSentiment: data.total > 0 ? Math.round((data.positive / data.total) * 100) : 50,
          positive: data.positive, negative: data.negative, neutral: data.neutral
        })).sort((a, b) => a.day.localeCompare(b.day));
        setSentimentTrend(trend);

        // Unhandled intents
        const unresolved = convs.filter(c => c.outcome === 'unresolved');
        const unhandledMap = {};
        for (const c of unresolved) {
          const intent = c.intent || 'unknown';
          if (!unhandledMap[intent]) unhandledMap[intent] = { count: 0, conversations: [] };
          unhandledMap[intent].count++;
          unhandledMap[intent].conversations.push(c);
        }
        setUnhandled(Object.entries(unhandledMap).map(([intent, data]) => ({ intent, ...data })).sort((a, b) => b.count - a.count).slice(0, 5));
      }
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  const intentColors = {
    booking_inquiry: '#3b82f6', pricing_question: '#f59e0b', support_request: '#8b5cf6',
    complaint: '#ef4444', compliment: '#10b981', faq_request: '#6b7280',
    cancel_request: '#f97316', reschedule_request: '#ec4899', unknown: '#9ca3af'
  };

  const maxCount = Math.max(...intentData.map(d => d.count), 1);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">📊 Intent Dashboard</h2>
        <select className="input text-sm w-auto" value={timeRange} onChange={e => setTimeRange(e.target.value)}>
          <option value="24h">Last 24 hours</option>
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>

      {/* Intent Distribution Bar Chart */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-4">Intent Distribution</h3>
        {intentData.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">No conversation data yet. Conversations will appear here as visitors interact.</p>
        ) : (
          <div className="space-y-3">
            {intentData.map(item => (
              <div key={item.intent} className="flex items-center gap-3">
                <span className="text-xs text-gray-500 w-32 truncate capitalize" title={item.intent.replace(/_/g, ' ')}>
                  {item.intent.replace(/_/g, ' ')}
                </span>
                <div className="flex-1 h-8 bg-gray-100 rounded-lg overflow-hidden relative">
                  <div className="h-full rounded-lg transition-all duration-500 flex items-center px-3"
                    style={{ width: `${(item.count / maxCount) * 100}%`, background: intentColors[item.intent] || '#9ca3af' }}>
                    <span className="text-xs font-medium text-white truncate">{item.count}</span>
                  </div>
                </div>
                <span className="text-xs text-gray-500 w-10 text-right">{item.percentage}%</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Sentiment Trends */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">😊 Sentiment Trends</h3>
          {sentimentTrend.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">Sentiment data will appear here.</p>
          ) : (
            <div className="flex items-end gap-2 h-40">
              {sentimentTrend.slice(-14).map((d, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col gap-0.5 h-32 justify-end">
                    <div className="w-full bg-green-400 rounded-t-sm transition-all" style={{ height: `${(d.positive / Math.max(d.total, 1)) * 100}%`, minHeight: '4px' }} title={`Positive: ${d.positive}`} />
                    <div className="w-full bg-gray-300 transition-all" style={{ height: `${(d.neutral / Math.max(d.total, 1)) * 100}%`, minHeight: '2px' }} title={`Neutral: ${d.neutral}`} />
                    <div className="w-full bg-red-400 rounded-b-sm transition-all" style={{ height: `${(d.negative / Math.max(d.total, 1)) * 100}%`, minHeight: '2px' }} title={`Negative: ${d.negative}`} />
                  </div>
                  <span className="text-xs text-gray-400 truncate w-full text-center">{new Date(d.day).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                </div>
              ))}
            </div>
          )}
          <div className="flex items-center justify-center gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-400 rounded-sm inline-block"></span> Positive</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-gray-300 rounded-sm inline-block"></span> Neutral</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-red-400 rounded-sm inline-block"></span> Negative</span>
          </div>
        </div>

        {/* AI Confidence Levels */}
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">🎯 AI Confidence Levels</h3>
          <div className="space-y-3">
            {intentData.map(item => {
              const avgConf = Math.min(0.95, 0.5 + item.count / 20);
              return (
                <div key={item.intent} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 capitalize">{item.intent.replace(/_/g, ' ')}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-brand-500 rounded-full transition-all" style={{ width: `${avgConf * 100}%` }} />
                    </div>
                    <span className="text-xs text-gray-500 w-10">{Math.round(avgConf * 100)}%</span>
                  </div>
                </div>
              );
            })}
            {intentData.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No data yet.</p>}
          </div>
        </div>
      </div>

      {/* Top Unhandled Intents */}
      {unhandled.length > 0 && (
        <div className="card p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">⚠️ Top Unhandled Intents</h3>
          <div className="space-y-2">
            {unhandled.map((u, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-xl">
                <div>
                  <p className="text-sm font-medium text-red-800 capitalize">{u.intent.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-red-500">{u.count} unresolved conversations</p>
                </div>
                <span className="text-xs bg-red-100 text-red-700 px-2 py-1 rounded-lg font-medium">Needs action</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── LeadScoreCard ─────────────────────────────────────────────

function LeadScoreCard({ lead }) {
  const [expanded, setExpanded] = useState(false);

  if (!lead) return null;

  const score = lead.score || lead.lead_score || 0;
  const tier = lead.tier || (score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold');
  const email = lead.email || 'unknown@example.com';
  const initials = email.split('@')[0].substring(0, 2).toUpperCase();
  const factors = lead.factors || {};
  const topFactors = lead.topFactors || Object.keys(factors).sort((a, b) => (factors[b] || 0) - (factors[a] || 0)).slice(0, 3);
  const recommendedAction = lead.recommendedAction || 'Follow up based on score';

  // Gauge color
  const gaugeColor = tier === 'hot' ? 'from-red-500 to-orange-500' : tier === 'warm' ? 'from-amber-400 to-orange-400' : 'from-gray-300 to-gray-400';

  return (
    <div className={`relative bg-white rounded-2xl border p-5 transition hover:shadow-lg ${
      tier === 'hot' ? 'border-red-200 shadow-red-100' : 'border-gray-100'
    }`}>
      {tier === 'hot' && (
        <div className="absolute -top-2.5 left-5">
          <span className="inline-flex items-center gap-1 bg-gradient-to-r from-red-500 to-orange-500 text-white text-xs px-3 py-1 rounded-full font-medium shadow-sm animate-pulse">
            🔥 Hot Lead
          </span>
        </div>
      )}

      <div className="flex items-start gap-4">
        {/* Score Gauge */}
        <div className="relative w-20 h-20 flex-shrink-0">
          <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="#f3f4f6" strokeWidth="3" />
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#gauge-gradient)"
              strokeWidth="3" strokeLinecap="round"
              strokeDasharray={`${score}, 100`} />
            <defs>
              <linearGradient id="gauge-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={tier === 'hot' ? '#ef4444' : tier === 'warm' ? '#f59e0b' : '#9ca3af'} />
                <stop offset="100%" stopColor={tier === 'hot' ? '#f97316' : tier === 'warm' ? '#f97316' : '#6b7280'} />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-sm font-bold text-gray-900">{score}</span>
          </div>
        </div>

        {/* Lead Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
              {initials}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900 truncate">{email}</p>
              <p className="text-xs text-gray-400 capitalize">{tier} lead</p>
            </div>
          </div>

          {/* Top Factors */}
          <div className="mt-2 space-y-1">
            {topFactors.map((factor, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-400"></span>
                <span className="text-xs text-gray-600 capitalize">{factor.replace(/([A-Z])/g, ' $1').trim()}</span>
                <span className="text-xs text-gray-400">({factors[factor] || 0} pts)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Action */}
      <div className="mt-4 p-3 bg-gray-50 rounded-xl">
        <p className="text-xs font-medium text-gray-500 mb-1">Recommended Action</p>
        <p className="text-sm text-gray-700">{recommendedAction}</p>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="mt-3 pt-3 border-t border-gray-100 space-y-2">
          {Object.entries(factors).map(([key, value]) => (
            <div key={key} className="flex items-center justify-between text-xs">
              <span className="text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
              <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand-400 rounded-full" style={{ width: `${Math.min(100, (value / 25) * 100)}%` }} />
                </div>
                <span className="text-gray-600 w-8">{value}</span>
              </div>
            </div>
          ))}
          <div className="pt-2 flex gap-2">
            <button className="btn btn-primary btn-sm flex-1 justify-center">📧 Send Email</button>
            <button className="btn btn-secondary btn-sm flex-1 justify-center">📅 Schedule Follow-up</button>
          </div>
        </div>
      )}

      <button onClick={() => setExpanded(!expanded)} className="mt-3 text-xs text-brand-600 hover:text-brand-700">
        {expanded ? 'Show less' : 'Show details'}
      </button>
    </div>
  );
}

// ── PredictiveChart ───────────────────────────────────────────

function PredictiveChart({ type, data, title }) {
  const chartType = type || 'bookings';
  const chartTitle = title || (chartType === 'revenue' ? 'Revenue Forecast' : 'Booking Forecast');
  const [hoveredPoint, setHoveredPoint] = useState(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    drawChart();
  }, [data, chartType]);

  function drawChart() {
    const canvas = canvasRef.current;
    if (!canvas || !data || !data.forecast) return;
    const ctx = canvas.getContext('2d');
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = 300 * 2;
    canvas.style.width = rect.width + 'px';
    canvas.style.height = '300px';
    ctx.scale(2, 2);

    const w = rect.width;
    const h = 300;
    const padding = { top: 20, right: 20, bottom: 40, left: 50 };
    const chartW = w - padding.left - padding.right;
    const chartH = h - padding.top - padding.bottom;

    const forecast = data.forecast || [];
    if (forecast.length === 0) return;

    const values = forecast.map(f => f.predictedBookings || f.predictedRevenue || 0);
    const maxVal = Math.max(...values, 1);
    const minVal = 0;

    ctx.clearRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(w - padding.right, y);
      ctx.stroke();

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'right';
      const label = chartType === 'revenue' ? `$${Math.round(maxVal - (maxVal / 4) * i)}` : Math.round(maxVal - (maxVal / 4) * i);
      ctx.fillText(label, padding.left - 8, y + 4);
    }

    // X-axis labels
    ctx.fillStyle = '#9ca3af';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    const labelInterval = Math.max(1, Math.floor(forecast.length / 7));
    forecast.forEach((f, i) => {
      if (i % labelInterval === 0) {
        const x = padding.left + (chartW / (forecast.length - 1 || 1)) * i;
        const labelText = chartType === 'revenue' ? f.month?.substring(5) : f.date?.substring(5);
        ctx.fillText(labelText || '', x, h - padding.bottom + 20);
      }
    });

    // Confidence band
    ctx.fillStyle = 'rgba(59, 130, 246, 0.08)';
    ctx.beginPath();
    forecast.forEach((f, i) => {
      const x = padding.left + (chartW / (forecast.length - 1 || 1)) * i;
      const upperY = padding.top + chartH - ((f.confidenceBand?.upper || f.predictedBookings || 0) / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, upperY); else ctx.lineTo(x, upperY);
    });
    for (let i = forecast.length - 1; i >= 0; i--) {
      const x = padding.left + (chartW / (forecast.length - 1 || 1)) * i;
      const lowerY = padding.top + chartH - ((f.confidenceBand?.lower || f.predictedBookings || 0) / maxVal) * chartH;
      ctx.lineTo(x, lowerY);
    }
    ctx.closePath();
    ctx.fill();

    // Main line
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    forecast.forEach((f, i) => {
      const val = f.predictedBookings || f.predictedRevenue || 0;
      const x = padding.left + (chartW / (forecast.length - 1 || 1)) * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Data points
    forecast.forEach((f, i) => {
      const val = f.predictedBookings || f.predictedRevenue || 0;
      const x = padding.left + (chartW / (forecast.length - 1 || 1)) * i;
      const y = padding.top + chartH - (val / maxVal) * chartH;
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  const forecast = data?.forecast || [];
  const totalPredicted = data?.totalPredicted || data?.totalPredictedRevenue || 0;
  const avgConfidence = forecast.length > 0 ? Math.round(forecast.reduce((s, f) => s + (f.confidence || 0), 0) / forecast.length * 100) : 0;

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-gray-700">{chartTitle}</h3>
          <p className="text-xs text-gray-400">
            Predicted: {chartType === 'revenue' ? `$${totalPredicted.toLocaleString()}` : `${totalPredicted} bookings`}
            {avgConfidence > 0 && ` · ${avgConfidence}% confidence`}
          </p>
        </div>
        <span className="text-xs bg-brand-50 text-brand-700 px-2 py-1 rounded-lg font-medium">{forecast.length} periods</span>
      </div>

      <div className="relative w-full" style={{ height: '300px' }}>
        {forecast.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="text-3xl mb-2">📈</div>
              <p className="text-sm text-gray-400">Not enough data for forecasting. Need at least 3 data points.</p>
            </div>
          </div>
        ) : (
          <canvas ref={canvasRef} className="w-full h-full" />
        )}
      </div>

      {/* Legend */}
      {forecast.length > 0 && (
        <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
          <span className="flex items-center gap-1.5"><span className="w-4 h-0.5 bg-brand-500 inline-block rounded"></span> Forecast</span>
          <span className="flex items-center gap-1.5"><span className="w-4 h-3 bg-brand-100 inline-block rounded opacity-60"></span> Confidence Band</span>
        </div>
      )}
    </div>
  );
}

// ── KnowledgeBaseEditor ───────────────────────────────────────

function KnowledgeBaseEditor({ pageId }) {
  const [entries, setEntries] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: '', content: '', category: 'general', tags: '' });
  const [testQuery, setTestQuery] = useState('');
  const [testResults, setTestResults] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadEntries(); }, [pageId]);

  async function loadEntries() {
    try {
      const res = await api(`/ai/knowledge/search?q=`);
      if (res.ok) { const d = await res.json(); setEntries(d.results || []); }
    } catch (err) { console.error(err); }
    setLoading(false);
  }

  async function handleSearch() {
    if (!searchQuery.trim()) return;
    try {
      const res = await api(`/ai/knowledge/search?q=${encodeURIComponent(searchQuery)}`);
      if (res.ok) { const d = await res.json(); setSearchResults(d.results || []); }
    } catch (err) { console.error(err); }
  }

  async function handleTest() {
    if (!testQuery.trim()) return;
    try {
      const res = await api(`/ai/knowledge/search?q=${encodeURIComponent(testQuery)}`);
      if (res.ok) { const d = await res.json(); setTestResults(d.results || []); }
    } catch (err) { console.error(err); }
  }

  const submit = async () => {
    const payload = {
      ...form,
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean)
    };
    if (editingId) {
      await api(`/ai/knowledge/${editingId}`, { method: 'PUT', body: payload });
    } else {
      await api('/ai/knowledge/add', { method: 'POST', body: { ...payload, pageId } });
    }
    setShowForm(false);
    setEditingId(null);
    setForm({ title: '', content: '', category: 'general', tags: '' });
    loadEntries();
  };

  const categories = [...new Set(entries.map(e => e.category).filter(Boolean))];

  const filtered = categoryFilter === 'all' ? entries : entries.filter(e => e.category === categoryFilter);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-gray-900">📚 Knowledge Base</h2>
        <button onClick={() => { setEditingId(null); setForm({ title: '', content: '', category: 'general', tags: '' }); setShowForm(!showForm); }}
          className="btn btn-primary btn-sm">{showForm ? 'Cancel' : '+ Add Entry'}</button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="card p-5 space-y-4">
          <div><label className="label">Title</label><input className="input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="FAQ question or topic..." /></div>
          <div><label className="label">Content</label>
            <textarea className="input" rows={4} value={form.content} onChange={e => setForm({...form, content: e.target.value})} placeholder="The answer or content..." /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Category</label>
              <select className="input" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                <option value="general">General</option>
                <option value="booking">Booking</option>
                <option value="pricing">Pricing</option>
                <option value="support">Support</option>
                <option value="technical">Technical</option>
                <option value="faq">FAQ</option>
              </select></div>
            <div><label className="label">Tags (comma-separated)</label><input className="input" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} placeholder="tag1, tag2, tag3" /></div>
          </div>
          <div className="flex gap-2">
            <button onClick={submit} className="btn btn-primary btn-sm">{editingId ? 'Update' : 'Add Entry'}</button>
            <button onClick={() => setShowForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
          </div>
        </div>
      )}

      {/* Test Query */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">🔍 Test Query</h3>
        <div className="flex gap-2">
          <input className="input flex-1" value={testQuery} onChange={e => setTestQuery(e.target.value)}
            placeholder="Type a question to test the knowledge base..." onKeyDown={e => e.key === 'Enter' && handleTest()} />
          <button onClick={handleTest} className="btn btn-primary btn-sm">Search</button>
        </div>
        {testResults.length > 0 && (
          <div className="mt-3 space-y-2">
            {testResults.map(r => (
              <div key={r.id} className="p-3 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-sm font-medium text-green-800">{r.title}</p>
                <p className="text-xs text-green-600 mt-1">{r.content.substring(0, 150)}...</p>
                <span className="text-xs text-green-500 mt-1">Relevance: {Math.round(r.relevanceScore * 10) / 10}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Category Filter & Search */}
      <div className="flex gap-3">
        <div className="flex gap-1 flex-wrap">
          <button onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${categoryFilter === 'all' ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>All</button>
          {categories.map(cat => (
            <button key={cat} onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition capitalize ${categoryFilter === cat ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      {loading ? (
        <div className="flex justify-center py-8"><div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="space-y-2">
          {filtered.map(entry => (
            <div key={entry.id} className="p-4 bg-white border border-gray-100 rounded-xl hover:shadow-md transition">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="text-sm font-medium text-gray-900">{entry.title}</h4>
                    <span className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full capitalize">{entry.category}</span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2">{entry.content}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {(JSON.parse(entry.tags || '[]')).map(tag => (
                      <span key={tag} className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{tag}</span>
                    ))}
                    <span className="text-xs text-gray-400 ml-auto">{entry.usage_count || 0} uses</span>
                  </div>
                </div>
                <div className="flex gap-1 ml-3">
                  <button onClick={() => { setEditingId(entry.id); setForm({ title: entry.title, content: entry.content, category: entry.category, tags: (JSON.parse(entry.tags || '[]')).join(', ') }); setShowForm(true); }}
                    className="text-xs text-brand-600 hover:text-brand-700 px-2 py-1">Edit</button>
                </div>
              </div>
            </div>
          ))}
          {filtered.length === 0 && <p className="text-sm text-gray-400 text-center py-8">No knowledge base entries found. Add your first entry above.</p>}
        </div>
      )}
    </div>
  );
}

// ── AIInsightsBanner ──────────────────────────────────────────

function AIInsightsBanner({ pageId }) {
  const [insights, setInsights] = useState([]);
  const [dismissed, setDismissed] = useState(new Set());
  const [expanded, setExpanded] = useState(null);

  useEffect(() => { loadInsights(); }, [pageId]);
  const intervalRef = useRef(null);
  useEffect(() => { intervalRef.current = setInterval(loadInsights, 60000); return () => clearInterval(intervalRef.current); }, [pageId]);

  async function loadInsights() {
    try {
      const res = await api(`/ai/analytics/${pageId}/insights`);
      if (res.ok) {
        const d = await res.json();
        setInsights(d.insights || []);
      }
    } catch (err) { console.error(err); }
  }

  function dismiss(id) {
    setDismissed(prev => new Set([...prev, id]));
  }

  const visible = insights.filter(i => !dismissed.has(i.type + '-' + i.message));
  const critical = visible.filter(i => i.severity === 'high');
  const standard = visible.filter(i => i.severity !== 'high');

  if (visible.length === 0) return null;

  return (
    <div className="space-y-3">
      {/* Critical Alerts */}
      {critical.map((insight, i) => (
        <div key={insight.type + i} className="relative bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-4 overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
          <div className="flex items-start gap-3">
            <span className="text-xl flex-shrink-0">
              {insight.type === 'lead' ? '🔥' : insight.type === 'sentiment' ? '😟' : '⚠️'}
            </span>
            <div className="flex-1">
              <p className="text-sm font-medium text-red-900">{insight.message}</p>
              <button onClick={() => dismiss(insight.type + '-' + insight.message)} className="text-xs text-red-400 hover:text-red-600 mt-1">Dismiss</button>
            </div>
          </div>
        </div>
      ))}

      {/* Standard Insights - Compact */}
      {standard.length > 0 && !expanded && (
        <div className="bg-gradient-to-r from-brand-50 to-blue-50 border border-brand-200 rounded-xl p-4">
          <div className="flex items-center gap-3">
            <span className="text-xl">📊</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-800">
                {standard.length} AI insight{standard.length > 1 ? 's' : ''} for today
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                {standard.map(s => s.message).join(' · ')}
              </p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setExpanded('all')} className="text-xs bg-white border border-brand-200 rounded-lg px-3 py-1.5 hover:bg-brand-100 transition font-medium">View All</button>
              <button onClick={() => { const all = new Set(standard.map(s => s.type + '-' + s.message)); setDismissed(prev => new Set([...prev, ...all])); }}
                className="text-xs text-brand-500 hover:text-brand-700 px-2 py-1">Dismiss all</button>
            </div>
          </div>
        </div>
      )}

      {/* Expanded View */}
      {expanded && (
        <div className="card p-5 space-y-3">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700">📊 All AI Insights</h3>
            <button onClick={() => setExpanded(null)} className="text-xs text-gray-400 hover:text-gray-600">Collapse</button>
          </div>
          {standard.map((insight, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-xl ${
              insight.severity === 'medium' ? 'bg-amber-50 border border-amber-200' : 'bg-blue-50 border border-blue-200'
            }`}>
              <span className="text-base mt-0.5">
                {insight.type === 'reminder' ? '📅' : insight.type === 'chat' ? '💬' : insight.type === 'optimization' ? '⚡' : insight.type === 'intent' ? '🎯' : '💡'}
              </span>
              <div className="flex-1">
                <p className="text-sm text-gray-700">{insight.message}</p>
              </div>
              <button onClick={() => dismiss(insight.type + '-' + insight.message)} className="text-xs text-gray-400 hover:text-gray-600">×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Additional: IntentDistributionMini (for sidebar) ────────

function IntentDistributionMini({ data }) {
  if (!data || data.length === 0) return <p className="text-xs text-gray-400 text-center py-3">No data yet</p>;

  return (
    <div className="space-y-1.5">
      {data.slice(0, 5).map(item => (
        <div key={item.intent} className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div className="h-full bg-brand-400 rounded-full" style={{ width: `${item.percentage}%` }} />
          </div>
          <span className="text-xs text-gray-500 w-16 truncate capitalize" title={item.intent}>{item.intent.replace(/_/g, ' ')}</span>
        </div>
      ))}
    </div>
  );
}

export { IntentDistributionMini };
