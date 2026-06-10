import { app } from './firebaseApp';

type AppCheckRuntimeState = {
  initialized: boolean;
  initializationPromise: Promise<void> | null;
  missingSiteKeyWarningShown: boolean;
};

const appCheckRuntimeState: AppCheckRuntimeState = {
  initialized: false,
  initializationPromise: null,
  missingSiteKeyWarningShown: false,
};

const isAppCheckAlreadyInitializedError = (error: unknown) => {
  if (!(error instanceof Error)) return false;

  const firebaseError = error as Error & { code?: string };
  return (
    firebaseError.code === 'appCheck/already-initialized' ||
    error.message.includes('already called initializeAppCheck') ||
    error.message.includes('already initialized')
  );
};

export const ensureAppCheck = async () => {
  if (typeof window === 'undefined') return;

  const state = appCheckRuntimeState;
  if (state.initialized) return;
  if (state.initializationPromise) return state.initializationPromise;

  const siteKey = process.env.NEXT_PUBLIC_FIREBASE_APP_CHECK_SITE_KEY;
  if (!siteKey) {
    if (process.env.NODE_ENV !== 'production' && !state.missingSiteKeyWarningShown) {
      console.warn('Firebase App Check site key is missing; App Check was not initialized.');
      state.missingSiteKeyWarningShown = true;
    }
    return;
  }

  state.initializationPromise = (async () => {
    const debugToken = process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN;
    if (process.env.NODE_ENV !== 'production' && debugToken) {
      (window as Window & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        debugToken === 'true' ? true : debugToken;
    }

    const { getToken, initializeAppCheck, ReCaptchaV3Provider } = await import('firebase/app-check');
    let appCheckInstance: ReturnType<typeof initializeAppCheck> | null = null;

    try {
      appCheckInstance = initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(siteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (error) {
      if (!isAppCheckAlreadyInitializedError(error)) throw error;
    }

    if (process.env.NODE_ENV === 'production' && appCheckInstance) {
      await getToken(appCheckInstance, false);
    }

    state.initialized = true;
  })().finally(() => {
    state.initializationPromise = null;
  });

  return state.initializationPromise;
};
