import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from '../ui/InlineIcons';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

interface NewArrivalsSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
}

const NewArrivalsSection: React.FC<NewArrivalsSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite }) => {
  const newArrivals = React.useMemo(() => products.filter(p => p.isNewArrival).slice(0, 8), [products]);

  if (!isLoading && newArrivals.length === 0) return null;

  return (
    <section className="home-section home-product-section home-product-section--light home-product-section-reserve">
      <div className="home-section-container">
        <div className="mb-6 md:mb-7">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#8A5A2B] text-white">
              <Sparkles size={17} />
            </span>
            <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#8A5A2B]">Yeni</span>
          </div>
          <div className="mt-2 flex flex-row items-center justify-between gap-3 md:mt-3 md:items-end">
            <h2 className="home-section-heading text-stone-950">Yeni Gelenler</h2>
            <Link
              to="/urunler"
              className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[#D4AF37] transition-colors hover:text-[#b8932a] md:text-base"
            >
              Tümünü İncele
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 md:h-5 md:w-5" strokeWidth={2.2} />
            </Link>
          </div>
        </div>

        <ProductCarousel
          products={newArrivals}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          seeAllLink="/urunler"
          seeAllLabel="Tüm Ürünleri Gör"
          keyPrefix="new"
        />
      </div>
    </section>
  );
};

export default React.memo(NewArrivalsSection);
