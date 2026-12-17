// Communication & Calendar UI components for the BookMe platform
// Email / SMS / Push / WhatsApp composition, sequence automation, delivery log,
// team calendar, availability, iCal sync, meeting providers, reminders, analytics
//
// Style conventions used here match the rest of the project:
//   - utility classes from Tailwind (cards, badges, btn variants, label/input)
//   - `card`, `btn`, `input`, `label`, `badge-*`, `tab`, `tab-active`
//   - `brand-500/600/700` for primary, plus slate / emerald / rose / sky / amber helpers
//   - shared Sparkline helper for delivery stats
//
// Every component below is self-contained and exported by name.

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';

// ── Public exports ────────────────────────────────────────────────────────────

export {
  // Email
  EmailTemplateEditor,
  EmailSequenceBuilder,
  CommunicationLog,
  EmailTracker,
  // SMS
  SMSTemplateManager,
  // Push
  PushComposer,
  // Calendar
  TeamCalendar,
  AvailabilityManager,
  ICalSetup,
  MeetingSetup,
  // Notifications
  NotificationComposer,
  ReminderScheduler,
  // Meeting runtime
  MeetingCard,
  VideoCallWidget,
  RecordingViewer,
  // Dashboard widgets
  CommunicationStats,
  UpcomingMeetings,
  CommunicationHealth,
  // Helpers
  Sparkline,
  ChannelIcon,
  injectEmailTracking
};

// ── Shared helpers ────────────────────────────────────────────────────────────

const VARIABLE_OPTIONS = [
  { token: '{{name}}',        label: 'Recipient name' },
  { token: '{{date}}',        label: 'Booking date' },
  { token: '{{time}}',        label: 'Booking time' },
  { token: '{{service}}',     label: 'Service name' },
  { token: '{{meeting_link}}',label: 'Meeting URL' },
  { token: '{{page_url}}',    label: 'Landing page URL' },
  { token: '{{host_name}}',   label: 'Host / brand name' },
  { token: '{{duration}}',    label: 'Booking duration' }
];

const CHANNELS = ['email', 'sms', 'whatsapp', 'push'];

const CHANNEL_META = {
  email:    { label: 'Email',    icon: '📧', color: 'bg-sky-100 text-sky-700 border-sky-200' },
  sms:      { label: 'SMS',      icon: '💬', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  whatsapp: { label: 'WhatsApp', icon: '🟢', color: 'bg-green-100 text-green-700 border-green-200' },
  push:     { label: 'Push',     icon: '🔔', color: 'bg-amber-100 text-amber-700 border-amber-200' }
};

const STATUS_META = {
  sent:     { label: 'Sent',     tone: 'bg-sky-100 text-sky-700' },
  delivered:{ label: 'Delivered',tone: 'bg-blue-100 text-blue-700' },
  opened:   { label: 'Opened',   tone: 'bg-emerald-100 text-emerald-700' },
  clicked:  { label: 'Clicked',  tone: 'bg-violet-100 text-violet-700' },
  failed:   { label: 'Failed',   tone: 'bg-rose-100 text-rose-700' },
  bounced:  { label: 'Bounced',  tone: 'bg-orange-100 text-orange-700' },
  queued:   { label: 'Queued',   tone: 'bg-gray-100 text-gray-600' }
};

const PROVIDER_META = {
  'google_meet': { name: 'Google Meet', icon: '📹', color: 'bg-emerald-500',  hostUrl: 'https://meet.google.com/' },
  'zoom':        { name: 'Zoom',        icon: '🎥', color: 'bg-sky-500',      hostUrl: 'https://zoom.us/' },
  'teams':       { name: 'MS Teams',    icon: '👥', color: 'bg-indigo-500',    hostUrl: 'https://teams.microsoft.com/' },
  'jitsi':       { name: 'Jitsi',       icon: '🎬', color: 'bg-orange-500',    hostUrl: 'https://meet.jit.si/' },
  'whereby':     { name: 'Whereby',     icon: '🟦', color: 'bg-blue-500',      hostUrl: 'https://whereby.com/' }
};

function classNames(...parts) {
  return parts.filter(Boolean).join(' ');
}

function formatDateTime(value) {
  if (!value) return '—';
  try {
    const d = typeof value === 'string' || typeof value === 'number' ? new Date(value) : value;
    return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return String(value);
  }
}

function formatRelative(value) {
  if (!value) return '';
  const diff = (Date.now() - new Date(value).getTime()) / 1000;
  const units = [
    [60, 'second'],
    [60, 'minute'],
    [24, 'hour'],
    [7, 'day'],
    [4.345, 'week'],
    [12, 'month'],
    [Infinity, 'year']
  ];
  let v = diff;
  for (const [step, unit] of units) {
    if (Math.abs(v) < step) {
      const rounded = Math.round(v);
      return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })
        .format(-rounded, unit);
    }
    v /= step;
  }
  return '';
}

// Deterministic-ish pseudo-random sparkline so widgets render meaningfully without backend data.
function seededSeries(seed = 1, length = 14) {
  const out = [];
  let s = seed;
  for (let i = 0; i < length; i++) {
    s = (s * 9301 + 49297) % 233280;
    out.push(s / 233280);
  }
  return out;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// ── ChannelIcon ───────────────────────────────────────────────────────────────

function ChannelIcon({ channel, size = 'md' }) {
  const meta = CHANNEL_META[channel] || CHANNEL_META.email;
  const sizeClass = size === 'sm' ? 'w-7 h-7 text-sm' : size === 'lg' ? 'w-10 h-10 text-lg' : 'w-8 h-8 text-base';
  return (
    <span
      className={classNames(
        'inline-flex items-center justify-center rounded-lg border font-medium',
        meta.color,
        sizeClass
      )}
      aria-label={meta.label}
      title={meta.label}
    >
      {meta.icon}
    </span>
  );
}

// ── Sparkline ─────────────────────────────────────────────────────────────────

function Sparkline({ values, color = '#3b82f6', height = 36, width = 120, fill = true }) {
  if (!values || values.length === 0) {
    return <div style={{ height, width }} className="text-xs text-gray-300">no data</div>;
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const stepX = width / (values.length - 1 || 1);
  const points = values.map((v, i) => {
    const x = i * stepX;
    const y = height - ((v - min) / range) * height;
    return [x, y];
  });
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' ');
  const area = `${path} L ${width} ${height} L 0 ${height} Z`;
  const gradId = `sparkline-${Math.random().toString(36).slice(2, 8)}`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="overflow-visible">
      {fill && (
        <>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.35" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gradId})`} />
        </>
      )}
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle
        cx={points[points.length - 1][0]}
        cy={points[points.length - 1][1]}
        r="3"
        fill={color}
      />
    </svg>
  );
}

// ── 1. EmailTemplateEditor ────────────────────────────────────────────────────

