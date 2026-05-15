import React, { useState, useEffect } from 'react';
import { Quote, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchPublicTestimonials, type PublicTestimonial } from '../../services/publicContentQueries';
import { useResponsiveLimit } from '../../utils/useResponsiveLimit';

const TestimonialsSection: React.FC = () => {
  const [testimonials, setTestimonials] = useState<PublicTestimonial[]>([]);
  const visibleLimit = useResponsiveLimit(2, 6);

  useEffect(() => {
    let isMounted = true;

    fetchPublicTestimonials()
      .then((items) => {
        if (isMounted) setTestimonials(items);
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
    <section className="home-section home-product-section--muted">
      <div className="home-section-container">
        <div className="home-section-intro">
          <span className="home-section-kicker">
            Deneyimler
          </span>
          <h2 className="home-section-heading text-stone-900">
            Müşterilerimiz Ne Diyor?
          </h2>
          <div className="home-section-intro-divider"></div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:auto-rows-fr md:grid-cols-3 md:gap-6 lg:gap-7">
          {testimonials.slice(0, visibleLimit).map((item) => (
            <div
              key={item.id}
              className="group relative flex h-full w-full flex-col rounded-2xl border border-stone-100 bg-white p-4 shadow-sm transition-all duration-300 hover:shadow-xl md:p-5"
            >
              <div className="absolute right-4 top-4 text-stone-100 transition-colors duration-300 group-hover:text-[#D4AF37]/20 md:right-5 md:top-5">
                <Quote className="h-7 w-7 md:h-8 md:w-8" />
              </div>

              <div className="mb-2 flex gap-1 md:mb-2.5">
                {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-[#D4AF37] text-[#D4AF37] md:h-4 md:w-4" />
                ))}
              </div>

              <p className="relative z-10 mb-2.5 font-sans text-sm italic leading-relaxed text-stone-600 md:mb-3">
                "{item.comment}"
              </p>

              <div className="mt-2 border-t border-stone-100 pt-2.5 sm:mt-auto md:pt-3">
                <h4 className="font-sans text-sm font-semibold text-stone-900">{item.name}</h4>
                <p className="mt-0.5 text-[11px] uppercase tracking-widest text-stone-400 md:text-xs">{item.role}</p>
              </div>
            </div>
          ))}
        </div>

        {testimonials.length > visibleLimit && (
          <div className="mt-8 text-center md:mt-10">
            <Link
              to="/musteri-yorumlari"
                className="home-section-cta"
            >
              Daha Fazla
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export default TestimonialsSection;
