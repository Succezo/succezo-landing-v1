/**
 * Premium Landing Page Sections — 3D, Motion Graphics, Professional
 * 12 stunning components: Hero, Features, Stats, Testimonials, Pricing, Gallery, Team, CTA, Video, FAQ, Contact, Footer
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card3D, Card3DGlass, Card3DShine, Button3D, Button3DRipple, Button3DNeon,
  MotionWrapper, StaggerContainer, GradientText, GlowText, ShimmerText,
  TypewriterText, AnimatedCounter, ScrollReveal, GradientOrb, BlobBackground,
  DotPattern, GridPattern, BadgePremium, SectionDivider, BackToTop3D
} from './theme-engine.jsx';

export {
  PremiumHero, PremiumFeatures, PremiumStats, PremiumTestimonials,
  PremiumPricing, PremiumGallery, PremiumTeam, PremiumCTA,
  PremiumVideo, PremiumFAQ, PremiumContact, PremiumFooter
};

// ── Premium Hero ───────────────────────────────────────────

function PremiumHero({ data }) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const canvasRef = useRef(null);

  const handleMove = useCallback((e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: (e.clientX - rect.left) / rect.width - 0.5, y: (e.clientY - rect.top) / rect.height - 0.5 });
  }, []);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const w = canvas.width = window.innerWidth;
    const h = canvas.height = canvas.offsetHeight;
    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
      size: Math.random() * 2 + 1,
    }));

    let frame;
    const animate = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--primary') || '#6366f1';
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      });
      ctx.strokeStyle = 'rgba(99,102,241,0.06)';
      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < 120) {
            ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y); ctx.stroke();
          }
        }
      }
      frame = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden" onMouseMove={handleMove}>
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
      <BlobBackground />
      <GridPattern />

      {/* 3D Floating shapes */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-20 right-20 w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--primary)]/30 to-[var(--secondary)]/30 shadow-2xl float"
          style={{ transform: `rotate3d(${mousePos.y}, ${mousePos.x}, 0, 25deg)`, animationDelay: '0s' }} />
        <div className="absolute bottom-40 left-20 w-32 h-32 rounded-full bg-gradient-to-br from-[var(--accent)]/30 to-[var(--primary)]/30 shadow-2xl float"
          style={{ transform: `rotate3d(${mousePos.y}, ${mousePos.x}, 0, -25deg)`, animationDelay: '2s' }} />
        <div className="absolute top-1/2 right-40 w-16 h-16 rounded-xl bg-gradient-to-br from-[var(--secondary)]/40 to-[var(--accent)]/40 shadow-xl float"
          style={{ transform: `rotate3d(${mousePos.y}, ${mousePos.x}, 0, 15deg)`, animationDelay: '4s' }} />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 text-center">
        <MotionWrapper animation="fadeInDown" delay={0}>
          <BadgePremium className="mb-6">✨ Welcome to the Future</BadgePremium>
        </MotionWrapper>

        <MotionWrapper animation="fadeInUp" delay={0.2}>
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
            <GradientText>{data?.headline || 'Transform Your Business Today'}</GradientText>
          </h1>
        </MotionWrapper>

        <MotionWrapper animation="fadeInUp" delay={0.4}>
          <p className="text-xl md:text-2xl text-[var(--muted)] mb-10 max-w-3xl mx-auto leading-relaxed">
            <TypewriterText text={data?.subheadline || 'Build premium landing pages with stunning 3D animations, automated communications, and intelligent scheduling — all in one platform.'} />
          </p>
        </MotionWrapper>

        <MotionWrapper animation="fadeInUp" delay={0.6}>
          <div className="flex flex-wrap gap-4 justify-center mb-12">
            <Button3DRipple className="px-8 py-4 text-lg">{data?.cta || 'Get Started Free'}</Button3DRipple>
            <Button3DNeon className="px-8 py-4 text-lg">Watch Demo →</Button3DNeon>
          </div>
        </MotionWrapper>

        <MotionWrapper animation="fadeInUp" delay={0.8}>
          <div className="flex flex-wrap items-center justify-center gap-8 text-sm text-[var(--muted)]">
            <span>✓ No credit card</span>
            <span>✓ 14-day trial</span>
            <span>✓ Cancel anytime</span>
          </div>
        </MotionWrapper>

        {/* Trust badges */}
        <MotionWrapper animation="fadeInUp" delay={1}>
          <div className="mt-16 opacity-60">
            <p className="text-sm uppercase tracking-wider mb-4">Trusted by 500+ teams</p>
            <div className="flex flex-wrap justify-center gap-8">
              {['Google','Microsoft','Stripe','Shopify','Notion'].map(brand => (
                <span key={brand} className="text-2xl font-bold text-[var(--muted)]">{brand}</span>
              ))}
            </div>
          </div>
        </MotionWrapper>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 rounded-full border-2 border-[var(--muted)] flex items-start justify-center p-2">
          <div className="w-1.5 h-2 bg-[var(--primary)] rounded-full animate-pulse" />
        </div>
      </div>
    </section>
  );
}

