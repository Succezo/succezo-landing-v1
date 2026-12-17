/**
 * BookMe Design System — Premium Theme Engine
 * 10 premium themes, 30+ animations, 3D cards, glass morphism
 */

// ── Theme Definitions ──────────────────────────────────────

export const THEMES = {
  obsidian: {
    name: 'Obsidian',
    primary: '#6366f1', secondary: '#8b5cf6', accent: '#ec4899',
    background: '#0f0f1a', surface: '#1a1a2e', text: '#e2e8f0',
    muted: '#94a3b8', border: 'rgba(255,255,255,0.08)',
    success: '#10b981', warning: '#f59e0b', error: '#ef4444', info: '#3b82f6',
    headingFont: "'Inter', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)',
  },
  aurora: {
    name: 'Aurora',
    primary: '#06b6d4', secondary: '#10b981', accent: '#8b5cf6',
    background: '#0a1628', surface: '#111d35', text: '#e0f2fe',
    muted: '#7dd3fc', border: 'rgba(6,182,212,0.15)',
    success: '#10b981', warning: '#fbbf24', error: '#f87171', info: '#38bdf8',
    headingFont: "'Plus Jakarta Sans', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #06b6d4, #10b981, #8b5cf6)',
  },
  ocean: {
    name: 'Ocean',
    primary: '#0077b6', secondary: '#00b4d8', accent: '#90e0ef',
    background: '#03045e', surface: '#023e8a', text: '#caf0f8',
    muted: '#90e0ef', border: 'rgba(0,119,182,0.2)',
    success: '#06d6a0', warning: '#ffd166', error: '#ef476f', info: '#118ab2',
    headingFont: "'Outfit', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'Fira Code', monospace",
    gradient: 'linear-gradient(135deg, #0077b6, #00b4d8, #90e0ef)',
  },
  sunset: {
    name: 'Sunset',
    primary: '#f97316', secondary: '#ef4444', accent: '#eab308',
    background: '#1a0a00', surface: '#2d1810', text: '#fff7ed',
    muted: '#fdba74', border: 'rgba(249,115,22,0.15)',
    success: '#22c55e', warning: '#eab308', error: '#ef4444', info: '#f97316',
    headingFont: "'Outfit', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #f97316, #ef4444, #eab308)',
  },
  forest: {
    name: 'Forest',
    primary: '#22c55e', secondary: '#16a34a', accent: '#a3e635',
    background: '#0a1a0a', surface: '#143314', text: '#ecfdf5',
    muted: '#86efac', border: 'rgba(34,197,94,0.15)',
    success: '#22c55e', warning: '#eab308', error: '#ef4444', info: '#14b8a6',
    headingFont: "'Plus Jakarta Sans', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #22c55e, #16a34a, #a3e635)',
  },
  rose: {
    name: 'Rose',
    primary: '#f43f5e', secondary: '#ec4899', accent: '#f472b6',
    background: '#1a0a10', surface: '#2d1420', text: '#fff1f2',
    muted: '#fda4af', border: 'rgba(244,63,94,0.15)',
    success: '#10b981', warning: '#f59e0b', error: '#f43f5e', info: '#8b5cf6',
    headingFont: "'Plus Jakarta Sans', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #f43f5e, #ec4899, #f472b6)',
  },
  midnight: {
    name: 'Midnight',
    primary: '#6366f1', secondary: '#3b82f6', accent: '#06b6d4',
    background: '#020617', surface: '#0f172a', text: '#f1f5f9',
    muted: '#64748b', border: 'rgba(99,102,241,0.12)',
    success: '#10b981', warning: '#f59e0b', error: '#ef4444', info: '#3b82f6',
    headingFont: "'Inter', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #6366f1, #3b82f6, #06b6d4)',
  },
  nordic: {
    name: 'Nordic',
    primary: '#475569', secondary: '#64748b', accent: '#0ea5e9',
    background: '#f8fafc', surface: '#ffffff', text: '#0f172a',
    muted: '#94a3b8', border: 'rgba(0,0,0,0.06)',
    success: '#10b981', warning: '#f59e0b', error: '#ef4444', info: '#0ea5e9',
    headingFont: "'Plus Jakarta Sans', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #475569, #64748b, #0ea5e9)',
  },
  desert: {
    name: 'Desert',
    primary: '#d97706', secondary: '#b45309', accent: '#fbbf24',
    background: '#1c1917', surface: '#292524', text: '#fef3c7',
    muted: '#d6d3d1', border: 'rgba(217,119,6,0.15)',
    success: '#65a30d', warning: '#fbbf24', error: '#dc2626', info: '#d97706',
    headingFont: "'Outfit', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'JetBrains Mono', monospace",
    gradient: 'linear-gradient(135deg, #d97706, #b45309, #fbbf24)',
  },
  neon: {
    name: 'Neon',
    primary: '#00ff88', secondary: '#ff00ff', accent: '#00ffff',
    background: '#0a0a0a', surface: '#111111', text: '#ffffff',
    muted: '#666666', border: 'rgba(0,255,136,0.2)',
    success: '#00ff88', warning: '#ffff00', error: '#ff0066', info: '#00ffff',
    headingFont: "'Orbitron', sans-serif", bodyFont: "'Inter', sans-serif",
    monoFont: "'Fira Code', monospace",
    gradient: 'linear-gradient(135deg, #00ff88, #ff00ff, #00ffff)',
  },
};

