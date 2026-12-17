// =============================================================
//  components-pwa.jsx — PWA UI Components
//  For bookme-landing/frontend/src/components-pwa.jsx
// =============================================================

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';

// ─────────────────────────────────────────────────────────────
//  PWAInstallPrompt
// ─────────────────────────────────────────────────────────────

export function PWAInstallPrompt({
  dismissible = true,
  autoShow = true,
  delayMs = 3000,
  className = '',
  onInstall,
  onDismiss,
}) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try { return localStorage.getItem('pwa_install_dismissed') === '1'; }
    catch { return false; }
  });
  const [platform, setPlatform] = useState('');

  // Detect platform
  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    const ua = navigator.userAgent;
    if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      setPlatform('ios');
    } else if (/android/i.test(ua)) {
      setPlatform('android');
    } else if (/Mac/.test(navigator.platform)) {
      setPlatform('mac');
    } else if (/Win/.test(navigator.platform)) {
      setPlatform('windows');
    } else if (/Linux/.test(navigator.platform)) {
      setPlatform('linux');
    } else {
      setPlatform('desktop');
    }
  }, []);

  // Check if already installed
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;
    if (isStandalone) {
      setInstalled(true);
    }
  }, []);

  // Listen for install prompt
  useEffect(() => {
    if (installed) return;

    function onPrompt(e) {
      e.preventDefault();
      setDeferredPrompt(e);
      if (autoShow && !dismissed) {
        setTimeout(() => setVisible(true), delayMs);
      }
    }

    function onInstalled() {
      setInstalled(true);
      setVisible(false);
      try { localStorage.setItem('pwa_install_dismissed', '1'); } catch {}
    }

    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [autoShow, delayMs, installed, dismissed]);

  const handleInstall = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setInstalled(true);
      }
      setVisible(false);
      onInstall?.(outcome);
      return;
    }

    // Fallback: show platform instructions
    if (platform === 'ios') {
      alert('To install:\n\n1. Tap the Share button  ⋯\n2. Scroll down and tap "Add to Home Screen"\n3. Tap "Add" to confirm');
    } else if (platform === 'android') {
      alert('To install:\n\n1. Tap the menu button ⋯\n2. Tap "Install app" or "Add to Home screen"\n3. Confirm the installation');
    } else {
      alert('Look for the install icon in your browser\'s address bar to install this app.');
    }
    setVisible(false);
    onDismiss?.();
  };

  const handleDismiss = () => {
    setVisible(false);
    setDismissed(true);
    try { localStorage.setItem('pwa_install_dismissed', '1'); } catch {}
    onDismiss?.();
  };

  if (installed || dismissed || !visible) return null;

  const platformLabels = {
    ios: 'Share → Add to Home Screen',
    android: 'Menu → Install app',
    mac: 'File → Add to Dock',
    windows: 'Menu → Install this app',
    linux: 'Menu → Install app',
    desktop: 'Install icon in address bar',
  };

  return (
    <div className={`fixed bottom-5 left-5 right-5 sm:left-auto sm:right-5 sm:max-w-md z-50 ${className}`} role="dialog" aria-label="Install app">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className="text-4xl shrink-0">📲</div>
            <div className="flex-1 min-w-0">
              <h3 className="font-bold text-gray-900 text-lg mb-1">Install BookMe</h3>
              <p className="text-sm text-gray-600 mb-3 leading-relaxed">
                Add to your home screen for the full app experience with offline support and faster access.
              </p>
              <div className="flex items-center gap-2 text-xs text-gray-500 mb-4 bg-gray-50 rounded-lg px-3 py-2">
                <span>💡</span>
                <span>{platformLabels[platform] || 'Look for the install icon in your browser'}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstall}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold transition-all hover:shadow-lg active:scale-95"
                >
                  Install Now
                </button>
                {dismissible && (
                  <button
                    type="button"
                    onClick={handleDismiss}
                    className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition active:scale-95"
                  >
                    Not Now
                  </button>
                )}
              </div>
            </div>
          </div>
          {dismissible && (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Close"
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition text-lg"
            >
              ×
            </button>
          )}
        </div>
        <div className="h-1 bg-gray-100">
          <div
            className="h-full bg-blue-600 transition-all"
            style={{ width: '100%', animation: 'shrink-bar 30s linear forwards' }}
          />
          <style>{`
            @keyframes shrink-bar { from { width: 100%; } to { width: 0%; } }
          `}</style>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  OfflineIndicator
// ─────────────────────────────────────────────────────────────

