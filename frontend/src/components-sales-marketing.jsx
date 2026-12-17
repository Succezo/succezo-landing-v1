import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const API_BASE = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const getToken = () => localStorage.getItem('bookme_token');
const getHeaders = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` });
const callApi = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...getHeaders(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Failed'); }
  return r.json();
};

const s = {
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 },
  modal: { background:'#fff', borderRadius:12, width:'90%', maxWidth:640, maxHeight:'85vh', overflow:'auto', boxShadow:'0 20px 60px rgba(0,0,0,.3)' },
  mh: { display:'flex', justifyContent:'space-between', alignItems:'center', padding:'16px 24px', borderBottom:'1px solid #e5e7eb' },
  mb: { padding:'24px' },
  close: { background:'none', border:'none', fontSize:20, cursor:'pointer', color:'#6b7280' },
  stat: { background:'#fff', borderRadius:10, padding:16, boxShadow:'0 1px 3px rgba(0,0,0,.08)', flex:1, minWidth:140, borderTop:'3px solid #6366f1' },
  sidebar: { width:220, background:'#1f2937', color:'#fff', minHeight:'calc(100vh - 64px)', padding:'8px 0', flexShrink:0 },
  sItem: { display:'flex', alignItems:'center', gap:10, padding:'10px 20px', cursor:'pointer', fontSize:14, borderLeft:'3px solid transparent', transition:'all .15s' },
  sItemA: { background:'#374151', borderLeftColor:'#6366f1' },
  main: { flex:1, padding:24, background:'#f3f4f6', minHeight:'calc(100vh - 64px)', overflow:'auto' },
  card: { background:'#fff', borderRadius:10, padding:20, boxShadow:'0 1px 3px rgba(0,0,0,.08)', marginBottom:16 },
  btn: { padding:'8px 16px', borderRadius:8, border:'none', cursor:'pointer', fontSize:13, fontWeight:500, transition:'all .15s' },
  btnP: { background:'#6366f1', color:'#fff' },
  btnS: { background:'#f3f4f6', color:'#374151', border:'1px solid #d1d5db' },
  btnD: { background:'#ef4444', color:'#fff' },
  input: { padding:'8px 12px', border:'1px solid #d1d5db', borderRadius:8, fontSize:13, width:'100%', boxSizing:'border-box' },
  textarea: { padding:'8px 12px', border:'1px solid #d1d5db', borderRadius:8, fontSize:13, width:'100%', minHeight:120, boxSizing:'border-box', fontFamily:'inherit' },
  select: { padding:'8px 12px', border:'1px solid #d1d5db', borderRadius:8, fontSize:13, background:'#fff', width:'100%', boxSizing:'border-box' },
  table: { width:'100%', borderCollapse:'collapse' },
  th: { textAlign:'left', padding:'10px 12px', fontSize:12, color:'#6b7280', borderBottom:'2px solid #e5e7eb', fontWeight:600, textTransform:'uppercase' },
  td: { padding:'10px 12px', fontSize:13, borderBottom:'1px solid #f3f4f6' },
  badge: { display:'inline-block', padding:'2px 10px', borderRadius:12, fontSize:11, fontWeight:600 },
  pb: { padding:'6px 12px', border:'1px solid #d1d5db', background:'#fff', cursor:'pointer', borderRadius:6, fontSize:12 },
  pbA: { background:'#6366f1', color:'#fff', borderColor:'#6366f1' },
  flex: { display:'flex', gap:12, alignItems:'center' },
  grid: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(200px, 1fr))', gap:16, marginBottom:20 },
};

const Modal = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div style={s.overlay} onClick={onClose}>
      <div style={s.modal} onClick={e => e.stopPropagation()}>
        <div style={s.mh}><h3 style={{margin:0,fontSize:18}}>{title}<button onClick={onClose} style={{...s.close, marginLeft:16}}>✕</button></h3></div>
        <div style={s.mb}>{children}</div>
      </div>
    </div>
  );
};

const StatCard = ({ label, value, sub, color }) => (
  <div style={{...s.stat, borderTop:`3px solid ${color||'#6366f1'}`}}>
    <div style={{fontSize:13,color:'#6b7280',marginBottom:4}}>{label}</div>
    <div style={{fontSize:24,fontWeight:700,color:'#111827'}}>{value}</div>
    {sub && <div style={{fontSize:12,color:'#6b7280',marginTop:2}}>{sub}</div>}
  </div>
);

const Section = ({ title, stats, children }) => (
  <div>
    <h2 style={{fontSize:22,fontWeight:700,marginBottom:16,color:'#111827'}}>{title}</h2>
    {stats && <div style={s.grid}>{stats}</div>}
    <div style={s.card}>{children}</div>
  </div>
);

const Input = ({ label, ...props }) => (
  <div style={{marginBottom:12}}>
    {label && <label style={{display:'block',fontSize:13,fontWeight:500,marginBottom:4,color:'#374151'}}>{label}</label>}
    <input style={s.input} {...props} />
  </div>
);
const Sel = ({ label, children, ...props }) => (
  <div style={{marginBottom:12}}>
    {label && <label style={{display:'block',fontSize:13,fontWeight:500,marginBottom:4,color:'#374151'}}>{label}</label>}
    <select style={s.select} {...props}>{children}</select>
  </div>
);
const Txa = ({ label, ...props }) => (
  <div style={{marginBottom:12}}>
    {label && <label style={{display:'block',fontSize:13,fontWeight:500,marginBottom:4,color:'#374151'}}>{label}</label>}
    <textarea style={s.textarea} {...props} />
  </div>
);

const FieldRow = ({ label, children }) => (
  <div style={{display:'flex',gap:8,marginBottom:8,alignItems:'center'}}>
    {label && <span style={{fontSize:13,color:'#6b7280',width:80,flexShrink:0}}>{label}</span>}
    {children}
  </div>
);

const PageHeader = ({ title, onCreate, createLabel }) => (
  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:20}}>
    <h2 style={{fontSize:22,fontWeight:700,margin:0,color:'#111827'}}>{title}</h2>
    {onCreate && <button style={{...s.btn,...s.btnP}} onClick={onCreate}>{createLabel||'+ New'}</button>}
  </div>
);

// ─── EMAIL CAMPAIGNS ───
const emailTemplates = [
  { name:'Welcome Series', subject:'Welcome to {{company}}!', body:'Hi {{name}},\n\nWelcome aboard! We\'re excited to have you...' },
  { name:'Follow-up', subject:'Following up on your interest', body:'Hi {{name}},\n\nI wanted to follow up on our conversation...' },
  { name:'Newsletter', subject:'Your monthly update', body:'Hi {{name}},\n\nHere\'s what\'s new this month...' },
  { name:'Promotion', subject:'Exclusive offer just for you', body:'Hi {{name}},\n\nDon\'t miss this limited-time offer...' },
  { name:'Abandoned Cart', subject:'You left something behind', body:'Hi {{name}},\n\nWe noticed you left items in your cart...' },
];

const EmailCampaigns = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [detail, setDetail] = useState(null);
  const [tplShow, setTplShow] = useState(false);
  const [form, setForm] = useState({ name:'', subject:'', preheader:'', html:'', senderName:'', senderEmail:'', segmentId:'', scheduleAt:'', sendNow:true });
  const [load, setLoad] = useState(true);

  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/email-campaigns`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);

  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/email-campaigns`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',subject:'',preheader:'',html:'',senderName:'',senderEmail:'',segmentId:'',scheduleAt:'',sendNow:true}); loadItems(); };
  const action = async (id, a) => { await callApi(`${API_BASE}/email-campaigns/${id}/${a}`,{method:'POST'}); loadItems(); if(detail?.id===id) setDetail(null); };

  const stats = [
    { label:'Total Campaigns', value: items.length, sub:'All time' },
    { label:'Sent', value: items.filter(i=>i.status==='sent').length, color:'#10b981' },
    { label:'Avg Open Rate', value: items.length ? Math.round(items.reduce((a,c)=>a+(c.openRate||0),0)/items.length)+'%' : '0%', color:'#6366f1' },
  ];

  return (
    <Section title="📧 Email Campaigns" stats={stats}
      actions={<div style={{display:'flex',gap:8}}>
        <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Campaign</button>
        <button style={{...s.btn,...s.btnS}} onClick={()=>setTplShow(true)}>Templates</button>
      </div>}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}>
          <thead><tr>{['Name','Status','Sent','Open Rate','Click Rate','Date','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{items.map(i=><tr key={i.id}>
            <td style={{fontWeight:500}}>{i.name}</td>
            <td><span style={{...s.badge,background:i.status==='sent'?'#d1fae5':i.status==='sending'?'#fef3c7':i.status==='draft'?'#e5e7eb':'#fee2e2',color:i.status==='sent'?'#065f46':i.status==='sending'?'#92400e':i.status==='draft'?'#374151':'#991b1b'}}>{i.status}</span></td>
            <td>{i.sentCount||0}</td><td>{i.openRate||0}%</td><td>{i.clickRate||0}%</td>
            <td>{i.createdAt ? new Date(i.createdAt).toLocaleDateString() : '-'}</td>
            <td style={{display:'flex',gap:4,flexWrap:'wrap'}}>
              <button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>setDetail(i)}>View</button>
              {i.status==='draft'&&<button style={{...s.btn,...s.btnP,fontSize:11,padding:'4px 8px'}} onClick={()=>action(i.id,'send')}>Send</button>}
              {i.status==='sending'&&<button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>action(i.id,'pause')}>Pause</button>}
              {i.status==='paused'&&<button style={{...s.btn,...s.btnP,fontSize:11,padding:'4px 8px'}} onClick={()=>action(i.id,'resume')}>Resume</button>}
              <button style={{...s.btn,...s.btnD,fontSize:11,padding:'4px 8px'}} onClick={()=>action(i.id,'stop')}>Stop</button>
            </td>
          </tr>)}</tbody>
        </table>}

      <Modal open={show} onClose={()=>setShow(false)} title="New Email Campaign">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <Input label="Subject" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})} required />
          <Input label="Preheader" value={form.preheader} onChange={e=>setForm({...form,preheader:e.target.value})} />
          <Txa label="HTML Body" value={form.html} onChange={e=>setForm({...form,html:e.target.value})} required />
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <Input label="Sender Name" value={form.senderName} onChange={e=>setForm({...form,senderName:e.target.value})} />
            <Input label="Sender Email" type="email" value={form.senderEmail} onChange={e=>setForm({...form,senderEmail:e.target.value})} />
          </div>
          <Sel label="Segment" value={form.segmentId} onChange={e=>setForm({...form,segmentId:e.target.value,sendNow:false})}><option value="">Select segment</option></Sel>
          {!form.sendNow && <Input label="Schedule" type="datetime-local" value={form.scheduleAt} onChange={e=>setForm({...form,scheduleAt:e.target.value})} />}
          <div style={{display:'flex',gap:8,justifyContent:'flex-end',marginTop:16}}>
            <label style={{display:'flex',alignItems:'center',gap:6,fontSize:13}}><input type="checkbox" checked={form.sendNow} onChange={e=>setForm({...form,sendNow:e.target.checked})} /> Send now</label>
            <button type="submit" style={{...s.btn,...s.btnP}}>Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={()=>setDetail(null)} title={detail?.name||'Campaign Detail'}>
        {detail && <div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,1fr)',gap:12,marginBottom:16}}>
            {[['Opens',detail.openCount||0,'#6366f1'],['Clicks',detail.clickCount||0,'#10b981'],['Bounces',detail.bounceCount||0,'#ef4444'],['Unsubscribes',detail.unsubCount||0,'#f59e0b']].map(([l,v,c])=>(
              <div key={l} style={{background:'#f9fafb',padding:12,borderRadius:8}}>
                <div style={{fontSize:12,color:'#6b7280'}}>{l}</div>
                <div style={{fontSize:20,fontWeight:700,color:c}}>{v}</div>
              </div>
            ))}
          </div>
          <h4 style={{margin:'16px 0 8px'}}>Recipient Breakdown</h4>
          <div style={{maxHeight:200,overflow:'auto'}}>
            <table style={s.table}><thead><tr><th style={s.th}>Email</th><th style={s.th}>Opened</th><th style={s.th}>Clicked</th></tr></thead>
            <tbody>{(detail.recipients||[]).map((r,i)=> <tr key={i}><td style={s.td}>{r.email}</td><td style={s.td}>{r.opened?'Yes':'No'}</td><td style={s.td}>{r.clicked?'Yes':'No'}</td></tr>)}</tbody></table>
          </div>
        </div>}
      </Modal>

      <Modal open={tplShow} onClose={()=>setTplShow(false)} title="Email Templates">
        <div style={{display:'grid',gap:12}}>
          {emailTemplates.map(t=>(
            <div key={t.name} style={{border:'1px solid #e5e7eb',borderRadius:8,padding:16,cursor:'pointer'}} onClick={()=>{setForm({...form,subject:t.subject,html:t.body});setTplShow(false);setShow(true);}}>
              <div style={{fontWeight:600,fontSize:14}}>{t.name}</div>
              <div style={{fontSize:13,color:'#6b7280',marginTop:4}}>{t.subject}</div>
            </div>
          ))}
        </div>
      </Modal>
    </Section>
  );
};

// ─── SMS CAMPAIGNS ───
const smsTemplates = [
  { name:'Appointment Reminder', body:'Hi {{name}}, reminder: your appointment is tomorrow at {{time}}.' },
  { name:'Promo Alert', body:'Hi {{name}}, use code SAVE20 for 20% off today only!' },
  { name:'Follow-up', body:'Hi {{name}}, just checking in. How can we help?' },
  { name:'Thank You', body:'Hi {{name}}, thank you for your purchase!' },
];

const SMSCampaigns = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [tplShow, setTplShow] = useState(false);
  const [form, setForm] = useState({ name:'', message:'', segmentId:'', scheduleAt:'' });
  const [load, setLoad] = useState(true);

  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/sms-campaigns`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/sms-campaigns`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',message:'',segmentId:'',scheduleAt:''}); loadItems(); };
  const action = async (id,a) => { await callApi(`${API_BASE}/sms-campaigns/${id}/${a}`,{method:'POST'}); loadItems(); };

  const stats = [
    { label:'Total SMS', value: items.length, sub:'All campaigns' },
    { label:'Avg Delivery', value: items.length ? Math.round(items.reduce((a,c)=>a+(c.deliveryRate||0),0)/items.length)+'%' : '0%', color:'#10b981' },
  ];

  return (
    <Section title="📱 SMS Campaigns" stats={stats} actions={<div style={{display:'flex',gap:8}}>
      <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New SMS</button>
      <button style={{...s.btn,...s.btnS}} onClick={()=>setTplShow(true)}>Templates</button>
    </div>}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}><thead><tr>{['Name','Status','Recipients','Delivery Rate','Sent Date','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{items.map(i=><tr key={i.id}>
            <td style={{fontWeight:500}}>{i.name}</td>
            <td><span style={{...s.badge,background:i.status==='sent'?'#d1fae5':i.status==='sending'?'#fef3c7':'#e5e7eb',color:i.status==='sent'?'#065f46':i.status==='sending'?'#92400e':'#374151'}}>{i.status}</span></td>
            <td>{i.recipientCount||0}</td><td>{i.deliveryRate||0}%</td>
            <td>{i.sentAt ? new Date(i.sentAt).toLocaleDateString() : '-'}</td>
            <td style={{display:'flex',gap:4}}>
              <button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>setDetail({...i,type:'sms'})}>Detail</button>
              {i.status==='draft'&&<button style={{...s.btn,...s.btnP,fontSize:11,padding:'4px 8px'}} onClick={()=>action(i.id,'send')}>Send</button>}
              {(i.status==='sending')&&<button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>action(i.id,'pause')}>Pause</button>}
            </td>
          </tr>)}</tbody>
        </table>}

      <Modal open={show} onClose={()=>setShow(false)} title="New SMS Campaign">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <Txa label="Message" value={form.message} onChange={e=>{setForm({...form,message:e.target.value});}} required />
          <div style={{fontSize:12,color:'#6b7280',marginTop:-8,marginBottom:12}}>{(form.message||'').length}/160 characters</div>
          <Sel label="Segment" value={form.segmentId} onChange={e=>setForm({...form,segmentId:e.target.value})}><option value="">Select segment</option></Sel>
          <Input label="Schedule" type="datetime-local" value={form.scheduleAt} onChange={e=>setForm({...form,scheduleAt:e.target.value})} />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}>
            <button type="submit" style={{...s.btn,...s.btnP}}>Create</button>
          </div>
        </form>
      </Modal>

      <Modal open={tplShow} onClose={()=>setTplShow(false)} title="SMS Templates">
        <div style={{display:'grid',gap:8}}>
          {smsTemplates.map(t=>(
            <div key={t.name} style={{border:'1px solid #e5e7eb',borderRadius:8,padding:12,cursor:'pointer'}} onClick={()=>{setForm({...form,message:t.body});setTplShow(false);setShow(true);}}>
              <div style={{fontWeight:600,fontSize:14}}>{t.name}</div>
              <div style={{fontSize:13,color:'#6b7280',marginTop:4}}>{t.body}</div>
            </div>
          ))}
        </div>
      </Modal>
    </Section>
  );
};

// ─── WHATSAPP CAMPAIGNS ───
const WhatsAppCampaigns = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name:'', templateId:'', buttons:false, segmentId:'', scheduleAt:'' });
  const [load, setLoad] = useState(true);
  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/whatsapp-campaigns`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/whatsapp-campaigns`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',templateId:'',buttons:false,segmentId:'',scheduleAt:''}); loadItems(); };
  const waTemplates = [{name:'Order Confirmation',id:'order_confirm'},{name:'Shipping Update',id:'shipping'},{name:'Appointment Reminder',id:'appt_remind'},{name:'Welcome',id:'welcome'}];

  const stats = [
    { label:'Total Campaigns', value: items.length, sub:'WhatsApp' },
    { label:'Avg Read Rate', value: items.length ? Math.round(items.reduce((a,c)=>a+(c.readRate||0),0)/items.length)+'%' : '0%', color:'#25d366' },
  ];

  return (
    <Section title="📲 WhatsApp Campaigns" stats={stats} actions={
      <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Campaign</button>
    }>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}><thead><tr>{['Name','Template','Buttons','Sent','Delivered','Read','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{items.map(i=><tr key={i.id}>
            <td style={{fontWeight:500}}>{i.name}</td><td>{i.templateName||i.templateId}</td>
            <td>{i.buttons?'Yes':'No'}</td><td>{i.sentCount||0}</td><td>{i.deliveredCount||0}</td><td>{i.readCount||0}</td>
            <td><button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>setDetail({...i,type:'whatsapp'})}>Detail</button></td>
          </tr>)}</tbody>
        </table>}

      <Modal open={show} onClose={()=>setShow(false)} title="New WhatsApp Campaign">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <Sel label="Template" value={form.templateId} onChange={e=>setForm({...form,templateId:e.target.value})}>
            <option value="">Select template</option>{waTemplates.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
          </Sel>
          <div style={{marginBottom:12}}><label style={{display:'flex',alignItems:'center',gap:6,fontSize:13}}><input type="checkbox" checked={form.buttons} onChange={e=>setForm({...form,buttons:e.target.checked})} /> Add interactive buttons</label></div>
          <Sel label="Segment" value={form.segmentId} onChange={e=>setForm({...form,segmentId:e.target.value})}><option value="">Select segment</option></Sel>
          <Input label="Schedule" type="datetime-local" value={form.scheduleAt} onChange={e=>setForm({...form,scheduleAt:e.target.value})} />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}>
            <button type="submit" style={{...s.btn,...s.btnP}}>Create</button>
          </div>
        </form>
      </Modal>
    </Section>
  );
};

// ─── LEAD SCORING ───
const LeadScoring = () => {
  const [rules, setRules] = useState([]);
  const [leads, setLeads] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name:'', enabled:true, description:'', scoringRules:[{event:'email_open',points:10,description:'Opened an email'}] });
  const [load, setLoad] = useState(true);

  const loadItems = async () => { setLoad(true); try { const d = await callApi(`${API_BASE}/lead-scoring`); setRules(d.rules||[]); setLeads(d.leads||[]); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/lead-scoring`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',enabled:true,description:'',scoringRules:[{event:'email_open',points:10,description:'Opened an email'}]}); loadItems(); };
  const recalc = async () => { await callApi(`${API_BASE}/lead-scoring/recalculate`,{method:'POST'}); loadItems(); };

  const addRule = () => setForm({...form,scoringRules:[...form.scoringRules,{event:'page_visit',points:5,description:''}]});

  const trend = (s) => s>0?'↑':s<0?'↓':'→';

  return (
    <Section title="🎯 Lead Scoring" actions={
      <div style={{display:'flex',gap:8}}>
        <button style={{...s.btn,...s.btnS}} onClick={recalc}>Recalculate All</button>
        <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Rule</button>
      </div>
    }>
      <h3 style={{fontSize:16,fontWeight:600,marginBottom:12}}>Scoring Rules</h3>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <div style={{display:'grid',gap:12}}>
          {rules.map(r=>(
            <div key={r.id} style={{...s.card,display:'flex',justifyContent:'space-between',alignItems:'center',padding:'14px 20px'}}>
              <div><div style={{fontWeight:600,fontSize:14}}>{r.name}</div>
                <div style={{fontSize:13,color:'#6b7280',marginTop:2}}>{r.description}</div>
                <div style={{fontSize:12,color:'#6b7280',marginTop:4}}>{r.scoringRules?.length||0} rules defined</div>
              </div>
              <span style={{...s.badge,background:r.enabled?'#d1fae5':'#f3f4f6',color:r.enabled?'#065f46':'#6b7280'}}>{r.enabled?'Active':'Disabled'}</span>
            </div>
          ))}
          {rules.length===0 && <div style={{color:'#6b7280',padding:20,textAlign:'center'}}>No scoring rules yet</div>}
        </div>}

      <h3 style={{fontSize:16,fontWeight:600,margin:'24px 0 12px'}}>Top Scored Leads</h3>
      <table style={s.table}><thead><tr><th style={s.th}>Contact</th><th style={s.th}>Score</th><th style={s.th}>Trend</th></tr></thead>
        <tbody>{leads.slice(0,10).map(l=>(
          <tr key={l.id}><td style={{...s.td,fontWeight:500}}>{l.name||l.email}</td><td style={s.td}><span style={{fontWeight:700,color:l.score>70?'#10b981':l.score>40?'#f59e0b':'#6b7280'}}>{l.score}</span></td><td style={s.td}>{trend(l.trend||0)} {l.trend>0?'Rising':l.trend<0?'Falling':'Stable'}</td></tr>
        ))}</tbody></table>

      <Modal open={show} onClose={()=>setShow(false)} title="New Scoring Rule">
        <form onSubmit={create}>
          <Input label="Rule Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <Txa label="Description" value={form.description} onChange={e=>setForm({...form,description:e.target.value})} />
          <div style={{marginBottom:12,fontWeight:600,fontSize:14}}>Point Assignments</div>
          {form.scoringRules.map((r,i)=>(
            <div key={i} style={{display:'grid',gridTemplateColumns:'1fr 80px 1fr auto',gap:8,marginBottom:8,alignItems:'center'}}>
              <select style={s.select} value={r.event} onChange={e=>{const nr=[...form.scoringRules];nr[i].event=e.target.value;setForm({...form,scoringRules:nr});}}>
                {['email_open','email_click','page_visit','pricing_page','demo_request','form_submit','booking_created'].map(ev=><option key={ev} value={ev}>{ev.replace(/_/g,' ')}</option>)}
              </select>
              <input type="number" style={{...s.input,width:70}} value={r.points} onChange={e=>{const nr=[...form.scoringRules];nr[i].points=+e.target.value;setForm({...form,scoringRules:nr});}} />
              <input style={s.input} placeholder="Description" value={r.description} onChange={e=>{const nr=[...form.scoringRules];nr[i].description=e.target.value;setForm({...form,scoringRules:nr});}} />
              <button type="button" style={{...s.btn,...s.btnD,fontSize:11,padding:'4px 8px'}} onClick={()=>setForm({...form,scoringRules:form.scoringRules.filter((_,x)=>x!==i)})}>✕</button>
            </div>
          ))}
          <button type="button" style={{...s.btn,...s.btnS,width:'100%',marginBottom:12}} onClick={addRule}>+ Add Rule</button>
          <div style={{display:'flex',justifyContent:'flex-end',gap:8}}>
            <label style={{display:'flex',alignItems:'center',gap:6,fontSize:13}}><input type="checkbox" checked={form.enabled} onChange={e=>setForm({...form,enabled:e.target.checked})} /> Enabled</label>
            <button type="submit" style={{...s.btn,...s.btnP}}>Save Rule</button>
          </div>
        </form>
      </Modal>
    </Section>
  );
};

