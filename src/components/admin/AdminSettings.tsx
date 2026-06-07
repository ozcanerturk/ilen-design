import { useState } from 'react';
import { ShieldCheck, Trash2 } from 'lucide-react';
import { collection, getDocs, getDoc, doc } from 'firebase/firestore/lite';
import { db } from '../../services/firebaseDb';
import {
  collectImageUrlsDeep,
  garbageCollectOrphanImages,
  type OrphanGcResult,
} from '../../utils/imageUpload';

// R2 gorseli kullanan TUM Firestore koleksiyonlari. Yetim temizligi whitelist'i
// bunlarin HEPSINDEN toplanmali; eksik kalan koleksiyonun gorselleri yanlislikla
// "yetim" sanilip SILINIR. (products: urunler, heroBanners: anasayfa banner'lari,
// portfolio: calismalar, aboutImages: hakkimizda, blogPosts: blog kapak, vb.)
// NOT: `settings` koleksiyonu collection-level read'e KAPALI (firestore.rules) ->
// getDocs(collection(db,'settings')) 403 verir. Onun gorsel iceren dokumanlari
// (homepageSnapshot, general/logo) ayrica getDoc ile tek tek okunur (asagida).
const IMAGE_BEARING_COLLECTIONS = [
  'products',
  'heroBanners',
  'portfolio',
  'aboutImages',
  'productionProcessImages',
  'blogPosts',
];

// settings koleksiyonundaki gorsel iceren BILINEN dokumanlar (collection okunamadigi
// icin tek tek). homepageSnapshot zaten diger koleksiyonlarin kopyasi ama emniyet
// icin yine tariyoruz (fazladan whitelist zarar vermez; eksik whitelist tehlikeli).
const IMAGE_BEARING_SETTINGS_DOCS = ['homepageSnapshot', 'general'];

