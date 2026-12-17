/**
 * Premium Theme CSS Injection
 * Injects fonts, animations, utilities into document head
 */
import { injectAnimations, ANIMATIONS_CSS, THEMES } from './theme-engine.jsx';

// ── Additional Premium CSS ─────────────────────────────────

export const PREMIUM_CSS = `
/* Premium Fonts */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800;900&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;600;700;800;900&display=swap');
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600;700&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Fira+Code:wght@300;400;500;600;700&display=swap');

/* Base */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
body {
  font-family: var(--body-font);
  background: var(--background);
  color: var(--text);
  min-height: 100vh;
  overflow-x: hidden;
  line-height: 1.6;
}
h1, h2, h3, h4, h5, h6 { font-family: var(--heading-font); font-weight: 700; line-height: 1.2; }
a { color: var(--primary); text-decoration: none; transition: color 0.2s; }
a:hover { color: var(--accent); }
img { max-width: 100%; display: block; }

/* Selection */
::selection {
  background: var(--primary);
  color: white;
}

/* Scrollbar */
::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: var(--background); }
::-webkit-scrollbar-thumb {
  background: var(--muted);
  border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover { background: var(--primary); }
* { scrollbar-width: thin; scrollbar-color: var(--muted) var(--background); }

/* Focus */
:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
  border-radius: 4px;
}

/* Print */
@media print {
  body { background: white; color: black; }
  header, footer, aside, nav, button { display: none !important; }
  main { padding: 0 !important; }
  .glass { backdrop-filter: none !important; background: white !important; }
}

/* Reduced Motion */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}

/* Form Elements */
.label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  margin-bottom: 0.375rem;
  color: var(--muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.input {
  width: 100%;
  padding: 0.625rem 1rem;
  border-radius: 0.75rem;
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.03);
  color: var(--text);
  font-size: 0.875rem;
  font-family: var(--body-font);
  transition: all 0.3s;
  outline: none;
}
.input:focus {
  border-color: var(--primary);
  box-shadow: 0 0 0 3px var(--primary) / 15%;
  background: rgba(255,255,255,0.05);
}
.input::placeholder { color: var(--muted); opacity: 0.6; }

select.input { appearance: none; cursor: pointer; }
textarea.input { resize: vertical; min-height: 100px; }

/* 3D Preserve */
.preserve-3d { transform-style: preserve-3d; }
.perspective-1000 { perspective: 1000px; }

/* Theme-specific adjustments */
[data-theme="nordic"] body { background: #f8fafc; }
[data-theme="nordic"] .glass { background: rgba(255,255,255,0.8); border-color: rgba(0,0,0,0.06); }
[data-mode="light"] body { background: #f8fafc; color: #0f172a; }
[data-mode="light"] .glass { background: rgba(255,255,255,0.8); border-color: rgba(0,0,0,0.06); }
[data-mode="light"] .input { background: rgba(0,0,0,0.03); }
[data-mode="light"] ::-webkit-scrollbar-thumb { background: #94a3b8; }
`;

// ── Inject Everything ──────────────────────────────────────

export function injectAllPremiumStyles() {
  injectAnimations();
  if (document.getElementById('bookme-premium-css')) return;
  const style = document.createElement('style');
  style.id = 'bookme-premium-css';
  style.textContent = PREMIUM_CSS;
  document.head.appendChild(style);
}

// ── Theme Preset Helper ────────────────────────────────────

export function applyTheme(themeName) {
  const t = THEMES[themeName] || THEMES.midnight;
  const root = document.documentElement;
  Object.entries(t).forEach(([key, val]) => {
    if (!['name','headingFont','bodyFont','monoFont'].includes(key)) {
      root.style.setProperty(`--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}`, val);
    }
  });
  root.style.setProperty('--heading-font', t.headingFont);
  root.style.setProperty('--body-font', t.bodyFont);
  root.style.setProperty('--mono-font', t.monoFont);
  root.setAttribute('data-theme', themeName);
}

export default { injectAllPremiumStyles, applyTheme, PREMIUM_CSS };
