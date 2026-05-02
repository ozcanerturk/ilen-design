import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award } from 'lucide-react';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

interface BestSellersSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const BestSellersSection: React.FC<BestSellersSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite }) => {
  const bestSellers = React.useMemo(() => products.filter(p => p.isBestSeller).slice(0, 8), [products]);

  if (!isLoading && bestSellers.length === 0) return null;

  return (
    <section className="pt-6 pb-4 md:pt-8 md:pb-6 bg-white dark:bg-stone-900 overflow-hidden transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-4 md:mb-6 text-center md:text-left gap-3 md:gap-0">
          <div className="flex flex-col items-center md:items-start">
            <div className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#FFF8E1] px-2.5 text-[10px] font-black uppercase tracking-[0.08em] text-[#0A261D] shadow-sm dark:bg-[#D4AF37]/12 dark:text-[#D4AF37] mb-2">
              <Award className="h-3.5 w-3.5 text-[#D4AF37]" />
              Popüler
            </div>
            <h2 className="font-sans font-extrabold tracking-tight text-2xl md:text-4xl text-stone-900 dark:text-stone-100 leading-tight">En Çok Satanlar</h2>
          </div>
          <Link
            to="/urunler"
            className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] dark:text-[#D4AF37] hover:text-[#0a261d] dark:hover:text-white transition-colors"
          >
            Tüm Ürünler <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <ProductCarousel
          products={bestSellers}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          seeAllLink="/urunler"
          seeAllLabel="Tüm Ürünleri Gör"
          keyPrefix="best"
        />
      </div>
    </section>
  );
};

export default BestSellersSection;