// ── Theme Context ──────────────────────────────────────────

import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children, defaultTheme = 'midnight' }) {
  const [currentTheme, setCurrentTheme] = useState(defaultTheme);
  const [mode, setMode] = useState('dark');

  const applyTheme = useCallback((themeName) => {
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
    localStorage.setItem('bookme_theme', themeName);
  }, []);

  useEffect(() => { applyTheme(currentTheme); }, [currentTheme, applyTheme]);

  const toggleMode = useCallback(() => {
    setMode(m => {
      const next = m === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-mode', next);
      localStorage.setItem('bookme_mode', next);
      return next;
    });
  }, []);

  const value = useMemo(() => ({
    theme: currentTheme, setTheme: setCurrentTheme,
    mode, toggleMode,
    colors: THEMES[currentTheme] || THEMES.midnight,
  }), [currentTheme, mode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() { return useContext(ThemeContext); }

// ── Animation Keyframes (injected via style tag) ───────────

export const ANIMATIONS_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }

::selection {
  background: var(--primary); color: white;
}

::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { background: var(--background); }
::-webkit-scrollbar-thumb {
  background: var(--muted); border-radius: 4px;
}
::-webkit-scrollbar-thumb:hover { background: var(--primary); }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes fadeInUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeInDown { from { opacity: 0; transform: translateY(-30px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fadeInLeft { from { opacity: 0; transform: translateX(-30px); } to { opacity: 1; transform: translateX(0); } }
@keyframes fadeInRight { from { opacity: 0; transform: translateX(30px); } to { opacity: 1; transform: translateX(0); } }
@keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
@keyframes slideDown { from { transform: translateY(-100%); } to { transform: translateY(0); } }
@keyframes scaleIn { from { opacity: 0; transform: scale(0.8); } to { opacity: 1; transform: scale(1); } }
@keyframes scaleUp { from { transform: scale(1); } to { transform: scale(1.05); } }
@keyframes bounceIn {
  0% { opacity: 0; transform: scale(0.3); }
  50% { transform: scale(1.05); }
  70% { transform: scale(0.9); }
  100% { opacity: 1; transform: scale(1); }
}
@keyframes rotateIn { from { opacity: 0; transform: rotate(-200deg); } to { opacity: 1; transform: rotate(0); } }
@keyframes flipInX { from { opacity: 0; transform: perspective(400px) rotateX(90deg); } to { opacity: 1; transform: perspective(400px) rotateX(0); } }
@keyframes blurIn { from { opacity: 0; filter: blur(12px); } to { opacity: 1; filter: blur(0); } }
@keyframes zoomIn { from { opacity: 0; transform: scale(0.5); } to { opacity: 1; transform: scale(1); } }
@keyframes swing {
  20% { transform: rotate(15deg); }
  40% { transform: rotate(-10deg); }
  60% { transform: rotate(5deg); }
  80% { transform: rotate(-5deg); }
  100% { transform: rotate(0); }
}
@keyframes wobble {
  0% { transform: translateX(0); }
  15% { transform: translateX(-10px) rotate(-5deg); }
  30% { transform: translateX(8px) rotate(3deg); }
  45% { transform: translateX(-6px) rotate(-3deg); }
  60% { transform: translateX(4px) rotate(2deg); }
  75% { transform: translateX(-2px) rotate(-1deg); }
  100% { transform: translateX(0); }
}
@keyframes shake {
  0%,100% { transform: translateX(0); }
  10%,30%,50%,70%,90% { transform: translateX(-4px); }
  20%,40%,60%,80% { transform: translateX(4px); }
}
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
@keyframes heartbeat {
  0%,100% { transform: scale(1); }
  14% { transform: scale(1.15); }
  28% { transform: scale(1); }
  42% { transform: scale(1.15); }
  70% { transform: scale(1); }
}
@keyframes jello {
  0%,100% { transform: scale3d(1,1,1); }
  30% { transform: scale3d(1.25,0.75,1); }
  40% { transform: scale3d(0.75,1.25,1); }
  50% { transform: scale3d(1.15,0.85,1); }
  65% { transform: scale3d(0.95,1.05,1); }
  75% { transform: scale3d(1.05,0.95,1); }
}
@keyframes rubberBand {
  0%,100% { transform: scale3d(1,1,1); }
  30% { transform: scale3d(1.25,0.75,1); }
  40% { transform: scale3d(0.75,1.25,1); }
  50% { transform: scale3d(1.15,0.85,1); }
  65% { transform: scale3d(0.95,1.05,1); }
}
@keyframes tada {
  0%,100% { transform: scale(1) rotate(0); }
  10%,20% { transform: scale(0.9) rotate(-3deg); }
  30%,50%,70%,90% { transform: scale(1.1) rotate(3deg); }
  40%,60%,80% { transform: scale(1.1) rotate(-3deg); }
}
@keyframes float {
  0%,100% { transform: translateY(0); }
  50% { transform: translateY(-20px); }
}
@keyframes floatUp {
  0% { opacity: 0; transform: translateY(40px) scale(0.95); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes glow {
  0%,100% { box-shadow: 0 0 5px var(--primary), 0 0 10px var(--primary); }
  50% { box-shadow: 0 0 20px var(--primary), 0 0 40px var(--primary); }
}
@keyframes glowPulse {
  0%,100% { box-shadow: 0 0 5px var(--primary); }
  50% { box-shadow: 0 0 25px var(--primary), 0 0 50px color-mix(in srgb, var(--primary) 30%, transparent); }
}
@keyframes shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
@keyframes shimmerSweep {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
}
@keyframes gradientShift {
  0% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
  100% { background-position: 0% 50%; }
}
@keyframes gradientFlow {
  0% { background-position: 0% 0%; }
  33% { background-position: 100% 0%; }
  66% { background-position: 100% 100%; }
  100% { background-position: 0% 0%; }
}
@keyframes gradientRotate {
  0% { filter: hue-rotate(0deg); }
  100% { filter: hue-rotate(360deg); }
}
@keyframes borderGlow {
  0%,100% { border-color: var(--primary); box-shadow: 0 0 5px var(--primary); }
  50% { border-color: var(--accent); box-shadow: 0 0 20px var(--primary); }
}
@keyframes neonFlicker {
  0%,19%,21%,23%,25%,54%,56%,100% {
    text-shadow: 0 0 4px var(--primary), 0 0 11px var(--primary), 0 0 19px var(--primary);
  }
  20%,24%,55% { text-shadow: none; }
}
@keyframes typewriter {
  from { width: 0; }
  to { width: 100%; }
}
@keyframes marquee {
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
}
@keyframes skeletonShimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}
@keyframes ripple {
  0% { transform: scale(0); opacity: 0.6; }
  100% { transform: scale(4); opacity: 0; }
}
@keyframes morphBlob {
  0%,100% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
  25% { border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%; }
  50% { border-radius: 50% 60% 30% 60% / 30% 60% 70% 40%; }
  75% { border-radius: 60% 40% 60% 30% / 60% 40% 30% 70%; }
}
@keyframes particleFloat {
  0%,100% { transform: translateY(0) translateX(0); opacity: 0.6; }
  25% { transform: translateY(-30px) translateX(15px); opacity: 1; }
  50% { transform: translateY(-15px) translateX(-10px); opacity: 0.8; }
  75% { transform: translateY(-40px) translateX(5px); opacity: 0.4; }
}
@keyframes spinSlow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
@keyframes spinReverse { from { transform: rotate(360deg); } to { transform: rotate(0deg); } }
@keyframes bounce {
  0%,20%,53%,100% { animation-timing-function: cubic-bezier(0.215,0.61,0.355,1); transform: translateY(0); }
  40%,43% { animation-timing-function: cubic-bezier(0.755,0.05,0.855,0.06); transform: translateY(-25px); }
  70% { animation-timing-function: cubic-bezier(0.755,0.05,0.855,0.06); transform: translateY(-10px); }
  80% { transform: translateY(0); }
  90% { transform: translateY(-4px); }
}
@keyframes cardTilt3D {
  0%,100% { transform: perspective(1000px) rotateX(0) rotateY(0) scale(1); }
  25% { transform: perspective(1000px) rotateX(2deg) rotateY(-2deg) scale(1.01); }
  75% { transform: perspective(1000px) rotateX(-2deg) rotateY(2deg) scale(1.01); }
}
@keyframes counterUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
@keyframes pageTransition {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

/* Utility classes */
.glass {
  background: rgba(255,255,255,0.05);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
  border: 1px solid rgba(255,255,255,0.08);
}
.glass-strong {
  background: rgba(255,255,255,0.1);
  backdrop-filter: blur(40px); -webkit-backdrop-filter: blur(40px);
  border: 1px solid rgba(255,255,255,0.12);
}
[data-mode="light"] .glass {
  background: rgba(255,255,255,0.7);
  border: 1px solid rgba(0,0,0,0.06);
}
[data-mode="light"] .glass-strong {
  background: rgba(255,255,255,0.85);
  border: 1px solid rgba(0,0,0,0.08);
}
.gradient-text {
  background: var(--gradient);
  -webkit-background-clip: text; background-clip: text;
  -webkit-text-fill-color: transparent;
}
.glow { box-shadow: 0 0 20px var(--primary), 0 0 40px color-mix(in srgb, var(--primary) 20%, transparent); }
.text-glow { text-shadow: 0 0 10px var(--primary), 0 0 20px var(--primary); }
.shine { position: relative; overflow: hidden; }
.shine::after {
  content: ''; position: absolute; inset: 0;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
  transform: translateX(-100%);
  animation: shimmerSweep 2s infinite;
}
.card-3d { transition: transform 0.3s ease, box-shadow 0.3s ease; transform-style: preserve-3d; }
.tilt-hover { transition: transform 0.15s ease-out; }
.float { animation: float 6s ease-in-out infinite; }
.pulse-glow { animation: glowPulse 2s ease-in-out infinite; }
.border-glow { animation: borderGlow 3s ease-in-out infinite; }
.skeleton {
  background: linear-gradient(90deg, var(--surface) 25%, rgba(255,255,255,0.05) 50%, var(--surface) 75%);
  background-size: 200% 100%;
  animation: skeletonShimmer 1.5s infinite;
}
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
`;

// ── 3D Card Component ──────────────────────────────────────

import { useRef, useState, useCallback, useEffect } from 'react';

export function Card3D({ children, className = '', intensity = 15, ...props }) {
  const ref = useRef(null);
  const [transform, setTransform] = useState('perspective(1000px) rotateX(0) rotateY(0) scale(1)');

  const handleMove = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -intensity;
    const rotateY = ((x - centerX) / centerX) * intensity;
    setTransform(`perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`);
  }, [intensity]);

  const handleLeave = useCallback(() => {
    setTransform('perspective(1000px) rotateX(0) rotateY(0) scale(1)');
  }, []);

  return (
    <div ref={ref} onMouseMove={handleMove} onMouseLeave={handleLeave}
      className={`card-3d ${className}`} style={{ transform, willChange: 'transform' }} {...props}>
      {children}
    </div>
  );
}

export function Card3DGlass({ children, className = '' }) {
  return (
    <Card3D className={`glass rounded-2xl p-6 shadow-xl ${className}`}>
      {children}
    </Card3D>
  );
}

export function Card3DShine({ children, className = '' }) {
  const ref = useRef(null);
  const [shinePos, setShinePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMove = useCallback((e) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setShinePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }, []);

  return (
    <Card3D ref={ref} onMouseMove={handleMove} onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}
      className={`relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800 shadow-lg ${className}`}>
      {isHovered && (
        <div className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(600px circle at ${shinePos.x}px ${shinePos.y}px, var(--primary), transparent 40%)`,
            transition: 'opacity 0.3s',
          }} />
      )}
      {children}
    </Card3D>
  );
}

// ── 3D Button Components ───────────────────────────────────

export function Button3D({ children, className = '', variant = 'primary', ...props }) {
  const variants = {
    primary: `bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-lg shadow-[var(--primary)]/30 hover:shadow-xl hover:shadow-[var(--primary)]/40`,
    secondary: `bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--primary)]/50`,
    outline: `bg-transparent border-2 border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary)]/10`,
    ghost: `bg-transparent text-[var(--text)] hover:bg-white/5`,
    neon: `bg-[var(--primary)] text-black font-bold shadow-[0_0_20px_var(--primary)] hover:shadow-[0_0_40px_var(--primary)]`,
  };
  return (
    <button className={`relative overflow-hidden px-6 py-3 rounded-xl font-medium transition-all duration-300 active:scale-95 ${variants[variant] || variants.primary} ${className}`}
      {...props}>
      {children}
    </button>
  );
}

export function Button3DRipple({ children, onClick, className = '', ...props }) {
  const btnRef = useRef(null);
  const [ripples, setRipples] = useState([]);

  const handleClick = (e) => {
    const rect = btnRef.current.getBoundingClientRect();
    const ripple = { x: e.clientX - rect.left, y: e.clientY - rect.top, id: Date.now() };
    setRipples(prev => [...prev, ripple]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== ripple.id)), 600);
    onClick?.(e);
  };

  return (
    <button ref={btnRef} onClick={handleClick} className={`relative overflow-hidden px-6 py-3 rounded-xl font-medium bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white shadow-lg transition-all duration-300 active:scale-95 ${className}`} {...props}>
      {ripples.map(r => (
        <span key={r.id} className="absolute rounded-full bg-white/30 pointer-events-none"
          style={{ left: r.x, top: r.y, width: 10, height: 10, animation: 'ripple 0.6s ease-out forwards' }} />
      ))}
      {children}
    </button>
  );
}

