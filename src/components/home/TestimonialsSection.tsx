import React, { useState, useEffect } from 'react';
import { ArrowRight, Quote, Star } from '../ui/InlineIcons';
import { Link } from 'react-router-dom';
import {
  fetchPublicTestimonials,
  readCachedPublicTestimonials,
  type PublicTestimonial,
} from '../../services/publicContentQueries';
import { FALLBACK_PUBLIC_TESTIMONIALS } from '../../data/publicContentFallbacks';

// Gorunur kart limiti BREAKPOINT'e gore CSS ile uygulanir (mobil 4, tablet 6,
// masaustu 8). Onceden matchMedia + state ile JS'te slice ediliyordu; bolum
// artik SSR edildigi icin server(8) != client(mobilde 4) ilk render'i hydration
// mismatch yaratirdi. CSS siniflari her ortamda deterministik: DOM hep ilk 8
// karti icerir, fazlasi kirilima gore display:none (ProductsFirstRowSSR
// cardVisibilityClass ile ayni yaklasim).
const MAX_VISIBLE_TESTIMONIALS = 8;

const testimonialVisibilityClass = (index: number): string => {
  if (index < 4) return 'flex';
  if (index < 6) return 'hidden md:flex';
  return 'hidden lg:flex';
};

type TestimonialsSectionProps = {
  // SSR seed (Next page'den build-time snapshot). Verilirse ilk render server ve
  // client'ta AYNI listeyle baslar (hydration mismatch yok); mount sonrasi
  // fetchPublicTestimonials tazeler. Verilmezse (legacy akis) localStorage
  // cache -> fallback sirasi korunur.
  initialTestimonials?: PublicTestimonial[] | null;
};

const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({ initialTestimonials }) => {
  const seededTestimonials = React.useMemo(() => {
    if (initialTestimonials && initialTestimonials.length > 0) return initialTestimonials;
    const items = typeof window === 'undefined' ? null : readCachedPublicTestimonials();
    return items && items.length > 0 ? items : null;
  }, [initialTestimonials]);
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>(() => seededTestimonials ?? FALLBACK_PUBLIC_TESTIMONIALS);

  useEffect(() => {
    let isMounted = true;

    fetchPublicTestimonials()
      .then((items) => {
        if (isMounted) setTestimonials(items.length > 0 ? items : FALLBACK_PUBLIC_TESTIMONIALS);
      })
      .catch((err) => {
        console.error('Yorumlar yuklenirken hata:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (testimonials.length === 0) return null;

  return (
    <section className="home-section home-testimonials-section-reserve home-product-section--muted home-light-section--light">
      <div className="home-section-container">
        <div className="home-section-intro home-info-section-header">
          <span className="home-section-kicker">
            Deneyimler
          </span>
          <h2 className="home-section-heading text-stone-900">
            Müşterilerimiz Ne Diyor?
          </h2>
          <div className="home-section-intro-divider"></div>
        </div>

        <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-4">
          {testimonials.slice(0, MAX_VISIBLE_TESTIMONIALS).map((item, index) => (
            <article
              key={item.id}
              className={`group relative min-w-0 flex-col rounded-2xl border border-stone-100 bg-white p-3 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D4AF37]/50 hover:shadow-xl hover:shadow-stone-900/10 sm:p-3.5 md:rounded-3xl md:p-5 lg:p-6 ${testimonialVisibilityClass(index)}`}
            >
              <Quote className="absolute right-3.5 top-2 h-7 w-7 text-stone-100 transition-colors duration-300 group-hover:text-[#D4AF37]/20 md:right-5 md:top-3 md:h-10 md:w-10" aria-hidden="true" />
              <div className="mb-2 flex gap-0.5 md:mb-4 md:gap-1">
                {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, starIndex) => (
                  <Star key={starIndex} className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37] md:h-4 md:w-4" aria-hidden="true" />
                ))}
              </div>
              <p className="relative z-10 mb-2 text-xs italic leading-5 text-stone-600 md:mb-3 md:text-base md:leading-7">
                "{item.comment}"
              </p>
              <div className="testimonial-card-footer mt-auto flex items-start justify-between gap-2 border-t border-stone-100 pt-2.5 md:mt-auto md:gap-3 md:pt-4">
                <div className="min-w-0">
                  <h3 className="text-[13px] font-normal leading-tight text-stone-950 md:text-base">{item.name}</h3>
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

        {testimonials.length > 4 && (
          <div className="home-section-action-row">
            <Link
              to="/musteri-yorumlari"
              className="app-cta app-cta--primary app-cta--icon-end"
            >
              Daha Fazla Göster
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default TestimonialsSection;
