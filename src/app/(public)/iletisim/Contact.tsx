import React, { useState, useRef } from 'react';
import { Phone, Mail, MapPin, CheckCircle, AlertCircle, Loader2 } from '@/src/components/ui/InlineIcons';
import Seo from '@/src/components/Seo';
import {
  CONTACT_ADDRESS_FULL,
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_INSTAGRAM_HANDLE,
  CONTACT_INSTAGRAM_URL,
  CONTACT_MAPS_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from '@/src/constants/contact';
import { canonicalUrl } from '@/src/utils/seo';
import { getWhatsAppHref, showWhatsAppUnavailableMessage } from '@/src/utils/whatsapp';
import { fetchPriorityAttr } from '@/src/utils/fetchPriorityAttr';

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}

const RECAPTCHA_V3_SITE_KEY = process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY;
const CONTACT_FORM_SUBMIT_ERROR_MESSAGE = 'Mesaj gönderilemedi. Lütfen WhatsApp, telefon veya e-posta ile iletişime geçin.';
const CONTACT_FORM_CONFIG_ERROR_MESSAGE = 'İletişim formu şu anda yapılandırılmamış. Lütfen WhatsApp, telefon veya e-posta ile iletişime geçin.';
const RECAPTCHA_ERROR_MESSAGE = 'Güvenlik doğrulaması tamamlanamadı. Lütfen tekrar deneyin.';

const RECAPTCHA_ACTION = 'contact_form';
const RECAPTCHA_SCRIPT_SELECTOR = 'script[data-recaptcha-v3]';

const isConfiguredEnvValue = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const hasRecaptchaConfig = isConfiguredEnvValue(RECAPTCHA_V3_SITE_KEY);

type SendStatus = 'idle' | 'sending' | 'success' | 'error';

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
      existing.addEventListener('error', () => reject(new Error('reCAPTCHA script load failed')), { once: true });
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
      reject(new Error('reCAPTCHA script load failed'));
    };
    document.head.appendChild(script);
  });

  return recaptchaScriptPromise;
};

const executeRecaptcha = async (siteKey: string, attempt = 0): Promise<string> => {
  await loadRecaptchaScript(siteKey);

  // Script onload'tan sonra grecaptcha global'inin tanimlanmasi birkac ms surebilir.
  // Once stub'in (ready fonksiyonu) gelmesini bekle, sonra ready() ile core'un init
  // tamamlanmasini bekle, ondan SONRA execute'a bak.
  const stubDeadline = Date.now() + 3000;
  while (!window.grecaptcha?.ready && Date.now() < stubDeadline) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  if (!window.grecaptcha?.ready) {
    throw new Error('grecaptcha not ready');
  }

  await new Promise<void>((resolve) => window.grecaptcha!.ready(resolve));

  if (!window.grecaptcha.execute) {
    throw new Error('grecaptcha.execute unavailable');
  }

  try {
    return await window.grecaptcha.execute(siteKey.trim(), { action: RECAPTCHA_ACTION });
  } catch (err) {
    // grecaptcha bazen ilk execute()'ta "Invalid site key or not loaded" verir
    // (script yuklendi ama internal state tam hazir degil). 300ms bekleyip bir kez tekrar dene.
    const message = err instanceof Error ? err.message : String(err);
    if (attempt < 1 && /invalid site key|not loaded/i.test(message)) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      return executeRecaptcha(siteKey, attempt + 1);
    }
    throw err;
  }
};

