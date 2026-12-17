// =============================================================
//  i18n.js — Frontend Internationalization Framework
//  For bookme-landing/frontend/src/i18n.js
// =============================================================

import React, {
  createContext, useContext, useState, useEffect, useCallback,
  useMemo, useRef, createElement
} from 'react';

// ─────────────────────────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────────────────────────

const DEFAULT_LANG = 'en';
const COOKIE_NAME = 'lang';
const COOKIE_DAYS = 365;
const SUPPORTED_LANGUAGES_CACHE_TTL = 5 * 60 * 1000; // 5 min

// Resolve API base (consistent with App.jsx)
const API_BASE = (typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'production')
  ? '/api'
  : 'http://localhost:3001/api';

// ─────────────────────────────────────────────────────────────
//  COOKIE / PREFERENCE PERSISTENCE
// ─────────────────────────────────────────────────────────────

function readCookie(name) {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name, value, days = COOKIE_DAYS) {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 86400000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function readLocalStorage(key) {
  if (typeof localStorage === 'undefined') return null;
  try { return localStorage.getItem(key); } catch { return null; }
}

function writeLocalStorage(key, value) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.setItem(key, value); } catch { /* quota */ }
}

// ─────────────────────────────────────────────────────────────
//  LANGUAGE DETECTION
// ─────────────────────────────────────────────────────────────

function detectFromURL() {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname;
  const match = /^\/([a-z]{2})(?:[\/?]|$)/i.exec(path);
  return match ? match[1].toLowerCase() : null;
}

function detectFromCookie() {
  return readCookie(COOKIE_NAME);
}

function detectFromLocalStorage() {
  return readLocalStorage(COOKIE_NAME);
}

function detectFromNavigator() {
  if (typeof navigator === 'undefined') return null;
  const navLang = navigator.language || (navigator.languages && navigator.languages[0]);
  if (!navLang) return null;
  return navLang.split('-')[0].toLowerCase();
}

function detectBestLanguage(supportedCodes) {
  const urlLang = detectFromURL();
  if (urlLang && supportedCodes.includes(urlLang)) return urlLang;

  const cookieLang = detectFromCookie();
  if (cookieLang && supportedCodes.includes(cookieLang)) return cookieLang;

  const lsLang = detectFromLocalStorage();
  if (lsLang && supportedCodes.includes(lsLang)) return lsLang;

  const navLang = detectFromNavigator();
  if (navLang && supportedCodes.includes(navLang)) return navLang;

  return DEFAULT_LANG;
}

// ─────────────────────────────────────────────────────────────
//  PLURALIZATION (Intl.PluralRules wrapper)
// ─────────────────────────────────────────────────────────────

function pickPluralForm(lang, count) {
  try {
    const rules = new Intl.PluralRules(lang);
    const card = rules.resolve(count);
    if (card === 'one') return 'one';
    if (card === 'two' && lang === 'ar') return 'two';
    if (card === 'few' && lang === 'ar') return 'few';
    if (card === 'many' && lang === 'ar') return 'many';
    if (card === 'other') return 'other';
    return count === 1 ? 'one' : 'other';
  } catch {
    return count === 1 ? 'one' : 'other';
  }
}

// ─────────────────────────────────────────────────────────────
//  INTERPOLATION
// ─────────────────────────────────────────────────────────────

function interpolate(str, vars = {}) {
  if (typeof str !== 'string') return str;
  return str.replace(/\{\{(\w+)\}\}/g, (m, key) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      const v = vars[key];
      return v === null || v === undefined ? '' : String(v);
    }
    return m;
  });
}

// ─────────────────────────────────────────────────────────────
//  KEY LOOKUP (supports nested keys: common.buttons.submit)
// ─────────────────────────────────────────────────────────────

function lookupKey(tree, key) {
  if (!tree || typeof tree !== 'object') return undefined;
  if (Object.prototype.hasOwnProperty.call(tree, key)) return tree[key];

  // Walk dot path
  const parts = key.split('.');
  let cur = tree;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, p)) {
      cur = cur[p];
    } else {
      return undefined;
    }
  }
  return (typeof cur === 'string' || typeof cur === 'number') ? cur : undefined;
}

// ─────────────────────────────────────────────────────────────
//  FALLBACK STORAGE
// ─────────────────────────────────────────────────────────────