export function Button3DNeon({ children, className = '' }) {
  return (
    <button className={`relative px-8 py-3 rounded-xl font-bold bg-[var(--background)] border-2 border-[var(--primary)] text-[var(--primary)] transition-all duration-300 hover:shadow-[0_0_30px_var(--primary)] hover:text-white ${className}`}>
      {children}
    </button>
  );
}

// ── Motion Wrappers ────────────────────────────────────────

export function MotionWrapper({ children, animation = 'fadeInUp', delay = 0, duration = 0.6, className = '' }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); obs.disconnect(); }
    }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}
      style={{
        animation: isVisible ? `${animation} ${duration}s ease-out ${delay}s both` : 'none',
        opacity: isVisible ? undefined : 0,
      }}>
      {children}
    </div>
  );
}

export function StaggerContainer({ children, stagger = 100, className = '' }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); obs.disconnect(); }
    }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const childrenArray = React.Children.toArray(children);

  return (
    <div ref={ref} className={className}>
      {childrenArray.map((child, i) => (
        <div key={i} style={{
          animation: isVisible ? `fadeInUp 0.5s ease-out ${i * stagger}ms both` : 'none',
          opacity: isVisible ? undefined : 0,
        }}>
          {child}
        </div>
      ))}
    </div>
  );
}