export default function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const submittingRef = useRef(false);
  const [status, setStatus] = useState<SendStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [kvkkError, setKvkkError] = useState(false);

  const seoDescription = 'İlen Design ile ahşap saksı, bahçe çiti, özel ölçü dış mekan tasarımları ve sipariş süreçleri için telefon, WhatsApp, e-posta veya iletişim formu üzerinden bağlantı kurun.';
  const contactWhatsAppHref = React.useMemo(
    () => getWhatsAppHref('Merhaba, İlen Design\'den ürünleriniz hakkında bilgi almak istiyorum. Fiyat ve sipariş detayları için yardımcı olabilir misiniz?'),
    []
  );

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current || submittingRef.current) return;

    if (!kvkkAccepted) {
      setKvkkError(true);
      return;
    }
    setKvkkError(false);

    if (!hasRecaptchaConfig) {
      setStatus('error');
      setStatusMessage(CONTACT_FORM_CONFIG_ERROR_MESSAGE);
      return;
    }

    submittingRef.current = true;
    setStatus('sending');
    setStatusMessage(null);

    const formData = new FormData(formRef.current);
    const payloadBase = {
      fromName: String(formData.get('from_name') || '').trim(),
      fromEmail: String(formData.get('from_email') || '').trim(),
      phone: String(formData.get('phone') || '').trim(),
      message: String(formData.get('message') || '').trim(),
      kvkkAccepted: true,
    };

    try {
      const recaptchaToken = await executeRecaptcha(RECAPTCHA_V3_SITE_KEY!);
      if (!recaptchaToken) {
        setStatus('error');
        setStatusMessage(RECAPTCHA_ERROR_MESSAGE);
        return;
      }

      const { submitContactForm } = await import('@/src/services/contactForm');
      await submitContactForm({ ...payloadBase, recaptchaToken });

      setStatus('success');
      setStatusMessage(null);
      formRef.current.reset();
      setKvkkAccepted(false);
    } catch (err) {
      console.error('İletişim formu gönderim hatası:', err);
      setStatus('error');
      setStatusMessage(CONTACT_FORM_SUBMIT_ERROR_MESSAGE);
    } finally {
      submittingRef.current = false;
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 transition-colors duration-300">
      <Seo
        title="İletişim | İlen Design"
        description={seoDescription}
        canonical={canonicalUrl('/iletisim')}
        ogTitle="İletişim | İlen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={canonicalUrl('/iletisim')}
      />
      {/* Hero — PublicPageHero ile AYNI sabit-boyut kalibi (bkz About.tsx notu):
          var-bagimsiz .public-page-hero min-height + justify-end -> gorsel
          boyutu/odagi mount'ta degismez, ziplamaz. */}
      <section className="public-page-hero relative flex w-full flex-col justify-end overflow-hidden bg-[#0a261d] pb-3 pt-3 sm:pb-5 sm:pt-5 lg:pb-6 lg:pt-6 dark-theme-hero">
        <div className="absolute inset-0 w-full">
          <picture>
            <source type="image/avif" srcSet="/header-bg-2.avif" />
            <img
              src="/header-bg-2.webp"
              alt=""
              className="block h-full w-full min-w-full object-cover opacity-60"
              loading="eager"
              decoding="async"
              {...fetchPriorityAttr('high')}
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent"></div>
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
            BİZE ULAŞIN
          </span>
          <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
            İletişim Bilgileri
          </h1>
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>
      </section>

      <section className="pt-3 pb-4 sm:pt-5 sm:pb-5 lg:pt-6 lg:pb-6">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0">

          <div className="mx-auto max-w-5xl">
            <div className="bg-white rounded-[1.35rem] shadow-xl overflow-hidden flex flex-col md:flex-row border border-stone-100 transition-colors duration-300 sm:rounded-3xl">

              {/* Contact Info Cards */}
              <div className="flex-1 bg-[#0a261d] text-white px-6 py-8 sm:p-8 md:p-14 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>

                <h3 className="relative z-10 mb-5 font-sans text-2xl font-normal text-[#D4AF37] md:mb-8 md:text-3xl">Bize Ulaşın</h3>
                <p className="text-stone-300 font-sans mb-8 relative z-10 text-[15px] leading-7 md:mb-12 md:text-base md:leading-normal">
                  Projeleriniz, sipariş durumları veya özel tasarım saksı/çit ölçüleri için bizimle her zaman iletişime geçebilirsiniz. Size en hızlı şekilde dönüş yapacağız.
                </p>

                <div className="flex flex-col gap-5 relative z-10 md:gap-8">
                  <a href={CONTACT_PHONE_HREF} className="flex items-center gap-3 hover:translate-x-1 transition-transform group md:gap-5 md:hover:translate-x-2">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors md:h-14 md:w-14">
                      <Phone className="w-4 h-4 text-[#D4AF37] md:h-6 md:w-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1 md:text-xs">Telefon / WhatsApp</span>
                      <span className="font-medium text-base tracking-wide group-hover:text-[#D4AF37] transition-colors md:text-lg">{CONTACT_PHONE_DISPLAY}</span>
                    </div>
                  </a>

                  <a href={CONTACT_EMAIL_HREF} className="flex items-center gap-3 hover:translate-x-1 transition-transform group md:gap-5 md:hover:translate-x-2">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors md:h-14 md:w-14">
                      <Mail className="w-4 h-4 text-[#D4AF37] md:h-6 md:w-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1 md:text-xs">E-Posta Adresi</span>
                      <span className="block whitespace-nowrap text-[15px] font-medium leading-tight group-hover:text-[#D4AF37] transition-colors md:text-lg">{CONTACT_EMAIL}</span>
                    </div>
                  </a>

                  <a href={CONTACT_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:translate-x-1 transition-transform group md:gap-5 md:hover:translate-x-2">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors md:h-14 md:w-14">
                      <InstagramIcon className="w-4 h-4 text-[#D4AF37] md:h-6 md:w-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1 md:text-xs">Instagram</span>
                      <span className="font-medium text-base group-hover:text-[#D4AF37] transition-colors md:text-lg">{CONTACT_INSTAGRAM_HANDLE}</span>
                    </div>
                  </a>

                  <a
                    href={CONTACT_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 pt-6 border-t border-white/10 flex items-start gap-3 group hover:translate-x-1 transition-transform hover:no-underline md:mt-4 md:gap-5 md:pt-8 md:hover:translate-x-2"
                    aria-label="Atölye adresini haritada aç"
                  >
                    <div className="w-10 h-10 shrink-0 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors text-[#D4AF37] md:h-14 md:w-14">
                      <MapPin className="w-4 h-4 md:h-6 md:w-6" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-[11px] uppercase tracking-wider text-stone-400 mb-1 md:text-xs">Atölye Adresimiz</span>
                      <span className="font-medium text-white/90 group-hover:text-[#D4AF37] leading-snug text-sm block transition-colors md:text-base">
                        {CONTACT_ADDRESS_FULL}
                      </span>
                    </div>
                  </a>
                </div>
              </div>

              {/* Contact Form */}
              <div className="flex-1 bg-white px-6 py-8 sm:p-8 md:p-14">
                <h3 className="mb-5 font-sans text-2xl font-normal text-[#D4AF37] md:mb-6 md:text-3xl">Mesaj Gönderin</h3>

                {/* Başarı / Hata Mesajı */}
                <>
                  {status === 'success' && (
                    <div
                      className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-700 rounded-xl px-4 py-3 mb-5 text-sm font-medium sm:px-5 sm:py-4 sm:mb-6"
                    >
                      <CheckCircle className="w-5 h-5 shrink-0" />
                      Mesajınız başarıyla iletildi! En kısa sürede size dönüş yapacağız.
                    </div>
                  )}
                  {status === 'error' && (
                    <div
                      className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 mb-5 text-sm font-medium sm:px-5 sm:py-4 sm:mb-6"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {statusMessage ?? CONTACT_FORM_SUBMIT_ERROR_MESSAGE}
                    </div>
                  )}
                  {!hasRecaptchaConfig && status !== 'error' && (
                    <div
                      className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-3 mb-5 text-sm font-medium sm:px-5 sm:py-4 sm:mb-6"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {CONTACT_FORM_CONFIG_ERROR_MESSAGE}
                    </div>
                  )}
                </>

                <form
                  ref={formRef}
                  className="space-y-3.5 sm:space-y-4"
                  onSubmit={handleSubmit}
                  onChange={() => {
                    if (status === 'success' || status === 'error') {
                      setStatus('idle');
                      setStatusMessage(null);
                    }
                  }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
                    <div>
                      <label htmlFor="from_name" className="block text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-2">Adınız Soyadınız</label>
                      <input
                        type="text"
                        id="from_name"
                        name="from_name"
                        required
                        className="contact-form-input w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800 sm:px-5"
                        placeholder=""
                      />
                    </div>

                    <div>
                      <label htmlFor="phone" className="block text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-2">Telefon Numaranız</label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        required
                        pattern="[\+]?[0-9\s\-\(\)]+"
                        title="Geçerli bir telefon numarası giriniz."
                        className="contact-form-input w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800 sm:px-5"
                        placeholder=""
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="from_email" className="block text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-2">E-Posta Adresiniz</label>
                    <input
                      type="email"
                      id="from_email"
                      name="from_email"
                      required
                      pattern="[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$"
                      title="Geçerli bir e-posta adresi giriniz."
                      className="contact-form-input w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800 sm:px-5"
                      placeholder=""
                    />
                  </div>

                  <div>
                    <label htmlFor="message" className="block text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-2">Mesajınız</label>
                    <textarea
                      id="message"
                      name="message"
                      required
                      rows={3}
                      className="contact-form-input w-full px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800 resize-none sm:px-5"
                      placeholder=""
                    ></textarea>
                  </div>

                  {/* KVKK Onay Kutusu */}
                  <div className={`contact-kvkk-consent flex items-start gap-3 rounded-xl border p-3.5 transition-colors sm:p-4 ${kvkkError ? 'contact-kvkk-consent--error border-red-300 bg-red-50' : 'border-stone-200 bg-stone-50'}`}>
                    <div className="flex-shrink-0 mt-0.5">
                      <input
                        type="checkbox"
                        id="kvkk"
                        checked={kvkkAccepted}
                        onChange={e => { setKvkkAccepted(e.target.checked); setKvkkError(false); }}
                        className="w-4 h-4 rounded border-stone-300 bg-white accent-[#0a261d] cursor-pointer"
                      />
                    </div>
                    <label htmlFor="kvkk" className="text-xs text-stone-600 leading-relaxed cursor-pointer">
                      <span className="font-bold text-stone-700">Kişisel Verilerin Korunması Kanunu (KVKK)</span> kapsamında{' '}
                      kişisel verilerimin İlen Design tarafından iletişim amacıyla işlenmesini{' '}
                      okudum ve kabul ediyorum.{' '}
                      {kvkkError && (
                        <span className="block mt-1 text-red-500 font-semibold">
                          Devam etmek için KVKK metnini onaylamanız gerekmektedir.
                        </span>
                      )}
                    </label>
                  </div>

                  <div className="pt-2 flex flex-col gap-3">
                    <button
                      type="submit"
                      disabled={status === 'sending'}
                      className="w-full cursor-pointer py-3.5 bg-[#0a261d] hover:bg-[#123b2f] disabled:opacity-70 disabled:cursor-not-allowed text-white rounded-xl font-bold tracking-widest uppercase text-xs transition-all duration-300 shadow-lg flex items-center justify-center gap-2 sm:py-4"
                    >
                      {status === 'sending' ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Gönderiliyor...
                        </>
                      ) : (
                        <>
                          <Mail className="w-4 h-4" />
                          Mesajı Gönder
                        </>
                      )}
                    </button>

                    <div className="relative py-2 flex items-center justify-center">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-stone-100"></div>
                      </div>
                      <span className="relative px-4 bg-white text-[10px] text-stone-400 uppercase tracking-widest">Veya</span>
                    </div>

                    <a
                      href={contactWhatsAppHref ?? undefined}
                      target={contactWhatsAppHref ? '_blank' : undefined}
                      rel="noopener noreferrer"
                      aria-disabled={!contactWhatsAppHref}
                      onClick={(event) => {
                        if (contactWhatsAppHref) return;
                        event.preventDefault();
                        showWhatsAppUnavailableMessage();
                      }}
                      className={`w-full py-3.5 rounded-xl font-bold tracking-widest uppercase text-xs transition-all duration-300 shadow-lg shadow-green-500/10 flex items-center justify-center gap-2 group sm:py-4 ${
                        contactWhatsAppHref
                          ? 'bg-[#25D366] hover:bg-[#20b958] text-white'
                          : 'bg-stone-200 text-stone-500 cursor-not-allowed'
                      }`}
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.438 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.149-.174.198-.298.298-.497.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z" /></svg>
                      WhatsApp ile Hızlı Bağlan
                    </a>
                  </div>
                </form>
              </div>

            </div>
          </div>


        </div>
      </section>
    </div>
  );
}