// Tracks missing keys per language in-memory to avoid console spam
const MISSING_KEYS_WARNING = {};

function warnMissing(lang, key) {
  if (process.env.NODE_ENV === 'production') return;
  const bucket = MISSING_KEYS_WARNING[lang] = MISSING_KEYS_WARNING[lang] || new Set();
  if (!bucket.has(key)) {
    bucket.add(key);
    // eslint-disable-next-line no-console
    console.warn(`[i18n] Missing translation key "${key}" for language "${lang}"`);
  }
}

// ─────────────────────────────────────────────────────────────
//  LANGUAGE FETCHERS
// ─────────────────────────────────────────────────────────────

let SUPPORTED_LANGS_CACHE = { at: 0, value: null };

async function fetchSupportedLanguages() {
  if (SUPPORTED_LANGS_CACHE.value && Date.now() - SUPPORTED_LANGS_CACHE.at < SUPPORTED_LANGUAGES_CACHE_TTL) {
    return SUPPORTED_LANGS_CACHE.value;
  }
  try {
    const r = await fetch(`${API_BASE}/i18n/languages`);
    if (!r.ok) throw new Error('fetch failed');
    const data = await r.json();
    SUPPORTED_LANGS_CACHE = { at: Date.now(), value: data };
    return data;
  } catch {
    return [
      { code: 'en', name: 'English', nativeName: 'English', direction: 'ltr', flag: '🇺🇸', isDefault: true, isActive: true },
      { code: 'es', name: 'Spanish', nativeName: 'Espanol', direction: 'ltr', flag: '🇪🇸', isDefault: false, isActive: true },
      { code: 'fr', name: 'French', nativeName: 'Francais', direction: 'ltr', flag: '🇫🇷', isDefault: false, isActive: true },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية', direction: 'rtl', flag: '🇸🇦', isDefault: false, isActive: true },
    ];
  }
}

function invalidateSupportedCache() {
  SUPPORTED_LANGS_CACHE = { at: 0, value: null };
}

// ─────────────────────────────────────────────────────────────
//  TRANSLATION FETCHER (with in-memory cache + lazy namespaces)
// ─────────────────────────────────────────────────────────────

const TRANSLATIONS_CACHE = {}; // { langCode: { namespace: dict } }

async function fetchNamespace(lang, namespace) {
  if (TRANSLATIONS_CACHE[lang] && TRANSLATIONS_CACHE[lang][namespace]) {
    return TRANSLATIONS_CACHE[lang][namespace];
  }
  try {
    const r = await fetch(`${API_BASE}/i18n/strings/${encodeURIComponent(lang)}/${encodeURIComponent(namespace)}`);
    if (!r.ok) return {};
    const data = await r.json();
    TRANSLATIONS_CACHE[lang] = TRANSLATIONS_CACHE[lang] || {};
    TRANSLATIONS_CACHE[lang][namespace] = data;
    return data;
  } catch {
    return {};
  }
}

async function fetchAllNamespaces(lang) {
  if (TRANSLATIONS_CACHE[lang] && TRANSLATIONS_CACHE[lang].__allLoaded) {
    return TRANSLATIONS_CACHE[lang];
  }
  try {
    const r = await fetch(`${API_BASE}/i18n/strings/${encodeURIComponent(lang)}`);
    if (!r.ok) return {};
    const data = await r.json();
    TRANSLATIONS_CACHE[lang] = data;
    TRANSLATIONS_CACHE[lang].__allLoaded = true;
    return data;
  } catch {
    return {};
  }
}

function clearTranslationsCache(lang) {
  if (lang) {
    delete TRANSLATIONS_CACHE[lang];
  } else {
    Object.keys(TRANSLATIONS_CACHE).forEach(k => delete TRANSLATIONS_CACHE[k]);
  }
}

function preCacheFromWindow() {
  // If server rendered translations into window.__TRANSLATIONS__, use them
  if (typeof window !== 'undefined' && window.__TRANSLATIONS__ && window.__LANG__) {
    TRANSLATIONS_CACHE[window.__LANG__] = window.__TRANSLATIONS__;
    window.__TRANSLATIONS__.__allLoaded = true;
  }
}

// ─────────────────────────────────────────────────────────────
//  I18N CONTEXT
// ─────────────────────────────────────────────────────────────

