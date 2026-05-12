import React, { useEffect, useState } from 'react';
import { Quote, Star } from 'lucide-react';
import Seo from '../components/Seo';
import { fetchPublicTestimonials, readCachedPublicTestimonials, type PublicTestimonial } from '../services/publicContentQueries';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { buildTestimonialsCollectionSchema, canonicalUrl } from '../utils/seo';

const Testimonials = () => {
  const initialTestimonials = React.useMemo(() => readCachedPublicTestimonials(), []);
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>(() => initialTestimonials ?? []);
  const [isLoading, setIsLoading] = useState(() => !initialTestimonials);
  const [hasError, setHasError] = useState(false);
  const seoDescription = 'ilen Design müşterilerinin ahşap saksı, bahçe çiti ve özel dış mekan tasarımları hakkındaki yorumlarını inceleyin.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/musteri-yorumlari'), []);
  const seoStructuredData = React.useMemo(
    () => buildTestimonialsCollectionSchema('Müşteri Yorumları | ilen Design', seoDescription, '/musteri-yorumlari', testimonials),
    [seoDescription, testimonials]
  );

  useEffect(() => {
    let isMounted = true;

    const loadTestimonials = (updateLoading: boolean) => {
      if (updateLoading) setIsLoading(true);

      fetchPublicTestimonials()
        .then((items) => {
          if (isMounted) setTestimonials(items);
        })
        .catch((err) => {
          console.error('Yorumlar yuklenirken hata:', err);
          if (isMounted) setHasError(true);
        })
        .finally(() => {
          if (isMounted && updateLoading) setIsLoading(false);
        });
    };

    if (initialTestimonials) {
      setIsLoading(false);
      const cancelRefresh = runAfterPageSettled(() => {
        loadTestimonials(false);
      }, 600);

      return () => {
        isMounted = false;
        cancelRefresh();
      };
    }

    loadTestimonials(true);

    return () => {
      isMounted = false;
    };
  }, [initialTestimonials]);

  return (
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+1rem)]">
      <Seo
        title="Müşteri Yorumları | ilen Design"
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle="Müşteri Yorumları | ilen Design"
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />

      <main className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8 xl:px-0 md:pb-24">
        <header className="mb-8 text-center md:mb-12">
          <span className="mb-3 block text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs">
            Deneyimler
          </span>
          <h1 className="text-3xl font-normal tracking-tight text-stone-950 md:text-5xl">
            Müşteri Yorumları
          </h1>
          <div className="mx-auto mt-5 h-px w-24 bg-[#D4AF37]" />
        </header>

        {isLoading ? (
          <div className="grid gap-3 md:grid-cols-3 md:gap-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="h-40 rounded-2xl border border-stone-100 bg-white shadow-sm md:h-56 md:rounded-3xl" aria-hidden="true" />
            ))}
          </div>
        ) : hasError ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-red-500 font-semibold">
            Yorumlar yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
          </div>
        ) : testimonials.length > 0 ? (
          <div className="grid items-stretch gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="relative flex h-full flex-col rounded-2xl border border-stone-100 bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/50 hover:shadow-xl hover:shadow-stone-900/10 md:rounded-3xl md:p-7"
              >
                <Quote className="absolute right-3.5 top-3.5 h-7 w-7 text-stone-100 md:right-5 md:top-5 md:h-10 md:w-10" aria-hidden="true" />
                <div className="mb-2 flex gap-0.5 md:mb-4 md:gap-1">
                  {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, index) => (
                    <Star key={index} className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37] md:h-4 md:w-4" aria-hidden="true" />
                  ))}
                </div>
                <p className="relative z-10 text-xs italic leading-5 text-stone-600 md:text-base md:leading-7">
                  "{item.comment}"
                </p>
                <div className="mt-auto border-t border-stone-100 pt-2.5 md:mt-auto md:pt-4">
                  <h2 className="text-sm font-normal text-stone-950 md:text-base">{item.name}</h2>
                  <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-stone-400 md:mt-1 md:text-[11px] md:tracking-[0.18em]">{item.role}</p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-stone-500">
            Henüz yayınlanmış müşteri yorumu bulunmuyor.
          </div>
        )}
      </main>
    </div>
  );
};

export default Testimonials;
