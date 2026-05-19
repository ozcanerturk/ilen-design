import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from '../ui/InlineIcons';
import { Link } from 'react-router-dom';
import { fetchPublicFaqs, type PublicFaq } from '../../services/publicContentQueries';
import { useResponsiveLimit } from '../../utils/useResponsiveLimit';

const FaqsSection: React.FC = () => {
  const [faqs, setFaqs] = useState<PublicFaq[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const visibleLimit = useResponsiveLimit(3, 4);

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
    <section className="home-section home-product-section home-product-section--light">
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
          <div className="faq-list space-y-3 md:space-y-4 lg:space-y-5">
            {faqs.slice(0, visibleLimit).map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div
                  key={faq.id}
                  className={`faq-card ${isOpen ? 'faq-card--open' : ''}`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="faq-card-trigger"
                    aria-expanded={isOpen}
                  >
                    <span className={`faq-card-dot-shell ${isOpen ? 'faq-card-dot-shell--open' : ''}`} aria-hidden="true">
                      <span className="faq-card-dot" />
                    </span>
                    <span className="faq-card-question">
                      {faq.question}
                    </span>
                    <span className="faq-card-icon" aria-hidden="true">
                      {isOpen ? <ChevronUp className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" /> : <ChevronDown className="h-5 w-5" strokeWidth={2.25} aria-hidden="true" />}
                    </span>
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                  >
                    <div className="overflow-hidden">
                      <div className="faq-card-answer">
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
                className="app-cta app-cta--primary app-cta--icon-end"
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
