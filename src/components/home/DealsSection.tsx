import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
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
    <section className="home-section home-product-section home-product-section--light">
      <div className="home-section-container">
        <div className="home-section-header home-product-header">
          <div className="home-section-title-stack">
            <h2 className="home-section-heading text-stone-900">Öne Çıkan Fırsatlar</h2>
            <p className="home-product-section-copy">
              Seçili tasarımlarda avantajlı fiyatlar
            </p>
          </div>
          <Link
            to="/urunler?kategori=indirimli"
            className="home-section-link home-product-link !hidden md:!inline-flex"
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
