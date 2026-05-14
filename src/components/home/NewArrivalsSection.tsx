import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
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
    <section className="py-5 md:py-6 bg-white border-b-[0.5px] border-stone-200/60 overflow-hidden transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-3 md:mb-4 text-center md:text-left gap-3 md:gap-0">
          <div className="flex flex-col items-center md:items-start">
            <div className="home-section-eyebrow inline-flex h-9 items-center gap-2 rounded-full border border-stone-200 bg-white px-3.5 text-[13px] font-bold uppercase text-[#111827] shadow-[0_2px_9px_rgba(28,25,23,0.16)] mb-2">
              <Sparkles className="h-4 w-4 text-[#D4AF37]" />
              Yeni
            </div>
            <h2 className="home-section-heading text-stone-900">Yeni Gelenler</h2>
          </div>
          <Link
            to="/urunler"
            className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] hover:text-[#0a261d] transition-colors"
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
