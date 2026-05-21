import React, { useEffect, useState } from 'react';
import { Quote, Star, MessageCircle } from '../components/ui/InlineIcons';
import Seo from '../components/Seo';
import { PublicPageHero } from '../components/layout/PublicPageHero';
import { FALLBACK_PUBLIC_TESTIMONIALS } from '../data/publicContentFallbacks';
import { getWhatsAppHref } from '../utils/whatsapp';
import type { PublicTestimonial } from '../services/publicContentQueries';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { buildTestimonialsCollectionSchema, canonicalUrl } from '../utils/seo';

const Testimonials = () => {
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>(() => FALLBACK_PUBLIC_TESTIMONIALS);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const seoDescription = 'ilen Design müşterilerinin ahşap saksı, bahçe çiti ve özel dış mekan tasarımları hakkındaki yorumlarını inceleyin.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl('/musteri-yorumlari'), []);
  const seoStructuredData = React.useMemo(
    () => buildTestimonialsCollectionSchema('Müşteri Yorumları | ilen Design', seoDescription, '/musteri-yorumlari', testimonials),
    [seoDescription, testimonials]
  );

  useEffect(() => {
    let isMounted = true;

    const loadTestimonials = (fetchPublicTestimonials: () => Promise<PublicTestimonial[]>, updateLoading: boolean) => {
      if (updateLoading) setIsLoading(true);

      fetchPublicTestimonials()
        .then((items) => {
          if (isMounted) {
            setTestimonials(items);
            setHasError(false);
          }
        })
        .catch((err) => {
          console.error('Yorumlar yuklenirken hata:', err);
          if (isMounted && updateLoading) setHasError(true);
        })
        .finally(() => {
          if (isMounted && updateLoading) setIsLoading(false);
        });
    };

    let cancelRefresh: (() => void) | undefined;

    import('../services/publicContentQueries')
      .then(({ fetchPublicTestimonials, readCachedPublicTestimonials }) => {
        const cachedTestimonials = readCachedPublicTestimonials();
        if (isMounted && cachedTestimonials) {
          setTestimonials(cachedTestimonials);
          setIsLoading(false);
          cancelRefresh = runAfterPageSettled(() => {
            loadTestimonials(fetchPublicTestimonials, false);
          }, 600);
          return;
        }

        loadTestimonials(fetchPublicTestimonials, testimonials.length === 0);
      })
      .catch((err) => {
        console.error('Yorumlar servisi yuklenirken hata:', err);
        if (isMounted) {
          setHasError(true);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
      cancelRefresh?.();
    };
  }, []);

  return (
    <div className="min-h-screen bg-stone-50">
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

      <PublicPageHero eyebrow="SİZDEN GELENLER" title="Müşteri Yorumları" imageBase="/comment_bg" />

      <main className="mx-auto max-w-7xl px-3 pt-3 pb-3 sm:px-5 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6 xl:px-0">
        {isLoading ? (
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className="min-h-40 rounded-2xl border border-stone-100 bg-white shadow-sm md:min-h-56 md:rounded-3xl" aria-hidden="true" />
            ))}
          </div>
        ) : hasError && testimonials.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-red-500 font-semibold">
            Yorumlar yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
          </div>
        ) : testimonials.length > 0 ? (
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-5 md:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="group relative flex min-w-0 flex-col rounded-2xl border border-stone-100 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/50 hover:shadow-xl hover:shadow-stone-900/10 sm:p-3.5 md:rounded-3xl md:p-5 lg:p-6"
              >
                <Quote className="absolute right-3.5 top-2 h-7 w-7 text-stone-100 transition-colors duration-300 group-hover:text-[#D4AF37]/20 md:right-5 md:top-3 md:h-10 md:w-10" aria-hidden="true" />
                <div className="mb-2 flex gap-0.5 md:mb-4 md:gap-1">
                  {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, index) => (
                    <Star key={index} className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37] md:h-4 md:w-4" aria-hidden="true" />
                  ))}
                </div>
                <p className="relative z-10 mb-2 text-xs italic leading-5 text-stone-600 md:mb-3 md:text-base md:leading-7">
                  "{item.comment}"
                </p>
                <div className="testimonial-card-footer mt-auto flex items-start justify-between gap-2 border-t border-stone-100 pt-2.5 md:mt-auto md:gap-3 md:pt-4">
                  <div className="min-w-0">
                    <h2 className="text-[13px] font-normal leading-tight text-stone-950 md:text-base">{item.name}</h2>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-stone-400 md:mt-1 md:text-[11px] md:tracking-[0.18em]">{item.role}</p>
                  </div>
                  {item.date && (
                    <span className="shrink-0 whitespace-nowrap text-right text-[10px] leading-none text-stone-400 md:text-xs">
                      <span className="sm:hidden">
                        {new Date(item.date).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                      </span>
                      <span className="hidden sm:inline">
                        {new Date(item.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </span>
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-stone-500">
            Henüz yayınlanmış müşteri yorumu bulunmuyor.
          </div>
        )}

        <section className="mt-3 grid grid-cols-1 gap-3 sm:mt-5 sm:gap-5 md:grid-cols-2 lg:mt-6 lg:gap-6">
          {/* Fiyat / Bilgi Alanı */}
          <div className="relative overflow-hidden rounded-3xl bg-[#0a261d] p-6 md:p-8 lg:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 opacity-[0.03]">
              <MessageCircle className="h-96 w-96 text-white" />
            </div>
            <div className="relative z-10 flex h-full flex-col items-start">
              <h2 className="mb-3 font-serif text-2xl font-medium leading-tight text-[#D4AF37] md:text-[1.7rem]">
                Özel Ölçü veya Fiyat Bilgisi Mi Almak İstiyorsunuz?
              </h2>
              <p className="mb-6 text-sm leading-relaxed text-stone-300 md:text-base">
                Projelerinize özel ölçü seçenekleri ve detaylı fiyat bilgisi için WhatsApp üzerinden bizimle hemen iletişime geçebilirsiniz.
              </p>
              <a
                href={getWhatsAppHref('Merhaba, projeleriniz ve özel ölçü siparişleri hakkında bilgi almak istiyorum.') || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="app-cta app-cta--gold mt-auto"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp'tan Bilgi Al
              </a>
            </div>
          </div>

          {/* Değerlendirme Yazma Alanı */}
          <div className="group relative overflow-hidden rounded-3xl bg-[#080808] p-6 text-white md:p-8 lg:p-10">
            <div className="pointer-events-none absolute -right-20 -top-20 opacity-[0.10] transition-transform duration-500 group-hover:scale-110 group-hover:rotate-12">
              <Star className="h-96 w-96 text-[#6b6b6b]" />
            </div>
            <div className="relative z-10 flex h-full flex-col items-start">
              <h2 className="mb-3 font-serif text-2xl font-medium leading-tight text-[#D4AF37] md:text-[1.7rem]">
                Siz de Değerlendirme Yazın
              </h2>
              <p className="mb-6 text-sm leading-relaxed text-stone-300 md:text-base">
                Hizmetlerimizden veya ürünlerimizden memnun kaldınız mı? Görüş ve deneyimlerinizi bizimle paylaşarak diğer müşterilerimize de ilham olabilirsiniz.
              </p>
              <a
                href={getWhatsAppHref('Merhaba, aldığım hizmet/ürün hakkında değerlendirmemi iletmek istiyorum: ') || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="testimonial-cta-write app-cta app-cta--light mt-auto"
              >
                <Star className="h-4 w-4" aria-hidden="true" />
                Değerlendirmeni Gönder
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default Testimonials;
