const { getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

if (getApps().length === 0) {
  initializeApp();
}

const TURKISH_CHAR_MAP = {
  '\u00e7': 'c',
  '\u011f': 'g',
  '\u0131': 'i',
  '\u00f6': 'o',
  '\u015f': 's',
  '\u00fc': 'u',
};

const normalizeProductSearchQuery = (value) =>
  String(value || '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00e7\u011f\u0131\u00f6\u015f\u00fc]/g, (char) => TURKISH_CHAR_MAP[char] || char)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const buildProductSearchTerms = (product) => {
  const terms = new Set();
  const text = [product.name, product.category, product.description].filter(Boolean).join(' ');
  const tokens = normalizeProductSearchQuery(text)
    .split(/[\s-]+/)
    .filter((token) => token.length >= 2);

  tokens.forEach((token) => {
    const maxPrefixLength = Math.min(token.length, 20);
    for (let length = 2; length <= maxPrefixLength; length += 1) {
      terms.add(token.slice(0, length));
    }
  });

  return Array.from(terms).slice(0, 90);
};

async function main() {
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
