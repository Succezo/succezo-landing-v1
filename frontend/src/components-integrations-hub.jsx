import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(`${API}${url}`, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Failed'); }
  return r.json();
};

const TABS = [
  { key: 'ai', label: 'AI Services', icon: '🤖', ep: '/ai/services' },
  { key: 'shipments', label: 'Shipments', icon: '📦', ep: '/shipments' },
  { key: 'payments', label: 'Payments', icon: '💳', ep: '/integrations/payments/gateways' },
  { key: 'whatsapp', label: 'WhatsApp Business', icon: '📱', ep: '/integrations/wa-business/accounts' },
  { key: 'sms', label: 'SMS', icon: '📱', ep: '/integrations/sms/gateways' },
  { key: 'calendar', label: 'Calendar', icon: '📅', ep: '/integrations/calendar/providers' },
  { key: 'email', label: 'Email', icon: '📤', ep: '/integrations/email/providers' },
  { key: 'storage', label: 'Storage', icon: '☁️', ep: '/integrations/storage/providers' },
  { key: 'video', label: 'Video', icon: '📹', ep: '/integrations/video/providers' },
  { key: 'webhooks', label: 'Webhooks', icon: '🔗', ep: '/integrations/webhooks' },
  { key: 'apikeys', label: 'API Keys', icon: '🔑', ep: '/integrations/api-keys' },
];
const ST_COLORS = { active: 'bg-green-100 text-green-800', inactive: 'bg-gray-100 text-gray-600', pending: 'bg-gray-100 text-gray-600', in_transit: 'bg-blue-100 text-blue-800', out_for_delivery: 'bg-orange-100 text-orange-800', delivered: 'bg-green-100 text-green-800', failed: 'bg-red-100 text-red-800' };
const WEBHOOK_EVENTS = ['booking.created', 'booking.cancelled', 'payment.succeeded', 'payment.failed', 'customer.created', 'reminder.sent'];