export function ParallaxContainer({ children, speed = 0.5, className = '' }) {
  const [offset, setOffset] = useState(0);
  const ref = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const scrollPercent = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);
      setOffset((scrollPercent - 0.5) * speed * 100);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ transform: `translateY(${offset}px)`, willChange: 'transform' }}>
      {children}
    </div>
  );
}

// ── Animated Text ──────────────────────────────────────────

export function GradientText({ children, className = '', speed = 3 }) {
  return (
    <span className={`bg-gradient-to-r from-[var(--primary)] via-[var(--secondary)] to-[var(--accent)] bg-clip-text text-transparent bg-[length:200%_auto] animate-[gradientShift_${speed}s_ease_infinite] ${className}`}>
      {children}
    </span>
  );
}

export function GlowText({ children, className = '' }) {
  return (
    <span className={`text-glow ${className}`} style={{ textShadow: `0 0 10px var(--primary), 0 0 20px var(--primary), 0 0 40px var(--primary)` }}>
      {children}
    </span>
  );
}

export function ShimmerText({ children, className = '' }) {
  return (
    <span className={`relative ${className}`}>
      {children}
      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent bg-[length:200%_100%] animate-[shimmer_2s_infinite]" />
    </span>
  );
}

export function TypewriterText({ text, speed = 50, className = '', cursor = true }) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    let i = 0;
    setDisplayed('');
    setDone(false);
    const timer = setInterval(() => {
      i++;
      setDisplayed(text.substring(0, i));
      if (i >= text.length) { clearInterval(timer); setDone(true); }
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <span className={className}>
      {displayed}
      {cursor && <span className={`inline-block w-[2px] h-[1em] ml-1 bg-[var(--primary)] ${done ? 'opacity-0' : 'animate-pulse'}`} />}
    </span>
  );
}

