import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';

const serviceAccount = JSON.parse(readFileSync(new URL('../serviceAccountKey.json', import.meta.url), 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const ID_MAP = {
  'ahsap-dis-mekan-saaksi-70x30x100': 'ahsap-dis-mekan-saksi-beyaz-70x30x100',
  'ahsap-dis-mekan-sakksi-35x30x100': 'ahsap-dis-mekan-saksi-beyaz-50x30x100',
  'ahsap-dis-mekann-saksi-35x30x100': 'ahsap-dis-mekan-saksi-gri-35x30x100',
  'ahsap-dis-mekann-saksi-50x30x100': 'ahsap-dis-mekan-saksi-gri-50x30x100',
  'ahsap-dis-mekann-saksi-60x30x100': 'ahsap-dis-mekan-saksi-beyaz-60x30x100',
  'ahsapp-dis-mekan-saksi-60x30x100': 'ahsap-dis-mekan-saksi-gri-60x30x100',
  'ahsapp-dis-mekan-saksi-70x30x100': 'ahsap-dis-mekan-saksi-gri-70x30x100',
};

// 1) productReviewAggregates: doc ID = productId. Rename gerek.
console.log('[1/2] productReviewAggregates rename:');
for (const [oldId, newId] of Object.entries(ID_MAP)) {
  const oldRef = db.doc(`productReviewAggregates/${oldId}`);
  const snap = await oldRef.get();
  if (!snap.exists) {
    console.log(`  ATLA: ${oldId} aggregate yok`);
    continue;
  }
  const newRef = db.doc(`productReviewAggregates/${newId}`);
  const existing = await newRef.get();
  if (existing.exists) {
    console.log(`  HATA: ${newId} aggregate zaten var, atla`);
    continue;
  }
  await newRef.set(snap.data());
  await oldRef.delete();
  console.log(`  OK ${oldId} -> ${newId}`);
}

// 2) productReviews: productId field'ı eski ID'ye işaret edenleri güncelle.
console.log('\n[2/2] productReviews productId field guncelleme:');
const reviewsSnap = await db.collection('productReviews').get();
let updated = 0;
for (const doc of reviewsSnap.docs) {
  const data = doc.data();
  const oldProductId = data.productId;
  if (oldProductId && ID_MAP[oldProductId]) {
    const newProductId = ID_MAP[oldProductId];
    await doc.ref.update({ productId: newProductId });
    console.log(`  OK ${doc.id}: ${oldProductId} -> ${newProductId}`);
    updated++;
  }
}
console.log(`  ${updated} review guncellendi.`);

process.exit(0);