const I18nContext = createContext(null);

const initial = {
  lang: DEFAULT_LANG,
  langData: { code: DEFAULT_LANG, direction: 'ltr', name: 'English', nativeName: 'English', flag: '🇺🇸' },
  languages: [],
  loaded: false,
  t: () => '',
  loadNamespace: () => Promise.resolve(),
  setLanguage: () => {},
  loadAll: () => Promise.resolve(),
};

export const I18nProvider = ({ children, initialLang, initialTranslations, initialLanguages }) => {
  const [languages, setLanguages] = useState(initialLanguages || []);
  const [lang, setLang] = useState(() => {
    if (initialLang) return initialLang;
    if (typeof window !== 'undefined' && window.__LANG__) return window.__LANG__;
    return DEFAULT_LANG;
  });
  const [translations, setTranslations] = useState(() => {
    if (initialTranslations) {
      const result = { [lang || initialLang || DEFAULT_LANG]: initialTranslations };
      result[lang || initialLang || DEFAULT_LANG].__allLoaded = true;
      return result;
    }
    if (typeof window !== 'undefined' && window.__TRANSLATIONS__ && window.__LANG__) {
      const result = { [window.__LANG__]: window.__TRANSLATIONS__ };
      result[window.__LANG__].__allLoaded = true;
      return result;
    }
    return {};
  });
  const [loaded, setLoaded] = useState(false);
  const loadingRef = useRef({});

  // Bootstrap on mount: pick supported languages & best language
  useEffect(() => {
    let cancelled = false;
    (async () => {
      preCacheFromWindow();
      const langs = await fetchSupportedLanguages();
      if (cancelled) return;
      setLanguages(langs);
      const codes = langs.map(l => l.code);
      const best = codes.includes(lang) ? lang : detectBestLanguage(codes);
      if (best !== lang) setLang(best);
      // Load all translations for this language
      let tr = TRANSLATIONS_CACHE[best];
      if (!tr) {
        tr = await fetchAllNamespaces(best);
      }
      if (cancelled) return;
      setTranslations(prev => ({ ...prev, [best]: tr }));
      setLoaded(true);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Whenever `lang` changes, refresh translations state
  useEffect(() => {
    if (!loaded) return;
    const existing = translations[lang];
    if (existing && existing.__allLoaded) return;

    if (loadingRef.current[lang]) return;
    loadingRef.current[lang] = true;

    (async () => {
      const tr = await fetchAllNamespaces(lang);
      loadingRef.current[lang] = false;
      setTranslations(prev => ({ ...prev, [lang]: tr }));
    })();
  }, [lang, loaded, translations]);

  const langData = useMemo(() => {
    const found = languages.find(l => l.code === lang);
    return found || {
      code: lang,
      direction: 'ltr',
      name: lang,
      nativeName: lang,
      flag: '🌐',
    };
  }, [languages, lang]);

  // Apply <html> dir / lang + RTL class
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = langData.code;
    document.documentElement.dir = langData.direction || 'ltr';
    if (langData.direction === 'rtl') {
      document.documentElement.classList.add('rtl');
    } else {
      document.documentElement.classList.remove('rtl');
    }
    // Body font-family selector for non-Latin scripts
    const fontStack = {
      ar: "'Cairo', 'Tajawal', 'Segoe UI', system-ui, sans-serif",
      he: "'Heebo', 'Rubik', 'Segoe UI', system-ui, sans-serif",
      zh: "'Noto Sans SC', 'PingFang SC', system-ui, sans-serif",
      ja: "'Noto Sans JP', 'Hiragino Sans', system-ui, sans-serif",
      ko: "'Noto Sans KR', system-ui, sans-serif",
      hi: "'Noto Sans Devanagari', 'Mukta', system-ui, sans-serif",
      th: "'Noto Sans Thai', system-ui, sans-serif",
    };
    document.body.style.fontFamily = fontStack[langData.code] || '';
  }, [langData]);

  // Translation function
  const t = useCallback((key, vars = {}) => {
    if (!key) return '';
    const count = typeof vars.count === 'number' ? vars.count : null;

    let raw;
    const primary = translations[lang];
    if (primary) raw = lookupKey(primary, key);
    if (raw === undefined && lang !== DEFAULT_LANG) {
      const fallback = translations[DEFAULT_LANG];
      if (fallback) raw = lookupKey(fallback, key);
    }

    if (raw === undefined) {
      warnMissing(lang, key);
      return key;
    }

    // Pluralization
    if (count !== null) {
      const form = pickPluralForm(lang, count);
      let pluralObj;
      if (primary) pluralObj = lookupKey(primary, key + '.' + form);
      if (pluralObj === undefined && lang !== DEFAULT_LANG) {
        const fallback = translations[DEFAULT_LANG];
        if (fallback) pluralObj = lookupKey(fallback, key + '.' + form);
      }
      if (typeof pluralObj === 'string') {
        return interpolate(pluralObj, vars);
      }
      if (typeof raw === 'object' && raw !== null) {
        const fromObj = raw[form];
        if (typeof fromObj === 'string') return interpolate(fromObj, vars);
      }
    }

    if (typeof raw === 'string') return interpolate(raw, vars);
    if (typeof raw === 'number') return String(raw);
    if (raw && typeof raw === 'object') {
      const form = count !== null ? pickPluralForm(lang, count) : 'one';
      const choice = raw[form] || raw.other || Object.values(raw)[0];
      if (typeof choice === 'string') return interpolate(choice, vars);
    }
    return key;
  }, [lang, translations]);

  const loadNamespace = useCallback(async (namespace) => {
    if (translations[lang] && translations[lang][namespace]) return translations[lang][namespace];
    const data = await fetchNamespace(lang, namespace);
    setTranslations(prev => ({
      ...prev,
      [lang]: { ...(prev[lang] || {}), [namespace]: data },
    }));
    return data;
  }, [lang, translations]);

  const loadAll = useCallback(async () => {
    const data = await fetchAllNamespaces(lang);
    setTranslations(prev => ({ ...prev, [lang]: { ...data, __allLoaded: true } }));
    return data;
  }, [lang]);

  const setLanguage = useCallback(async (newLang, options = {}) => {
    if (newLang === lang) return;
    setLang(newLang);
    writeCookie(COOKIE_NAME, newLang);
    writeLocalStorage(COOKIE_NAME, newLang);

    if (!translations[newLang]) {
      const data = await fetchAllNamespaces(newLang);
      setTranslations(prev => ({ ...prev, [newLang]: data }));
    }

    if (!options.skipURLReplace) {
      // Mirror URL prefix
      if (typeof window !== 'undefined') {
        const path = window.location.pathname;
        // strip existing two-letter prefix
        const stripped = path.replace(/^\/[a-z]{2}(\/|$)/, '/');
        const target = ('/' + newLang + stripped).replace(/\/{2,}/g, '/');
        if (target !== path) {
          // only replace URL if user opted in (skip default behavior to not break SPA routing)
          if (options.replaceURL !== false) {
            window.history.replaceState({}, '', target);
          }
        }
      }
    }
  }, [lang, translations]);

  const value = useMemo(() => ({
    lang: langData.code,
    direction: langData.direction,
    langData,
    languages,
    t,
    loaded,
    loadNamespace,
    loadAll,
    setLanguage,
    refresh: () => { clearTranslationsCache(lang); setTranslations(prev => ({ ...prev, [lang]: {} })); loadAll(); },
  }), [langData, languages, t, loaded, loadNamespace, loadAll, setLanguage, lang]);

  return createElement(I18nContext.Provider, { value }, children);
};

// ─────────────────────────────────────────────────────────────
//  useTranslation HOOK
// ─────────────────────────────────────────────────────────────

export function useTranslation() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      lang: DEFAULT_LANG,
      direction: 'ltr',
      langData: initial.langData,
      languages: [],
      t: (k) => (k || ''),
      setLanguage: () => {},
      loadNamespace: () => Promise.resolve(),
      loadAll: () => Promise.resolve(),
      loaded: false,
    };
  }
  return ctx;
}

