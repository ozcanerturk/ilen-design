const { onDocumentWritten } = require('firebase-functions/v2/firestore');
const { getApps, initializeApp } = require('firebase-admin/app');
const {
  performCloudflareDeploy,
  CLOUDFLARE_DEPLOY_HOOK_URL,
} = require('./cloudflareDeploy');

if (getApps().length === 0) {
  initializeApp();
}

const isValidDeployHookUrl = (value) =>
  typeof value === 'string' &&
  /^https:\/\/api\.cloudflare\.com\/client\/v4\/pages\/webhooks\/deploy_hooks\//.test(value);

exports.onHomepageSnapshotWritten = onDocumentWritten(
  {
    document: 'settings/homepageSnapshot',
    region: 'europe-west1',
    secrets: [CLOUDFLARE_DEPLOY_HOOK_URL],
    timeoutSeconds: 30,
  },
  async (event) => {
    const after = event.data?.after?.data();
    if (!after) {
      console.log('[onHomepageSnapshotWritten] Doc silindi, deploy atlandı.');
      return;
    }

    const deployHookUrl = CLOUDFLARE_DEPLOY_HOOK_URL.value();
    if (!isValidDeployHookUrl(deployHookUrl)) {
      console.warn('[onHomepageSnapshotWritten] CLOUDFLARE_DEPLOY_HOOK_URL tanımlı değil; otomatik deploy atlandı.');
      return;
    }

    const result = await performCloudflareDeploy({
      deployHookUrl,
      source: 'firestore:settings-homepageSnapshot',
      reason: 'Homepage snapshot doc güncellendi (otomatik tetikleme).',
      force: false,
      requestedBy: 'system:firestore-trigger',
      logTag: 'onHomepageSnapshotWritten',
    });

    if (result.throttled) {
      console.log(
        `[onHomepageSnapshotWritten] Throttle: ${result.retryAfterSeconds}s sonra tekrar denenebilir.`
      );
      return;
    }

    if (!result.success) {
      console.error('[onHomepageSnapshotWritten] Deploy başarısız:', result.error || result.message);
      return;
    }

    console.log('[onHomepageSnapshotWritten] Deploy tetiklendi:', result.responseStatus);
  }
);
