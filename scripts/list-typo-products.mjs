import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';

const serviceAccount = JSON.parse(readFileSync(new URL('../serviceAccountKey.json', import.meta.url), 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const snapshot = await db.collection('products').get();
const rows = [];
snapshot.forEach((doc) => {
  const d = doc.data();
  rows.push({
    id: doc.id,
    name: d.name,
    seoSlug: d.seoSlug,
    isActive: d.isActive,
    seoNoIndex: d.seoNoIndex,
    sku: d.sku,
  });
});
rows.sort((a, b) => a.id.localeCompare(b.id));
console.log(JSON.stringify(rows, null, 2));
process.exit(0);
