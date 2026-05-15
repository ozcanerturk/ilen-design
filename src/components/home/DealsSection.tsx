import React from 'react';
import { Link } from 'react-router-dom';
import { Percent, ArrowRight } from 'lucide-react';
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
    if (p.isPriceDropped) return true;
    if (p.oldPrice && p.oldPrice > p.price) return true;
    if (!p.discount) return false;
    return getNumericDiscount(p.discount) > 0;
  }).slice(0, 8), [products]);

  if (!isLoading && deals.length === 0) return null;

  return (
    <section className="overflow-hidden border-b-[0.5px] border-stone-200/60 bg-white py-4 transition-colors duration-300 md:py-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="mb-3 flex flex-col items-center justify-between gap-2.5 text-center md:mb-4 md:flex-row md:items-end md:text-left">
          <div className="flex flex-col items-center md:items-start">
            <div className="home-section-eyebrow mb-2 inline-flex h-7 items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-white px-2.5 pr-3 text-[10px] font-bold uppercase leading-none text-[#0A261D] shadow-sm shadow-stone-900/[0.04] md:mb-3 md:h-8 md:gap-2">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A261D] md:h-5 md:w-5" aria-hidden="true">
                <Percent className="h-3 w-3 md:h-3.5 md:w-3.5" />
              </span>
              <span>Özel Fiyatlar</span>
            </div>
            <h2 className="inline-flex text-[24px] font-semibold leading-[1.08] tracking-normal text-stone-950 md:text-[38px]">
              Öne Çıkan Fırsatlar
            </h2>
          </div>
          <Link
            to="/urunler?kategori=indirimli"
            className="hidden items-center gap-1 text-sm font-semibold text-[#c09d2f] transition-colors hover:text-[#0a261d] md:flex"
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

export default React.memo(DealsSection);
