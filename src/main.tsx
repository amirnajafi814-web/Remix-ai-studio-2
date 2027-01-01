import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import {loadSavedAppTheme, saveAndApplyAppTheme} from './data/appThemes.ts';
import './index.css';

// Apply the user's selected color theme synchronously before first paint (zero flash)
if (typeof document !== 'undefined') {
  saveAndApplyAppTheme(loadSavedAppTheme());
}

// Automatically recover if a cached index.html references an old deploy's JS chunk
if (typeof window !== 'undefined') {
  const recoverFromStaleChunk = () => {
    try {
      const key = 'tadvingar_chunk_reload_at';
      const last = Number(window.sessionStorage.getItem(key) || '0');
      if (Number.isFinite(last) && Date.now() - last < 30_000) return;
      window.sessionStorage.setItem(key, String(Date.now()));
    } catch {
      return;
    }
    void import('./utils/cacheRecovery.ts').then(({clearAppCachesAndReload}) =>
      clearAppCachesAndReload({preserveFontsAndSfx: true})
    );
  };

  // Clear retry lock after healthy mount so future deploys always recover cleanly
  window.setTimeout(() => {
    try {
      window.sessionStorage.removeItem('tadvingar_chunk_reload_at');
    } catch {
      // ignore
    }
  }, 5000);

  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    recoverFromStaleChunk();
  });

  window.addEventListener('unhandledrejection', (event) => {
    const msg = String((event.reason && (event.reason.message || event.reason)) || '');
    if (/Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(msg)) {
      recoverFromStaleChunk();
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);

// Load decorative subtitle fonts asynchronously without blocking initial paint or using inline HTML handlers
if (typeof document !== 'undefined') {
  const loadExtraFonts = () => {
    const id = 'tadvingar-extra-fonts';
    if (document.getElementById(id)) return;
    const link = document.createElement('link');
    link.id = id;
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Anton&family=Bebas+Neue&family=Lalezar&family=Noto+Nastaliq+Urdu:wght@400;700&family=Oswald:wght@500;700&family=Pacifico&family=Permanent+Marker&family=Readex+Pro:wght@400;600;700&display=swap';
    document.head.appendChild(link);
  };
  if (typeof requestIdleCallback === 'function') {
    requestIdleCallback(loadExtraFonts, {timeout: 1500});
  } else {
    setTimeout(loadExtraFonts, 400);
  }
}

// Register the PWA service worker only in production builds so dev previews
// never get trapped behind stale cached HTML or reload loops from dev-sw.js.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          window.dispatchEvent(new CustomEvent('tadvingar:sw-update-ready'));
        },
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;
          const checkForUpdate = () => {
            if (navigator.onLine) {
              void registration
                .update()
                .then(() => {
                  try {
                    window.localStorage.setItem('tadvingar_offline_synced_at', String(Date.now()));
                  } catch {
                    // ignore quota errors
                  }
                })
                .catch(() => {});
            }
          };
          // Check immediately, on focus, visibility change, reconnect, and every 5 min
          checkForUpdate();
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') checkForUpdate();
          });
          window.addEventListener('focus', checkForUpdate);
          window.addEventListener('online', checkForUpdate);
          window.setInterval(checkForUpdate, 5 * 60 * 1000);
        },
        onRegisterError() {
          // Non-fatal in sandboxed preview iframes or restricted browsers.
        },
      });

      (window as unknown as { __tadvingarApplySwUpdate?: () => Promise<void> }).__tadvingarApplySwUpdate =
        async () => {
          try {
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(
                keys
                  .filter((k) => !k.includes('studio-local-fonts') && !k.includes('studio-local-sfx'))
                  .map((k) => caches.delete(k))
              );
            }
            await updateSW(true);
          } catch {
            // fallback hard reload
          }
          window.location.reload();
        };

      let reloadingForSw = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloadingForSw) return;
        const hadController = Boolean(window.sessionStorage.getItem('tadvingar_sw_seen'));
        window.sessionStorage.setItem('tadvingar_sw_seen', '1');
        if (hadController) {
          reloadingForSw = true;
          window.location.reload();
        }
      });
      if (navigator.serviceWorker.controller) {
        try {
          window.sessionStorage.setItem('tadvingar_sw_seen', '1');
        } catch {
          // ignore
        }
      }
    } catch {
      // Never block the app UI if service worker registration is disallowed.
    }
  } else {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        for (const reg of regs) {
          if (reg.active?.scriptURL.includes('dev-sw.js') || reg.installing?.scriptURL.includes('dev-sw.js')) {
            void reg.unregister();
          }
        }
      })
      .catch(() => {
        // Ignore in restricted iframe contexts.
      });
  }
}
