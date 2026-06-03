const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

if (getApps().length === 0) {
  initializeApp();
}

const CALLABLE_OPTIONS = {
  region: 'europe-west1',
  enforceAppCheck: true,
};

const ALLOWED_SNAPSHOT_KEYS = new Set([
  'version',
  'navbarTheme',
  'announcementKnown',
  'announcementMessages',
  'heroLayout',
  'heroSliderSettings',
  'storySettings',
  'heroBanners',
  'heroBannersKnown',
  'promoPosters',
  'promoPostersKnown',
  'productCategories',
  'productCategoryMeta',
  'homeProducts',
  'stories',
  'storiesKnown',
  'faqs',
  'faqsKnown',
  'testimonials',
  'testimonialsKnown',
  'portfolioItems',
  'portfolioItemsKnown',
  'aboutImages',
  'aboutImagesKnown',
  'generatedAt',
]);

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const stripUndefined = (value) => {
  if (Array.isArray(value)) {
    return value
      .map(stripUndefined)
      .filter((item) => item !== undefined);
  }

  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefined(item)])
    );
  }

  return value;
};

const sanitizeSnapshotPatch = (patch) => {
  if (!isPlainObject(patch)) {
    throw new HttpsError('invalid-argument', 'Snapshot patch map olmalidir.');
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(patch)) {
    if (!ALLOWED_SNAPSHOT_KEYS.has(key)) continue;
    sanitized[key] = stripUndefined(value);
  }

  if (Array.isArray(sanitized.heroBanners) && sanitized.heroBanners.length > 8) {
    throw new HttpsError('invalid-argument', 'Hero snapshot limiti asildi.');
  }
  if (Array.isArray(sanitized.promoPosters) && sanitized.promoPosters.length > 6) {
    throw new HttpsError('invalid-argument', 'Poster snapshot limiti asildi.');
  }
  if (Array.isArray(sanitized.stories) && sanitized.stories.length > 12) {
    throw new HttpsError('invalid-argument', 'Hikaye snapshot limiti asildi.');
  }
  if (Array.isArray(sanitized.faqs) && sanitized.faqs.length > 20) {
    throw new HttpsError('invalid-argument', 'SSS snapshot limiti asildi.');
  }
  if (Array.isArray(sanitized.testimonials) && sanitized.testimonials.length > 20) {
    throw new HttpsError('invalid-argument', 'Yorum snapshot limiti asildi.');
  }

  return sanitized;
};

exports.writeHomepageSnapshotPatch = onCall(
  CALLABLE_OPTIONS,
  async (request) => {
    if (!request.auth || request.auth.token.admin !== true) {
      throw new HttpsError('permission-denied', 'Yalnizca adminler snapshot yazabilir.');
    }

    const patch = sanitizeSnapshotPatch(request.data?.patch);
    const removeAllProducts = request.data?.removeAllProducts !== false;

    await getFirestore()
      .collection('settings')
      .doc('homepageSnapshot')
      .set({
        version: 1,
        ...patch,
        ...(removeAllProducts ? { allProducts: FieldValue.delete() } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });

    return {
      success: true,
      updatedKeys: Object.keys(patch),
    };
  }
);
