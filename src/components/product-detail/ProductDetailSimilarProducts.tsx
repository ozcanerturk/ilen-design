import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { AddToCart, Product } from '../../types';
import ProductCard from '../ProductCard';

type ProductDetailSimilarProductsProps = {
  products: Product[];
  currentProductId: string;
  addToCart: AddToCart;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
};

export default function ProductDetailSimilarProducts({
  products,
  currentProductId,
  addToCart,
  favorites,
  toggleFavorite,
}: ProductDetailSimilarProductsProps) {
  const carouselRef = React.useRef<HTMLDivElement>(null);
  const visibleProducts = React.useMemo(
    () => products.filter((product) => product.id !== currentProductId).slice(0, 8),
    [currentProductId, products]
  );

  if (visibleProducts.length === 0) return null;

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;

    const { scrollLeft } = carouselRef.current;
    const scrollAmount = 560;
    carouselRef.current.scrollTo({
      left: direction === 'left' ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
      behavior: 'smooth',
    });
  };

  return (
    <div className="mt-10 border-t border-stone-200 pt-8 md:mt-16 md:pt-12">
      <div className="mb-5 flex flex-col items-center justify-between md:mb-6 md:flex-row">
        <div className="mb-4 flex flex-col items-center text-center md:mb-0 md:items-start md:text-left">
          <span className="mb-2 block font-sans text-[11px] font-bold uppercase tracking-[0.18em] text-[#c09d2f] md:text-xs md:tracking-[0.2em]">
            Benzer Tasarımlar
          </span>
          <h3 className="font-serif text-[25px] leading-tight text-stone-900 md:text-4xl">İlginizi Çekebilecek Ürünler</h3>
        </div>

        <div className="hidden gap-3 md:flex">
          <button
            onClick={() => scrollCarousel('left')}
            className="w-12 h-12 rounded-full border border-stone-200 bg-white flex items-center justify-center text-stone-600 hover:bg-[#0a261d] hover:text-[#D4AF37] transition-colors shadow-sm"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={() => scrollCarousel('right')}
            className="w-12 h-12 rounded-full border border-stone-200 bg-white flex items-center justify-center text-stone-600 hover:bg-[#0a261d] hover:text-[#D4AF37] transition-colors shadow-sm"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </div>
      </div>

      <div
        ref={carouselRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 pt-1 touch-pan-x md:gap-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {visibleProducts.map((similarProduct, idx) => (
          <div
            key={similarProduct.id}
            className="flex w-40 flex-shrink-0 snap-start flex-col sm:w-52 md:w-64"
          >
            <ProductCard
              product={similarProduct}
              addToCart={addToCart}
              isFavorite={favorites.has(similarProduct.id)}
              toggleFavorite={toggleFavorite}
              deferImages={idx >= 3}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

