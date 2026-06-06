'use client';

// Checkout (odeme) sayfasi. Sepeti ozetler + teslimat formu + odeme baslatma.
// Feature flag KAPALI iken (canli varsayilan) "yakinda" mesaji gosterir -> akis
// devre disi. Acikken: form -> reCAPTCHA -> POST /api/checkout -> saglayici/mock
// odeme sayfasina yonlendirir.

import { useState } from 'react';
import { useCart } from '@/src/hooks/useCart';
import { isPaymentsEnabledClient } from '@/src/config/payments';
import { executeRecaptcha } from '@/src/utils/recaptcha';
import type { CheckoutResponse, OrderCustomer } from '@/src/types/order';

const initialCustomer: OrderCustomer = {
  fullName: '',
  phone: '',
  email: '',
  city: '',
  district: '',
  address: '',
  note: '',
};

export default function OdemeClient() {
  const { cart, totalPrice } = useCart();
  const [customer, setCustomer] = useState<OrderCustomer>(initialCustomer);
  const [legalConsent, setLegalConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  const paymentsOn = isPaymentsEnabledClient();

  const update = (field: keyof OrderCustomer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setCustomer((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!legalConsent) {
      setError('Devam etmek için mesafeli satış sözleşmesi ve KVKK onayı gereklidir.');
      return;
    }
    setStatus('submitting');
    try {
      let recaptchaToken = '';
      try {
        recaptchaToken = await executeRecaptcha('checkout');
      } catch {
        /* token uretilemezse sunucu reddeder; asagida hata gosterilir */
      }
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((item) => ({ id: item.id, quantity: item.quantity })),
          customer,
          legalConsent,
          recaptchaToken,
        }),
      });
      const data = (await res.json()) as CheckoutResponse;
      if (!res.ok || !data.success || !data.redirectUrl) {
        setStatus('error');
        setError(data.error ?? 'Ödeme başlatılamadı. Lütfen tekrar deneyin.');
        return;
      }
      // Saglayici/mock odeme sayfasina yonlendir.
      window.location.href = data.redirectUrl;
    } catch {
      setStatus('error');
      setError('Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.');
    }
  };

  if (!paymentsOn) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Online Ödeme Yakında</h1>
        <p className="mt-3 text-stone-600">
          Online kartla ödeme yakında aktif olacak. Şimdilik siparişlerinizi WhatsApp üzerinden
          alıyoruz; sepetinizdeki ürünler için bizimle iletişime geçebilirsiniz.
        </p>
        <a
          href="/urunler"
          className="mt-6 inline-block rounded-xl bg-[#0a261d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0f382a]"
        >
          Ürünlere Dön
        </a>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-stone-900">Sepetiniz boş</h1>
        <p className="mt-3 text-stone-600">Ödeme yapmak için önce sepetinize ürün ekleyin.</p>
        <a
          href="/urunler"
          className="mt-6 inline-block rounded-xl bg-[#0a261d] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0f382a]"
        >
          Ürünleri İncele
        </a>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-bold text-stone-900">Ödeme</h1>
      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        {/* Teslimat formu */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <h2 className="text-lg font-semibold text-stone-900">Teslimat Bilgileri</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ad Soyad" value={customer.fullName} onChange={update('fullName')} required />
            <Field label="Telefon" value={customer.phone} onChange={update('phone')} placeholder="5xx xxx xx xx" required />
            <Field label="E-posta" type="email" value={customer.email} onChange={update('email')} required />
            <Field label="İl" value={customer.city} onChange={update('city')} required />
            <Field label="İlçe" value={customer.district} onChange={update('district')} required />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">Açık Adres</label>
            <textarea
              value={customer.address}
              onChange={update('address')}
              rows={3}
              required
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0a261d] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700">Sipariş Notu (opsiyonel)</label>
            <textarea
              value={customer.note ?? ''}
              onChange={update('note')}
              rows={2}
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0a261d] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2 text-sm text-stone-600">
            <input
              type="checkbox"
              checked={legalConsent}
              onChange={(e) => setLegalConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              <a href="/mesafeli-satis-sozlesmesi" target="_blank" className="underline">Mesafeli satış sözleşmesi</a>
              ni ve <a href="/cerez-politikasi" target="_blank" className="underline">KVKK / gizlilik politikası</a>nı
              okudum, onaylıyorum.
            </span>
          </label>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={status === 'submitting'}
            className="w-full rounded-xl bg-[#0a261d] py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0f382a] disabled:opacity-60"
          >
            {status === 'submitting' ? 'Yönlendiriliyor…' : 'Ödemeye Geç'}
          </button>
          <p className="text-center text-xs text-stone-400">
            Ödeme güvenli ödeme sağlayıcısı üzerinden alınır. Kart bilgileriniz sitemizde saklanmaz.
          </p>
        </form>

        {/* Sepet ozeti */}
        <aside className="h-fit rounded-2xl border border-stone-200 bg-stone-50 p-5">
          <h2 className="mb-4 text-lg font-semibold text-stone-900">Sipariş Özeti</h2>
          <ul className="space-y-3">
            {cart.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 text-sm">
                <span className="text-stone-700">{item.quantity}× {item.name}</span>
                <span className="font-medium text-stone-900">
                  {(item.price * item.quantity).toLocaleString('tr-TR')} TL
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 text-base font-bold text-stone-900">
            <span>Ara Toplam</span>
            <span>{totalPrice.toLocaleString('tr-TR')} TL</span>
          </div>
          <p className="mt-2 text-xs text-stone-500">Kargo ücreti teslimat bölgesine göre belirlenir.</p>
        </aside>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  required,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-stone-700">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0a261d] focus:outline-none"
      />
    </div>
  );
}