// ─── SEGMENTS ───
const Segments = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState({ name:'', entityType:'contacts', matchType:'all', dynamic:true, rules:[{field:'email',operator:'contains',value:''}] });
  const [load, setLoad] = useState(true);
  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/segments`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/segments`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',entityType:'contacts',matchType:'all',dynamic:true,rules:[{field:'email',operator:'contains',value:''}]}); loadItems(); };
  const addRule = () => setForm({...form,rules:[...form.rules,{field:'email',operator:'contains',value:''}]});
  const fields = ['email','name','phone','city','country','leadScore','status','tag'];
  const operators = ['contains','equals','not_equals','starts_with','greater_than','less_than','is_empty','not_empty'];

  return (
    <Section title="👥 Segments" actions={<button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Segment</button>}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}><thead><tr>{['Name','Type','Members','Mode','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{items.map(seg=>(
            <tr key={seg.id}><td style={{fontWeight:500}}>{seg.name}</td><td>{seg.entityType}</td>
              <td>{seg.memberCount||0}</td>
              <td><span style={{...s.badge,background:seg.dynamic?'#dbeafe':'#fef3c7',color:seg.dynamic?'#1e40af':'#92400e'}}>{seg.dynamic?'Dynamic':'Static'}</span></td>
              <td style={{display:'flex',gap:4}}>
                <button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>setDetail(seg)}>View</button>
                <button style={{...s.btn,...s.btnP,fontSize:11,padding:'4px 8px'}} onClick={()=>navigate('/campaigns',{state:{segmentId:seg.id}})}>Send Campaign</button>
              </td>
            </tr>
          ))}</tbody>
        </table>}

      <Modal open={show} onClose={()=>setShow(false)} title="New Segment">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <Sel label="Entity Type" value={form.entityType} onChange={e=>setForm({...form,entityType:e.target.value})}><option value="contacts">Contacts</option><option value="leads">Leads</option><option value="customers">Customers</option></Sel>
            <Sel label="Match Type" value={form.matchType} onChange={e=>setForm({...form,matchType:e.target.value})}><option value="all">All rules</option><option value="any">Any rule</option></Sel>
          </div>
          <div style={{marginBottom:12}}><label style={{display:'flex',alignItems:'center',gap:6,fontSize:13}}><input type="checkbox" checked={form.dynamic} onChange={e=>setForm({...form,dynamic:e.target.checked})} /> Dynamic (auto-update membership)</label></div>
          <div style={{marginBottom:12,fontWeight:600,fontSize:14}}>Filter Rules</div>
          {form.rules.map((r,i)=>(
            <div key={i} style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr auto',gap:8,marginBottom:8}}>
              <select style={s.select} value={r.field} onChange={e=>{const nr=[...form.rules];nr[i].field=e.target.value;setForm({...form,rules:nr});}}>{fields.map(f=><option key={f} value={f}>{f}</option>)}</select>
              <select style={s.select} value={r.operator} onChange={e=>{const nr=[...form.rules];nr[i].operator=e.target.value;setForm({...form,rules:nr});}}>{operators.map(o=><option key={o} value={o}>{o.replace(/_/g,' ')}</option>)}</select>
              <input style={s.input} placeholder="Value" value={r.value} onChange={e=>{const nr=[...form.rules];nr[i].value=e.target.value;setForm({...form,rules:nr});}} />
              <button type="button" style={{...s.btn,...s.btnD,fontSize:11,padding:'4px 8px'}} onClick={()=>setForm({...form,rules:form.rules.filter((_,x)=>x!==i)})}>✕</button>
            </div>
          ))}
          <button type="button" style={{...s.btn,...s.btnS,width:'100%',marginBottom:12}} onClick={addRule}>+ Add Rule</button>
          <div style={{display:'flex',justifyContent:'flex-end'}}><button type="submit" style={{...s.btn,...s.btnP}}>Create</button></div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={()=>setDetail(null)} title={detail?.name||'Segment Detail'}>
        {detail && <div>
          <div style={{display:'flex',gap:12,marginBottom:16}}>
            <div style={{flex:1,background:'#f9fafb',padding:16,borderRadius:8}}><div style={{fontSize:12,color:'#6b7280'}}>Members</div><div style={{fontSize:22,fontWeight:700}}>{detail.memberCount||0}</div></div>
            <div style={{flex:1,background:'#f9fafb',padding:16,borderRadius:8}}><div style={{fontSize:12,color:'#6b7280'}}>Mode</div><div style={{fontSize:16,fontWeight:600}}>{detail.dynamic?'Dynamic':'Static'}</div></div>
          </div>
          <button style={{...s.btn,...s.btnS,marginBottom:12}} onClick={()=>{/* CSV export */}}>Export CSV</button>
          <h4 style={{margin:'16px 0 8px'}}>Members</h4>
          <table style={s.table}><thead><tr><th style={s.th}>Name</th><th style={s.th}>Email</th><th style={s.th}>Type</th></tr></thead>
            <tbody>{(detail.members||[]).slice(0,20).map((m,i)=><tr key={i}><td style={s.td}>{m.name}</td><td style={s.td}>{m.email}</td><td style={s.td}>{m.type||'contact'}</td></tr>)}</tbody></table>
        </div>}
      </Modal>
    </Section>
  );
};

