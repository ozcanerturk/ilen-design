import React, { useState, useEffect } from 'react';
import { ArrowRight, ChevronDown, ChevronUp } from '../ui/InlineIcons';
import { Link } from '@/src/lib/navigation';
import {
  fetchPublicFaqs,
  readCachedPublicFaqs,
  type PublicFaq,
} from '../../services/publicContentQueries';
import { FALLBACK_PUBLIC_FAQS } from '../../data/publicContentFallbacks';

// Gorunur soru limiti BREAKPOINT'e gore CSS ile uygulanir (mobil 3, md+ 4).
// Onceden useResponsiveLimit (matchMedia + state) ile JS'te slice ediliyordu;
// bolum artik SSR edildigi icin server(4) != client(mobilde 3) ilk render'i
// hydration mismatch yaratirdi. CSS sinifi deterministik: DOM hep ilk 4 soruyu
// icerir, 4.su mobilde display:none.
const MAX_VISIBLE_FAQS = 4;

const faqVisibilityClass = (index: number): string => (index < 3 ? '' : ' hidden md:block');

type FaqsSectionProps = {
  // SSR seed (Next page'den build-time snapshot). Verilirse ilk render server ve
  // client'ta AYNI listeyle baslar (hydration mismatch yok); mount sonrasi
  // fetchPublicFaqs tazeler. Verilmezse (legacy akis) localStorage cache ->
  // fallback sirasi korunur.
  initialFaqs?: PublicFaq[] | null;
};

const FaqsSection: React.FC<FaqsSectionProps> = ({ initialFaqs }) => {
  const seededFaqs = React.useMemo(() => {
    if (initialFaqs && initialFaqs.length > 0) return initialFaqs;
    const items = typeof window === 'undefined' ? null : readCachedPublicFaqs();
    return items && items.length > 0 ? items : null;
  }, [initialFaqs]);
  const [faqs, setFaqs] = useState<PublicFaq[]>(() => seededFaqs ?? FALLBACK_PUBLIC_FAQS);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  useEffect(() => {
    let isMounted = true;

    fetchPublicFaqs()
      .then((items) => {
        if (isMounted) setFaqs(items.length > 0 ? items : FALLBACK_PUBLIC_FAQS);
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
    <section className="home-section home-faq-section-reserve home-product-section home-product-section--light home-faq-home-section">
      <div className="home-section-container">
        <div className="home-section-intro home-info-section-header">
          <span className="home-section-kicker">
            Yardım
          </span>
          <h2 className="home-section-heading home-section-heading--serif text-stone-900">
            Sıkça Sorulan Sorular
          </h2>
          <div className="home-section-intro-divider" />
        </div>

        <div className="mx-auto max-w-4xl">
          <div className="faq-list space-y-3 md:space-y-4 lg:space-y-5">
            {faqs.slice(0, MAX_VISIBLE_FAQS).map((faq, index) => {
              const isOpen = openFaq === index;

              return (
                <div
                  key={faq.id}
                  className={`faq-card ${isOpen ? 'faq-card--open' : ''}${faqVisibilityClass(index)}`}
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
                  {isOpen && (
                    <div className="faq-card-answer">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {faqs.length > 3 && (
            <div className="home-section-action-row">
              <Link
                to="/sikca-sorulan-sorular"
                className="faq-see-all-cta app-cta app-cta--primary app-cta--icon-end"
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