// Re-export accessors
export const useLanguage = () => {
  const { lang, langData, direction, setLanguage, languages } = useTranslation();
  return { lang, langData, direction, setLanguage, languages };
};

// ─────────────────────────────────────────────────────────────
//  TranslationLoader COMPONENT
// ─────────────────────────────────────────────────────────────

export function TranslationLoader({ namespaces = [], fallback = null, children }) {
  const { lang, loadNamespace, loadAll, loaded } = useTranslation();

  const [ns, setNs] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (namespaces.length === 0) {
        await loadAll();
        if (!cancelled) setNs(true);
        return;
      }
      for (const name of namespaces) {
        await loadNamespace(name);
      }
      if (!cancelled) setNs(true);
    })();
    return () => { cancelled = true; };
  }, [lang, namespaces.join('|')]);

  if (ns && loaded) return children;
  return fallback;
}

// ─────────────────────────────────────────────────────────────
//  LanguageSwitcher COMPONENT
// ─────────────────────────────────────────────────────────────

export function LanguageSwitcher({ variant = 'dropdown', showFlags = true, showNativeName = true, showEnglishName = false, className = '' }) {
  const { lang, langData, direction, languages, setLanguage } = useTranslation();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function onDocClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  if (languages.length === 0) return null;

  if (variant === 'list') {
    return (
      createElement('div', { className: `i18n-list flex flex-col gap-1 ${className}` },
        languages.map(l =>
          createElement('button', {
            key: l.code,
            onClick: () => setLanguage(l.code),
            className: `flex items-center gap-2 px-3 py-2 rounded-md text-left transition ${l.code === lang ? 'bg-blue-50 text-blue-700' : 'hover:bg-gray-50 text-gray-700'}`,
          },
            showFlags && createElement('span', { className: 'text-lg leading-none' }, l.flag || '🌐'),
            createElement('span', { className: 'font-medium text-sm' }, showNativeName ? l.nativeName : l.name),
            l.direction === 'rtl' && createElement('span', { className: 'text-xs text-purple-600' }, 'RTL'),
            l.code === lang && createElement('span', { className: 'ml-auto text-blue-600' }, '✓')
          )
        )
      )
    );
  }

  // default: dropdown
  return (
    createElement('div', { className: `relative inline-block ${className}`, ref },
      createElement('button', {
        type: 'button',
        onClick: () => setOpen(o => !o),
        'aria-haspopup': 'listbox',
        'aria-expanded': open,
        className: 'flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg bg-white hover:bg-gray-50 transition text-sm font-medium',
      },
        showFlags && createElement('span', { className: 'text-lg leading-none' }, langData?.flag || '🌐'),
        createElement('span', null, showNativeName ? langData?.nativeName : langData?.name),
        direction === 'rtl' && createElement('span', { className: 'text-xs text-purple-600 ml-1' }, 'RTL'),
        createElement('span', { className: 'text-gray-400' }, '▾')
      ),
      open && createElement('div', {
        role: 'listbox',
        className: 'absolute z-50 mt-1 min-w-[200px] max-h-80 overflow-auto bg-white border border-gray-200 rounded-lg shadow-lg right-0 rtl:right-auto rtl:left-0',
        style: { top: '100%' },
      },
        createElement('div', { className: 'p-1' },
          languages.map(l =>
            createElement('button', {
              key: l.code,
              role: 'option',
              'aria-selected': l.code === lang,
              onClick: () => { setLanguage(l.code); setOpen(false); },
              className: `flex items-center gap-2 w-full px-3 py-2 rounded-md text-left text-sm transition ${l.code === lang ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-gray-50 text-gray-700'}`,
            },
              showFlags && createElement('span', { className: 'text-lg leading-none' }, l.flag || '🌐'),
              createElement('div', { className: 'flex flex-col flex-1' },
                createElement('span', null, l.nativeName),
                l.name !== l.nativeName && showEnglishName && createElement('span', { className: 'text-xs text-gray-500' }, l.name)
              ),
              l.direction === 'rtl' && createElement('span', { className: 'text-xs text-purple-600' }, 'RTL'),
              l.code === lang && createElement('span', { className: 'text-blue-600' }, '✓')
            )
          )
        )
      )
    )
  );
}

