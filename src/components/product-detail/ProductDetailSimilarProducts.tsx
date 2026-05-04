import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Product } from '../../types';
import ProductCard from '../ProductCard';

type ProductDetailSimilarProductsProps = {
  products: Product[];
  currentProductId: string;
  addToCart: (product: Product) => void;
  favorites: string[];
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
    () => products.filter((product) => product.id !== currentProductId).slice(0, 6),
    [currentProductId, products]
  );

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;

    const { scrollLeft, clientWidth } = carouselRef.current;
    const scrollAmount = clientWidth * 0.8;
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
        className="flex gap-6 overflow-x-auto pb-8 snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] scroll-smooth"
      >
        {visibleProducts.map((similarProduct) => (
          <div
            key={similarProduct.id}
            className="flex-none w-64 md:w-72 snap-start"
          >
            <ProductCard
              product={similarProduct}
              addToCart={addToCart}
              isFavorite={favorites.includes(similarProduct.id)}
              toggleFavorite={toggleFavorite}
              deferImages
            />
          </div>
        ))}
      </div>
    </div>
  );
}
