import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle, Images, Loader2, Star, X } from '../ui/InlineIcons';
import type { Product } from '../../types';

const RECAPTCHA_V3_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY;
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

// Kalite dogrulamasi: "sdafsdfsdf" gibi anlamsiz/rastgele girdileri yakalar.
// Amac, formu zorlastirmadan SAHTE/SACMA veriyi engelleyip gercek yorum kalitesini
// yukseltmek. Tum kontroller client'ta (hizli geri bildirim); kritik dogrulama
// yine de sunucuda (api/reviews) yapilir.

// Ayni karakterin 4+ kez ust uste tekrari (aaaa, !!!!, 1111) -> sahte sinyali.
const hasExcessiveRepetition = (value: string) => /(.)\1{3,}/u.test(value);

// Metinde sesli harf var mi? Anlamli Turkce/Latin kelimeler sesli harf icerir;
// "sdfsdf", "qwrtp" gibi klavyeye rastgele basmalar genelde icermez.
const hasVowel = (value: string) => /[aeiouıöüâîûAEIOUIİÖÜ]/u.test(value);

// Ad Soyad kalite kontrolu: en az 2 kelime (ad + soyad), her kelime harf agirlikli,
// asiri tekrar yok, sesli harf var. Cok kati degil (tek isimli kullanicilar nadir
// ama olabilir) ama "asdf" / "aaaa" gibi girdileri eler.
const isPlausibleFullName = (value: string) => {
  const trimmed = value.trim();
  if (trimmed.length < 3) return false;
  if (hasExcessiveRepetition(trimmed)) return false;
  // Sadece harf, bosluk, tire ve nokta (unvan/kisaltma) kabul; rakam/sembol yok.
  if (!/^[\p{L}][\p{L}\s.'-]*$/u.test(trimmed)) return false;
  if (!hasVowel(trimmed)) return false;
  const words = trimmed.split(/\s+/).filter((w) => w.length >= 2);
  return words.length >= 2;
};

// E-posta kalite kontrolu: format + yaygin "ornek" alan adlari + anlamsiz local
// part'i (orn. "asdf@asdf.com") eler. Format regex'i cagiran tarafta zaten var;
// burada SACMALIK kontrolu yapariz.
const FAKE_EMAIL_DOMAINS = ['example.com', 'test.com', 'mail.com', 'asdf.com', 'aaa.com'];
const isPlausibleEmail = (value: string) => {
  const trimmed = value.trim().toLowerCase();
  const at = trimmed.indexOf('@');
  if (at <= 0) return false;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (FAKE_EMAIL_DOMAINS.includes(domain)) return false;
  // local part asiri tekrar / sesli harfsiz ise (sdfsdf) supheli.
  if (hasExcessiveRepetition(local)) return false;
  if (local.length >= 4 && !hasVowel(local) && !/[._-]/.test(local)) return false;
  return true;
};

// Yorum metni kalite kontrolu: min uzunluk cagiran tarafta; burada anlamlilik.
// Klavyeye rastgele basma (sesli harfsiz uzun blok) ve asiri tekrar elenir.
const isPlausibleComment = (value: string) => {
  const trimmed = value.trim();
  if (hasExcessiveRepetition(trimmed)) return false;
  if (!hasVowel(trimmed)) return false;
  // En az 3 ayri kelime (gercek cumle); "aaaa bbbb" gibi degil. Her kelime sesli
  // harf icermeli ("asdf asdf asdf" gibi tekrarli zirvalama elenir).
  const meaningfulWords = trimmed.split(/\s+/).filter((w) => w.length >= 2 && hasVowel(w));
  if (meaningfulWords.length < 3) return false;
  // Ayni kelimenin tekrari (orn. "iyi iyi iyi iyi") gercek yorum degil:
  // en az 3 FARKLI anlamli kelime olmali.
  const uniqueWords = new Set(meaningfulWords.map((w) => w.toLocaleLowerCase('tr-TR')));
  return uniqueWords.size >= 3;
};

// Yorum fotograflari: client'ta kucultulur (WebP, max 1000px) ve data-URL olarak
// API'ye gonderilir. R2 gorsel servisi admin yetkisi istedigi icin public gonderim
// dokumana gomulur; sunucu (api/reviews) ayni sinirlari ayrica dogrular.
const MAX_REVIEW_IMAGES = 3;
const REVIEW_IMAGE_DATA_URL_MAX_LENGTH = 300_000;

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.readAsDataURL(file);
  });

// Boyut limitine sigana kadar kademeli kucultme dener. compressImage WebP encode
// edemeyen tarayicida orijinali dondurebilir; data-URL deseni sunucuda da
// dogrulandigindan burada sadece boyut/onek kontrolu yeterli.
const compressReviewImageToDataUrl = async (file: File): Promise<string> => {
  const { compressImage } = await import('../../utils/imageUpload');
  const attempts = [
    { quality: 0.72, maxDimension: 1000 },
    { quality: 0.6, maxDimension: 800 },
    { quality: 0.5, maxDimension: 640 },
  ];

  for (const attempt of attempts) {
    const compressed = await compressImage(file, attempt.quality, attempt.maxDimension);
    const dataUrl = await fileToDataUrl(compressed);
    if (dataUrl.startsWith('data:image/') && dataUrl.length <= REVIEW_IMAGE_DATA_URL_MAX_LENGTH) {
      return dataUrl;
    }
  }

  throw new Error('Fotoğraf küçültülemedi. Lütfen daha küçük bir fotoğraf deneyin.');
};

