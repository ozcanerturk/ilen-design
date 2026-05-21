/**
 * Bootstrap Admin Script — Yerel kullanım icin
 *
 * Firebase'de bir kullaniciya `admin: true` custom claim atar veya kaldirir.
 * Cloud Functions olmadan ilk admin'i set etmek icin kullanilir (Spark plan).
 *
 * KURULUM (bir kere):
 *   1. Firebase Console → Project Settings → Service accounts → "Generate new private key"
 *      → Indirilen JSON'u repo root'una koy: `serviceAccountKey.json`
 *      (Dosya .gitignore'da, commit edilmiyor)
 *
 *   2. Yerel makinede firebase-admin yuklu olmali. Yoksa:
 *      `npm --prefix firebase-functions install` (zaten var)
 *
 * KULLANIM:
 *   # Admin yetkisi ver:
 *   node scripts/bootstrap-admin.mjs grant <UID>
 *
 *   # Admin yetkisini kaldir:
 *   node scripts/bootstrap-admin.mjs revoke <UID>
 *
 * UID'yi nereden alirsin?
 *   Firebase Console → Authentication → Users → ilgili kullaniciya tikla
 *   → User UID alaninda kopyala (28 karakter uzunlugunda)
 *
 * Claim atandiktan SONRA:
 *   - Tarayicidan cikis yap ve tekrar giris yap (yeni ID token alirsin)
 *   - Veya tarayicida F12 → Application → Storage → Clear site data → sayfayi yenile
 *   - Bu zaten otomatik: FirebaseProvider.tsx `getIdTokenResult(true)` ile ~1 saatte taze token alir
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SERVICE_ACCOUNT_PATH = resolve(__dirname, '..', 'serviceAccountKey.json');

const UID_REGEX = /^[a-zA-Z0-9]{1,128}$/;

const printUsageAndExit = () => {
  console.error('Kullanim:');
  console.error('  node scripts/bootstrap-admin.mjs grant <UID>');
  console.error('  node scripts/bootstrap-admin.mjs revoke <UID>');
  process.exit(1);
};

const action = process.argv[2];
const uid = process.argv[3];

if (!action || !uid) printUsageAndExit();
if (action !== 'grant' && action !== 'revoke') {
  console.error(`Gecersiz islem: "${action}". 'grant' veya 'revoke' kullanin.`);
  printUsageAndExit();
}
if (!UID_REGEX.test(uid)) {
  console.error(`Gecersiz UID formati: "${uid}". 1-128 alfanumerik karakter olmali.`);
  process.exit(1);
}

if (!existsSync(SERVICE_ACCOUNT_PATH)) {
  console.error(`serviceAccountKey.json bulunamadi: ${SERVICE_ACCOUNT_PATH}`);
  console.error('Firebase Console → Project Settings → Service accounts → "Generate new private key"');
  console.error('Indirilen dosyayi repo root\'una "serviceAccountKey.json" adiyla yerlestir.');
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));

initializeApp({ credential: cert(serviceAccount) });

const claims = action === 'grant' ? { admin: true } : {};

try {
  await getAuth().setCustomUserClaims(uid, claims);
  console.log(`OK: ${uid} icin admin claim ${action === 'grant' ? 'verildi' : 'kaldirildi'}.`);
  console.log('Etkin olmasi icin tarayicida cikis-giris yap veya storage temizle.');
  process.exit(0);
} catch (err) {
  console.error('Hata:', err?.message || err);
  process.exit(1);
}
