import React from 'react';
import { Link } from '@/src/lib/navigation';
import { ArrowRight, Star } from '../ui/InlineIcons';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';
import { requestProductsScrollTop } from '../../utils/productsScroll';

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
    <section className="home-section home-product-section home-product-showcase-section home-product-section--muted home-light-section--light">
      <div className="home-section-container">
        <div className="home-product-section-header">
          <div className="flex items-center gap-2 md:gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0A3622] text-white md:h-9 md:w-9">
              <Star className="h-3 w-3 md:h-[17px] md:w-[17px]" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#0A3622] md:text-xs md:tracking-[0.22em]">Popüler</span>
          </div>
          <div className="home-product-section-title-row">
            <h2 className="home-section-heading home-section-heading--serif home-product-section-heading text-stone-950">
              <span className="md:hidden">Çok Satanlar</span>
              <span className="hidden md:inline">En Çok Satanlar</span>
            </h2>
            <Link
              to="/urunler"
              scroll={false}
              onClick={() => requestProductsScrollTop('/urunler')}
              className="home-product-section-see-all group"
            >
              Tümünü İncele
              <ArrowRight strokeWidth={2.2} />
            </Link>
          </div>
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
