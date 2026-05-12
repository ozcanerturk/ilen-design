import React, { useState, useRef } from 'react';
import { Phone, Mail, MapPin, CheckCircle, AlertCircle, Loader2, ShieldCheck } from 'lucide-react';
import Seo from '../components/Seo';
import {
  CONTACT_EMAIL,
  CONTACT_EMAIL_HREF,
  CONTACT_INSTAGRAM_HANDLE,
  CONTACT_INSTAGRAM_URL,
  CONTACT_PHONE_DISPLAY,
  CONTACT_PHONE_HREF,
} from '../constants/contact';
import { buildLocalBusinessSchema, buildWebPageSchema, canonicalUrl } from '../utils/seo';
import { getWhatsAppHref, showWhatsAppUnavailableMessage } from '../utils/whatsapp';

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}

const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID;
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
const EMAILJS_CONFIG_ERROR_MESSAGE = 'İletişim formu şu anda yapılandırılmamış. Lütfen WhatsApp, telefon veya e-posta ile iletişime geçin.';
const EMAILJS_SEND_ERROR_MESSAGE = 'Mesaj gönderilemedi. Lütfen WhatsApp, telefon veya e-posta ile iletişime geçin.';
const RECAPTCHA_REQUIRED_MESSAGE = 'Lütfen reCAPTCHA doğrulamasını tamamlayın.';

const RECAPTCHA_RENDER_RETRY_INTERVAL_MS = 150;
const RECAPTCHA_RENDER_MAX_ATTEMPTS = 20;
const RECAPTCHA_SCRIPT_SRC = 'https://www.recaptcha.net/recaptcha/api.js?render=explicit';
const RECAPTCHA_SCRIPT_SELECTOR = [
  'script[src^="https://www.recaptcha.net/recaptcha/api.js"][src*="render=explicit"]',
  'script[src^="https://www.google.com/recaptcha/api.js"][src*="render=explicit"]',
].join(',');

const isConfiguredEnvValue = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const hasEmailJsConfig =
  isConfiguredEnvValue(EMAILJS_SERVICE_ID) &&
  isConfiguredEnvValue(EMAILJS_TEMPLATE_ID) &&
  isConfiguredEnvValue(EMAILJS_PUBLIC_KEY);
const hasRecaptchaConfig = isConfiguredEnvValue(RECAPTCHA_SITE_KEY);
const hasContactFormConfig = hasEmailJsConfig && hasRecaptchaConfig;

type SendStatus = 'idle' | 'sending' | 'success' | 'error';
type RecaptchaStatus = 'idle' | 'loading' | 'ready' | 'error';

declare global {
  interface Window {
    grecaptcha?: {
      ready?: (callback: () => void) => void;
      render?: (
        container: HTMLElement,
        parameters: {
          sitekey: string;
          theme?: 'light' | 'dark';
          callback: (token: string) => void;
          'expired-callback': () => void;
          'error-callback': () => void;
        }
      ) => number;
      reset: (widgetId?: number) => void;
      getResponse: (widgetId?: number) => string;
    };
  }
}

