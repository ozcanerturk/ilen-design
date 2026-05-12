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
    <div className="mt-16 pt-12 border-t border-stone-200">
      <div className="flex flex-col md:flex-row items-center justify-between mb-6">
        <div className="flex flex-col items-center md:items-start text-center md:text-left mb-6 md:mb-0">
          <span className="text-[#c09d2f] font-sans font-bold uppercase tracking-[0.2em] text-xs mb-2 block">
            Benzer Tasarımlar
          </span>
          <h3 className="font-serif text-2xl md:text-4xl text-stone-900">İlginizi Çekebilecek Ürünler</h3>
        </div>

        <div className="flex gap-3">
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
        className="flex gap-4 overflow-x-auto pb-2 pt-1 snap-x snap-mandatory px-1 touch-pan-x [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {visibleProducts.map((similarProduct, idx) => (
          <div
            key={similarProduct.id}
            className="flex-shrink-0 w-40 sm:w-52 md:w-64 flex flex-col snap-start"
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
