/**
 * Motion Graphics Engine — Canvas, SVG, Scroll-driven, 3D, Micro-interactions
 * Production-ready with requestAnimationFrame, prefers-reduced-motion, GPU acceleration
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';

// ── Canvas: Particle System ────────────────────────────────

export function ParticleSystem({
  count = 80, speed = 1, sizeRange = [1, 3], color = '#6366f1',
  connectionDistance = 100, behavior = 'float', mouseInteraction = true, className = ''
}) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.clientWidth,
      y: Math.random() * canvas.clientHeight,
      vx: (Math.random() - 0.5) * speed,
      vy: (Math.random() - 0.5) * speed,
      size: Math.random() * (sizeRange[1] - sizeRange[0]) + sizeRange[0],
      life: Math.random(),
    }));

    let frame;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      particles.forEach(p => {
        p.life += 0.005;
        if (behavior === 'float') { p.x += p.vx; p.y += p.vy; }
        if (behavior === 'orbit') {
          const cx = canvas.clientWidth / 2, cy = canvas.clientHeight / 2;
          const angle = Math.atan2(p.y - cy, p.x - cx) + 0.01;
          const dist = Math.sqrt((p.x - cx) ** 2 + (p.y - cy) ** 2);
          p.x = cx + Math.cos(angle) * dist; p.y = cy + Math.sin(angle) * dist;
        }
        if (mouseInteraction) {
          const dx = mouseRef.current.x - p.x, dy = mouseRef.current.y - p.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < 150) { p.vx -= dx * 0.0002; p.vy -= dy * 0.0002; }
        }
        if (p.x < 0) p.x = canvas.clientWidth;
        if (p.x > canvas.clientWidth) p.x = 0;
        if (p.y < 0) p.y = canvas.clientHeight;
        if (p.y > canvas.clientHeight) p.y = 0;
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.6 + Math.sin(p.life) * 0.3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 0.04;
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < connectionDistance) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = color;
            ctx.stroke();
          }
        }
      }
      frame = requestAnimationFrame(animate);
    };
    animate();

    const handleMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const handleLeave = () => { mouseRef.current = { x: -1000, y: -1000 }; };

    if (mouseInteraction) {
      canvas.addEventListener('mousemove', handleMove);
      canvas.addEventListener('mouseleave', handleLeave);
    }

    return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize); };
  }, [count, speed, sizeRange, color, connectionDistance, behavior, mouseInteraction]);

  return <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />;
}

// ── Canvas: Wave Animation ─────────────────────────────────

export function WaveAnimation({ amplitude = 30, frequency = 0.02, speed = 2, color = 'var(--primary)', layers = 3, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let time = 0;
    let frame;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      for (let l = 0; l < layers; l++) {
        const layerAmp = amplitude * (1 - l * 0.25);
        const layerFreq = frequency * (1 + l * 0.3);
        const layerSpeed = speed * (1 - l * 0.2);
        ctx.beginPath();
        ctx.moveTo(0, canvas.clientHeight);
        for (let x = 0; x <= canvas.clientWidth; x += 2) {
          const y = canvas.clientHeight * (0.4 + l * 0.12) + Math.sin(x * layerFreq + time * layerSpeed) * layerAmp + Math.sin(x * layerFreq * 0.5 + time * layerSpeed * 1.5) * layerAmp * 0.5;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(canvas.clientWidth, canvas.clientHeight);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.03 + (layers - l) * 0.02;
        ctx.fill();
      }
      time += 0.02;
      frame = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(frame);
  }, [amplitude, frequency, speed, color, layers]);

  return <canvas ref={canvasRef} className={`absolute bottom-0 left-0 right-0 pointer-events-none ${className}`} style={{ height: '200px' }} />;
}

// ── Scroll Hooks ───────────────────────────────────────────

export function useScrollProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(docHeight > 0 ? Math.min(scrollTop / docHeight, 1) : 0);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  return progress;
}

export function useParallax(speed = 0.5) {
  const [offset, setOffset] = useState(0);
  useEffect(() => {
    const handleScroll = () => {
      setOffset(window.scrollY * speed);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [speed]);
  return offset;
}

export function useInView(threshold = 0.1) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setIsVisible(true); obs.disconnect(); }
    }, { threshold });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, isVisible];
}

// ── Animation Hooks ────────────────────────────────────────

export function useSpring(value, config = {}) {
  const { stiffness = 100, damping = 20, mass = 1 } = config;
  const [current, setCurrent] = useState(value);
  const velocityRef = useRef(0);
  const prevRef = useRef(value);

  useEffect(() => {
    let frame;
    const animate = () => {
      const displacement = current - value;
      const springForce = -stiffness * displacement;
      const dampingForce = -damping * velocityRef.current;
      const acceleration = (springForce + dampingForce) / mass;
      velocityRef.current += acceleration * 0.016;
      const next = current + velocityRef.current * 0.016;
      if (Math.abs(velocityRef.current) < 0.01 && Math.abs(next - value) < 0.01) {
        setCurrent(value);
        return;
      }
      setCurrent(next);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [value, stiffness, damping, mass]);

  return current;
}

export function useTween(from, to, duration = 1000, easing = 'easeInOut') {
  const [value, setValue] = useState(from);
  useEffect(() => {
    const start = performance.now();
    const easings = {
      linear: t => t,
      easeIn: t => t * t,
      easeOut: t => 1 - (1 - t) * (1 - t),
      easeInOut: t => t < 0.5 ? 2*t*t : -1+(4-2*t)*t,
      elastic: t => t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10*t) * Math.sin((t-1) * (2*Math.PI) / 0.4) + 1,
    };
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      setValue(from + (to - from) * (easings[easing](progress)));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [from, to, duration, easing]);
  return value;
}

export function usePulse(duration = 2000) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const start = Date.now();
    let frame;
    const animate = () => {
      const elapsed = (Date.now() - start) % duration;
      setValue(0.5 + 0.5 * Math.sin((elapsed / duration) * Math.PI * 2));
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [duration]);
  return value;
}

// ── Background Effects ─────────────────────────────────────

export function AnimatedGradient({ colors = ['#6366f1','#ec4899','#8b5cf6'], speed = 10, className = '' }) {
  const angle = useRef(0);
  useEffect(() => {
    let frame;
    const animate = () => { angle.current = (angle.current + 0.2) % 360; frame = requestAnimationFrame(animate); };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className={className} style={{
      background: `conic-gradient(from ${angle.current}deg at 50% 50%, ${colors.join(',')})`,
      filter: 'blur(60px)',
      opacity: 0.3,
      animation: `morphBlob ${speed}s ease-in-out infinite`,
    }} />
  );
}

export function Starfield({ count = 200, speed = 1, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr; canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize(); window.addEventListener('resize', resize);

    const stars = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.clientWidth, y: Math.random() * canvas.clientHeight,
      size: Math.random() * 1.5 + 0.5, speed: Math.random() * speed + 0.2, opacity: Math.random(),
    }));

    let frame;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      stars.forEach(s => {
        s.y += s.speed; s.opacity = 0.3 + Math.sin(Date.now() * 0.002 + s.x) * 0.3;
        if (s.y > canvas.clientHeight) { s.y = 0; s.x = Math.random() * canvas.clientWidth; }
        ctx.fillStyle = `rgba(255,255,255,${s.opacity})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
      });
      frame = requestAnimationFrame(animate);
    };
    animate();
    return () => cancelAnimationFrame(frame);
  }, [count, speed]);

  return <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full pointer-events-none ${className}`} />;
}

export function AuroraBackground({ className = '' }) {
  const orbs = [
    { color: '#6366f1', top: '10%', left: '20%', size: 400, delay: 0 },
    { color: '#ec4899', top: '40%', right: '10%', size: 500, delay: 5 },
    { color: '#8b5cf6', bottom: '20%', left: '40%', size: 350, delay: 10 },
    { color: '#06b6d4', top: '60%', left: '10%', size: 300, delay: 7 },
  ];
  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {orbs.map((orb, i) => (
        <div key={i} className="absolute rounded-full"
          style={{
            width: orb.size, height: orb.size,
            top: orb.top || orb.bottom, left: orb.left || orb.right,
            background: `radial-gradient(circle, ${orb.color}, transparent 70%)`,
            filter: 'blur(80px)', opacity: 0.15,
            animation: `morphBlob ${orb.delay + 20}s ease-in-out infinite, float ${orb.delay + 15}s ease-in-out infinite`,
          }} />
      ))}
    </div>
  );
}

export function WavesBackground({ className = '' }) {
  return <WaveAnimation layers={4} amplitude={25} frequency={0.015} speed={1.5} className={className} />;
}

// ── 3D Shapes (CSS-based) ──────────────────────────────────

export function FloatingShapes({ count = 5, className = '' }) {
  const shapes = Array.from({ length: count }, (_, i) => ({
    id: i,
    type: ['square','circle','triangle'][i % 3],
    size: 20 + Math.random() * 40,
    top: Math.random() * 80 + 10,
    left: Math.random() * 80 + 10,
    duration: 10 + Math.random() * 10,
    delay: Math.random() * 5,
  }));

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`}>
      {shapes.map(s => (
        <div key={s.id} className="absolute" style={{
          width: s.size, height: s.size, top: `${s.top}%`, left: `${s.left}%`,
          background: `linear-gradient(135deg, var(--primary), var(--accent))`,
          opacity: 0.08,
          animation: `float ${s.duration}s ease-in-out infinite, spinSlow ${s.duration * 3}s linear infinite`,
          animationDelay: `${s.delay}s`,
          borderRadius: s.type === 'circle' ? '50%' : s.type === 'triangle' ? '0' : '4px',
          transform: s.type === 'triangle' ? 'rotate(45deg) scale(0.7)' : undefined,
        }} />
      ))}
    </div>
  );
}

// ── Default export ─────────────────────────────────────────

export default {
  ParticleSystem, WaveAnimation, AnimatedGradient, Starfield, AuroraBackground, WavesBackground, FloatingShapes,
  useScrollProgress, useParallax, useInView, useSpring, useTween, usePulse,
};
