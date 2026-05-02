import React from 'react';
import { Link } from 'react-router-dom';
import { Percent, ArrowRight } from 'lucide-react';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

interface DealsSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
  eagerImagesCount?: number;
}

const DealsSection: React.FC<DealsSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite, eagerImagesCount = 4 }) => {
  const deals = React.useMemo(() => products.filter(p => {
    if (p.isPriceDropped) return true;
    if (!p.discount) return false;
    const discountVal = parseInt(p.discount.replace(/[^0-9]/g, ''));
    return discountVal > 0;
  }).slice(0, 8), [products]);

  if (!isLoading && deals.length === 0) return null;

  return (
    <section className="pt-6 pb-4 md:pt-8 md:pb-6 bg-stone-100 dark:bg-stone-800/50 overflow-hidden transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-4 md:mb-6 text-center md:text-left gap-3 md:gap-0">
          <div className="flex flex-col items-center md:items-start">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-gradient-to-r from-[#D4AF37] to-[#F1C40F] text-[#0a261d] rounded-full text-xs font-extrabold uppercase tracking-widest mb-3 shadow-lg shadow-[#D4AF37]/40 border border-[#D4AF37] relative">
              <Percent className="w-4 h-4 animate-pulse text-[#0a261d]" /> <span>En Büyük İndirimler</span>
            </div>
            <h2 className="font-sans font-extrabold tracking-tight text-2xl md:text-4xl text-stone-900 dark:text-stone-100 leading-tight">Ayın Fırsatları</h2>
          </div>
          <Link
            to="/urunler?kategori=indirimli"
            className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] dark:text-[#D4AF37] hover:text-[#0a261d] dark:hover:text-white transition-colors"
          >
            Tümünü Gör <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <ProductCarousel
          products={deals}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          seeAllLink="/urunler?kategori=indirimli"
          seeAllLabel="Tüm Fırsatları Gör"
          eagerImagesCount={eagerImagesCount}
          keyPrefix="deal"
        />
      </div>
    </section>
  );
};

export default DealsSection;