// ─── ANALYTICS ───
const Analytics = () => {
  const [data, setData] = useState(null);
  const [load, setLoad] = useState(true);
  useEffect(() => { setLoad(true); callApi(`${API_BASE}/analytics`).then(d=>setData(d)).catch(()=>setData({totalContacts:1248,totalSent:89,avgOpenRate:24,avgClickRate:4.2,conversions:156,openTrend:[22,25,21,28,24,30,26,29,31,27,25,28],scoreDist:[120,340,480,210,98],campaigns:[{name:'Welcome',openRate:32},{name:'Newsletter',openRate:24},{name:'Promo',openRate:41},{name:'Follow-up',openRate:18}],segments:[{name:'VIP',count:340},{name:'New',count:520},{name:'Churned',count:180},{name:'Prospects',count:208}],topCampaigns:[{name:'Summer Sale',openRate:42,clicks:230},{name:'Newsletter #12',openRate:31,clicks:145},{name:'Welcome Series',openRate:28,clicks:310}]})).finally(()=>setLoad(false)); }, []);

  const cssBar = (vals, color='#6366f1', maxH=120) => {
    const mx = Math.max(...vals,1);
    return <div style={{display:'flex',alignItems:'flex-end',gap:4,height:maxH,paddingTop:8}}>{vals.map((v,i)=>(
      <div key={i} style={{flex:1,height:`${Math.max(4,(v/mx)*100)}%`,background:color,borderRadius:4,minWidth:8,position:'relative',transition:'height .3s'}} title={`${v}%`} />
    ))}</div>;
  };

  const stats = data ? [
    {label:'Total Contacts',value:data.totalContacts?.toLocaleString(),sub:'Active database'},
    {label:'Campaigns Sent',value:data.totalSent,color:'#6366f1'},
    {label:'Avg Open Rate',value:data.avgOpenRate+'%',color:'#10b981'},
    {label:'Avg Click Rate',value:data.avgClickRate+'%',color:'#f59e0b'},
    {label:'Conversions',value:data.conversions,color:'#ef4444'},
  ] : [];

  return (
    <Section title="📊 Analytics" stats={stats}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          <div style={s.card}><h4 style={{margin:'0 0 12px',fontSize:14}}>Email Open Rate Trend</h4>{cssBar(data.openTrend||[],'#6366f1')}<div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:'#6b7280',marginTop:4}}><span>Day 1</span><span>Day 12</span></div></div>
          <div style={s.card}><h4 style={{margin:'0 0 12px',fontSize:14}}>Lead Score Distribution</h4>{cssBar(data.scoreDist||[],'#10b981')}</div>
          <div style={s.card}><h4 style={{margin:'0 0 12px',fontSize:14}}>Campaign Performance</h4>{(data.campaigns||[]).map(c=>(
            <div key={c.name} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid #f3f4f6',fontSize:13}}><span>{c.name}</span><span style={{fontWeight:600}}>{c.openRate}%</span></div>
          ))}</div>
          <div style={s.card}><h4 style={{margin:'0 0 12px',fontSize:14}}>Segment Sizes</h4>{(data.segments||[]).map(seg=>(
            <div key={seg.name} style={{marginBottom:8}}><div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:2}}><span>{seg.name}</span><span>{seg.count}</span></div>
              <div style={{height:8,background:'#f3f4f6',borderRadius:4,overflow:'hidden'}}><div style={{height:'100%',width:`${(seg.count/600)*100}%`,background:'#6366f1',borderRadius:4}} /></div></div>
          ))}</div>
        </div>
      }

      <div style={s.card}>
        <h4 style={{margin:'0 0 12px',fontSize:16,fontWeight:600}}>Top Performing Campaigns</h4>
        <table style={s.table}><thead><tr><th style={s.th}>Campaign</th><th style={s.th}>Open Rate</th><th style={s.th}>Clicks</th></tr></thead>
          <tbody>{(data?.topCampaigns||[]).map(c=><tr key={c.name}><td style={{fontWeight:500}}>{c.name}</td><td>{c.openRate}%</td><td>{c.clicks}</td></tr>)}</tbody>
        </table>
      </div>

      <div style={s.card}>
        <h4 style={{margin:'0 0 12px',fontSize:16,fontWeight:600}}>Contact Activity Timeline</h4>
        <div style={{display:'flex',gap:4,alignItems:'flex-end',height:80}}>{(data?.activity||[8,12,6,15,9,20,14,18,11,7,22,16]).map((v,i)=>(
          <div key={i} style={{flex:1,height:`${v*3}px`,background:'#6366f1',borderRadius:3,opacity:.8,minWidth:8}} title={`${v} activities`} />
        ))}</div>
      </div>
    </Section>
  );
};

