import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';
import { preloadHomepageHeroImages, readCachedHomepageSnapshot } from './services/homepageSnapshot';
import { loadPublicDarkThemeStyles, PUBLIC_DARK_THEME_STORAGE_KEY } from './utils/publicDarkThemeStyles';
import { runAfterCriticalPaint } from './utils/runAfterCriticalPaint';

const CHUNK_RECOVERY_KEY = 'ilen:chunk-recovery';
const APP_CHECK_WARMUP_DELAY_MS = 12000;

const getErrorMessage = (error: unknown) => {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return String(error || '');
};

const isStaleChunkError = (error: unknown) =>
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk/i.test(getErrorMessage(error));

const recoverFromStaleChunk = (error: unknown) => {
  if (!isStaleChunkError(error)) return;

  try {
    const recoveryKey = `${CHUNK_RECOVERY_KEY}:${window.location.pathname}`;
    if (sessionStorage.getItem(recoveryKey) === 'true') return;
    sessionStorage.setItem(recoveryKey, 'true');
  } catch {
    return;
  }

  window.location.reload();
};

window.addEventListener('error', (event) => {
  recoverFromStaleChunk(event.error || event.message);
});

window.addEventListener('unhandledrejection', (event) => {
  recoverFromStaleChunk(event.reason);
});

const initialPath = window.location.pathname.replace(/\/+$/, '') || '/';
const isAdminPath = initialPath === '/admin' || initialPath.startsWith('/admin/');

const shouldLoadInitialPublicDarkThemeStyles = () => {
  if (isAdminPath) return false;

  try {
    return localStorage.getItem(PUBLIC_DARK_THEME_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

const mountApp = () => {
  const rootEl = document.getElementById('root');
  if (!rootEl) {
    throw new Error('Root element not found');
  }

  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
};

if (shouldLoadInitialPublicDarkThemeStyles()) {
  void loadPublicDarkThemeStyles()
    .catch((error) => {
      if (import.meta.env.DEV) {
        console.warn('Public dark theme styles could not be loaded:', error);
      }
    })
    .finally(mountApp);
} else {
  mountApp();
}

if (!isAdminPath) {
  preloadHomepageHeroImages(readCachedHomepageSnapshot());
  runAfterCriticalPaint(() => {
    void import('./services/firebaseAppCheck')
      .then(({ ensureAppCheck }) => ensureAppCheck())
      .catch((error) => {
        if (import.meta.env.DEV) {
          console.warn('Firebase App Check warm-up failed:', error);
        }
      });
  }, APP_CHECK_WARMUP_DELAY_MS);
  // bootstrapHomepageSnapshot() (18s sonra Firestore refresh) kaldirildi:
  // settings/homepageSnapshot doc'una yazilinca onHomepageSnapshotWritten Cloud Function'i
  // Cloudflare Pages re-deploy tetikliyor (firebase-functions/snapshotAutoDeploy.js).
  // Inline + /homepage-snapshot.json otomatik taze; client tarafinda visible swap olmuyor.
}