// Admin Yetkisi Ver/Al butonu KALDIRILDI: setAdminClaim/removeAdminClaim
// Firebase Cloud Function'lari Spark planinda DEPLOY EDILMIYOR (proje
// 2026-05'te Firebase Functions'tan Cloudflare Pages Functions'a tasindi,
// Blaze plani gerektirmemek icin). httpsCallable cagrisi canlida
// "functions/not-found" hatasi veriyordu. Yeni admin yetkisi, sahibin yerel
// makinesinden `firebase-functions/setAdminClaim.js` (Admin SDK + service
// account) script'i ile verilir.
export default function AdminSettings() {
  const [gcBusy, setGcBusy] = useState(false);
  const [gcResult, setGcResult] = useState<OrphanGcResult | null>(null);
  const [gcError, setGcError] = useState<string | null>(null);

  // TUM gorsel iceren koleksiyonlardan kullanilan gorsel URL'lerini toplar (whitelist).
  // KRITIK: eksiksiz olmali; eksik whitelist gercek gorselleri yetim sanip siler.
  // Her dokuman ALAN ADINDAN BAGIMSIZ derinlemesine taranir (collectImageUrlsDeep).
  const collectAllUsedImageUrls = async (): Promise<string[]> => {
    const urls = new Set<string>();
    const errors: string[] = [];
    // Koleksiyon-bazli okunabilen kaynaklar
    for (const collectionName of IMAGE_BEARING_COLLECTIONS) {
      try {
        const snap = await getDocs(collection(db, collectionName));
        snap.forEach((docSnap) => collectImageUrlsDeep(docSnap.data(), urls));
      } catch (err) {
        errors.push(collectionName);
        console.error(`[orphan-gc] '${collectionName}' okunamadi:`, err);
      }
    }
    // settings: collection okunamaz -> bilinen dokumanlari tek tek oku
    for (const docId of IMAGE_BEARING_SETTINGS_DOCS) {
      try {
        const snap = await getDoc(doc(db, 'settings', docId));
        if (snap.exists()) collectImageUrlsDeep(snap.data(), urls);
      } catch (err) {
        errors.push(`settings/${docId}`);
        console.error(`[orphan-gc] 'settings/${docId}' okunamadi:`, err);
      }
    }
    // GUVENLIK: bir kaynak okunamadiysa whitelist EKSIK olabilir -> o gorseller
    // yanlislikla yetim sanilabilir. Kullaniciyi uyar, silmeyi engelle.
    if (errors.length > 0) {
      throw new Error(
        `Bazi gorsel kaynaklari okunamadi (${errors.join(', ')}). ` +
        `Whitelist eksik kalabilir; guvenlik icin silme iptal. Tekrar deneyin.`
      );
    }
    return [...urls];
  };

  // Once dryRun: kac yetim var say (SILMEZ). Sonucu gosterir, kullanici onaylar.
  const handleScan = async () => {
    setGcBusy(true);
    setGcError(null);
    setGcResult(null);
    try {
      const usedUrls = await collectAllUsedImageUrls();
      const result = await garbageCollectOrphanImages(usedUrls, true);
      setGcResult(result);
    } catch (err) {
      setGcError(err instanceof Error ? err.message : 'Tarama basarisiz.');
    } finally {
      setGcBusy(false);
    }
  };

  // Gercek silme: whitelist'i TEKRAR toplar (taze) ve siler.
  const handleDelete = async () => {
    if (!gcResult || gcResult.orphanCount === 0) return;
    if (!confirm(`${gcResult.orphanCount} yetim görsel dosyası KALICI olarak silinecek. Emin misiniz?`)) {
      return;
    }
    setGcBusy(true);
    setGcError(null);
    try {
      const usedUrls = await collectAllUsedImageUrls();
      const result = await garbageCollectOrphanImages(usedUrls, false);
      setGcResult(result);
    } catch (err) {
      setGcError(err instanceof Error ? err.message : 'Silme basarisiz.');
    } finally {
      setGcBusy(false);
    }
  };

  return (
    <div className="mb-6 grid gap-4 md:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.1fr)]">
      <div className="rounded-xl border border-stone-100 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">Admin Yetkisi</h2>
            <p className="mt-1 text-xs leading-5 text-stone-500">
              Admin yetkisi panelden değil, sahibin yerel makinesinden verilir.
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 text-xs leading-6 text-stone-600">
          <p className="mb-2 font-bold text-stone-700">Yeni admin eklemek için:</p>
          <code className="block rounded bg-stone-900 px-3 py-2 font-mono text-[11px] text-stone-100">
            node firebase-functions/setAdminClaim.js &lt;FIREBASE_UID&gt;
          </code>
          <p className="mt-3">
            Bu komut service account ile çalışır ve ilgili kullanıcıya admin
            claim&apos;i ekler. Kullanıcı bir sonraki girişinde admin paneline
            erişir.
          </p>
        </div>
      </div>

      {/* Yetim (orphan) görsel temizliği: silinmiş/değişmiş ürünlerin R2'de kalan
          görsel dosyalarını bulup siler. Önce "Tara" (dryRun, silmez) → sayıyı gör
          → "Sil". Whitelist tüm ürünlerden taze toplanır; güvenlik için worker da
          listenin çok küçük olması durumunda silmeyi reddeder. */}
      <div className="rounded-xl border border-stone-100 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">Yetim Görsel Temizliği</h2>
            <p className="mt-1 text-xs leading-5 text-stone-500">
              Silinmiş ya da değiştirilmiş ürünlerden artakalan, hiçbir üründe
              kullanılmayan görsel dosyalarını depolama alanından (R2) temizler.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleScan}
            disabled={gcBusy}
            className="flex items-center gap-1.5 rounded-lg bg-[#0a261d] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {gcBusy ? 'Çalışıyor…' : 'Tara (silme yok)'}
          </button>
          {gcResult && gcResult.orphanCount > 0 && gcResult.dryRun && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={gcBusy}
              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {gcResult.orphanCount} yetim dosyayı sil
            </button>
          )}
        </div>

        {gcError && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700">
            {gcError}
          </p>
        )}

        {gcResult && (
          <div className="mt-3 rounded-lg border border-stone-200 bg-stone-50 p-4 text-xs leading-6 text-stone-600">
            <p>
              Taranan dosya: <strong className="text-stone-900">{gcResult.totalScanned}</strong>
              {' · '}Yetim: <strong className="text-amber-700">{gcResult.orphanCount}</strong>
              {!gcResult.dryRun && (
                <>{' · '}Silinen: <strong className="text-red-700">{gcResult.deleted}</strong></>
              )}
            </p>
            {gcResult.dryRun && gcResult.orphanCount === 0 && (
              <p className="mt-1 font-bold text-emerald-700">Yetim dosya yok — depolama temiz.</p>
            )}
            {!gcResult.dryRun && gcResult.deleted > 0 && (
              <p className="mt-1 font-bold text-emerald-700">{gcResult.deleted} yetim dosya silindi.</p>
            )}
            {gcResult.sampleOrphans.length > 0 && (
              <details className="mt-2">
                <summary className="cursor-pointer font-medium text-stone-500">
                  Örnek yetim dosyalar ({gcResult.sampleOrphans.length})
                </summary>
                <ul className="mt-1 max-h-32 overflow-y-auto font-mono text-[10px] text-stone-500">
                  {gcResult.sampleOrphans.map((key) => (
                    <li key={key} className="truncate">{key}</li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
