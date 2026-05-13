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
    <section className="min-h-[438px] overflow-hidden bg-white border-b-[0.5px] border-stone-200/60 py-5 transition-colors duration-300 sm:min-h-[534px] md:min-h-[638px] md:py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="mb-3 flex flex-col items-center justify-between gap-3 text-center md:mb-4 md:flex-row md:items-end md:text-left">
          <div className="flex flex-col items-center md:items-start">
            <div className="home-section-eyebrow mb-3 inline-flex h-8 items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-white px-2.5 pr-3 text-[10px] uppercase text-[#0A261D] shadow-sm shadow-stone-900/[0.04]">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#D4AF37] text-[#0A261D]" aria-hidden="true">
                <Percent className="h-3.5 w-3.5" />
              </span>
              <span>Özel Fiyatlar</span>
            </div>
            <h2 className="inline-flex text-[26px] font-semibold leading-none tracking-normal text-stone-950 md:text-[38px]">
              Öne Çıkan Fırsatlar
            </h2>
          </div>
          <Link
            to="/urunler?kategori=indirimli"
            className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] hover:text-[#0a261d] transition-colors"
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