// ─────────────────────────────────────────────────────────────
//  RTLSupport (CSS injection helper component)
// ─────────────────────────────────────────────────────────────

export function RTLSupport({ children }) {
  const { direction } = useTranslation();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    let styleTag = document.getElementById('i18n-rtl-styles');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'i18n-rtl-styles';
      document.head.appendChild(styleTag);
    }

    const css = direction === 'rtl' ? `
      html[dir="rtl"] { direction: rtl; text-align: right; }
      html[dir="rtl"] body { text-align: right; }
      html[dir="rtl"] .ltr-only { display: none !important; }
      html:not([dir="rtl"]) .rtl-only { display: none !important; }

      /* Tailwind logical mapping */
      html[dir="rtl"] .ml-1 { margin-left: 0 !important; margin-right: 0.25rem !important; }
      html[dir="rtl"] .ml-2 { margin-left: 0 !important; margin-right: 0.5rem !important; }
      html[dir="rtl"] .ml-3 { margin-left: 0 !important; margin-right: 0.75rem !important; }
      html[dir="rtl"] .ml-4 { margin-left: 0 !important; margin-right: 1rem !important; }
      html[dir="rtl"] .mr-1 { margin-right: 0 !important; margin-left: 0.25rem !important; }
      html[dir="rtl"] .mr-2 { margin-right: 0 !important; margin-left: 0.5rem !important; }
      html[dir="rtl"] .mr-3 { margin-right: 0 !important; margin-left: 0.75rem !important; }
      html[dir="rtl"] .mr-4 { margin-right: 0 !important; margin-left: 1rem !important; }
      html[dir="rtl"] .pl-3 { padding-left: 0 !important; padding-right: 0.75rem !important; }
      html[dir="rtl"] .pl-4 { padding-left: 0 !important; padding-right: 1rem !important; }
      html[dir="rtl"] .pr-3 { padding-right: 0 !important; padding-left: 0.75rem !important; }
      html[dir="rtl"] .pr-4 { padding-right: 0 !important; padding-left: 1rem !important; }

      /* Flip directional icons */
      html[dir="rtl"] .rtl-flip { transform: scaleX(-1); }
      html[dir="rtl"] .ltr-only { display: none !important; }

      /* Borders */
      html[dir="rtl"] .border-l { border-left: 0 !important; border-right: 1px solid !important; }
      html[dir="rtl"] .border-r { border-right: 0 !important; border-left: 1px solid !important; }

      /* Animation direction (mirror) */
      html[dir="rtl"] .animate-slide-in-right { animation-name: slideInLeft !important; }
      html[dir="rtl"] .animate-slide-in-left { animation-name: slideInRight !important; }

      @keyframes slideInLeft { from { transform: translateX(20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      @keyframes slideInRight { from { transform: translateX(-20px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
    ` : `
      html[dir="rtl"] .ltr-only { display: none !important; }
      html:not([dir="rtl"]) .rtl-only { display: none !important; }
    `;

    styleTag.textContent = css;
  }, [direction]);

  return children || null;
}

