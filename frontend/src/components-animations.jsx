/**
 * Animation & 3D Glass Card Components for BookMe Platform
 *
 * Provides premium UI primitives: 3D glass cards, animated counters,
 * scroll reveals, skeleton loaders, and motion wrappers using
 * Tailwind CSS + Framer Motion.
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView, useAnimation, AnimatePresence } from 'framer-motion';

// ── 3D Glass Card Components ──────────────────────────────────
const Card3DBase = ({ children, className, style }) => {
  const ref = useRef(null);
  const [transform, setTransform] = useState('perspective(800px) rotateX(0deg) rotateY(0deg)');
  const isInView = useInView(ref, { once: true, margin: '-50px' });

  const handleMouseMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -8;
    const rotateY = ((x - centerX) / centerX) * 8;
    setTransform(`perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`);
  };

  const handleMouseLeave = () => {
    setTransform('perspective(800px) rotateX(0deg) rotateY(0deg)');
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ ...style, transformStyle: 'preserve-3d', transition: 'transform 0.3s ease-out' }}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      {children}
    </motion.div>
  );
};

export function Card3D({ children, className = '', style }) {
  return (
    <Card3DBase className={`bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden ${className}`} style={style}>
      {children}
    </Card3DBase>
  );
}

export function Card3DGlass({ children, className = '', style }) {
  return (
    <Card3DBase className={`bg-white/70 backdrop-blur-xl rounded-2xl shadow-xl border border-white/30 overflow-hidden ${className}`} style={style}>
      <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent pointer-events-none" />
      <div className="relative z-10">{children}</div>
    </Card3DBase>
  );
}

export function Card3DShine({ children, className = '', style }) {
  return (
    <Card3DBase className={`bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden relative ${className}`} style={style}>
      <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/20 to-transparent pointer-events-none" />
      {children}
    </Card3DBase>
  );
}

export function Card3DSpotlight({ children, className = '', style }) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <Card3DBase className={`bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden relative ${className}`} style={style}
      onMouseMove={handleMouseMove}>
      <motion.div
        className="absolute inset-0 pointer-events-none opacity-0 hover:opacity-100 transition-opacity duration-300"
        style={{
          background: `radial-gradient(400px circle at ${mousePos.x}px ${mousePos.y}px, rgba(99,102,241,0.08), transparent 60%)`,
        }}
      />
      {children}
    </Card3DBase>
  );
}

// ── 3D Button Components ──────────────────────────────────────
export function Button3D({ children, className = '', onClick, disabled }) {
  return (
    <motion.button
      className={`relative px-6 py-3 rounded-xl bg-brand-600 text-white font-medium shadow-lg
        hover:shadow-brand-500/30 transition-all duration-300 overflow-hidden ${className}`}
      whileHover={{ y: -2, boxShadow: '0 20px 40px rgba(99,102,241,0.3)' }}
      whileTap={{ y: 1 }}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </motion.button>
  );
}

export function Button3DRipple({ children, className = '', onClick }) {
  return (
    <motion.button
      className={`relative px-6 py-3 rounded-xl bg-brand-600 text-white font-medium overflow-hidden ${className}`}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
    >
      {children}
    </motion.button>
  );
}

// ── Motion Wrappers ───────────────────────────────────────────
export function MotionWrapper({ children, delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({ children, staggerDelay = 0.1 }) {
  return (
    <motion.div initial="hidden" animate="visible" variants={{
      hidden: { opacity: 0 },
      visible: { opacity: 1, transition: { staggerChildren: staggerDelay } }
    }}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children }) {
  return (
    <motion.div variants={{ hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } }}>
      {children}
    </motion.div>
  );
}

// ── Text Effects ──────────────────────────────────────────────
export function GradientText({ children, className = '', from = 'from-brand-600', to = 'to-indigo-600' }) {
  return (
    <span className={`bg-clip-text text-transparent bg-gradient-to-r ${from} ${to} ${className}`}>
      {children}
    </span>
  );
}

export function GlowText({ children, className = '' }) {
  return (
    <span className={`text-brand-600 drop-shadow-lg ${className}`}>
      {children}
    </span>
  );
}

export function TypewriterText({ text, speed = 50, className = '' }) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    let i = 0;
    setDisplayed('');
    const timer = setInterval(() => {
      if (i < text.length) { setDisplayed(prev => prev + text[i]); i++; }
      else clearInterval(timer);
    }, speed);
    return () => clearInterval(timer);
  }, [text, speed]);
  return <span className={className}>{displayed}<span className="animate-pulse">|</span></span>;
}

// ── Animated Counter ──────────────────────────────────────────
export function AnimatedCounter({ end, duration = 2, prefix = '', suffix = '' }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });

  useEffect(() => {
    if (!inView) return;
    let start = 0;
    const increment = end / (duration * 60);
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) { setCount(end); clearInterval(timer); }
      else setCount(Math.floor(start));
    }, 1000 / 60);
    return () => clearInterval(timer);
  }, [inView, end, duration]);

  return <span ref={ref}>{prefix}{count}{suffix}</span>;
}

// ── Scroll Reveal ─────────────────────────────────────────────
export function ScrollReveal({ children, direction = 'up', delay = 0, className = '' }) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-80px' });

  const directions = {
    up: { hidden: { opacity: 0, y: 40 }, visible: { opacity: 1, y: 0 } },
    down: { hidden: { opacity: 0, y: -40 }, visible: { opacity: 1, y: 0 } },
    left: { hidden: { opacity: 0, x: -40 }, visible: { opacity: 1, x: 0 } },
    right: { hidden: { opacity: 0, x: 40 }, visible: { opacity: 1, x: 0 } },
  };

  return (
    <motion.div
      ref={ref}
      className={className}
      initial={directions[direction].hidden}
      animate={isInView ? directions[direction].visible : directions[direction].hidden}
      transition={{ delay, duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      {children}
    </motion.div>
  );
}

// ── Badge Premium ─────────────────────────────────────────────
export function BadgePremium({ children, icon, className = '' }) {
  return (
    <motion.span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold
        bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-lg shadow-brand-500/30 ${className}`}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {icon && <span>{icon}</span>}
      {children}
    </motion.span>
  );
}

export function StatCard3D({ icon, label, value, color = 'brand', delay = 0 }) {
  const colors = {
    brand: 'from-brand-500/10 to-indigo-500/10 text-brand-600 border-brand-200',
    green: 'from-emerald-500/10 to-teal-500/10 text-emerald-600 border-emerald-200',
    amber: 'from-amber-500/10 to-orange-500/10 text-amber-600 border-amber-200',
    red: 'from-rose-500/10 to-pink-500/10 text-rose-600 border-rose-200',
    purple: 'from-purple-500/10 to-violet-500/10 text-purple-600 border-purple-200',
  };

  return (
    <ScrollReveal delay={delay}>
      <Card3DSpotlight className={`p-6 bg-gradient-to-br ${colors[color] || colors.brand} border`}>
        <div className="flex items-center gap-4">
          <div className="text-3xl">{icon}</div>
          <div>
            <p className="text-xs font-medium opacity-70 uppercase tracking-wider">{label}</p>
            <p className="text-2xl font-bold mt-0.5">{value}</p>
          </div>
        </div>
      </Card3DSpotlight>
    </ScrollReveal>
  );
}

// ── Modal Premium ─────────────────────────────────────────────
export function ModalPremium({ isOpen, onClose, title, children, size = 'md' }) {
  if (!isOpen) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl', xl: 'max-w-6xl' };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        className={`relative bg-white rounded-2xl shadow-2xl w-full ${sizes[size]} max-h-[90vh] overflow-hidden`}
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center text-xl text-gray-400 hover:text-gray-600">✕</button>
        </div>
        <div className="p-6 overflow-y-auto max-h-[70vh]">{children}</div>
      </motion.div>
    </motion.div>
  );
}

// ── Skeleton Loaders ──────────────────────────────────────────
export function SkeletonCard() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-4">
      <div className="animate-pulse space-y-3">
        <div className="h-4 bg-gray-200 rounded w-1/3" />
        <div className="h-8 bg-gray-200 rounded w-2/3" />
        <div className="h-4 bg-gray-200 rounded w-1/2" />
      </div>
    </div>
  );
}

export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }).map((_, i) => (
        <motion.div
          key={i}
          className="h-4 bg-gray-200 rounded"
          style={{ width: `${100 - i * 15}%` }}
          animate={{ opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  );
}

// ── Loading States ────────────────────────────────────────────
export function LoadingSpinner({ size = 'md', className = '' }) {
  const sizes = { sm: 'w-5 h-5', md: 'w-8 h-8', lg: 'w-12 h-12' };
  return (
    <div className={`${sizes[size]} ${className}`}>
      <motion.div className="w-full h-full border-3 border-brand-200 border-t-brand-600 rounded-full"
        animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="text-center py-16 px-6">
      <motion.div
        className="text-6xl mb-4"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', damping: 15, stiffness: 200 }}
      >
        {icon}
      </motion.div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-500 text-sm max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  );
}
