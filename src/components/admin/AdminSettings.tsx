import { ShieldCheck } from 'lucide-react';

// Admin Yetkisi Ver/Al butonu KALDIRILDI: setAdminClaim/removeAdminClaim
// Firebase Cloud Function'lari Spark planinda DEPLOY EDILMIYOR (proje
// 2026-05'te Firebase Functions'tan Cloudflare Pages Functions'a tasindi,
// Blaze plani gerektirmemek icin). httpsCallable cagrisi canlida
// "functions/not-found" hatasi veriyordu. Yeni admin yetkisi, sahibin yerel
// makinesinden `firebase-functions/setAdminClaim.js` (Admin SDK + service
// account) script'i ile verilir.
export default function AdminSettings() {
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
    </div>
  );
}
