import React, { useState, useEffect } from 'react';
import { Plus, Minus } from 'lucide-react';
import { collection, getDocs } from 'firebase/firestore/lite';
import { dbLite } from '../../services/firebaseDbLite';
import { ensureAppCheck } from '../../services/firebaseAppCheck';
import { useResponsiveLimit } from '../../utils/useResponsiveLimit';

const FaqsSection: React.FC = () => {
  const [faqs, setFaqs] = useState<{ id: string, question: string, answer: string, order: number }[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [showAllFaqs, setShowAllFaqs] = useState(false);
  const visibleLimit = useResponsiveLimit(2, 4);

  useEffect(() => {
    let isMounted = true;
    ensureAppCheck().then(() => getDocs(collection(dbLite, 'faqs')))
      .then((snapshot) => {
        if (!isMounted) return;
        const items: { id: string, question: string, answer: string, order: number }[] = [];
        snapshot.forEach(doc => {
          items.push({ id: doc.id, ...doc.data() } as any);
        });
        items.sort((a, b) => a.order - b.order);
        setFaqs(items);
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
    <section className="pt-6 pb-5 md:pt-8 md:pb-8 bg-white dark:bg-stone-900 border-t border-stone-100 dark:border-stone-800 transition-colors duration-300">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-5 md:mb-7">
          <h2 className="font-sans font-extrabold tracking-tight text-2xl md:text-4xl text-stone-900 dark:text-stone-100 mb-3 drop-shadow-sm">Sıkça Sorulan Sorular</h2>
          <div className="h-px w-24 bg-[#D4AF37] mx-auto mb-3"></div>
          <p className="text-stone-500 dark:text-stone-400 font-sans md:text-lg">
            Aklınıza takılan soruların yanıtlarını sizin için derledik.
          </p>
        </div>

        <div className="space-y-3 md:space-y-4">
          {(showAllFaqs ? faqs : faqs.slice(0, visibleLimit)).map((faq, index) => (
            <div
              key={faq.id}
              className={`border border-stone-200 dark:border-stone-700 rounded-xl md:rounded-2xl overflow-hidden transition-all duration-300 ${openFaq === index ? 'bg-stone-50 dark:bg-stone-800 shadow-md border-[#D4AF37]/50 dark:border-[#D4AF37]/50' : 'bg-white dark:bg-stone-800/50 hover:border-stone-300 dark:hover:border-stone-600'}`}
            >
              <button
                onClick={() => setOpenFaq(openFaq === index ? null : index)}
                className="w-full px-4 md:px-6 py-4 md:py-6 flex items-center justify-between focus:outline-none"
              >
                <span className={`font-sans text-left font-semibold text-sm md:text-lg transition-colors ${openFaq === index ? 'text-[#0a261d] dark:text-[#D4AF37]' : 'text-stone-800 dark:text-stone-200'}`}>
                  {faq.question}
                </span>
                <div className={`flex-shrink-0 flex items-center justify-center w-6 h-6 md:w-8 md:h-8 rounded-full border transition-colors ${openFaq === index ? 'bg-[#0a261d] text-white border-[#0a261d] dark:bg-[#D4AF37] dark:text-[#0a261d] dark:border-[#D4AF37]' : 'bg-white dark:bg-stone-800 text-stone-400 border-stone-200 dark:border-stone-700'}`}>
                  {openFaq === index ? <Minus className="w-3 h-3 md:w-4 md:h-4" /> : <Plus className="w-3 h-3 md:w-4 md:h-4" />}
                </div>
              </button>
              <div 
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${openFaq === index ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
              >
                <div className="overflow-hidden">
                  <div className="px-4 md:px-6 pb-4 md:pb-6 text-sm md:text-base text-stone-600 dark:text-stone-400 leading-relaxed font-sans border-t border-stone-200/60 dark:border-stone-700/60 pt-3 md:pt-4">
                    {faq.answer}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {faqs.length > visibleLimit && (
          <div className="mt-5 md:mt-7 text-center">
            <button
              onClick={() => setShowAllFaqs(!showAllFaqs)}
              className="inline-flex items-center justify-center px-6 md:px-8 py-2 md:py-3 text-xs md:text-sm font-semibold tracking-wider uppercase rounded-full text-[#0a261d] dark:text-[#D4AF37] bg-white dark:bg-stone-800 border border-[#0a261d] dark:border-[#D4AF37] hover:bg-[#0a261d] hover:text-white dark:hover:bg-[#D4AF37] dark:hover:text-[#0a261d] transition-all duration-300 shadow-sm"
            >
              {showAllFaqs ? 'Daha Az Göster' : 'Tüm Soruları Gör'}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default FaqsSection;
