/**
 * Enhanced Admin Components - Premium UI Elements
 *
 * Provides specialized admin components for the BookMe platform.
 * Uses the animation primitives from components-animations.jsx
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card3D, Card3DGlass, Card3DSpotlight, Card3DShine,
  Button3D, Button3DRipple, StaggerContainer, StaggerItem,
  GradientText, GlowText, AnimatedCounter, ScrollReveal,
  BadgePremium, StatCard3D, ModalPremium, EmptyState,
  LoadingSpinner, SkeletonCard, SkeletonText } from './components-animations.jsx';

import { api } from './utils/api-client.js';
import { useAuth } from './AuthContext.jsx';

// ═══════════════════════════════════════════════════════════════
// TEMPLATE GALLERY
// ═══════════════════════════════════════════════════════════════

const templates = [
  { id: 'modern', name: 'Modern Startup', desc: 'Clean and minimal design with gradient accents', preview: '🚀', colors: ['#6366f1', '#8b5cf6'], sections: ['hero', 'features', 'pricing', 'testimonials', 'cta'] },
  { id: 'corporate', name: 'Corporate Professional', desc: 'Business-focused layout with trust elements', preview: '🏢', colors: ['#1e40af', '#3b82f6'], sections: ['hero', 'about', 'services', 'team', 'contact'] },
  { id: 'ecommerce', name: 'E-Commerce Store', desc: 'Product showcase with shopping features', preview: '🛒', colors: ['#059669', '#10b981'], sections: ['hero', 'products', 'testimonials', 'pricing', 'faq'] },
  { id: 'saas', name: 'SaaS Product', desc: 'Software product landing with pricing tables', preview: '💻', colors: ['#7c3aed', '#a78bfa'], sections: ['hero', 'features', 'pricing', 'testimonials', 'faq'] },
  { id: 'agency', name: 'Digital Agency', desc: 'Creative agency portfolio showcase', preview: '🎨', colors: ['#db2777', '#ec4899'], sections: ['hero', 'portfolio', 'services', 'testimonials', 'contact'] },
  { id: 'coaching', name: 'Coaching & Course', desc: 'Personal brand with lead capture', preview: '🎯', colors: ['#d97706', '#f59e0b'], sections: ['hero', 'about', 'programs', 'testimonials', 'cta'] },
  { id: 'restaurant', name: 'Restaurant', desc: 'Food business with reservation', preview: '🍽️', colors: ['#dc2626', '#ef4444'], sections: ['hero', 'menu', 'gallery', 'testimonials', 'contact'] },
  { id: 'fitness', name: 'Fitness Studio', desc: 'Gym with class schedule and booking', preview: '💪', colors: ['#16a34a', '#22c55e'], sections: ['hero', 'classes', 'trainers', 'testimonials', 'contact'] },
];

export function TemplateGallery({ onSelect, onCreateBlank }) {
  const [selected, setSelected] = useState(null);
  const [hovered, setHovered] = useState(null);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900">Choose a Template</h3>
          <p className="text-sm text-gray-500">Start with a pre-built design and customize it</p>
        </div>
        <button onClick={onCreateBlank} className="btn-ghost text-sm">Create blank page</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {templates.map((t) => (
          <motion.div
            key={t.id}
            className={`relative rounded-2xl border-2 p-6 cursor-pointer transition-all duration-300 ${
              selected === t.id ? 'border-brand-500 shadow-lg shadow-brand-500/20' : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelected(t.id)}
            onMouseEnter={() => setHovered(t.id)}
            onMouseLeave={() => setHovered(null)}
            whileHover={{ y: -4 }}
            layout
          >
            <div className="text-5xl mb-3 text-center" style={{ filter: hovered === t.id ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.3s' }}>{t.preview}</div>
            <h4 className="font-semibold text-gray-900 text-center">{t.name}</h4>
            <p className="text-xs text-gray-500 text-center mt-1">{t.desc}</p>
            <div className="flex gap-1 mt-3 justify-center">
              {t.colors.map(c => <span key={c} className="w-4 h-4 rounded-full" style={{ backgroundColor: c }} />)}
            </div>
            {selected === t.id && (
              <motion.div className="absolute -top-2 -right-2 w-6 h-6 bg-brand-600 text-white rounded-full flex items-center justify-center text-xs"
                initial={{ scale: 0 }} animate={{ scale: 1 }}>✓</motion.div>
            )}
          </motion.div>
        ))}
      </div>
      <div className="flex justify-end gap-3 mt-6">
        <button onClick={onCreateBlank} className="btn-ghost">Cancel</button>
        <Button3D onClick={() => selected && onSelect(templates.find(t => t.id === selected))} disabled={!selected}>
          Use Template
        </Button3D>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// THEME EDITOR
// ═══════════════════════════════════════════════════════════════

const colorPresets = [
  { name: 'Ocean Blue', colors: { primary: '#3b82f6', secondary: '#1d4ed8', accent: '#06b6d4' } },
  { name: 'Forest Green', colors: { primary: '#10b981', secondary: '#059669', accent: '#84cc16' } },
  { name: 'Sunset Orange', colors: { primary: '#f97316', secondary: '#ea580c', accent: '#facc15' } },
  { name: 'Royal Purple', colors: { primary: '#8b5cf6', secondary: '#7c3aed', accent: '#ec4899' } },
  { name: 'Rose Pink', colors: { primary: '#ec4899', secondary: '#db2777', accent: '#f472b6' } },
  { name: 'Midnight', colors: { primary: '#1f2937', secondary: '#111827', accent: '#6366f1' } },
  { name: 'Warm Gold', colors: { primary: '#d97706', secondary: '#b45309', accent: '#fbbf24' } },
  { name: 'Teal Mint', colors: { primary: '#14b8a6', secondary: '#0d9488', accent: '#2dd4bf' } },
];

const fontFamilies = [
  { value: 'Inter', label: 'Inter', category: 'Sans-serif' },
  { value: 'Poppins', label: 'Poppins', category: 'Sans-serif' },
  { value: 'Roboto', label: 'Roboto', category: 'Sans-serif' },
  { value: 'Playfair Display', label: 'Playfair Display', category: 'Serif' },
  { value: 'Merriweather', label: 'Merriweather', category: 'Serif' },
  { value: 'Montserrat', label: 'Montserrat', category: 'Sans-serif' },
  { value: 'Open Sans', label: 'Open Sans', category: 'Sans-serif' },
  { value: 'Lato', label: 'Lato', category: 'Sans-serif' },
];

export function ThemeEditor({ page, onUpdate }) {
  const [theme, setTheme] = useState(page.theme || {
    primaryColor: '#6366f1',
    secondaryColor: '#8b5cf6',
    accentColor: '#06b6d4',
    fontFamily: 'Inter',
    headingFont: 'Poppins',
    borderRadius: '16px',
    buttonStyle: 'rounded',
    cardStyle: 'elevated',
    darkMode: false,
    customCSS: '',
  });

  const update = (key, value) => {
    const newTheme = { ...theme, [key]: value };
    setTheme(newTheme);
    onUpdate({ ...page, theme: newTheme });
  };

  return (
    <div className="space-y-6">
      {/* Color Presets */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Color Presets</label>
        <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
          {colorPresets.map(preset => (
            <motion.button
              key={preset.name}
              className="h-12 rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 transition-all"
              style={{
                background: `linear-gradient(135deg, ${preset.colors.primary}, ${preset.colors.secondary})`,
                borderColor: theme.primaryColor === preset.colors.primary ? '#6366f1' : 'transparent',
              }}
              onClick={() => {
                update('primaryColor', preset.colors.primary);
                update('secondaryColor', preset.colors.secondary);
                update('accentColor', preset.colors.accent);
              }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
            >
              <span className="text-[8px] text-white font-medium drop-shadow">{preset.name}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Custom Colors */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Custom Colors</label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { key: 'primaryColor', label: 'Primary', value: theme.primaryColor },
            { key: 'secondaryColor', label: 'Secondary', value: theme.secondaryColor },
            { key: 'accentColor', label: 'Accent', value: theme.accentColor },
          ].map(color => (
            <div key={color.key}>
              <label className="block text-xs font-medium text-gray-500 mb-1.5">{color.label}</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={color.value}
                  onChange={(e) => update(color.key, e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border-2 border-gray-200"
                />
                <input
                  type="text"
                  value={color.value}
                  onChange={(e) => update(color.key, e.target.value)}
                  className="input flex-1 text-sm font-mono"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typography */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Typography</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Body Font</label>
            <select value={theme.fontFamily} onChange={(e) => update('fontFamily', e.target.value)} className="input">
              {fontFamilies.map(f => <option key={f.value} value={f.value}>{f.label} ({f.category})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Heading Font</label>
            <select value={theme.headingFont} onChange={(e) => update('headingFont', e.target.value)} className="input">
              {fontFamilies.map(f => <option key={f.value} value={f.value}>{f.label} ({f.category})</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Layout Options */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Layout & Style</label>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Border Radius</label>
            <select value={theme.borderRadius} onChange={(e) => update('borderRadius', e.target.value)} className="input">
              <option value="0px">Sharp (0px)</option>
              <option value="8px">Small (8px)</option>
              <option value="16px">Medium (16px)</option>
              <option value="24px">Large (24px)</option>
              <option value="9999px">Pill (full)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Button Style</label>
            <select value={theme.buttonStyle} onChange={(e) => update('buttonStyle', e.target.value)} className="input">
              <option value="rounded">Rounded</option>
              <option value="sharp">Sharp</option>
              <option value="pill">Pill</option>
              <option value="3d">3D Raised</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Card Style</label>
            <select value={theme.cardStyle} onChange={(e) => update('cardStyle', e.target.value)} className="input">
              <option value="elevated">Elevated</option>
              <option value="flat">Flat</option>
              <option value="outlined">Outlined</option>
              <option value="glass">Glass</option>
            </select>
          </div>
        </div>
      </div>

      {/* Preview */}
      <div className="mt-8">
        <label className="block text-sm font-semibold text-gray-700 mb-3">Live Preview</label>
        <div className="rounded-2xl border-2 border-dashed border-gray-200 p-8" style={{ backgroundColor: theme.darkMode ? '#111827' : '#f9fafb' }}>
          <div className="max-w-lg mx-auto rounded-xl p-6" style={{ backgroundColor: theme.darkMode ? '#1f2937' : 'white', borderRadius: theme.borderRadius }}>
            <h2 className="text-2xl font-bold mb-2" style={{ fontFamily: theme.headingFont, color: theme.primaryColor }}>
              Your Headline Here
            </h2>
            <p className="text-sm mb-4" style={{ fontFamily: theme.fontFamily, color: theme.darkMode ? '#9ca3af' : '#6b7280' }}>
              This is how your content will look with the current theme settings.
            </p>
            <button className="px-6 py-2.5 text-white font-medium" style={{
              backgroundColor: theme.primaryColor,
              borderRadius: theme.buttonStyle === 'pill' ? '9999px' : theme.buttonStyle === 'sharp' ? '0px' : theme.borderRadius,
            }}>
              Call to Action
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ANIMATION PANEL
// ═══════════════════════════════════════════════════════════════

const animationPresets = [
  { id: 'none', name: 'None', desc: 'No animation' },
  { id: 'fade', name: 'Fade In', desc: 'Simple opacity transition' },
  { id: 'slideUp', name: 'Slide Up', desc: 'Enters from bottom' },
  { id: 'slideLeft', name: 'Slide Left', desc: 'Enters from right' },
  { id: 'slideRight', name: 'Slide Right', desc: 'Enters from left' },
  { id: 'scale', name: 'Scale', desc: 'Zoom in effect' },
  { id: 'bounce', name: 'Bounce', desc: 'Bouncy entrance' },
  { id: 'rotate', name: 'Rotate In', desc: 'Rotation entrance' },
  { id: 'blur', name: 'Blur In', desc: 'Blur to clear' },
  { id: 'flip', name: 'Flip', desc: '3D flip entrance' },
  { id: 'stagger', name: 'Stagger', desc: 'Sequential reveal' },
  { id: 'parallax', name: 'Parallax', desc: 'Scroll-based movement' },
];

const easingOptions = [
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'ease-in-out', label: 'Smooth' },
  { value: 'spring', label: 'Spring' },
  { value: 'bounce', label: 'Bounce' },
];

export function AnimationPanel({ page, onUpdate }) {
  const [animations, setAnimations] = useState(page.animations || {
    global: { enabled: true, preset: 'fade', easing: 'ease-out', duration: 0.6, staggerDelay: 0.1 },
    hero: { type: 'fadeUp' },
    features: { type: 'stagger', delay: 0.2 },
    pricing: { type: 'slideLeft' },
    testimonials: { type: 'slideRight' },
    cta: { type: 'scale' },
    counters: { type: 'countUp', triggerOn: 'viewport' },
  });

  const update = (section, key, value) => {
    const newAnimations = { ...animations, [section]: { ...animations[section], [key]: value } };
    setAnimations(newAnimations);
    onUpdate({ ...page, animations: newAnimations });
  };

  return (
    <div className="space-y-6">
      {/* Global Settings */}
      <div className="card">
        <h4 className="font-semibold text-gray-900 mb-4">Global Animation Settings</h4>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Preset</label>
            <select value={animations.global?.preset || 'fade'} onChange={(e) => update('global', 'preset', e.target.value)} className="input">
              {animationPresets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Easing</label>
            <select value={animations.global?.easing || 'ease-out'} onChange={(e) => update('global', 'easing', e.target.value)} className="input">
              {easingOptions.map(e => <option key={e.value} value={e.value}>{e.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Duration (s)</label>
            <input type="number" min="0.1" max="5" step="0.1" value={animations.global?.duration || 0.6}
              onChange={(e) => update('global', 'duration', parseFloat(e.target.value))} className="input" />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Stagger Delay (s)</label>
            <input type="number" min="0" max="2" step="0.05" value={animations.global?.staggerDelay || 0.1}
              onChange={(e) => update('global', 'staggerDelay', parseFloat(e.target.value))} className="input" />
          </div>
        </div>
      </div>

      {/* Per-Section Animation */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-3">Per-Section Animations</label>
        <div className="space-y-3">
          {Object.entries(animations).filter(([key]) => key !== 'global').map(([section, config]) => (
            <div key={section} className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50/50">
              <span className="text-lg capitalize min-w-[120px]">{section}</span>
              <select value={config.type || 'fade'} onChange={(e) => update(section, 'type', e.target.value)} className="input flex-1">
                {animationPresets.map(p => <option key={p.id} value={p.id}>{p.name} - {p.desc}</option>)}
              </select>
              <span className="text-xs text-gray-400">Delay: {config.delay || 0}s</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// ENHANCED SECTION EDITOR
// ═══════════════════════════════════════════════════════════════

export function EnhancedSectionEditor({ sections, onUpdate, onAdd }) {
  const [draggedId, setDraggedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showNewMenu, setShowNewMenu] = useState(false);

  const moveSection = (fromIndex, toIndex) => {
    const newSections = [...sections];
    const [moved] = newSections.splice(fromIndex, 1);
    newSections.splice(toIndex, 0, moved);
    onUpdate(newSections);
  };

  const duplicateSection = (section) => {
    const newSection = { ...section, id: `section_${Date.now()}`, title: `${section.title} (Copy)` };
    const index = sections.findIndex(s => s.id === section.id);
    const newSections = [...sections];
    newSections.splice(index + 1, 0, newSection);
    onUpdate(newSections);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Page Sections</h3>
        <div className="relative">
          <Button3DRipple onClick={() => setShowNewMenu(!showNewMenu)}>+ Add Section</Button3DRipple>
          <AnimatePresence>
            {showNewMenu && (
              <motion.div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 z-20 overflow-hidden"
                initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                {[
                  { type: 'hero', icon: '🎯', label: 'Hero Banner' },
                  { type: 'features', icon: '⚡', label: 'Features Grid' },
                  { type: 'about', icon: '📖', label: 'About Section' },
                  { type: 'services', icon: '🛠️', label: 'Services' },
                  { type: 'pricing', icon: '💰', label: 'Pricing Tables' },
                  { type: 'testimonials', icon: '⭐', label: 'Testimonials' },
                  { type: 'gallery', icon: '🖼️', label: 'Image Gallery' },
                  { type: 'faq', icon: '❓', label: 'FAQ Accordion' },
                  { type: 'team', icon: '👥', label: 'Team Members' },
                  { type: 'video', icon: '🎬', label: 'Video Section' },
                  { type: 'countdown', icon: '⏳', label: 'Countdown Timer' },
                  { type: 'cta', icon: '📢', label: 'Call to Action' },
                  { type: 'contact', icon: '📬', label: 'Contact Form' },
                  { type: 'counter', icon: '📊', label: 'Stats Counter' },
                  { type: 'booking', icon: '📅', label: 'Booking Form' },
                  { type: 'custom', icon: '🔧', label: 'Custom HTML' },
                ].map(item => (
                  <button key={item.type} onClick={() => { onAdd(item.type); setShowNewMenu(false); }}
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors">
                    <span>{item.icon}</span>
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {sections.map((section, index) => (
            <motion.div
              key={section.id}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              draggable
              onDragStart={() => setDraggedId(section.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { moveSection(sections.findIndex(s => s.id === section.id), sections.findIndex(s => s.id === draggedId)); setDraggedId(null); }}
              className={`group relative rounded-xl border transition-all ${
                editingId === section.id ? 'border-brand-500 shadow-md bg-brand-50/30' : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
            >
              <div className="flex items-center gap-3 p-4">
                <div className="cursor-grab text-gray-300 hover:text-gray-500">⋮⋮</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{getSectionIcon(section.type)}</span>
                    <span className="font-medium text-sm">{section.title}</span>
                  </div>
                  <span className="text-xs text-gray-400 capitalize">{section.type} section</span>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => setEditingId(editingId === section.id ? null : section.id)}
                    className="p-2 rounded-lg hover:bg-gray-100 text-xs">✏️</button>
                  <button onClick={() => duplicateSection(section)} className="p-2 rounded-lg hover:bg-gray-100 text-xs">📋</button>
                  <button onClick={() => { if (confirm('Delete this section?')) onUpdate(sections.filter(s => s.id !== section.id)); }}
                    className="p-2 rounded-lg hover:bg-red-50 text-xs text-red-500">🗑️</button>
                </div>
              </div>
              {editingId === section.id && (
                <motion.div className="px-4 pb-4 border-t border-gray-100 pt-3"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  <SectionPropertiesPanel section={section} onUpdate={(props) => {
                    onUpdate(sections.map(s => s.id === section.id ? { ...s, ...props } : s));
                  }} />
                </motion.div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function getSectionIcon(type) {
  const icons = { hero: '🎯', features: '⚡', about: '📖', services: '🛠️', pricing: '💰', testimonials: '⭐',
    gallery: '🖼️', faq: '❓', team: '👥', video: '🎬', countdown: '⏳', cta: '📢', contact: '📬', counter: '📊', booking: '📅', custom: '🔧' };
  return icons[type] || '📄';
}

function SectionPropertiesPanel({ section, onUpdate }) {
  const [props, setProps] = useState(section.props || {});
  const updateProp = (key, value) => {
    const newProps = { ...props, [key]: value };
    setProps(newProps);
    onUpdate({ props: newProps });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Section Title</label>
        <input value={section.title} onChange={(e) => onUpdate({ title: e.target.value })} className="input text-sm" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Background Color</label>
        <div className="flex items-center gap-2">
          <input type="color" value={props.backgroundColor || '#ffffff'} onChange={(e) => updateProp('backgroundColor', e.target.value)} className="w-8 h-8 rounded cursor-pointer border" />
          <input value={props.backgroundColor || '#ffffff'} onChange={(e) => updateProp('backgroundColor', e.target.value)} className="input flex-1 text-sm font-mono" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input type="checkbox" checked={props.hidden !== true} onChange={(e) => updateProp('hidden', !e.target.checked)} className="rounded" />
          <span className="text-gray-600">Visible</span>
        </label>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// FIELD TYPES DATA
// ═══════════════════════════════════════════════════════════════

export const fieldTypes = [
  { type: 'text', label: 'Text Input', icon: '📝', placeholder: 'John Doe' },
  { type: 'email', label: 'Email', icon: '📧', placeholder: 'john@example.com' },
  { type: 'phone', label: 'Phone', icon: '📱', placeholder: '+1 (555) 000-0000' },
  { type: 'number', label: 'Number', icon: '🔢', placeholder: '42' },
  { type: 'textarea', label: 'Textarea', icon: '📋', placeholder: 'Your message...' },
  { type: 'select', label: 'Dropdown', icon: '📋', placeholder: 'Select option' },
  { type: 'radio', label: 'Radio Buttons', icon: '🔘', placeholder: '' },
  { type: 'checkbox', label: 'Checkbox', icon: '☑️', placeholder: '' },
  { type: 'date', label: 'Date', icon: '📅', placeholder: '2024-01-01' },
  { type: 'time', label: 'Time', icon: '⏰', placeholder: '09:00' },
  { type: 'file', label: 'File Upload', icon: '📎', placeholder: '' },
  { type: 'url', label: 'URL', icon: '🔗', placeholder: 'https://' },
  { type: 'hidden', label: 'Hidden Field', icon: '👁️‍🗨️', placeholder: '' },
  { type: 'rating', label: 'Star Rating', icon: '⭐', placeholder: '' },
  { type: 'signature', label: 'Signature', icon: '✍️', placeholder: '' },
  { type: 'recaptcha', label: 'reCAPTCHA', icon: '🛡️', placeholder: '' },
];

// ═══════════════════════════════════════════════════════════════
// COUNTER MANAGER
// ═══════════════════════════════════════════════════════════════

export function CounterManager({ page, onUpdate }) {
  const [counters, setCounters] = useState(page.counters || [
    { id: 1, label: 'Happy Clients', value: 500, suffix: '+', icon: '😊', color: 'brand' },
    { id: 2, label: 'Projects Done', value: 1200, suffix: '+', icon: '✅', color: 'green' },
    { id: 3, label: 'Years Experience', value: 15, suffix: '+', icon: '🏆', color: 'amber' },
  ]);

  const updateCounter = (id, field, value) => {
    const newCounters = counters.map(c => c.id === id ? { ...c, [field]: value } : c);
    setCounters(newCounters);
    onUpdate({ ...page, counters: newCounters });
  };

  const addCounter = () => {
    const newCounter = { id: Date.now(), label: 'New Counter', value: 0, suffix: '', icon: '📊', color: 'brand' };
    const newCounters = [...counters, newCounter];
    setCounters(newCounters);
    onUpdate({ ...page, counters: newCounters });
  };

  const removeCounter = (id) => {
    const newCounters = counters.filter(c => c.id !== id);
    setCounters(newCounters);
    onUpdate({ ...page, counters: newCounters });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Counters</h3>
        <button onClick={addCounter} className="btn-ghost text-sm">+ Add Counter</button>
      </div>
      <div className="space-y-3">
        <AnimatePresence>
          {counters.map(counter => (
            <motion.div key={counter.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="card p-4">
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Icon</label>
                  <input value={counter.icon} onChange={(e) => updateCounter(counter.id, 'icon', e.target.value)}
                    className="input text-lg text-center" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-gray-500 mb-1">Label</label>
                  <input value={counter.label} onChange={(e) => updateCounter(counter.id, 'label', e.target.value)} className="input" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Value</label>
                  <input type="number" value={counter.value} onChange={(e) => updateCounter(counter.id, 'value', parseInt(e.target.value) || 0)} className="input" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Suffix</label>
                  <input value={counter.suffix} onChange={(e) => updateCounter(counter.id, 'suffix', e.target.value)} className="input text-center" placeholder="+" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Color</label>
                  <select value={counter.color} onChange={(e) => updateCounter(counter.id, 'color', e.target.value)} className="input">
                    <option value="brand">Blue</option>
                    <option value="green">Green</option>
                    <option value="amber">Orange</option>
                    <option value="red">Red</option>
                    <option value="purple">Purple</option>
                  </select>
                </div>
              </div>
              <button onClick={() => removeCounter(counter.id)} className="text-red-500 text-xs mt-2 hover:underline">Remove</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// FAQ MANAGER
// ═══════════════════════════════════════════════════════════════

export function FaqManager({ page, onUpdate }) {
  const [faqs, setFaqs] = useState(page.faqs || [
    { id: 1, question: 'How quickly can you deliver?', answer: 'Most projects are completed within 2-4 weeks depending on complexity.' },
    { id: 2, question: 'Do you offer support after launch?', answer: 'Yes, we provide 30 days of free support and optional maintenance plans.' },
    { id: 3, question: 'What is your pricing model?', answer: 'We offer fixed-price projects, hourly rates, and retainer models.' },
  ]);

  const updateFaq = (id, field, value) => {
    const newFaqs = faqs.map(f => f.id === id ? { ...f, [field]: value } : f);
    setFaqs(newFaqs);
    onUpdate({ ...page, faqs: newFaqs });
  };

  const addFaq = () => {
    const newFaq = { id: Date.now(), question: 'New Question?', answer: 'Answer here...' };
    const newFaqs = [...faqs, newFaq];
    setFaqs(newFaqs);
    onUpdate({ ...page, faqs: newFaqs });
  };

  const removeFaq = (id) => {
    const newFaqs = faqs.filter(f => f.id !== id);
    setFaqs(newFaqs);
    onUpdate({ ...page, faqs: newFaqs });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">FAQ Items</h3>
        <button onClick={addFaq} className="btn-ghost text-sm">+ Add FAQ</button>
      </div>
      <div className="space-y-3">
        <AnimatePresence>
          {faqs.map((faq, index) => (
            <motion.div key={faq.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">#{index + 1}</span>
              </div>
              <input value={faq.question} onChange={(e) => updateFaq(faq.id, 'question', e.target.value)}
                placeholder="Question" className="input mb-2 text-sm font-medium" />
              <textarea value={faq.answer} onChange={(e) => updateFaq(faq.id, 'answer', e.target.value)}
                placeholder="Answer" rows={2} className="input text-sm" />
              <button onClick={() => removeFaq(faq.id)} className="text-red-500 text-xs mt-2 hover:underline">Remove</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PRICING MANAGER
// ═══════════════════════════════════════════════════════════════

export function PricingManager({ page, onUpdate }) {
  const [plans, setPlans] = useState(page.pricingPlans || [
    { id: 1, name: 'Starter', price: '29', period: '/month', features: ['5 Projects', '10GB Storage', 'Email Support', 'Basic Analytics'], highlighted: false, ctaText: 'Get Started' },
    { id: 2, name: 'Professional', price: '79', period: '/month', features: ['25 Projects', '50GB Storage', 'Priority Support', 'Advanced Analytics', 'API Access'], highlighted: true, ctaText: 'Start Free Trial' },
    { id: 3, name: 'Enterprise', price: '199', period: '/month', features: ['Unlimited Projects', '500GB Storage', '24/7 Support', 'Custom Analytics', 'API Access', 'Dedicated Manager'], highlighted: false, ctaText: 'Contact Sales' },
  ]);

  const updatePlan = (id, field, value) => {
    const newPlans = plans.map(p => p.id === id ? { ...p, [field]: value } : p);
    setPlans(newPlans);
    onUpdate({ ...page, pricingPlans: newPlans });
  };

  const addPlan = () => {
    const newPlan = { id: Date.now(), name: 'New Plan', price: '49', period: '/month', features: ['Feature 1', 'Feature 2'], highlighted: false, ctaText: 'Get Started' };
    const newPlans = [...plans, newPlan];
    setPlans(newPlans);
    onUpdate({ ...page, pricingPlans: newPlans });
  };

  const removePlan = (id) => {
    const newPlans = plans.filter(p => p.id !== id);
    setPlans(newPlans);
    onUpdate({ ...page, pricingPlans: newPlans });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Pricing Plans</h3>
        <button onClick={addPlan} className="btn-ghost text-sm">+ Add Plan</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {plans.map(plan => (
          <div key={plan.id} className={`card p-5 relative ${plan.highlighted ? 'ring-2 ring-brand-500' : ''}`}>
            {plan.highlighted && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white text-xs px-3 py-1 rounded-full">Popular</span>}
            <input value={plan.name} onChange={(e) => updatePlan(plan.id, 'name', e.target.value)}
              className="font-bold text-lg bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full mb-1" />
            <div className="flex items-baseline gap-1 mb-4">
              <span className="text-3xl font-bold text-brand-600">$</span>
              <input value={plan.price} onChange={(e) => updatePlan(plan.id, 'price', e.target.value)}
                className="text-3xl font-bold text-brand-600 w-20 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none" />
              <span className="text-gray-500">{plan.period}</span>
            </div>
            <div className="space-y-2 mb-4">
              {plan.features.map((feature, idx) => (
                <div key={idx} className="flex items-center gap-2 text-sm">
                  <span className="text-green-500">✓</span>
                  <input value={feature} onChange={(e) => {
                    const newFeatures = [...plan.features];
                    newFeatures[idx] = e.target.value;
                    updatePlan(plan.id, 'features', newFeatures);
                  }} className="flex-1 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none" />
                </div>
              ))}
              <button onClick={() => updatePlan(plan.id, 'features', [...plan.features, 'New Feature'])} className="text-xs text-brand-600 hover:underline">+ Add feature</button>
            </div>
            <input value={plan.ctaText} onChange={(e) => updatePlan(plan.id, 'ctaText', e.target.value)}
              className="input text-sm text-center font-medium" />
            <button onClick={() => removePlan(plan.id)} className="text-red-500 text-xs mt-3 hover:underline block mx-auto">Remove plan</button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// GALLERY MANAGER
// ═══════════════════════════════════════════════════════════════

export function GalleryManager({ page, onUpdate }) {
  const [images, setImages] = useState(page.galleryImages || []);
  const { admin } = useAuth();

  const addImage = () => {
    const newImage = { id: Date.now(), url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600', alt: 'Gallery Image', caption: '' };
    const newImages = [...images, newImage];
    setImages(newImages);
    onUpdate({ ...page, galleryImages: newImages });
  };

  const updateImage = (id, field, value) => {
    const newImages = images.map(img => img.id === id ? { ...img, [field]: value } : img);
    setImages(newImages);
    onUpdate({ ...page, galleryImages: newImages });
  };

  const removeImage = (id) => {
    const newImages = images.filter(img => img.id !== id);
    setImages(newImages);
    onUpdate({ ...page, galleryImages: newImages });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Gallery Images ({images.length})</h3>
        <button onClick={addImage} className="btn-ghost text-sm">+ Add Image</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <AnimatePresence>
          {images.map(image => (
            <motion.div key={image.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="group relative rounded-xl overflow-hidden border border-gray-200 aspect-video">
              <img src={image.url} alt={image.alt} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <button onClick={() => {
                  const url = prompt('Image URL:', image.url);
                  if (url !== null) updateImage(image.id, 'url', url);
                }} className="p-2 bg-white rounded-lg text-sm hover:bg-gray-100">✏️</button>
                <button onClick={() => removeImage(image.id)} className="p-2 bg-white rounded-lg text-sm hover:bg-gray-100 text-red-500">🗑️</button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TEAM MANAGER
// ═══════════════════════════════════════════════════════════════

export function TeamManager({ page, onUpdate }) {
  const [members, setMembers] = useState(page.teamMembers || [
    { id: 1, name: 'Sarah Johnson', role: 'CEO & Founder', bio: 'Visionary leader with 15+ years of experience.', photo: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300' },
    { id: 2, name: 'Michael Chen', role: 'CTO', bio: 'Tech innovator and architect.', photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300' },
    { id: 3, name: 'Emily Davis', role: 'Design Lead', bio: 'Award-winning UX designer.', photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=300' },
  ]);

  const updateMember = (id, field, value) => {
    const newMembers = members.map(m => m.id === id ? { ...m, [field]: value } : m);
    setMembers(newMembers);
    onUpdate({ ...page, teamMembers: newMembers });
  };

  const addMember = () => {
    const newMember = { id: Date.now(), name: 'New Member', role: 'Role', bio: 'Bio', photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300' };
    const newMembers = [...members, newMember];
    setMembers(newMembers);
    onUpdate({ ...page, teamMembers: newMembers });
  };

  const removeMember = (id) => {
    const newMembers = members.filter(m => m.id !== id);
    setMembers(newMembers);
    onUpdate({ ...page, teamMembers: newMembers });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Team Members</h3>
        <button onClick={addMember} className="btn-ghost text-sm">+ Add Member</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence>
          {members.map(member => (
            <motion.div key={member.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="card p-5">
              <div className="flex items-center gap-4 mb-3">
                <img src={member.photo} alt={member.name} className="w-14 h-14 rounded-full object-cover" />
                <div>
                  <input value={member.name} onChange={(e) => updateMember(member.id, 'name', e.target.value)}
                    className="font-semibold text-sm bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full" />
                  <input value={member.role} onChange={(e) => updateMember(member.id, 'role', e.target.value)}
                    className="text-xs text-gray-500 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full" />
                </div>
              </div>
              <input value={member.bio} onChange={(e) => updateMember(member.id, 'bio', e.target.value)}
                className="text-sm text-gray-600 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full mb-2" />
              <input value={member.photo} onChange={(e) => updateMember(member.id, 'photo', e.target.value)}
                className="text-xs text-gray-400 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full font-mono" placeholder="Photo URL" />
              <button onClick={() => removeMember(member.id)} className="text-red-500 text-xs mt-2 hover:underline">Remove</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// TESTIMONIAL MANAGER
// ═══════════════════════════════════════════════════════════════

export function TestimonialManager({ page, onUpdate }) {
  const [testimonials, setTestimonials] = useState(page.testimonials || [
    { id: 1, name: 'Alex Thompson', role: 'CEO, TechCorp', content: 'Outstanding work! The platform transformed our online presence completely.', rating: 5, photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100' },
    { id: 2, name: 'Lisa Park', role: 'Marketing Director', content: 'Professional, responsive, and delivered beyond expectations. Highly recommend!', rating: 5, photo: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100' },
    { id: 3, name: 'James Wilson', role: 'Founder, StartupXYZ', content: 'The booking system alone saved us hours every week. Game changer for our business.', rating: 5, photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=100' },
  ]);

  const updateTestimonial = (id, field, value) => {
    const newTestimonials = testimonials.map(t => t.id === id ? { ...t, [field]: value } : t);
    setTestimonials(newTestimonials);
    onUpdate({ ...page, testimonials: newTestimonials });
  };

  const addTestimonial = () => {
    const newTestimonial = { id: Date.now(), name: 'Client Name', role: 'Title', content: 'Testimonial text...', rating: 5, photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100' };
    const newTestimonials = [...testimonials, newTestimonial];
    setTestimonials(newTestimonials);
    onUpdate({ ...page, testimonials: newTestimonials });
  };

  const removeTestimonial = (id) => {
    const newTestimonials = testimonials.filter(t => t.id !== id);
    setTestimonials(newTestimonials);
    onUpdate({ ...page, testimonials: newTestimonials });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Testimonials</h3>
        <button onClick={addTestimonial} className="btn-ghost text-sm">+ Add Testimonial</button>
      </div>
      <div className="space-y-3">
        <AnimatePresence>
          {testimonials.map(testimonial => (
            <motion.div key={testimonial.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="card p-5">
              <div className="flex items-start gap-4">
                <img src={testimonial.photo} alt={testimonial.name} className="w-12 h-12 rounded-full object-cover" />
                <div className="flex-1">
                  <input value={testimonial.name} onChange={(e) => updateTestimonial(testimonial.id, 'name', e.target.value)}
                    className="font-semibold text-sm bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none" />
                  <input value={testimonial.role} onChange={(e) => updateTestimonial(testimonial.id, 'role', e.target.value)}
                    className="text-xs text-gray-500 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none" />
                  <textarea value={testimonial.content} onChange={(e) => updateTestimonial(testimonial.id, 'content', e.target.value)}
                    rows={2} className="input text-sm mt-2" />
                  <div className="flex items-center gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button key={star} onClick={() => updateTestimonial(testimonial.id, 'rating', star)}
                        className={`text-lg ${star <= testimonial.rating ? 'text-amber-400' : 'text-gray-300'}`}>★</button>
                    ))}
                  </div>
                </div>
                <button onClick={() => removeTestimonial(testimonial.id)} className="text-red-500 text-xs hover:underline">Remove</button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// POPUP MANAGER
// ═══════════════════════════════════════════════════════════════

export function PopupManager({ page, onUpdate }) {
  const [popups, setPopups] = useState(page.popups || []);

  const updatePopup = (id, field, value) => {
    const newPopups = popups.map(p => p.id === id ? { ...p, [field]: value } : p);
    setPopups(newPopups);
    onUpdate({ ...page, popups: newPopups });
  };

  const addPopup = () => {
    const newPopup = {
      id: Date.now(), type: 'exit_intent', title: 'Special Offer!',
      content: 'Get 20% off your first booking. Use code: WELCOME20',
      buttonText: 'Claim Offer', triggerAfter: 3000, showOnce: true, enabled: true,
    };
    const newPopups = [...popups, newPopup];
    setPopups(newPopups);
    onUpdate({ ...page, popups: newPopups });
  };

  const removePopup = (id) => {
    const newPopups = popups.filter(p => p.id !== id);
    setPopups(newPopups);
    onUpdate({ ...page, popups: newPopups });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-900">Popups & Overlays</h3>
        <button onClick={addPopup} className="btn-ghost text-sm">+ Add Popup</button>
      </div>
      <div className="space-y-4">
        <AnimatePresence>
          {popups.map(popup => (
            <motion.div key={popup.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <select value={popup.type} onChange={(e) => updatePopup(popup.id, 'type', e.target.value)} className="input text-sm">
                  <option value="exit_intent">Exit Intent</option>
                  <option value="time_delay">Time Delay</option>
                  <option value="scroll">On Scroll</option>
                  <option value="click">On Click</option>
                </select>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={popup.enabled} onChange={(e) => updatePopup(popup.id, 'enabled', e.target.checked)}
                    className="rounded" />
                  <span>Enabled</span>
                </label>
              </div>
              <input value={popup.title} onChange={(e) => updatePopup(popup.id, 'title', e.target.value)}
                placeholder="Popup Title" className="input mb-2 font-semibold" />
              <textarea value={popup.content} onChange={(e) => updatePopup(popup.id, 'content', e.target.value)}
                placeholder="Popup content..." rows={2} className="input mb-2 text-sm" />
              <div className="flex items-center gap-4">
                <input value={popup.buttonText} onChange={(e) => updatePopup(popup.id, 'buttonText', e.target.value)}
                  placeholder="Button text" className="input text-sm" />
                <input type="number" value={popup.triggerAfter} onChange={(e) => updatePopup(popup.id, 'triggerAfter', parseInt(e.target.value))}
                  placeholder="Delay (ms)" className="input text-sm w-28" />
                <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="checkbox" checked={popup.showOnce} onChange={(e) => updatePopup(popup.id, 'showOnce', e.target.checked)}
                    className="rounded" />
                  Show once
                </label>
              </div>
              <button onClick={() => removePopup(popup.id)} className="text-red-500 text-xs mt-3 hover:underline">Remove popup</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// VIDEO SECTION EDITOR
// ═══════════════════════════════════════════════════════════════

export function VideoSectionEditor({ section, onUpdate }) {
  const [props, setProps] = useState(section.props || { videoUrl: '', autoplay: false, loop: true, muted: true, controls: true, overlay: true, overlayOpacity: 50 });

  const update = (key, value) => {
    const newProps = { ...props, [key]: value };
    setProps(newProps);
    onUpdate({ ...section, props: newProps });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Video URL (YouTube/Vimeo)</label>
        <input value={props.videoUrl} onChange={(e) => update('videoUrl', e.target.value)}
          placeholder="https://youtube.com/watch?v=..." className="input" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { key: 'autoplay', label: 'Autoplay' },
          { key: 'loop', label: 'Loop' },
          { key: 'muted', label: 'Muted' },
          { key: 'controls', label: 'Show Controls' },
        ].map(opt => (
          <label key={opt.key} className="flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={props[opt.key]} onChange={(e) => update(opt.key, e.target.checked)}
              className="rounded" />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Overlay Opacity: {props.overlayOpacity}%</label>
        <input type="range" min="0" max="100" value={props.overlayOpacity} onChange={(e) => update('overlayOpacity', parseInt(e.target.value))}
          className="w-full" />
        <label className="flex items-center gap-2 text-sm mt-2">
          <input type="checkbox" checked={props.overlay} onChange={(e) => update('overlay', e.target.checked)} className="rounded" />
          <span>Show dark overlay</span>
        </label>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// COUNTDOWN SECTION EDITOR
// ═══════════════════════════════════════════════════════════════

export function CountdownSectionEditor({ section, onUpdate }) {
  const [props, setProps] = useState(section.props || { targetDate: '', title: 'Limited Time Offer', subtitle: 'Offer ends when the countdown reaches zero!' });

  const update = (key, value) => {
    const newProps = { ...props, [key]: value };
    setProps(newProps);
    onUpdate({ ...section, props: newProps });
  };

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Countdown Title</label>
        <input value={props.title} onChange={(e) => update('title', e.target.value)} className="input" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Subtitle</label>
        <input value={props.subtitle} onChange={(e) => update('subtitle', e.target.value)} className="input" />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Target Date & Time</label>
        <input type="datetime-local" value={props.targetDate} onChange={(e) => update('targetDate', e.target.value)} className="input" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// CUSTOM CODE EDITOR
// ═══════════════════════════════════════════════════════════════

export function CustomCodeEditor({ page, onUpdate }) {
  const [customCode, setCustomCode] = useState(page.customCode || { head: '', bodyEnd: '', css: '', js: '' });

  const update = (key, value) => {
    const newCode = { ...customCode, [key]: value };
    setCustomCode(newCode);
    onUpdate({ ...page, customCode: newCode });
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Custom CSS</label>
        <p className="text-xs text-gray-500 mb-2">Add custom styles that apply to this page only.</p>
        <textarea value={customCode.css} onChange={(e) => update('css', e.target.value)} rows={8}
          className="input font-mono text-sm" placeholder=".custom-class { color: #6366f1; }" />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Custom JavaScript</label>
        <p className="text-xs text-gray-500 mb-2">Add custom JavaScript at the end of the page body.</p>
        <textarea value={customCode.js} onChange={(e) => update('js', e.target.value)} rows={8}
          className="input font-mono text-sm" placeholder="console.log('Hello!');" />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Head HTML</label>
        <p className="text-xs text-gray-500 mb-2">Inject code into the page &lt;head&gt; tag (meta tags, tracking, etc.).</p>
        <textarea value={customCode.head} onChange={(e) => update('head', e.target.value)} rows={4}
          className="input font-mono text-sm" placeholder="<!-- Analytics, meta tags -->" />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">End Body HTML</label>
        <p className="text-xs text-gray-500 mb-2">Inject code just before &lt;/body&gt;.</p>
        <textarea value={customCode.bodyEnd} onChange={(e) => update('bodyEnd', e.target.value)} rows={4}
          className="input font-mono text-sm" placeholder="<!-- Chat widgets, scripts -->" />
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SEO EDITOR
// ═══════════════════════════════════════════════════════════════

export function SeoEditor({ page, onUpdate }) {
  const [seo, setSeo] = useState(page.seo || {
    title: page.title || '',
    description: '',
    keywords: '',
    ogImage: '',
    canonicalUrl: '',
    robots: 'index, follow',
    structuredData: true,
  });

  const update = (key, value) => {
    const newSeo = { ...seo, [key]: value };
    setSeo(newSeo);
    onUpdate({ ...page, seo: newSeo });
  };

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Page Title</label>
        <input value={seo.title} onChange={(e) => update('title', e.target.value)} className="input"
          placeholder="Your Page Title" maxLength={60} />
        <p className="text-xs text-gray-400 mt-1">{seo.title.length}/60 characters</p>
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Meta Description</label>
        <textarea value={seo.description} onChange={(e) => update('description', e.target.value)} className="input"
          rows={3} placeholder="A compelling description for search engines..." maxLength={160} />
        <p className="text-xs text-gray-400 mt-1">{seo.description.length}/160 characters</p>
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Keywords</label>
        <input value={seo.keywords} onChange={(e) => update('keywords', e.target.value)} className="input"
          placeholder="keyword1, keyword2, keyword3" />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Open Graph Image URL</label>
        <input value={seo.ogImage} onChange={(e) => update('ogImage', e.target.value)} className="input"
          placeholder="https://..." />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Canonical URL</label>
        <input value={seo.canonicalUrl} onChange={(e) => update('canonicalUrl', e.target.value)} className="input"
          placeholder="https://yourdomain.com/your-page" />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-1">Robots</label>
        <select value={seo.robots} onChange={(e) => update('robots', e.target.value)} className="input">
          <option value="index, follow">Index, Follow</option>
          <option value="index, nofollow">Index, No Follow</option>
          <option value="noindex, follow">No Index, Follow</option>
          <option value="noindex, nofollow">No Index, No Follow</option>
        </select>
      </div>
      <div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={seo.structuredData} onChange={(e) => update('structuredData', e.target.checked)}
            className="rounded" />
          <span className="text-sm font-medium">Generate Structured Data (JSON-LD)</span>
        </label>
        <p className="text-xs text-gray-500 mt-1 ml-6">Automatically add schema.org structured data for rich search results.</p>
      </div>

      {/* Preview */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">Google Preview</label>
        <div className="bg-white border border-gray-200 rounded-xl p-4 max-w-lg">
          <p className="text-blue-600 text-lg font-medium hover:underline cursor-pointer mb-0.5">{seo.title || 'Your Page Title'}</p>
          <p className="text-green-700 text-sm mb-1">{window.location.origin}/{page.slug || 'your-page'}</p>
          <p className="text-gray-600 text-sm line-clamp-2">{seo.description || 'Your page description will appear here...'}</p>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// FORM BUILDER
// ═══════════════════════════════════════════════════════════════

export function FormBuilder({ form, onUpdate }) {
  const [fields, setFields] = useState(form.fields || []);
  const [draggedIdx, setDraggedIdx] = useState(null);

  useEffect(() => { onUpdate({ ...form, fields }); }, [fields]);

  const addField = (type) => {
    const newField = {
      id: `field_${Date.now()}`,
      type,
      label: fieldTypes.find(f => f.type === type)?.label || type,
      placeholder: fieldTypes.find(f => f.type === type)?.placeholder || '',
      required: false,
      options: type === 'select' ? ['Option 1', 'Option 2', 'Option 3'] : undefined,
    };
    setFields([...fields, newField]);
  };

  const updateField = (id, key, value) => {
    setFields(fields.map(f => f.id === id ? { ...f, [key]: value } : f));
  };

  const removeField = (id) => {
    setFields(fields.filter(f => f.id !== id));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Form Fields ({fields.length})</h3>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        {fieldTypes.map(ft => (
          <button key={ft.type} onClick={() => addField(ft.type)}
            className="px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium hover:border-brand-300 hover:bg-brand-50 transition-colors flex items-center gap-1">
            <span>{ft.icon}</span> {ft.label}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        <AnimatePresence>
          {fields.map((field, index) => (
            <motion.div key={field.id} layout draggable
              onDragStart={() => setDraggedIdx(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                const newFields = [...fields];
                const [moved] = newFields.splice(draggedIdx, 1);
                newFields.splice(index, 0, moved);
                setFields(newFields);
                setDraggedIdx(null);
              }}
              className="card p-4 flex items-center gap-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="cursor-grab text-gray-300">⋮⋮</div>
              <div className="flex-1">
                <input value={field.label} onChange={(e) => updateField(field.id, 'label', e.target.value)}
                  className="font-medium text-sm bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full mb-1" />
                <input value={field.placeholder} onChange={(e) => updateField(field.id, 'placeholder', e.target.value)}
                  className="text-xs text-gray-500 bg-transparent border-b border-transparent hover:border-gray-200 focus:border-brand-500 outline-none w-full" placeholder="Placeholder..." />
              </div>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input type="checkbox" checked={field.required} onChange={(e) => updateField(field.id, 'required', e.target.checked)} className="rounded" />
                Req
              </label>
              <button onClick={() => removeField(field.id)} className="text-red-500 text-xs hover:underline">Remove</button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// MEDIA LIBRARY
// ═══════════════════════════════════════════════════════════════

export function MediaLibrary() {
  const [images, setImages] = useState([
    { id: 1, url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?w=400', name: 'office-1.jpg', size: '124KB' },
    { id: 2, url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400', name: 'team.jpg', size: '98KB' },
    { id: 3, url: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=400', name: 'meeting.jpg', size: '156KB' },
    { id: 4, url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400', name: 'analytics.jpg', size: '203KB' },
    { id: 5, url: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=400', name: 'dev.jpg', size: '87KB' },
    { id: 6, url: 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400', name: 'business.jpg', size: '112KB' },
  ]);

  const [view, setView] = useState('grid');

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-gray-900">Media Library ({images.length} files)</h3>
        <div className="flex items-center gap-2">
          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <button onClick={() => setView('grid')} className={`px-3 py-1.5 text-xs ${view === 'grid' ? 'bg-brand-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>⊞ Grid</button>
            <button onClick={() => setView('list')} className={`px-3 py-1.5 text-xs ${view === 'list' ? 'bg-brand-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>☰ List</button>
          </div>
          <button className="btn-ghost text-sm">+ Upload</button>
        </div>
      </div>
      {view === 'grid' ? (
        <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {images.map(img => (
            <div key={img.id} className="group relative aspect-square rounded-xl overflow-hidden border border-gray-200 cursor-pointer hover:shadow-md transition-all">
              <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="text-white text-xs">{img.name}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-gray-200 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="bg-gray-50">
              <th className="text-left px-4 py-2 font-medium">Image</th>
              <th className="text-left px-4 py-2 font-medium">Name</th>
              <th className="text-left px-4 py-2 font-medium">Size</th>
            </tr></thead>
            <tbody>
              {images.map(img => (
                <tr key={img.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-2"><img src={img.url} alt="" className="w-10 h-10 rounded object-cover" /></td>
                  <td className="px-4 py-2">{img.name}</td>
                  <td className="px-4 py-2 text-gray-500">{img.size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// NEW SECTION TYPE MODAL
// ═══════════════════════════════════════════════════════════════

export function NewSectionTypeModal({ onClose, onSelect }) {
  const categories = [
    { name: 'Layout', items: [
      { type: 'hero', icon: '🎯', label: 'Hero Banner', desc: 'Full-width headline with CTA' },
      { type: 'two-column', icon: '📐', label: 'Two Column', desc: 'Split content layout' },
      { type: 'three-column', icon: '📊', label: 'Three Column', desc: 'Triple content grid' },
      { type: 'full-width', icon: '📏', label: 'Full Width', desc: 'Full-width content block' },
    ]},
    { name: 'Content', items: [
      { type: 'features', icon: '⚡', label: 'Features', desc: 'Feature highlight cards' },
      { type: 'services', icon: '🛠️', label: 'Services', desc: 'Service offerings' },
      { type: 'about', icon: '📖', label: 'About', desc: 'About your business' },
      { type: 'text', icon: '📝', label: 'Rich Text', desc: 'Custom text content' },
    ]},
    { name: 'Interactive', items: [
      { type: 'pricing', icon: '💰', label: 'Pricing', desc: 'Pricing tables' },
      { type: 'testimonials', icon: '⭐', label: 'Testimonials', desc: 'Client reviews carousel' },
      { type: 'faq', icon: '❓', label: 'FAQ', desc: 'Accordion FAQ section' },
      { type: 'booking', icon: '📅', label: 'Booking', desc: 'Appointment booking form' },
    ]},
    { name: 'Media', items: [
      { type: 'gallery', icon: '🖼️', label: 'Gallery', desc: 'Image/video gallery' },
      { type: 'video', icon: '🎬', label: 'Video', desc: 'Embedded video player' },
      { type: 'countdown', icon: '⏳', label: 'Countdown', desc: 'Countdown timer' },
      { type: 'counter', icon: '📊', label: 'Statistics', desc: 'Animated counters' },
    ]},
  ];

  return (
    <ModalPremium isOpen={true} onClose={onClose} title="Add New Section" size="lg">
      <div className="space-y-6">
        {categories.map(cat => (
          <div key={cat.name}>
            <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{cat.name}</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {cat.items.map(item => (
                <motion.button key={item.type} onClick={() => { onSelect(item.type); onClose(); }}
                  className="p-4 rounded-xl border border-gray-200 text-center hover:border-brand-300 hover:bg-brand-50 transition-all"
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <div className="text-2xl mb-2">{item.icon}</div>
                  <div className="text-sm font-medium text-gray-900">{item.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{item.desc}</div>
                </motion.button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </ModalPremium>
  );
}
