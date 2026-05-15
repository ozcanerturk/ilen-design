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
    <section className="overflow-hidden border-b-[0.5px] border-stone-200/60 bg-stone-100 py-4 transition-colors duration-300 md:py-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="mb-4 text-center md:mb-5">
          <span
            className="mb-2 block font-sans text-[10px] font-medium uppercase tracking-[0.18em] text-[#c09d2f] md:text-xs md:tracking-[0.3em]"
          >
            Deneyimler
          </span>
          <h2
            className="mb-2 font-sans text-[23px] font-medium leading-[1.12] tracking-normal text-stone-900 md:mb-3 md:text-[32px]"
          >
            Müşterilerimiz Ne Diyor?
          </h2>
          <div className="mx-auto h-px w-16 bg-[#D4AF37] md:w-20"></div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:auto-rows-fr md:grid-cols-3 md:gap-5 lg:gap-6">
          {testimonials.slice(0, visibleLimit).map((item) => (
            <div
              key={item.id}
              className="group relative flex h-full w-full flex-col rounded-xl border border-stone-100 bg-white p-3.5 shadow-sm transition-all duration-300 hover:shadow-xl sm:min-h-[190px] md:min-h-[220px] md:rounded-2xl md:p-5 lg:min-h-[230px] lg:p-6"
            >
              <div className="absolute right-4 top-4 text-stone-100 transition-colors duration-300 group-hover:text-[#D4AF37]/20 md:right-5 md:top-5">
                <Quote className="h-8 w-8 md:h-9 md:w-9 lg:h-10 lg:w-10" />
              </div>

              <div className="mb-2.5 flex gap-1 md:mb-3">
                {Array.from({ length: Math.max(0, Math.min(5, item.rating || 5)) }, (_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 md:w-4 md:h-4 fill-[#D4AF37] text-[#D4AF37]" />
                ))}
              </div>

              <p className="relative z-10 mb-2 font-sans text-xs italic leading-5 text-stone-600 md:mb-3 md:text-sm md:leading-6">
                "{item.comment}"
              </p>

              <div className="mt-3 border-t border-stone-50 pt-2 sm:mt-auto md:pt-3">
                <h4 className="font-sans text-xs font-medium text-stone-900 md:text-sm">{item.name}</h4>
                <p className="text-[10px] md:text-xs text-stone-400 uppercase tracking-widest mt-0.5">{item.role}</p>
              </div>
            </div>
          ))}
        </div>

        {testimonials.length > visibleLimit && (
          <div className="mt-5 text-center md:mt-6">
            <Link
              to="/musteri-yorumlari"
                className="group inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full border border-[#0a261d] bg-[#0a261d] px-5 py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-white shadow-sm transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0a261d] md:px-7 md:py-2.5 md:text-xs md:tracking-wider"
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