// ── Counters ───────────────────────────────────────────────

export function AnimatedCounter({ target, duration = 2000, prefix = '', suffix = '', decimals = 0, className = '' }) {
  const [count, setCount] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); obs.disconnect(); }
    }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(eased * target);
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [isVisible, target, duration]);

  return (
    <span ref={ref} className={className} style={{ animation: isVisible ? 'counterUp 0.5s ease-out' : 'none' }}>
      {prefix}{count.toFixed(decimals).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}{suffix}
    </span>
  );
}

// ── Loading States ─────────────────────────────────────────

export function LoadingSpinner({ size = 40, color = 'var(--primary)', className = '' }) {
  return (
    <div className={`inline-block rounded-full border-[3px] border-t-transparent animate-spin ${className}`}
      style={{ width: size, height: size, borderColor: `${color}40`, borderTopColor: color }} />
  );
}

export function LoadingDots({ color = 'var(--primary)' }) {
  return (
    <div className="flex gap-1.5">
      {[0,1,2].map(i => (
        <div key={i} className="w-2.5 h-2.5 rounded-full animate-bounce" style={{ backgroundColor: color, animationDelay: `${i * 150}ms` }} />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-2xl p-6 space-y-4">
      <div className="skeleton w-12 h-12 rounded-xl" />
      <div className="skeleton w-3/4 h-5 rounded-lg" />
      <div className="skeleton w-full h-4 rounded-lg" />
      <div className="skeleton w-2/3 h-4 rounded-lg" />
    </div>
  );
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {Array.from({length: lines}).map((_, i) => (
        <div key={i} className="skeleton rounded-lg" style={{ height: 16, width: `${100 - i * 15}%` }} />
      ))}
    </div>
  );
}

// ── Scroll Progress ────────────────────────────────────────

export function ScrollProgressBar({ color = 'var(--primary)', height = 3 }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? (scrollTop / docHeight) * 100 : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999]" style={{ height }}>
      <div className="h-full rounded-r-full transition-all duration-150" style={{ width: `${progress}%`, background: `linear-gradient(90deg, var(--primary), var(--accent))` }} />
    </div>
  );
}

