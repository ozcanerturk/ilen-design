import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import Seo from '../components/Seo';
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
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+1rem)]">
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

      <main className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6 lg:px-8 md:pb-24">
        <header className="mb-8 text-center md:mb-12">
          <span className="mb-3 block text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs">
            Yardım
          </span>
          <h1 className="text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
            Sıkça Sorulan Sorular
          </h1>
          <div className="mx-auto mt-5 h-px w-24 bg-[#D4AF37]" />
        </header>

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
          <div className="space-y-3 md:space-y-4">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;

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
                    <span className={`text-sm font-normal leading-6 transition-colors md:text-lg ${isOpen ? 'text-stone-950' : 'text-stone-800'}`}>
                      {faq.question}
                    </span>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${isOpen ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-400'}`}>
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
      </main>
    </div>
  );
};

export default Faqs;