export default function IntegrationsHub() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ai');
  const [settings, setSettings] = useState(null);

  const [aiServices, setAiServices] = useState([]);
  const [aiUsage, setAiUsage] = useState(null);
  const [aiForm, setAiForm] = useState({ name: '', provider: 'openai', api_key: '', model: '', settings: '{}', enabled: true, showKey: false });
  const [shipments, setShipments] = useState([]);
  const [carriers, setCarriers] = useState([]);
  const [shipSub, setShipSub] = useState('shipments');
  const [carrierF, setCarrierF] = useState({ name: '', code: '', api_endpoint: '', api_key: '', tracking_url_template: '', active: true });
  const [shipF, setShipF] = useState({ carrier_id: '', tracking_number: '', destination: '' });
  const [trackingResult, setTrackingResult] = useState(null);
  const [gateways, setGateways] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [paySub, setPaySub] = useState('gateways');
  const [payF, setPayF] = useState({ name: '', provider: 'stripe', api_key: '', api_secret: '', webhook_secret: '', sandbox: true, enabled: true });
  const [waAccounts, setWaAccounts] = useState([]);
  const [waBroadcasts, setWaBroadcasts] = useState([]);
  const [waSub, setWaSub] = useState('accounts');
  const [waAccF, setWaAccF] = useState({ business_id: '', phone_number_id: '', access_token: '', webhook_url: '' });
  const [waBrF, setWaBrF] = useState({ account_id: '', message: '', recipients: '', scheduled_at: '' });
  const [smsGs, setSmsGs] = useState([]);
  const [smsLogs, setSmsLogs] = useState([]);
  const [smsSub, setSmsSub] = useState('gateways');
  const [smsF, setSmsF] = useState({ name: '', provider: 'twilio', api_key: '', api_secret: '', sender_id: '', sandbox: true });
  const [smsSend, setSmsSend] = useState({ gateway_id: '', to_phone: '', message: '' });
  const [calPs, setCalPs] = useState([]);
  const [calEvts, setCalEvts] = useState([]);
  const [calSub, setCalSub] = useState('providers');
  const [calF, setCalF] = useState({ type: 'google', access_token: '', calendar_id: '', sync_enabled: false });
  const [emailPs, setEmailPs] = useState([]);
  const [emailF, setEmailF] = useState({ name: '', provider: 'sendgrid', api_key: '', from_address: '', enabled: true });
  const [storPs, setStorPs] = useState([]);
  const [storFs, setStorFs] = useState([]);
  const [storSub, setStorSub] = useState('providers');
  const [storF, setStorF] = useState({ name: '', provider: 's3', credentials: '{}', bucket: '', cdn_url: '' });
  const [vidPs, setVidPs] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [vidSub, setVidSub] = useState('providers');
  const [vidF, setVidF] = useState({ name: '', type: 'zoom', api_key: '', api_secret: '', enabled: true });
  const [webhooks, setWebhooks] = useState([]);
  const [whForm, setWhForm] = useState({ url: '', events: [], secret: '', enabled: true });
  const [delLogs, setDelLogs] = useState([]);
  const [showDelLogs, setShowDelLogs] = useState(false);
  const [keys, setKeys] = useState([]);
  const [keyF, setKeyF] = useState({ name: '', scopes: [], expires_at: '' });
  const [modal, setModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState(null);
  const [confirmDel, setConfirmDel] = useState(null);

  const showMsg = (text, type = 'success') => { setMsg({ text, type }); setTimeout(() => setMsg(null), 4000); };

  useEffect(() => { api('/integrations/settings').then(d => setSettings(d)).catch(() => {}); }, []);

  const loadTab = async (tab) => {
    setLoading(true); setMsg(null);
    try {
      const t = TABS.find(x => x.key === tab);
      if (!t) return;
      switch (tab) {
        case 'ai': { const [s, u] = await Promise.all([api(t.ep), api('/ai/usage')]); setAiServices(s); setAiUsage(u); break; }
        case 'shipments': { const [s, c] = await Promise.all([api(t.ep), api('/shipments/carriers')]); setShipments(s); setCarriers(c); break; }
        case 'payments': { const [g, tx] = await Promise.all([api(t.ep), api('/integrations/payments/transactions')]); setGateways(g); setTransactions(tx); break; }
        case 'whatsapp': { const [a, b] = await Promise.all([api(t.ep), api('/integrations/wa-business/broadcasts')]); setWaAccounts(a); setWaBroadcasts(b); break; }
        case 'sms': { const [g, l] = await Promise.all([api(t.ep), api('/integrations/sms/logs')]); setSmsGs(g); setSmsLogs(l); break; }
        case 'calendar': { const [p, e] = await Promise.all([api(t.ep), api('/integrations/calendar/events')]); setCalPs(p); setCalEvts(e); break; }
        case 'email': setEmailPs(await api(t.ep)); break;
        case 'storage': { const [p, f] = await Promise.all([api(t.ep), api('/integrations/storage/files')]); setStorPs(p); setStorFs(f); break; }
        case 'video': { const [p, m] = await Promise.all([api(t.ep), api('/integrations/video/meetings')]); setVidPs(p); setMeetings(m); break; }
        case 'webhooks': { const [w, d] = await Promise.all([api(t.ep), api('/api/security/requests')]); setWebhooks(w); setDelLogs(d); break; }
        case 'apikeys': setKeys(await api(t.ep)); break;
      }
    } catch (e) { showMsg(e.message, 'error'); }
    setLoading(false);
  };
  useEffect(() => { loadTab(activeTab); }, [activeTab]);

  const post = async (url, body) => { setLoading(true); try { const r = await api(url, { method: 'POST', body: JSON.stringify(body) }); showMsg('Saved'); return r; } catch (e) { showMsg(e.message, 'error'); } finally { setLoading(false); } };
  const put = async (url, body) => { setLoading(true); try { const r = await api(url, { method: 'PUT', body: JSON.stringify(body) }); showMsg('Updated'); return r; } catch (e) { showMsg(e.message, 'error'); } finally { setLoading(false); } };
  const del = async (url) => { setLoading(true); try { await api(url, { method: 'DELETE' }); showMsg('Deleted'); } catch (e) { showMsg(e.message, 'error'); } finally { setLoading(false); setConfirmDel(null); } };
  const test = async (url) => { setLoading(true); try { const r = await api(url, { method: 'POST' }); showMsg(r.success ? 'Connection OK' : r.error || 'Test failed', r.success ? 'success' : 'error'); } catch (e) { showMsg(e.message, 'error'); } finally { setLoading(false); } };

  const openModal = (m) => setModal(m);
  const closeModal = () => setModal(null);

  // ---- AI ----
  const saveAi = async () => {
    const body = { ...aiForm, settings: JSON.parse(aiForm.settings || '{}') };
    if (modal?.edit?.id) await put(`/ai/services/${modal.edit.id}`, body); else await post('/ai/services', body);
    closeModal(); loadTab('ai');
  };
  // ---- Shipments ----
  const saveCarrier = async () => {
    if (carrierF.id) await put(`/shipments/carriers/${carrierF.id}`, carrierF); else await post('/shipments/carriers', carrierF);
    setCarrierF({ name: '', code: '', api_endpoint: '', api_key: '', tracking_url_template: '', active: true });
    closeModal(); loadTab('shipments');
  };
  const createShipment = async () => { await post('/shipments', shipF); setShipF({ carrier_id: '', tracking_number: '', destination: '' }); loadTab('shipments'); };
  const trackShipment = async (id) => { const r = await api(`/shipments/${id}/track`, { method: 'POST' }); setTrackingResult(r); loadTab('shipments'); };
  // ---- Payments ----
  const saveGateway = async () => {
    if (modal?.edit?.id) await put(`/integrations/payments/gateways/${modal.edit.id}`, payF); else await post('/integrations/payments/gateways', payF);
    closeModal(); loadTab('payments');
  };
  // ---- WA ----
  const saveWaAcc = async () => {
    if (modal?.edit?.id) await put(`/integrations/wa-business/accounts/${modal.edit.id}`, waAccF); else await post('/integrations/wa-business/accounts', waAccF);
    closeModal(); loadTab('whatsapp');
  };
  const saveWaBr = async () => {
    if (modal?.edit?.id) await put(`/integrations/wa-business/broadcasts/${modal.edit.id}`, waBrF); else await post('/integrations/wa-business/broadcasts', waBrF);
    closeModal(); loadTab('whatsapp');
  };
  // ---- SMS ----
  const saveSmsG = async () => {
    if (modal?.edit?.id) await put(`/integrations/sms/gateways/${modal.edit.id}`, smsF); else await post('/integrations/sms/gateways', smsF);
    closeModal(); loadTab('sms');
  };
  const sendSms = async () => { await post('/integrations/sms/send', smsSend); setSmsSend({ gateway_id: '', to_phone: '', message: '' }); loadTab('sms'); };
  // ---- Calendar ----
  const saveCal = async () => {
    if (modal?.edit?.id) await put(`/integrations/calendar/providers/${modal.edit.id}`, calF); else await post('/integrations/calendar/providers', calF);
    closeModal(); loadTab('calendar');
  };
  const syncCal = async (id) => { await api(`/integrations/calendar/providers/${id}/sync`, { method: 'POST' }); showMsg('Synced'); loadTab('calendar'); };
  // ---- Email ----
  const saveEmail = async () => {
    if (modal?.edit?.id) await put(`/integrations/email/providers/${modal.edit.id}`, emailF); else await post('/integrations/email/providers', emailF);
    closeModal(); loadTab('email');
  };
  // ---- Storage ----
  const saveStor = async () => {
    if (modal?.edit?.id) await put(`/integrations/storage/providers/${modal.edit.id}`, storF); else await post('/integrations/storage/providers', storF);
    closeModal(); loadTab('storage');
  };
  // ---- Video ----
  const saveVid = async () => {
    if (modal?.edit?.id) await put(`/integrations/video/providers/${modal.edit.id}`, vidF); else await post('/integrations/video/providers', vidF);
    closeModal(); loadTab('video');
  };
  // ---- Webhooks ----
  const saveWh = async () => {
    if (modal?.edit?.id) await put(`/integrations/webhooks/${modal.edit.id}`, whForm); else await post('/integrations/webhooks', whForm);
    closeModal(); loadTab('webhooks');
  };
  // ---- API Keys ----
  const saveKey = async () => {
    const r = await post('/integrations/api-keys', keyF);
    if (r?.key) showMsg(`Key created: ${r.key} (copy now)`);
    setKeyF({ name: '', scopes: [], expires_at: '' });
    loadTab('apikeys');
  };

  // ---- Shared UI ----
  const St = ({ status }) => <span className={`text-xs px-2 py-0.5 rounded-full ${ST_COLORS[status] || 'bg-gray-100 text-gray-600'}`}>{status?.replace(/_/g, ' ')}</span>;
  const Toggle = ({ on, onChange }) => (
    <div className={`w-10 h-5 rounded-full transition-colors relative cursor-pointer ${on ? 'bg-brand-600' : 'bg-gray-300'}`} onClick={() => onChange(!on)}>
      <div className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${on ? 'translate-x-5' : ''}`} />
    </div>
  );
  const Modal = ({ title, children }) => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={closeModal}>
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b"><h3 className="font-semibold">{title}</h3><button onClick={closeModal} className="text-2xl text-gray-400">&times;</button></div>
        <div className="p-4 space-y-4">{children}</div>
      </div>
    </div>
  );
  const Fld = ({ label, children, req }) => <div><label className="block text-sm font-medium text-gray-700 mb-1">{label}{req && <span className="text-red-500 ml-1">*</span>}</label>{children}</div>;
  const Inp = (p) => <input {...p} className={`w-full border rounded px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 ${p.c || ''}`} />;
  const Sel = ({ children, ...p }) => <select {...p} className="w-full border rounded px-3 py-2 text-sm">{children}</select>;
  const Ta = ({ rows = 3, ...p }) => <textarea {...p} rows={rows} className="w-full border rounded px-3 py-2 text-sm" />;
  const Btn = ({ children, ...p }) => <button {...p} className={`px-4 py-2 rounded text-sm font-medium ${p.c || 'bg-brand-600 text-white hover:bg-brand-700'}`}>{children}</button>;
  const Card = ({ children, c = '' }) => <div className={`bg-white rounded-lg shadow border ${c}`}>{children}</div>;

  const SBF = (label, field, value, onChange, type = 'text', req) => (
    <Fld label={label} req={req}><Inp type={type} value={value} onChange={e => onChange({ ...modal, [field]: e.target.value })} /></Fld>
  );

  const renderModal = () => {
    if (!modal) return null;
    const { form, setForm, edit } = modal;
    const title = edit?.id ? 'Edit' : 'Add';
    const footer = (onSave, label) => <div className="flex justify-end gap-2"><Btn onClick={closeModal} c="bg-gray-200 text-gray-800">Cancel</Btn><Btn onClick={onSave}>{label}</Btn></div>;
    const checkboxList = (items, selected, onChange) => (
      <div className="border rounded p-3 max-h-40 overflow-y-auto space-y-1">
        {items.map(s => <label key={s} className="flex items-center gap-2 cursor-pointer text-sm"><input type="checkbox" checked={selected.includes(s)} onChange={e => onChange(e.target.checked ? [...selected, s] : selected.filter(x => x !== s))} />{s}</label>)}
      </div>
    );
    const multiSelect = (items, selected, onChange) => (
      <div className="border rounded p-3 space-y-1">
        {items.map(s => <label key={s} className="flex items-center gap-2 cursor-pointer text-sm"><input type="checkbox" checked={selected.includes(s)} onChange={e => onChange(e.target.checked ? [...selected, s] : selected.filter(x => x !== s))} />{s}</label>)}
      </div>
    );

    if (modal.type === 'ai') return (
      <Modal title={`${title} AI Service`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Provider"><Sel value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="custom">Custom</option></Sel></Fld>
        <Fld label="API Key"><div className="flex gap-2"><Inp type={form.showKey ? 'text' : 'password'} value={form.api_key} onChange={e => setForm({ ...form, api_key: e.target.value })} /><button onClick={() => setForm({ ...form, showKey: !form.showKey })} className="text-xs bg-gray-100 px-2 py-1 rounded">{form.showKey ? 'Hide' : 'Show'}</button></div></Fld>
        {SBF('Model', 'model', form.model, setForm)}
        <Fld label="Settings JSON"><Ta value={form.settings} onChange={e => setForm({ ...form, settings: e.target.value })} /></Fld>
        <Toggle on={form.enabled} onChange={v => setForm({ ...form, enabled: v })} />
        <span className="text-xs text-gray-600 ml-2">Enabled</span>
        {footer(saveAi, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'carrier') return (
      <Modal title={`${title} Carrier`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}{SBF('Code', 'code', form.code, setForm)}
        {SBF('API Endpoint', 'api_endpoint', form.api_endpoint, setForm, 'url')}{SBF('API Key', 'api_key', form.api_key, setForm)}
        {SBF('Tracking URL Template', 'tracking_url_template', form.tracking_url_template, setForm, 'url')}
        <Toggle on={form.active} onChange={v => setForm({ ...form, active: v })} /><span className="text-xs text-gray-600 ml-2">Active</span>
        {footer(saveCarrier, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'payment') return (
      <Modal title={`${title} Payment Gateway`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Provider"><Sel value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}><option value="stripe">Stripe</option><option value="paypal">PayPal</option><option value="razorpay">Razorpay</option></Sel></Fld>
        {SBF('API Key', 'api_key', form.api_key, setForm)}{SBF('API Secret', 'api_secret', form.api_secret, setForm)}{SBF('Webhook Secret', 'webhook_secret', form.webhook_secret, setForm)}
        <Toggle on={form.sandbox} onChange={v => setForm({ ...form, sandbox: v })} /><span className="text-xs text-gray-600 ml-2">Sandbox</span>
        <Toggle on={form.enabled} onChange={v => setForm({ ...form, enabled: v })} /><span className="text-xs text-gray-600 ml-2">Enabled</span>
        {footer(saveGateway, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'wa_account') return (
      <Modal title={`${title} WhatsApp Account`}>
        {SBF('Business ID', 'business_id', form.business_id, setForm, 'text', true)}{SBF('Phone Number ID', 'phone_number_id', form.phone_number_id, setForm, 'text', true)}
        {SBF('Access Token', 'access_token', form.access_token, setForm)}{SBF('Webhook URL', 'webhook_url', form.webhook_url, setForm, 'url')}
        {footer(saveWaAcc, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'wa_broadcast') return (
      <Modal title={`${title} Broadcast`}>
        {SBF('Account ID', 'account_id', form.account_id, setForm)}
        <Fld label="Message"><Ta value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required /></Fld>
        {SBF('Recipients', 'recipients', form.recipients, setForm)}
        {SBF('Schedule', 'scheduled_at', form.scheduled_at, setForm, 'datetime-local')}
        {footer(saveWaBr, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'sms_gateway') return (
      <Modal title={`${title} SMS Gateway`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Provider"><Sel value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}><option value="twilio">Twilio</option><option value="vonage">Vonage</option><option value="aws_sns">AWS SNS</option></Sel></Fld>
        {SBF('API Key', 'api_key', form.api_key, setForm)}{SBF('API Secret', 'api_secret', form.api_secret, setForm)}{SBF('Sender ID', 'sender_id', form.sender_id, setForm)}
        <Toggle on={form.sandbox} onChange={v => setForm({ ...form, sandbox: v })} /><span className="text-xs text-gray-600 ml-2">Sandbox</span>
        {footer(saveSmsG, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'calendar') return (
      <Modal title={`${title} Calendar Provider`}>
        <Fld label="Type"><Sel value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option value="google">Google</option><option value="outlook">Outlook</option><option value="caldav">CalDAV</option></Sel></Fld>
        {SBF('Access Token', 'access_token', form.access_token, setForm)}{SBF('Calendar ID', 'calendar_id', form.calendar_id, setForm)}
        <Toggle on={form.sync_enabled} onChange={v => setForm({ ...form, sync_enabled: v })} /><span className="text-xs text-gray-600 ml-2">Sync</span>
        {footer(saveCal, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'email') return (
      <Modal title={`${title} Email Provider`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Provider"><Sel value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}><option value="sendgrid">SendGrid</option><option value="mailgun">Mailgun</option><option value="postmark">Postmark</option><option value="ses">AWS SES</option></Sel></Fld>
        {SBF('API Key', 'api_key', form.api_key, setForm)}{SBF('From Address', 'from_address', form.from_address, setForm, 'email')}
        <Toggle on={form.enabled} onChange={v => setForm({ ...form, enabled: v })} /><span className="text-xs text-gray-600 ml-2">Enabled</span>
        {footer(saveEmail, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'storage') return (
      <Modal title={`${title} Storage Provider`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Provider"><Sel value={form.provider} onChange={e => setForm({ ...form, provider: e.target.value })}><option value="s3">AWS S3</option><option value="gcs">GCS</option><option value="cloudinary">Cloudinary</option></Sel></Fld>
        <Fld label="Credentials JSON"><Ta value={form.credentials} onChange={e => setForm({ ...form, credentials: e.target.value })} /></Fld>
        {SBF('Bucket', 'bucket', form.bucket, setForm)}{SBF('CDN URL', 'cdn_url', form.cdn_url, setForm, 'url')}
        {footer(saveStor, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'video') return (
      <Modal title={`${title} Video Provider`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Type"><Sel value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}><option value="zoom">Zoom</option><option value="jitsi">Jitsi</option><option value="google_meet">Google Meet</option></Sel></Fld>
        {SBF('API Key', 'api_key', form.api_key, setForm)}{SBF('API Secret', 'api_secret', form.api_secret, setForm)}
        <Toggle on={form.enabled} onChange={v => setForm({ ...form, enabled: v })} /><span className="text-xs text-gray-600 ml-2">Enabled</span>
        {footer(saveVid, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'webhook') return (
      <Modal title={`${title} Webhook`}>
        {SBF('URL', 'url', form.url, setForm, 'url', true)}
        <Fld label="Events">{checkboxList(WEBHOOK_EVENTS, form.events, e => setForm({ ...form, events: e }))}</Fld>
        {SBF('Secret', 'secret', form.secret, setForm)}
        <Toggle on={form.enabled} onChange={v => setForm({ ...form, enabled: v })} /><span className="text-xs text-gray-600 ml-2">Enabled</span>
        {footer(saveWh, edit?.id ? 'Update' : 'Create')}
      </Modal>
    );

    if (modal.type === 'apikey') return (
      <Modal title={`${title} API Key`}>
        {SBF('Name', 'name', form.name, setForm, 'text', true)}
        <Fld label="Scopes">{multiSelect(['bookings', 'payments', 'chat', 'customers', 'reports', 'all'], form.scopes, e => setForm({ ...form, scopes: e }))}</Fld>
        {SBF('Expiration', 'expires_at', form.expires_at, setForm, 'date')}
        {footer(saveKey, 'Create')}
      </Modal>
    );
    return null;
  };

  // ---- Tab Renderers ----
  const renderAi = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">AI Services</h2><Btn onClick={() => openModal({ form: aiForm, setForm: setAiForm, type: 'ai' })}>+ Add</Btn></div>
      {aiUsage && <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card c="p-4 text-center"><p className="text-2xl font-bold">{(aiUsage.total_tokens || 0).toLocaleString()}</p><p className="text-xs text-gray-500">Tokens</p></Card>
        <Card c="p-4 text-center"><p className="text-2xl font-bold">${(aiUsage.total_cost || 0).toFixed(2)}</p><p className="text-xs text-gray-500">Cost</p></Card>
        <Card c="p-4 text-center"><p className="text-2xl font-bold">{aiUsage.total_conversations || 0}</p><p className="text-xs text-gray-500">Conversations</p></Card>
        <Card c="p-4 text-center"><p className="text-2xl font-bold">{aiServices.filter(s => s.enabled).length}/{aiServices.length}</p><p className="text-xs text-gray-500">Active</p></Card>
      </div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {aiServices.map(s => <Card key={s.id} c="p-4">
          <div className="flex items-start justify-between"><div><h3 className="font-semibold">{s.name}</h3><p className="text-xs text-gray-500">{s.provider} / {s.model}</p></div><St status={s.enabled ? 'active' : 'inactive'} /></div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => test(`/api/ai/services/${s.id}/test`)} disabled={loading} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Test</button>
            <button onClick={() => { setAiForm({ name: s.name, provider: s.provider, api_key: s.api_key || '', model: s.model, settings: JSON.stringify(s.settings || {}), enabled: s.enabled, showKey: false }); openModal({ edit: s, form: aiForm, setForm: setAiForm, type: 'ai' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
            <button onClick={() => setConfirmDel({ url: `/api/ai/services/${s.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
          </div>
        </Card>)}
      </div>
    </div>
  );

  const renderShipments = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Shipments</h2>{shipSub === 'carriers' && <Btn onClick={() => openModal({ form: carrierF, setForm: setCarrierF, type: 'carrier' })}>+ Add Carrier</Btn>}</div>
      <div className="flex gap-2 border-b">{[{k:'shipments',l:'Shipments'},{k:'carriers',l:'Carriers'}].map(st => <button key={st.k} onClick={() => setShipSub(st.k)} className={`px-4 py-2 text-sm ${shipSub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
      {shipSub === 'carriers' ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {carriers.map(c => <Card key={c.id} c="p-4 flex items-center justify-between">
          <div><h3 className="font-medium">{c.name}</h3><p className="text-xs text-gray-500">Code: {c.code}</p></div>
          <div className="flex items-center gap-3"><Toggle on={c.active} onChange={() => put(`/shipments/carriers/${c.id}`, { ...c, active: !c.active }).then(() => loadTab('shipments'))} />
            <button onClick={() => { setCarrierF({ ...c }); openModal({ edit: c, form: carrierF, setForm: setCarrierF, type: 'carrier' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
          </div>
        </Card>)}
      </div> : (
        <div className="space-y-4">
          <Card c="p-4"><h3 className="font-medium mb-3">Create Shipment</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <Sel value={shipF.carrier_id} onChange={e => setShipF({ ...shipF, carrier_id: e.target.value })} required><option value="">Carrier</option>{carriers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Sel>
              <Inp placeholder="Tracking #" value={shipF.tracking_number} onChange={e => setShipF({ ...shipF, tracking_number: e.target.value })} />
              <Inp placeholder="Destination" value={shipF.destination} onChange={e => setShipF({ ...shipF, destination: e.target.value })} />
              <Btn onClick={createShipment} disabled={loading}>Create</Btn>
            </div>
          </Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b"><th className="text-left py-2 px-3">Tracking</th><th className="text-left py-2 px-3">Carrier</th><th className="text-left py-2 px-3">Status</th><th className="text-left py-2 px-3">Destination</th><th className="text-left py-2 px-3">Actions</th></tr></thead>
              <tbody>{shipments.map(s => <tr key={s.id} className="border-b">
                <td className="py-2 px-3 font-mono text-xs">{s.tracking_number}</td><td className="py-2 px-3">{s.carrier_name}</td>
                <td className="py-2 px-3"><St status={s.status} /></td><td className="py-2 px-3">{s.destination}</td>
                <td className="py-2 px-3"><button onClick={() => trackShipment(s.id)} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Track</button></td>
              </tr>)}</tbody>
            </table>
          </div>
        </div>
      )}
      {trackingResult && <Card c="p-4 bg-blue-50"><p className="text-sm font-medium">Tracking Update:</p><pre className="text-xs mt-1">{JSON.stringify(trackingResult, null, 2)}</pre></Card>}
    </div>
  );

  const renderPayments = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Payments</h2>{paySub === 'gateways' && <Btn onClick={() => openModal({ form: payF, setForm: setPayF, type: 'payment' })}>+ Add Gateway</Btn>}</div>
      <div className="flex gap-2 border-b">{[{k:'gateways',l:'Gateways'},{k:'transactions',l:'Transactions'}].map(st => <button key={st.k} onClick={() => setPaySub(st.k)} className={`px-4 py-2 text-sm ${paySub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
      {paySub === 'gateways' ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {gateways.map(g => <Card key={g.id} c="p-4">
          <div className="flex items-start justify-between"><div><h3 className="font-semibold">{g.name}</h3><p className="text-xs text-gray-500">{g.provider} · {g.sandbox ? 'Sandbox' : 'Live'}</p>{g.webhook_url && <p className="text-xs text-gray-400">Webhook: {g.webhook_url}</p>}</div><St status={g.enabled ? 'active' : 'inactive'} /></div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => test(`/api/integrations/payments/gateways/${g.id}/test`)} disabled={loading} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Test</button>
            <button onClick={() => { setPayF({ name: g.name, provider: g.provider, api_key: g.api_key, api_secret: g.api_secret, webhook_secret: g.webhook_secret, sandbox: g.sandbox, enabled: g.enabled }); openModal({ edit: g, form: payF, setForm: setPayF, type: 'payment' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
            <button onClick={() => setConfirmDel({ url: `/api/integrations/payments/gateways/${g.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
          </div>
        </Card>)}
      </div> : <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b"><th className="text-left py-2 px-3">Ref</th><th className="text-left py-2 px-3">Amount</th><th className="text-left py-2 px-3">Gateway</th><th className="text-left py-2 px-3">Status</th><th className="text-left py-2 px-3">Date</th></tr></thead>
          <tbody>{transactions.map(t => <tr key={t.id} className="border-b"><td className="py-2 px-3">{t.booking_ref}</td><td className="py-2 px-3">${(t.amount || 0).toFixed(2)}</td><td className="py-2 px-3">{t.gateway}</td><td className="py-2 px-3"><St status={t.status} /></td><td className="py-2 px-3">{new Date(t.created_at).toLocaleDateString()}</td></tr>)}</tbody>
        </table>
      </div>}
    </div>
  );

  const renderWhatsapp = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">WhatsApp Business</h2>
        {waSub === 'accounts' && <Btn onClick={() => openModal({ form: waAccF, setForm: setWaAccF, type: 'wa_account' })}>+ Add Account</Btn>}
        {waSub === 'broadcasts' && <Btn onClick={() => openModal({ form: waBrF, setForm: setWaBrF, type: 'wa_broadcast' })}>+ Broadcast</Btn>}
      </div>
      <div className="flex gap-2 border-b overflow-x-auto">{[{k:'accounts',l:'Accounts'},{k:'broadcasts',l:'Broadcasts'},{k:'messages',l:'Interactive'},{k:'flows',l:'Flows'}].map(st => <button key={st.k} onClick={() => setWaSub(st.k)} className={`px-4 py-2 text-sm whitespace-nowrap ${waSub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
      {waSub === 'accounts' && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{waAccounts.map(a => <Card key={a.id} c="p-4">
        <div className="flex items-start justify-between"><div><h3 className="font-medium">{a.business_id}</h3><p className="text-xs text-gray-500">{a.phone_number_id}</p><p className="text-xs text-gray-400">Webhook: {a.webhook_url}</p></div><St status={a.status || 'active'} /></div>
        <div className="flex gap-2 mt-3">
          <button onClick={() => { setWaAccF({ business_id: a.business_id, phone_number_id: a.phone_number_id, access_token: a.access_token, webhook_url: a.webhook_url }); openModal({ edit: a, form: waAccF, setForm: setWaAccF, type: 'wa_account' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
          <button onClick={() => setConfirmDel({ url: `/api/integrations/wa-business/accounts/${a.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
        </div>
      </Card>)}</div>}
      {waSub === 'broadcasts' && <div className="space-y-3">{waBroadcasts.map(b => <Card key={b.id} c="p-4 flex items-center justify-between">
        <div><h3 className="font-medium">{b.name}</h3><p className="text-xs text-gray-500">Sent: {b.sent_count} / Del: {b.delivered_count} / Read: {b.read_count}</p><St status={b.status} /></div>
        <div className="flex gap-2">
          <button onClick={() => { setWaBrF({ ...b, scheduled_at: b.scheduled_at ? b.scheduled_at.slice(0, 16) : '' }); openModal({ edit: b, form: waBrF, setForm: setWaBrF, type: 'wa_broadcast' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
          <button onClick={() => setConfirmDel({ url: `/api/integrations/wa-business/broadcasts/${b.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
        </div>
      </Card>)}</div>}
      {(waSub === 'messages' || waSub === 'flows') && <Card c="p-8 text-center text-gray-400"><p className="text-lg">{waSub === 'messages' ? '💬 Interactive Messages' : '🔄 Automation Flows'}</p><p className="text-sm mt-2">Configure via the API.</p></Card>}
    </div>
  );

  const renderSms = () => {
    const subTabs = [{k:'gateways',l:'Gateways'},{k:'logs',l:'Logs'},{k:'send',l:'Send SMS'}];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">SMS</h2>{smsSub === 'gateways' && <Btn onClick={() => openModal({ form: smsF, setForm: setSmsF, type: 'sms_gateway' })}>+ Add Gateway</Btn>}</div>
        <div className="flex gap-2 border-b">{subTabs.map(st => <button key={st.k} onClick={() => setSmsSub(st.k)} className={`px-4 py-2 text-sm ${smsSub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
        {smsSub === 'gateways' && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{smsGs.map(g => <Card key={g.id} c="p-4">
          <div className="flex items-start justify-between"><div><h3 className="font-medium">{g.name}</h3><p className="text-xs text-gray-500">{g.provider} / {g.sender_id}</p><p className="text-xs text-gray-400">{g.sandbox ? 'Sandbox' : 'Live'}</p></div><St status={g.active ? 'active' : 'inactive'} /></div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => { setSmsF({ ...g }); openModal({ edit: g, form: smsF, setForm: setSmsF, type: 'sms_gateway' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
            <button onClick={() => setConfirmDel({ url: `/api/integrations/sms/gateways/${g.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
          </div>
        </Card>)}</div>}
        {smsSub === 'logs' && <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b"><th className="text-left py-2 px-3">To</th><th className="text-left py-2 px-3">Message</th><th className="text-left py-2 px-3">Status</th><th className="text-left py-2 px-3">Time</th></tr></thead>
            <tbody>{smsLogs.map(l => <tr key={l.id} className="border-b"><td className="py-2 px-3">{l.to_phone}</td><td className="py-2 px-3 truncate max-w-xs">{l.message}</td><td className="py-2 px-3"><St status={l.status} /></td><td className="py-2 px-3">{new Date(l.created_at).toLocaleString()}</td></tr>)}</tbody>
          </table>
        </div>}
        {smsSub === 'send' && <Card c="p-4">
          <h3 className="font-medium mb-3">Send SMS</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Sel value={smsSend.gateway_id} onChange={e => setSmsSend({ ...smsSend, gateway_id: e.target.value })} required><option value="">Gateway</option>{smsGs.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</Sel>
            <Inp placeholder="Phone" value={smsSend.to_phone} onChange={e => setSmsSend({ ...smsSend, to_phone: e.target.value })} />
            <Inp placeholder="Message" value={smsSend.message} onChange={e => setSmsSend({ ...smsSend, message: e.target.value })} />
          </div>
          <Btn onClick={sendSms} disabled={loading} className="mt-3">Send</Btn>
        </Card>}
      </div>
    );
  };

  const renderCalendar = () => {
    const subTabs = [{k:'providers',l:'Providers'},{k:'events',l:'Events'}];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Calendar</h2>{calSub === 'providers' && <Btn onClick={() => openModal({ form: calF, setForm: setCalF, type: 'calendar' })}>+ Add Provider</Btn>}</div>
        <div className="flex gap-2 border-b">{subTabs.map(st => <button key={st.k} onClick={() => setCalSub(st.k)} className={`px-4 py-2 text-sm ${calSub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
        {calSub === 'providers' ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{calPs.map(p => <Card key={p.id} c="p-4">
          <div className="flex items-start justify-between"><div><h3 className="font-medium capitalize">{p.type}</h3><p className="text-xs text-gray-500">{p.calendar_id}</p></div><Toggle on={p.sync_enabled} onChange={() => loadTab('calendar')} /></div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => syncCal(p.id)} className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">Sync Now</button>
            <button onClick={() => { setCalF({ type: p.type, access_token: p.access_token, calendar_id: p.calendar_id, sync_enabled: p.sync_enabled }); openModal({ edit: p, form: calF, setForm: setCalF, type: 'calendar' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
            <button onClick={() => setConfirmDel({ url: `/api/integrations/calendar/providers/${p.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
          </div>
        </Card>)}</div> : <div className="space-y-3">{calEvts.map(e => <Card key={e.id} c="p-4"><h3 className="font-medium">{e.title}</h3><p className="text-xs text-gray-500">{new Date(e.start_time).toLocaleString()}</p></Card>)}</div>}
      </div>
    );
  };

  const renderEmail = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Email</h2><Btn onClick={() => openModal({ form: emailF, setForm: setEmailF, type: 'email' })}>+ Add Provider</Btn></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{emailPs.map(p => <Card key={p.id} c="p-4">
        <div className="flex items-start justify-between"><div><h3 className="font-medium">{p.name}</h3><p className="text-xs text-gray-500">{p.provider} / {p.from_address}</p></div><St status={p.enabled ? 'active' : 'inactive'} /></div>
        <div className="flex gap-2 mt-3">
          <button onClick={() => { setEmailF({ name: p.name, provider: p.provider, api_key: p.api_key, from_address: p.from_address, enabled: p.enabled }); openModal({ edit: p, form: emailF, setForm: setEmailF, type: 'email' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
          <button onClick={() => setConfirmDel({ url: `/api/integrations/email/providers/${p.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
        </div>
      </Card>)}</div>
    </div>
  );

  const renderStorage = () => {
    const subTabs = [{k:'providers',l:'Providers'},{k:'files',l:'Files'}];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Storage</h2>{storSub === 'providers' && <Btn onClick={() => openModal({ form: storF, setForm: setStorF, type: 'storage' })}>+ Add Provider</Btn>}</div>
        <div className="flex gap-2 border-b">{subTabs.map(st => <button key={st.k} onClick={() => setStorSub(st.k)} className={`px-4 py-2 text-sm ${storSub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
        {storSub === 'providers' ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{storPs.map(p => <Card key={p.id} c="p-4">
          <div className="flex items-start justify-between"><div><h3 className="font-medium">{p.name}</h3><p className="text-xs text-gray-500">{p.provider} / {p.bucket}</p>{p.cdn_url && <p className="text-xs text-blue-600">{p.cdn_url}</p>}</div><St status={p.active ? 'active' : 'inactive'} /></div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => { setStorF({ name: p.name, provider: p.provider, credentials: JSON.stringify(p.credentials || {}), bucket: p.bucket, cdn_url: p.cdn_url }); openModal({ edit: p, form: storF, setForm: setStorF, type: 'storage' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
            <button onClick={() => setConfirmDel({ url: `/api/integrations/storage/providers/${p.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
          </div>
        </Card>)}</div> : <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="border-b"><th className="text-left py-2 px-3">File</th><th className="text-left py-2 px-3">Size</th><th className="text-left py-2 px-3">Type</th><th className="text-left py-2 px-3">URL</th></tr></thead>
            <tbody>{storFs.map(f => <tr key={f.id} className="border-b"><td className="py-2 px-3">{f.filename}</td><td className="py-2 px-3">{(f.size/1024).toFixed(1)} KB</td><td className="py-2 px-3">{f.mime_type}</td><td className="py-2 px-3 text-blue-600 truncate max-w-xs">{f.url}</td></tr>)}</tbody>
          </table>
        </div>}
      </div>
    );
  };

  const renderVideo = () => {
    const subTabs = [{k:'providers',l:'Providers'},{k:'meetings',l:'Meetings'}];
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Video</h2>{vidSub === 'providers' && <Btn onClick={() => openModal({ form: vidF, setForm: setVidF, type: 'video' })}>+ Add Provider</Btn>}</div>
        <div className="flex gap-2 border-b">{subTabs.map(st => <button key={st.k} onClick={() => setVidSub(st.k)} className={`px-4 py-2 text-sm ${vidSub === st.k ? 'border-b-2 border-brand-600 font-medium' : 'text-gray-500'}`}>{st.l}</button>)}</div>
        {vidSub === 'providers' ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{vidPs.map(p => <Card key={p.id} c="p-4">
          <div className="flex items-start justify-between"><div><h3 className="font-medium">{p.name}</h3><p className="text-xs text-gray-500">{p.type}</p></div><St status={p.enabled ? 'active' : 'inactive'} /></div>
          <div className="flex gap-2 mt-3">
            <button onClick={() => { setVidF({ name: p.name, type: p.type, api_key: p.api_key, api_secret: p.api_secret, enabled: p.enabled }); openModal({ edit: p, form: vidF, setForm: setVidF, type: 'video' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
            <button onClick={() => setConfirmDel({ url: `/api/integrations/video/providers/${p.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
          </div>
        </Card>)}</div> : <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="border-b"><th className="text-left py-2 px-3">Ref</th><th className="text-left py-2 px-3">Link</th><th className="text-left py-2 px-3">Provider</th></tr></thead>
            <tbody>{meetings.map(m => <tr key={m.id} className="border-b"><td className="py-2 px-3">{m.booking_ref}</td><td className="py-2 px-3 text-blue-600"><a href={m.join_link} target="_blank" rel="noreferrer">Join</a></td><td className="py-2 px-3">{m.provider}</td></tr>)}</tbody>
          </table>
        </div>}
      </div>
    );
  };

  const renderWebhooks = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Webhooks</h2>
        <div className="flex gap-2">
          <Btn onClick={() => setShowDelLogs(!showDelLogs)} c="bg-gray-600 text-white">{showDelLogs ? 'Hide' : 'Show'} Logs</Btn>
          <Btn onClick={() => openModal({ form: whForm, setForm: setWhForm, type: 'webhook' })}>+ Add</Btn>
        </div>
      </div>
      {showDelLogs && <Card c="p-4">
        <h3 className="font-medium mb-3">Delivery Logs</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead><tr className="border-b"><th className="text-left py-2 px-3">URL</th><th className="text-left py-2 px-3">Status</th><th className="text-left py-2 px-3">Time</th></tr></thead>
            <tbody>{delLogs.map((d, i) => <tr key={i} className="border-b"><td className="py-2 px-3 truncate max-w-xs">{d.url || '—'}</td><td className="py-2 px-3"><St status={d.status || 'pending'} /></td><td className="py-2 px-3">{d.created_at ? new Date(d.created_at).toLocaleString() : '—'}</td></tr>)}</tbody>
          </table>
        </div>
      </Card>}
      <div className="space-y-3">{webhooks.map(w => <Card key={w.id} c="p-4">
        <div className="flex items-start justify-between"><div><h3 className="font-medium">{w.url}</h3><p className="text-xs text-gray-500">Events: {(w.events || []).join(', ')}</p><p className="text-xs text-gray-400">Secret: {w.secret ? '••••••••' : '—'}</p></div><St status={w.enabled ? 'active' : 'inactive'} /></div>
        <div className="flex gap-2 mt-3">
          <button onClick={() => test(`/api/integrations/webhooks/${w.id}/test`)} disabled={loading} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">Test</button>
          <button onClick={() => { setWhForm({ url: w.url, events: w.events || [], secret: w.secret || '', enabled: w.enabled }); openModal({ edit: w, form: whForm, setForm: setWhForm, type: 'webhook' }); }} className="text-xs bg-gray-100 px-2 py-1 rounded">Edit</button>
          <button onClick={() => setConfirmDel({ url: `/api/integrations/webhooks/${w.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Delete</button>
        </div>
      </Card>)}</div>
    </div>
  );

  const renderApiKeys = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h2 className="text-xl font-bold">API Keys</h2><Btn onClick={() => openModal({ form: keyF, setForm: setKeyF, type: 'apikey' })}>+ Create</Btn></div>
      <Card c="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b"><th className="text-left py-2 px-3">Name</th><th className="text-left py-2 px-3">Prefix</th><th className="text-left py-2 px-3">Scopes</th><th className="text-left py-2 px-3">Created</th><th className="text-left py-2 px-3">Last Used</th><th className="text-left py-2 px-3">Status</th><th className="text-left py-2 px-3">Actions</th></tr></thead>
          <tbody>{keys.map(k => <tr key={k.id} className="border-b">
            <td className="py-2 px-3">{k.name}</td><td className="py-2 px-3 font-mono text-xs">{k.key_prefix || k.key?.slice(0, 8) || '—'}</td>
            <td className="py-2 px-3">{(k.scopes || []).join(', ')}</td><td className="py-2 px-3">{new Date(k.created_at).toLocaleDateString()}</td>
            <td className="py-2 px-3">{k.last_used ? new Date(k.last_used).toLocaleDateString() : 'Never'}</td><td className="py-2 px-3"><St status={k.status} /></td>
            <td className="py-2 px-3"><button onClick={() => setConfirmDel({ url: `/api/integrations/api-keys/${k.id}` })} className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">Revoke</button></td>
          </tr>)}</tbody>
        </table>
      </Card>
    </div>
  );

  const tabRenderers = { ai: renderAi, shipments: renderShipments, payments: renderPayments, whatsapp: renderWhatsapp, sms: renderSms, calendar: renderCalendar, email: renderEmail, storage: renderStorage, video: renderVideo, webhooks: renderWebhooks, apikeys: renderApiKeys };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <nav className="w-64 bg-gray-900 text-white flex-shrink-0 hidden md:flex flex-col">
        <div className="p-4 border-b border-gray-800">
          <h1 className="text-lg font-bold">Integrations Hub</h1>
          {settings && <p className="text-xs text-gray-400 mt-1">{settings.organization || 'Global'}</p>}
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {TABS.map(t => <button key={t.key} onClick={() => setActiveTab(t.key)} className={`w-full text-left px-4 py-3 flex items-center gap-3 text-sm ${activeTab === t.key ? 'bg-gray-800 text-white border-l-4 border-brand-500' : 'text-gray-400 hover:bg-gray-800'}`}>
            <span>{t.icon}</span><span>{t.label}</span>
          </button>)}
        </div>
      </nav>
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-gray-900 text-white flex justify-around z-40">
        {TABS.slice(0, 7).map(t => <button key={t.key} onClick={() => setActiveTab(t.key)} className={`py-2 px-1 text-xs flex flex-col items-center ${activeTab === t.key ? 'text-brand-400' : 'text-gray-400'}`}><span>{t.icon}</span></button>)}
      </div>
      <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
        <div className="max-w-6xl mx-auto p-6">
          {loading && !modal && <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div><span className="ml-3 text-sm text-gray-600">Loading...</span></div>}
          {!loading && tabRenderers[activeTab] && tabRenderers[activeTab]()}
        </div>
      </main>
      {modal && renderModal()}
      {confirmDel && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setConfirmDel(null)}>
        <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm" onClick={e => e.stopPropagation()}>
          <h3 className="font-semibold text-lg mb-2">Confirm Delete</h3><p className="text-sm text-gray-600 mb-4">Cannot be undone. Are you sure?</p>
          <div className="flex justify-end gap-2"><Btn onClick={() => setConfirmDel(null)} c="bg-gray-200 text-gray-800">Cancel</Btn><Btn onClick={() => del(confirmDel.url)} c="bg-red-600 text-white">Delete</Btn></div>
        </div>
      </div>}
      {msg && <div className={`fixed bottom-4 right-4 px-4 py-3 rounded-lg shadow-lg text-sm font-medium z-50 ${msg.type === 'error' ? 'bg-red-600 text-white' : 'bg-green-600 text-white'}`}>{msg.text}</div>}
    </div>
  );
}