// ─────────────────────────────────────────────────────────────
//  PWA Install Prompt Component
// ─────────────────────────────────────────────────────────────

export function PWAInstallPrompt({ dismissible = true, autoShow = true, delayMs = 3000 }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(() => readLocalStorage('pwa_install_dismissed') === '1');

  useEffect(() => {
    // Already installed?
    if (typeof window !== 'undefined' && window.matchMedia) {
      const isStandalone = window.matchMedia('(display-mode: standalone)').matches
        || window.navigator.standalone === true;
      if (isStandalone) { setInstalled(true); return; }
    }

    function onPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
      if (autoShow && !readLocalStorage('pwa_install_dismissed')) {
        setTimeout(() => setVisible(true), delayMs);
      }
    }
    function onInstalled() {
      setInstalled(true);
      setVisible(false);
    }
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [autoShow, delayMs]);

  const isIOS = typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);
  const isAndroid = typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);

  if (installed || dismissed || !visible) return null;

  const install = async () => {
    if (!deferredPrompt) {
      if (isIOS) {
        alert('To install: tap the Share button, then "Add to Home Screen".');
      }
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setVisible(false);
  };

  const dismiss = () => {
    setVisible(false);
    setDismissed(true);
    writeLocalStorage('pwa_install_dismissed', '1');
  };

  return (
    createElement('div', {
      className: 'fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-md z-50',
      role: 'dialog',
      'aria-label': 'Install app',
    },
      createElement('div', {
        className: 'bg-white rounded-2xl shadow-2xl border border-gray-200 p-5 flex items-start gap-4',
      },
        createElement('div', { className: 'text-3xl shrink-0', 'aria-hidden': 'true' }, '📲'),
        createElement('div', { className: 'flex-1 min-w-0' },
          createElement('h3', { className: 'font-bold text-gray-900 text-base mb-1' }, 'Install App'),
          createElement('p', { className: 'text-sm text-gray-600 mb-3' },
            isIOS
              ? 'Tap the share icon, then "Add to Home Screen" to install.'
              : 'Add our app to your home screen for quick access and offline support.'
          ),
          createElement('div', { className: 'flex gap-2' },
            createElement('button', {
              type: 'button',
              onClick: install,
              className: 'px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition',
            }, 'Install'),
            dismissible && createElement('button', {
              type: 'button',
              onClick: dismiss,
              className: 'px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-semibold transition',
            }, 'Not Now')
          )
        ),
        dismissible && createElement('button', {
          type: 'button',
          onClick: dismiss,
          'aria-label': 'Close',
          className: 'text-gray-400 hover:text-gray-600 text-xl leading-none',
        }, '×')
      )
    )
  );
}

