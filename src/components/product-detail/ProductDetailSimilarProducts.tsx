import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from '../ui/InlineIcons';
import type { AddToCart, Product } from '../../types';
import ProductCarousel from '../ProductCarousel';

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
  const visibleProducts = React.useMemo(
    () => products.filter((product) => product.id !== currentProductId).slice(0, 8),
    [currentProductId, products]
  );

  if (visibleProducts.length === 0) return null;

  return (
    <div className="mt-5 border-t border-stone-200 pt-7 md:mt-6 md:pt-8 lg:mt-6 lg:pt-8">
      <div className="mb-6 md:mb-7">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A3622] text-white">
            <Sparkles size={17} />
          </span>
          <span className="text-xs font-bold uppercase tracking-[0.22em] text-[#0A3622]">Benzer Tasarımlar</span>
        </div>
        <div className="mt-2 flex flex-row items-center justify-between gap-3 md:mt-3 md:items-end">
          <h2 className="home-section-heading text-stone-950">İlginizi Çekebilecek Ürünler</h2>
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
        products={visibleProducts}
        addToCart={addToCart}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        seeAllLink="/urunler"
        seeAllLabel="Tüm Ürünleri Gör"
        keyPrefix="similar"
      />
    </div>
  );
}
