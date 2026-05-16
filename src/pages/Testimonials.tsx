import React, { useEffect, useState } from 'react';
import { Quote, Star, MessageCircle } from 'lucide-react';
import Seo from '../components/Seo';
import { getWhatsAppHref } from '../utils/whatsapp';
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
          <Quote className="mx-auto mb-3 h-6 w-6 text-[#D4AF37] md:mb-4 md:h-8 md:w-8" aria-hidden="true" />
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
            SİZDEN GELENLER
          </span>
          <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
            Müşteri Yorumları
          </h1>
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-3 pt-4 pb-6 sm:px-5 lg:px-8 xl:px-0 md:pt-6 md:pb-8">
        {isLoading ? (
          <div className="flex flex-wrap items-stretch justify-center gap-3 md:gap-4 lg:gap-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="min-h-40 w-full rounded-2xl border border-stone-100 bg-white shadow-sm md:min-h-56 md:w-[calc(50%-0.5rem)] md:rounded-3xl lg:w-[calc(33.333%-1rem)]" aria-hidden="true" />
            ))}
          </div>
        ) : hasError ? (
          <div className="rounded-3xl border border-stone-200 bg-white p-8 text-center text-red-500 font-semibold">
            Yorumlar yüklenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin.
          </div>
        ) : testimonials.length > 0 ? (
          <div className="flex flex-wrap items-stretch justify-center gap-3 md:gap-4 lg:gap-6">
            {testimonials.map((item) => (
              <article
                key={item.id}
                className="group relative flex w-full flex-col rounded-2xl border border-stone-100 bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/50 hover:shadow-xl hover:shadow-stone-900/10 md:w-[calc(50%-0.5rem)] md:rounded-3xl md:p-7 lg:w-[calc(33.333%-1rem)]"
              >
                <Quote className="absolute right-3.5 top-3.5 h-7 w-7 text-stone-100 transition-colors duration-300 group-hover:text-[#D4AF37]/20 md:right-5 md:top-5 md:h-10 md:w-10" aria-hidden="true" />
                <div className="mb-2 flex gap-0.5 md:mb-4 md:gap-1">
                  {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, index) => (
                    <Star key={index} className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37] md:h-4 md:w-4" aria-hidden="true" />
                  ))}
                </div>
                <p className="relative z-10 text-xs italic leading-5 text-stone-600 md:text-base md:leading-7">
                  "{item.comment}"
                </p>
                <div className="mt-auto border-t border-stone-100 pt-2.5 md:mt-auto md:pt-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-normal text-stone-950 md:text-base">{item.name}</h2>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-stone-400 md:mt-1 md:text-[11px] md:tracking-[0.18em]">{item.role}</p>
                  </div>
                  {item.date && (
                    <span className="shrink-0 text-[10px] text-stone-400 md:text-xs">
                      {new Date(item.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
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

        <section className="mt-7 grid grid-cols-1 gap-3 sm:mt-8 md:mt-[34px] md:grid-cols-2 md:gap-4 lg:mt-[42px] lg:gap-6">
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
                className="mt-auto inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#D4AF37] px-7 py-3 text-sm font-medium text-stone-950 !text-black transition-all hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#0a261d]"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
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
                className="testimonial-cta-write mt-auto inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-medium text-[#0a261d] transition-all hover:bg-[#D4AF37] focus:outline-none focus:ring-2 focus:ring-[#D4AF37] focus:ring-offset-2 focus:ring-offset-[#080808]"
              >
                <Star className="h-5 w-5" aria-hidden="true" />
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
