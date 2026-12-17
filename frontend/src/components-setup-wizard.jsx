import { useState, useEffect, useCallback } from 'react';

const STEPS = [
  { key: 'welcome', title: 'Welcome', icon: '👋', desc: 'Get started in under 5 minutes' },
  { key: 'business', title: 'Your Business', icon: '🏢', desc: 'Tell us about your business' },
  { key: 'industry', title: 'Industry', icon: '🏭', desc: 'Select your industry for auto-setup' },
  { key: 'appearance', title: 'Branding', icon: '🎨', desc: 'Colors, logo, and style' },
  { key: 'channels', title: 'Channels', icon: '📡', desc: 'Connect your communication channels' },
  { key: 'payment', title: 'Payments', icon: '💳', desc: 'Set up payment gateway' },
  { key: 'launch', title: 'Launch', icon: '🚀', desc: 'You are ready to go live' },
];

const INDUSTRIES = [
  { key: 'healthcare_pharma', name: 'Healthcare / Pharma', icon: '🏥' },
  { key: 'real_estate', name: 'Real Estate', icon: '🏠' },
  { key: 'ecommerce_retail', name: 'E-Commerce / Retail', icon: '🛍️' },
  { key: 'education_edtech', name: 'Education / EdTech', icon: '🎓' },
  { key: 'hospitality_hotels', name: 'Hospitality / Hotels', icon: '🏨' },
  { key: 'automotive', name: 'Automotive', icon: '🚗' },
  { key: 'food_beverage', name: 'Food & Beverage', icon: '🍕' },
  { key: 'banking_fintech', name: 'Banking / FinTech', icon: '🏦' },
  { key: 'insurance', name: 'Insurance', icon: '🛡️' },
  { key: 'ngo_social', name: 'NGO / Social', icon: '💝' },
  { key: 'beauty_wellness', name: 'Beauty / Wellness', icon: '💄' },
  { key: 'fitness_sports', name: 'Fitness / Sports', icon: '💪' },
  { key: 'legal_services', name: 'Legal Services', icon: '⚖️' },
  { key: 'consulting', name: 'Consulting', icon: '💼' },
  { key: 'education_coaching', name: 'Coaching / Training', icon: '📚' },
  { key: 'travel_tourism', name: 'Travel / Tourism', icon: '✈️' },
];

const PAYMENT_GATEWAYS = [
  { key: 'razorpay', name: 'Razorpay', icon: '💳', countries: ['IN'] },
  { key: 'stripe', name: 'Stripe', icon: '💳', countries: ['US', 'UK', 'EU', 'IN', 'CA', 'AU'] },
  { key: 'payu', name: 'PayU', icon: '💳', countries: ['IN', 'PL', 'BR', 'MX'] },
  { key: 'cashfree', name: 'Cashfree', icon: '💰', countries: ['IN'] },
  { key: 'paypal', name: 'PayPal', icon: '🌐', countries: ['ALL'] },
];