// ─────────────────────────────────────────────────────────────
//  PWA Update Notification
// ─────────────────────────────────────────────────────────────

export function PWAUpdateNotification() {
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    function onUpdate(reg) {
      const w = reg.waiting;
      if (w) {
        setWaitingWorker(w);
        setVisible(true);
      }
    }

    navigator.serviceWorker.getRegistration().then(reg => {
      if (!reg) return;
      if (reg.waiting && reg.active) {
        setWaitingWorker(reg.waiting);
        setVisible(true);
      }
      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            setWaitingWorker(newWorker);
            setVisible(true);
          }
        });
      });
    });

    // Listen for controller change (after skipWaiting)
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    });
  }, []);

  if (!visible || !waitingWorker) return null;

  const update = () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    setVisible(false);
  };
  const dismiss = () => setVisible(false);

  return (
    createElement('div', {
      className: 'fixed top-4 left-4 right-4 sm:left-auto sm:right-4 sm:max-w-sm z-50',
      role: 'alert',
    },
      createElement('div', {
        className: 'bg-green-600 text-white rounded-xl shadow-2xl p-4 flex items-start gap-3',
      },
        createElement('div', { className: 'text-2xl shrink-0', 'aria-hidden': 'true' }, '✨'),
        createElement('div', { className: 'flex-1' },
          createElement('h3', { className: 'font-bold text-sm' }, 'New version available'),
          createElement('p', { className: 'text-xs opacity-90 mt-0.5 mb-2' }, 'Reload to update to the latest version.'),
          createElement('div', { className: 'flex gap-2' },
            createElement('button', {
              type: 'button',
              onClick: update,
              className: 'px-3 py-1.5 bg-white text-green-700 rounded-md text-xs font-semibold hover:bg-gray-100',
            }, 'Reload'),
            createElement('button', {
              type: 'button',
              onClick: dismiss,
              className: 'px-3 py-1.5 bg-green-700 text-white rounded-md text-xs font-semibold hover:bg-green-800',
            }, 'Later')
          )
        )
      )
    )
  );
}

// ─────────────────────────────────────────────────────────────
//  OfflineIndicator Component
// ─────────────────────────────────────────────────────────────

export function OfflineIndicator({ message = "You're offline. Some features may be limited." }) {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function goOnline() {
      setOnline(true);
      setTimeout(() => setVisible(false), 1500);
    }
    function goOffline() {
      setOnline(false);
      setVisible(true);
    }
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return createElement('div', {
    role: 'status',
    'aria-live': 'polite',
    className: `fixed left-0 right-0 top-0 z-[60] transform transition-transform duration-300 ease-out ${visible ? 'translate-y-0' : '-translate-y-full'}`,
  },
    createElement('div', {
      className: `${online ? 'bg-green-600' : 'bg-amber-500'} text-white text-center px-4 py-2.5 text-sm font-medium shadow-md flex items-center justify-center gap-2`,
    },
      createElement('span', { 'aria-hidden': 'true' }, online ? '✓' : '⚠'),
      createElement('span', null, online ? 'Back online' : message)
    )
  );
}

// ─────────────────────────────────────────────────────────────
//  NetworkStatus Component (full status bar)
// ─────────────────────────────────────────────────────────────

