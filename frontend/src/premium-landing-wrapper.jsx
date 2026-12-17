/**
 * Premium Landing Page Wrapper
 * Integrates all premium components, applies themes, manages sections
 */
import React, { useState, useEffect, useCallback } from 'react';
import { ThemeProvider, useTheme, injectAnimations } from './theme-engine.jsx';
import {
  PremiumHero, PremiumFeatures, PremiumStats, PremiumTestimonials,
  PremiumPricing, PremiumGallery, PremiumTeam, PremiumCTA,
  PremiumVideo, PremiumFAQ, PremiumContact, PremiumFooter
} from './components-premium-landing';
import { ScrollProgressBar, PWAInstallPrompt, OfflineIndicator, UpdateNotification } from './components-pwa';
import { I18nProvider } from './i18n';

injectAnimations();

const SECTION_COMPONENTS = {
  hero: PremiumHero,
  features: PremiumFeatures,
  stats: PremiumStats,
  testimonials: PremiumTestimonials,
  pricing: PremiumPricing,
  gallery: PremiumGallery,
  team: PremiumTeam,
  cta: PremiumCTA,
  video: PremiumVideo,
  faq: PremiumFAQ,
  contact: PremiumContact,
  footer: PremiumFooter,
};

function LandingInner({ page }) {
  const { theme } = useTheme();
  const sections = page?.sections || [];

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    if (page?.settings?.theme) {
      document.body.style.setProperty('--page-primary', page.settings.theme.primary || '#6366f1');
      document.body.style.setProperty('--page-background', page.settings.theme.background || '#0a0a0a');
      document.body.style.setProperty('--page-text', page.settings.theme.text || '#ffffff');
    }
  }, [theme, page]);

  return (
    <div className="min-h-screen relative" style={{ background: 'var(--background)', color: 'var(--text)' }}>
      <ScrollProgressBar />

      {sections.map((section, index) => {
        const Component = SECTION_COMPONENTS[section.type];
        if (!Component) return null;
        return (
          <Component key={section.id || index} data={section.data} />
        );
      })}

      {/* Global floating widgets */}
      <FloatingWhatsApp />
      <PWAInstallPrompt />
      <OfflineIndicator />
      <UpdateNotification />
    </div>
  );
}

export function LandingPage({ page, apiBase = '/api' }) {
  return (
    <ThemeProvider defaultTheme={page?.settings?.theme || 'midnight'}>
      <I18nProvider defaultLang={page?.settings?.language || 'en'}>
        <LandingInner page={page} />
      </I18nProvider>
    </ThemeProvider>
  );
}

// ── Floating WhatsApp Button ───────────────────────────────

function FloatingWhatsApp() {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {expanded && (
        <div className="glass rounded-2xl p-4 mb-3 w-72 animate-fadeIn shadow-2xl">
          <p className="text-sm font-medium mb-2">Chat with us on WhatsApp</p>
          <input className="input w-full text-sm mb-2" placeholder="Type a message..." />
          <a href="https://wa.me/1234567890?text=Hello" target="_blank" rel="noopener"
            className="block text-center bg-green-600 text-white rounded-xl py-2.5 text-sm font-medium hover:bg-green-500 transition">
            Start Chat →
          </a>
        </div>
      )}
      <button onClick={() => setExpanded(!expanded)}
        className="w-14 h-14 rounded-full bg-green-500 text-white shadow-lg shadow-green-500/40 flex items-center justify-center text-2xl hover:scale-110 transition-all duration-300 hover:shadow-xl hover:shadow-green-500/50">
        {expanded ? '×' : '💬'}
      </button>
    </div>
  );
}

// ── Section Renderer (for dynamic page building) ───────────

export function SectionRenderer({ section, theme, animation }) {
  const Component = SECTION_COMPONENTS[section.type];
  if (!Component) return null;

  return (
    <MotionWrapper animation={animation || 'fadeInUp'} delay={0}>
      <Component data={section.data} />
    </MotionWrapper>
  );
}

// ── Landing Header (standalone) ────────────────────────────

export function LandingHeader({ logo, links, cta, transparent = true }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-500 ${scrolled || !transparent ? 'glass shadow-lg' : 'bg-transparent'}`}>
      <div className="max-w-6xl mx-auto px-6 flex items-center justify-between h-16">
        <div className="text-xl font-bold"><GradientText>{logo || 'BookMe'}</GradientText></div>
        <nav className="hidden md:flex items-center gap-6">
          {(links || ['Features','Pricing','About','Contact']).map(l => (
            <a key={l} href={`#${l.toLowerCase()}`} className="text-sm text-[var(--muted)] hover:text-[var(--text)] transition">{l}</a>
          ))}
        </nav>
        {cta && <Button3D variant="primary" className="text-sm">{cta}</Button3D>}
      </div>
    </header>
  );
}

// ── Landing Footer (standalone) ────────────────────────────

export function LandingFooter({ columns, social }) {
  return (
    <footer className="bg-[var(--surface)] py-16 px-6">
      <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
        {columns?.map((col, i) => (
          <div key={i}>
            <h4 className="font-bold mb-3 text-sm uppercase tracking-wider">{col.title}</h4>
            <ul className="space-y-2">
              {col.links?.map(l => <li key={l}><a href="#" className="text-sm text-[var(--muted)] hover:text-[var(--primary)] transition">{l}</a></li>)}
            </ul>
          </div>
        ))}
      </div>
      <div className="max-w-6xl mx-auto mt-12 pt-6 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-4">
        <p className="text-xs text-[var(--muted)]">© {new Date().getFullYear()} BookMe</p>
        <div className="flex gap-3">
          {(social || ['𝕏','💼','📸']).map((s, i) => (
            <a key={i} href="#" className="w-9 h-9 rounded-full glass flex items-center justify-center hover:bg-[var(--primary)]/20 transition">{s}</a>
          ))}
        </div>
      </div>
    </footer>
  );
}

// Inject on load
if (typeof window !== 'undefined') {
  injectAnimations();
}
