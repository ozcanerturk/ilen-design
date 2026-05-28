import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';

const serviceAccount = JSON.parse(readFileSync(new URL('../serviceAccountKey.json', import.meta.url), 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const BAD_PATTERN = /-l-k|-l-k-|-pervazl-|-saaksi|-sakksi|-mekann|ahsapp/i;

const snapshot = await db.collection('products').get();
const badProducts = [];

snapshot.forEach((doc) => {
  const d = doc.data();
  const urls = [];
  if (typeof d.imageUrl === 'string') urls.push({ type: 'imageUrl', url: d.imageUrl });
  if (Array.isArray(d.gallery)) {
    d.gallery.forEach((u, i) => urls.push({ type: `gallery[${i}]`, url: u }));
  }
  if (Array.isArray(d.imageVariants)) {
    d.imageVariants.forEach((v, i) => {
      if (v?.url) urls.push({ type: `imageVariants[${i}]`, url: v.url, width: v.width, format: v.format });
    });
  }
  const bad = urls.filter((u) => BAD_PATTERN.test(u.url));
  if (bad.length > 0) {
    badProducts.push({
      id: doc.id,
      name: d.name,
      badCount: bad.length,
      totalUrls: urls.length,
      examples: bad.slice(0, 3).map((b) => `${b.type}: ${b.url.split('/').pop()}`),
    });
  }
});

console.log(`${badProducts.length} urunde bozuk slug var:\n`);
badProducts.forEach((p) => {
  console.log(`[${p.id}]`);
  console.log(`  Ad: ${p.name}`);
  console.log(`  Bozuk: ${p.badCount}/${p.totalUrls} URL`);
  p.examples.forEach((e) => console.log(`    - ${e}`));
  console.log();
});
process.exit(0);
