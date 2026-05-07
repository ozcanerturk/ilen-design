import { initializeApp, getApps, getApp } from 'firebase/app';

const firebaseEnv = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

const missingFirebaseEnvKeys = Object.entries(firebaseEnv)
  .filter(([, value]) => !value)
  .map(([key]) => key);

if (missingFirebaseEnvKeys.length > 0) {
  const message = `Eksik Firebase ortam degiskenleri: ${missingFirebaseEnvKeys.join(', ')}`;
  if (import.meta.env.PROD) {
    console.error(message);
  } else {
    console.warn(message);
  }
}

const firebaseConfig = {
  apiKey: firebaseEnv.VITE_FIREBASE_API_KEY || '',
  authDomain: firebaseEnv.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: firebaseEnv.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: firebaseEnv.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: firebaseEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: firebaseEnv.VITE_FIREBASE_APP_ID || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID as string | undefined,
};

export const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
