import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, MessageCircle, PhoneCall, Star } from '@/src/components/ui/InlineIcons';
import Seo from '@/src/components/Seo';
import { PublicPageHero } from '@/src/components/layout/PublicPageHero';
import { CONTACT_PHONE_DISPLAY, CONTACT_PHONE_HREF } from '@/src/constants/contact';
import { FALLBACK_PUBLIC_FAQS } from '@/src/data/publicContentFallbacks';
import {
  fetchPublicFaqs,
  readCachedPublicFaqs,
  type PublicFaq,
} from '@/src/services/publicContentQueries';
import { buildFaqPageSchema, canonicalUrl } from '@/src/utils/seo';

const resolvePublishedFaqs = (items: PublicFaq[] | null | undefined) =>
  items && items.length > 0 ? items : FALLBACK_PUBLIC_FAQS;

type FaqsProps = {
  // SSR seed: page.tsx (server) build snapshot'tan yayinlanmis SSS'leri gecirir.
  // KRITIK (#418): bu prop verildiginde ilk render (server + client hydration)
  // SADECE bu veriyi kullanir; readCached (localStorage/inline DOM) ilk render'da
  // OKUNMAZ -> server ile client-ilk-render birebir esit, hydration mismatch yok.
  // Prop yoksa eski client-only davranis (readCached) korunur.
  initialFaqs?: PublicFaq[] | null;
};

const Faqs = ({ initialFaqs: seededFaqs }: FaqsProps = {}) => {
  // Server seed varsa onu kullan; yoksa (eski yol) client cache'inden oku.
  // readCached SADECE prop yoksa cagrilir; SSR'da prop her zaman gelecegi icin
  // ilk render deterministik kalir.
  const initialFaqs = React.useMemo(() => {
    if (seededFaqs && seededFaqs.length > 0) return seededFaqs;
    if (seededFaqs) return null;
    const items = readCachedPublicFaqs();
    return items && items.length > 0 ? items : null;
  }, [seededFaqs]);
  const [faqs, setFaqs] = useState<PublicFaq[]>(() => initialFaqs ?? []);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(() => !initialFaqs);
  const [hasError, setHasError] = useState(false);
  const seoDescription = 'İlen Design ürünleri, özel ölçü üretim, teslimat ve bakım süreci hakkında sıkça sorulan soruların yanıtlarını inceleyin.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/sikca-sorulan-sorular'), []);
  const seoStructuredData = React.useMemo(
    () => buildFaqPageSchema('Sıkça Sorulan Sorular | İlen Design', seoDescription, '/sikca-sorulan-sorular', faqs),
    [faqs, seoDescription]
  );

  useEffect(() => {
    let isMounted = true;

    if (faqs.length === 0) {
      setIsLoading(true);
    }

    fetchPublicFaqs()
      .then((items) => {
        if (isMounted) {
          setFaqs(resolvePublishedFaqs(items));
          setHasError(false);
        }
      })
      .catch((err) => {
        console.error('SSS yuklenirken hata:', err);
        if (isMounted) {
          if (faqs.length === 0) {
            setFaqs(FALLBACK_PUBLIC_FAQS);
          }
          setHasError(faqs.length === 0);
        }
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="faq-page-surface min-h-screen bg-[#fafaf9] text-stone-900 transition-colors duration-300">
      <Seo
        title="Sıkça Sorulan Sorular | İlen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Sıkça Sorulan Sorular | İlen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />

      <PublicPageHero eyebrow="MERAK EDİLENLER" title="Sıkça Sorulan Sorular" imageBase="/header-bg-2" />

      <main className="mx-auto max-w-4xl px-3 pt-3 pb-3 sm:px-5 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6">
        {isLoading ? (
          <div className="space-y-3 sm:space-y-5 lg:space-y-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-14 rounded-2xl border border-stone-100 bg-white shadow-sm md:h-[68px]" aria-hidden="true" />
            ))}
          </div>
        ) : hasError && faqs.length === 0 ? (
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
                  {isOpen && (
                    <div className="faq-card-answer">
                      {faq.answer}
                    </div>
                  )}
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
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 opacity-[0.10] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12 sm:right-5 md:right-6 lg:-right-20 lg:-top-20 lg:translate-y-0">
            <Star className="h-56 w-56 text-[#6b6b6b] sm:h-64 sm:w-64 md:h-72 md:w-72 lg:h-96 lg:w-96" aria-hidden="true" />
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
