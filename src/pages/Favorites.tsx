import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import type { AddToCart, Product } from '../types';
import ProductCard from '../components/ProductCard';
import { fetchActiveProductsByIds } from '../services/productQueries';
import Seo from '../components/Seo';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';

interface FavoritesProps {
  addToCart: AddToCart;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

export default function FavoritesPage({ addToCart, favorites, toggleFavorite }: FavoritesProps) {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    if (favorites.length === 0) {
      setProducts([]);
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    const cancelFetch = runAfterPageSettled(() => {
      fetchActiveProductsByIds(favorites)
        .then((items) => {
          if (isMounted) setProducts(items);
        })
        .catch((err) => {
          console.error('Favori ürünler çekilirken hata:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    });

    return () => {
      isMounted = false;
      cancelFetch();
    };
  }, [favorites]);

  const favoriteIds = React.useMemo(() => new Set(favorites), [favorites]);

  return (
    <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] min-h-screen bg-stone-50 transition-colors duration-300 pb-12 md:pb-24">
      <Seo title="Favorilerim | ilen Design" robots="noindex,nofollow,noarchive" />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 xl:px-0 pt-6 pb-6 md:pb-10">
        <div className="flex flex-col mb-10 w-full text-center items-center">
          <span
            className="mb-3 block font-sans text-[10px] font-normal uppercase tracking-[0.24em] text-[#D4AF37] md:text-xs"
          >
            Beğendiğiniz Tasarımlar
          </span>
          <h1
            className="mb-4 font-sans text-3xl font-normal tracking-tight text-stone-950 md:mb-6 md:text-5xl"
          >
            Favorilerim
          </h1>
          <div className="h-px w-24 bg-[#D4AF37] mb-8"></div>
        </div>

        {isLoading ? (
          <div
            className="flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-stone-100 shadow-sm px-6 text-center"
          >
            <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mb-6">
              <Heart className="w-10 h-10 text-stone-200" />
            </div>
            <h2 className="mb-4 font-sans text-2xl font-normal text-stone-950">Favoriler yükleniyor</h2>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 gap-y-10">
            {products.map((product) => (
              <div key={product.id}>
                <ProductCard
                  product={product}
                  addToCart={addToCart}
                  isFavorite={favoriteIds.has(product.id)}
                  toggleFavorite={toggleFavorite}
                />
              </div>
            ))}
          </div>
        ) : (
          <div
            className="flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-stone-100 shadow-sm px-6 text-center"
          >
            <div className="w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mb-6">
              <Heart className="w-10 h-10 text-stone-200" />
            </div>
            <h2 className="mb-4 font-sans text-2xl font-normal text-stone-950">Henüz favori ürününüz yok</h2>
            <p className="text-stone-500 mb-8 max-w-sm">
              Beğendiğiniz ürünleri daha sonra kolayca bulmak için kalp ikonuna tıklayarak favorilerinize ekleyebilirsiniz.
            </p>
            <Link
              to="/urunler"
              className="inline-flex items-center gap-2 px-8 py-4 bg-[#0a261d] text-white rounded-full font-bold hover:bg-[#D4AF37] hover:text-stone-900 transition-all duration-300 shadow-xl"
            >
              Ürünleri Keşfet <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