export function OfflineIndicator({
  message = "You're offline. Some features may be limited.",
  autoHideDelay = 1500,
  className = '',
}) {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [show, setShow] = useState(false);
  const [lastStatus, setLastStatus] = useState('online');

  useEffect(() => {
    function handleOnline() {
      setOnline(true);
      setLastStatus('online');
      if (show) {
        setTimeout(() => setShow(false), autoHideDelay);
      }
    }

    function handleOffline() {
      setOnline(false);
      setLastStatus('offline');
      setShow(true);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [show, autoHideDelay]);

  // Show briefly if we detect back online
  useEffect(() => {
    if (lastStatus === 'online' && show) {
      const t = setTimeout(() => setShow(false), autoHideDelay);
      return () => clearTimeout(t);
    }
  }, [lastStatus, show, autoHideDelay]);

  if (!show && lastStatus === 'online') return null;

  const isGoingBackOnline = lastStatus === 'online';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-0 left-0 right-0 z-[60] transform transition-transform duration-300 ease-out ${show ? 'translate-y-0' : '-translate-y-full'} ${className}`}
    >
      <div
        className={`text-white text-center px-4 py-2.5 text-sm font-medium shadow-md flex items-center justify-center gap-2 ${
          isGoingBackOnline ? 'bg-green-500' : 'bg-amber-500'
        }`}
      >
        <span aria-hidden="true">{isGoingBackOnline ? '✓' : '⚠'}</span>
        <span>{isGoingBackOnline ? 'Back online' : message}</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  UpdateNotification
// ─────────────────────────────────────────────────────────────

export function UpdateNotification({
  onUpdate,
  onDismiss,
  autoRefresh = true,
  className = '',
}) {
  const [waitingWorker, setWaitingWorker] = useState(null);
  const [visible, setVisible] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (checked) return;

    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      setChecked(true);
      return;
    }

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (!reg) { setChecked(true); return; }

      const checkUpdate = (worker) => {
        if (worker && navigator.serviceWorker.controller) {
          setWaitingWorker(worker);
          setVisible(true);
        }
      };

      if (reg.waiting) {
        checkUpdate(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const newWorker = reg.installing;
        if (!newWorker) return;
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            checkUpdate(newWorker);
          }
        });
      });

      // listen for periodic "update available" messages from sw
      const channel = new BroadcastChannel('pwa-update');
      channel.addEventListener('message', (e) => {
        if (e.data?.type === 'UPDATE_AVAILABLE') {
          navigator.serviceWorker.getRegistration().then(r => {
            if (r && r.waiting) {
              setWaitingWorker(r.waiting);
              setVisible(true);
            }
          });
        }
      });

      setChecked(true);
      return () => channel.close();
    });
  }, [checked]);

  const handleUpdate = () => {
    setVisible(false);
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    onUpdate?.();

    // Wait for controllerchange to reload
    let refreshing = false;
    const handler = () => {
      if (refreshing) return;
      refreshing = true;
      if (autoRefresh) window.location.reload();
    };
    navigator.serviceWorker?.addEventListener('controllerchange', handler, { once: true });

    // Safety reload
    setTimeout(() => {
      navigator.serviceWorker?.removeEventListener('controllerchange', handler);
      if (autoRefresh && !refreshing) window.location.reload();
    }, 3000);
  };

  const handleDismiss = () => {
    setVisible(false);
    onDismiss?.();
  };

  if (!visible || !waitingWorker) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed top-5 left-5 right-5 sm:left-auto sm:right-5 sm:max-w-sm z-50 ${className}`}
    >
      <div className="bg-green-600 text-white rounded-xl shadow-2xl overflow-hidden">
        <div className="p-4 flex items-start gap-3">
          <div className="text-2xl shrink-0">✨</div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-base mb-0.5">New version available</h3>
            <p className="text-sm text-green-100 mb-3">
              A new version of the app is ready. Reload to get the latest improvements.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleUpdate}
                className="px-4 py-2 bg-white text-green-700 rounded-lg text-sm font-bold transition hover:bg-green-50 active:scale-95"
              >
                Reload
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg text-sm font-semibold transition active:scale-95"
              >
                Later
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss update notification"
            className="text-green-200 hover:text-white text-xl leading-none ml-1"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  SplashScreen
// ─────────────────────────────────────────────────────────────

export function SplashScreen({
  logo = '🚀',
  appName = 'BookMe',
  duration = 2000,
  onComplete,
  className = '',
}) {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    // If loaded before duration, show min splash
    const loadStart = performance.now();

    const minTime = new Promise((resolve) => setTimeout(resolve, Math.min(duration, 1500)));

    const checkLoaded = () => {
      // Check if app is "ready" via custom event or network idle
      if (document.readyState === 'complete') {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        window.addEventListener('load', resolve, { once: true });
      });
    };

    Promise.all([minTime, checkLoaded()]).then(() => {
      setFadeOut(true);
      setTimeout(() => {
        setVisible(false);
        onComplete?.();
      }, 400);
    });

    return () => {};
  }, [duration, onComplete]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`fixed inset-0 z-[70] flex items-center justify-center transition-opacity duration-400 ${
        fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${className}`}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800" />

      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 -left-8 w-32 h-32 bg-white/5 rounded-full blur-2xl animate-pulse" />
        <div className="absolute bottom-1/4 -right-8 w-40 h-40 bg-white/5 rounded-full blur-2xl animate-pulse" style={{ animationDelay: '1s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/3 rounded-full blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative flex flex-col items-center">
        {/* Logo animation */}
        <div
          className="text-7xl mb-4 animate-bounce"
          style={{ animation: 'splash-logo 1.5s ease-in-out' }}
        >
          {logo}
        </div>

        {/* App name */}
        <h1
          className="text-3xl font-bold text-white mb-2 tracking-tight"
          style={{ animation: 'splash-fade-in 0.8s ease-out 0.3s both' }}
        >
          {appName}
        </h1>

        {/* Subtitle */}
        <p
          className="text-blue-200 text-sm font-medium tracking-wide"
          style={{ animation: 'splash-fade-in 0.8s ease-out 0.6s both' }}
        >
          Loading experience...
        </p>

        {/* Loading bar */}
        <div
          className="mt-6 w-48 h-1.5 bg-white/20 rounded-full overflow-hidden"
          style={{ animation: 'splash-fade-in 0.5s ease-out 0.8s both' }}
        >
          <div
            className="h-full bg-white rounded-full"
            style={{ animation: 'splash-bar 1.5s ease-in-out infinite' }}
          />
        </div>
      </div>

      <style>{`
        @keyframes splash-logo {
          0% { transform: scale(0.3) rotate(-20deg); opacity: 0; }
          50% { transform: scale(1.15) rotate(5deg); opacity: 1; }
          70% { transform: scale(0.95) rotate(-2deg); }
          100% { transform: scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes splash-fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes splash-bar {
          0% { width: 0%; margin-left: 0%; }
          50% { width: 60%; margin-left: 20%; }
          100% { width: 0%; margin-left: 100%; }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  PullToRefresh
// ─────────────────────────────────────────────────────────────

export function PullToRefresh({
  onRefresh,
  enabled = true,
  threshold = 80,
  className = '',
  children,
  spinnerClassName = '',
}) {
  const [state, setState] = useState('idle'); // idle | pulling | ready | refreshing
  const [offset, setOffset] = useState(0);
  const touchStartY = useRef(null);
  const containerRef = useRef(null);
  const refreshingRef = useRef(false);

  const handleTouchStart = useCallback((e) => {
    if (window.scrollY > 0) return;
    touchStartY.current = e.touches[0].clientY;
    setState('pulling');
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (state === 'refreshing' || !touchStartY.current) return;
    const delta = e.touches[0].clientY - touchStartY.current;
    if (delta <= 0) { setOffset(0); setState('pulling'); return; }
    // Damping
    const damped = delta * 0.4;
    setOffset(Math.min(damped, threshold * 1.5));
    setState(damped >= threshold ? 'ready' : 'pulling');
  }, [state, threshold]);

  const handleTouchEnd = useCallback(async () => {
    if (state === 'ready' && !refreshingRef.current) {
      setOffset(threshold);
      setState('refreshing');
      refreshingRef.current = true;
      try {
        await onRefresh?.();
      } finally {
        refreshingRef.current = false;
        setState('idle');
        setOffset(0);
      }
    } else {
      setState('idle');
      setOffset(0);
    }
    touchStartY.current = null;
  }, [state, threshold, onRefresh]);

  if (!enabled) return <>{children}</>;

  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull indicator */}
      <div
        className="flex items-center justify-center overflow-hidden transition-all duration-200"
        style={{
          height: state === 'refreshing' ? 48 : offset,
          opacity: state === 'idle' ? 0 : 1,
        }}
        aria-hidden="true"
      >
        <div className="flex flex-col items-center gap-1 py-2">
          <div
            className="w-6 h-6 border-2 border-gray-400 border-t-transparent rounded-full"
            style={{
              animation: state === 'refreshing' ? 'pull-spin 0.6s linear infinite' : 'none',
              transform: state === 'ready' ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
            }}
          />
          <span className="text-xs text-gray-500 font-medium">
            {state === 'ready' ? 'Release to refresh' : state === 'refreshing' ? 'Refreshing...' : 'Pull to refresh'}
          </span>
        </div>
      </div>

      {/* Content */}
      <div
        style={{
          transform: state === 'refreshing' ? `translateY(48px)` : `translateY(${offset * 0.3}px)`,
          transition: state === 'idle' ? 'transform 0.2s ease' : 'none',
        }}
      >
        {children}
      </div>

      <style>{`
        @keyframes pull-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  SafeArea helper component (wraps children for notch safe area)
// ─────────────────────────────────────────────────────────────

export function SafeArea({ children, className = '', top = true, bottom = true }) {
  return (
    <div
      className={className}
      style={{
        paddingTop: top ? 'env(safe-area-inset-top)' : undefined,
        paddingBottom: bottom ? 'env(safe-area-inset-bottom)' : undefined,
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  SplashScreen (v2 with image logo)
// ─────────────────────────────────────────────────────────────

export function SplashScreenImage({
  logoSrc,
  appName = 'BookMe',
  backgroundColor = '#3b82f6',
  textColor = '#ffffff',
  duration = 2500,
  onComplete,
  className = '',
}) {
  const [visible, setVisible] = useState(true);
  const [fadeOut, setFadeOut] = useState(false);

  useEffect(() => {
    const minTime = new Promise((resolve) => setTimeout(resolve, Math.min(duration, 1500)));
    const checkLoaded = new Promise((resolve) => {
      if (document.readyState === 'complete') return resolve();
      window.addEventListener('load', resolve, { once: true });
    });

    Promise.all([minTime, checkLoaded]).then(() => {
      setFadeOut(true);
      setTimeout(() => {
        setVisible(false);
        onComplete?.();
      }, 500);
    });
  }, [duration, onComplete]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`fixed inset-0 z-[70] flex items-center justify-center transition-opacity duration-500 ${fadeOut ? 'opacity-0 pointer-events-none' : 'opacity-100'} ${className}`}
      style={{ backgroundColor }}
    >
      <div className="flex flex-col items-center">
        {/* Logo with subtle float animation */}
        {logoSrc && (
          <img
            src={logoSrc}
            alt={appName}
            className="w-24 h-24 object-contain mb-6 animate-float"
          />
        )}
        {!logoSrc && (
          <div className="text-6xl mb-6 animate-float">🚀</div>
        )}

        <h1
          className="text-2xl font-bold mb-2 tracking-tight"
          style={{ color: textColor, animation: 'fadeSlideUp 0.8s ease-out 0.3s both' }}
        >
          {appName}
        </h1>

        {/* Animated dots */}
        <div className="flex gap-1" style={{ animation: 'fadeSlideUp 0.6s ease-out 0.6s both' }}>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full"
              style={{
                backgroundColor: textColor,
                animation: `dotPulse 1.2s ease-in-out ${i * 0.15}s infinite`,
              }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
        @keyframes dotPulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1.2); }
        }
        .animate-float {
          animation: float 2.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
//  PWAReady Guard — ensures SW and translations are loaded
// ─────────────────────────────────────────────────────────────

export function PWAReady({ children, fallback }) {
  const [swReady, setSwReady] = useState(false);
  const [translationsReady, setTranslationsReady] = useState(false);

  useEffect(() => {
    // Service worker
    if (!('serviceWorker' in navigator)) {
      setSwReady(true);
      return;
    }
    navigator.serviceWorker.ready.then(
      () => setSwReady(true),
      () => setSwReady(true)
    );
  }, []);

  useEffect(() => {
    // Translations
    const t = window.__TRANSLATIONS__;
    if (!t || typeof window === 'undefined') {
      setTranslationsReady(true);
      return;
    }
    // If all loaded flag present, ready
    if (t.__allLoaded) { setTranslationsReady(true); return; }

    // Wait for load event then check
    const check = () => {
      const current = window.__TRANSLATIONS__;
      if (current && current.__allLoaded) {
        setTranslationsReady(true);
      }
    };
    if (document.readyState === 'complete') check();
    else window.addEventListener('load', check, { once: true });
  }, []);

  const ready = swReady && translationsReady;

  if (ready) return <>{children}</>;
  return <>{fallback || null}</>;
}

// ─────────────────────────────────────────────────────────────
//  Defaults Export
// ─────────────────────────────────────────────────────────────

export default {
  PWAInstallPrompt,
  OfflineIndicator,
  UpdateNotification,
  SplashScreen,
  SplashScreenImage,
  PullToRefresh,
  SafeArea,
  PWAReady,
};
