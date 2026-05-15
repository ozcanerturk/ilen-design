import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

interface NewArrivalsSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
}

const NewArrivalsSection: React.FC<NewArrivalsSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite }) => {
  const newArrivals = React.useMemo(() => products.filter(p => p.isNewArrival).slice(0, 8), [products]);

  if (!isLoading && newArrivals.length === 0) return null;

  return (
    <section className="home-section home-product-section home-product-section--light">
      <div className="home-section-container">
        <div className="home-section-header home-product-header">
          <div className="home-section-title-stack">
            <h2 className="home-section-heading text-stone-900">Yeni Gelenler</h2>
            <p className="home-product-section-copy">
              Koleksiyona yeni katılan tasarımlar
            </p>
          </div>
          <Link
            to="/urunler"
            className="home-section-link home-product-link !hidden md:!inline-flex"
          >
            Tüm Ürünler <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <ProductCarousel
          products={newArrivals}
          addToCart={addToCart}
          favorites={favorites}
          toggleFavorite={toggleFavorite}
          seeAllLink="/urunler"
          seeAllLabel="Tüm Ürünleri Gör"
          keyPrefix="new"
        />
      </div>
    </section>
  );
};

export default React.memo(NewArrivalsSection);
