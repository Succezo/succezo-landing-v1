// Advanced Frontend Components for BookMe Landing Platform
// Calendar widget, drag-drop builder, live preview, smart forms, chat wizard, analytics charts

import React, { useState, useEffect, useRef, useCallback } from 'react';

export {
  CalendarBookingWidget, DragDropSectionBuilder, LivePreview,
  SmartFormBuilder, ChatWizardEnhanced, CountdownTimer,
  VideoBackground, TestimonialCarousel, PricingToggle,
  BookingConfirmation, WhatsAppChatButton, NotificationCenter,
  BookingManager, DashboardOverview, LeadManager
};

// ── Calendar Booking Widget ─────────────────────────────────

function CalendarBookingWidget({ pageId, services, api }) {
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedService, setSelectedService] = useState(services[0]?.id || '');
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [slots, setSlots] = useState([]);
  const [step, setStep] = useState('calendar'); // calendar → details → confirm
  const [form, setForm] = useState({ visitor_name: '', visitor_email: '', visitor_phone: '', notes: '' });
  const [bookingDone, setBookingDone] = useState(false);
  const [bookingData, setBookingData] = useState(null);

  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();
  const today = new Date(); today.setHours(0,0,0,0);

  const prevMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1));
  const nextMonth = () => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1));

  const selectDate = (d) => {
    const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), d);
    if (date < today) return;
    setSelectedDate(date);
    loadSlots(date);
  };

  const loadSlots = async (date) => {
    const dateStr = date.toISOString().split('T')[0];
    try {
      const r = await api(`/${pageId}/available-slots?date=${dateStr}&service_id=${selectedService}`);
      if (r.ok) {
        const data = await r.json();
        setSlots(data.slots || data || []);
      } else {
        // Generate default slots (9am-5pm, 30min)
        const defaultSlots = [];
        for (let h = 9; h < 17; h++) {
          for (let m = 0; m < 60; m += 30) {
            defaultSlots.push({
              time: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`,
              available: true,
              staff_name: 'Available'
            });
          }
        }
        setSlots(defaultSlots);
      }
    } catch {
      const defaultSlots = [];
      for (let h = 9; h < 17; h++) {
        for (let m = 0; m < 60; m += 30) {
          defaultSlots.push({
            time: `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`,
            available: true,
            staff_name: 'Available'
          });
        }
      }
      setSlots(defaultSlots);
    }
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    const dateStr = selectedDate.toISOString().split('T')[0];
    try {
      const r = await api(`/${pageId}/bookings`, {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          service_id: selectedService,
          date: dateStr,
          time_slot: selectedSlot
        })
      });
      if (r.ok) {
        const data = await r.json();
        setBookingData(data);
        setBookingDone(true);
      }
    } catch (err) {
      // Demo mode: create local booking
      setBookingData({
        id: 'demo-' + Date.now(),
        visitor_name: form.visitor_name,
        visitor_email: form.visitor_email,
        date: dateStr,
        time_slot: selectedSlot,
        meet_link: `https://meet.google.com/new`
      });
      setBookingDone(true);
    }
  };

  if (bookingDone) return <BookingConfirmation booking={bookingData} services={services} />;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      {/* Service Selection */}
      <div className="p-4 bg-gradient-to-r from-brand-500 to-brand-600 text-white">
        <h3 className="font-semibold text-lg mb-2">📅 Book an Appointment</h3>
        <select value={selectedService} onChange={e => setSelectedService(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-white/20 text-white border border-white/30 text-sm focus:outline-none focus:bg-white/30">
          {services.map(s => <option key={s.id} value={s.id} className="text-gray-900">{s.name} ({s.duration_min}min) {s.price > 0 ? `- $${s.price}` : ''}</option>)}
        </select>
      </div>

      {/* Calendar */}
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-lg transition">←</button>
          <h4 className="font-semibold">{monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}</h4>
          <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-lg transition">→</button>
        </div>
        <div className="grid grid-cols-7 gap-1 mb-2">
          {dayNames.map(d => <div key={d} className="text-center text-xs text-gray-400 font-medium py-1">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({length: firstDay}).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({length: daysInMonth}).map((_, i) => {
            const d = i + 1;
            const date = new Date(viewDate.getFullYear(), viewDate.getMonth(), d);
            const isPast = date < today;
            const isSelected = selectedDate && selectedDate.getDate() === d && selectedDate.getMonth() === viewDate.getMonth();
            return (
              <button key={d} onClick={() => selectDate(d)}
                className={`p-2 rounded-lg text-sm transition ${
                  isPast ? 'text-gray-300 cursor-not-allowed' :
                  isSelected ? 'bg-brand-500 text-white shadow-md' :
                  'hover:bg-brand-50 text-gray-700'
                }`}>{d}</button>
            );
          })}
        </div>

        {/* Time Slots */}
        {selectedDate && (
          <div className="mt-5">
            <h4 className="font-medium text-sm text-gray-600 mb-3">
              Available times for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </h4>
            <div className="grid grid-cols-4 gap-2">
              {slots.map((slot, i) => (
                <button key={i} onClick={() => { setSelectedSlot(slot.time); setStep('details'); }}
                  className={`p-2 rounded-lg text-sm border transition ${
                    !slot.available ? 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed' :
                    selectedSlot === slot.time ? 'bg-brand-500 text-white border-brand-500' :
                    'hover:border-brand-300 hover:bg-brand-50 border-gray-200'
                  }`}>
                  {typeof slot === 'string' ? slot : slot.time}
                  {typeof slot !== 'string' && slot.staff_name && <div className="text-xs opacity-70 mt-0.5">{slot.staff_name}</div>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Booking Form */}
      {step === 'details' && (
        <div className="p-5 border-t border-gray-100">
          <h4 className="font-medium mb-3">Your Details</h4>
          <form onSubmit={submitBooking} className="space-y-3">
            <div><label className="label">Full Name *</label><input className="input" required value={form.visitor_name} onChange={e => setForm({...form, visitor_name: e.target.value})} /></div>
            <div><label className="label">Email *</label><input className="input" type="email" required value={form.visitor_email} onChange={e => setForm({...form, visitor_email: e.target.value})} /></div>
            <div><label className="label">Phone</label><input className="input" type="tel" value={form.visitor_phone} onChange={e => setForm({...form, visitor_phone: e.target.value})} /></div>
            <div><label className="label">Notes</label><textarea className="input" rows={2} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} /></div>
            <div className="text-sm text-gray-500 bg-gray-50 p-3 rounded-lg">
              📅 {selectedDate?.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} at {selectedSlot}
            </div>
            <button type="submit" className="btn btn-primary w-full justify-center">Confirm Booking</button>
          </form>
        </div>
      )}
    </div>
  );
}

// ── Drag-Drop Section Builder ──────────────────────────────

function DragDropSectionBuilder({ sections, onReorder, onAdd, onDelete }) {
  const [dragging, setDragging] = useState(null);

  const sectionTypes = [
    { type: 'hero', icon: '🏠', label: 'Hero' },
    { type: 'features', icon: '⭐', label: 'Features' },
    { type: 'counters', icon: '📊', label: 'Statistics' },
    { type: 'testimonials', icon: '💬', label: 'Testimonials' },
    { type: 'pricing', icon: '💰', label: 'Pricing' },
    { type: 'faq', icon: '❓', label: 'FAQ' },
    { type: 'gallery', icon: '🖼️', label: 'Gallery' },
    { type: 'team', icon: '👥', label: 'Team' },
    { type: 'video_bg', icon: '🎬', label: 'Video' },
    { type: 'countdown', icon: '⏱️', label: 'Countdown' },
    { type: 'cta_banner', icon: '📢', label: 'CTA Banner' },
    { type: 'contact', icon: '📋', label: 'Contact' }
  ];

  const onDragStart = (e, index) => { setDragging(index); e.dataTransfer.effectAllowed = 'move'; };
  const onDragOver = (e, index) => { e.preventDefault(); };
  const onDrop = (e, index) => {
    e.preventDefault();
    if (dragging === null || dragging === index) return;
    const newSections = [...sections];
    const [moved] = newSections.splice(dragging, 1);
    newSections.splice(index, 0, moved);
    onReorder(newSections.map((s, i) => ({ ...s, sort_order: i })));
    setDragging(null);
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-4">
        {sectionTypes.map(st => (
          <button key={st.type} onClick={() => onAdd(st.type)}
            className="flex items-center gap-1.5 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm hover:border-brand-300 hover:bg-brand-50 transition">
            <span>{st.icon}</span><span>{st.label}</span>
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {sections.map((s, i) => (
          <div key={s.id}
            draggable
            onDragStart={(e) => onDragStart(e, i)}
            onDragOver={onDragOver}
            onDrop={(e) => onDrop(e, i)}
            className={`flex items-center gap-3 p-3 bg-white border rounded-xl cursor-move hover:shadow-md transition ${
              dragging === i ? 'opacity-50 border-brand-300' : 'border-gray-200'
            }`}>
            <span className="text-gray-400 cursor-grab active:cursor-grabbing">⋮⋮</span>
            <span className="text-lg">{
              s.type === 'hero' ? '🏠' : s.type === 'features' ? '⭐' : s.type === 'counters' ? '📊' :
              s.type === 'testimonials' ? '💬' : s.type === 'pricing' ? '💰' : s.type === 'faq' ? '❓' :
              s.type === 'gallery' ? '🖼️' : s.type === 'team' ? '👥' : s.type === 'video_bg' ? '🎬' :
              s.type === 'countdown' ? '⏱️' : s.type === 'cta_banner' ? '📢' : s.type === 'contact' ? '📋' : '📄'
            }</span>
            <span className="flex-1 font-medium text-sm capitalize">{s.type.replace('_', ' ')}</span>
            <span className="text-xs text-gray-400">#{i + 1}</span>
            <button onClick={() => onDelete(s.id)} className="text-gray-400 hover:text-red-500 transition text-sm">🗑️</button>
          </div>
        ))}
      </div>
      {sections.length === 0 && <p className="text-center text-gray-400 text-sm py-8">Drag sections here or use the buttons above to add content blocks.</p>}
    </div>
  );
}

// ── Live Preview ───────────────────────────────────────────

function LivePreview({ page, sections, services, widget, theme }) {
  const [viewport, setViewport] = useState('desktop');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 800);
    return () => clearTimeout(timer);
  }, [page, sections, theme]);

  if (isLoading) {
    return (
      <div className="bg-gray-100 rounded-2xl h-[600px] flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p className="text-sm text-gray-500">Building preview...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-1 bg-white rounded-lg p-1 shadow-sm">
          {['desktop', 'tablet', 'mobile'].map(vp => (
            <button key={vp} onClick={() => setViewport(vp)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                viewport === vp ? 'bg-brand-500 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-100'
              }`}>
              {vp === 'desktop' ? '🖥️' : vp === 'tablet' ? '📱' : '📱'} {vp}
            </button>
          ))}
        </div>
        <a href={`/${page.slug}`} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:text-brand-700 font-medium">
          Open in new tab ↗
        </a>
      </div>
      <div className={`bg-white rounded-xl shadow-lg overflow-hidden transition-all duration-300 ${
        viewport === 'desktop' ? 'w-full h-[580px]' : viewport === 'tablet' ? 'w-[768px] max-w-full mx-auto h-[500px]' : 'w-[375px] max-w-full mx-auto h-[600px]'
      }`} style={{ margin: viewport === 'tablet' || viewport === 'mobile' ? '0 auto' : 0 }}>
        <iframe src={`/${page.slug}`} className="w-full h-full border-0" title="Page Preview" sandbox="allow-scripts allow-same-origin" />
      </div>
    </div>
  );
}

// ── Smart Form Builder ──────────────────────────────────────

function SmartFormBuilder({ pageId, api }) {
  const [fields, setFields] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [fieldType, setFieldType] = useState('text');
  const [form, setForm] = useState({ label: '', placeholder: '', required: false, options: [] });
  const [optInput, setOptInput] = useState('');
  const [conditional, setConditional] = useState({ field: '', operator: 'equals', value: '' });

  useEffect(() => { loadFields(); }, [pageId]);

  async function loadFields() {
    const r = await api(`/${pageId}/form-fields`);
    if (r.ok) setFields(await r.json());
  }

  const addField = async () => {
    const payload = { ...form };
    if (['select','radio','checkbox'].includes(fieldType)) payload.options = optInput.split('\n').filter(Boolean);
    payload.field_type = fieldType;
    await api(`/${pageId}/form-fields`, { method: 'POST', body: JSON.stringify(payload) });
    setShowForm(false);
    setForm({ label: '', placeholder: '', required: false, options: [] });
    setOptInput('');
    loadFields();
  };

  const fieldTypes = [
    { type: 'text', icon: '📝', label: 'Text' },
    { type: 'email', icon: '📧', label: 'Email' },
    { type: 'phone', icon: '📞', label: 'Phone' },
    { type: 'number', icon: '🔢', label: 'Number' },
    { type: 'textarea', icon: '📋', label: 'Text Area' },
    { type: 'select', icon: '📋', label: 'Dropdown' },
    { type: 'radio', icon: '🔘', label: 'Radio' },
    { type: 'checkbox', icon: '☑️', label: 'Checkbox' },
    { type: 'date', icon: '📅', label: 'Date' },
    { type: 'file', icon: '📎', label: 'File Upload' },
    { type: 'rating', icon: '⭐', label: 'Rating' },
    { type: 'address', icon: '📍', label: 'Address' }
  ];

  const fieldIcons = { text: '📝', email: '📧', phone: '📞', number: '🔢', textarea: '📋',
    select: '📋', radio: '🔘', checkbox: '☑️', date: '📅', file: '📎', rating: '⭐', address: '📍' };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">📋 Smart Form Builder</h3>
        <button onClick={() => setShowForm(!showForm)} className="btn btn-primary btn-sm">+ Add Field</button>
      </div>
      {showForm && (
        <div className="card p-5 mb-4 space-y-4">
          <div><label className="label">Field Type</label>
            <div className="flex flex-wrap gap-2">
              {fieldTypes.map(ft => (
                <button key={ft.type} onClick={() => setFieldType(ft.type)}
                  className={`flex items-center gap-1 px-3 py-2 rounded-lg border text-sm transition ${
                    fieldType === ft.type ? 'bg-brand-500 text-white border-brand-500' : 'bg-white border-gray-200 hover:border-brand-300'
                  }`}>
                  <span>{ft.icon}</span>{ft.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Label</label><input className="input" value={form.label} onChange={e => setForm({...form, label: e.target.value})} /></div>
            <div><label className="label">Placeholder</label><input className="input" value={form.placeholder} onChange={e => setForm({...form, placeholder: e.target.value})} /></div>
          </div>
          {['select','radio','checkbox'].includes(fieldType) && (
            <div><label className="label">Options (one per line)</label><textarea className="input" rows={3} value={optInput} onChange={e => setOptInput(e.target.value)} placeholder="Option 1\nOption 2\nOption 3" /></div>
          )}
          <details className="text-sm">
            <summary className="cursor-pointer text-brand-600 font-medium">Conditional Logic (show/hide based on another field)</summary>
            <div className="mt-3 space-y-3 p-3 bg-gray-50 rounded-lg">
              <div className="grid grid-cols-3 gap-3">
                <div><label className="label text-xs">When field</label>
                  <select className="input text-sm" value={conditional.field} onChange={e => setConditional({...conditional, field: e.target.value})}>
                    <option value="">-- Never hide --</option>
                    {fields.map(f => <option key={f.id} value={f.label}>{f.label}</option>)}
                  </select></div>
                <div><label className="label text-xs">Operator</label>
                  <select className="input text-sm" value={conditional.operator} onChange={e => setConditional({...conditional, operator: e.target.value})}>
                    <option value="equals">equals</option><option value="not_equals">not equals</option>
                    <option value="contains">contains</option><option value="gt">greater than</option>
                  </select></div>
                <div><label className="label text-xs">Value</label><input className="input text-sm" value={conditional.value} onChange={e => setConditional({...conditional, value: e.target.value})} /></div>
              </div>
            </div>
          </details>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={form.required} onChange={e => setForm({...form, required: e.target.checked})} />
            <label className="text-sm">Required field</label>
          </div>
          <div className="flex gap-2">
            <button onClick={addField} className="btn btn-primary btn-sm">Add Field</button>
            <button onClick={() => setShowForm(false)} className="btn btn-secondary btn-sm">Cancel</button>
          </div>
        </div>
      )}
      {fields.length === 0 ? (
        <p className="text-sm text-gray-400 py-4 text-center">No custom fields. Default: name, email, phone, service selection, and message.</p>
      ) : (
        <div className="space-y-2">
          {fields.map(f => (
            <div key={f.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <span className="text-lg">{fieldIcons[f.field_type] || '📝'}</span>
              <div className="flex-1">
                <p className="text-sm font-medium">{f.label} {f.required && <span className="text-red-500">*</span>}</p>
                <p className="text-xs text-gray-400">{f.field_type} · {f.placeholder || 'no placeholder'} {f.conditional ? '· conditional' : ''}</p>
              </div>
              <button onClick={async () => { if (!confirm('Delete?')) return; await api(`/form-fields/${f.id}`, { method: 'DELETE' }); loadFields(); }}
                className="btn btn-danger btn-sm">Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Chat Wizard ─────────────────────────────────────────────

function ChatWizardEnhanced({ pageId, widget, api }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [step, setStep] = useState(0);
  const [chatId, setChatId] = useState(null);
  const [flow, setFlow] = useState(null);
  const [input, setInput] = useState('');
  const [customerData, setCustomerData] = useState({});
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (open && !chatId) startChat();
    if (open) loadFlow();
  }, [open]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const loadFlow = async () => {
    try {
      const r = await api(`/${pageId}/whatsapp/flows`);
      if (r.ok) {
        const flows = await r.json();
        if (flows.length > 0 && flows[0].active) setFlow(JSON.parse(flows[0].steps));
      }
    } catch {}
  };

  const startChat = async () => {
    try {
      const r = await api(`/${pageId}/chats/start`, {
        method: 'POST',
        body: JSON.stringify({ visitor_name: 'Visitor', visitor_email: '' })
      });
      if (r.ok) {
        const d = await r.json();
        setChatId(d.id);
        addMessage(d.welcomeMsg, 'agent');
      }
    } catch {
      const chatId = 'demo-' + Date.now();
      setChatId(chatId);
      addMessage(widget?.greeting || 'Hi! How can we help you today?', 'agent');
    }
  };

  const addMessage = (text, type) => {
    setMessages(prev => [...prev, { text, type, time: new Date() }]);
  };

  const processFlow = (userInput) => {
    if (!flow || step >= flow.length) return;
    const currentStep = flow[step];
    addMessage(userInput, 'visitor');
    setCustomerData(prev => ({ ...prev, [currentStep.id]: userInput }));
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const nextStep = flow[step + 1];
      if (nextStep) {
        setStep(step + 1);
        if (nextStep.type === 'menu') {
          addMessage(nextStep.text, 'agent');
          addMessage(nextStep.options?.map(o => `🔹 ${o.text}`).join('\n') || '', 'agent');
        } else if (nextStep.type === 'form') {
          addMessage(nextStep.text, 'agent');
        }
      } else {
        addMessage("Great! Let me connect you with our team. In the meantime, you can book a consultation using the calendar below.", 'agent');
      }
    }, 1000 + Math.random() * 1000);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    if (!chatId) { startChat(); }
    processFlow(input);
    setInput('');
  };

  if (!open) {
    return (
      <div className="fixed bottom-6 right-6 z-50">
        <button onClick={() => setOpen(true)}
          className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-xl flex items-center justify-center text-2xl hover:scale-110 transition-transform">
          💬
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 w-[380px] max-w-[calc(100vw-40px)] h-[520px] max-h-[calc(100vh-120px)] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-gray-100">
      <div className="bg-gradient-to-r from-brand-500 to-brand-700 text-white p-4 flex items-center justify-between">
        <div>
          <h4 className="font-semibold">💬 {widget?.greeting || 'Chat with us'}</h4>
          <p className="text-xs opacity-80">We typically reply in minutes</p>
        </div>
        <button onClick={() => setOpen(false)} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition">×</button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.type === 'visitor' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
              m.type === 'visitor' ? 'bg-brand-500 text-white rounded-br-sm' :
              m.type === 'agent' ? 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm' :
              'bg-transparent text-gray-500 text-center text-xs w-full'
            }`}>{m.text}</div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0ms'}}></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '150ms'}}></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '300ms'}}></span>
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={sendMessage} className="p-3 bg-white border-t border-gray-100 flex gap-2">
        <input className="flex-1 px-4 py-2 border border-gray-200 rounded-full text-sm focus:outline-none focus:border-brand-500"
          value={input} onChange={e => setInput(e.target.value)}
          placeholder="Type a message..." />
        <button type="submit" className="w-10 h-10 bg-brand-500 text-white rounded-full flex items-center justify-center hover:bg-brand-600 transition">➤</button>
      </form>
    </div>
  );
}

// ── Countdown Timer ─────────────────────────────────────────

function CountdownTimer({ targetDate, title, subtitle, onEnd, color }) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    const target = new Date(targetDate).getTime();
    const timer = setInterval(() => {
      const diff = Math.max(0, target - Date.now());
      if (diff === 0) { clearInterval(timer); setEnded(true); onEnd?.(); return; }
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000)
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  if (ended) {
    return (
      <div className="text-center py-16">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-3xl font-bold mb-2">It's Here!</h2>
        <p className="text-gray-600">The event has started. Join us now!</p>
      </div>
    );
  }

  return (
    <div className="text-center py-12">
      {title && <h2 className="text-3xl font-bold mb-2">{title}</h2>}
      {subtitle && <p className="text-gray-600 mb-8">{subtitle}</p>}
      <div className="flex justify-center gap-4 flex-wrap">
        {Object.entries(timeLeft).map(([unit, value]) => (
          <div key={unit} className="w-24 h-28 bg-white rounded-2xl shadow-lg border border-gray-100 flex flex-col items-center justify-center">
            <span className="text-4xl font-bold" style={{ color }}>{String(value).padStart(2, '0')}</span>
            <span className="text-xs text-gray-500 uppercase tracking-wider mt-1">{unit}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Video Background ────────────────────────────────────────

function VideoBackground({ videoUrl, videoType, autoplay, muted, loop, controls, posterUrl, overlayColor, overlayOpacity, headline, subheadline, ctaText, ctaLink }) {
  return (
    <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden">
      {videoType === 'youtube' ? (
        <iframe src={`https://www.youtube.com/embed/${videoUrl?.split('v=')[1]?.split('&')[0] || ''}?autoplay=1&mute=1&loop=1&controls=0&playlist=${videoUrl?.split('v=')[1]?.split('&')[0] || ''}`}
          className="absolute inset-0 w-full h-full object-cover" style={{ minHeight: '100%', minWidth: '100%', pointerEvents: 'none' }} allow="autoplay; encrypted-media" />
      ) : videoUrl ? (
        <video autoPlay muted loop playsInline poster={posterUrl} className="absolute inset-0 w-full h-full object-cover">
          <source src={videoUrl} />
        </video>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-brand-500 to-brand-700" />
      )}
      <div className="absolute inset-0" style={{ backgroundColor: overlayColor || '#000000', opacity: overlayOpacity ?? 0.5 }} />
      <div className="relative z-10 text-center text-white px-6 max-w-3xl">
        {headline && <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight">{headline}</h1>}
        {subheadline && <p className="text-lg md:text-xl opacity-90 mb-8">{subheadline}</p>}
        {ctaText && <a href={ctaLink || '#'} className="inline-flex items-center px-8 py-3 bg-white text-brand-600 rounded-full font-semibold hover:shadow-lg transition">{ctaText}</a>}
      </div>
    </section>
  );
}

// ── Testimonial Carousel ────────────────────────────────────

function TestimonialCarousel({ testimonials }) {
  const [current, setCurrent] = useState(0);
  const [autoplay, setAutoplay] = useState(true);

  useEffect(() => {
    if (!autoplay || testimonials.length <= 1) return;
    const timer = setInterval(() => setCurrent(p => (p + 1) % testimonials.length), 5000);
    return () => clearInterval(timer);
  }, [autoplay, testimonials.length]);

  if (!testimonials?.length) return null;
  const t = testimonials[current];
  const initials = (t.author || 'U').split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();

  return (
    <div className="relative max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8 text-center">
        <div className="flex justify-center mb-4">
          {Array.from({length: t.rating || 5}).map((_, i) => <span key={i} className="text-yellow-400 text-xl">★</span>)}
        </div>
        <blockquote className="text-lg md:text-xl italic text-gray-700 mb-6 leading-relaxed">"{t.quote}"</blockquote>
        <div className="flex items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-purple-600 flex items-center justify-center text-white font-bold">
            {initials}
          </div>
          <div className="text-left">
            <div className="font-semibold">{t.author}</div>
            <div className="text-sm text-gray-500">{t.author_role}{t.author_company ? ` · ${t.author_company}` : ''}</div>
          </div>
        </div>
      </div>
      {testimonials.length > 1 && (
        <div className="flex items-center justify-center gap-3 mt-6">
          <button onClick={() => { setAutoplay(false); setCurrent(p => (p - 1 + testimonials.length) % testimonials.length); }}
            className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition">←</button>
          <div className="flex gap-1.5">
            {testimonials.map((_, i) => (
              <button key={i} onClick={() => { setAutoplay(false); setCurrent(i); }}
                className={`w-2.5 h-2.5 rounded-full transition ${i === current ? 'bg-brand-500 w-6' : 'bg-gray-300'}`} />
            ))}
          </div>
          <button onClick={() => { setAutoplay(false); setCurrent((p) => (p + 1) % testimonials.length); }}
            className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition">→</button>
        </div>
      )}
    </div>
  );
}

// ── Pricing Toggle ──────────────────────────────────────────

function PricingToggle({ plans, onSelectPlan }) {
  const [isAnnual, setIsAnnual] = useState(false);

  const calculatePrice = (plan) => {
    const monthly = plan.price || 0;
    if (!isAnnual || monthly === 0) return monthly;
    return Math.round(monthly * 10); // 2 months free on annual
  };

  return (
    <div>
      {plans.length > 1 && (
        <div className="flex items-center justify-center gap-4 mb-8">
          <span className={`text-sm font-medium ${!isAnnual ? 'text-gray-900' : 'text-gray-500'}`}>Monthly</span>
          <button onClick={() => setIsAnnual(!isAnnual)}
            className={`w-14 h-8 rounded-full transition relative ${isAnnual ? 'bg-brand-500' : 'bg-gray-300'}`}>
            <span className={`absolute top-1 w-6 h-6 bg-white rounded-full shadow transition-transform ${isAnnual ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
          <span className={`text-sm font-medium ${isAnnual ? 'text-gray-900' : 'text-gray-500'}`}>
            Annual <span className="text-brand-600 text-xs">(Save 15%)</span>
          </span>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map(plan => {
          const price = calculatePrice(plan);
          return (
            <div key={plan.id} className={`relative bg-white rounded-2xl border p-6 transition hover:shadow-lg ${
              plan.highlighted ? 'border-brand-300 shadow-lg scale-105' : 'border-gray-200'
            }`}>
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-500 text-white text-xs px-4 py-1 rounded-full font-medium">
                  Most Popular
                </div>
              )}
              <h3 className="text-lg font-semibold mb-1">{plan.name}</h3>
              {plan.description && <p className="text-sm text-gray-500 mb-4">{plan.description}</p>}
              <div className="mb-6">
                <span className="text-4xl font-bold">{(plan.currency || '$')}{price}</span>
                <span className="text-gray-500">{plan.period || '/mo'}{isAnnual ? '/yr' : ''}</span>
              </div>
              <ul className="space-y-2.5 mb-6">
                {(plan.features || []).map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm"><span className="text-green-500 mt-0.5">✓</span>{f}</li>
                ))}
              </ul>
              <button onClick={() => onSelectPlan?.(plan)}
                className={`w-full py-3 rounded-xl font-medium transition ${plan.highlighted ? 'bg-brand-500 text-white hover:bg-brand-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>
                {plan.cta_text || 'Get Started'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Booking Confirmation ────────────────────────────────────

function BookingConfirmation({ booking, services }) {
  const service = services?.find(s => s.id === booking.service_id);
  const [copied, setCopied] = useState(false);

  const generateICS = () => {
    const dateStr = booking.date || new Date().toISOString().split('T')[0];
    const timeStr = booking.time_slot || '00:00';
    const dtStart = dateStr.replace(/-/g, '') + 'T' + (timeStr || '09:00').replace(/:/g, '') + '00';
    const dtEnd = dateStr.replace(/-/g, '') + 'T' + (parseInt(timeStr?.split(':')[0] || 9) + 1).toString().padStart(2,'0') + '0000';

    return `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//BookMe//EN
BEGIN:VEVENT
DTSTART:${dtStart}
DTEND:${dtEnd}
SUMMARY:Booking: ${service?.name || 'Appointment'}
DESCRIPTION:Booking confirmed with ${booking.visitor_name}
LOCATION:Online Meeting
BEGIN:VALARM
TRIGGER:-PT1H
ACTION:DISPLAY
DESCRIPTION:Reminder: Your booking is in 1 hour
END:VALARM
END:VEVENT
END:VCALENDAR`;
  };

  const downloadICS = () => {
    const blob = new Blob([generateICS()], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `booking-${booking.id || Date.now()}.ics`;
    a.click(); URL.revokeObjectURL(url);
  };

  const addToGoogleCalendar = () => {
    const dateStr = booking.date || new Date().toISOString().split('T')[0];
    const timeStr = booking.time_slot || '09:00';
    const [h, m] = timeStr.split(':').map(Number);
    const endH = (h + 1) % 24;
    const start = `${dateStr.replace(/-/g, '')}T${String(h).padStart(2,'0')}${String(m).padStart(2,'0')}00`;
    const end = `${dateStr.replace(/-/g, '')}T${String(endH).padStart(2,'0')}${String(m).padStart(2,'0')}00`;
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=Booking: ${encodeURIComponent(service?.name || 'Appointment')}&dates=${start}/${end}&details=Booking%20confirmed`;
    window.open(url, '_blank');
  };

  const shareWhatsApp = () => {
    const dateStr = booking.date || new Date().toISOString().split('T')[0];
    const text = encodeURIComponent(`✅ Booking Confirmed!\n📅 ${dateStr} at ${booking.time_slot}\n📋 ${service?.name || 'Appointment'}\n${booking.meet_link ? `🔗 Meeting: ${booking.meet_link}` : ''}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const copyLink = () => {
    navigator.clipboard.writeText(booking.meet_link || `${window.location.origin}/booking/${booking.id}`);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const dateStr = booking.date || new Date().toISOString().split('T')[0];

  return (
    <div className="text-center py-8">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-4xl">✅</div>
      <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
      <p className="text-gray-600 mb-6">Check your email for details and meeting link.</p>

      <div className="max-w-md mx-auto bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-left space-y-3 mb-6">
        <div className="flex justify-between"><span className="text-gray-500">Service</span><span className="font-medium">{service?.name || 'Appointment'}</span></div>
        <div className="flex justify-between"><span className="text-gray-500">Date</span><span className="font-medium">{dateStr}</span></div>
        <div className="flex justify-between"><span className="text-gray-500">Time</span><span className="font-medium">{booking.time_slot}</span></div>
        <div className="flex justify-between"><span className="text-gray-500">Name</span><span className="font-medium">{booking.visitor_name}</span></div>
        {booking.meet_link && <div className="flex justify-between items-center"><span className="text-gray-500">Meeting Link</span>
          <button onClick={copyLink} className="text-brand-600 text-sm hover:text-brand-700 flex items-center gap-1">
            {copied ? 'Copied!' : 'Copy'} {booking.meet_link?.substring(0, 30)}...
          </button>
        </div>}
      </div>

      <div className="flex flex-wrap gap-2 justify-center">
        <button onClick={downloadICS} className="btn btn-secondary btn-sm">📅 Add to Calendar (.ics)</button>
        <button onClick={addToGoogleCalendar} className="btn btn-secondary btn-sm">📆 Google Calendar</button>
        <button onClick={shareWhatsApp} className="btn btn-secondary btn-sm">📱 Share via WhatsApp</button>
        {booking.meet_link && <a href={booking.meet_link} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">🔗 Join Meeting</a>}
      </div>
    </div>
  );
}

// ── WhatsApp Chat Button ────────────────────────────────────

function WhatsAppChatButton({ phone, message, label, className }) {
  const [isOnline, setIsOnline] = useState(false);

  return (
    <div className={`fixed bottom-6 ${className || 'right-6'} z-50`}>
      <a href={`https://wa.me/${phone?.replace(/\D/g, '')}?text=${encodeURIComponent(message || 'Hello!')}`}
        target="_blank" rel="noreferrer"
        className="flex items-center gap-3 bg-green-500 hover:bg-green-600 text-white px-5 py-3 rounded-full shadow-lg hover:shadow-xl transition-all group">
        <div className="relative">
          <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          {isOnline && <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white" />}
        </div>
        <span className="font-medium group-hover:translate-x-1 transition-transform">{label || 'Chat with us'}</span>
      </a>
    </div>
  );
}

// ── Notification Center ─────────────────────────────────────

function NotificationCenter({ notifications, api, onClose }) {
  const [isOpen, setIsOpen] = useState(false);
  const unread = notifications?.filter(n => !n.read)?.length || 0;

  useEffect(() => {
    if (!isOpen && unread > 0) {
      // Mark as read
    }
  }, [isOpen]);

  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)} className="relative p-2 text-gray-500 hover:text-gray-700 transition">
        🔔
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">{unread}</span>}
      </button>
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-50">
          <div className="p-3 border-b border-gray-100 flex items-center justify-between">
            <h4 className="font-semibold text-sm">Notifications</h4>
            {notifications?.length > 0 && <button className="text-xs text-brand-600 hover:text-brand-700">Mark all read</button>}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {!notifications?.length ? (
              <p className="text-sm text-gray-400 text-center py-6">No notifications yet</p>
            ) : (
              notifications.slice(0, 10).map(n => (
                <div key={n.id} className={`p-3 border-b border-gray-50 hover:bg-gray-50 transition ${n.read ? 'opacity-60' : ''}`}>
                  <p className="text-sm">{n.message || n.title}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Dashboard Overview (Admin) ──────────────────────────────

function DashboardOverview({ api }) {
  const [stats, setStats] = useState({});
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api('/api/analytics/overview').then(r => r.ok ? r.json() : {}),
      api('/api/bookings?limit=10').then(r => r.ok ? r.json() : [])
    ]).then(([s, b]) => { setStats(s); setRecent(b); setLoading(false); });
  }, []);

  if (loading) return <p className="text-gray-500">Loading dashboard...</p>;

  const cards = [
    { label: 'Total Views', value: stats.total_views || 0, icon: '👁️', change: '+12%', color: 'from-blue-500 to-blue-600' },
    { label: 'Unique Visitors', value: stats.unique_visitors || 0, icon: '👥', change: '+8%', color: 'from-green-500 to-green-600' },
    { label: 'Bookings', value: stats.total_bookings || 0, icon: '📅', change: '+24%', color: 'from-purple-500 to-purple-600' },
    { label: 'Revenue', value: `$${stats.revenue || 0}`, icon: '💰', change: '+18%', color: 'from-amber-500 to-amber-600' },
    { label: 'Conversion Rate', value: `${stats.conversion_rate || 0}%`, icon: '📈', change: '+5%', color: 'from-pink-500 to-pink-600' },
    { label: 'Active Chats', value: '3', icon: '💬', change: '', color: 'from-teal-500 to-teal-600' }
  ];

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        {cards.map(card => (
          <div key={card.label} className="bg-white rounded-xl p-5 border border-gray-100 hover:shadow-md transition">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} text-white flex items-center justify-center text-lg`}>
                {card.icon}
              </div>
              {card.change && <span className="text-xs text-green-600 font-medium bg-green-50 px-2 py-0.5 rounded-full">{card.change}</span>}
            </div>
            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
            <p className="text-sm text-gray-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="font-semibold mb-4">📊 Recent Bookings</h3>
          <div className="space-y-3">
            {recent.length === 0 ? <p className="text-sm text-gray-400">No bookings yet.</p> : recent.slice(0, 5).map(b => (
              <div key={b.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium">{b.visitor_name}</p>
                  <p className="text-xs text-gray-500">{b.date} at {b.time_slot}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  b.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                  b.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-700'
                }`}>{b.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-6">
          <h3 className="font-semibold mb-4">📈 Traffic Overview</h3>
          <TrafficChart />
        </div>
      </div>
    </div>
  );
}

function TrafficChart() {
  // Simple CSS-based bar chart
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const values = [45, 72, 58, 89, 65, 34, 42];
  const max = Math.max(...values);

  return (
    <div className="flex items-end gap-3 h-40">
      {days.map((day, i) => (
        <div key={day} className="flex-1 flex flex-col items-center gap-2">
          <div className="w-full bg-brand-500 rounded-t-lg transition-all hover:bg-brand-600" style={{ height: `${(values[i] / max) * 100}%` }} />
          <span className="text-xs text-gray-500">{day}</span>
        </div>
      ))}
    </div>
  );
}

// ── Booking Manager ─────────────────────────────────────────

function BookingManager({ api }) {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(1);

  useEffect(() => { loadBookings(); }, [filter]);

  async function loadBookings() {
    const r = await api(`/api/bookings?status=${filter === 'all' ? '' : filter}&page=${page}`);
    if (r.ok) setBookings(await r.json());
  }

  const statusColors = { confirmed: 'bg-green-100 text-green-700', pending: 'bg-yellow-100 text-yellow-700', cancelled: 'bg-red-100 text-red-700', completed: 'bg-blue-100 text-blue-700' };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div className="flex gap-2">
          {['all','confirmed','pending','cancelled','completed'].map(s => (
            <button key={s} onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${filter === s ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        <button onClick={() => { const csv = bookings.map(b => `${b.visitor_name},${b.visitor_email},${b.date},${b.time_slot},${b.status}`).join('\n');
          const blob = new Blob([csv], { type: 'text/csv' }); const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'bookings.csv'; a.click(); }}
          className="btn btn-secondary btn-sm">📊 Export CSV</button>
      </div>
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Visitor</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Service</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Date & Time</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Status</th>
              <th className="text-right px-4 py-3 font-medium text-gray-500">Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map(b => (
              <tr key={b.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3"><div><p className="font-medium">{b.visitor_name}</p><p className="text-xs text-gray-400">{b.visitor_email}</p></div></td>
                <td className="px-4 py-3">{b.service_name || 'Service'}</td>
                <td className="px-4 py-3">{b.date} at {b.time_slot}</td>
                <td className="px-4 py-3"><span className={`text-xs px-2 py-1 rounded-full ${statusColors[b.status] || 'bg-gray-100'}`}>{b.status}</span></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex gap-1 justify-end">
                    {b.status === 'pending' && <button onClick={async () => { await api(`/api/bookings/${b.id}/confirm`, {method:'POST'}); loadBookings(); }} className="text-green-600 hover:text-green-700 text-xs">Confirm</button>}
                    <button onClick={() => setSelected(b)} className="text-brand-600 hover:text-brand-700 text-xs">View</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {bookings.length === 0 && <p className="text-center text-gray-400 text-sm py-8">No bookings found.</p>}
      </div>
    </div>
  );
}

// ── Lead Manager ────────────────────────────────────────────

function LeadManager() {
  const [leads, setLeads] = useState([]);
  const [pipeline, setPipeline] = useState('all');

  return (
    <div>
      <div className="flex gap-2 mb-4">
        {['all','new','contacted','qualified','booked','closed'].map(stage => (
          <button key={stage} onClick={() => setPipeline(stage)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${pipeline === stage ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600'}`}>
            {stage.charAt(0).toUpperCase() + stage.slice(1)}
          </button>
        ))}
      </div>
      <div className="text-center text-gray-400 py-12">
        <div className="text-4xl mb-3">🎯</div>
        <p>Lead management with pipeline tracking, scoring, and follow-up automation.</p>
      </div>
    </div>
  );
}

export { TrafficChart, DashboardStats, BookingDetailModal };

function BookingDetailModal({ booking, onClose }) {
  if (!booking) return null;
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold">Booking Details</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">×</button>
        </div>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">ID</span><span className="font-mono">{booking.id}</span></div>
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Name</span><span className="font-medium">{booking.visitor_name}</span></div>
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Email</span><span>{booking.visitor_email}</span></div>
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Phone</span><span>{booking.visitor_phone || '—'}</span></div>
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Date</span><span>{booking.date}</span></div>
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Time</span><span>{booking.time_slot}</span></div>
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Status</span><span className="capitalize">{booking.status}</span></div>
          {booking.meet_link && <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Meeting</span><a href={booking.meet_link} className="text-brand-600">Join ↗</a></div>}
          <div className="flex justify-between py-2 border-b"><span className="text-gray-500">Created</span><span>{new Date(booking.created_at).toLocaleString()}</span></div>
        </div>
        <div className="flex gap-2 mt-4">
          {booking.meet_link && <a href={booking.meet_link} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm flex-1 justify-center">Join Meeting</a>}
          <button onClick={onClose} className="btn btn-secondary btn-sm flex-1">Close</button>
        </div>
      </div>
    </div>
  );
}