export default function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<SendStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const seoDescription = 'ilen Design ile ahşap saksı, bahçe çiti, özel ölçü dış mekan tasarımları ve sipariş süreçleri için telefon, WhatsApp, e-posta veya iletişim formu üzerinden bağlantı kurun.';
  const structuredData = React.useMemo(() => [
    buildLocalBusinessSchema(),
    buildWebPageSchema('İletişim | ilen Design', seoDescription, '/iletisim', 'ContactPage'),
  ], [seoDescription]);
  const contactWhatsAppHref = React.useMemo(
    () => getWhatsAppHref('Merhaba, ilen Design\'den ürünleriniz hakkında bilgi almak istiyorum. Fiyat ve sipariş detayları için yardımcı olabilir misiniz?'),
    []
  );

  const recaptchaRef = useRef<HTMLDivElement>(null);
  const recaptchaWidgetIdRef = useRef<number | null>(null);
  const [recaptchaToken, setRecaptchaToken] = useState('');
  const [recaptchaStatus, setRecaptchaStatus] = useState<RecaptchaStatus>(() => hasRecaptchaConfig ? 'loading' : 'idle');
  const [recaptchaRetryKey, setRecaptchaRetryKey] = useState(0);
  const [captchaError, setCaptchaError] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [kvkkError, setKvkkError] = useState(false);

  React.useEffect(() => {
    const handleThemeChange = () => {
      if (recaptchaWidgetIdRef.current !== null) {
        setRecaptchaToken('');
        recaptchaWidgetIdRef.current = null;
        if (recaptchaRef.current) {
          recaptchaRef.current.innerHTML = '';
        }
        setRecaptchaRetryKey((key) => key + 1);
      }
    };
    window.addEventListener('themeChanged', handleThemeChange);
    return () => window.removeEventListener('themeChanged', handleThemeChange);
  }, []);

  React.useEffect(() => {
    if (!hasRecaptchaConfig || !recaptchaRef.current || recaptchaWidgetIdRef.current !== null) return;

    let isCancelled = false;
    let renderRetryTimer: number | undefined;
    setRecaptchaStatus('loading');
    setCaptchaError(false);
    const renderRecaptcha = () => {
      if (isCancelled || !window.grecaptcha || !recaptchaRef.current || recaptchaWidgetIdRef.current !== null) return;

      const renderWidget = (attempt = 0) => {
        if (isCancelled || !window.grecaptcha || !recaptchaRef.current || recaptchaWidgetIdRef.current !== null) return;

        if (typeof window.grecaptcha.render !== 'function') {
          if (attempt < RECAPTCHA_RENDER_MAX_ATTEMPTS) {
            renderRetryTimer = window.setTimeout(
              () => renderWidget(attempt + 1),
              RECAPTCHA_RENDER_RETRY_INTERVAL_MS
            );
            return;
          }

          // grecaptcha v3 (App Check) mevcut ama v2 render API yok;
          // Bu, App Check'in reCAPTCHA v3 scriptini zaten yüklediği anlamına gelir.
          // Kullanıcıya fallback seçenek göster.
          setCaptchaError(true);
          setRecaptchaStatus('error');
          if (import.meta.env.DEV) {
            console.warn('reCAPTCHA v2 render API hazir degil. App Check reCAPTCHA v3 scriptiyle yukleme sirasi cakismis olabilir.');
          }
          return;
        }

        try {
          recaptchaWidgetIdRef.current = window.grecaptcha.render(recaptchaRef.current, {
            sitekey: RECAPTCHA_SITE_KEY.trim(),
            theme: localStorage.getItem('homeDarkTheme') === 'true' ? 'dark' : 'light',
            callback: (token) => {
              setRecaptchaToken(token);
              setCaptchaError(false);
              setRecaptchaStatus('ready');
            },
            'expired-callback': () => {
              setRecaptchaToken('');
              setCaptchaError(true);
            },
            'error-callback': () => {
              setRecaptchaToken('');
              setCaptchaError(true);
              setRecaptchaStatus('error');
            },
          });
          setRecaptchaStatus('ready');
        } catch (error) {
          console.warn('reCAPTCHA render edilemedi:', error);
          setCaptchaError(true);
          setRecaptchaStatus('error');
        }
      };

      if (typeof window.grecaptcha.ready === 'function') {
        window.grecaptcha.ready(() => renderWidget());
      } else {
        renderWidget();
      }
    };

    const existingScript = document.querySelector<HTMLScriptElement>(RECAPTCHA_SCRIPT_SELECTOR);
    if (existingScript) {
      if (window.grecaptcha) {
        renderRecaptcha();
      } else {
        existingScript.addEventListener('load', renderRecaptcha, { once: true });
      }

      return () => {
        isCancelled = true;
        if (renderRetryTimer) window.clearTimeout(renderRetryTimer);
        existingScript.removeEventListener('load', renderRecaptcha);
      };
    }

    const script = document.createElement('script');
    script.src = RECAPTCHA_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = renderRecaptcha;
    script.onerror = () => {
      if (isCancelled) return;
      setCaptchaError(true);
      setRecaptchaStatus('error');
    };
    document.head.appendChild(script);

    return () => {
      isCancelled = true;
      if (renderRetryTimer) window.clearTimeout(renderRetryTimer);
      script.onload = null;
      script.onerror = null;
    };
  }, [recaptchaRetryKey]);

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current) return;

    // KVKK doğrulama
    if (!kvkkAccepted) {
      setKvkkError(true);
      return;
    }
    setKvkkError(false);

    setStatus('sending');
    setStatusMessage(null);

    if (!hasContactFormConfig) {
      console.error('İletişim formu env yapılandırması eksik.');
      setStatus('error');
      setStatusMessage(EMAILJS_CONFIG_ERROR_MESSAGE);
      return;
    }

    if (!recaptchaToken) {
      setCaptchaError(true);
      if (recaptchaStatus !== 'loading') setRecaptchaStatus('error');
      setStatus('idle');
      return;
    }
    setCaptchaError(false);

    try {
      const emailjs = await import('@emailjs/browser');
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID.trim(),
        EMAILJS_TEMPLATE_ID.trim(),
        formRef.current,
        EMAILJS_PUBLIC_KEY.trim()
      );
      setStatus('success');
      setStatusMessage(null);
      formRef.current.reset();
      setRecaptchaToken('');
      if (recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha?.reset(recaptchaWidgetIdRef.current);
      }
      setKvkkAccepted(false);
    } catch (err) {
      console.error('EmailJS gönderim hatası:', err);
      setStatus('error');
      setStatusMessage(EMAILJS_SEND_ERROR_MESSAGE);
      setRecaptchaToken('');
      if (recaptchaWidgetIdRef.current !== null) {
        window.grecaptcha?.reset(recaptchaWidgetIdRef.current);
      }
    }
  };

  return (
    <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] min-h-screen bg-stone-50 transition-colors duration-300">
      <Seo
        title="İletişim | ilen Design"
        description={seoDescription}
        canonical={canonicalUrl('/iletisim')}
        ogTitle="İletişim | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={canonicalUrl('/iletisim')}
        structuredData={structuredData}
      />
      <section className="pt-6 pb-6 md:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">

          <div className="text-center mb-10 md:mb-12">
            <span
              className="mb-3 block font-sans text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs"
            >
              Bize Ulaşın
            </span>
            <h1
              className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-950 md:mb-6 md:text-5xl"
            >
              İletişim Bilgileri
            </h1>
            <div className="h-px w-24 bg-[#D4AF37] mx-auto"></div>
          </div>

          <div className="mx-auto max-w-5xl">
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row border border-stone-100 transition-colors duration-300">

              {/* Contact Info Cards */}
              <div className="flex-1 bg-[#0a261d] text-white p-10 md:p-14 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#D4AF37] opacity-10 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>

                <h3 className="relative z-10 mb-8 font-sans text-2xl font-normal text-[#D4AF37] md:text-3xl">Bize Ulaşın</h3>
                <p className="text-stone-300 font-sans mb-12 relative z-10">
                  Projeleriniz, sipariş durumları veya özel tasarım saksı/çit ölçüleri için bizimle her zaman iletişime geçebilirsiniz. Size en hızlı şekilde dönüş yapacağız.
                </p>

                <div className="flex flex-col gap-8 relative z-10">
                  <a href={CONTACT_PHONE_HREF} className="flex items-center gap-5 hover:translate-x-2 transition-transform group">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors">
                      <Phone className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">Telefon / WhatsApp</span>
                      <span className="font-medium text-lg tracking-wide group-hover:text-[#D4AF37] transition-colors">{CONTACT_PHONE_DISPLAY}</span>
                    </div>
                  </a>

                  <a href={CONTACT_EMAIL_HREF} className="flex items-center gap-5 hover:translate-x-2 transition-transform group">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors">
                      <Mail className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">E-Posta Adresi</span>
                      <span className="font-medium text-lg leading-none group-hover:text-[#D4AF37] transition-colors">{CONTACT_EMAIL}</span>
                    </div>
                  </a>

                  <a href={CONTACT_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="flex items-center gap-5 hover:translate-x-2 transition-transform group">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors">
                      <InstagramIcon className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">Instagram</span>
                      <span className="font-medium text-lg group-hover:text-[#D4AF37] transition-colors">{CONTACT_INSTAGRAM_HANDLE}</span>
                    </div>
                  </a>

                  <div className="flex items-center gap-5 group mt-4 pt-8 border-t border-white/10">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 text-[#D4AF37]">
                      <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">Atölye</span>
                      <span className="font-medium text-white/90">İstanbul / Sancaktepe</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Form */}
              <div className="flex-1 p-10 md:p-14 bg-white">
                <h3 className="mb-2 font-sans text-2xl font-normal text-stone-950">Mesaj Gönderin</h3>
                <p className="text-stone-500 text-sm mb-8">
                  Sorularınız için formu doldurabilirsiniz. Size en kısa sürede dönüş yapacağız.
                </p>

                {/* Başarı / Hata Mesajı */}
                <>
                  {status === 'success' && (
                    <div
                      className="flex items-center gap-3 bg-green-50 border border-green-200 text-green-700 rounded-xl px-5 py-4 mb-6 text-sm font-medium"
                    >
                      <CheckCircle className="w-5 h-5 shrink-0" />
                      Mesajınız başarıyla iletildi! En kısa sürede size dönüş yapacağız.
                    </div>
                  )}
                  {status === 'error' && (
                    <div
                      className="flex items-center gap-3 bg-red-50 border border-red-200 text-red-700 rounded-xl px-5 py-4 mb-6 text-sm font-medium"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {statusMessage ?? EMAILJS_SEND_ERROR_MESSAGE}
                    </div>
                  )}
                  {!hasContactFormConfig && status !== 'error' && (
                    <div
                      className="flex items-center gap-3 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-5 py-4 mb-6 text-sm font-medium"
                    >
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      {EMAILJS_CONFIG_ERROR_MESSAGE}
                    </div>
                  )}
                </>

                <form
                  ref={formRef}
                  className="space-y-4"
                  onSubmit={handleSubmit}
                  onChange={() => {
                    if (status === 'success' || status === 'error') {
                      setStatus('idle');
                      setStatusMessage(null);
                    }
                  }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="from_name" className="block text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-2">Adınız Soyadınız</label>
                      <input
                        type="text"
                        id="from_name"
                        name="from_name"
                        required
                        className="contact-form-input w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800"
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
                        className="contact-form-input w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800"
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
                      className="contact-form-input w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800"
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
                      className="contact-form-input w-full px-5 py-3 bg-stone-50 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-colors duration-300 font-sans text-stone-800 resize-none"
                      placeholder=""
                    ></textarea>
                  </div>

                  {/* reCAPTCHA Güvenlik Doğrulaması */}
                  <div
                    className={`contact-recaptcha-panel rounded-2xl border p-4 transition-colors duration-300 ${
                      captchaError
                        ? 'border-red-300 bg-red-50/60'
                        : recaptchaToken
                          ? 'border-emerald-200 bg-emerald-50/50'
                          : 'border-stone-200 bg-stone-50/80'
                    }`}
                  >
                    <div className="mb-3 flex items-start gap-3">
                      <div
                        className={`contact-recaptcha-icon mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                          captchaError
                            ? 'bg-red-100 text-red-500'
                            : recaptchaToken
                              ? 'bg-emerald-100 text-emerald-600'
                              : 'bg-white text-[#D4AF37] shadow-sm ring-1 ring-stone-100'
                        }`}
                      >
                        {captchaError ? <AlertCircle className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">Güvenlik Doğrulaması</p>
                        <p className="mt-1 text-xs leading-5 text-stone-500">
                          Mesajınızı göndermeden önce kısa bir doğrulama gerekiyor.
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-center pt-1">
                      {hasRecaptchaConfig ? (
                        <div className="contact-recaptcha-widget-shell min-h-[78px]">
                          <div key={recaptchaRetryKey} ref={recaptchaRef} className="contact-recaptcha-widget" />
                          {recaptchaStatus === 'loading' && (
                            <div className="flex min-h-[78px] items-center justify-center gap-2 text-xs font-semibold text-stone-500">
                              <Loader2 className="h-4 w-4 animate-spin text-[#D4AF37]" />
                              Doğrulama yükleniyor...
                            </div>
                          )}
                          {recaptchaStatus === 'error' && (
                            <div className="flex min-h-[78px] flex-col items-center justify-center gap-2 text-center">
                              <p className="text-xs font-semibold text-red-500">reCAPTCHA yüklenemedi.</p>
                              <button
                                type="button"
                                onClick={() => {
                                  recaptchaWidgetIdRef.current = null;
                                  setRecaptchaToken('');
                                  setRecaptchaRetryKey((key) => key + 1);
                                }}
                                className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-stone-700 ring-1 ring-stone-200 transition-colors hover:bg-stone-50"
                              >
                                Yeniden dene
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="px-2 py-3 text-center text-xs leading-5 text-amber-700">
                          reCAPTCHA site anahtarı eksik. Lütfen WhatsApp, telefon veya e-posta ile iletişime geçin.
                        </p>
                      )}
                    </div>

                    {captchaError && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl bg-white/80 px-3 py-2 ring-1 ring-red-100">
                        <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-red-500" />
                        <p className="text-xs font-medium text-red-500">{RECAPTCHA_REQUIRED_MESSAGE}</p>
                      </div>
                    )}
                  </div>

                  {/* KVKK Onay Kutusu */}
                  <div className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${kvkkError ? 'border-red-300 bg-red-50' : 'border-stone-200 bg-stone-50'}`}>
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
                      kişisel verilerimin ilen Design tarafından iletişim amacıyla işlenmesini{' '}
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
                      className="w-full py-4 bg-[#0a261d] hover:bg-stone-800 disabled:opacity-70 disabled:cursor-not-allowed text-white rounded-xl font-bold tracking-widest uppercase text-xs transition-all duration-300 shadow-lg flex items-center justify-center gap-2"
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
                      className={`w-full py-4 rounded-xl font-bold tracking-widest uppercase text-xs transition-all duration-300 shadow-lg shadow-green-500/10 flex items-center justify-center gap-2 group ${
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
