import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
// 1. App Check importlarını ekle
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';

// F-01 FIX: Firebase config env variable'lardan okunuyor.
// JSON import yerine VITE_ prefix'li env var kullanmak,
// config'in build artifact'lar dışında yayılmasını engeller
// ve Firebase Console'dan API key kısıtlaması yapılmasını kolaylaştırır.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string,
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();


// 2. App Check'i başlat
if (typeof window !== "undefined") {
  if (import.meta.env.DEV) {
    // Yalnızca geliştirme ortamında — production build'e dahil edilmez
    (window as Window & { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });
}


export const db = getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);