export default function SetupWizard({ onComplete }) {
  const [step, setStep] = useState(0);
  const [config, setConfig] = useState({
    businessName: '',
    email: '',
    phone: '',
    address: '',
    industry: '',
    primaryColor: '#3b82f6',
    logoUrl: '',
    channels: [],
    paymentGateways: [],
  });

  const update = (key, val) => setConfig(prev => ({ ...prev, [key]: val }));
  const toggleChannel = (ch) => setConfig(prev => ({ ...prev, channels: prev.channels.includes(ch) ? prev.channels.filter(c => c !== ch) : [...prev.channels, ch] }));
  const togglePayment = (gw) => setConfig(prev => ({ ...prev, paymentGateways: prev.paymentGateways.includes(gw) ? prev.paymentGateways.filter(g => g !== gw) : [...prev.paymentGateways, gw] }));

  const saveConfig = useCallback(async () => {
    try {
      await fetch('/api/setup/wizard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config) });
    } catch (e) { /* backend may not have this endpoint yet */ }
  }, [config]);

  const finishSetup = async () => {
    await saveConfig();
    onComplete?.(config);
  };

  const current = STEPS[step];
  const progress = ((step + 1) / STEPS.length) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🚀</div>
          <h1 className="text-3xl font-bold text-gray-900">BookMe Platform</h1>
          <p className="text-gray-500 mt-1">Setup Wizard — Let's get you up and running</p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            {STEPS.map((s, i) => (
              <div key={s.key} className="flex flex-col items-center flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${i <= step ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-gray-200 text-gray-400'}`}>{s.icon}</div>
                <span className={`text-xs mt-1 hidden sm:block ${i <= step ? 'text-blue-600 font-medium' : 'text-gray-400'}`}>{s.title}</span>
              </div>
            ))}
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-500 rounded-full" style={{ width: progress + '%' }} />
          </div>
        </div>

        {/* Step Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          {step === 0 && (
            <div className="text-center py-6">
              <div className="text-6xl mb-4">👋</div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome to BookMe!</h2>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">This wizard will help you set up your complete business platform in just a few minutes. No technical knowledge needed.</p>
              <div className="grid grid-cols-3 gap-4 mb-8">
                {[
                  { icon: '📱', title: 'Social Media', desc: 'Post to 8 platforms' },
                  { icon: '📅', title: 'Bookings', desc: 'Online scheduling' },
                  { icon: '🛒', title: 'E-Commerce', desc: 'Sell online' },
                  { icon: '🎯', title: 'CRM', desc: 'Customer management' },
                  { icon: '📢', title: 'Marketing', desc: 'Email, SMS, WhatsApp' },
                  { icon: '📊', title: 'Analytics', desc: 'Full insights' },
                ].map((f, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-3"><div className="text-2xl mb-1">{f.icon}</div><div className="text-sm font-medium">{f.title}</div><div className="text-xs text-gray-400">{f.desc}</div></div>
                ))}
              </div>
              <button onClick={() => setStep(1)} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-blue-700 transition text-lg">Let's Get Started →</button>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="text-2xl font-bold mb-1">Your Business</h2>
              <p className="text-gray-500 mb-6">Tell us about your business so we can personalize everything.</p>
              <div className="space-y-4">
                <div><label className="block text-sm font-medium mb-1">Business Name *</label><input value={config.businessName} onChange={e => update('businessName', e.target.value)} className="w-full border rounded-xl px-4 py-3" placeholder="e.g., Sunrise Dental Clinic" /></div>
                <div><label className="block text-sm font-medium mb-1">Your Email *</label><input type="email" value={config.email} onChange={e => update('email', e.target.value)} className="w-full border rounded-xl px-4 py-3" placeholder="you@yourbusiness.com" /></div>
                <div><label className="block text-sm font-medium mb-1">Phone Number</label><input value={config.phone} onChange={e => update('phone', e.target.value)} className="w-full border rounded-xl px-4 py-3" placeholder="+91 98765 43210" /></div>
                <div><label className="block text-sm font-medium mb-1">Address</label><input value={config.address} onChange={e => update('address', e.target.value)} className="w-full border rounded-xl px-4 py-3" placeholder="123 Main St, City" /></div>
              </div>
              <div className="flex justify-end mt-6">
                <button onClick={() => setStep(2)} className="bg-blue-600 text-white px-6 py-2 rounded-xl">Continue →</button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-2xl font-bold mb-1">Select Your Industry</h2>
              <p className="text-gray-500 mb-6">We'll auto-configure forms, booking types, and templates for your industry.</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {INDUSTRIES.map(ind => (
                  <button key={ind.key} onClick={() => update('industry', ind.key)} className={`p-4 rounded-xl border-2 transition text-left ${config.industry === ind.key ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <div className="text-2xl mb-1">{ind.icon}</div>
                    <div className="text-sm font-medium">{ind.name}</div>
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-6">
                <button onClick={() => setStep(1)} className="text-gray-500 px-6 py-2">← Back</button>
                <button onClick={() => setStep(3)} disabled={!config.industry} className="bg-blue-600 text-white px-6 py-2 rounded-xl disabled:opacity-50">Continue →</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-2xl font-bold mb-1">Branding & Appearance</h2>
              <p className="text-gray-500 mb-6">Customize how your platform looks to customers.</p>
              <div className="space-y-4">
                <div><label className="block text-sm font-medium mb-1">Primary Brand Color</label>
                  <div className="flex gap-3 items-center">
                    <input type="color" value={config.primaryColor} onChange={e => update('primaryColor', e.target.value)} className="h-12 w-16 rounded-lg cursor-pointer border-0" />
                    <span className="text-sm text-gray-500">{config.primaryColor}</span>
                    <div className="flex gap-2 ml-4">
                      {['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'].map(c => (
                        <button key={c} onClick={() => update('primaryColor', c)} className={`w-8 h-8 rounded-full border-2 ${config.primaryColor === c ? 'border-gray-900 scale-110' : 'border-transparent'}`} style={{ background: c }} />
                      ))}
                    </div>
                  </div>
                </div>
                <div><label className="block text-sm font-medium mb-1">Logo URL (optional)</label><input value={config.logoUrl} onChange={e => update('logoUrl', e.target.value)} className="w-full border rounded-xl px-4 py-3" placeholder="https://yourlogo.com/logo.png" /></div>
              </div>
              <div className="flex justify-between mt-6">
                <button onClick={() => setStep(2)} className="text-gray-500 px-6 py-2">← Back</button>
                <button onClick={() => setStep(4)} className="bg-blue-600 text-white px-6 py-2 rounded-xl">Continue →</button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h2 className="text-2xl font-bold mb-1">Connect Channels</h2>
              <p className="text-gray-500 mb-6">Select the channels you want to use. You can add more later.</p>
              <div className="space-y-3">
                {[
                  { key: 'email', name: 'Email', desc: 'Newsletters, transactional, automation', icon: '📧' },
                  { key: 'sms', name: 'SMS', desc: 'Bulk messages, reminders, alerts', icon: '📱' },
                  { key: 'whatsapp', name: 'WhatsApp', desc: 'Business API, broadcasts, chatbots', icon: '💬' },
                  { key: 'push', name: 'Push Notifications', desc: 'Web and mobile push', icon: '🔔' },
                  { key: 'social', name: 'Social Media', desc: 'Facebook, Instagram, LinkedIn, YouTube, Twitter, Pinterest, TikTok', icon: '📱' },
                  { key: 'chat', name: 'Live Chat', desc: 'In-app chat widget for your website', icon: '💭' },
                ].map(ch => (
                  <label key={ch.key} className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition ${config.channels.includes(ch.key) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <input type="checkbox" checked={config.channels.includes(ch.key)} onChange={() => toggleChannel(ch.key)} className="w-5 h-5 text-blue-600 rounded" />
                    <div className="text-2xl">{ch.icon}</div>
                    <div><div className="font-medium">{ch.name}</div><div className="text-xs text-gray-500">{ch.desc}</div></div>
                  </label>
                ))}
              </div>
              <div className="flex justify-between mt-6">
                <button onClick={() => setStep(3)} className="text-gray-500 px-6 py-2">← Back</button>
                <button onClick={() => setStep(5)} className="bg-blue-600 text-white px-6 py-2 rounded-xl">Continue →</button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h2 className="text-2xl font-bold mb-1">Payment Gateway</h2>
              <p className="text-gray-500 mb-6">Choose your payment provider. You can add more later in Settings.</p>
              <div className="grid grid-cols-2 gap-3">
                {PAYMENT_GATEWAYS.map(gw => (
                  <button key={gw.key} onClick={() => togglePayment(gw.key)} className={`p-4 rounded-xl border-2 transition text-left ${config.paymentGateways.includes(gw.key) ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                    <div className="text-xl mb-1">{gw.icon}</div>
                    <div className="font-medium text-sm">{gw.name}</div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-3">You'll enter API keys in Settings after setup.</p>
              <div className="flex justify-between mt-6">
                <button onClick={() => setStep(4)} className="text-gray-500 px-6 py-2">← Back</button>
                <button onClick={() => setStep(6)} className="bg-blue-600 text-white px-6 py-2 rounded-xl">Continue →</button>
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="text-center py-6">
              <div className="text-6xl mb-4">🎉</div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">You're All Set!</h2>
              <p className="text-gray-500 mb-6 max-w-md mx-auto">Your platform is configured and ready. Here's what happens next:</p>
              <div className="text-left bg-gray-50 rounded-xl p-6 mb-6 space-y-3">
                {[
                  { num: '1', text: 'Create your first landing page — choose from industry templates' },
                  { num: '2', text: 'Connect your social media accounts for scheduling' },
                  { num: '3', text: 'Share your booking link with customers' },
                  { num: '4', text: 'Watch analytics grow in real-time' },
                ].map((s, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs font-bold shrink-0">{s.num}</div>
                    <p className="text-sm text-gray-700">{s.text}</p>
                  </div>
                ))}
              </div>
              <div className="p-4 bg-yellow-50 rounded-xl text-left mb-6">
                <p className="text-sm text-yellow-800">🔑 Your admin password was shown in the console on first start. Save it securely. You can change it in Settings.</p>
              </div>
              <button onClick={finishSetup} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-blue-700 transition text-lg">🚀 Launch Dashboard</button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center text-xs text-gray-400">
          BookMe Landing Platform · Need help? Check SETUP.md or DEPLOY.md
        </div>
      </div>
    </div>
  );
}
