import React, { useState, useEffect } from 'react';
import { Quote, Star } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore/lite';
import { dbLite } from '../../services/firebaseDbLite';
import { ensureAppCheck } from '../../services/firebaseAppCheck';
import { useResponsiveLimit } from '../../utils/useResponsiveLimit';

const TestimonialsSection: React.FC = () => {
  const [testimonials, setTestimonials] = useState<{ id: string, name: string, role: string, comment: string, rating: number, order: number }[]>([]);
  const [showAllTestimonials, setShowAllTestimonials] = useState(false);
  const visibleLimit = useResponsiveLimit(2, 6);

  useEffect(() => {
    let isMounted = true;
    ensureAppCheck().then(() => getDocs(collection(dbLite, 'testimonials')))
      .then((snapshot) => {
        if (!isMounted) return;
        const items: any[] = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() });
        });
        setTestimonials(items.sort((a, b) => (a.order || 0) - (b.order || 0)));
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
    <section className="pt-6 pb-4 md:pt-8 md:pb-6 bg-stone-50 dark:bg-stone-900 overflow-hidden transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-5 md:mb-7">
          <span
            className="text-[#c09d2f] dark:text-[#D4AF37] font-sans font-bold uppercase tracking-[0.3em] text-[10px] md:text-xs mb-2 block"
          >
            Deneyimler
          </span>
          <h2
            className="font-sans font-extrabold tracking-tight text-2xl md:text-4xl text-stone-900 dark:text-stone-100 mb-3 md:mb-4"
          >
            Müşterilerimiz Ne Diyor?
          </h2>
          <div className="h-px w-24 bg-[#D4AF37] mx-auto"></div>
        </div>

        <div className="flex flex-wrap justify-center gap-4 md:gap-8">
          {(showAllTestimonials ? testimonials : testimonials.slice(0, visibleLimit)).map((item) => (
            <div
              key={item.id}
              className="w-full md:w-[calc(33.33%-2rem)] bg-white dark:bg-stone-800 p-4 md:p-8 rounded-2xl md:rounded-3xl shadow-sm hover:shadow-xl transition-all duration-500 border border-stone-100 dark:border-stone-700 flex flex-col relative group"
            >
              <div className="absolute top-4 md:top-6 right-4 md:right-6 text-stone-100 dark:text-stone-700 group-hover:text-[#D4AF37]/20 transition-colors duration-500">
                <Quote className="w-8 h-8 md:w-12 md:h-12" />
              </div>

              <div className="flex gap-1 mb-3 md:mb-4">
                {[...Array(item.rating)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 md:w-4 md:h-4 fill-[#D4AF37] text-[#D4AF37]" />
                ))}
              </div>

              <p className="text-stone-600 dark:text-stone-300 font-sans italic leading-relaxed mb-2 md:mb-3 relative z-10 text-xs md:text-base">
                "{item.comment}"
              </p>

              <div className="mt-auto pt-2 md:pt-4 border-t border-stone-50 dark:border-stone-700">
                <h4 className="font-sans font-bold text-stone-900 dark:text-stone-100 text-xs md:text-base">{item.name}</h4>
                <p className="text-[10px] md:text-xs text-stone-400 dark:text-stone-500 uppercase tracking-widest mt-0.5">{item.role}</p>
              </div>
            </div>
          ))}
        </div>

        {testimonials.length > visibleLimit && (
          <div className="mt-5 md:mt-7 text-center">
            <button
              onClick={() => setShowAllTestimonials(!showAllTestimonials)}
              className="inline-flex items-center justify-center px-6 md:px-8 py-2 md:py-3 text-xs md:text-sm font-semibold tracking-wider uppercase rounded-full text-[#0a261d] dark:text-[#D4AF37] bg-white dark:bg-stone-800 border border-[#0a261d] dark:border-[#D4AF37] hover:bg-[#0a261d] hover:text-white dark:hover:bg-[#D4AF37] dark:hover:text-[#0a261d] transition-all duration-300 shadow-sm"
            >
              {showAllTestimonials ? 'Daha Az Göster' : 'Daha Fazla Göster'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default TestimonialsSection;