type ReviewImage = { id: string; dataUrl: string };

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
  const [images, setImages] = useState<ReviewImage[]>([]);
  const [isProcessingImages, setIsProcessingImages] = useState(false);
  const [imageError, setImageError] = useState('');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(event.target.files || []);
    // Ayni dosya tekrar secilebilsin diye input degerini hemen sifirla.
    event.target.value = '';
    if (fileList.length === 0) return;

    setImageError('');
    const remainingSlots = MAX_REVIEW_IMAGES - images.length;
    if (remainingSlots <= 0) {
      setImageError(`En fazla ${MAX_REVIEW_IMAGES} fotoğraf ekleyebilirsiniz.`);
      return;
    }
    if (fileList.length > remainingSlots) {
      setImageError(`En fazla ${MAX_REVIEW_IMAGES} fotoğraf ekleyebilirsiniz; ilk ${remainingSlots} fotoğraf alındı.`);
    }

    setIsProcessingImages(true);
    try {
      for (const file of fileList.slice(0, remainingSlots)) {
        if (!file.type.startsWith('image/')) {
          setImageError('Yalnızca fotoğraf dosyaları ekleyebilirsiniz (JPEG, PNG, WebP).');
          continue;
        }
        try {
          const dataUrl = await compressReviewImageToDataUrl(file);
          setImages((current) =>
            current.length >= MAX_REVIEW_IMAGES
              ? current
              : [...current, { id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, dataUrl }]
          );
        } catch (err) {
          setImageError(err instanceof Error ? err.message : 'Fotoğraf eklenemedi. Lütfen tekrar deneyin.');
        }
      }
    } finally {
      setIsProcessingImages(false);
    }
  };

  const handleRemoveImage = (id: string) => {
    setImages((current) => current.filter((image) => image.id !== id));
    setImageError('');
  };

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
    // Kalite: "asdf", "aaaa", tek isim/rakam gibi sahte adlari ele.
    if (!isPlausibleFullName(authorName)) {
      setStatus('error');
      setErrorMessage('Lütfen gerçek ad ve soyadınızı girin (örn. Ahmet Yılmaz).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(authorEmail.trim())) {
      setStatus('error');
      setErrorMessage('Geçerli bir e-posta adresi girin.');
      return;
    }
    // Kalite: "asdf@asdf.com", "test@test.com" gibi sahte/ornek e-postalari ele.
    if (!isPlausibleEmail(authorEmail)) {
      setStatus('error');
      setErrorMessage('Lütfen gerçek bir e-posta adresi girin.');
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
    // Kalite: klavyeye rastgele basma ("sdfsdfsdf...") veya tek kelime tekrarini ele.
    if (!isPlausibleComment(comment)) {
      setStatus('error');
      setErrorMessage('Yorumunuz anlamlı bir metin içermeli. Lütfen deneyiminizi birkaç cümleyle yazın.');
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
          images: images.map((image) => image.dataUrl),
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

      <div className="mt-3">
        <span className={labelClass}>
          Ürün Fotoğrafları
          <span className="ml-1 font-normal text-stone-400">(opsiyonel, en fazla {MAX_REVIEW_IMAGES})</span>
        </span>
        <input
          ref={imageInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => { void handleImageSelect(e); }}
        />
        <div className="flex flex-wrap items-center gap-2">
          {images.map((image) => (
            <div key={image.id} className="relative h-16 w-16 overflow-hidden rounded-lg border border-stone-200 bg-stone-50">
              <img src={image.dataUrl} alt="Yorum fotoğrafı önizleme" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => handleRemoveImage(image.id)}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-stone-900/70 text-white transition-colors hover:bg-red-600"
                aria-label="Fotoğrafı kaldır"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
          {images.length < MAX_REVIEW_IMAGES && (
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              disabled={isProcessingImages}
              className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-stone-300 bg-white text-stone-400 transition-colors hover:border-[#D4AF37] hover:text-[#0a261d] disabled:cursor-wait disabled:opacity-60"
              aria-label="Fotoğraf ekle"
            >
              {isProcessingImages ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <Images className="h-4 w-4" />
                  <span className="text-[10px] font-semibold">Ekle</span>
                </>
              )}
            </button>
          )}
        </div>
        <p className="mt-1 text-[11px] text-stone-400">
          Ürünün kullanımda olduğu fotoğraflar yorumunuzun yayınlanma şansını artırır.
        </p>
        {imageError && (
          <p className="mt-1 flex items-start gap-1.5 text-[11.5px] text-red-600">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {imageError}
          </p>
        )}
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
          disabled={status === 'sending' || isProcessingImages}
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