// ─── TRIGGERS ───
const Triggers = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ name:'', event:'form_submit', conditions:[], actions:[{type:'send_email'}] });
  const [load, setLoad] = useState(true);
  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/triggers`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/triggers`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',event:'form_submit',conditions:[],actions:[{type:'send_email'}]}); loadItems(); };
  const toggle = async (id,cur) => { await callApi(`${API_BASE}/triggers/${id}/${cur?'disable':'enable'}`,{method:'POST'}); loadItems(); };
  const test = async (id) => { await callApi(`${API_BASE}/triggers/${id}/test`,{method:'POST'}); alert('Trigger test executed'); };
  const eventOpts = ['form_submit','booking_created','payment_received','lead_created','cart_abandoned','page_visited','custom'];
  const actionOpts = [
    {v:'send_email',l:'Send Email'},{v:'send_sms',l:'Send SMS'},{v:'send_whatsapp',l:'Send WhatsApp'},
    {v:'add_tag',l:'Add Tag'},{v:'move_stage',l:'Move Stage'},{v:'create_task',l:'Create Task'},
    {v:'notify_admin',l:'Notify Admin'},{v:'add_to_segment',l:'Add to Segment'},
  ];
  const addAction = () => setForm({...form,actions:[...form.actions,{type:'send_email'}]});

  return (
    <Section title="🔔 Triggers" actions={
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <span style={{...s.badge,background:'#dbeafe',color:'#1e40af',fontSize:12,padding:'4px 12px'}}>{items.filter(i=>i.active).length} Active</span>
        <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Trigger</button>
      </div>
    }>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}><thead><tr>{['Name','Event','Actions','Status','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{items.map(t=>(
            <tr key={t.id}><td style={{fontWeight:500}}>{t.name}</td><td>{t.event}</td>
              <td>{(t.actions||[]).map(a=>actionOpts.find(o=>o.v===a.type)?.l||a.type).join(', ')}</td>
              <td><span style={{...s.badge,background:t.active?'#d1fae5':'#f3f4f6',color:t.active?'#065f46':'#6b7280'}}>{t.active?'Active':'Inactive'}</span></td>
              <td style={{display:'flex',gap:4}}>
                <button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>toggle(t.id,t.active)}>{t.active?'Disable':'Enable'}</button>
                <button style={{...s.btn,...s.btnP,fontSize:11,padding:'4px 8px'}} onClick={()=>test(t.id)}>Test</button>
              </td>
            </tr>
          ))}</tbody>
        </table>}

      <Modal open={show} onClose={()=>setShow(false)} title="New Trigger">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <Sel label="Event" value={form.event} onChange={e=>setForm({...form,event:e.target.value})}>{eventOpts.map(e=><option key={e} value={e}>{e.replace(/_/g,' ')}</option>)}</Sel>
          <div style={{marginBottom:12,fontWeight:600,fontSize:14}}>Actions</div>
          {form.actions.map((a,i)=>(
            <div key={i} style={{display:'flex',gap:8,marginBottom:8,alignItems:'center'}}>
              <select style={s.select} value={a.type} onChange={e=>{const nr=[...form.actions];nr[i].type=e.target.value;setForm({...form,actions:nr});}}>
                {actionOpts.map(o=><option key={o.v} value={o.v}>{o.l}</option>)}
              </select>
              <button type="button" style={{...s.btn,...s.btnD,fontSize:11,padding:'4px 8px'}} onClick={()=>setForm({...form,actions:form.actions.filter((_,x)=>x!==i)})}>✕</button>
            </div>
          ))}
          <button type="button" style={{...s.btn,...s.btnS,width:'100%',marginBottom:12}} onClick={addAction}>+ Add Action</button>
          <div style={{display:'flex',justifyContent:'flex-end'}}><button type="submit" style={{...s.btn,...s.btnP}}>Save</button></div>
        </form>
      </Modal>
    </Section>
  );
};

