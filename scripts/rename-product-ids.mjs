import admin from 'firebase-admin';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const serviceAccount = JSON.parse(readFileSync(new URL('../serviceAccountKey.json', import.meta.url), 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

const RENAMES = [
  { oldId: 'ahsap-dis-mekan-saaksi-70x30x100', newId: 'ahsap-dis-mekan-saksi-beyaz-70x30x100' },
  { oldId: 'ahsap-dis-mekan-sakksi-35x30x100', newId: 'ahsap-dis-mekan-saksi-beyaz-50x30x100' },
  { oldId: 'ahsap-dis-mekann-saksi-35x30x100', newId: 'ahsap-dis-mekan-saksi-gri-35x30x100' },
  { oldId: 'ahsap-dis-mekann-saksi-50x30x100', newId: 'ahsap-dis-mekan-saksi-gri-50x30x100' },
  { oldId: 'ahsap-dis-mekann-saksi-60x30x100', newId: 'ahsap-dis-mekan-saksi-beyaz-60x30x100' },
  { oldId: 'ahsapp-dis-mekan-saksi-60x30x100', newId: 'ahsap-dis-mekan-saksi-gri-60x30x100' },
  { oldId: 'ahsapp-dis-mekan-saksi-70x30x100', newId: 'ahsap-dis-mekan-saksi-gri-70x30x100' },
];

const backupDir = new URL('../scripts/backups/', import.meta.url);
if (!existsSync(backupDir)) mkdirSync(backupDir, { recursive: true });
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const backupPath = new URL(`./backups/products-backup-${timestamp}.json`, import.meta.url);

console.log('[1/4] Backup aliniyor...');
const allSnap = await db.collection('products').get();
const backup = [];
allSnap.forEach((doc) => backup.push({ id: doc.id, data: doc.data() }));
writeFileSync(backupPath, JSON.stringify(backup, null, 2), 'utf8');
console.log(`   ${backup.length} ürün yedeklendi -> ${backupPath.pathname}`);

console.log('\n[2/4] Yeni ID çakismasi var mi?');
const existingIds = new Set(backup.map((b) => b.id));
for (const r of RENAMES) {
  if (existingIds.has(r.newId)) {
    console.error(`   HATA: ${r.newId} zaten var, rename iptal.`);
    process.exit(1);
  }
  if (!existingIds.has(r.oldId)) {
    console.error(`   HATA: ${r.oldId} Firestore'da yok, rename iptal.`);
    process.exit(1);
  }
}
console.log('   OK - tum yeni ID\'ler bos.');

console.log('\n[3/4] Rename başlıyor...');
for (const { oldId, newId } of RENAMES) {
  const oldRef = db.doc(`products/${oldId}`);
  const newRef = db.doc(`products/${newId}`);
  const snap = await oldRef.get();
  if (!snap.exists) {
    console.warn(`   ATLA: ${oldId} bulunamadi`);
    continue;
  }
  const data = snap.data();
  const newData = {
    ...data,
    id: newId,
    sku: data.sku === oldId ? newId : data.sku,
    seoSlug: newId,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  };

  await newRef.set(newData);
  await oldRef.delete();
  console.log(`   OK ${oldId} -> ${newId}`);
}

console.log('\n[4/4] Tamamlandi.');
process.exit(0);
