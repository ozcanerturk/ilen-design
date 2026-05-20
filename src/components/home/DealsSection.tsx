import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Flame } from '../ui/InlineIcons';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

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
    <section className="home-section home-product-section home-product-section--light home-product-section-reserve">
      <div className="home-section-container">
        <div className="mb-6 md:mb-7">
          <div className="flex items-center gap-2 md:gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#7A2E1D] text-white md:h-9 md:w-9">
              <Flame className="h-3.5 w-3.5 md:h-[17px] md:w-[17px]" />
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A2E1D] md:text-xs md:tracking-[0.22em]">Sınırlı süre</span>
          </div>
          <div className="mt-2 flex flex-row items-center justify-between gap-3 md:mt-3 md:items-end">
            <h2 className="home-section-heading text-stone-950">Öne Çıkan Fırsatlar</h2>
            <Link
              to="/urunler?kategori=indirimli"
              className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[#D4AF37] transition-colors hover:text-[#b8932a] md:text-base"
            >
              Tümünü İncele
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 md:h-5 md:w-5" strokeWidth={2.2} />
            </Link>
          </div>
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

export default React.memo(DealsSection);