// ── Premium Badge ──────────────────────────────────────────

export function BadgePremium({ children, variant = 'default', pulse = false, className = '' }) {
  const variants = {
    default: 'bg-[var(--primary)]/10 text-[var(--primary)] border-[var(--primary)]/20',
    success: 'bg-green-500/10 text-green-400 border-green-500/20',
    warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    error: 'bg-red-500/10 text-red-400 border-red-500/20',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    neon: 'bg-[var(--primary)] text-black font-bold',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${variants[variant]} ${pulse ? 'animate-pulse' : ''} ${className}`}>
      {children}
    </span>
  );
}

// ── Stat Card 3D ───────────────────────────────────────────

export function StatCard3D({ icon, label, value, change, color = 'var(--primary)', delay = 0 }) {
  return (
    <MotionWrapper animation="fadeInUp" delay={delay * 0.1}>
      <Card3DShine className="!p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl"
            style={{ background: `linear-gradient(135deg, ${color}20, ${color}10)`, color }}>
            {icon}
          </div>
          {change && (
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${change.startsWith('+') ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
              {change}
            </span>
          )}
        </div>
        <p className="text-2xl font-bold text-[var(--text)] mb-1">
          {typeof value === 'number' ? <AnimatedCounter target={value} /> : value}
        </p>
        <p className="text-sm text-[var(--muted)]">{label}</p>
      </Card3DShine>
    </MotionWrapper>
  );
}

// ── Section Divider ────────────────────────────────────────

export function SectionDivider({ type = 'wave', color = 'var(--background)' }) {
  const dividers = {
    wave: (
      <svg viewBox="0 0 1440 100" className="w-full" preserveAspectRatio="none">
        <path fill={color} d="M0,50 C360,100 720,0 1080,50 C1260,75 1380,25 1440,50 L1440,100 L0,100 Z" />
      </svg>
    ),
    zigzag: (
      <svg viewBox="0 0 1440 60" className="w-full" preserveAspectRatio="none">
        <path fill={color} d="M0,30 L60,0 L120,30 L180,0 L240,30 L300,0 L360,30 L420,0 L480,30 L540,0 L600,30 L660,0 L720,30 L780,0 L840,30 L900,0 L960,30 L1020,0 L1080,30 L1140,0 L1200,30 L1260,0 L1320,30 L1380,0 L1440,30 L1440,60 L0,60 Z" />
      </svg>
    ),
    gradient: (
      <div className="w-full h-16" style={{ background: `linear-gradient(to bottom, transparent, ${color})` }} />
    ),
  };
  return dividers[type] || dividers.wave;
}

// ── Background Effects ─────────────────────────────────────

export function GradientOrb({ size = 400, color = 'var(--primary)', speed = 20, className = '' }) {
  return (
    <div className={`absolute rounded-full blur-[100px] opacity-20 pointer-events-none ${className}`}
      style={{
        width: size, height: size,
        background: `radial-gradient(circle, ${color}, transparent 70%)`,
        animation: `float ${speed}s ease-in-out infinite`,
      }} />
  );
}

export function BlobBackground({ className = '' }) {
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {[
        { color: 'var(--primary)', size: 500, top: '10%', left: '10%', delay: 0 },
        { color: 'var(--secondary)', size: 400, top: '60%', right: '10%', delay: 5 },
        { color: 'var(--accent)', size: 300, bottom: '10%', left: '30%', delay: 10 },
      ].map((blob, i) => (
        <div key={i} className="absolute rounded-full blur-[80px] opacity-15"
          style={{
            width: blob.size, height: blob.size,
            background: `radial-gradient(circle, ${blob.color}, transparent 70%)`,
            top: blob.top || blob.bottom, left: blob.left || blob.right,
            animation: `morphBlob ${blob.delay + 15}s ease-in-out infinite, float ${blob.delay + 10}s ease-in-out infinite`,
          }} />
      ))}
    </div>
  );
}

export function DotPattern({ color = 'rgba(255,255,255,0.05)', size = 30, className = '' }) {
  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}
      style={{
        backgroundImage: `radial-gradient(${color} 1px, transparent 1px)`,
        backgroundSize: `${size}px ${size}px`,
      }} />
  );
}

export function GridPattern({ color = 'rgba(255,255,255,0.03)', gap = 40, className = '' }) {
  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}
      style={{
        backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(90deg, ${color} 1px, transparent 1px)`,
        backgroundSize: `${gap}px ${gap}px`,
      }} />
  );
}