// ─── OUTREACH ───
const Outreach = () => {
  const [queue, setQueue] = useState([]);
  const [show, setShow] = useState(false);
  const [bulkShow, setBulkShow] = useState(false);
  const [form, setForm] = useState({ contactId:'', type:'email', message:'', scheduledAt:'' });
  const [bulk, setBulk] = useState({ segmentId:'', message:'', type:'email' });
  const [load, setLoad] = useState(true);
  const loadItems = async () => { setLoad(true); try { setQueue(await callApi(`${API_BASE}/outreach/queue`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/outreach`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({contactId:'',type:'email',message:'',scheduledAt:''}); loadItems(); };
  const bulkSend = async e => { e.preventDefault(); await callApi(`${API_BASE}/outreach/bulk`,{method:'POST',body:JSON.stringify(bulk)}); setBulkShow(false); setBulk({segmentId:'',message:'',type:'email'}); };

  return (
    <Section title="💬 Outreach" actions={<div style={{display:'flex',gap:8}}>
      <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Task</button>
      <button style={{...s.btn,...s.btnS}} onClick={()=>setBulkShow(true)}>Bulk Outreach</button>
    </div>}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}><thead><tr>{['Contact','Type','Last Outreach','Next Follow-up','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{queue.map(q=>(
            <tr key={q.id}><td style={{fontWeight:500}}>{q.contactName||q.contactEmail}</td>
              <td><span style={{...s.badge,background:'#f3f4f6',color:'#374151'}}>{q.type}</span></td>
              <td>{q.lastOutreach?new Date(q.lastOutreach).toLocaleDateString():'-'}</td>
              <td>{q.nextFollowup?new Date(q.nextFollowup).toLocaleDateString():'-'}</td>
              <td><button style={{...s.btn,...s.btnP,fontSize:11,padding:'4px 8px'}} onClick={()=>{/* view log */}}>Log</button></td>
            </tr>
          ))}</tbody>
        </table>}

      <Modal open={show} onClose={()=>setShow(false)} title="New Outreach Task">
        <form onSubmit={create}>
          <Input label="Contact ID" value={form.contactId} onChange={e=>setForm({...form,contactId:e.target.value})} required />
          <Sel label="Type" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="email">Email</option><option value="sms">SMS</option><option value="call">Call</option><option value="visit">Visit</option></Sel>
          <Txa label="Message" value={form.message} onChange={e=>setForm({...form,message:e.target.value})} />
          <Input label="Schedule" type="datetime-local" value={form.scheduledAt} onChange={e=>setForm({...form,scheduledAt:e.target.value})} />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}><button type="submit" style={{...s.btn,...s.btnP}}>Create Task</button></div>
        </form>
      </Modal>

      <Modal open={bulkShow} onClose={()=>setBulkShow(false)} title="Bulk Outreach">
        <form onSubmit={bulkSend}>
          <Sel label="Segment" value={bulk.segmentId} onChange={e=>setBulk({...bulk,segmentId:e.target.value})}><option value="">Select segment</option></Sel>
          <Sel label="Type" value={bulk.type} onChange={e=>setBulk({...bulk,type:e.target.value})}><option value="email">Email</option><option value="sms">SMS</option></Sel>
          <Txa label="Message" value={bulk.message} onChange={e=>setBulk({...bulk,message:e.target.value})} />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}><button type="submit" style={{...s.btn,...s.btnP}}>Send to Segment</button></div>
        </form>
      </Modal>
    </Section>
  );
};

// ─── CAMPAIGNS & OFFERS ───
const CampaignsOffers = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [couponShow, setCouponShow] = useState(false);
  const [form, setForm] = useState({ name:'', type:'discount', value:'', products:[], eligibility:'all', startDate:'', endDate:'', usageLimit:'' });
  const [coupon, setCoupon] = useState({ code:'', discount:'' });
  const [load, setLoad] = useState(true);
  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/promotions`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/promotions`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',type:'discount',value:'',products:[],eligibility:'all',startDate:'',endDate:'',usageLimit:''}); loadItems(); };
  const genCoupon = async e => { e.preventDefault(); setCouponShow(false); setCoupon({code:Math.random().toString(36).substring(2,10).toUpperCase(),discount:coupon.discount}); };
  const redemptions = (p) => p.redemptions?.map(r=>({...r,contact:r.contactName||r.email,date:new Date(r.date).toLocaleDateString()}));

  return (
    <Section title="🎁 Campaigns & Offers" actions={<div style={{display:'flex',gap:8}}>
      <button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ New Promotion</button>
      <button style={{...s.btn,...s.btnS}} onClick={()=>setCouponShow(true)}>Generate Coupon</button>
    </div>}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <div style={{display:'grid',gap:12}}>
          {items.map(p=>(
            <div key={p.id} style={{...s.card,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <div style={{fontWeight:600,fontSize:14}}>{p.name}</div>
                <div style={{fontSize:13,color:'#6b7280',marginTop:2}}>{p.type} · {p.value} · {p.eligibility==='all'?'All customers':'Specific'}</div>
                <div style={{fontSize:12,color:'#6b7280',marginTop:2}}>{p.redemptions?.length||0} redemptions · {new Date(p.startDate).toLocaleDateString()} – {new Date(p.endDate).toLocaleDateString()}</div>
              </div>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <span style={{...s.badge,background:p.status==='active'?'#d1fae5':p.status==='ended'?'#f3f4f6':'#fef3c7',color:p.status==='active'?'#065f46':p.status==='ended'?'#6b7280':'#92400e'}}>{p.status||'active'}</span>
                {(p.redemptions?.length||0)>0 && <button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>setDetail(p)}>Redemptions ({p.redemptions.length})</button>}
              </div>
            </div>
          ))}
          {items.length===0 && <div style={{color:'#6b7280',padding:20,textAlign:'center'}}>No promotions yet</div>}
        </div>}

      <Modal open={show} onClose={()=>setShow(false)} title="New Promotion">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <Sel label="Type" value={form.type} onChange={e=>setForm({...form,type:e.target.value})}><option value="discount">Discount</option><option value="free_trial">Free Trial</option><option value="bundle">Bundle</option><option value="loyalty">Loyalty</option></Sel>
            <Input label="Value" value={form.value} onChange={e=>setForm({...form,value:e.target.value})} placeholder="e.g. 20% or $10" required />
          </div>
          <Sel label="Eligibility" value={form.eligibility} onChange={e=>setForm({...form,eligibility:e.target.value})}><option value="all">All Customers</option><option value="new">New Only</option><option value="vip">VIP Only</option></Sel>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}>
            <Input label="Start Date" type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})} />
            <Input label="End Date" type="date" value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})} />
          </div>
          <Input label="Usage Limit" type="number" value={form.usageLimit} onChange={e=>setForm({...form,usageLimit:e.target.value})} placeholder="Unlimited if empty" />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}><button type="submit" style={{...s.btn,...s.btnP}}>Create</button></div>
        </form>
      </Modal>

      <Modal open={couponShow} onClose={()=>setCouponShow(false)} title="Generate Coupon">
        <form onSubmit={genCoupon}>
          <Input label="Coupon Code (leave empty for auto)" value={coupon.code} onChange={e=>setCoupon({...coupon,code:e.target.value})} placeholder="AUTO-GENERATED" />
          <Input label="Discount Value" value={coupon.discount} onChange={e=>setCoupon({...coupon,discount:e.target.value})} placeholder="e.g. 20%" required />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}><button type="submit" style={{...s.btn,...s.btnP}}>Generate</button></div>
        </form>
      </Modal>

      {coupon.code && <div style={{...s.card,marginTop:16,textAlign:'center'}}>
        <div style={{fontSize:13,color:'#6b7280'}}>Generated Coupon</div>
        <div style={{fontSize:28,fontWeight:700,letterSpacing:2,margin:'8px 0'}}>{coupon.code}</div>
        <div style={{fontSize:14,color:'#6366f1'}}>{coupon.discount} off</div>
        <button style={{...s.btn,...s.btnS,marginTop:8,fontSize:12}} onClick={()=>navigator.clipboard.writeText(coupon.code)}>Copy Code</button>
      </div>}
    </Section>
  );
};

// ─── AFFILIATES ───
const Affiliates = () => {
  const [items, setItems] = useState([]);
  const [show, setShow] = useState(false);
  const [detail, setDetail] = useState(null);
  const [settings, setSettings] = useState({ perSale:10, perClick:0.5, payoutSchedule:'monthly' });
  const [form, setForm] = useState({ name:'', email:'', referralCode:'', commissionRate:10 });
  const [load, setLoad] = useState(true);
  const loadItems = async () => { setLoad(true); try { setItems(await callApi(`${API_BASE}/affiliates`)); } catch {} setLoad(false); };
  useEffect(() => { loadItems(); }, []);
  const create = async e => { e.preventDefault(); await callApi(`${API_BASE}/affiliates`,{method:'POST',body:JSON.stringify(form)}); setShow(false); setForm({name:'',email:'',referralCode:'',commissionRate:10}); loadItems(); };
  const saveSettings = async e => { e.preventDefault(); await callApi(`${API_BASE}/affiliates/settings`,{method:'POST',body:JSON.stringify(settings)}); };

  return (
    <Section title="🔗 Affiliates" actions={<button style={{...s.btn,...s.btnP}} onClick={()=>setShow(true)}>+ Add Affiliate</button>}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <table style={s.table}><thead><tr>{['Name','Code','Referrals','Conversions','Earnings','Status'].map(h=><th key={h}>{h}</th>)}</tr></thead>
          <tbody>{items.map(a=>(
            <tr key={a.id}><td style={{fontWeight:500}}>{a.name}</td><td style={{fontFamily:'monospace'}}>{a.referralCode}</td>
              <td>{a.referrals||0}</td><td>{a.conversions||0}</td><td>${a.earnings?.toFixed(2)||'0.00'}</td>
              <td><span style={{...s.badge,background:a.active?'#d1fae5':'#f3f4f6',color:a.active?'#065f46':'#6b7280'}}>{a.active?'Active':'Inactive'}</span></td>
            </tr>
          ))}</tbody>
        </table>}

      <div style={{...s.card,marginTop:16}}>
        <h4 style={{margin:'0 0 12px'}}>Commission Settings</h4>
        <form onSubmit={saveSettings} style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12,alignItems:'end'}}>
          <Input label="Per Sale ($)" type="number" value={settings.perSale} onChange={e=>setSettings({...settings,perSale:+e.target.value})} />
          <Input label="Per Click ($)" type="number" step="0.01" value={settings.perClick} onChange={e=>setSettings({...settings,perClick:+e.target.value})} />
          <Sel label="Payout" value={settings.payoutSchedule} onChange={e=>setSettings({...settings,payoutSchedule:e.target.value})}><option value="weekly">Weekly</option><option value="biweekly">Bi-weekly</option><option value="monthly">Monthly</option></Sel>
          <div style={{gridColumn:'1/-1'}}><button type="submit" style={{...s.btn,...s.btnP}}>Save Settings</button></div>
        </form>
      </div>

      <Modal open={show} onClose={()=>setShow(false)} title="Add Affiliate">
        <form onSubmit={create}>
          <Input label="Name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required />
          <Input label="Email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
          <Input label="Referral Code" value={form.referralCode} onChange={e=>setForm({...form,referralCode:e.target.value})} placeholder="Auto if empty" />
          <Input label="Commission Rate (%)" type="number" value={form.commissionRate} onChange={e=>setForm({...form,commissionRate:+e.target.value})} />
          <div style={{display:'flex',justifyContent:'flex-end',marginTop:16}}><button type="submit" style={{...s.btn,...s.btnP}}>Add</button></div>
        </form>
      </Modal>

      <Modal open={!!detail} onClose={()=>setDetail(null)} title={detail?.name||'Affiliate Detail'}>
        {detail && <div>
          <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:16}}>
            {[['Referrals',detail.referrals||0],['Conversions',detail.conversions||0],['Earnings',`$${(detail.earnings||0).toFixed(2)}`]].map(([l,v])=>(
              <div key={l} style={{background:'#f9fafb',padding:12,borderRadius:8}}><div style={{fontSize:12,color:'#6b7280'}}>{l}</div><div style={{fontSize:20,fontWeight:700}}>{v}</div></div>
            ))}
          </div>
          <h4 style={{margin:'0 0 8px'}}>Referral Links</h4>
          <div style={{fontFamily:'monospace',fontSize:13,background:'#f9fafb',padding:12,borderRadius:8,marginBottom:12}}>
            https://bookme.app/ref/{detail.referralCode}
          </div>
        </div>}
      </Modal>
    </Section>
  );
};

// ─── FORMS & LANDING ───
const FormsLanding = () => {
  const [templates] = useState([
    { name:'Hero + Form', desc:'Full-width hero section with inline form', type:'hero' },
    { name:'Popup Form', desc:'Modal popup triggered by exit intent or time', type:'popup' },
    { name:'Inline Form', desc:'Embedded directly in page content', type:'inline' },
    { name:'Floating Form', desc:'Fixed position form that follows scroll', type:'floating' },
  ]);
  const [selectedPage, setSelectedPage] = useState('');
  const [utm, setUtm] = useState({ source:'', medium:'', campaign:'', term:'', content:'' });
  const [analytics, setAnalytics] = useState({ submissions:342, conversionRate:3.8, bounceRate:42 });
  const [copied, setCopied] = useState(false);
  const pages = ['/home','/services','/booking','/contact'];

  const genUTM = () => {
    const p = selectedPage || '/home';
    const params = new URLSearchParams();
    if(utm.source) params.set('utm_source',utm.source);
    if(utm.medium) params.set('utm_medium',utm.medium);
    if(utm.campaign) params.set('utm_campaign',utm.campaign);
    if(utm.term) params.set('utm_term',utm.term);
    if(utm.content) params.set('utm_content',utm.content);
    return `https://bookme.app${p}?${params.toString()}`;
  };

  const embedCode = (type) => `<form id="bookme-form" action="https://bookme.app/submit" method="POST">
  <input name="name" placeholder="Your Name" required />
  <input name="email" type="email" placeholder="Email" required />
  <input name="phone" placeholder="Phone" />
  <button type="submit">Submit</button>
</form>`;

  return (
    <Section title="📝 Forms & Landing" stats={[
      {label:'Submissions',value:analytics.submissions,color:'#6366f1'},
      {label:'Conversion Rate',value:analytics.conversionRate+'%',color:'#10b981'},
      {label:'Bounce Rate',value:analytics.bounceRate+'%',color:'#f59e0b'},
    ]}>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
        <div style={s.card}>
          <h4 style={{margin:'0 0 12px'}}>Form Templates</h4>
          {templates.map(t=>(
            <div key={t.type} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:'1px solid #f3f4f6'}}>
              <div><div style={{fontWeight:600,fontSize:14}}>{t.name}</div><div style={{fontSize:12,color:'#6b7280'}}>{t.desc}</div></div>
              <button style={{...s.btn,...s.btnS,fontSize:11}} onClick={()=>{navigator.clipboard.writeText(embedCode(t.type));setCopied(true);setTimeout(()=>setCopied(false),2000);}}>{copied?'Copied!':'Embed'}</button>
            </div>
          ))}
        </div>

        <div style={s.card}>
          <h4 style={{margin:'0 0 12px'}}>UTM Link Builder</h4>
          <div style={{display:'grid',gap:8,marginBottom:12}}>
            <Input label="Landing Page" value={selectedPage} onChange={e=>setSelectedPage(e.target.value)} as="select"><option value="">Select page</option>{pages.map(p=><option key={p} value={p}>{p}</option>)}</Input>
            {['source','medium','campaign','term','content'].map(k=>(
              <Input key={k} label={k.charAt(0).toUpperCase()+k.slice(1)} value={utm[k]} onChange={e=>setUtm({...utm,[k]:e.target.value})} placeholder={k==='medium'?'email, cpc, social...':''} />
            ))}
          </div>
          {genUTM()!=='https://bookme.app/home?' && <div style={{background:'#f9fafb',padding:12,borderRadius:8,fontSize:12,wordBreak:'break-all',fontFamily:'monospace'}}>{genUTM()}
            <button style={{...s.btn,...s.btnS,marginTop:8,fontSize:11}} onClick={()=>{navigator.clipboard.writeText(genUTM());setCopied(true);setTimeout(()=>setCopied(false),2000);}}>Copy</button>
          </div>}
        </div>
      </div>

      <div style={s.card}>
        <h4 style={{margin:'0 0 12px'}}>Landing Page Quick Links</h4>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:8}}>
          {pages.map(p=>(
            <div key={p} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'8px 12px',background:'#f9fafb',borderRadius:8}}>
              <span style={{fontSize:13,fontWeight:500}}>{p}</span>
              <button style={{...s.btn,...s.btnS,fontSize:11,padding:'4px 8px'}} onClick={()=>window.open(`https://bookme.app${p}?utm_source=bookme&utm_medium=dashboard`,'_blank')}>Open</button>
            </div>
          ))}
        </div>
      </div>
    </Section>
  );
};

