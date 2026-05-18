import { collection, getDocs } from 'firebase/firestore/lite';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { app } from './firebaseApp';
import { db } from './firebaseDb';
import { ensureAppCheck } from './firebaseAppCheck';

export const FACTORY_RESET_CONFIRM_TEXT = 'FABRİKA AYARLARINA DÖN';

const BACKUP_COLLECTIONS = [
  'products',
  'categories',
  'banners',
  'heroBanners',
  'stories',
  'faqs',
  'testimonials',
  'portfolio',
  'aboutImages',
];

interface FactoryResetCallableRequest {
  confirmText: string;
}

interface FactoryResetSummary {
  collections: Record<string, number | string>;
  settingsDocsDeleted: number;
  settingsDocsError?: string;
  r2Deleted: number;
  r2Error?: string;
  startedAt: string;
  completedAt?: string;
}

interface FactoryResetCallableResponse {
  success: boolean;
  summary: FactoryResetSummary;
}

const factoryResetCallable = httpsCallable<FactoryResetCallableRequest, FactoryResetCallableResponse>(
  getFunctions(app, 'europe-west1'),
  'factoryReset',
);

export const reauthenticateAdmin = async () => {
  const [{ GoogleAuthProvider, reauthenticateWithPopup }, { auth }] = await Promise.all([
    import('firebase/auth'),
    import('./firebaseAuth'),
  ]);
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Oturum bulunamadi. Lutfen tekrar giris yapin.');
  }

  const provider = new GoogleAuthProvider();
  await reauthenticateWithPopup(currentUser, provider);
  await currentUser.getIdToken(true);
};

export const downloadFirestoreBackup = async () => {
  const backup: Record<string, unknown[]> = {};

  for (const collectionPath of BACKUP_COLLECTIONS) {
    const snapshot = await getDocs(collection(db, collectionPath));
    backup[collectionPath] = snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));
  }

  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  link.href = url;
  link.download = `ilendesign-firestore-backup-${ts}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  const totals = Object.fromEntries(
    Object.entries(backup).map(([collectionPath, docs]) => [collectionPath, docs.length]),
  );
  return totals;
};

export const runFactoryReset = async (confirmText: string) => {
  if (confirmText !== FACTORY_RESET_CONFIRM_TEXT) {
    throw new Error('Onay metni eslemiyor.');
  }

  await ensureAppCheck();
  const result = await factoryResetCallable({ confirmText });
  return result.data;
};
