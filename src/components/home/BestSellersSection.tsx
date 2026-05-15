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
    <section className="overflow-hidden border-b-[0.5px] border-stone-200/60 bg-stone-100 py-4 transition-colors duration-300 md:py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="mb-3 flex flex-col items-center justify-between gap-2.5 text-center md:mb-4 md:flex-row md:items-end md:gap-0 md:text-left">
          <div className="flex flex-col items-center md:items-start">
            <div className="home-section-eyebrow mb-2 inline-flex h-7 items-center gap-1.5 rounded-full border border-[#FDE68A] bg-white px-2.5 text-[10px] font-bold uppercase leading-none text-[#C2410C] shadow-sm md:h-9 md:gap-2 md:border-2 md:px-3.5 md:text-[13px]">
              <Flame className="h-3.5 w-3.5 text-[#C2410C] md:h-4 md:w-4" />
              Popüler
            </div>
            <h2 className="home-section-heading text-stone-900">En Çok Satanlar</h2>
          </div>
          <Link
            to="/urunler"
            className="hidden items-center gap-1 text-sm font-semibold text-[#c09d2f] transition-colors hover:text-[#0a261d] md:flex"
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
