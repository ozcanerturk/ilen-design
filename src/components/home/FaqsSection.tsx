import React, { useState, useEffect } from 'react';
import { Plus, Minus } from 'lucide-react';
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
    <section className="border-y border-stone-100 border-b-stone-200/60 bg-white py-4 transition-colors duration-300 md:py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="mx-auto mb-5 max-w-2xl text-center md:mb-10">
          <span className="mb-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#c09d2f] md:mb-3 md:text-xs md:tracking-[0.3em]">
            Yardım
          </span>
          <h2 className="font-sans text-[23px] font-medium leading-[1.12] tracking-normal text-stone-900 md:text-4xl">
            Sıkça Sorulan Sorular
          </h2>
          <div className="mx-auto mt-3 h-px w-16 bg-[#D4AF37] md:mt-4 md:w-24" />
          <p className="mx-auto mt-3 max-w-xl font-sans text-[13px] leading-5 text-stone-500 md:mt-4 md:text-base md:leading-6">
            Aklınıza takılan soruların yanıtlarını sizin için derledik.
          </p>
        </div>

        <div className="mx-auto max-w-4xl">
          <div className="space-y-2.5 md:space-y-4">
            {faqs.slice(0, visibleLimit).map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div
                  key={faq.id}
                  className={`overflow-hidden rounded-xl border bg-white transition-all duration-300 md:rounded-2xl ${isOpen ? 'border-[#D4AF37]/55 shadow-lg shadow-stone-900/5' : 'border-stone-200 hover:border-stone-300 hover:shadow-sm'}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left focus:outline-none md:gap-4 md:px-6 md:py-5"
                    aria-expanded={isOpen}
                  >
                    <span className={`min-w-0 font-sans text-[13px] font-medium leading-5 transition-colors md:text-lg md:leading-6 ${isOpen ? 'text-[#0a261d]' : 'text-stone-800'}`}>
                      {faq.question}
                    </span>
                    <span className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors hover:border-[#D4AF37]/70 hover:text-[#D4AF37] md:h-8 md:w-8 ${isOpen ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-400'}`}>
                      {isOpen ? <Minus className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5 md:h-4 md:w-4" aria-hidden="true" />}
                    </span>
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-stone-100 px-3.5 pb-4 pt-3 font-sans text-[13px] leading-6 text-stone-600 md:px-6 md:pb-5 md:pt-4 md:text-base md:leading-7">
                        {faq.answer}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {faqs.length > visibleLimit && (
            <div className="mt-5 text-center md:mt-8">
              <Link
                to="/sikca-sorulan-sorular"
                className="inline-flex min-h-9 items-center justify-center rounded-full border border-[#0a261d] bg-[#0a261d] px-5 py-2 text-[11px] font-medium uppercase tracking-[0.12em] text-white shadow-sm transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#0a261d] md:px-8 md:py-3 md:text-sm md:tracking-wider"
              >
                Tümünü Gör
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FaqsSection;
