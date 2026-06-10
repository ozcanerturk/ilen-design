import React from 'react';
import { Link } from '@/src/lib/navigation';
import { ArrowRight } from '../ui/InlineIcons';
import type { AddToCart, Product } from '../../types';
import ProductCarousel from '../ProductCarousel';
import { requestProductsScrollTop } from '../../utils/productsScroll';

type ProductDetailSimilarProductsProps = {
  products: Product[];
  currentProductId: string;
  addToCart: AddToCart;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  isLoading?: boolean;
};

export default function ProductDetailSimilarProducts({
  products,
  currentProductId,
  addToCart,
  favorites,
  toggleFavorite,
  isLoading = false,
}: ProductDetailSimilarProductsProps) {
  const visibleProducts = React.useMemo(
    () => products.filter((product) => product.id !== currentProductId).slice(0, 8),
    [currentProductId, products]
  );

  // Yukleme suresince alani REZERVE et: onceki kod bos durumda null donuyor,
  // urunler gelince blok aniden aciliyor ve footer'i asagi itiyordu (kayma/CLS).
  // Yuklenirken baslik + carousel yuksekligi kadar yer ayirip, urunler gelince
  // ayni yuksekligi koruyarak sicrama olmadan icerigi yerlestiririz. Yukleme
  // bittiyse ve gercekten urun yoksa hicbir sey gosterme.
  if (isLoading && visibleProducts.length === 0) {
    return (
      <div className="mt-6 md:mt-8 lg:mt-10" aria-hidden="true">
        <div className="mb-6 md:mb-7">
          <div className="flex flex-row items-end justify-between gap-3">
            <h2 className="home-section-heading text-stone-950">İlginizi Çekebilecek Ürünler</h2>
          </div>
        </div>
        <div className="h-[266px] w-full md:h-[460px]" />
      </div>
    );
  }

  if (visibleProducts.length === 0) return null;

  return (
    <div className="mt-6 md:mt-8 lg:mt-10">
      <div className="mb-6 md:mb-7">
        <div className="flex flex-row items-end justify-between gap-3">
          <h2 className="home-section-heading text-stone-950">İlginizi Çekebilecek Ürünler</h2>
          <Link
            to="/urunler"
            scroll={false}
            onClick={() => requestProductsScrollTop('/urunler')}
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