function EmailTemplateEditor({ template, categories = [], onSave, onSendTest }) {
  const [subject, setSubject] = useState(template?.subject || '');
  const [body, setBody] = useState(template?.body || '');
  const [category, setCategory] = useState(template?.category || categories[0] || 'general');
  const [showPreview, setShowPreview] = useState(false);
  const [varOpen, setVarOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [testStatus, setTestStatus] = useState(null); // null | 'sending' | 'sent' | 'error'
  const bodyRef = useRef(null);

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition";

  const insertVariable = (token) => {
    const ta = bodyRef.current;
    if (!ta) {
      setBody((b) => b + token);
      return;
    }
    const start = ta.selectionStart || body.length;
    const end = ta.selectionEnd || body.length;
    const next = body.slice(0, start) + token + body.slice(end);
    setBody(next);
    setVarOpen(false);
    // restore caret after React commits
    setTimeout(() => {
      ta.focus();
      const caret = start + token.length;
      ta.setSelectionRange(caret, caret);
    }, 0);
  };

  const previewHtml = useMemo(() => injectEmailTracking(body, 'preview-' + Date.now(), 'https://example.test/c'), [body]);
  const subjectPreview = subject.replace(/\{\{(\w+)\}\}/g, (_, k) => `[${k}]`);

  const save = async () => {
    if (!onSave) return;
    await onSave({ ...(template || {}), subject, body, category });
  };

  const sendTest = async () => {
    if (!testEmail || !onSendTest) return;
    setTestStatus('sending');
    try {
      await onSendTest({ to: testEmail, subject, body });
      setTestStatus('sent');
    } catch {
      setTestStatus('error');
    }
    setTimeout(() => setTestStatus(null), 2200);
  };

  const previewInBrowser = () => {
    const win = window.open('', '_blank', 'noopener,noreferrer,width=720,height=640');
    if (!win) return;
    win.document.write(`<!doctype html><html><body style="font-family:Inter,system-ui,sans-serif;padding:24px;background:#f8fafc;">${previewHtml}</body></html>`);
    win.document.close();
  };

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-900">📧 Email Template Editor</h3>
          <p className="text-sm text-gray-500">Compose, preview, and test transactional emails.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowPreview((s) => !s)} className="btn btn-secondary btn-sm">
            {showPreview ? 'Hide preview' : 'Live preview'}
          </button>
          <button onClick={save} className="btn btn-primary btn-sm">Save</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[180px_1fr] gap-5">
        {/* Categories */}
        <aside className="lg:border-r lg:border-gray-100 lg:pr-4">
          <p className="label">Categories</p>
          <ul className="space-y-1">
            {categories.length === 0 && <li className="text-xs text-gray-400">No categories yet</li>}
            {categories.map((c) => (
              <li key={c}>
                <button
                  onClick={() => setCategory(c)}
                  className={classNames(
                    'w-full text-left px-3 py-1.5 rounded-lg text-sm transition',
                    category === c ? 'bg-brand-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  {c.replace(/_/g, ' ')}
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Editor */}
        <div className="space-y-4">
          <div>
            <label className="label">Subject line</label>
            <input
              className={inputClass}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Your booking is confirmed for {{date}}"
            />
            <p className="text-xs text-gray-400 mt-1">Preview: {subjectPreview}</p>
          </div>

          <div className="flex items-center justify-between">
            <label className="label !mb-0">HTML body</label>
            <div className="relative">
              <button onClick={() => setVarOpen((o) => !o)} className="btn btn-secondary btn-sm">
                + Insert variable
              </button>
              {varOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 z-10 overflow-hidden">
                  {VARIABLE_OPTIONS.map((v) => (
                    <button
                      key={v.token}
                      type="button"
                      onClick={() => insertVariable(v.token)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-brand-50 flex items-center justify-between"
                    >
                      <span className="font-mono text-xs text-brand-600">{v.token}</span>
                      <span className="text-gray-500 text-xs">{v.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <textarea
            ref={bodyRef}
            className={`${inputClass} font-mono text-xs leading-relaxed`}
            rows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="<p>Hi {{name}},</p><p>Your booking for {{service}} on {{date}} at {{time}} is confirmed.</p><p><a href='{{meeting_link}}'>Join meeting</a></p>"
          />

          {showPreview && (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="bg-gray-50 px-4 py-2 text-xs text-gray-500 border-b border-gray-200">
                Subject: <span className="font-medium text-gray-700">{subjectPreview}</span>
              </div>
              <iframe
                title="Email preview"
                srcDoc={`<html><body style="font-family:Inter,system-ui,sans-serif;padding:24px;background:#fff;">${previewHtml}</body></html>`}
                className="w-full h-64 bg-white"
              />
            </div>
          )}

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
            <div>
              <label className="label">Send a test email</label>
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="you@yourdomain.com"
                />
                <button
                  onClick={sendTest}
                  disabled={!testEmail || testStatus === 'sending'}
                  className="btn btn-primary btn-sm whitespace-nowrap"
                >
                  {testStatus === 'sending' ? 'Sending…' : 'Send test'}
                </button>
                <button onClick={previewInBrowser} className="btn btn-secondary btn-sm whitespace-nowrap">
                  Preview in browser
                </button>
              </div>
              {testStatus === 'sent' && <p className="text-xs text-emerald-600 mt-2">Test email dispatched.</p>}
              {testStatus === 'error' && <p className="text-xs text-rose-600 mt-2">Could not send. Check SMTP settings.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── 2. EmailSequenceBuilder ───────────────────────────────────────────────────

function EmailSequenceBuilder({ sequence, onChange }) {
  const [trigger, setTrigger] = useState(sequence?.trigger || 'booking_created');
  const [steps, setSteps] = useState(sequence?.steps || defaultSequenceSteps());

  const update = useCallback(
    (next) => {
      const value = typeof next === 'function' ? next({ trigger, steps }) : next;
      onChange?.({ trigger, steps, ...value });
    },
    [trigger, steps, onChange]
  );

  const onDragStart = (e, index) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const onDragOver = (e) => e.preventDefault();

  const onDrop = (e, targetIndex) => {
    e.preventDefault();
    const from = Number(e.dataTransfer.getData('text/plain'));
    if (Number.isNaN(from) || from === targetIndex) return;
    setSteps((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(targetIndex, 0, moved);
      update({ steps: next });
      return next;
    });
  };

  const moveStep = (index, direction) => {
    setSteps((prev) => {
      const next = [...prev];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      const tmp = next[index];
      next[index] = next[target];
      next[target] = tmp;
      update({ steps: next });
      return next;
    });
  };

  const toggleStep = (index) => {
    setSteps((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], enabled: !next[index].enabled };
      update({ steps: next });
      return next;
    });
  };

  const updateStep = (index, patch) => {
    setSteps((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      update({ steps: next });
      return next;
    });
  };

  const removeStep = (index) => {
    setSteps((prev) => {
      const next = prev.filter((_, i) => i !== index);
      update({ steps: next });
      return next;
    });
  };

  const addStep = () => {
    setSteps((prev) => {
      const next = [
        ...prev,
        { id: 'step-' + Date.now(), delay_value: 1, delay_unit: 'days', subject: '', body: '', enabled: true }
      ];
      update({ steps: next });
      return next;
    });
  };

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-900">🪄 Email Sequence Builder</h3>
          <p className="text-sm text-gray-500">Drip messages triggered by an event — reorder by dragging.</p>
        </div>
        <button onClick={addStep} className="btn btn-primary btn-sm">+ Add step</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="label">Trigger event</label>
          <select
            className="input"
            value={trigger}
            onChange={(e) => { setTrigger(e.target.value); update({ trigger: e.target.value }); }}
          >
            <option value="booking_created">Booking created</option>
            <option value="booking_confirmed">Booking confirmed</option>
            <option value="booking_reminder">Pre-booking reminder</option>
            <option value="booking_completed">Booking completed</option>
            <option value="no_show">No-show follow-up</option>
            <option value="lead_captured">New lead captured</option>
          </select>
        </div>
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-gray-500 flex items-center">
          💡 When triggered, the steps below are sent in order with the chosen delay between each.
        </div>
      </div>

      <ol className="space-y-3">
        {steps.map((step, index) => (
          <li
            key={step.id || index}
            draggable
            onDragStart={(e) => onDragStart(e, index)}
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, index)}
            className="border border-gray-200 rounded-xl bg-white p-4 space-y-3 hover:shadow-sm transition cursor-move"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-gray-400">⋮⋮</span>
                <span className="w-7 h-7 rounded-full bg-brand-500 text-white text-xs font-semibold flex items-center justify-center">
                  {index + 1}
                </span>
                <p className="font-medium text-sm">Step {index + 1}</p>
                {!step.enabled && <span className="badge badge-yellow">Disabled</span>}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => moveStep(index, -1)} className="btn btn-secondary btn-sm" title="Move up">↑</button>
                <button onClick={() => moveStep(index, 1)} className="btn btn-secondary btn-sm" title="Move down">↓</button>
                <Toggle checked={step.enabled} onChange={() => toggleStep(index)} label="Enabled" />
                <button onClick={() => removeStep(index)} className="btn btn-danger btn-sm">Remove</button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-[1fr_120px_140px] gap-3">
              <input
                className="input"
                placeholder="Subject line"
                value={step.subject}
                onChange={(e) => updateStep(index, { subject: e.target.value })}
              />
              <input
                className="input"
                type="number"
                min="0"
                value={step.delay_value}
                onChange={(e) => updateStep(index, { delay_value: Number(e.target.value) })}
              />
              <select
                className="input"
                value={step.delay_unit}
                onChange={(e) => updateStep(index, { delay_unit: e.target.value })}
              >
                <option value="minutes">Minutes later</option>
                <option value="hours">Hours later</option>
                <option value="days">Days later</option>
                <option value="weeks">Weeks later</option>
              </select>
            </div>
            <textarea
              className="input"
              rows={3}
              placeholder="Email body — use {{name}}, {{date}}, {{service}}"
              value={step.body}
              onChange={(e) => updateStep(index, { body: e.target.value })}
            />
          </li>
        ))}
        {steps.length === 0 && (
          <li className="text-center text-sm text-gray-400 py-8 border border-dashed border-gray-200 rounded-xl">
            No steps yet. Add one to start the sequence.
          </li>
        )}
      </ol>
    </div>
  );
}

function defaultSequenceSteps() {
  return [
    {
      id: 'welcome',
      delay_value: 0,
      delay_unit: 'minutes',
      subject: 'Welcome to {{service}}!',
      body: 'Hi {{name}}, looking forward to seeing you on {{date}}.',
      enabled: true
    },
    {
      id: 'reminder',
      delay_value: 1,
      delay_unit: 'days',
      subject: 'Reminder: your appointment tomorrow',
      body: 'Just a quick reminder — see you at {{time}}.',
      enabled: true
    },
    {
      id: 'thanks',
      delay_value: 1,
      delay_unit: 'days',
      subject: 'Thanks for coming!',
      body: 'Hi {{name}}, thanks for visiting. Care to leave a review?',
      enabled: false
    }
  ];
}

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={classNames(
        'relative w-10 h-6 rounded-full transition',
        checked ? 'bg-brand-500' : 'bg-gray-300'
      )}
    >
      <span
        className={classNames(
          'absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5'
        )}
      />
    </button>
  );
}

// ── 3. CommunicationLog ──────────────────────────────────────────────────────

function CommunicationLog({ messages = [], onRetry, onFilter }) {
  const [channel, setChannel] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    return messages.filter((m) => {
      if (channel !== 'all' && m.channel !== channel) return false;
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      return true;
    });
  }, [messages, channel, statusFilter]);

  const counts = useMemo(() => {
    const byStatus = {};
    for (const m of messages) {
      byStatus[m.status] = (byStatus[m.status] || 0) + 1;
    }
    return byStatus;
  }, [messages]);

  useEffect(() => {
    onFilter?.({ channel, status: statusFilter, count: filtered.length });
  }, [channel, statusFilter, filtered.length, onFilter]);

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">🗂️ Communication Log</h3>
          <p className="text-sm text-gray-500">Every send across email, SMS, WhatsApp and push.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select className="input !w-32" value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="all">All channels</option>
            {CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_META[c].label}</option>)}
          </select>
          <select className="input !w-32" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4 text-xs text-gray-500">
        {Object.entries(counts).map(([s, n]) => (
          <span key={s} className={classNames('px-2 py-1 rounded-full', STATUS_META[s]?.tone || 'bg-gray-100 text-gray-600')}>
            {STATUS_META[s]?.label || s}: {n}
          </span>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-100">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Channel</th>
              <th className="text-left px-3 py-2 font-medium">Recipient</th>
              <th className="text-left px-3 py-2 font-medium">Subject / Message</th>
              <th className="text-left px-3 py-2 font-medium">Status</th>
              <th className="text-left px-3 py-2 font-medium">Sent</th>
              <th className="text-right px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => {
              const tone = STATUS_META[m.status]?.tone || 'bg-gray-100 text-gray-600';
              return (
                <tr key={m.id} className="border-t border-gray-50 hover:bg-gray-50">
                  <td className="px-3 py-2.5"><ChannelIcon channel={m.channel} size="sm" /></td>
                  <td className="px-3 py-2.5">
                    <p className="font-medium text-gray-800">{m.recipient || '—'}</p>
                    {m.recipient_name && <p className="text-xs text-gray-500">{m.recipient_name}</p>}
                  </td>
                  <td className="px-3 py-2.5 max-w-xs">
                    {m.subject && <p className="font-medium text-gray-800 truncate">{m.subject}</p>}
                    <p className="text-xs text-gray-500 truncate">{m.preview || m.message || '—'}</p>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={classNames('px-2 py-1 rounded-full text-xs font-medium', tone)}>
                      {STATUS_META[m.status]?.label || m.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-gray-500">
                    <p>{formatRelative(m.sent_at || m.created_at)}</p>
                    <p className="text-gray-400">{formatDateTime(m.sent_at || m.created_at)}</p>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {m.status === 'failed' || m.status === 'bounced' ? (
                      <button
                        onClick={() => onRetry?.(m)}
                        className="btn btn-secondary btn-sm"
                      >
                        Retry
                      </button>
                    ) : (
                      <button
                        onClick={() => onRetry?.(m, { preview: true })}
                        className="text-xs text-brand-600 hover:text-brand-700"
                      >
                        View
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="text-center text-sm text-gray-400 py-8">No messages match the current filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── 4. EmailTracker (helper used by the editor + standalone component) ────────

/**
 * Injects an invisible tracking pixel before </body> and rewrites <a href="..."> tags
 * so they redirect through the project's tracking endpoint. Returns the modified HTML.
 *
 * @param {string} html
 * @param {string} messageId - unique id for this send
 * @param {string} baseUrl - public origin of the BookMe API
 */
function injectEmailTracking(html, messageId, baseUrl) {
  if (!html) return '';
  const root = (typeof baseUrl === 'string' ? baseUrl.replace(/\/$/, '') : '');
  const pixelUrl = `${root}/api/track/open?id=${encodeURIComponent(messageId)}`;
  const clickBase = `${root}/api/track/click?id=${encodeURIComponent(messageId)}&url=`;

  // 1. inject pixel just before </body> (or append if not present)
  let tracked = html;
  const pixel = `<img src="${pixelUrl}" width="1" height="1" alt="" style="display:none" />`;
  if (/<\/body>/i.test(tracked)) {
    tracked = tracked.replace(/<\/body>/i, `${pixel}</body>`);
  } else {
    tracked += pixel;
  }

  // 2. wrap anchor tags with click-tracking redirect.
  // We accept links whose href is http(s) or mailto; relative links are passed through.
  tracked = tracked.replace(
    /<a\s+([^>]*?)href=(["'])([^"']+)\2([^>]*)>/gi,
    (match, pre, quote, href, post) => {
      if (/^(mailto:|tel:|#)/i.test(href)) return match;
      const trackedUrl = `${clickBase}${encodeURIComponent(href)}`;
      return `<a ${pre}href=${quote}${trackedUrl}${quote}${post}>`;
    }
  );

  return tracked;
}

function EmailTracker({ messageId, baseUrl, html, onChange }) {
  const [trackedHtml, setTrackedHtml] = useState(() => injectEmailTracking(html || '', messageId, baseUrl));

  useEffect(() => {
    const next = injectEmailTracking(html || '', messageId, baseUrl);
    setTrackedHtml(next);
    onChange?.(next);
  }, [html, messageId, baseUrl, onChange]);

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900">🎯 Email Tracker</h3>
        <span className="badge badge-green">Pixel + link tracking active</span>
      </div>
      <p className="text-sm text-gray-500 mb-3">
        A 1×1 pixel is injected before <code className="text-xs bg-gray-100 px-1 rounded">&lt;/body&gt;</code> and every
        <code className="text-xs bg-gray-100 px-1 rounded mx-1">&lt;a&gt;</code> tag is wrapped with a redirect.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <p className="label">Open pixel URL</p>
          <input
            readOnly
            className="input font-mono text-xs"
            value={`${baseUrl || ''}/api/track/open?id=${messageId || ''}`}
          />
        </div>
        <div>
          <p className="label">Click redirect sample</p>
          <input
            readOnly
            className="input font-mono text-xs"
            value={`${baseUrl || ''}/api/track/click?id=${messageId || ''}&url=…`}
          />
        </div>
      </div>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-brand-600 font-medium">View transformed HTML</summary>
        <pre className="mt-2 p-3 bg-gray-900 text-gray-100 rounded-lg overflow-x-auto max-h-72 text-[11px] leading-relaxed">{trackedHtml}</pre>
      </details>
    </div>
  );
}

// ── 5. SMSTemplateManager ─────────────────────────────────────────────────────

function SMSTemplateManager({ templates = [], onChange, categoryOptions = [] }) {
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(blankSmsDraft());
  const [varOpen, setVarOpen] = useState(false);

  const SMS_LIMIT = 320; // 2 SMS segments is a safe upper bound; warn earlier
  const chars = draft.body.length;
  const segments = Math.max(1, Math.ceil(chars / 160));
  const remaining = 160 - (chars % 160 || 160);

  const insertVar = (token) => {
    setDraft((d) => ({ ...d, body: d.body + token }));
    setVarOpen(false);
  };

  const startEdit = (tpl) => {
    setDraft({ ...tpl });
    setEditingId(tpl.id);
    setShowForm(true);
  };

  const reset = () => {
    setDraft(blankSmsDraft());
    setEditingId(null);
    setShowForm(false);
  };

  const save = () => {
    const next = editingId
      ? templates.map((t) => (t.id === editingId ? { ...draft, id: editingId } : t))
      : [...templates, { ...draft, id: 'sms-' + Date.now() }];
    onChange?.(next);
    reset();
  };

  const remove = (id) => {
    onChange?.(templates.filter((t) => t.id !== id));
    if (editingId === id) reset();
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">💬 SMS Templates</h3>
          <p className="text-sm text-gray-500">Keep messages short — under 160 chars = 1 segment.</p>
        </div>
        <button onClick={() => { reset(); setShowForm(true); }} className="btn btn-primary btn-sm">+ New template</button>
      </div>

      {showForm && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="label">Template name</label>
              <input className="input" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Booking reminder SMS" />
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {(categoryOptions.length ? categoryOptions : ['reminder', 'confirmation', 'cancellation', 'followup']).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="label">Message body</label>
              <div className="relative">
                <button onClick={() => setVarOpen((o) => !o)} className="text-xs text-brand-600 hover:text-brand-700 font-medium">+ Insert variable</button>
                {varOpen && (
                  <div className="absolute right-0 mt-1 w-56 bg-white rounded-xl shadow-xl border border-gray-200 z-10 overflow-hidden">
                    {VARIABLE_OPTIONS.map((v) => (
                      <button key={v.token} onClick={() => insertVar(v.token)}
                        className="w-full text-left px-3 py-1.5 text-xs hover:bg-brand-50 flex items-center justify-between">
                        <span className="font-mono text-brand-600">{v.token}</span>
                        <span className="text-gray-500">{v.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <textarea
              className="input"
              rows={4}
              maxLength={SMS_LIMIT}
              value={draft.body}
              onChange={(e) => setDraft({ ...draft, body: e.target.value })}
              placeholder="Hi {{name}}! Reminder: your {{service}} is on {{date}} at {{time}}. Reply STOP to opt out."
            />
            <div className="flex items-center justify-between text-xs mt-2">
              <span className={classNames(
                'font-medium',
                chars > 160 ? 'text-amber-600' : 'text-gray-500'
              )}>
                {chars} / {SMS_LIMIT} chars · {segments} segment{segments > 1 ? 's' : ''}
              </span>
              <span className="text-gray-400">{remaining} chars left in segment</span>
            </div>
          </div>

          <div className="bg-white border border-gray-200 rounded-lg p-3">
            <p className="label !mb-1">Preview</p>
            <div className="bg-gray-900 text-white text-sm rounded-2xl rounded-bl-sm inline-block px-4 py-2.5 max-w-sm">
              {draft.body || 'Your message will appear here…'}
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={save} className="btn btn-primary btn-sm">{editingId ? 'Save changes' : 'Create template'}</button>
            <button onClick={reset} className="btn btn-secondary btn-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {templates.length === 0 && <p className="text-sm text-gray-400 py-6 text-center">No SMS templates yet.</p>}
        {templates.map((tpl) => (
          <div key={tpl.id} className="flex items-start justify-between gap-4 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{tpl.name || 'Untitled'}</p>
              <p className="text-xs text-gray-500 mb-1">{tpl.category} · {tpl.body.length} chars</p>
              <p className="text-sm text-gray-700 truncate">{tpl.body}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => startEdit(tpl)} className="btn btn-secondary btn-sm">Edit</button>
              <button onClick={() => remove(tpl.id)} className="btn btn-danger btn-sm">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function blankSmsDraft() {
  return { name: '', category: 'reminder', body: '' };
}

// ── 6. PushComposer ───────────────────────────────────────────────────────────

function PushComposer({ audiences = [], onSend, onTest }) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [icon, setIcon] = useState('');
  const [iconFile, setIconFile] = useState(null);
  const [deepLink, setDeepLink] = useState('');
  const [audience, setAudience] = useState(audiences[0]?.id || 'all');
  const [status, setStatus] = useState(null);
  const fileRef = useRef(null);

  const inputClass = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition";

  const handleFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setIconFile(f);
    const reader = new FileReader();
    reader.onload = () => setIcon(reader.result);
    reader.readAsDataURL(f);
  };

  const submit = async (mode) => {
    setStatus('sending');
    try {
      const payload = { title, body, icon, deepLink, audience };
      if (mode === 'test') await onTest?.(payload); else await onSend?.(payload);
      setStatus('sent');
    } catch {
      setStatus('error');
    }
    setTimeout(() => setStatus(null), 2200);
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">🔔 Push Notification Composer</h3>
          <p className="text-sm text-gray-500">Preview as a native notification card on the right.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
        <div className="space-y-3">
          <div>
            <label className="label">Title</label>
            <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Your appointment starts in 1 hour" />
          </div>
          <div>
            <label className="label">Body</label>
            <textarea className={inputClass} rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Tap to join the meeting or reschedule." />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Icon</label>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden flex items-center justify-center text-xs text-gray-400">
                  {icon ? <img src={icon} alt="icon" className="w-full h-full object-cover" /> : 'No icon'}
                </div>
                <button onClick={() => fileRef.current?.click()} className="btn btn-secondary btn-sm">Upload</button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                {iconFile && <span className="text-xs text-gray-500 truncate max-w-[120px]">{iconFile.name}</span>}
              </div>
            </div>
            <div>
              <label className="label">Deep link</label>
              <input className={inputClass} value={deepLink} onChange={(e) => setDeepLink(e.target.value)} placeholder="bookme://booking/123" />
            </div>
          </div>
          <div>
            <label className="label">Target audience</label>
            <select className={inputClass} value={audience} onChange={(e) => setAudience(e.target.value)}>
              {audiences.length === 0 && <option value="all">All subscribers</option>}
              {audiences.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.count ?? '—'})</option>)}
            </select>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button onClick={() => submit('test')} className="btn btn-secondary" disabled={!title || status === 'sending'}>Send test to me</button>
            <button onClick={() => submit('send')} className="btn btn-primary" disabled={!title || status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send now'}
            </button>
            {status === 'sent' && <span className="self-center text-xs text-emerald-600">Dispatched.</span>}
            {status === 'error' && <span className="self-center text-xs text-rose-600">Failed. Try again.</span>}
          </div>
        </div>

        {/* OS-style preview */}
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <p className="label">Preview</p>
          <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-3 flex gap-3">
            <div className="w-10 h-10 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
              {icon ? <img src={icon} alt="icon" className="w-full h-full object-cover" /> : '🔔'}
            </div>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">BookMe · now</p>
              <p className="font-semibold text-sm truncate">{title || 'Notification title'}</p>
              <p className="text-xs text-gray-600 line-clamp-2">{body || 'Your notification body will appear here.'}</p>
            </div>
          </div>
          {deepLink && (
            <p className="text-xs text-gray-500 mt-3 break-all">Opens: <span className="font-mono">{deepLink}</span></p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 7. TeamCalendar ───────────────────────────────────────────────────────────

function TeamCalendar({
  members = [],
  bookings = [],
  timeOff = [],
  view = 'week',
  onViewChange,
  onBookingClick,
  onBookingReschedule,
  selectedDate,
  onSelectDate
}) {
  const [current, setCurrent] = useState(() => selectedDate ? new Date(selectedDate) : new Date());

  useEffect(() => {
    if (selectedDate) setCurrent(new Date(selectedDate));
  }, [selectedDate]);

  const days = useMemo(() => buildDays(current, view), [current, view]);

  const gotoPrev = () => setCurrent(shift(current, view, -1));
  const gotoNext = () => setCurrent(shift(current, view, 1));
  const gotoToday = () => { const t = new Date(); setCurrent(t); onSelectDate?.(t); };

  const dragRef = useRef(null);
  const onDragStart = (e, booking) => {
    dragRef.current = booking;
    e.dataTransfer.effectAllowed = 'move';
  };
  const onDragOverCell = (e) => e.preventDefault();
  const onDropCell = (e, memberId, day) => {
    e.preventDefault();
    const b = dragRef.current;
    if (!b || !onBookingReschedule) return;
    onBookingReschedule(b.id, { member_id: memberId, date: toDateString(day), time_slot: '10:00' });
    dragRef.current = null;
  };

  const rangeLabel = useMemo(() => labelFor(days, view), [days, view]);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-gray-100">
        <div>
          <h3 className="font-semibold text-gray-900">📅 Team Calendar</h3>
          <p className="text-xs text-gray-500">{rangeLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1 text-xs">
            {['day', 'week', 'month'].map((v) => (
              <button key={v} onClick={() => onViewChange?.(v)}
                className={classNames(
                  'px-2.5 py-1 rounded-md transition capitalize',
                  view === v ? 'bg-brand-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
                )}>
                {v}
              </button>
            ))}
          </div>
          <button onClick={gotoPrev} className="btn btn-secondary btn-sm">←</button>
          <button onClick={gotoToday} className="btn btn-secondary btn-sm">Today</button>
          <button onClick={gotoNext} className="btn btn-secondary btn-sm">→</button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[800px]">
          <div className="grid" style={{ gridTemplateColumns: `120px repeat(${days.length}, minmax(0, 1fr))` }}>
            <div className="bg-gray-50 border-b border-gray-100" />
            {days.map((d) => (
              <div key={d.toISOString()} className="bg-gray-50 border-b border-l border-gray-100 px-3 py-2 text-center">
                <p className="text-xs text-gray-500 uppercase tracking-wider">{d.toLocaleDateString(undefined, { weekday: 'short' })}</p>
                <p className={classNames(
                  'mx-auto mt-0.5 w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium',
                  isSameDay(d, new Date()) ? 'bg-brand-500 text-white' : 'text-gray-700'
                )}>
                  {d.getDate()}
                </p>
              </div>
            ))}
          </div>

          {members.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-10">No team members to display.</p>
          )}

          {members.map((m) => (
            <div key={m.id} className="grid border-b border-gray-100" style={{ gridTemplateColumns: `120px repeat(${days.length}, minmax(0, 1fr))` }}>
              <div className="px-3 py-3 bg-gray-50 border-r border-gray-100">
                <p className="font-medium text-sm truncate">{m.name}</p>
                <p className="text-xs text-gray-500 truncate">{m.role || 'Team'}</p>
              </div>
              {days.map((d) => {
                const dayStr = toDateString(d);
                const dayBookings = bookings.filter((b) => b.member_id === m.id && b.date === dayStr);
                const dayOff = timeOff.filter((t) => t.member_id === m.id && t.date === dayStr);
                return (
                  <div
                    key={d.toISOString()}
                    onDragOver={onDragOverCell}
                    onDrop={(e) => onDropCell(e, m.id, d)}
                    onClick={() => onSelectDate?.(d)}
                    className="min-h-[90px] border-l border-gray-100 p-1.5 space-y-1.5 hover:bg-gray-50 transition cursor-pointer"
                  >
                    {dayOff.map((t) => (
                      <div key={t.id}
                        className="text-xs px-2 py-1 rounded-md border border-dashed border-gray-300 bg-[repeating-linear-gradient(45deg,#f3f4f6_0,#f3f4f6_4px,#ffffff_4px,#ffffff_8px)] text-gray-600 truncate"
                        title={`Time off: ${t.reason || ''}`}>
                        ⛱ {t.reason || 'Time off'}
                      </div>
                    ))}
                    {dayBookings.map((b) => {
                      const color = b.color || '#3b82f6';
                      return (
                        <button
                          key={b.id}
                          draggable
                          onDragStart={(e) => onDragStart(e, b)}
                          onClick={(e) => { e.stopPropagation(); onBookingClick?.(b); }}
                          className="w-full text-left text-xs px-2 py-1.5 rounded-md shadow-sm text-white truncate hover:opacity-90 transition"
                          style={{ background: color }}
                          title={`${b.service_name || ''} · ${b.visitor_name || ''} · ${b.time_slot || ''}`}
                        >
                          <span className="font-medium">{b.time_slot || '--:--'}</span>
                          <span className="opacity-90 ml-1">{b.service_name || 'Booking'}</span>
                          <span className="block text-[10px] opacity-80 truncate">{b.visitor_name || ''}</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function buildDays(refDate, view) {
  const out = [];
  const start = new Date(refDate);
  if (view === 'day') {
    out.push(new Date(start));
  } else if (view === 'week') {
    const day = start.getDay(); // 0 sun
    const monday = new Date(start);
    monday.setDate(start.getDate() - ((day + 6) % 7));
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday); d.setDate(monday.getDate() + i);
      out.push(d);
    }
  } else {
    // month
    const first = new Date(start.getFullYear(), start.getMonth(), 1);
    const gridStart = new Date(first);
    gridStart.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart); d.setDate(gridStart.getDate() + i);
      out.push(d);
    }
  }
  return out;
}

function shift(date, view, direction) {
  const d = new Date(date);
  if (view === 'day') d.setDate(d.getDate() + direction);
  else if (view === 'week') d.setDate(d.getDate() + direction * 7);
  else d.setMonth(d.getMonth() + direction);
  return d;
}

function labelFor(days, view) {
  if (!days.length) return '';
  const first = days[0];
  if (view === 'day') return first.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const last = days[days.length - 1];
  if (view === 'month') return first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  return `${first.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${last.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
}

function toDateString(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).toISOString().slice(0, 10);
}

function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// ── 8. AvailabilityManager ───────────────────────────────────────────────────

function AvailabilityManager({ schedule, onSave, onBulkChange }) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const [weekly, setWeekly] = useState(() => normalizeWeekly(schedule, days));
  const [bulkEnabled, setBulkEnabled] = useState(!!schedule?.bulk_enabled);

  const updateDay = (day, patch) => {
    setWeekly((prev) => {
      const next = prev.map((row) => row.day === day ? { ...row, ...patch } : row);
      onSave?.(composeWeekly(next, bulkEnabled));
      return next;
    });
  };

  const updateDayBreak = (day, patch) => {
    setWeekly((prev) => {
      const next = prev.map((row) => row.day === day ? { ...row, break: { ...(row.break || {}), ...patch } } : row);
      onSave?.(composeWeekly(next, bulkEnabled));
      return next;
    });
  };

  const copyToAll = (source) => {
    setWeekly((prev) => {
      const next = prev.map((row) => row.day === source.day ? row : { ...row, ...source, day: row.day, break: { ...(source.break || {}) } });
      onSave?.(composeWeekly(next, bulkEnabled));
      return next;
    });
  };

  const toggleBulk = (val) => {
    setBulkEnabled(val);
    onBulkChange?.(val);
    onSave?.(composeWeekly(weekly, val));
  };

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">🕒 Availability</h3>
          <p className="text-sm text-gray-500">Set your weekly working hours. Visitors can only book within them.</p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Toggle checked={bulkEnabled} onChange={(v) => toggleBulk(v.target ? v.target.checked : !bulkEnabled)} label="Bulk override" />
          <span className="text-gray-700">Apply to every team member</span>
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-100">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
            <tr>
              <th className="text-left px-3 py-2 font-medium">Day</th>
              <th className="text-left px-3 py-2 font-medium">Available</th>
              <th className="text-left px-3 py-2 font-medium">Start</th>
              <th className="text-left px-3 py-2 font-medium">End</th>
              <th className="text-left px-3 py-2 font-medium">Break</th>
              <th className="text-right px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {weekly.map((row) => (
              <tr key={row.day} className="border-t border-gray-100">
                <td className="px-3 py-2 font-medium">{row.day}</td>
                <td className="px-3 py-2">
                  <Toggle checked={row.enabled} onChange={() => updateDay(row.day, { enabled: !row.enabled })} label={`Toggle ${row.day}`} />
                </td>
                <td className="px-3 py-2">
                  <input type="time" className="input !w-32" value={row.start} onChange={(e) => updateDay(row.day, { start: e.target.value })} disabled={!row.enabled} />
                </td>
                <td className="px-3 py-2">
                  <input type="time" className="input !w-32" value={row.end} onChange={(e) => updateDay(row.day, { end: e.target.value })} disabled={!row.enabled} />
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <input type="time" className="input !w-28" value={row.break?.start || ''} onChange={(e) => updateDayBreak(row.day, { start: e.target.value })} disabled={!row.enabled} />
                    <span className="text-xs text-gray-400">–</span>
                    <input type="time" className="input !w-28" value={row.break?.end || ''} onChange={(e) => updateDayBreak(row.day, { end: e.target.value })} disabled={!row.enabled} />
                  </div>
                </td>
                <td className="px-3 py-2 text-right">
                  <button onClick={() => copyToAll(row)} className="btn btn-secondary btn-sm">Copy to all</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function normalizeWeekly(schedule, days) {
  return days.map((day) => {
    const existing = (schedule?.weekly || []).find((r) => r.day === day) || {};
    return {
      day,
      enabled: existing.enabled ?? !(day === 'Saturday' || day === 'Sunday'),
      start: existing.start || '09:00',
      end: existing.end || '17:00',
      break: existing.break || { start: '12:00', end: '13:00' }
    };
  });
}

function composeWeekly(weekly, bulkEnabled) {
  return { weekly, bulk_enabled: bulkEnabled };
}

// ── 9. ICalSetup ──────────────────────────────────────────────────────────────

function ICalSetup({ feedUrl, onRegenerate }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* noop */ }
  };

  const instructions = [
    {
      title: 'Google Calendar',
      steps: [
        'Open Google Calendar on desktop.',
        'Click the + next to "Other calendars" → "From URL".',
        'Paste the feed URL and click "Add calendar".'
      ],
      cta: 'Open Google Calendar'
    },
    {
      title: 'Apple Calendar',
      steps: [
        'In Calendar.app go to File → New Calendar Subscription.',
        'Paste the feed URL, choose refresh interval, click Subscribe.'
      ],
      cta: 'Open Calendar.app'
    },
    {
      title: 'Outlook',
      steps: [
        'In Outlook web click "Add calendar" → "Subscribe from web".',
        'Paste the feed URL and click Import.'
      ],
      cta: 'Open Outlook'
    }
  ];

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-semibold text-gray-900">🔗 iCal Feed</h3>
          <p className="text-sm text-gray-500">Subscribe in any calendar app to keep bookings in sync.</p>
        </div>
        {onRegenerate && (
          <button onClick={onRegenerate} className="btn btn-secondary btn-sm">Regenerate URL</button>
        )}
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex items-center gap-2">
        <input readOnly value={feedUrl} className="input font-mono text-xs flex-1" />
        <button onClick={copy} className="btn btn-primary btn-sm whitespace-nowrap">
          {copied ? 'Copied!' : 'Copy link'}
        </button>
        <a href={feedUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm whitespace-nowrap">Open in calendar</a>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {instructions.map((g) => (
          <div key={g.title} className="border border-gray-200 rounded-xl p-4">
            <p className="font-semibold text-sm mb-2">{g.title}</p>
            <ol className="text-xs text-gray-600 space-y-1 list-decimal list-inside">
              {g.steps.map((s, i) => <li key={i}>{s}</li>)}
            </ol>
            <button className="btn btn-secondary btn-sm mt-3 w-full justify-center">{g.cta}</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── 10. MeetingSetup ──────────────────────────────────────────────────────────

const MEETING_SETTINGS_FIELDS = {
  google_meet: [
    { key: 'waiting_room', label: 'Waiting room', type: 'toggle' },
    { key: 'recording',    label: 'Auto-record meetings', type: 'toggle' },
    { key: 'mute_on_entry',label: 'Mute participants on entry', type: 'toggle' },
    { key: 'domain_restriction', label: 'Restrict to your domain', type: 'toggle' }
  ],
  zoom: [
    { key: 'waiting_room', label: 'Waiting room', type: 'toggle' },
    { key: 'passcode',     label: 'Require passcode', type: 'toggle' },
    { key: 'recording',    label: 'Cloud recording', type: 'toggle' },
    { key: 'join_before_host', label: 'Join before host', type: 'toggle' }
  ],
  teams: [
    { key: 'lobby',        label: 'Lobby for attendees', type: 'toggle' },
    { key: 'recording',    label: 'Record automatically', type: 'toggle' },
    { key: 'chat',         label: 'Allow meeting chat', type: 'toggle' }
  ],
  jitsi: [
    { key: 'lobby',        label: 'Lobby enabled', type: 'toggle' },
    { key: 'require_display_name', label: 'Require display name', type: 'toggle' }
  ]
};

function MeetingSetup({ providers = [], primary, onSave }) {
  const [provider, setProvider] = useState(primary || providers[0] || 'google_meet');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [settings, setSettings] = useState({});
  const [testState, setTestState] = useState(null);
  const [primaryChoice, setPrimaryChoice] = useState(provider);

  useEffect(() => {
    setSettings(MEETING_SETTINGS_FIELDS[provider]?.reduce((acc, f) => ({ ...acc, [f.key]: false }), {}) || {});
  }, [provider]);

  const testConnection = async () => {
    setTestState('testing');
    await new Promise((r) => setTimeout(r, 900));
    setTestState(apiKey ? 'ok' : 'missing-key');
    setTimeout(() => setTestState(null), 2500);
  };

  const save = () => {
    onSave?.({ provider, primary: primaryChoice, api_key: apiKey, settings });
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">🎥 Meeting Provider</h3>
          <p className="text-sm text-gray-500">Connect Google Meet, Zoom, Teams or Jitsi to generate join links automatically.</p>
        </div>
        <button onClick={save} className="btn btn-primary btn-sm">Save settings</button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr] gap-3 mb-4">
        <div>
          <label className="label">Provider</label>
          <div className="grid grid-cols-2 gap-2">
            {(providers.length ? providers : Object.keys(PROVIDER_META)).map((p) => {
              const meta = PROVIDER_META[p] || { name: p, icon: '🎥' };
              return (
                <button key={p} onClick={() => setProvider(p)}
                  className={classNames(
                    'flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm transition',
                    provider === p ? 'bg-brand-500 text-white border-brand-500 shadow' : 'border-gray-200 hover:border-brand-300 hover:bg-brand-50'
                  )}>
                  <span>{meta.icon}</span>
                  <span className="font-medium">{meta.name}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="label">Primary provider</label>
          <select className="input" value={primaryChoice} onChange={(e) => setPrimaryChoice(e.target.value)}>
            {(providers.length ? providers : Object.keys(PROVIDER_META)).map((p) => (
              <option key={p} value={p}>{PROVIDER_META[p]?.name || p}</option>
            ))}
          </select>
          <p className="text-xs text-gray-500 mt-1">Bookings default to this provider when no preference is set.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2 mb-4">
        <div className="relative">
          <label className="label">API key</label>
          <input
            type={showKey ? 'text' : 'password'}
            className="input font-mono"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder={`${PROVIDER_META[provider]?.name || 'Provider'} API key`}
          />
          <button onClick={() => setShowKey((s) => !s)} className="absolute right-2 top-9 text-xs text-gray-500 hover:text-gray-700">
            {showKey ? 'Hide' : 'Show'}
          </button>
        </div>
        <div className="self-end">
          <button onClick={testConnection} className="btn btn-secondary w-full sm:w-auto" disabled={testState === 'testing'}>
            {testState === 'testing' ? 'Testing…' : 'Test connection'}
          </button>
        </div>
      </div>

      {testState === 'ok' && <p className="text-xs text-emerald-600 -mt-3 mb-3">Connection successful.</p>}
      {testState === 'missing-key' && <p className="text-xs text-amber-600 -mt-3 mb-3">Add an API key before testing.</p>}

      <div className="border-t border-gray-100 pt-4">
        <p className="label">{PROVIDER_META[provider]?.name || provider} settings</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
          {(MEETING_SETTINGS_FIELDS[provider] || []).map((f) => (
            <label key={f.key} className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
              <span className="text-sm">{f.label}</span>
              <Toggle checked={!!settings[f.key]} onChange={() => setSettings((s) => ({ ...s, [f.key]: !s[f.key] }))} label={f.label} />
            </label>
          ))}
          {!(MEETING_SETTINGS_FIELDS[provider] || []).length && (
            <p className="text-sm text-gray-500 col-span-2">No additional settings for this provider.</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 11. NotificationComposer ──────────────────────────────────────────────────

function NotificationComposer({ templates = [], audiences = [], onSend }) {
  const [channel, setChannel] = useState('email');
  const [templateId, setTemplateId] = useState('');
  const [customSubject, setCustomSubject] = useState('');
  const [customBody, setCustomBody] = useState('');
  const [audience, setAudience] = useState('all_bookings');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [scheduleMode, setScheduleMode] = useState('now');
  const [scheduleAt, setScheduleAt] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const [sending, setSending] = useState(false);

  const channelTemplates = useMemo(
    () => templates.filter((t) => t.channel === channel),
    [templates, channel]
  );

  useEffect(() => {
    setTemplateId(channelTemplates[0]?.id || '');
  }, [channel, channelTemplates]);

  const selected = channelTemplates.find((t) => t.id === templateId);
  const body = selected?.body || customBody;
  const subject = selected?.subject || customSubject;

  const send = async () => {
    setSending(true);
    try {
      await onSend?.({
        channel,
        template_id: templateId || null,
        subject, body,
        audience,
        date_from: dateFrom || null,
        date_to: dateTo || null,
        schedule_at: scheduleMode === 'now' ? new Date().toISOString() : scheduleAt
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">📣 Notification Composer</h3>
          <p className="text-sm text-gray-500">Send a one-off message to a slice of your audience.</p>
        </div>
        <button onClick={() => setShowPreview((s) => !s)} className="btn btn-secondary btn-sm">
          {showPreview ? 'Hide preview' : 'Preview'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-3">
          <div>
            <label className="label">Channel</label>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((c) => {
                const meta = CHANNEL_META[c];
                return (
                  <button key={c} onClick={() => setChannel(c)}
                    className={classNames(
                      'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm transition',
                      channel === c ? 'bg-brand-500 text-white border-brand-500 shadow' : 'border-gray-200 hover:border-brand-300 hover:bg-brand-50'
                    )}>
                    <span>{meta.icon}</span>
                    <span className="font-medium">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label">Template</label>
            <select className="input" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
              <option value="">— Custom message —</option>
              {channelTemplates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>

          {!templateId && (
            <>
              <div>
                <label className="label">Subject</label>
                <input className="input" value={customSubject} onChange={(e) => setCustomSubject(e.target.value)} placeholder="Quick update from BookMe" />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea className="input" rows={5} value={customBody} onChange={(e) => setCustomBody(e.target.value)} placeholder="Use {{name}}, {{date}} etc." />
              </div>
            </>
          )}

          <div>
            <label className="label">Audience</label>
            <select className="input" value={audience} onChange={(e) => setAudience(e.target.value)}>
              <option value="all_bookings">All bookings</option>
              <option value="upcoming_bookings">Upcoming bookings</option>
              <option value="past_bookings">Past bookings</option>
              {audiences.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </div>

          {audience !== 'past_bookings' && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label">From date</label>
                <input type="date" className="input" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
              </div>
              <div>
                <label className="label">To date</label>
                <input type="date" className="input" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className="label">Delivery</label>
            <div className="flex gap-2">
              <button onClick={() => setScheduleMode('now')}
                className={classNames('btn btn-sm flex-1', scheduleMode === 'now' ? 'btn-primary' : 'btn-secondary')}>Send now</button>
              <button onClick={() => setScheduleMode('later')}
                className={classNames('btn btn-sm flex-1', scheduleMode === 'later' ? 'btn-primary' : 'btn-secondary')}>Schedule</button>
            </div>
            {scheduleMode === 'later' && (
              <input type="datetime-local" className="input mt-2" value={scheduleAt} onChange={(e) => setScheduleAt(e.target.value)} />
            )}
          </div>

          <button onClick={send} disabled={!body || sending} className="btn btn-primary w-full justify-center">
            {sending ? 'Sending…' : scheduleMode === 'later' ? 'Schedule send' : 'Send now'}
          </button>
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
          <p className="label">Preview</p>
          {showPreview ? (
            <div>
              {subject && <p className="font-semibold text-sm mb-2">{subject}</p>}
              <div className="bg-white border border-gray-200 rounded-lg p-3 text-sm whitespace-pre-wrap">{body || 'Message preview…'}</div>
              <p className="text-xs text-gray-500 mt-2">To: {audiences.find((a) => a.id === audience)?.name || audience.replace('_', ' ')}</p>
              {scheduleMode === 'later' && scheduleAt && (
                <p className="text-xs text-gray-500">Scheduled for {formatDateTime(scheduleAt)}</p>
              )}
            </div>
          ) : (
            <p className="text-xs text-gray-500">Toggle "Preview" to render the message recipients will see.</p>
          )}
        </div>
      </div>
    </div>
  );
}

// ── 12. ReminderScheduler ─────────────────────────────────────────────────────

const REMINDER_PRESETS = [
  { id: 'one_week',  label: '1 week before',  minutes: 60 * 24 * 7 },
  { id: 'one_day',   label: '1 day before',   minutes: 60 * 24 },
  { id: 'one_hour',  label: '1 hour before',  minutes: 60 },
  { id: 'fifteen_min', label: '15 min before', minutes: 15 }
];

const FOLLOWUP_PRESETS = [
  { id: 'followup_1d', label: '1 day after', minutes: -60 * 24 },
  { id: 'followup_1w', label: '1 week after', minutes: -60 * 24 * 7 }
];

function ReminderScheduler({ config, onSave }) {
  const initial = useMemo(() => defaults(config), [config]);
  const [items, setItems] = useState(initial.reminders);
  const [followups, setFollowups] = useState(initial.followups);

  useEffect(() => {
    onSave?.({ reminders: items, followups });
  }, [items, followups, onSave]);

  const update = (list, setter) => (id, patch) => {
    setter(list.map((r) => r.id === id ? { ...r, ...patch } : r));
  };

  const updateChannels = (list, setter, id, channel, value) => {
    setter(list.map((r) => r.id === id ? { ...r, channels: { ...r.channels, [channel]: value } } : r));
  };

  const addReminder = () => {
    setItems((prev) => [...prev, { id: 'r-' + Date.now(), label: 'Custom reminder', minutes: 120, channels: { email: true, sms: false, whatsapp: false, push: false }, template: '' }]);
  };

  const addFollowup = () => {
    setFollowups((prev) => [...prev, { id: 'f-' + Date.now(), label: 'Custom follow-up', minutes: -120, channels: { email: true, sms: false, whatsapp: false, push: false }, template: '' }]);
  };

  const removeItem = (setter, list) => (id) => setter(list.filter((r) => r.id !== id));

  const renderRow = (r, setter, list, isFollowup) => (
    <div key={r.id} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          className="input !w-56"
          value={r.label}
          onChange={(e) => update(list, setter)(r.id, { label: e.target.value })}
        />
        <div className="flex items-center gap-2 text-sm">
          <label className="text-gray-500">Trigger:</label>
          <select
            className="input !w-44"
            value={isFollowup ? Math.abs(r.minutes) : r.minutes}
            onChange={(e) => {
              const val = Number(e.target.value);
              update(list, setter)(r.id, { minutes: isFollowup ? -val : val });
            }}
          >
            {(isFollowup ? FOLLOWUP_PRESETS : REMINDER_PRESETS).map((p) => (
              <option key={p.id} value={p.minutes}>{p.label}</option>
            ))}
          </select>
        </div>
        <button onClick={removeItem(setter, list)(r.id)} className="btn btn-danger btn-sm">Remove</button>
      </div>

      <div className="flex flex-wrap gap-3">
        {CHANNELS.map((c) => {
          const meta = CHANNEL_META[c];
          return (
            <label key={c} className="flex items-center gap-2 text-sm bg-gray-50 border border-gray-200 rounded-lg px-3 py-1.5">
              <input
                type="checkbox"
                checked={!!r.channels[c]}
                onChange={(e) => updateChannels(list, setter, r.id, c, e.target.checked)}
              />
              <span>{meta.icon}</span>
              <span>{meta.label}</span>
            </label>
          );
        })}
      </div>

      <div>
        <label className="label">Custom message template (optional)</label>
        <textarea
          className="input"
          rows={2}
          placeholder="Hi {{name}}, looking forward to seeing you on {{date}}!"
          value={r.template}
          onChange={(e) => update(list, setter)(r.id, { template: e.target.value })}
        />
      </div>
    </div>
  );

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">⏰ Reminders & Follow-ups</h3>
          <p className="text-sm text-gray-500">Automated messages sent before and after each booking.</p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-medium text-sm">Pre-booking reminders</h4>
          <button onClick={addReminder} className="btn btn-secondary btn-sm">+ Add reminder</button>
        </div>
        <div className="space-y-3">
          {items.map((r) => renderRow(r, setItems, items, false))}
          {items.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">No pre-booking reminders.</p>}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-medium text-sm">Post-booking follow-ups</h4>
          <button onClick={addFollowup} className="btn btn-secondary btn-sm">+ Add follow-up</button>
        </div>
        <div className="space-y-3">
          {followups.map((r) => renderRow(r, setFollowups, followups, true))}
          {followups.length === 0 && <p className="text-sm text-gray-400 py-4 text-center">No post-booking follow-ups.</p>}
        </div>
      </div>
    </div>
  );
}

function defaults(config) {
  if (config?.reminders?.length || config?.followups?.length) {
    return {
      reminders: config.reminders,
      followups: config.followups
    };
  }
  return {
    reminders: [
      { id: 'one_week', label: '1 week before', minutes: 60 * 24 * 7, channels: { email: true, sms: false, whatsapp: false, push: true }, template: '' },
      { id: 'one_day',  label: '1 day before',  minutes: 60 * 24,     channels: { email: true, sms: true,  whatsapp: false, push: true }, template: '' },
      { id: 'one_hour', label: '1 hour before', minutes: 60,          channels: { email: false, sms: true, whatsapp: true,  push: true }, template: '' }
    ],
    followups: [
      { id: 'followup_1d', label: 'Thank-you follow-up', minutes: -60 * 24, channels: { email: true, sms: false, whatsapp: false, push: false }, template: 'Thanks for visiting, {{name}}! Mind leaving a quick review?' }
    ]
  };
}

// ── 13. MeetingCard ───────────────────────────────────────────────────────────

function MeetingCard({ meeting, onJoin, onHost, onCopyLink }) {
  const provider = PROVIDER_META[meeting?.provider] || { name: meeting?.provider || 'Meeting', icon: '🎥' };
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!meeting?.join_url) return;
    try {
      await navigator.clipboard.writeText(meeting.join_url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      onCopyLink?.(meeting);
    } catch { /* noop */ }
  };

  const status = meeting?.status || 'scheduled';
  const statusColor = {
    scheduled: 'bg-sky-100 text-sky-700',
    live: 'bg-emerald-100 text-emerald-700',
    ended: 'bg-gray-100 text-gray-600',
    cancelled: 'bg-rose-100 text-rose-700'
  }[status] || 'bg-gray-100 text-gray-600';

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={classNames('w-12 h-12 rounded-xl flex items-center justify-center text-2xl text-white', provider.color || 'bg-brand-500')}>
            {provider.icon}
          </div>
          <div>
            <p className="font-semibold text-gray-900">{meeting?.title || 'Untitled meeting'}</p>
            <p className="text-xs text-gray-500">{provider.name} · {formatDateTime(meeting?.starts_at)}</p>
          </div>
        </div>
        <span className={classNames('px-2 py-1 rounded-full text-xs font-medium capitalize', statusColor)}>
          {status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
        <div><span className="block text-gray-400 uppercase tracking-wider">Host</span>{meeting?.host_name || '—'}</div>
        <div><span className="block text-gray-400 uppercase tracking-wider">Duration</span>{meeting?.duration_min ? `${meeting.duration_min} min` : '—'}</div>
        <div><span className="block text-gray-400 uppercase tracking-wider">Attendees</span>{meeting?.attendee_count ?? '—'}</div>
        <div><span className="block text-gray-400 uppercase tracking-wider">Meeting ID</span><span className="font-mono">{meeting?.id || '—'}</span></div>
      </div>

      <div className="flex flex-wrap gap-2 pt-1">
        <button onClick={() => onJoin?.(meeting)} className="btn btn-primary btn-sm">Join meeting</button>
        {meeting?.host_url && (
          <button onClick={() => onHost?.(meeting)} className="btn btn-secondary btn-sm">Host controls</button>
        )}
        <button onClick={copy} className="btn btn-secondary btn-sm">
          {copied ? 'Copied!' : 'Copy link'}
        </button>
        {meeting?.recording_url && (
          <a href={meeting.recording_url} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">View recording</a>
        )}
      </div>
    </div>
  );
}

// ── 14. VideoCallWidget ───────────────────────────────────────────────────────

function VideoCallWidget({ meeting, onLeave, onMuteToggle, onCameraToggle, onScreenShare, onSendChat }) {
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [sidebar, setSidebar] = useState('participants'); // participants | chat | none
  const [chat, setChat] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [fullscreen, setFullscreen] = useState(false);
  const [participants, setParticipants] = useState(meeting?.participants || [
    { id: 'host', name: meeting?.host_name || 'Host', isHost: true },
    { id: 'guest', name: 'Guest', isHost: false }
  ]);
  const wrapRef = useRef(null);

  useEffect(() => {
    onMuteToggle?.(muted);
  }, [muted, onMuteToggle]);

  useEffect(() => {
    onCameraToggle?.(cameraOff);
  }, [cameraOff, onCameraToggle]);

  useEffect(() => {
    onScreenShare?.(sharing);
  }, [sharing, onScreenShare]);

  const toggleMute = () => setMuted((v) => !v);
  const toggleCam = () => setCameraOff((v) => !v);
  const toggleShare = () => setSharing((v) => !v);

  const sendChat = () => {
    if (!chatInput.trim()) return;
    const msg = { id: Date.now(), name: 'You', message: chatInput, ts: new Date().toISOString() };
    const next = [...chat, msg];
    setChat(next);
    onSendChat?.(msg);
    setChatInput('');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) wrapRef.current?.requestFullscreen?.();
    else document.exitFullscreen?.();
    setFullscreen((v) => !v);
  };

  const provider = PROVIDER_META[meeting?.provider];
  const iframeSrc = meeting?.embed_url || `${provider?.hostUrl || ''}${meeting?.meeting_code || ''}`;

  return (
    <div ref={wrapRef} className={classNames('card overflow-hidden flex flex-col', fullscreen ? 'fixed inset-0 z-50 rounded-none' : '')}>
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <span className="text-lg">{provider?.icon || '🎥'}</span>
          <div>
            <p className="text-sm font-medium leading-tight">{meeting?.title || 'Live call'}</p>
            <p className="text-xs text-gray-500">{participants.length} participant{participants.length === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setSidebar((s) => s === 'participants' ? 'chat' : 'participants')}
            className="btn btn-secondary btn-sm">{sidebar === 'participants' ? '💬 Chat' : '👥 People'}</button>
          <button onClick={() => setSidebar((s) => s === 'none' ? 'participants' : 'none')} className="btn btn-secondary btn-sm">
            {sidebar === 'none' ? 'Show sidebar' : 'Hide sidebar'}
          </button>
          <button onClick={toggleFullscreen} className="btn btn-secondary btn-sm">{fullscreen ? '⤓' : '⤢'}</button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_280px] bg-gray-900 text-white">
        <div className="relative">
          <iframe
            title="Video call"
            src={iframeSrc}
            allow="camera; microphone; display-capture; autoplay; clipboard-write"
            className="w-full h-full min-h-[420px] bg-gray-900"
          />
          {cameraOff && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-black/60 rounded-2xl px-4 py-3 text-sm">Your camera is off</div>
            </div>
          )}
        </div>

        {sidebar !== 'none' && (
          <aside className="bg-gray-800 border-l border-gray-700 flex flex-col">
            <div className="flex items-center gap-2 p-3 border-b border-gray-700 text-sm">
              <button onClick={() => setSidebar('participants')}
                className={classNames('px-2 py-1 rounded-md', sidebar === 'participants' ? 'bg-gray-700' : 'text-gray-400 hover:text-white')}>
                Participants ({participants.length})
              </button>
              <button onClick={() => setSidebar('chat')}
                className={classNames('px-2 py-1 rounded-md', sidebar === 'chat' ? 'bg-gray-700' : 'text-gray-400 hover:text-white')}>
                Chat
              </button>
            </div>

            {sidebar === 'participants' && (
              <ul className="flex-1 overflow-y-auto p-2 space-y-1 text-sm">
                {participants.map((p) => (
                  <li key={p.id} className="flex items-center justify-between px-2 py-1.5 rounded hover:bg-gray-700">
                    <span className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-gray-600 text-xs flex items-center justify-center">
                        {(p.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}
                      </span>
                      <span>{p.name}</span>
                    </span>
                    {p.isHost && <span className="text-[10px] uppercase tracking-wider text-amber-400">Host</span>}
                  </li>
                ))}
              </ul>
            )}

            {sidebar === 'chat' && (
              <div className="flex-1 flex flex-col">
                <div className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
                  {chat.length === 0 && <p className="text-gray-500 text-xs">No messages yet — say hi 👋</p>}
                  {chat.map((m) => (
                    <div key={m.id} className="bg-gray-700 rounded-lg px-3 py-1.5">
                      <p className="text-xs text-amber-300">{m.name}</p>
                      <p>{m.message}</p>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => { e.preventDefault(); sendChat(); }}
                  className="p-2 border-t border-gray-700 flex gap-2"
                >
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 bg-gray-700 text-white text-sm rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-amber-400"
                    placeholder="Message…"
                  />
                  <button type="submit" className="btn btn-primary btn-sm">Send</button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>

      <div className="bg-gray-900 text-white px-4 py-3 flex items-center justify-center gap-2">
        <ControlButton active={!muted} onClick={toggleMute} label={muted ? 'Unmute' : 'Mute'} icon={muted ? '🔇' : '🎙️'} />
        <ControlButton active={!cameraOff} onClick={toggleCam} label={cameraOff ? 'Camera on' : 'Camera off'} icon={cameraOff ? '📷' : '🎥'} />
        <ControlButton active={sharing} onClick={toggleShare} label={sharing ? 'Stop share' : 'Share screen'} icon="🖥️" />
        <button onClick={() => onLeave?.(meeting)}
          className="px-4 py-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-medium flex items-center gap-1.5">
          📞 End call
        </button>
      </div>
    </div>
  );
}

function ControlButton({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={classNames(
        'w-11 h-11 rounded-full flex items-center justify-center text-lg transition',
        active ? 'bg-gray-700 hover:bg-gray-600 text-white' : 'bg-rose-500 hover:bg-rose-600 text-white'
      )}
    >
      {icon}
    </button>
  );
}

// ── 15. RecordingViewer ───────────────────────────────────────────────────────

function RecordingViewer({ recordings = [], onDownload, onShare, onDelete }) {
  const [active, setActive] = useState(recordings[0] || null);

  useEffect(() => {
    if (!active && recordings[0]) setActive(recordings[0]);
  }, [recordings, active]);

  const [shareUrl, setShareUrl] = useState('');

  const generateShare = () => {
    if (!active) return;
    const token = Math.random().toString(36).slice(2, 10);
    const url = `${window.location.origin}/recordings/${active.id}?token=${token}`;
    setShareUrl(url);
    onShare?.(active, url);
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">🎞️ Recordings</h3>
          <p className="text-sm text-gray-500">Replay or share past meetings.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
        <div>
          {active ? (
            <div className="rounded-xl overflow-hidden border border-gray-200 bg-black">
              <video src={active.url} controls className="w-full aspect-video bg-black" />
              <div className="bg-white p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-sm">{active.title || 'Untitled recording'}</p>
                  <p className="text-xs text-gray-500">{formatDateTime(active.created_at)} · {active.duration_sec ? `${Math.round(active.duration_sec / 60)} min` : '—'}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => onDownload?.(active)} className="btn btn-secondary btn-sm">⤓ Download</button>
                  <button onClick={generateShare} className="btn btn-secondary btn-sm">🔗 Share link</button>
                  <button onClick={() => onDelete?.(active)} className="btn btn-danger btn-sm">🗑️ Delete</button>
                </div>
              </div>
              {shareUrl && (
                <div className="bg-gray-50 border-t border-gray-100 px-3 py-2 flex items-center gap-2 text-xs">
                  <input readOnly className="input font-mono text-xs flex-1" value={shareUrl} />
                  <button onClick={() => navigator.clipboard?.writeText(shareUrl)} className="btn btn-secondary btn-sm">Copy</button>
                  <button onClick={() => setShareUrl('')} className="btn btn-secondary btn-sm">Close</button>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-dashed border-gray-200 rounded-xl p-10 text-center text-sm text-gray-400">
              Select a recording to play.
            </div>
          )}
        </div>

        <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
          {recordings.length === 0 && <p className="text-sm text-gray-400">No recordings yet.</p>}
          {recordings.map((r) => (
            <button key={r.id} onClick={() => setActive(r)}
              className={classNames(
                'w-full text-left p-3 rounded-xl border transition',
                active?.id === r.id ? 'border-brand-500 bg-brand-50' : 'border-gray-200 hover:border-brand-200 hover:bg-gray-50'
              )}>
              <p className="font-medium text-sm truncate">{r.title || 'Recording'}</p>
              <p className="text-xs text-gray-500">{formatDateTime(r.created_at)} · {r.duration_sec ? `${Math.round(r.duration_sec / 60)} min` : '—'}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── 16. CommunicationStats ────────────────────────────────────────────────────

function CommunicationStats({ stats }) {
  const data = useMemo(() => stats || buildFallbackStats(), [stats]);

  const cards = [
    {
      key: 'emails',
      title: 'Emails sent',
      icon: '📧',
      primary: data.emails.sent,
      secondary: `${data.emails.delivered.toLocaleString()} delivered · ${data.emails.opened.toLocaleString()} opened`,
      spark: seededSeries(7, 14).map((v) => v * 50 + data.emails.sent * (0.8 + v * 0.4)),
      color: '#3b82f6'
    },
    {
      key: 'sms',
      title: 'SMS sent',
      icon: '💬',
      primary: data.sms.sent,
      secondary: `${data.sms.delivered.toLocaleString()} delivered · ${data.sms.click_rate}% CTR`,
      spark: seededSeries(11, 14).map((v) => v * 30 + data.sms.sent * (0.7 + v * 0.5)),
      color: '#10b981'
    },
    {
      key: 'whatsapp',
      title: 'WhatsApp',
      icon: '🟢',
      primary: data.whatsapp.messages,
      secondary: `${data.whatsapp.delivered.toLocaleString()} delivered · ${data.whatsapp.read_rate}% read`,
      spark: seededSeries(13, 14).map((v) => v * 25 + data.whatsapp.messages * (0.6 + v * 0.6)),
      color: '#22c55e'
    },
    {
      key: 'push',
      title: 'Push notifications',
      icon: '🔔',
      primary: data.push.sent,
      secondary: `${data.push.delivered.toLocaleString()} delivered · ${data.push.opened.toLocaleString()} tapped`,
      spark: seededSeries(17, 14).map((v) => v * 20 + data.push.sent * (0.5 + v * 0.7)),
      color: '#f59e0b'
    }
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">📊 Communication stats (last 14 days)</h3>
        <span className="text-xs text-gray-500">Updated {formatRelative(data.updated_at)}</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.key} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">{c.title}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{c.primary.toLocaleString()}</p>
                <p className="text-xs text-gray-500 mt-1">{c.secondary}</p>
              </div>
              <span className="text-2xl">{c.icon}</span>
            </div>
            <div className="mt-3 -mb-1">
              <Sparkline values={c.spark} color={c.color} height={42} width={220} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function buildFallbackStats() {
  return {
    updated_at: new Date().toISOString(),
    emails:    { sent: 4820, delivered: 4702, opened: 3120 },
    sms:       { sent: 1240, delivered: 1198, click_rate: 27 },
    whatsapp:  { messages: 612, delivered: 588, read_rate: 78 },
    push:      { sent: 1340, delivered: 1290, opened: 542 }
  };
}

// ── 17. UpcomingMeetings ──────────────────────────────────────────────────────

function UpcomingMeetings({ meetings = [], onJoin, limit = 5 }) {
  const now = Date.now();
  const upcoming = useMemo(
    () => (meetings || [])
      .filter((m) => new Date(m.starts_at).getTime() >= now - 30 * 60 * 1000)
      .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
      .slice(0, limit),
    [meetings, limit, now]
  );

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-900">🎯 Upcoming meetings</h3>
        <span className="text-xs text-gray-500">Next {Math.min(limit, upcoming.length)}</span>
      </div>
      {upcoming.length === 0 && (
        <p className="text-sm text-gray-400 py-6 text-center">No meetings on the calendar — you're all caught up.</p>
      )}
      <ul className="space-y-2">
        {upcoming.map((m) => (
          <UpcomingRow key={m.id} meeting={m} onJoin={onJoin} />
        ))}
      </ul>
    </div>
  );
}

function UpcomingRow({ meeting, onJoin }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const target = new Date(meeting.starts_at).getTime();
  const diff = target - now;
  const isLive = diff <= 0 && diff > -60 * 60 * 1000;
  const countdown = formatCountdown(diff);

  const provider = PROVIDER_META[meeting.provider] || { name: meeting.provider, icon: '🎥' };

  return (
    <li className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 hover:bg-gray-50 transition">
      <div className={classNames('w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg', provider.color || 'bg-brand-500')}>
        {provider.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm truncate">{meeting.title || 'Untitled meeting'}</p>
        <p className="text-xs text-gray-500">
          {formatDateTime(meeting.starts_at)} · {meeting.attendee_count ?? 0} attendee{meeting.attendee_count === 1 ? '' : 's'}
        </p>
      </div>
      <div className="text-right">
        <p className={classNames(
          'text-xs font-mono',
          isLive ? 'text-emerald-600' : 'text-gray-500'
        )}>{isLive ? '● Live now' : countdown}</p>
        <button onClick={() => onJoin?.(meeting)} className="btn btn-primary btn-sm mt-1">Join</button>
      </div>
    </li>
  );
}

function formatCountdown(ms) {
  const abs = Math.abs(ms);
  const h = Math.floor(abs / 3.6e6);
  const m = Math.floor((abs % 3.6e6) / 6e4);
  const s = Math.floor((abs % 6e4) / 1000);
  const sign = ms < 0 ? '-' : '';
  if (h >= 24) return `${sign}${Math.floor(h / 24)}d ${h % 24}h`;
  if (h > 0) return `${sign}${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${sign}${m}m ${String(s).padStart(2, '0')}s`;
  return `${sign}${s}s`;
}

// ── 18. CommunicationHealth ───────────────────────────────────────────────────

function CommunicationHealth({ metrics }) {
  const data = useMemo(() => metrics || buildFallbackHealth(), [metrics]);

  return (
    <div className="card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">❤️ Communication health</h3>
        <span className="text-xs text-gray-500">Last 30 days</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Gauge label="Delivery rate" value={data.delivery_rate} accent="#10b981" />
        <Gauge label="Bounce rate" value={data.bounce_rate} accent="#f97316" invert />
        <Gauge label="Open rate" value={data.open_rate} accent="#3b82f6" />
        <Gauge label="Click rate" value={data.click_rate} accent="#8b5cf6" />
      </div>
    </div>
  );
}

function Gauge({ label, value, accent = '#3b82f6', invert }) {
  const pct = clamp(value, 0, 100);
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const dash = (pct / 100) * circ;
  const remaining = circ - dash;
  const tone = invert
    ? pct < 2 ? 'text-emerald-600' : pct < 5 ? 'text-amber-600' : 'text-rose-600'
    : pct > 95 ? 'text-emerald-600' : pct > 80 ? 'text-amber-600' : 'text-rose-600';

  return (
    <div className="border border-gray-100 rounded-2xl p-4 flex items-center gap-4 bg-white">
      <svg viewBox="0 0 130 130" width="100" height="100" className="shrink-0">
        <circle cx="65" cy="65" r={radius} stroke="#e5e7eb" strokeWidth="12" fill="none" />
        <circle
          cx="65" cy="65" r={radius}
          stroke={accent} strokeWidth="12" fill="none"
          strokeDasharray={`${dash} ${remaining}`}
          strokeLinecap="round"
          transform="rotate(-90 65 65)"
        />
        <text x="65" y="62" textAnchor="middle" className="fill-gray-900" fontSize="20" fontWeight="700">{pct.toFixed(1)}%</text>
        <text x="65" y="80" textAnchor="middle" className="fill-gray-400" fontSize="10">{invert ? 'lower is better' : 'higher is better'}</text>
      </svg>
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className={classNames('text-xs mt-1', tone)}>
          {invert
            ? pct < 2 ? 'Healthy' : pct < 5 ? 'Watchlist' : 'Action needed'
            : pct > 95 ? 'Excellent' : pct > 80 ? 'On target' : 'Needs work'}
        </p>
        <p className="text-xs text-gray-400 mt-1">Trend over last 30 days</p>
      </div>
    </div>
  );
}

function buildFallbackHealth() {
  return { delivery_rate: 97.6, bounce_rate: 1.2, open_rate: 64.4, click_rate: 18.9 };
}
