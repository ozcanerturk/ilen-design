import { app } from './firebaseApp';

let appCheckInitialized = false;
let missingSiteKeyWarningShown = false;
let appCheckInitializationPromise: Promise<void> | null = null;

export const ensureAppCheck = async () => {
  if (appCheckInitialized || typeof window === 'undefined') return;
  if (appCheckInitializationPromise) return appCheckInitializationPromise;

  const siteKey = import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY;
  if (!siteKey) {
    if (import.meta.env.DEV && !missingSiteKeyWarningShown) {
      console.warn('Firebase App Check site key is missing; App Check was not initialized.');
      missingSiteKeyWarningShown = true;
    }
    return;
  }

  appCheckInitializationPromise = (async () => {
    const debugToken = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;
    if (import.meta.env.DEV && debugToken) {
      (window as Window & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        debugToken === 'true' ? true : debugToken;
    }

    const { initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');

    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });

    appCheckInitialized = true;
  })().finally(() => {
    appCheckInitializationPromise = null;
  });

  return appCheckInitializationPromise;
};
