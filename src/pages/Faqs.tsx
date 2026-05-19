import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, MessageCircle, PhoneCall, Star } from '../components/ui/InlineIcons';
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
    <div className="faq-page-surface min-h-screen bg-[#fafaf9] text-stone-900 transition-colors duration-300">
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

      <section className="relative w-full overflow-hidden bg-[#0a261d] pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+1.5rem)] pb-3 sm:pb-5 lg:pb-6 dark-theme-hero">
        <div className="absolute inset-0 w-full">
          <picture>
            <source type="image/avif" srcSet="/comment_bg.avif" />
            <img
              src="/comment_bg.webp"
              alt=""
              className="block h-full w-full min-w-full object-cover opacity-60"
              loading="eager"
              decoding="async"
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent"></div>
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
            MERAK EDİLENLER
          </span>
          <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
            Sıkça Sorulan Sorular
          </h1>
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>
      </section>

      <main className="mx-auto max-w-4xl px-3 pt-3 pb-3 sm:px-5 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6">
        {isLoading ? (
          <div className="space-y-3 sm:space-y-5 lg:space-y-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-14 rounded-2xl border border-stone-100 bg-white shadow-sm md:h-[68px]" aria-hidden="true" />
            ))}
          </div>
        ) : hasError ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-red-500 font-semibold">
            Sorular yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
          </div>
        ) : faqs.length > 0 ? (
          <div className="faq-list space-y-3 sm:space-y-5 lg:space-y-6">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;

              return (
                <article
                  key={faq.id}
                  className={`faq-card ${isOpen ? 'faq-card--open' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="faq-card-trigger"
                    aria-expanded={isOpen}
                  >
                    <span className={`faq-card-dot-shell ${isOpen ? 'faq-card-dot-shell--open' : ''}`} aria-hidden="true">
                      <span className="faq-card-dot" />
                    </span>
                    <span className="faq-card-question">
                      {faq.question}
                    </span>
                    <span className="faq-card-icon" aria-hidden="true">
                      {isOpen ? <ChevronUp className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" /> : <ChevronDown className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />}
                    </span>
                  </button>
                  <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden">
                      <div className="faq-card-answer">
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

        <section className="faq-contact-cta group relative mt-3 overflow-hidden rounded-3xl bg-[#0a261d] p-6 text-center text-white sm:mt-5 md:p-8 lg:mt-6 lg:p-10">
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
                className="faq-contact-cta-primary app-cta app-cta--gold app-cta--icon-end"
              >
                İletişime Geçin
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href={CONTACT_PHONE_HREF}
                className="faq-contact-cta-secondary app-cta app-cta--ghost-light"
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
