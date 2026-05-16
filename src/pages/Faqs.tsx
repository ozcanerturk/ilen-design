import React, { useEffect, useState } from 'react';
import { ArrowRight, MessageCircle, Minus, PhoneCall, Plus, Star } from 'lucide-react';
import Seo from '../components/Seo';
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF } from '../constants/contact';
import { fetchPublicFaqs, readCachedPublicFaqs, type PublicFaq } from '../services/publicContentQueries';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { buildFaqPageSchema, canonicalUrl } from '../utils/seo';

const Faqs = () => {
  const initialFaqs = React.useMemo(() => readCachedPublicFaqs(), []);
  const [faqs, setFaqs] = useState<PublicFaq[]>(() => initialFaqs ?? []);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(() => !initialFaqs);
  const [hasError, setHasError] = useState(false);
  const seoDescription = 'ilen Design ürünleri, özel ölçü üretim, teslimat ve bakım süreci hakkında sıkça sorulan soruların yanıtlarını inceleyin.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/sikca-sorulan-sorular'), []);
  const seoStructuredData = React.useMemo(
    () => buildFaqPageSchema('Sıkça Sorulan Sorular | ilen Design', seoDescription, '/sikca-sorulan-sorular', faqs),
    [faqs, seoDescription]
  );

  useEffect(() => {
    let isMounted = true;

    const loadFaqs = (updateLoading: boolean) => {
      if (updateLoading) setIsLoading(true);

      fetchPublicFaqs()
        .then((items) => {
          if (isMounted) setFaqs(items);
        })
        .catch((err) => {
          console.error('SSS yuklenirken hata:', err);
          if (isMounted) setHasError(true);
        })
        .finally(() => {
          if (isMounted && updateLoading) setIsLoading(false);
        });
    };

    if (initialFaqs) {
      setIsLoading(false);
      const cancelRefresh = runAfterPageSettled(() => {
        loadFaqs(false);
      }, 600);

      return () => {
        isMounted = false;
        cancelRefresh();
      };
    }

    loadFaqs(true);

    return () => {
      isMounted = false;
    };
  }, [initialFaqs]);

  return (
    <div className="min-h-screen bg-stone-50">
      <Seo
        title="Sıkça Sorulan Sorular | ilen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Sıkça Sorulan Sorular | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />

      <section className="relative w-full overflow-hidden bg-[#0a261d] pt-[calc(var(--app-header-height,6rem)+1.5rem)] pb-2 md:pb-4 lg:pb-6 dark-theme-hero">
        <div className="absolute inset-0 w-full">
          <img
            src="/comment_bg.webp"
            alt="Hero Background"
            className="block h-full w-full min-w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent"></div>
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
          <MessageCircle className="mx-auto mb-3 h-6 w-6 text-[#D4AF37] md:mb-4 md:h-8 md:w-8" aria-hidden="true" />
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
            MERAK EDİLENLER
          </span>
          <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
            Sıkça Sorulan Sorular
          </h1>
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>
      </section>

      <main className="mx-auto max-w-3xl px-3 pt-4 pb-6 sm:px-5 lg:px-8 md:pt-6 md:pb-8">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-20 rounded-2xl border border-stone-100 bg-white shadow-sm" aria-hidden="true" />
            ))}
          </div>
        ) : hasError ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-red-500 font-semibold">
            Sorular yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
          </div>
        ) : faqs.length > 0 ? (
          <div className="space-y-3 md:space-y-4 lg:space-y-6">
            {faqs.map((faq, index) => {
              const isOpen = openFaqId === faq.id;
              const number = String(index + 1).padStart(2, '0');

              return (
                <article
                  key={faq.id}
                  className={`overflow-hidden rounded-2xl border transition-all duration-300 ${isOpen ? 'border-[#D4AF37]/55 bg-white shadow-lg shadow-stone-900/5' : 'border-stone-200 bg-white hover:border-stone-300'}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left focus:outline-none md:px-6 md:py-5"
                    aria-expanded={isOpen}
                  >
                    <div className="flex min-w-0 items-center gap-3 md:gap-4">
                      <span className="w-8 shrink-0 text-center font-bold tabular-nums text-[#D4AF37] opacity-50 text-lg md:w-10 md:text-3xl">
                        {number}
                      </span>
                      <span className={`min-w-0 text-sm font-normal leading-6 transition-colors md:text-lg ${isOpen ? 'text-stone-950' : 'text-stone-800'}`}>
                        {faq.question}
                      </span>
                    </div>
                    <span className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] ${isOpen ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0a261d]' : 'border-stone-200 bg-white text-stone-400'}`}>
                      {isOpen ? <Minus className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                    </span>
                  </button>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                      <div className="border-t border-stone-100 px-4 pb-5 pt-4 text-sm leading-7 text-stone-600 md:px-6 md:text-base">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-stone-500">
            Henüz yayınlanmış soru bulunmuyor.
          </div>
        )}

        <section className="faq-contact-cta group relative mt-7 overflow-hidden rounded-3xl bg-[#0a261d] p-6 text-center text-white sm:mt-8 md:mt-[34px] md:p-8 lg:mt-[42px] lg:p-10">
          <div className="pointer-events-none absolute -right-20 -top-20 opacity-[0.10] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12">
            <Star className="h-96 w-96 text-[#6b6b6b]" aria-hidden="true" />
          </div>
          <div className="relative z-10 mx-auto max-w-xl">
            <div>
              <div className="faq-contact-cta-icon mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#D4AF37] bg-transparent text-[#D4AF37] [&>svg]:h-5 [&>svg]:w-5">
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
              </div>

              <h2 className="faq-contact-cta-title mb-3 font-serif text-2xl font-medium leading-tight text-[#D4AF37] md:text-[1.7rem]">
                Farklı Bir Sorunuz Mu Var?
              </h2>
              <p className="faq-contact-cta-copy mx-auto text-sm leading-relaxed text-stone-300 md:text-base">
                Yanıtını bulamadığınız konular için bize ulaşın, en kısa sürede yardımcı olalım.
              </p>
            </div>

            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
              <a
                href="/iletisim"
                className="faq-contact-cta-primary group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#0a261d] transition-colors hover:bg-white"
              >
                İletişime Geçin
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </a>
              <a
                href={CONTACT_PHONE_HREF}
                className="faq-contact-cta-secondary inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-[#0a261d]"
              >
                <PhoneCall className="h-4 w-4" aria-hidden="true" />
                Bizi Arayın
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Faqs;
