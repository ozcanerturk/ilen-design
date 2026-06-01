const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

if (getApps().length === 0) {
  initializeApp();
}

let normalizeTurkishAscii;

const normalizeProductSearchQuery = (value) =>
  normalizeTurkishAscii(value)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const TOKEN_MIN_LENGTH = 2;
const TOKEN_PREFIX_MAX_LENGTH = 4;
const PRODUCT_SEARCH_TERM_LIMIT = 48;

const buildProductSearchTerms = (product) => {
  const terms = new Set();
  const text = [product.name, product.categoryName || product.category, product.colorName, product.description, product.seoKeywords].filter(Boolean).join(' ');
  const tokens = normalizeProductSearchQuery(text)
    .split(/[\s-]+/)
    .filter((token) => token.length >= TOKEN_MIN_LENGTH);

  tokens.forEach((token) => {
    const maxPrefixLength = Math.min(token.length, TOKEN_PREFIX_MAX_LENGTH);
    for (let length = TOKEN_MIN_LENGTH; length <= maxPrefixLength; length += 1) {
      terms.add(token.slice(0, length));
    }
    terms.add(token);
  });

  return Array.from(terms).slice(0, PRODUCT_SEARCH_TERM_LIMIT);
};

async function main() {
  ({ normalizeTurkishAscii } = await import('../src/utils/turkishSlug.js'));

  const db = getFirestore();
  const snapshot = await db.collection('products').get();

  let batch = db.batch();
  let pendingWrites = 0;
  let updated = 0;

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const searchTerms = buildProductSearchTerms(data);

    batch.set(docSnap.ref, {
      searchTerms,
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    pendingWrites += 1;
    updated += 1;

    if (pendingWrites === 450) {
      await batch.commit();
      batch = db.batch();
      pendingWrites = 0;
    }
  }

  if (pendingWrites > 0) {
    await batch.commit();
  }

  console.log(`Backfilled searchTerms for ${updated} products.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