// ── Premium Features ───────────────────────────────────────

function PremiumFeatures({ data }) {
  const items = data?.items || [];
  const defaultItems = [
    { icon: '✨', title: 'Premium Design', description: 'Stunning 3D animations, glass morphism, and professional motion graphics out of the box.' },
    { icon: '⚡', title: 'Lightning Fast', description: 'Optimized performance with edge caching, lazy loading, and minimal bundle sizes.' },
    { icon: '🔒', title: 'Enterprise Security', description: 'WAF, encryption, GDPR compliance, and SOC2 ready infrastructure.' },
    { icon: '🤖', title: 'AI Powered', description: 'Smart auto-replies, predictions, lead scoring, and content generation.' },
    { icon: '📱', title: 'Mobile First', description: 'Progressive Web App, offline support, and native app APIs.' },
    { icon: '🌍', title: 'Global Ready', description: 'Multi-language, RTL support, timezone aware, currency smart.' },
  ];

  return (
    <section className="relative py-24 px-6">
      <DotPattern />
      <div className="max-w-6xl mx-auto relative">
        <ScrollReveal className="text-center mb-16">
          <BadgePremium className="mb-4">Features</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>Everything you need to succeed</GradientText>
          </h2>
          <p className="text-xl text-[var(--muted)] max-w-2xl mx-auto">Powerful features wrapped in beautiful design.</p>
        </ScrollReveal>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" stagger={100}>
          {(items.length ? items : defaultItems).map((f, i) => (
            <Card3DGlass key={i} className="group cursor-pointer">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[var(--primary)]/20 to-[var(--secondary)]/20 flex items-center justify-center text-2xl mb-4 transition-all duration-300 group-hover:scale-110 group-hover:rotate-12 group-hover:shadow-lg group-hover:shadow-[var(--primary)]/30">
                {f.icon}
              </div>
              <h3 className="text-xl font-bold mb-2 text-[var(--text)]">{f.title}</h3>
              <p className="text-[var(--muted)] leading-relaxed">{f.description}</p>
            </Card3DGlass>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

// ── Premium Stats ──────────────────────────────────────────

function PremiumStats({ data }) {
  const items = data?.items || [
    { value: 500, label: 'Active Users', icon: '👥' },
    { value: 99, label: 'Uptime %', icon: '⚡', suffix: '%' },
    { value: 50000, label: 'Bookings Made', icon: '📅' },
    { value: 99, label: 'Customer Satisfaction', icon: '⭐', suffix: '%' },
  ];
  return (
    <section className="relative py-20 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--primary)]/10 via-transparent to-[var(--accent)]/10" />
      <div className="max-w-6xl mx-auto px-6 relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {items.map((s, i) => (
            <ScrollReveal key={i} delay={i * 100}>
              <Card3D className="text-center !p-6">
                <div className="text-4xl mb-3">{s.icon}</div>
                <div className="text-4xl md:text-5xl font-bold mb-2">
                  <GradientText>
                    <AnimatedCounter target={s.value} duration={2000} suffix={s.suffix || ''} />
                  </GradientText>
                </div>
                <div className="text-sm text-[var(--muted)] uppercase tracking-wider">{s.label}</div>
              </Card3D>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Premium Testimonials ───────────────────────────────────

function PremiumTestimonials({ data }) {
  const [active, setActive] = useState(0);
  const items = data?.items || [
    { quote: 'This platform transformed how we manage bookings.', author: 'Sarah Chen', role: 'CEO, TechCorp', rating: 5 },
    { quote: 'The AI features save us hours every week.', author: 'Marcus Johnson', role: 'Marketing Director, Flow.io', rating: 5 },
    { quote: 'Most elegant and powerful tool I\'ve used.', author: 'Anna Kowalski', role: 'Founder, Design Co', rating: 5 },
  ];

  useEffect(() => {
    const timer = setInterval(() => setActive(a => (a + 1) % items.length), 5000);
    return () => clearInterval(timer);
  }, [items.length]);

  return (
    <section className="relative py-24 px-6 overflow-hidden">
      <BlobBackground />
      <div className="max-w-4xl mx-auto text-center relative">
        <ScrollReveal className="mb-12">
          <BadgePremium className="mb-4">Testimonials</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>Loved by thousands</GradientText>
          </h2>
        </ScrollReveal>

        <div className="relative h-64">
          {items.map((t, i) => (
            <Card3DGlass key={i}
              className={`absolute inset-0 transition-all duration-700 ${i === active ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
              <div className="text-6xl text-[var(--primary)]/20 absolute top-4 left-6">"</div>
              <blockquote className="text-xl md:text-2xl italic mb-6 text-[var(--text)] leading-relaxed">
                "{t.quote}"
              </blockquote>
              <div className="flex items-center justify-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] flex items-center justify-center text-white font-bold">
                  {t.author.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="text-left">
                  <p className="font-semibold">{t.author}</p>
                  <p className="text-sm text-[var(--muted)]">{t.role}</p>
                </div>
              </div>
              <div className="flex justify-center gap-1 mt-4">
                {Array.from({length: t.rating || 5}).map((_, j) => <span key={j} className="text-yellow-400">★</span>)}
              </div>
            </Card3DGlass>
          ))}
        </div>

        <div className="flex gap-2 justify-center mt-8">
          {items.map((_, i) => (
            <button key={i} onClick={() => setActive(i)}
              className={`transition-all rounded-full ${i === active ? 'w-8 h-2 bg-[var(--primary)]' : 'w-2 h-2 bg-[var(--muted)]/30'}`} />
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Premium Pricing ────────────────────────────────────────

function PremiumPricing({ data }) {
  const [isAnnual, setIsAnnual] = useState(false);
  const plans = data?.plans || [
    { name: 'Starter', price: 29, period: 'mo', description: 'Perfect for individuals', features: ['5 Pages', '10K visitors/mo', 'Email support', 'Basic analytics'] },
    { name: 'Pro', price: 99, highlighted: true, period: 'mo', description: 'For growing businesses', features: ['Unlimited pages', '100K visitors/mo', 'Priority support', 'Advanced analytics', 'AI features', 'Custom domain'] },
    { name: 'Enterprise', price: 299, period: 'mo', description: 'For large teams', features: ['Everything in Pro', 'Unlimited visitors', 'Dedicated support', 'White label', 'SLA', 'On-premise option'] },
  ];

  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <ScrollReveal className="text-center mb-12">
          <BadgePremium className="mb-4">Pricing</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>Simple, transparent pricing</GradientText>
          </h2>
          <p className="text-xl text-[var(--muted)] mb-8">No hidden fees, no surprises.</p>

          <div className="inline-flex items-center gap-4 p-1.5 rounded-full glass">
            <button onClick={() => setIsAnnual(false)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${!isAnnual ? 'bg-[var(--primary)] text-white' : 'text-[var(--muted)]'}`}>
              Monthly
            </button>
            <button onClick={() => setIsAnnual(true)}
              className={`px-6 py-2 rounded-full text-sm font-medium transition-all ${isAnnual ? 'bg-[var(--primary)] text-white' : 'text-[var(--muted)]'}`}>
              Annual <span className="ml-1 text-xs">Save 20%</span>
            </button>
          </div>
        </ScrollReveal>

        <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6" stagger={150}>
          {plans.map((p, i) => (
            <Card3DShine key={i} className={`relative !p-8 ${p.highlighted ? 'md:scale-105 border-2 border-[var(--primary)] shadow-2xl shadow-[var(--primary)]/20' : ''}`}>
              {p.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[var(--primary)] to-[var(--accent)] text-white text-xs px-4 py-1 rounded-full font-bold shadow-lg">
                  MOST POPULAR
                </div>
              )}
              <h3 className="text-2xl font-bold mb-2">{p.name}</h3>
              <p className="text-[var(--muted)] text-sm mb-6">{p.description}</p>
              <div className="mb-6">
                <span className="text-5xl font-bold">
                  <AnimatedCounter target={isAnnual ? Math.round(p.price * 0.8) : p.price} />
                </span>
                <span className="text-[var(--muted)]">/{p.period}</span>
              </div>
              <ul className="space-y-3 mb-8">
                {(p.features || []).map((f, j) => (
                  <li key={j} className="flex items-start gap-2 text-sm">
                    <span className="text-green-400 font-bold">✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button3D variant={p.highlighted ? 'primary' : 'secondary'} className="w-full justify-center">
                Get Started
              </Button3D>
            </Card3DShine>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

// ── Premium Gallery ────────────────────────────────────────

function PremiumGallery({ data }) {
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const items = data?.items || [
    { url: 'https://picsum.photos/600/400?random=1', title: 'Modern Workspace', category: 'design' },
    { url: 'https://picsum.photos/600/500?random=2', title: 'Team Meeting', category: 'team' },
    { url: 'https://picsum.photos/600/600?random=3', title: 'Product Launch', category: 'product' },
    { url: 'https://picsum.photos/600/400?random=4', title: 'Creative Design', category: 'design' },
    { url: 'https://picsum.photos/600/500?random=5', title: 'Conference', category: 'event' },
    { url: 'https://picsum.photos/600/400?random=6', title: 'Innovation Lab', category: 'product' },
  ];

  const filtered = filter === 'all' ? items : items.filter(i => i.category === filter);
  const categories = ['all', ...new Set(items.map(i => i.category))];

  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <ScrollReveal className="text-center mb-12">
          <BadgePremium className="mb-4">Gallery</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>Featured Work</GradientText>
          </h2>
        </ScrollReveal>

        <div className="flex gap-2 justify-center mb-8 flex-wrap">
          {categories.map(c => (
            <button key={c} onClick={() => setFilter(c)}
              className={`px-4 py-2 rounded-full text-sm capitalize transition-all ${filter === c ? 'bg-[var(--primary)] text-white shadow-lg shadow-[var(--primary)]/30' : 'glass hover:bg-white/5'}`}>
              {c}
            </button>
          ))}
        </div>

        <StaggerContainer className="grid grid-cols-2 md:grid-cols-3 gap-4" stagger={80}>
          {filtered.map((img, i) => (
            <div key={i} onClick={() => setSelected(img)}
              className="group relative aspect-square rounded-2xl overflow-hidden cursor-pointer bg-[var(--surface)]">
              <img src={img.url} alt={img.title} loading="lazy"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                <p className="text-white font-semibold">{img.title}</p>
              </div>
            </div>
          ))}
        </StaggerContainer>

        {selected && (
          <div onClick={() => setSelected(null)}
            className="fixed inset-0 bg-black/90 backdrop-blur-md z-50 flex items-center justify-center p-6 cursor-zoom-out animate-fadeIn">
            <img src={selected.url} alt={selected.title} className="max-w-full max-h-full rounded-2xl shadow-2xl" />
          </div>
        )}
      </div>
    </section>
  );
}

// ── Premium Team ───────────────────────────────────────────

function PremiumTeam({ data }) {
  const team = data?.members || [
    { name: 'Alex Chen', role: 'CEO', avatar: 'https://i.pravatar.cc/200?img=1', bio: 'Passionate about building beautiful products.' },
    { name: 'Sarah Lee', role: 'CTO', avatar: 'https://i.pravatar.cc/200?img=2', bio: 'Tech wizard with 15+ years experience.' },
    { name: 'Marcus Johnson', role: 'Design Lead', avatar: 'https://i.pravatar.cc/200?img=3', bio: 'Crafts interfaces that users love.' },
    { name: 'Anna Kowalski', role: 'Head of Marketing', avatar: 'https://i.pravatar.cc/200?img=4', bio: 'Drives growth with creative campaigns.' },
  ];

  return (
    <section className="py-24 px-6">
      <div className="max-w-6xl mx-auto">
        <ScrollReveal className="text-center mb-12">
          <BadgePremium className="mb-4">Team</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>Meet the team</GradientText>
          </h2>
        </ScrollReveal>

        <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-6" stagger={100}>
          {team.map((m, i) => (
            <Card3D key={i} className="group perspective-1000">
              <div className="relative preserve-3d transition-transform duration-700 group-hover:rotate-y-180"
                style={{ transformStyle: 'preserve-3d' }}>
                <div className="!p-6 text-center bg-[var(--surface)] rounded-2xl" style={{ backfaceVisibility: 'hidden' }}>
                  <div className="w-24 h-24 mx-auto rounded-full overflow-hidden mb-4 ring-4 ring-[var(--primary)]/20 transition-all group-hover:ring-[var(--primary)]/50">
                    <img src={m.avatar} alt={m.name} className="w-full h-full object-cover" />
                  </div>
                  <h3 className="font-bold text-lg">{m.name}</h3>
                  <p className="text-sm text-[var(--primary)]">{m.role}</p>
                  <div className="flex justify-center gap-2 mt-4">
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-xs text-[var(--muted)]">Available</span>
                  </div>
                </div>
                <div className="absolute inset-0 !p-6 bg-gradient-to-br from-[var(--primary)] to-[var(--accent)] rounded-2xl text-white flex flex-col items-center justify-center text-center"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                  <p className="text-sm leading-relaxed">{m.bio}</p>
                  <div className="flex gap-3 mt-4">
                    {['𝕏','💼','📧'].map((s, j) => <span key={j} className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/40 transition">{s}</span>)}
                  </div>
                </div>
              </div>
            </Card3D>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

// ── Premium CTA ────────────────────────────────────────────

function PremiumCTA({ data }) {
  return (
    <section className="relative py-24 px-6 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] opacity-20 animate-[gradientShift_15s_ease_infinite] bg-[length:200%_auto]" />
      <BlobBackground />
      <div className="max-w-4xl mx-auto text-center relative">
        <ScrollReveal>
          <Card3DGlass className="!p-12">
            <BadgePremium className="mb-6">🚀 Ready to start?</BadgePremium>
            <h2 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              <GradientText>{data?.headline || "Let's build something amazing"}</GradientText>
            </h2>
            <p className="text-xl text-[var(--muted)] mb-10">{data?.subheadline || 'Join thousands of businesses using our platform.'}</p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Button3DRipple className="px-10 py-4 text-lg">{data?.cta || 'Start Free Trial'}</Button3DRipple>
              <Button3DNeon className="px-10 py-4 text-lg">Talk to Sales</Button3DNeon>
            </div>
            <p className="text-sm text-[var(--muted)] mt-8">✓ No credit card  ✓ 14-day trial  ✓ Cancel anytime</p>
          </Card3DGlass>
        </ScrollReveal>
      </div>
    </section>
  );
}

// ── Premium Video ──────────────────────────────────────────

function PremiumVideo({ data }) {
  return (
    <section className="py-24 px-6">
      <div className="max-w-5xl mx-auto">
        <ScrollReveal className="text-center mb-12">
          <BadgePremium className="mb-4">Demo</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>See it in action</GradientText>
          </h2>
        </ScrollReveal>
        <Card3D>
          <div className="relative aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-[var(--primary)]/20 to-[var(--accent)]/20 shadow-2xl group cursor-pointer">
            <img src={data?.poster || 'https://picsum.photos/1280/720?random=99'} alt="Video preview" className="w-full h-full object-cover opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-white/95 flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-300">
                <svg className="w-8 h-8 ml-1 text-[var(--primary)]" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
              </div>
            </div>
          </div>
        </Card3D>
      </div>
    </section>
  );
}

// ── Premium FAQ ────────────────────────────────────────────

function PremiumFAQ({ data }) {
  const [open, setOpen] = useState(null);
  const items = data?.items || [
    { q: 'How does the free trial work?', a: 'You get full access to all features for 14 days. No credit card required.' },
    { q: 'Can I cancel anytime?', a: 'Yes, you can cancel your subscription at any time with no questions asked.' },
    { q: 'Do you offer discounts for nonprofits?', a: 'Yes, we offer 50% off for verified nonprofit organizations.' },
    { q: 'Is my data secure?', a: 'Please contact us for information about data protection and compliance.' },
    { q: 'Can I migrate from another platform?', a: 'Yes, we offer free migration assistance from major competitors.' },
  ];

  return (
    <section className="py-24 px-6">
      <div className="max-w-3xl mx-auto">
        <ScrollReveal className="text-center mb-12">
          <BadgePremium className="mb-4">FAQ</BadgePremium>
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <GradientText>Questions? Answered.</GradientText>
          </h2>
        </ScrollReveal>
        <div className="space-y-3">
          {items.map((item, i) => (
            <Card3D key={i} className="!p-0">
              <button onClick={() => setOpen(open === i ? null : i)} className="w-full text-left !p-6">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">{item.q}</span>
                  <span className={`text-2xl transition-transform ${open === i ? 'rotate-45' : ''}`}>+</span>
                </div>
                <div className={`overflow-hidden transition-all ${open === i ? 'max-h-40 mt-3' : 'max-h-0'}`}>
                  <p className="text-[var(--muted)] leading-relaxed">{item.a}</p>
                </div>
              </button>
            </Card3D>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Premium Contact ────────────────────────────────────────

function PremiumContact({ data }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 1000));
    setSubmitting(false);
    setDone(true);
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <section className="py-24 px-6">
      <div className="max-w-5xl mx-auto">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <ScrollReveal>
            <BadgePremium className="mb-4">Get in touch</BadgePremium>
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              <GradientText>Let's talk</GradientText>
            </h2>
            <p className="text-[var(--muted)] mb-8">Have a question? Drop us a line and we'll get back to you within 24 hours.</p>
            <div className="space-y-4">
              {[
                { icon: '📧', label: 'Email', value: 'hello@example.com' },
                { icon: '📞', label: 'Phone', value: '+1 (555) 123-4567' },
                { icon: '📍', label: 'Address', value: '123 Business St, SF, CA' },
              ].map((c, i) => (
                <Card3D key={i} className="!p-4 flex items-center gap-4">
                  <span className="text-2xl">{c.icon}</span>
                  <div>
                    <p className="text-xs uppercase text-[var(--muted)]">{c.label}</p>
                    <p className="font-medium">{c.value}</p>
                  </div>
                </Card3D>
              ))}
            </div>
          </ScrollReveal>

          <ScrollReveal>
            <Card3DGlass>
              <form onSubmit={handleSubmit} className="space-y-5">
                {done ? (
                  <div className="text-center py-10">
                    <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 text-3xl">✓</div>
                    <p className="text-xl font-bold">Message sent!</p>
                    <p className="text-[var(--muted)] mt-2">We'll get back to you soon.</p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="label">Name</label>
                      <input className="input" required value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
                    </div>
                    <div>
                      <label className="label">Email</label>
                      <input className="input" type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
                    </div>
                    <div>
                      <label className="label">Message</label>
                      <textarea className="input" rows={4} required value={form.message} onChange={e => setForm({...form, message: e.target.value})} />
                    </div>
                    <Button3DRipple type="submit" disabled={submitting} className="w-full justify-center">
                      {submitting ? <LoadingDots /> : 'Send Message'}
                    </Button3DRipple>
                  </>
                )}
              </form>
            </Card3DGlass>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}

// ── Premium Footer ─────────────────────────────────────────

function PremiumFooter({ data }) {
  return (
    <footer className="relative pt-24 pb-8 px-6">
      <SectionDivider type="wave" color="var(--surface)" />
      <div className="bg-[var(--surface)] pt-16">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
            <div className="col-span-2">
              <h3 className="text-2xl font-bold mb-4"><GradientText>BookMe</GradientText></h3>
              <p className="text-[var(--muted)] mb-6 max-w-xs">The all-in-one platform for premium landing pages and intelligent scheduling.</p>
              <Card3D className="!p-3 flex items-center gap-2 max-w-xs">
                <input className="bg-transparent border-none outline-none flex-1 text-sm" placeholder="your@email.com" />
                <Button3D variant="primary" className="!px-4 !py-1.5 !text-sm">Join</Button3D>
              </Card3D>
            </div>
            {[
              { title: 'Product', links: ['Features', 'Pricing', 'Templates', 'Showcase'] },
              { title: 'Company', links: ['About', 'Blog', 'Careers', 'Contact'] },
              { title: 'Legal', links: ['Privacy', 'Terms', 'GDPR', 'Cookies'] },
            ].map((col, i) => (
              <div key={i}>
                <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map(l => <li key={l}><a href="#" className="text-[var(--muted)] hover:text-[var(--primary)] transition text-sm">{l}</a></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/5 pt-6 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-[var(--muted)]">© {new Date().getFullYear()} BookMe. All rights reserved.</p>
            <div className="flex gap-3">
              {['𝕏','💼','📸','📺'].map((s, i) => (
                <a key={i} href="#" className="w-9 h-9 rounded-full glass flex items-center justify-center hover:bg-[var(--primary)]/20 transition">{s}</a>
              ))}
            </div>
          </div>
        </div>
      </div>
      <BackToTop3D />
    </footer>
  );
}