export function NetworkStatus({ position = 'bottom' }) {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [effectiveType, setEffectiveType] = useState(null);
  const [downlink, setDownlink] = useState(null);
  const [rtt, setRTT] = useState(null);

  useEffect(() => {
    function update() {
      setOnline(navigator.onLine);
    }
    window.addEventListener('online', update);
    window.addEventListener('offline', update);

    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      const conn = navigator.connection;
      if (conn) {
        setEffectiveType(conn.effectiveType || null);
        setDownlink(conn.downlink || null);
        setRTT(conn.rtt || null);
        const handler = () => {
          setEffectiveType(conn.effectiveType || null);
          setDownlink(conn.downlink || null);
          setRTT(conn.rtt || null);
        };
        conn.addEventListener('change', handler);
        return () => {
          window.removeEventListener('online', update);
          window.removeEventListener('offline', update);
          conn.removeEventListener('change', handler);
        };
      }
    }
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  if (online && (!effectiveType || effectiveType === '4g')) return null;

  const positionClass = position === 'top' ? 'top-0' : 'bottom-0';
  const colorClass = online ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-800 border-amber-200';

  return createElement('div', {
    role: 'status',
    'aria-live': 'polite',
    className: `fixed left-0 right-0 ${positionClass} z-50`,
  },
    createElement('div', {
      className: `${colorClass} border-t px-4 py-1.5 text-xs flex items-center justify-center gap-3`,
    },
      createElement('span', { 'aria-hidden': 'true' }, online ? '📡' : '⚠'),
      createElement('span', { className: 'font-medium' },
        online
          ? `${effectiveType ? `Network: ${effectiveType}` : 'Connected'}`
          : 'You are offline'
      ),
      downlink && createElement('span', { className: 'opacity-70' }, `${downlink.toFixed(1)} Mbps`),
      rtt && createElement('span', { className: 'opacity-70' }, `${rtt}ms`)
    )
  );
}

// ─────────────────────────────────────────────────────────────
//  PWA Components (registration helpers)
// ─────────────────────────────────────────────────────────────

export async function registerServiceWorker(path = '/sw.js') {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register(path, { scope: '/' });
    return reg;
  } catch (e) {
    console.error('Service worker registration failed:', e);
    return null;
  }
}

export async function unregisterServiceWorker() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg) await reg.unregister();
  } catch (e) { /* silent */ }
}

export async function requestNotificationPermission() {
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';
  const result = await Notification.requestPermission();
  return result;
}

export async function subscribeToPush(pageId = null, vapidPublicKey = null) {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  if (typeof PushManager === 'undefined') return null;

  const reg = await navigator.serviceWorker.ready;

  // Check existing
  let subscription = await reg.pushManager.getSubscription();
  if (subscription) {
    return subscription;
  }

  const permission = await requestNotificationPermission();
  if (permission !== 'granted') return null;

  let serverKey = vapidPublicKey ? urlBase64ToUint8Array(vapidPublicKey) : null;
  try {
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: serverKey || undefined,
    });
  } catch (e) {
    console.error('Push subscribe failed:', e);
    return null;
  }

  try {
    await fetch(`${API_BASE}/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page_id: pageId,
        endpoint: subscription.endpoint,
        p256dh: arrayBufferToBase64(subscription.getKey('p256dh')),
        auth: arrayBufferToBase64(subscription.getKey('auth')),
      }),
    });
  } catch (e) { /* offline */ }

  return subscription;
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function arrayBufferToBase64(buffer) {
  if (!buffer) return '';
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// ─────────────────────────────────────────────────────────────
//  Defaults Export
// ─────────────────────────────────────────────────────────────

export default {
  I18nProvider,
  useTranslation,
  useLanguage,
  TranslationLoader,
  LanguageSwitcher,
  RTLSupport,
  PWAInstallPrompt,
  PWAUpdateNotification,
  OfflineIndicator,
  NetworkStatus,
  registerServiceWorker,
  unregisterServiceWorker,
  requestNotificationPermission,
  subscribeToPush,
  fetchSupportedLanguages,
  fetchNamespace,
  fetchAllNamespaces,
  clearTranslationsCache,
  invalidateSupportedCache,
  lookupKey,
  interpolate,
  pickPluralForm,
};