// ── Misc Premium Components ────────────────────────────────

export function BackToTop3D() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const handleScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!visible) return null;
  return (
    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-8 right-8 z-50 w-12 h-12 rounded-full bg-[var(--primary)] text-white shadow-lg shadow-[var(--primary)]/40 flex items-center justify-center hover:scale-110 transition-all duration-300 animate-fadeIn">
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" /></svg>
    </button>
  );
}

export function ScrollReveal({ children, direction = 'up', className = '' }) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); obs.disconnect(); }
    }, { threshold: 0.1 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const directions = { up: 'translateY(30px)', down: 'translateY(-30px)', left: 'translateX(30px)', right: 'translateX(-30px)' };

  return (
    <div ref={ref} className={className} style={{
      opacity: isVisible ? 1 : 0,
      transform: isVisible ? 'translate(0)' : directions[direction],
      transition: 'opacity 0.6s ease-out, transform 0.6s ease-out',
    }}>
      {children}
    </div>
  );
}

// ── Inject Animation CSS ───────────────────────────────────

export function injectAnimations() {
  if (document.getElementById('bookme-animations')) return;
  const style = document.createElement('style');
  style.id = 'bookme-animations';
  style.textContent = ANIMATIONS_CSS;
  document.head.appendChild(style);
}

// Default export
export default { ThemeProvider, useTheme, THEMES, Card3D, Card3DGlass, Card3DShine, Button3D, Button3DRipple, Button3DNeon, MotionWrapper, StaggerContainer, ParallaxContainer, GradientText, GlowText, ShimmerText, TypewriterText, AnimatedCounter, LoadingSpinner, LoadingDots, SkeletonCard, SkeletonText, ScrollProgressBar, BadgePremium, StatCard3D, SectionDivider, GradientOrb, BlobBackground, DotPattern, GridPattern, BackToTop3D, ScrollReveal, injectAnimations, ANIMATIONS_CSS };
