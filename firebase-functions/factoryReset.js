const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

if (getApps().length === 0) {
  initializeApp();
}

const IMAGE_UPLOADER_URL = defineSecret('IMAGE_UPLOADER_URL');

const ALLOWED_CALLABLE_ORIGINS = [
  'https://www.ilendesign.com',
  'https://ilendesign.com',
  /^http:\/\/localhost:(3000|4173|4182)$/,
  /^http:\/\/127\.0\.0\.1:(3000|4173|4182)$/,
];

const REQUIRED_CONFIRM_TEXT = 'FABRİKA AYARLARINA DÖN';
const REAUTH_MAX_AGE_SECONDS = 5 * 60;

const COLLECTIONS_TO_PURGE = [
  'products',
  'categories',
  'banners',
  'heroBanners',
  'promoPosters',
  'stories',
  'faqs',
  'testimonials',
  'portfolio',
  'aboutImages',
];

const SETTINGS_DOCS_TO_PURGE = [
  'homepageSnapshot',
];

const LOCK_DOC_REF = ['adminLocks', 'factoryReset'];
const LOCK_TTL_MS = 10 * 60 * 1000;

const writeAuditLog = async (entry) => {
  try {
    await getFirestore().collection('adminAuditLog').add({
      ...entry,
      timestamp: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[factoryReset] audit log yazilamadi:', err);
    throw new HttpsError('internal', 'Audit log yazilamadi.');
  }
};

const acquireLock = async (callerUid) => {
  const db = getFirestore();
  const lockRef = db.collection(LOCK_DOC_REF[0]).doc(LOCK_DOC_REF[1]);

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(lockRef);
    const now = Date.now();

    if (snap.exists) {
      const data = snap.data() || {};
      const acquiredAtMs = data.acquiredAt?.toMillis?.() || 0;
      if (acquiredAtMs && now - acquiredAtMs < LOCK_TTL_MS) {
        throw new HttpsError(
          'failed-precondition',
          `Baska bir factory reset islemi calisiyor (${data.callerUid || 'bilinmiyor'}). ${Math.round((LOCK_TTL_MS - (now - acquiredAtMs)) / 1000)}sn sonra tekrar deneyin.`,
        );
      }
    }

    tx.set(lockRef, {
      callerUid,
      acquiredAt: FieldValue.serverTimestamp(),
    });
  });
};

const releaseLock = async () => {
  try {
    await getFirestore().collection(LOCK_DOC_REF[0]).doc(LOCK_DOC_REF[1]).delete();
  } catch (err) {
    console.error('[factoryReset] lock kaldirilamadi:', err);
  }
};

const deleteCollection = async (collectionPath, batchSize = 400) => {
  const db = getFirestore();
  const collectionRef = db.collection(collectionPath);
  let totalDeleted = 0;

  while (true) {
    const snapshot = await collectionRef.limit(batchSize).get();
    if (snapshot.empty) break;

    const batch = db.batch();
    snapshot.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();

    totalDeleted += snapshot.size;
    if (snapshot.size < batchSize) break;
  }

  return totalDeleted;
};

const deleteSettingsDocs = async (docIds) => {
  const db = getFirestore();
  const batch = db.batch();
  docIds.forEach((docId) => {
    batch.delete(db.collection('settings').doc(docId));
  });
  await batch.commit();
};

const purgeR2Bucket = async (idToken, uploaderUrl) => {
  if (!uploaderUrl) {
    throw new HttpsError('failed-precondition', 'IMAGE_UPLOADER_URL secret tanimli degil.');
  }

  const purgeEndpoint = uploaderUrl.replace(/\/+$/, '') + '/admin/purge';
  let totalDeleted = 0;
  let attempts = 0;
  const maxAttempts = 10;

  while (attempts < maxAttempts) {
    attempts += 1;

    let response;
    try {
      response = await fetch(purgeEndpoint, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${idToken}` },
        signal: AbortSignal.timeout(28_000),
      });
    } catch (err) {
      throw new HttpsError('internal', `R2 worker erisim hatasi: ${err.message || err}`);
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new HttpsError('internal', `R2 worker yanit cozulemedi (HTTP ${response.status}).`);
    }

    if (!response.ok || data.success !== true) {
      throw new HttpsError('internal', data.error || `R2 silme basarisiz (HTTP ${response.status}).`);
    }

    totalDeleted += typeof data.deleted === 'number' ? data.deleted : 0;
    if (!data.truncated) break;
  }

  return totalDeleted;
};

exports.factoryReset = onCall(
  {
    region: 'europe-west1',
    cors: ALLOWED_CALLABLE_ORIGINS,
    enforceAppCheck: true,
    secrets: [IMAGE_UPLOADER_URL],
    timeoutSeconds: 540,
    memory: '512MiB',
  },
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      throw new HttpsError('permission-denied', 'Yalnizca adminler factory reset calistirabilir.');
    }

    const callerUid = request.auth.uid;
    const callerEmail = request.auth.token.email || 'bilinmiyor';

    const confirmText = typeof request.data?.confirmText === 'string' ? request.data.confirmText : '';
    if (confirmText !== REQUIRED_CONFIRM_TEXT) {
      throw new HttpsError('invalid-argument', 'Onay metni eslemiyor.');
    }

    const authTime = request.auth.token.auth_time;
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof authTime !== 'number' || nowSec - authTime > REAUTH_MAX_AGE_SECONDS) {
      throw new HttpsError(
        'failed-precondition',
        'Bu islem icin yeniden kimlik dogrulamasi gerekli (Google ile reauth).',
      );
    }

    await acquireLock(callerUid);

    const summary = {
      collections: {},
      settingsDocsDeleted: 0,
      r2Deleted: 0,
      startedAt: new Date().toISOString(),
    };

    try {
      for (const collectionPath of COLLECTIONS_TO_PURGE) {
        try {
          summary.collections[collectionPath] = await deleteCollection(collectionPath);
        } catch (err) {
          console.error(`[factoryReset] ${collectionPath} silinemedi:`, err);
          summary.collections[collectionPath] = `error: ${err.message || 'bilinmiyor'}`;
        }
      }

      try {
        await deleteSettingsDocs(SETTINGS_DOCS_TO_PURGE);
        summary.settingsDocsDeleted = SETTINGS_DOCS_TO_PURGE.length;
      } catch (err) {
        console.error('[factoryReset] settings docs silinemedi:', err);
        summary.settingsDocsError = err.message || 'bilinmiyor';
      }

      try {
        const callerIdToken = (request.rawRequest?.headers?.authorization || '').replace(/^Bearer\s+/i, '');
        if (!callerIdToken) {
          throw new HttpsError('internal', 'Caller ID token bulunamadi (R2 worker icin gerekli).');
        }
        summary.r2Deleted = await purgeR2Bucket(callerIdToken, IMAGE_UPLOADER_URL.value());
      } catch (err) {
        console.error('[factoryReset] R2 silinemedi:', err);
        summary.r2Error = err.message || 'bilinmiyor';
      }

      summary.completedAt = new Date().toISOString();

      await writeAuditLog({
        action: 'factory_reset',
        callerUid,
        callerEmail,
        summary,
      });

      return { success: true, summary };
    } finally {
      await releaseLock();
    }
  },
);
