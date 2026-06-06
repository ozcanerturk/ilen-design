'use client';

// MOCK odeme test sayfasi. Gercek saglayicinin barindirdigi odeme sayfasinin
// yerini tutar. "Basarili/Basarisiz ode" -> /api/payment/callback'e POST ->
// siparis durumu guncellenir -> /odeme/sonuc'a yonlendirir.
// Gercek para hareketi YOKTUR. Sadece PAYMENT_PROVIDER=mock akisinda kullanilir.

import { useEffect, useState } from 'react';

export default function OdemeMockClient() {
  const [orderId, setOrderId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setOrderId(params.get('orderId'));
  }, []);

  const pay = async (result: 'success' | 'fail') => {
    if (!orderId || busy) return;
    setBusy(true);
    try {
      await fetch('/api/payment/callback', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ orderId, result }),
      });
    } catch {
      /* sonuc sayfasi yine de gosterilir */
    }
    window.location.href = `/odeme/sonuc?status=${result === 'success' ? 'success' : 'fail'}`;
  };

  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6">
        <p className="mb-1 text-xs font-bold uppercase tracking-wide text-amber-700">TEST ÖDEME (MOCK)</p>
        <h1 className="text-xl font-bold text-stone-900">Test Ödeme Sayfası</h1>
        <p className="mt-2 text-sm text-stone-600">
          Bu sayfa yalnızca geliştirme içindir. Gerçek para çekilmez. Gerçek ödeme sağlayıcısı
          (iyzico/PayTR) bağlandığında onun güvenli sayfası gösterilecek.
        </p>
        <p className="mt-3 text-xs text-stone-400">Sipariş: {orderId ?? '—'}</p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={() => pay('success')}
            disabled={!orderId || busy}
            className="rounded-xl bg-green-600 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-60"
          >
            Başarılı Ödeme (Test)
          </button>
          <button
            onClick={() => pay('fail')}
            disabled={!orderId || busy}
            className="rounded-xl border border-stone-300 bg-white py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
          >
            Başarısız Ödeme (Test)
          </button>
        </div>
      </div>
    </main>
  );
}
