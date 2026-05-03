import React, { useState, useRef } from 'react';
import { Phone, Mail, MapPin, CheckCircle, AlertCircle, Loader2, ShieldCheck, RefreshCw } from 'lucide-react';
import Seo from '../components/Seo';
import { buildLocalBusinessSchema, buildWebPageSchema, canonicalUrl } from '../utils/seo';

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

type SendStatus = 'idle' | 'sending' | 'success' | 'error';

export default function Contact() {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<SendStatus>('idle');
  const seoDescription = 'ilen Design ile ahşap saksı, bahçe çiti, özel ölçü dış mekan tasarımları ve sipariş süreçleri için telefon, WhatsApp, e-posta veya iletişim formu üzerinden bağlantı kurun.';
  const structuredData = React.useMemo(() => [
    buildLocalBusinessSchema(),
    buildWebPageSchema('İletişim | ilen Design', seoDescription, '/iletisim', 'ContactPage'),
  ], [seoDescription]);

  // Matematiksel CAPTCHA
  const generateCaptcha = () => {
    const a = Math.floor(Math.random() * 9) + 1;
    const b = Math.floor(Math.random() * 9) + 1;
    const ops = ['+', '-', 'x'] as const;
    const op = ops[Math.floor(Math.random() * ops.length)];
    let answer: number;
    if (op === '+') answer = a + b;
    else if (op === '-') answer = Math.max(a, b) - Math.min(a, b);
    else answer = a * b;
    const q = op === '-' ? `${Math.max(a, b)} - ${Math.min(a, b)}` : `${a} ${op} ${b}`;
    return { question: q, answer };
  };

  const [captcha, setCaptcha] = useState(generateCaptcha);
  const [captchaInput, setCaptchaInput] = useState('');
  const [captchaError, setCaptchaError] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [kvkkError, setKvkkError] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current) return;

    // CAPTCHA doğrulama
    if (parseInt(captchaInput.trim()) !== captcha.answer) {
      setCaptchaError(true);
      setCaptchaInput('');
      setCaptcha(generateCaptcha());
      return;
    }
    setCaptchaError(false);

    // KVKK doğrulama
    if (!kvkkAccepted) {
      setKvkkError(true);
      return;
    }
    setKvkkError(false);

    setStatus('sending');
    try {
      const emailjs = await import('@emailjs/browser');
      await emailjs.sendForm(
        EMAILJS_SERVICE_ID,
        EMAILJS_TEMPLATE_ID,
        formRef.current,
        EMAILJS_PUBLIC_KEY
      );
      setStatus('success');
      formRef.current.reset();
      setCaptchaInput('');
      setCaptcha(generateCaptcha());
      setKvkkAccepted(false);
    } catch (err) {
      console.error('EmailJS gönderim hatası:', err);
      setStatus('error');
    }
  };

  return (
    <div className="pt-28 md:pt-32 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300">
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
      <section className="py-6 md:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="text-center mb-10 md:mb-12">
            <span
              className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-3 block"
            >
              Bize Ulaşın
            </span>
            <h1
              className="font-serif text-2xl md:text-4xl lg:text-5xl text-stone-900 dark:text-stone-50 mb-4 md:mb-6"
            >
              İletişim Bilgileri
            </h1>
            <div className="h-px w-24 bg-[#D4AF37] mx-auto"></div>
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="bg-white dark:bg-stone-900 rounded-3xl shadow-xl overflow-hidden flex flex-col md:flex-row border border-stone-100 dark:border-stone-800 transition-colors duration-300">

              {/* Contact Info Cards */}
              <div className="flex-1 bg-[#0a261d] text-white p-10 md:p-14 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
                <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#D4AF37] opacity-10 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2"></div>

                <h3 className="font-serif text-2xl md:text-3xl text-[#D4AF37] mb-8 relative z-10">Bize Ulaşın</h3>
                <p className="text-stone-300 font-sans mb-12 relative z-10">
                  Projeleriniz, sipariş durumları veya özel tasarım saksı/çit ölçüleri için bizimle her zaman iletişime geçebilirsiniz. Size en hızlı şekilde dönüş yapacağız.
                </p>

                <div className="flex flex-col gap-8 relative z-10">
                  <a href="tel:+905373418190" className="flex items-center gap-5 hover:translate-x-2 transition-transform group">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors">
                      <Phone className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">Telefon / WhatsApp</span>
                      <span className="font-medium text-lg tracking-wide group-hover:text-[#D4AF37] transition-colors">0537 341 81 90</span>
                    </div>
                  </a>

                  <a href="mailto:ilendesignn@gmail.com" className="flex items-center gap-5 hover:translate-x-2 transition-transform group">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors">
                      <Mail className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">E-Posta Adresi</span>
                      <span className="font-medium text-lg leading-none group-hover:text-[#D4AF37] transition-colors">ilendesignn@gmail.com</span>
                    </div>
                  </a>

                  <a href="https://www.instagram.com/ilen.designn/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-5 hover:translate-x-2 transition-transform group">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 group-hover:bg-[#D4AF37]/20 group-hover:border-[#D4AF37]/50 transition-colors">
                      <InstagramIcon className="w-6 h-6 text-[#D4AF37]" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">Instagram</span>
                      <span className="font-medium text-lg group-hover:text-[#D4AF37] transition-colors">@ilen.designn</span>
                    </div>
                  </a>

                  <div className="flex items-center gap-5 group mt-4 pt-8 border-t border-white/10">
                    <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center border border-white/10 text-[#D4AF37]">
                      <MapPin className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="block text-xs uppercase tracking-wider text-stone-400 mb-1">Atölye</span>
                      <span className="font-medium text-white/90">Türkiye</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact Form */}
              <div className="flex-1 p-10 md:p-14 bg-white dark:bg-stone-900">
                <h3 className="font-serif text-2xl text-stone-900 dark:text-stone-100 mb-2">Mesaj Gönderin</h3>
                <p className="text-stone-500 dark:text-stone-400 text-sm mb-8">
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
                      Mesaj gönderilemedi. Lütfen WhatsApp veya e-posta ile iletişime geçin.
                    </div>
                  )}
                </>

                <form ref={formRef} className="space-y-4" onSubmit={handleSubmit}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="from_name" className="block text-[10px] uppercase tracking-widest font-bold text-stone-400 mb-2">Adınız Soyadınız</label>
                      <input
                        type="text"
                        id="from_name"
                        name="from_name"
                        required
                        className="w-full px-5 py-3 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all font-sans text-stone-800 dark:text-stone-100"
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
                        className="w-full px-5 py-3 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all font-sans text-stone-800 dark:text-stone-100"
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
                      className="w-full px-5 py-3 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all font-sans text-stone-800 dark:text-stone-100"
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
                      className="w-full px-5 py-3 bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl focus:outline-none focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37] transition-all font-sans text-stone-800 dark:text-stone-100 resize-none"
                      placeholder=""
                    ></textarea>
                  </div>

                  {/* CAPTCHA Güvenlik Doğrulaması */}
                  <div className={`border rounded-xl overflow-hidden transition-all ${captchaError ? 'border-red-300 dark:border-red-500' : 'border-stone-200 dark:border-stone-700'}`}>
                    {/* Header */}
                    <div className="bg-stone-50 dark:bg-stone-800/50 border-b border-stone-200 dark:border-stone-700 px-4 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#c09d2f]" />
                        <span className="text-[10px] uppercase tracking-widest font-bold text-stone-500 dark:text-stone-400">CAPTCHA Doğrulaması</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setCaptcha(generateCaptcha()); setCaptchaInput(''); setCaptchaError(false); }}
                        title="Yeni soru üret"
                        className="flex items-center gap-1 text-[10px] text-stone-400 hover:text-[#c09d2f] transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Yenile
                      </button>
                    </div>

                    {/* Body */}
                    <div className="px-4 py-4 bg-white dark:bg-stone-900 flex items-center gap-4">
                      <div className="flex-1">
                        <p className="text-xs text-stone-500 dark:text-stone-400 mb-2">Aşağıdaki işlemi çözün:</p>
                        <div className="flex items-center gap-3">
                          {/* Soru kutusu */}
                          <div className="inline-flex items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 dark:from-stone-800 dark:to-stone-700 border border-stone-300 dark:border-stone-600 rounded-lg px-5 py-2.5 font-mono font-bold text-stone-800 dark:text-stone-200 text-xl tracking-widest select-none shadow-inner min-w-[120px] text-center">
                            {captcha.question} = ?
                          </div>
                          <input
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            value={captchaInput}
                            onChange={e => { const v = e.target.value.replace(/[^0-9]/g, ''); setCaptchaInput(v); setCaptchaError(false); }}
                            required
                            maxLength={3}
                            placeholder="?"
                            className={`w-20 px-3 py-2.5 border-2 rounded-lg text-center font-bold text-stone-800 dark:text-stone-100 text-lg focus:outline-none transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${captchaError
                                ? 'border-red-400 bg-red-50 dark:bg-red-900/20 focus:border-red-400'
                                : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 focus:border-[#D4AF37]'
                              }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Error */}
                    {captchaError && (
                      <div className="px-4 py-2.5 bg-red-50 dark:bg-red-900/20 border-t border-red-200 dark:border-red-800 flex items-center gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-red-500 dark:text-red-400 flex-shrink-0" />
                        <p className="text-xs text-red-500 dark:text-red-400">Yanlış cevap. Lütfen tekrar deneyin.</p>
                      </div>
                    )}
                  </div>

                  {/* KVKK Onay Kutusu */}
                  <div className={`flex items-start gap-3 p-4 rounded-xl border transition-colors ${kvkkError ? 'border-red-300 dark:border-red-500 bg-red-50 dark:bg-red-900/20' : 'border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/50'}`}>
                    <div className="flex-shrink-0 mt-0.5">
                      <input
                        type="checkbox"
                        id="kvkk"
                        checked={kvkkAccepted}
                        onChange={e => { setKvkkAccepted(e.target.checked); setKvkkError(false); }}
                        className="w-4 h-4 rounded border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900 accent-[#0a261d] dark:accent-[#c09d2f] cursor-pointer"
                      />
                    </div>
                    <label htmlFor="kvkk" className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed cursor-pointer">
                      <span className="font-bold text-stone-700 dark:text-stone-300">Kişisel Verilerin Korunması Kanunu (KVKK)</span> kapsamında{' '}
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
                        <div className="w-full border-t border-stone-100 dark:border-stone-800"></div>
                      </div>
                      <span className="relative px-4 bg-white dark:bg-stone-900 text-[10px] text-stone-400 uppercase tracking-widest">Veya</span>
                    </div>

                    <a
                      href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}?text=${encodeURIComponent('Merhaba, ilen Design\'den ürünleriniz hakkında bilgi almak istiyorum. Fiyat ve sipariş detayları için yardımcı olabilir misiniz?')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-4 bg-[#25D366] hover:bg-[#20b958] text-white rounded-xl font-bold tracking-widest uppercase text-xs transition-all duration-300 shadow-lg shadow-green-500/10 flex items-center justify-center gap-2 group"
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