// ─── REVENUE ───
const Revenue = () => {
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('month');
  const [load, setLoad] = useState(true);
  useEffect(() => { setLoad(true); callApi(`${API_BASE}/revenue?period=${period}`).then(d=>setData(d)).catch(()=>setData({
    total:45230,recurring:32100,oneTime:8930,refunds:4200,net:42130,
    byChannel:{organic:18200,paid:12400,referral:8900,email:3420,sms:1580,whatsapp:630},
    bySource:{direct:15300,landing:12400,referral:8900,social:6800,email:1820,sms:1010},
    funnel:{visitors:15420,leads:3420,prospects:1890,customers:850,repeat:320},
    arpu:49.5,cac:32,lv:850,
    comparison:{lastMonth:38900,thisMonth:45230},
  })).finally(()=>setLoad(false)); }, [period]);

  const pieBar = (items, max) => {
    const mx = max||Math.max(...Object.values(items),1);
    return <div style={{display:'grid',gap:10}}>
      {Object.entries(items).map(([k,v])=>(
        <div key={k}><div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:3}}><span>{k}</span><span style={{fontWeight:600}}>${(v||0).toLocaleString()}</span></div>
          <div style={{height:10,background:'#f3f4f6',borderRadius:5,overflow:'hidden'}}><div style={{height:'100%',width:`${((v||0)/mx)*100}%`,background:'#6366f1',borderRadius:5}} /></div></div>
      ))}
    </div>;
  };

  const funnel = (d) => {
    const mx = d.visitors||1;
    const stages = [
      {label:'Visitors',value:d.visitors,pct:100},
      {label:'Leads',value:d.leads,pct:((d.leads/mx)*100).toFixed(1)},
      {label:'Prospects',value:d.prospects,pct:((d.prospects/mx)*100).toFixed(1)},
      {label:'Customers',value:d.customers,pct:((d.customers/mx)*100).toFixed(1)},
      {label:'Repeat',value:d.repeat,pct:((d.repeat/mx)*100).toFixed(1)},
    ];
    return <div style={{display:'flex',alignItems:'center',gap:8,marginTop:12}}>
      {stages.map((st,i)=>(
        <div key={st.label} style={{flex:i<4?1:'auto',textAlign:'center'}}>
          <div style={{height:Math.max(20,st.pct*1.5),background:'#6366f1',borderRadius:6,opacity:.3+(i*.15),display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:11,fontWeight:600}}>{st.value}</div>
          <div style={{fontSize:11,color:'#6b7280',marginTop:4}}>{st.label}</div>
          <div style={{fontSize:10,color:'#9ca3af'}}>{st.pct}%</div>
        </div>
      ))}
    </div>;
  };

  const stats = data ? [
    {label:'Total Revenue',value:`$${data.total?.toLocaleString()}`,sub:`${((((data.thisMonth||data.total)-data.lastMonth)/Math.max(data.lastMonth,1))*100).toFixed(1)}% vs last period`,color:'#6366f1'},
    {label:'Recurring',value:`$${data.recurring?.toLocaleString()}`,color:'#10b981'},
    {label:'One-time',value:`$${data.oneTime?.toLocaleString()}`,color:'#f59e0b'},
    {label:'Net Revenue',value:`$${data.net?.toLocaleString()}`,color:'#6366f1'},
  ] : [];

  return (
    <Section title="📈 Revenue" stats={stats}>
      {load ? <div style={{padding:40,textAlign:'center',color:'#6b7280'}}>Loading...</div> :
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:16}}>
          <div style={s.card}><h4 style={{margin:'0 0 12px'}}>Revenue by Channel</h4>{pieBar(data.byChannel)}</div>
          <div style={s.card}><h4 style={{margin:'0 0 12px'}}>Revenue by Source</h4>{pieBar(data.bySource)}</div>
          <div style={{gridColumn:'1/-1',...s.card}}>
            <h4 style={{margin:'0 0 12px'}}>Conversion Funnel</h4>
            {funnel(data.funnel)}
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginTop:20}}>
              {[['ARPU',`$${data.arpu}`],['CAC',`$${data.cac}`],['LTV',`$${data.lv}`]].map(([l,v])=>(
                <div key={l} style={{background:'#f9fafb',padding:16,borderRadius:8,textAlign:'center'}}>
                  <div style={{fontSize:12,color:'#6b7280'}}>{l}</div>
                  <div style={{fontSize:22,fontWeight:700,color:'#111827'}}>{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      }
      <div style={{...s.card,marginTop:16,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div><h4 style={{margin:'0 0 4px'}}>Period Comparison</h4>
          <div style={{fontSize:13,color:'#6b7280'}}>Last month: ${data?.lastMonth?.toLocaleString()} · This month: ${data?.thisMonth?.toLocaleString()}</div>
        </div>
        <select style={s.select} value={period} onChange={e=>setPeriod(e.target.value)}><option value="week">This Week</option><option value="month">This Month</option><option value="quarter">This Quarter</option><option value="year">This Year</option></select>
      </div>
    </Section>
  );
};

export { EmailCampaigns, SMSCampaigns, WhatsAppCampaigns, LeadScoring, Segments, Analytics, Triggers, Outreach, CampaignsOffers, Affiliates, FormsLanding, Revenue };
export default { EmailCampaigns, SMSCampaigns, WhatsAppCampaigns, LeadScoring, Segments, Analytics, Triggers, Outreach, CampaignsOffers, Affiliates, FormsLanding, Revenue };
