const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue, Timestamp } = require('firebase-admin/firestore');

if (getApps().length === 0) {
  initializeApp();
}

const CLOUDFLARE_DEPLOY_HOOK_URL = defineSecret('CLOUDFLARE_DEPLOY_HOOK_URL');
const DEPLOY_STATE_REF = ['adminDeployState', 'seo'];
const MIN_DEPLOY_INTERVAL_MS = 10 * 60 * 1000;
const MIN_FORCE_DEPLOY_INTERVAL_MS = 60 * 1000;
const ALLOWED_CALLABLE_ORIGINS = [
  'https://www.ilendesign.com',
  'https://ilendesign.com',
  /^http:\/\/localhost:(3000|4173|4182)$/,
  /^http:\/\/127\.0\.0\.1:(3000|4173|4182)$/,
];

const safeSource = (value) => {
  if (typeof value !== 'string') return 'admin';
  return value
    .trim()
    .replace(/[^a-zA-Z0-9:._/@-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120) || 'admin';
};

const writeDeployLog = async (payload) => {
  try {
    await getFirestore().collection('seoDeployLog').add({
      ...payload,
      timestamp: FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.error('[triggerCloudflarePagesDeploy] Log yazilamadi:', err);
  }
};

const createDeployTimeoutSignal = () => {
  if (typeof AbortSignal === 'undefined' || typeof AbortSignal.timeout !== 'function') {
    return undefined;
  }
  return AbortSignal.timeout(20_000);
};

const performCloudflareDeploy = async ({
  deployHookUrl,
  source,
  reason,
  force,
  requestedBy,
  logTag,
}) => {
  const db = getFirestore();
  const stateRef = db.doc(DEPLOY_STATE_REF.join('/'));
  const nowMs = Date.now();

  const reservation = await db.runTransaction(async (transaction) => {
    const snapshot = await transaction.get(stateRef);
    const data = snapshot.exists ? snapshot.data() : {};
    const lastRequestedAt = data.lastRequestedAt;
    const lastRequestedMs = typeof lastRequestedAt?.toMillis === 'function' ? lastRequestedAt.toMillis() : 0;
    const previousStatus = typeof data.status === 'string' ? data.status : '';
    const minIntervalMs = force ? MIN_FORCE_DEPLOY_INTERVAL_MS : MIN_DEPLOY_INTERVAL_MS;
    const remainingMs = minIntervalMs - (nowMs - lastRequestedMs);

    if (previousStatus !== 'failed' && remainingMs > 0) {
      return {
        shouldTrigger: false,
        remainingMs,
        lastRequestedAt: lastRequestedMs ? new Date(lastRequestedMs).toISOString() : null,
      };
    }

    transaction.set(stateRef, {
      status: 'requested',
      source,
      reason,
      force,
      requestedBy,
      lastRequestedAt: Timestamp.fromMillis(nowMs),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    return { shouldTrigger: true, remainingMs: 0, lastRequestedAt: null };
  });

  if (!reservation.shouldTrigger) {
    return {
      success: true,
      triggered: false,
      throttled: true,
      retryAfterSeconds: Math.ceil(reservation.remainingMs / 1000),
      message: 'Yakinda bir SEO yayini tetiklenmis; Cloudflare deploy istegi tekrar gonderilmedi.',
    };
  }

  await writeDeployLog({
    status: 'requested',
    source,
    reason,
    force,
    requestedBy,
  });

  let response;
  try {
    response = await fetch(deployHookUrl, {
      method: 'POST',
      signal: createDeployTimeoutSignal(),
    });
  } catch (err) {
    await stateRef.set({
      status: 'failed',
      error: err.message,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    await writeDeployLog({
      status: 'failed',
      source,
      reason,
      force,
      requestedBy,
      error: err.message,
    });
    const message = `Cloudflare deploy hook cagrilamadi: ${err.message}`;
    console.error(`[${logTag}] ${message}`);
    return { success: false, triggered: false, throttled: false, error: message, message };
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const error = `Cloudflare ${response.status}: ${body.slice(0, 300)}`;
    await stateRef.set({
      status: 'failed',
      responseStatus: response.status,
      error,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
    await writeDeployLog({
      status: 'failed',
      source,
      reason,
      force,
      requestedBy,
      responseStatus: response.status,
      error,
    });
    console.error(`[${logTag}] ${error}`);
    return { success: false, triggered: false, throttled: false, responseStatus: response.status, error, message: error };
  }

  await stateRef.set({
    status: 'triggered',
    responseStatus: response.status,
    triggeredAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  }, { merge: true });
  await writeDeployLog({
    status: 'triggered',
    source,
    reason,
    force,
    requestedBy,
    responseStatus: response.status,
  });

  return {
    success: true,
    triggered: true,
    throttled: false,
    responseStatus: response.status,
    message: 'Cloudflare deploy tetiklendi. Sitemap ve prerender HTML build sonunda yenilenecek.',
  };
};

exports.performCloudflareDeploy = performCloudflareDeploy;
exports.CLOUDFLARE_DEPLOY_HOOK_URL = CLOUDFLARE_DEPLOY_HOOK_URL;
exports.safeSource = safeSource;

exports.triggerCloudflarePagesDeploy = onCall(
  {
    region: 'europe-west1',
    cors: ALLOWED_CALLABLE_ORIGINS,
    enforceAppCheck: true,
    secrets: [CLOUDFLARE_DEPLOY_HOOK_URL],
    timeoutSeconds: 30,
  },
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      console.warn('[triggerCloudflarePagesDeploy] Yetkisiz deneme:', request.auth?.uid || 'anonim');
      throw new HttpsError('permission-denied', 'Yalnizca adminler SEO yayinini tetikleyebilir.');
    }

    const deployHookUrl = CLOUDFLARE_DEPLOY_HOOK_URL.value();
    if (!deployHookUrl || !/^https:\/\/api\.cloudflare\.com\/client\/v4\/pages\/webhooks\/deploy_hooks\//.test(deployHookUrl)) {
      throw new HttpsError(
        'failed-precondition',
        'CLOUDFLARE_DEPLOY_HOOK_URL secret tanimli degil veya Cloudflare deploy hook URL formatinda degil.'
      );
    }

    const result = await performCloudflareDeploy({
      deployHookUrl,
      source: safeSource(request.data?.source),
      reason: typeof request.data?.reason === 'string' ? request.data.reason.slice(0, 160) : '',
      force: request.data?.force === true,
      requestedBy: request.auth.uid,
      logTag: 'triggerCloudflarePagesDeploy',
    });

    if (!result.success) {
      throw new HttpsError('internal', result.error || result.message);
    }

    return result;
  }
);
