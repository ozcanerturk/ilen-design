import React, { useState, useEffect } from 'react';
import { ArrowRight, Plus, Minus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { fetchPublicFaqs, type PublicFaq } from '../../services/publicContentQueries';
import { useResponsiveLimit } from '../../utils/useResponsiveLimit';

const FaqsSection: React.FC = () => {
  const [faqs, setFaqs] = useState<PublicFaq[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const visibleLimit = useResponsiveLimit(2, 4);

  useEffect(() => {
    let isMounted = true;

    fetchPublicFaqs()
      .then((items) => {
        if (isMounted) setFaqs(items);
      })
      .catch((err) => {
        console.error('SSS yuklenirken hata:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  if (faqs.length === 0) return null;

  return (
    <section className="home-section home-product-section home-product-section--muted bg-white">
      <div className="home-section-container">
        <div className="home-section-intro">
          <span className="home-section-kicker">
            Yardım
          </span>
          <h2 className="home-section-heading text-stone-900">
            Sıkça Sorulan Sorular
          </h2>
          <div className="home-section-intro-divider" />
        </div>

        <div className="mx-auto max-w-4xl">
          <div className="space-y-3 md:space-y-4">
            {faqs.slice(0, visibleLimit).map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div
                  key={faq.id}
                  className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ${isOpen ? 'border-[#D4AF37]/55 shadow-lg shadow-stone-900/5' : 'border-stone-200 hover:border-stone-300 hover:shadow-sm'}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus:outline-none md:gap-5 md:px-6 md:py-5"
                    aria-expanded={isOpen}
                  >
                    <span className={`min-w-0 font-sans text-sm font-semibold leading-relaxed transition-colors md:text-base lg:text-lg ${isOpen ? 'text-[#0a261d]' : 'text-stone-800'}`}>
                      {faq.question}
                    </span>
                    <span className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] md:h-9 md:w-9 ${isOpen ? 'border-[#D4AF37] bg-[#D4AF37] text-[#0a261d]' : 'border-stone-200 bg-white text-stone-400'}`}>
                      {isOpen ? <Minus className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                    </span>
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-stone-100 px-5 pb-5 pt-4 font-sans text-sm leading-relaxed text-stone-600 md:px-6 md:pb-6 md:pt-5 md:text-[15px]">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {faqs.length > visibleLimit && (
            <div className="mt-8 text-center md:mt-10">
              <Link
                to="/sikca-sorulan-sorular"
                className="home-section-cta"
              >
                Tüm Soruları Gör
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FaqsSection;
