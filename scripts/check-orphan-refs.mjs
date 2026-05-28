import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';

const serviceAccount = JSON.parse(readFileSync(new URL('../serviceAccountKey.json', import.meta.url), 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const OLD_IDS = [
  'ahsap-dis-mekan-saaksi-70x30x100',
  'ahsap-dis-mekan-sakksi-35x30x100',
  'ahsap-dis-mekann-saksi-35x30x100',
  'ahsap-dis-mekann-saksi-50x30x100',
  'ahsap-dis-mekann-saksi-60x30x100',
  'ahsapp-dis-mekan-saksi-60x30x100',
  'ahsapp-dis-mekan-saksi-70x30x100',
];

console.log('Tum koleksiyonlari listele:');
const colls = await db.listCollections();
for (const c of colls) {
  console.log(' -', c.id);
}

console.log('\nEski ID referansi taramasi (productId, productIds, items[].productId):');
for (const coll of colls) {
  if (coll.id === 'products') continue;
  const snap = await coll.get();
  let hits = 0;
  snap.forEach((doc) => {
    const data = doc.data();
    const str = JSON.stringify(data);
    for (const oldId of OLD_IDS) {
      if (str.includes(oldId)) {
        hits++;
        console.log(`  HIT: ${coll.id}/${doc.id} -> ${oldId}`);
      }
    }
  });
  if (hits === 0) console.log(`  ${coll.id}: temiz (${snap.size} doc taradi)`);
}
process.exit(0);
