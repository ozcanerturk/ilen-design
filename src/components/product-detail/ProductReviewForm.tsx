import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle, Loader2, Star, X } from '../ui/InlineIcons';
import type { Product } from '../../types';

const RECAPTCHA_V3_SITE_KEY = import.meta.env.VITE_RECAPTCHA_V3_SITE_KEY;
const RECAPTCHA_ACTION = 'submit_review';
const RECAPTCHA_SCRIPT_SELECTOR = 'script[data-recaptcha-v3]';
const REVIEWED_STORAGE_KEY_PREFIX = 'ilen:reviewed:';
const REVIEW_ENDPOINT = '/api/reviews';

declare global {
  interface Window {
    grecaptcha?: {
      ready: (callback: () => void) => void;
      execute: (siteKey: string, options: { action: string }) => Promise<string>;
    };
  }
}

let recaptchaScriptPromise: Promise<void> | null = null;

const loadRecaptchaScript = (siteKey: string): Promise<void> => {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (recaptchaScriptPromise) return recaptchaScriptPromise;

  recaptchaScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(RECAPTCHA_SCRIPT_SELECTOR);
    if (existing) {
      if (window.grecaptcha?.execute) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('reCAPTCHA load failed')), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = `https://www.recaptcha.net/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.defer = true;
    script.dataset.recaptchaV3 = 'true';
    script.onload = () => resolve();
    script.onerror = () => {
      recaptchaScriptPromise = null;
      reject(new Error('reCAPTCHA load failed'));
    };
    document.head.appendChild(script);
  });

  return recaptchaScriptPromise;
};

const executeRecaptcha = async (siteKey: string): Promise<string> => {
  await loadRecaptchaScript(siteKey);
  return new Promise<string>((resolve, reject) => {
    if (!window.grecaptcha) {
      reject(new Error('reCAPTCHA yuklenmedi'));
      return;
    }
    window.grecaptcha.ready(() => {
      window.grecaptcha!
        .execute(siteKey, { action: RECAPTCHA_ACTION })
        .then(resolve)
        .catch(reject);
    });
  });
};

const hasRecaptchaConfig =
  typeof RECAPTCHA_V3_SITE_KEY === 'string' && RECAPTCHA_V3_SITE_KEY.trim().length > 0;

type SubmitStatus = 'idle' | 'sending' | 'success' | 'error';

interface ProductReviewFormProps {
  product: Pick<Product, 'id' | 'name'>;
  productVariantOptions?: string[];
  initialRating?: number;
  onClose: () => void;
  onSubmitSuccess?: () => void;
}

export default function ProductReviewForm({
  product,
  productVariantOptions,
  initialRating = 5,
  onClose,
  onSubmitSuccess,
}: ProductReviewFormProps) {
  const storageKey = `${REVIEWED_STORAGE_KEY_PREFIX}${product.id}`;
  const initiallyReviewed = useMemo(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem(storageKey) === 'true';
    } catch {
      return false;
    }
  }, [storageKey]);

  const [hasAlreadyReviewed, setHasAlreadyReviewed] = useState(initiallyReviewed);
  const [status, setStatus] = useState<SubmitStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [rating, setRating] = useState(initialRating);
  const [hoverRating, setHoverRating] = useState(0);
  const [authorName, setAuthorName] = useState('');
  const [authorEmail, setAuthorEmail] = useState('');
  const [phoneSuffix, setPhoneSuffix] = useState('');
  const [orderApproxDate, setOrderApproxDate] = useState('');
  const [productVariant, setProductVariant] = useState(productVariantOptions?.[0] || '');
  const [comment, setComment] = useState('');
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  useEffect(() => {
    if (hasAlreadyReviewed || !hasRecaptchaConfig) return;
    // reCAPTCHA scriptini erkenden yukle ki gonderim anında bekletme olmasin
    loadRecaptchaScript(RECAPTCHA_V3_SITE_KEY as string).catch(() => {
      // Yuklenemezse submit anında tekrar denenir
    });
  }, [hasAlreadyReviewed]);

  // Form zaten acikken baslik altindaki farkli bir yildiza tiklanirsa initialRating
  // degisir; secilen puan formdaki yildizlara yansisin diye senkronla.
  useEffect(() => {
    setRating(initialRating);
  }, [initialRating]);

  if (hasAlreadyReviewed) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-center">
        <CheckCircle className="mx-auto mb-1.5 h-7 w-7 text-emerald-600" />
        <p className="text-[13px] font-semibold text-emerald-800">Bu ürüne zaten yorum gönderdiniz.</p>
        <p className="mt-0.5 text-[11.5px] text-emerald-700">Onaylandığında bu sayfada görünecek.</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-2.5 inline-flex h-8 cursor-pointer items-center justify-center rounded-lg bg-white px-3.5 text-[12px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
        >
          Kapat
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!hasRecaptchaConfig) {
      setStatus('error');
      setErrorMessage('Yorum formu şu anda kullanılamıyor. Lütfen WhatsApp ile bize ulaşın.');
      return;
    }

    if (authorName.trim().length < 3) {
      setStatus('error');
      setErrorMessage('Lütfen tam adınızı girin (en az 3 karakter).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(authorEmail.trim())) {
      setStatus('error');
      setErrorMessage('Geçerli bir e-posta adresi girin.');
      return;
    }
    const digitSuffix = phoneSuffix.replace(/\D/g, '');
    if (digitSuffix.length !== 4) {
      setStatus('error');
      setErrorMessage('Telefon numaranızın son 4 hanesini girin.');
      return;
    }
    if (comment.trim().length < 30) {
      setStatus('error');
      setErrorMessage('Yorumunuz en az 30 karakter olmalı. Lütfen biraz daha detay ekleyin.');
      return;
    }
    if (!kvkkAccepted) {
      setStatus('error');
      setErrorMessage('Yorum gönderebilmek için KVKK aydınlatma metnini onaylamanız gerekir.');
      return;
    }

    setStatus('sending');
    try {
      const recaptchaToken = await executeRecaptcha(RECAPTCHA_V3_SITE_KEY as string);

      const response = await fetch(REVIEW_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          authorName: authorName.trim(),
          authorEmail: authorEmail.trim().toLowerCase(),
          phoneSuffix: digitSuffix,
          orderApproxDate: orderApproxDate.trim(),
          productVariant: productVariant.trim(),
          rating,
          comment: comment.trim(),
          recaptchaToken,
          honeypot,
        }),
      });

      let body: { success?: boolean; error?: string; message?: string } = {};
      try {
        body = (await response.json()) as { success?: boolean; error?: string; message?: string };
      } catch {
        // ignore
      }

      if (!response.ok || !body.success) {
        setStatus('error');
        setErrorMessage(body.error || 'Yorum gönderilemedi. Lütfen daha sonra tekrar deneyin.');
        return;
      }

      try {
        localStorage.setItem(storageKey, 'true');
      } catch {
        // ignore quota errors
      }
      setHasAlreadyReviewed(true);
      setStatus('success');
      onSubmitSuccess?.();
    } catch (err) {
      setStatus('error');
      setErrorMessage(err instanceof Error ? err.message : 'Beklenmeyen bir hata oluştu.');
    }
  };

  if (status === 'success') {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-center">
        <CheckCircle className="mx-auto mb-1.5 h-8 w-8 text-emerald-600" />
        <h3 className="text-[14px] font-semibold text-emerald-900">Teşekkürler, yorumunuz alındı.</h3>
        <p className="mx-auto mt-1 max-w-xs text-[12px] leading-snug text-emerald-700">
          Ekibimiz inceleme sonrası yayına alır. Her gönderim sahte yorumları engellemek için manuel kontrol edilir.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="mt-3 inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-emerald-600 px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          Kapat
        </button>
      </div>
    );
  }

  const ratingValue = hoverRating || rating;

  const labelClass = 'mb-1 block text-[12px] font-medium text-stone-600';
  const inputClass = 'review-form-input h-10 w-full rounded-lg border border-stone-200 bg-white px-3 text-[13px] text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/15';

  return (
    <form
      onSubmit={handleSubmit}
      className="review-form-shell rounded-xl border border-stone-200 bg-white p-4 md:p-5"
      noValidate
    >
      <div className="review-form-divider flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
        <h3 className="font-sans text-[15px] font-semibold tracking-tight text-stone-950 md:text-base">
          Yorum Yaz
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="review-form-close flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          aria-label="Formu kapat"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div aria-hidden="true" className="absolute h-0 w-0 overflow-hidden opacity-0" style={{ position: 'absolute', left: '-9999px' }}>
        <label>
          Bu alani bos birakin
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </label>
      </div>

      <div className="mt-3.5 flex items-center gap-2">
        <span className="text-[12px] font-medium text-stone-600">Puanınız:</span>
        <div className="flex items-center gap-0.5" onMouseLeave={() => setHoverRating(0)}>
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              onMouseEnter={() => setHoverRating(value)}
              onClick={() => setRating(value)}
              className="flex h-7 w-7 cursor-pointer items-center justify-center transition-transform hover:scale-110"
              aria-label={`${value} yıldız`}
            >
              <Star
                className={`h-5 w-5 ${value <= ratingValue ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-stone-300'}`}
                strokeWidth={1.6}
              />
            </button>
          ))}
        </div>
        <span className="text-[12px] font-semibold text-stone-700">{ratingValue}/5</span>
      </div>

      <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="review-author" className={labelClass}>
            Ad Soyad <span className="text-stone-400">*</span>
          </label>
          <input
            id="review-author"
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className={inputClass}
            maxLength={80}
            required
          />
        </div>
        <div>
          <label htmlFor="review-email" className={labelClass}>
            E-posta <span className="text-stone-400">*</span>
            <span className="ml-1 font-normal text-stone-400">(gizlenir)</span>
          </label>
          <input
            id="review-email"
            type="email"
            value={authorEmail}
            onChange={(e) => setAuthorEmail(e.target.value)}
            className={inputClass}
            maxLength={200}
            required
          />
        </div>
        <div>
          <label htmlFor="review-phone" className={labelClass}>
            Telefon son 4 hane <span className="text-stone-400">*</span>
          </label>
          <input
            id="review-phone"
            type="tel"
            inputMode="numeric"
            value={phoneSuffix}
            onChange={(e) => setPhoneSuffix(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className={inputClass}
            maxLength={4}
            required
          />
        </div>
        <div>
          <label htmlFor="review-order-date" className={labelClass}>
            Sipariş Tarihi <span className="ml-0.5 font-normal text-stone-400">(opsiyonel)</span>
          </label>
          <input
            id="review-order-date"
            type="text"
            value={orderApproxDate}
            onChange={(e) => setOrderApproxDate(e.target.value)}
            className={inputClass}
            maxLength={80}
          />
        </div>
        {productVariantOptions && productVariantOptions.length > 0 && (
          <div className="sm:col-span-2">
            <label htmlFor="review-variant" className={labelClass}>
              Hangi varyantı aldınız
            </label>
            <select
              id="review-variant"
              value={productVariant}
              onChange={(e) => setProductVariant(e.target.value)}
              className={inputClass}
            >
              {productVariantOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-3">
        <label htmlFor="review-comment" className={labelClass}>
          Yorumunuz <span className="text-stone-400">*</span>
          <span className="ml-1 font-normal text-stone-400">(min. 30 karakter)</span>
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="review-form-input min-h-[100px] w-full resize-y rounded-lg border border-stone-200 bg-white px-3 py-2 text-[13px] leading-[1.55] text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/15"
          placeholder="Ürünü kullanırken edindiğiniz deneyimi anlatın."
          maxLength={2000}
          required
        />
      </div>

      {errorMessage && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-2 text-[11.5px] text-red-700">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-end gap-x-2 gap-y-1.5">
        <label className="review-form-kvkk mr-auto flex cursor-pointer items-center gap-1.5 text-[11px] leading-tight text-stone-500">
          <input
            type="checkbox"
            checked={kvkkAccepted}
            onChange={(e) => setKvkkAccepted(e.target.checked)}
            className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-stone-300 text-[#0A261D] focus:ring-[#D4AF37]"
            required
          />
          <span>
            KVKK &amp; reCAPTCHA{' '}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="underline hover:text-stone-700">
              Gizlilik
            </a>
            /
            <a href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer" className="underline hover:text-stone-700">
              Şartlar
            </a>
            'ı kabul ediyorum
          </span>
        </label>
        <button
          type="button"
          onClick={onClose}
          className="review-form-cancel inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-stone-100 px-3.5 text-[12.5px] font-semibold text-stone-700 transition-colors hover:bg-stone-200"
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={status === 'sending'}
          className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0a261d] px-4 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status === 'sending' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Gönderiliyor
            </>
          ) : (
            'Gönder'
          )}
        </button>
      </div>
    </form>
  );
}
