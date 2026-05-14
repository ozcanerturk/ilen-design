import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame } from 'lucide-react';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

interface BestSellersSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
}

const BestSellersSection: React.FC<BestSellersSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite }) => {
  const bestSellers = React.useMemo(() => products.filter(p => p.isBestSeller).slice(0, 8), [products]);

  if (!isLoading && bestSellers.length === 0) return null;

  return (
    <section className="py-5 md:py-6 bg-stone-100 border-b-[0.5px] border-stone-200/60 overflow-hidden transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-3 md:mb-4 text-center md:text-left gap-3 md:gap-0">
          <div className="flex flex-col items-center md:items-start">
            <div className="home-section-eyebrow inline-flex h-9 items-center gap-2 rounded-full border-2 border-[#FDE68A] bg-white px-3.5 text-[13px] font-bold uppercase text-[#C2410C] shadow-sm mb-2">
              <Flame className="h-4 w-4 text-[#C2410C]" />
              Popüler
            </div>
            <h2 className="home-section-heading text-stone-900">En Çok Satanlar</h2>
          </div>
          <Link
            to="/urunler"
            className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] hover:text-[#0a261d] transition-colors"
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

export default React.memo(BestSellersSection);
