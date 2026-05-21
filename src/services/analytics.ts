import { app } from './firebaseApp';
import type { Analytics } from 'firebase/analytics';

let initPromise: Promise<Analytics | null> | null = null;
let cachedAnalytics: Analytics | null = null;

const hasMeasurementId = () => {
  const measurementId = import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined;
  return typeof measurementId === 'string' && measurementId.length > 0;
};

export const initAnalytics = (): Promise<Analytics | null> => {
  if (cachedAnalytics) return Promise.resolve(cachedAnalytics);
  if (initPromise) return initPromise;
  if (typeof window === 'undefined' || !hasMeasurementId()) {
    return Promise.resolve(null);
  }

  initPromise = import('firebase/analytics')
    .then(async ({ isSupported, getAnalytics }) => {
      const supported = await isSupported().catch(() => false);
      if (!supported) return null;
      cachedAnalytics = getAnalytics(app);
      return cachedAnalytics;
    })
    .catch((error) => {
      if (import.meta.env.DEV) {
        console.warn('Analytics baslatilamadi:', error);
      }
      return null;
    });

  return initPromise;
};

export const trackPageView = (path: string, title?: string) => {
  if (!cachedAnalytics) return;
  void import('firebase/analytics').then(({ logEvent }) => {
    if (!cachedAnalytics) return;
    logEvent(cachedAnalytics, 'page_view', {
      page_path: path,
      page_title: title ?? document.title,
      page_location: window.location.href,
    });
  }).catch(() => {});
};
