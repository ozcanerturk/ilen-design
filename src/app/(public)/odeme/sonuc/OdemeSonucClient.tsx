'use client';

// Odeme sonuc (gorsel) sayfasi. GERCEK durum sunucuda (callback) yazilir; bu
// sayfa yalniz kullaniciya bilgi verir.

import { useEffect, useState } from 'react';

export default function OdemeSonucClient() {
  const [status, setStatus] = useState<'success' | 'fail' | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setStatus(params.get('status') === 'success' ? 'success' : 'fail');
  }, []);

  const success = status === 'success';

  return (
    <main className="mx-auto max-w-lg px-4 py-16 text-center">
      <div
        className={`rounded-2xl border p-8 ${
          success ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
        }`}
      >
        <h1 className={`text-2xl font-bold ${success ? 'text-green-700' : 'text-red-700'}`}>
          {success ? 'Ödemeniz Alındı' : 'Ödeme Tamamlanamadı'}
        </h1>
        <p className="mt-3 text-stone-600">
          {success
            ? 'Siparişiniz oluşturuldu. En kısa sürede sizinle iletişime geçeceğiz. Teşekkür ederiz!'
            : 'Ödeme tamamlanamadı veya iptal edildi. Tekrar deneyebilir ya da WhatsApp üzerinden sipariş verebilirsiniz.'}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <a
            href="/"
            className="rounded-xl bg-[#0a261d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0f382a]"
          >
            Ana Sayfa
          </a>
          {!success && (
            <a
              href="/odeme"
              className="rounded-xl border border-stone-300 bg-white px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Tekrar Dene
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
