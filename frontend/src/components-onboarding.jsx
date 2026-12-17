import React, { useState, useEffect } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';

const API = process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api';
const token = () => localStorage.getItem('bookme_token');
const hdrs = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` });
const api = async (url, opts = {}) => {
  const r = await fetch(url, { ...opts, headers: { ...hdrs(), ...(opts.headers || {}) } });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(e.error || 'Failed'); }
  return r.json();
};

const INDUSTRY_QUESTIONS = {
  restaurant: [
    { key: 'coversPerDay', label: 'How many covers per day?', type: 'number', placeholder: 'e.g. 50' },
    { key: 'offersDelivery', label: 'Do you offer delivery?', type: 'select', options: ['Yes', 'No'] },
  ],
  healthcare: [
    { key: 'practitionerCount', label: 'How many practitioners?', type: 'number', placeholder: 'e.g. 3' },
    { key: 'acceptsInsurance', label: 'Do you accept insurance?', type: 'select', options: ['Yes', 'No'] },
  ],
  hotel: [
    { key: 'roomCount', label: 'How many rooms?', type: 'number', placeholder: 'e.g. 24' },
    { key: 'checkInTime', label: 'Check-in time?', type: 'text', placeholder: 'e.g. 2:00 PM' },
  ],
  retail: [
    { key: 'productsSold', label: 'What products do you sell?', type: 'text', placeholder: 'e.g. Clothing, accessories' },
    { key: 'hasPhysicalStore', label: 'Do you have a physical store?', type: 'select', options: ['Yes', 'No'] },
  ],
};

const STEP_LABELS = [
  'Business Name',
  'About',
  'Template',
  'Settings',
  'Integrations',
  'Team',
  'Finish',
];

export default function OnboardingWizard() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    businessName: '',
    industry: '',
    phone: '',
    email: '',
    address: '',
    customAnswers: {},
    selectedTemplate: null,
    bookingSettings: {
      confirmationMethods: [],
      reminderTiming: [],
      cancellationPolicy: 24,
      requireDeposit: false,
      depositAmount: '',
      bufferTime: 0,
    },
    integrations: { payments: false, whatsapp: false, email: false, calendar: false },
    teamMembers: [],
  });
  const [industries, setIndustries] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [skipped, setSkipped] = useState(new Set());

  // Redirect if not logged in
  if (!token()) return <Navigate to="/login" replace />;

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('bookme_onboarding', JSON.stringify({ step: currentStep, data: formData }));
    } catch {}
  }, [currentStep, formData]);

  // Resume from localStorage
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('bookme_onboarding') || '{}');
      if (saved.step && saved.data) {
        setCurrentStep(saved.step);
        setFormData(saved.data);
      }
    } catch {}
  }, []);

  // Fetch industries
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    api(`${API}/industries`).then((data) => {
      if (mounted) { setIndustries(data.industries || data || []); setLoading(false); }
    }).catch(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  // Fetch templates when industry is selected
  useEffect(() => {
    if (currentStep !== 3 || !formData.industry) return;
    let mounted = true;
    setLoading(true);
    api(`${API}/industries/${formData.industry}/templates`).then((data) => {
      if (mounted) { setTemplates(data.templates || data || []); setLoading(false); }
    }).catch(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [currentStep, formData.industry]);

  // Fetch team members on step 6
  useEffect(() => {
    if (currentStep !== 6) return;
    let mounted = true;
    setLoading(true);
    api(`${API}/team/members`).then((data) => {
      if (mounted) { setTeamMembers(data.members || data || []); setLoading(false); }
    }).catch(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [currentStep]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => { const next = { ...prev }; delete next[field]; return next; });
  };

  const updateNested = (path, value) => {
    setFormData((prev) => {
      const next = { ...prev };
      const keys = path.split('.');
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  };

  const toggleConfirmation = (method) => {
    const current = formData.bookingSettings.confirmationMethods;
    updateNested('bookingSettings.confirmationMethods', current.includes(method) ? current.filter((m) => m !== method) : [...current, method]);
  };

  const toggleReminder = (timing) => {
    const current = formData.bookingSettings.reminderTiming;
    updateNested('bookingSettings.reminderTiming', current.includes(timing) ? current.filter((t) => t !== timing) : [...current, timing]);
  };

  const validateStep = () => {
    const newErrors = {};
    if (currentStep === 1) {
      if (!formData.businessName.trim()) newErrors.businessName = 'Business name is required';
      if (!formData.industry) newErrors.industry = 'Please select an industry';
    }
    if (currentStep === 2) {
      if (!formData.phone.trim()) newErrors.phone = 'Phone number is required';
      if (!formData.email.trim() || !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Valid email is required';
      if (!formData.address.trim()) newErrors.address = 'Address is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const goNext = () => {
    if (!validateStep()) return;
    setCurrentStep((s) => Math.min(s + 1, 7));
  };

  const goPrev = () => setCurrentStep((s) => Math.max(s - 1, 1));

  const skipStep = () => {
    setSkipped((prev) => new Set(prev).add(currentStep));
    setCurrentStep((s) => Math.min(s + 1, 7));
  };

  const useTemplate = async (template) => {
    setLoading(true);
    try {
      const data = await api(`${API}/industries/templates/${template.id}/use`, {
        method: 'POST',
        body: JSON.stringify({ name: `${formData.businessName} - ${template.name}` }),
      });
      updateField('selectedTemplate', template);
      updateField('pagesCreated', data.pagesCreated || 1);
      goNext();
    } catch {
      // Proceed even if API fails
      updateField('selectedTemplate', template);
      goNext();
    } finally {
      setLoading(false);
    }
  };

  const finishOnboarding = async () => {
    setLoading(true);
    try {
      await api(`${API}/onboarding/complete`, { method: 'POST', body: JSON.stringify(formData) });
    } catch {}
    localStorage.removeItem('bookme_onboarding');
    setLoading(false);
  };

  const industryName = () => {
    const found = industries.find((ind) => ind.id === formData.industry || ind._id === formData.industry || ind.slug === formData.industry);
    return found ? (found.name || found.slug) : formData.industry;
  };

  // ─── Progress Indicator ───────────────────────────────────────
  const ProgressBar = () => (
    <div style={styles.progressContainer}>
      {STEP_LABELS.map((label, i) => {
        const step = i + 1;
        const isActive = step === currentStep;
        const isComplete = step < currentStep || skipped.has(step);
        return (
          <React.Fragment key={step}>
            {i > 0 && <div style={{ ...styles.connector, background: step <= currentStep || skipped.has(step) ? '#22c55e' : '#e5e7eb' }} />}
            <div style={styles.stepIndicatorWrapper} title={label}>
              <div style={{
                ...styles.stepDot,
                background: isComplete ? '#22c55e' : isActive ? '#4f46e5' : '#e5e7eb',
                color: (isComplete || isActive) ? '#fff' : '#9ca3af',
              }}>
                {isComplete ? '✓' : step}
              </div>
              <span style={{
                ...styles.stepLabel,
                color: isActive ? '#4f46e5' : isComplete ? '#22c55e' : '#9ca3af',
                fontWeight: isActive ? 600 : 400,
              }}>
                {label}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );

  // ─── Industry Badge ───────────────────────────────────────────
  const IndustryBadge = () => {
    if (!formData.industry) return null;
    return (
      <div style={styles.industryBadge}>
        <span style={styles.industryBadgeLabel}>Industry:</span>
        <span style={styles.industryBadgeValue}>{industryName()}</span>
      </div>
    );
  };

  // ─── Step Renderers ───────────────────────────────────────────
  const renderStep1 = () => (
    <div style={styles.stepContent}>
      <h2 style={styles.stepTitle}>What's your business name?</h2>
      <p style={styles.stepSubtitle}>Let's set up your business profile.</p>
      <div style={styles.formGroup}>
        <label style={styles.label}>Business Name *</label>
        <input
          style={{ ...styles.input, borderColor: errors.businessName ? '#ef4444' : '#e5e7eb' }}
          placeholder="e.g. Bella Italia Restaurant"
          value={formData.businessName}
          onChange={(e) => updateField('businessName', e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && goNext()}
        />
        {errors.businessName && <span style={styles.error}>{errors.businessName}</span>}
      </div>
      <div style={styles.formGroup}>
        <label style={styles.label}>Industry / Vertical *</label>
        <select
          style={{ ...styles.input, borderColor: errors.industry ? '#ef4444' : '#e5e7eb' }}
          value={formData.industry}
          onChange={(e) => updateField('industry', e.target.value)}
        >
          <option value="">Select an industry</option>
          {industries.map((ind) => (
            <option key={ind.id || ind._id || ind.slug} value={ind.id || ind._id || ind.slug}>
              {ind.name || ind.slug}
            </option>
          ))}
        </select>
        {errors.industry && <span style={styles.error}>{errors.industry}</span>}
      </div>
    </div>
  );

  const renderStep2 = () => {
    const industrySlug = typeof formData.industry === 'string' ? formData.industry.toLowerCase() : '';
    const questions = INDUSTRY_QUESTIONS[industrySlug] || [{ key: 'description', label: 'Brief description of your services', type: 'textarea', placeholder: 'Tell us what you offer...' }];

    return (
      <div style={styles.stepContent}>
        <h2 style={styles.stepTitle}>Tell us about your business</h2>
        <p style={styles.stepSubtitle}>Help customers find and contact you.</p>
        <div style={styles.formGroup}>
          <label style={styles.label}>Phone Number *</label>
          <input
            style={{ ...styles.input, borderColor: errors.phone ? '#ef4444' : '#e5e7eb' }}
            placeholder="+1 (555) 000-0000"
            value={formData.phone}
            onChange={(e) => updateField('phone', e.target.value)}
          />
          {errors.phone && <span style={styles.error}>{errors.phone}</span>}
        </div>
        <div style={styles.formGroup}>
          <label style={styles.label}>Email *</label>
          <input
            style={{ ...styles.input, borderColor: errors.email ? '#ef4444' : '#e5e7eb' }}
            placeholder="hello@yourbusiness.com"
            value={formData.email}
            onChange={(e) => updateField('email', e.target.value)}
          />
          {errors.email && <span style={styles.error}>{errors.email}</span>}
        </div>
        <div style={styles.formGroup}>
          <label style={styles.label}>Address *</label>
          <textarea
            style={{ ...styles.input, ...styles.textarea, borderColor: errors.address ? '#ef4444' : '#e5e7eb' }}
            placeholder="123 Main St, City, State"
            rows={3}
            value={formData.address}
            onChange={(e) => updateField('address', e.target.value)}
          />
          {errors.address && <span style={styles.error}>{errors.address}</span>}
        </div>

        <div style={{ borderTop: '1px solid #e5e7eb', margin: '16px 0', paddingTop: 16 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, color: '#374151', marginBottom: 12 }}>Industry-specific questions</h3>
          {questions.map((q) => (
            <div key={q.key} style={styles.formGroup}>
              <label style={styles.label}>{q.label}</label>
              {q.type === 'textarea' ? (
                <textarea
                  style={{ ...styles.input, ...styles.textarea }}
                  placeholder={q.placeholder}
                  rows={3}
                  value={formData.customAnswers[q.key] || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, customAnswers: { ...prev.customAnswers, [q.key]: e.target.value } }))}
                />
              ) : q.type === 'select' ? (
                <select
                  style={styles.input}
                  value={formData.customAnswers[q.key] || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, customAnswers: { ...prev.customAnswers, [q.key]: e.target.value } }))}
                >
                  <option value="">Select...</option>
                  {q.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              ) : (
                <input
                  type={q.type}
                  style={styles.input}
                  placeholder={q.placeholder}
                  value={formData.customAnswers[q.key] || ''}
                  onChange={(e) => setFormData((prev) => ({ ...prev, customAnswers: { ...prev.customAnswers, [q.key]: e.target.value } }))}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStep3 = () => (
    <div style={styles.stepContent}>
      <h2 style={styles.stepTitle}>Choose your first page template</h2>
      <p style={styles.stepSubtitle}>Pick a starting point — you can customize it later.</p>
      {loading ? (
        <div style={styles.loadingState}>
          <div style={styles.spinner} />
          <p>Loading templates...</p>
        </div>
      ) : templates.length === 0 ? (
        <div style={styles.emptyState}>
          <p>No templates found for this industry.</p>
        </div>
      ) : (
        <div style={styles.templateGrid}>
          {templates.map((tpl) => (
            <div key={tpl.id} style={styles.templateCard}>
              <div style={styles.templateThumb}>
                <span style={styles.templateThumbIcon}>📄</span>
              </div>
              <h3 style={styles.templateName}>{tpl.name}</h3>
              <p style={styles.templateDesc}>{tpl.description || 'A professional template for your business.'}</p>
              <div style={styles.templateTags}>
                {(tpl.features || tpl.tags || []).map((f, idx) => (
                  <span key={idx} style={styles.tag}>{f}</span>
                ))}
              </div>
              <button
                style={{ ...styles.primaryBtn, marginTop: 12, width: '100%' }}
                onClick={() => useTemplate(tpl)}
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Use this template'}
              </button>
            </div>
          ))}
        </div>
      )}
      <div style={styles.skipRow}>
        <button style={styles.textBtn} onClick={skipStep}>Skip for now →</button>
      </div>
    </div>
  );

  const renderStep4 = () => (
    <div style={styles.stepContent}>
      <h2 style={styles.stepTitle}>Customize your booking settings</h2>
      <p style={styles.stepSubtitle}>Configure how customers book with you.</p>

      <div style={styles.formGroup}>
        <label style={styles.label}>Booking Confirmation Method</label>
        <div style={styles.chipRow}>
          {['email', 'SMS', 'WhatsApp', 'all'].map((m) => (
            <button
              key={m}
              style={{
                ...styles.chip,
                background: formData.bookingSettings.confirmationMethods.includes(m) ? '#4f46e5' : '#f3f4f6',
                color: formData.bookingSettings.confirmationMethods.includes(m) ? '#fff' : '#374151',
              }}
              onClick={() => toggleConfirmation(m)}
            >
              {m === 'SMS' ? '📱' : m === 'email' ? '📧' : m === 'WhatsApp' ? '💬' : '🔔'} {m}
            </button>
          ))}
        </div>
      </div>

      <div style={styles.formGroup}>
        <label style={styles.label}>Reminder Timing</label>
        <div style={styles.chipRow}>
          {['1h before', '24h before', 'both'].map((t) => (
            <button
              key={t}
              style={{
                ...styles.chip,
                background: formData.bookingSettings.reminderTiming.includes(t) ? '#4f46e5' : '#f3f4f6',
                color: formData.bookingSettings.reminderTiming.includes(t) ? '#fff' : '#374151',
              }}
              onClick={() => toggleReminder(t)}
            >
              {t === '1h before' ? '⏰' : t === '24h before' ? '📅' : '🔔'} {t}
            </button>
          ))}
        </div>
      </div>

      <div style={styles.formGroup}>
        <label style={styles.label}>Cancellation Policy (hours before)</label>
        <input
          type="number"
          style={styles.input}
          value={formData.bookingSettings.cancellationPolicy}
          onChange={(e) => updateNested('bookingSettings.cancellationPolicy', parseInt(e.target.value) || 0)}
          min={0}
        />
      </div>

      <div style={styles.formGroup}>
        <label style={styles.label}>Require Deposit?</label>
        <div style={styles.radioRow}>
          {['Yes', 'No'].map((opt) => (
            <label key={opt} style={styles.radioLabel}>
              <input
                type="radio"
                name="deposit"
                checked={(opt === 'Yes') === formData.bookingSettings.requireDeposit}
                onChange={() => updateNested('bookingSettings.requireDeposit', opt === 'Yes')}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      </div>

      {formData.bookingSettings.requireDeposit && (
        <div style={styles.formGroup}>
          <label style={styles.label}>Deposit Amount ($)</label>
          <input
            type="number"
            style={styles.input}
            placeholder="e.g. 50"
            value={formData.bookingSettings.depositAmount}
            onChange={(e) => updateNested('bookingSettings.depositAmount', e.target.value)}
          />
        </div>
      )}

      <div style={styles.formGroup}>
        <label style={styles.label}>Buffer Time Between Appointments (minutes)</label>
        <input
          type="number"
          style={styles.input}
          value={formData.bookingSettings.bufferTime}
          onChange={(e) => updateNested('bookingSettings.bufferTime', parseInt(e.target.value) || 0)}
          min={0}
        />
      </div>
    </div>
  );

  const renderStep5 = () => {
    const integrations = [
      { key: 'payments', icon: '💳', title: 'Payments', desc: 'Stripe, PayPal, Razorpay' },
      { key: 'whatsapp', icon: '📱', title: 'WhatsApp', desc: 'Reminders & notifications' },
      { key: 'email', icon: '📧', title: 'Email', desc: 'Confirmations & campaigns' },
      { key: 'calendar', icon: '📅', title: 'Calendar', desc: 'Google / Outlook sync' },
    ];
    return (
      <div style={styles.stepContent}>
        <h2 style={styles.stepTitle}>Connect your integrations</h2>
        <p style={styles.stepSubtitle}>Optional — connect tools to streamline your workflow.</p>
        <div style={styles.integrationGrid}>
          {integrations.map((intg) => (
            <div key={intg.key} style={styles.integrationCard}>
              <div style={styles.integrationIcon}>{intg.icon}</div>
              <div>
                <h4 style={{ margin: 0, fontSize: 15, color: '#1f2937' }}>{intg.title}</h4>
                <p style={{ margin: '2px 0 8px', fontSize: 13, color: '#6b7280' }}>{intg.desc}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
                <span style={{
                  fontSize: 12,
                  padding: '2px 8px',
                  borderRadius: 12,
                  background: formData.integrations[intg.key] ? '#dcfce7' : '#fef3c7',
                  color: formData.integrations[intg.key] ? '#15803d' : '#92400e',
                }}>
                  {formData.integrations[intg.key] ? 'Connected' : 'Not connected'}
                </span>
                <button
                  style={styles.smallBtn}
                  onClick={() => navigate('/integrations')}
                >
                  {formData.integrations[intg.key] ? 'Manage' : 'Connect'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderStep6 = () => (
    <div style={styles.stepContent}>
      <h2 style={styles.stepTitle}>Add your team</h2>
      <p style={styles.stepSubtitle}>Invite staff or skip — you can do this later.</p>

      {loading ? (
        <div style={styles.loadingState}><div style={styles.spinner} /><p>Loading team...</p></div>
      ) : (
        <>
          {teamMembers.length > 0 && (
            <table style={styles.teamTable}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Role</th>
                </tr>
              </thead>
              <tbody>
                {teamMembers.map((m, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{m.name || m.fullName || '—'}</td>
                    <td style={styles.td}>{m.email}</td>
                    <td style={styles.td}><span style={styles.badge}>{m.role || 'Staff'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div style={{ marginTop: 20, padding: 16, background: '#f9fafb', borderRadius: 8 }}>
            <h4 style={{ margin: '0 0 8px', fontSize: 14, color: '#374151' }}>Invite a team member</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <input
                type="email"
                style={{ ...styles.input, flex: 1, minWidth: 180 }}
                placeholder="colleague@email.com"
                id="invite-email"
              />
              <select style={styles.input} id="invite-role" defaultValue="staff">
                <option value="admin">Admin</option>
                <option value="manager">Manager</option>
                <option value="staff">Staff</option>
              </select>
              <button
                style={styles.secondaryBtn}
                onClick={() => {
                  const email = document.getElementById('invite-email').value;
                  const role = document.getElementById('invite-role').value;
                  if (!email) return;
                  setFormData((prev) => ({ ...prev, teamMembers: [...prev.teamMembers, { email, role }] }));
                  document.getElementById('invite-email').value = '';
                }}
              >
                Invite
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  const renderStep7 = () => (
    <div style={styles.stepContent}>
      <div style={styles.celebration}>🎉</div>
      <h2 style={styles.stepTitle}>You're all set!</h2>
      <p style={styles.stepSubtitle}>Your business is ready to go.</p>

      <div style={styles.summaryCard}>
        <div style={styles.summaryRow}><span style={styles.summaryLabel}>Business</span><span style={styles.summaryValue}>{formData.businessName}</span></div>
        <div style={styles.summaryRow}><span style={styles.summaryLabel}>Industry</span><span style={styles.summaryValue}>{industryName()}</span></div>
        <div style={styles.summaryRow}><span style={styles.summaryLabel}>Pages created</span><span style={styles.summaryValue}>{formData.selectedTemplate ? (formData.pagesCreated || 1) : '0'}</span></div>
        <div style={styles.summaryRow}><span style={styles.summaryLabel}>Team members</span><span style={styles.summaryValue}>{teamMembers.length + formData.teamMembers.length}</span></div>
      </div>

      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <button style={{ ...styles.primaryBtn, flex: 1 }} onClick={() => { finishOnboarding(); navigate('/dashboard'); }} disabled={loading}>
          {loading ? 'Saving...' : 'Go to Dashboard'}
        </button>
        <button style={{ ...styles.secondaryBtn, flex: 1 }} onClick={() => navigate('/pages')} disabled={loading}>
          View Your Page
        </button>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1: return renderStep1();
      case 2: return renderStep2();
      case 3: return renderStep3();
      case 4: return renderStep4();
      case 5: return renderStep5();
      case 6: return renderStep6();
      case 7: return renderStep7();
      default: return null;
    }
  };

  const canGoBack = currentStep > 1;
  const isLast = currentStep === 7;

  return (
    <div style={styles.page}>
      <div style={styles.bgOrb1} />
      <div style={styles.bgOrb2} />

      <div style={styles.topBar}>
        <span style={styles.brand}>BookMe</span>
        <button style={styles.smallTextBtn} onClick={() => { localStorage.removeItem('bookme_onboarding'); navigate('/login'); }}>
          Not you? Sign in →
        </button>
      </div>

      <div style={styles.card}>
        <ProgressBar />
        <div style={styles.divider} />

        {renderCurrentStep()}

        <IndustryBadge />

        <div style={styles.footer}>
          {canGoBack && !isLast && (
            <button style={styles.textBtn} onClick={goPrev}>← Back</button>
          )}
          <div />
          {!isLast && currentStep !== 3 && currentStep !== 6 && (
            <button style={styles.textBtn} onClick={skipStep}>Skip →</button>
          )}
          {!isLast && currentStep !== 3 && currentStep !== 6 && (
            <button style={styles.primaryBtn} onClick={goNext} disabled={loading}>
              Continue →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Styles ─────────────────────────────────────────────────────
const styles = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    position: 'relative',
    overflow: 'hidden',
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
  },
  bgOrb1: {
    position: 'absolute',
    top: '-20%',
    right: '-10%',
    width: 500,
    height: 500,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(79,70,229,0.25) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  bgOrb2: {
    position: 'absolute',
    bottom: '-15%',
    left: '-8%',
    width: 400,
    height: 400,
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(34,197,94,0.2) 0%, transparent 70%)',
    pointerEvents: 'none',
  },
  topBar: {
    position: 'absolute',
    top: 20,
    right: 28,
    display: 'flex',
    alignItems: 'center',
    gap: 20,
    zIndex: 2,
  },
  brand: { fontSize: 22, fontWeight: 700, color: '#fff', letterSpacing: '-0.5px' },
  smallTextBtn: {
    background: 'transparent',
    border: '1px solid rgba(255,255,255,0.3)',
    color: 'rgba(255,255,255,0.8)',
    padding: '6px 14px',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 13,
  },
  card: {
    background: '#ffffff',
    borderRadius: 20,
    boxShadow: '0 25px 60px rgba(0,0,0,0.3)',
    width: '100%',
    maxWidth: 780,
    padding: '36px 40px 28px',
    position: 'relative',
    zIndex: 1,
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  progressContainer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
    flexWrap: 'wrap',
  },
  connector: {
    width: 32,
    height: 3,
    borderRadius: 2,
    margin: '0 4px',
    flexShrink: 0,
    marginBottom: 24,
  },
  stepIndicatorWrapper: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
  },
  stepDot: {
    width: 34,
    height: 34,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    fontWeight: 600,
    transition: 'all 0.3s',
    flexShrink: 0,
  },
  stepLabel: {
    fontSize: 11,
    whiteSpace: 'nowrap',
    textAlign: 'center',
    transition: 'color 0.3s',
  },
  divider: { height: 1, background: '#f3f4f6', margin: '20px 0' },
  stepContent: { animation: 'fadeIn 0.3s ease', minHeight: 280 },
  stepTitle: { fontSize: 22, fontWeight: 700, color: '#111827', margin: '0 0 4px' },
  stepSubtitle: { fontSize: 14, color: '#6b7280', margin: '0 0 20px' },
  formGroup: { marginBottom: 16 },
  label: { display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 6 },
  input: {
    width: '100%',
    padding: '10px 14px',
    border: '1px solid #e5e7eb',
    borderRadius: 8,
    fontSize: 15,
    color: '#1f2937',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  },
  textarea: { resize: 'vertical', minHeight: 80 },
  error: { color: '#ef4444', fontSize: 12, marginTop: 4, display: 'block' },
  chipRow: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  chip: {
    padding: '6px 14px',
    borderRadius: 20,
    border: 'none',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 500,
    transition: 'all 0.2s',
  },
  radioRow: { display: 'flex', gap: 16 },
  radioLabel: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: '#374151', cursor: 'pointer' },
  templateGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
    gap: 16,
  },
  templateCard: {
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: 16,
    display: 'flex',
    flexDirection: 'column',
    transition: 'box-shadow 0.2s, transform 0.2s',
    cursor: 'pointer',
  },
  templateThumb: {
    background: '#f9fafb',
    borderRadius: 8,
    height: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  templateThumbIcon: { fontSize: 32 },
  templateName: { fontSize: 15, fontWeight: 600, color: '#1f2937', margin: '0 0 4px' },
  templateDesc: { fontSize: 13, color: '#6b7280', margin: '0 0 8px', lineHeight: 1.4 },
  templateTags: { display: 'flex', gap: 4, flexWrap: 'wrap' },
  tag: { fontSize: 11, padding: '2px 8px', background: '#eef2ff', color: '#4f46e5', borderRadius: 10 },
  skipRow: { textAlign: 'center', marginTop: 16 },
  integrationGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 },
  integrationCard: {
    display: 'flex',
    flexDirection: 'column',
    padding: 16,
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    gap: 4,
  },
  integrationIcon: { fontSize: 28 },
  smallBtn: {
    padding: '5px 12px',
    borderRadius: 6,
    border: 'none',
    background: '#4f46e5',
    color: '#fff',
    fontSize: 13,
    cursor: 'pointer',
  },
  teamTable: { width: '100%', borderCollapse: 'collapse' },
  th: { textAlign: 'left', padding: '8px 10px', fontSize: 12, color: '#6b7280', borderBottom: '1px solid #e5e7eb', textTransform: 'uppercase', letterSpacing: '0.5px' },
  td: { padding: '10px', fontSize: 14, color: '#1f2937', borderBottom: '1px solid #f3f4f6' },
  badge: { display: 'inline-block', padding: '2px 8px', background: '#eef2ff', color: '#4f46e5', borderRadius: 10, fontSize: 12, fontWeight: 500 },
  celebration: {
    fontSize: 64,
    textAlign: 'center',
    animation: 'bounce 0.6s ease',
  },
  summaryCard: {
    background: '#f9fafb',
    borderRadius: 12,
    padding: 20,
    marginTop: 12,
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: '8px 0',
    borderBottom: '1px solid #e5e7eb',
  },
  summaryLabel: { fontSize: 14, color: '#6b7280' },
  summaryValue: { fontSize: 14, fontWeight: 600, color: '#1f2937' },
  footer: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 28,
    paddingTop: 16,
    borderTop: '1px solid #f3f4f6',
  },
  primaryBtn: {
    padding: '10px 24px',
    background: '#4f46e5',
    color: '#fff',
    border: 'none',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background 0.2s',
  },
  secondaryBtn: {
    padding: '10px 24px',
    background: '#f3f4f6',
    color: '#374151',
    border: 'none',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 500,
    cursor: 'pointer',
  },
  textBtn: {
    background: 'transparent',
    border: 'none',
    color: '#6b7280',
    fontSize: 14,
    cursor: 'pointer',
    padding: '6px 4px',
  },
  industryBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    marginTop: 16,
    padding: '4px 12px',
    background: '#eef2ff',
    borderRadius: 20,
    fontSize: 13,
    color: '#4f46e5',
  },
  industryBadgeLabel: { fontWeight: 500 },
  industryBadgeValue: { fontWeight: 600 },
  loadingState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 12,
    padding: 40,
    color: '#6b7280',
  },
  spinner: {
    width: 32,
    height: 32,
    border: '3px solid #e5e7eb',
    borderTopColor: '#4f46e5',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
  emptyState: { textAlign: 'center', padding: 40, color: '#9ca3af' },
};

// Inline keyframes via a style tag if a style element doesn't already exist
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes fadeIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
  @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-16px); } }
  @keyframes spin { to { transform: rotate(360deg); } }
`;
if (typeof document !== 'undefined' && !document.getElementById('onboarding-wizard-styles')) {
  styleSheet.id = 'onboarding-wizard-styles';
  document.head.appendChild(styleSheet);
}
