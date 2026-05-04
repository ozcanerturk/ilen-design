/**
 * Firebase Cloud Function: Admin Claim Yönetimi
 *
 * Bu fonksiyon bir kullanıcıya `admin: true` custom claim atar veya kaldırır.
 *
 * Kurulum:
 *   1. `npm install -g firebase-tools`
 *   2. `cd functions && npm install`
 *   3. Bu dosyayı functions/index.js içine entegre edin
 *   4. `firebase deploy --only functions`
 *
 * İlk admin nasıl oluşturulur?
 *   Hiç admin yoksa bu fonksiyon çağrılamaz (bootstrapping problemi).
 *   Çözüm: Firebase konsolundan veya bir kerelik script ile Admin SDK kullanın:
 *
 *   // bootstrap-admin.js (yerel, güvenli ortamda çalıştırın, commit ETMEYİN)
 *   const admin = require('firebase-admin');
 *   const serviceAccount = require('./serviceAccountKey.json');
 *   admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
 *   admin.auth().setCustomUserClaims('<UID>', { admin: true }).then(() => console.log('Tamam'));
 *
 * Claim atandıktan sonra kullanıcı oturumu yenilenmelidir (token ~1 saat geçerlidir).
 * FirebaseProvider.tsx içindeki `getIdTokenResult(true)` bunu otomatik yapar.
 */

// Firebase Functions v2 API kullanılıyor (v1 deprecated)
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { getApps, initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

// Çift initializeApp hatasını önle (test veya multi-file ortamları için)
if (getApps().length === 0) {
  initializeApp();
}

// Firebase UID formatı: alfanümerik, 1-128 karakter
const UID_REGEX = /^[a-zA-Z0-9]{1,128}$/;

/**
 * Yardımcı: Denetim kaydı oluştur.
 * Tüm yetki değişiklikleri Firestore'da izlenebilir şekilde saklanır.
 */
async function writeAuditLog(action, targetUid, callerUid) {
  try {
    await getFirestore()
      .collection('adminAuditLog')
      .add({
        action,       // 'grant' | 'revoke'
        targetUid,
        callerUid,
        timestamp: FieldValue.serverTimestamp(),
      });
  } catch (err) {
    // Log yazma hatası ana işlemi engellemez, ama kaydedilir
    console.error('[AuditLog] Yazma hatası:', err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// setAdminClaim — Kullanıcıya admin yetkisi ver
// ─────────────────────────────────────────────────────────────────────────────
exports.setAdminClaim = onCall(
  // HIGH-04 FIX: App Check zorunlu kılındı — token olmadan fonksiyona ulaşılamaz
  { enforceAppCheck: true },
  async (request) => {
    const context = request; // v2 API: context yerine request kullanılır

    // AÇIK-2 (FIX): Kimlik doğrulama ve admin claim kontrolü
    if (!context.auth || context.auth.token.admin !== true) {
      console.warn('[setAdminClaim] Yetkisiz erişim denemesi:', context.auth?.uid ?? 'anonim');
      throw new HttpsError('permission-denied', 'Yalnızca mevcut adminler bu işlemi yapabilir.');
    }

    const callerUid = context.auth.uid;
    const { uid } = context.data;

    // AÇIK-3 (FIX): UID format doğrulaması — boş string, obje veya zararlı değer engellendi
    if (!uid || typeof uid !== 'string' || !UID_REGEX.test(uid)) {
      throw new HttpsError('invalid-argument', 'Geçersiz UID formatı. Yalnızca alfanümerik karakterler, 1-128 karakter.');
    }

    // AÇIK-4 (FIX): Hedef kullanıcının var olup olmadığını doğrula
    // (Olmayan bir UID'ye claim atamak Firestore'da tutarsızlığa yol açar)
    try {
      await getAuth().getUser(uid);
    } catch {
      throw new HttpsError('not-found', `UID ${uid} için kullanıcı bulunamadı.`);
    }

    // AÇIK-5 (FIX): Mevcut claim'leri koru, sadece admin alanını güncelle
    // (setCustomUserClaims tüm claim'leri sıfırlar — mevcut olanları önce oku)
    let existingClaims;
    try {
      const userRecord = await getAuth().getUser(uid);
      existingClaims = userRecord.customClaims || {};
    } catch {
      // Hata olursa boş objeyle devam et
      existingClaims = {};
    }

    await getAuth().setCustomUserClaims(uid, { ...existingClaims, admin: true });

    // Denetim kaydı
    await writeAuditLog('grant', uid, callerUid);

    console.info(`[setAdminClaim] ${callerUid} tarafından ${uid} kullanıcısına admin yetkisi verildi.`);
    return { success: true, message: `Kullanıcı ${uid} artık admin.` };
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// removeAdminClaim — Admin yetkisini kaldır
// ─────────────────────────────────────────────────────────────────────────────
exports.removeAdminClaim = onCall(
  // HIGH-04 FIX: App Check zorunlu kılındı
  { enforceAppCheck: true },
  async (request) => {
    const context = request;

    if (!context.auth || context.auth.token.admin !== true) {
      console.warn('[removeAdminClaim] Yetkisiz erişim denemesi:', context.auth?.uid ?? 'anonim');
      throw new HttpsError('permission-denied', 'Yalnızca mevcut adminler bu işlemi yapabilir.');
    }

    const callerUid = context.auth.uid;
    const { uid } = context.data;

    if (!uid || typeof uid !== 'string' || !UID_REGEX.test(uid)) {
      throw new HttpsError('invalid-argument', 'Geçersiz UID formatı.');
    }

    // AÇIK-6 (FIX): Admin kendi kendini devre dışı bırakamaz
    // (Tek admin kendini silerse sistem kilitlenir)
    if (uid === callerUid) {
      throw new HttpsError('failed-precondition', 'Kendi admin yetkinizi kaldıramazsınız.');
    }

    // AÇIK-7 (FIX): { admin: false } yerine claim tamamen siliniyor
    // false değer bırakmak token boyutunu şişirir ve ileride kontrol hatalarına yol açar
    let existingClaims;
    try {
      const userRecord = await getAuth().getUser(uid);
      existingClaims = { ...(userRecord.customClaims || {}) };
    } catch {
      throw new HttpsError('not-found', `UID ${uid} için kullanıcı bulunamadı.`);
    }

    // admin claim'i tamamen sil (false bırakma)
    delete existingClaims.admin;
    await getAuth().setCustomUserClaims(uid, existingClaims);

    // Denetim kaydı
    await writeAuditLog('revoke', uid, callerUid);

    console.info(`[removeAdminClaim] ${callerUid} tarafından ${uid} kullanıcısının admin yetkisi kaldırıldı.`);
    return { success: true, message: `Kullanıcı ${uid} admin yetkisi kaldırıldı.` };
  }
);
