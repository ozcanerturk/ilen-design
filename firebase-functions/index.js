/**
 * Bu klasor artik DEPLOY edilen Firebase Cloud Functions icermiyor.
 *
 * Proje 2026-05'te Firebase Functions'tan Cloudflare Pages Functions'a tasindi
 * (Blaze planini gerektirmemek icin). Yeni HTTP endpoint'ler /functions/api/
 * altinda. Detay: memory/cloudflare-pages-functions-migration.md
 *
 * Bu klasor su anda yalnizca BUILD-TIME ve LOCAL SCRIPT amaciyla kullaniliyor:
 *
 *   - exportHomepageSnapshot.js   Cloudflare build sirasinda calisan Node script
 *                                 (public/homepage-snapshot.json uretir; deploy edilmez)
 *
 *   - setAdminClaim.js            ONE-TIME local script: ilk admin yetkisini Firebase
 *                                 Admin SDK + service account ile verir
 *                                 (Spark planinda Cloud Function olarak deploy EDILMEZ)
 *
 *   - factoryReset.js             LOCAL ONLY: tum koleksiyonlari sifirlayan tehlikeli
 *                                 operasyon — sadece sahibi yerel makineden calistirir
 *
 *   - backfillProductSearchTerms  LOCAL: bir defalik veri migration script
 *
 *   - contactFormSubmit.js,       LEGACY referansi — yeni implementasyon
 *     homepageSnapshotAdmin.js     /functions/api/ (Cloudflare Pages Functions) ve
 *                                  Next route handler'lari (src/app/api/) altinda.
 *
 *   NOT: Eski Firebase auto-deploy fonksiyonlari (snapshotAutoDeploy.js +
 *   cloudflareDeploy.js) 2026-05'te SILINDI — export edilmiyordu, canlida da
 *   deploy edilmemisti (Cloud Functions API kapali). Deploy tetikleme artik
 *   src/app/api/deploy (GitHub repository_dispatch) uzerinden, throttle dahil.
 *
 * Bu module.exports BOS — `firebase deploy --only functions` calisirsa "no functions"
 * cevabi verir. firebase.json'da functions key'i de kaldirildi.
 */
module.exports = {};
