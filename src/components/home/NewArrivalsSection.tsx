import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import ProductCarousel from '../ProductCarousel';
import { Product } from '../../types';

interface NewArrivalsSectionProps {
  products: Product[];
  isLoading?: boolean;
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const NewArrivalsSection: React.FC<NewArrivalsSectionProps> = ({ products, isLoading = false, addToCart, favorites, toggleFavorite }) => {
  const newArrivals = React.useMemo(() => products.filter(p => p.isNewArrival).slice(0, 8), [products]);

  if (!isLoading && newArrivals.length === 0) return null;

  return (
    <section className="pt-6 pb-4 md:pt-8 md:pb-6 bg-stone-50 dark:bg-stone-900/50 overflow-hidden transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end mb-4 md:mb-6 text-center md:text-left gap-3 md:gap-0">
          <div className="flex flex-col items-center md:items-start">
            <div className="inline-flex h-7 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 text-[10px] font-black uppercase tracking-[0.08em] text-[#0A261D] shadow-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 mb-2">
              <Sparkles className="h-3.5 w-3.5 text-[#D4AF37]" />
              Yeni
            </div>
            <h2 className="font-sans font-extrabold tracking-tight text-2xl md:text-4xl text-stone-900 dark:text-stone-100 leading-tight">Yeni Gelenler</h2>
          </div>
          <Link
            to="/urunler"
            className="flex items-center gap-1 text-sm font-semibold text-[#c09d2f] dark:text-[#D4AF37] hover:text-[#0a261d] dark:hover:text-white transition-colors"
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

export default NewArrivalsSection;
