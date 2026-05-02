import React from 'react';
import { Link } from 'react-router-dom';

const ExploreBannerSection: React.FC = () => {
  return (
    <section className="bg-stone-50 dark:bg-stone-800 pt-6 pb-5 sm:pt-7 sm:pb-6 md:pt-8 md:pb-6 border-t border-stone-200 dark:border-stone-700 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <h2 className="font-sans font-extrabold text-[22px] leading-tight sm:text-2xl md:text-[30px] lg:text-[32px] text-stone-900 dark:text-stone-100 mb-2">
            Ahşabın En Doğal Haliyle Tanışın
          </h2>
          <div className="h-px w-20 sm:w-24 bg-[#D4AF37] mx-auto mb-3 sm:mb-4"></div>
          <p className="text-stone-500 dark:text-stone-300 max-w-2xl mx-auto mb-4 sm:mb-5 text-sm sm:text-[15px] md:text-base leading-relaxed">
            Saksılardan bahçe çitlerine kadar yaşam alanlarınıza değer katan, %100 el işçiliğiyle hazırladığımız tüm tasarımlarımızı keşfedin.
          </p>
          <Link
            to="/urunler"
            className="inline-flex h-11 sm:h-12 items-center justify-center px-5 sm:px-6 text-xs sm:text-sm font-semibold tracking-wider uppercase rounded-full text-white bg-[#0a261d] hover:bg-[#D4AF37] hover:text-stone-900 shadow-xl transition-all duration-300"
          >
            Tüm Ürünleri İncele
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ExploreBannerSection;
