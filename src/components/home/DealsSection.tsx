import React from 'react';
import { Link } from '@/src/lib/navigation';
import { ArrowRight, Flame } from '../ui/InlineIcons';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';
import { requestProductsScrollTop } from '../../utils/productsScroll';

interface DealsSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  eagerImagesCount?: number;
}

const NON_DIGIT_REGEX = /[^0-9]/g;

const getNumericDiscount = (discount: string | undefined): number => {
  if (!discount) return 0;
  return parseInt(discount.replace(NON_DIGIT_REGEX, ''), 10);
};

const DealsSection: React.FC<DealsSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite, eagerImagesCount = 4 }) => {
  const deals = React.useMemo(() => products.filter(p => {
    if (typeof p.isFeaturedDeal === 'boolean') return p.isFeaturedDeal;
    if (p.isPriceDropped) return true;
    if (p.oldPrice && p.oldPrice > p.price) return true;
    if (!p.discount) return false;
    return getNumericDiscount(p.discount) > 0;
  }).slice(0, 8), [products]);

  if (!isLoading && deals.length === 0) return null;

  return (
    <section className="home-section home-product-section home-product-showcase-section home-product-section--light home-light-section--muted">
      <div className="home-section-container">
        <div className="home-product-section-header">
          <div className="flex items-center gap-2 md:gap-3">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7A2E1D] text-white md:h-9 md:w-9">
              <Flame className="h-3 w-3 md:h-[17px] md:w-[17px]" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A2E1D] md:text-xs md:tracking-[0.22em]">Sınırlı süre</span>
          </div>
          <div className="home-product-section-title-row">
            <h2 className="home-section-heading home-section-heading--serif home-product-section-heading text-stone-950">
              <span className="md:hidden">Kampanyalar</span>
              <span className="hidden md:inline">Öne Çıkan Fırsatlar</span>
            </h2>
            <Link
              to="/urunler/indirimli"
              scroll={false}
              onClick={() => requestProductsScrollTop('/urunler/indirimli')}
              className="home-product-section-see-all group"
            >
              Tümünü İncele
              <ArrowRight strokeWidth={2.2} />
            </Link>
          </div>
        </div>

        <ProductCarousel
          products={deals}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          seeAllLink="/urunler/indirimli"
          seeAllLabel="Tüm Fırsatları Gör"
          eagerImagesCount={eagerImagesCount}
          keyPrefix="deal"
        />
      </div>
    </section>
  );
};

export default React.memo(DealsSection);
