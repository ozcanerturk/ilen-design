import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from 'lucide-react';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';
import { fetchActiveProductsByIds } from '../services/productQueries';
import Seo from '../components/Seo';
import { useShopInteractionsState, useShopInteractionsApi } from '../contexts/ShopInteractionsContext';

const getUniqueFavoriteIds = (favorites: Set<string>) =>
  Array.from(favorites);

export default function FavoritesPage() {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const [products, setProducts] = React.useState<Product[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const productsByIdRef = React.useRef(new Map<string, Product>());
  const unavailableFavoriteIdsRef = React.useRef(new Set<string>());
  const fetchRequestRef = React.useRef(0);

  React.useEffect(() => {
    const favoriteIds = getUniqueFavoriteIds(favorites);
    const favoriteIdSet = favorites;
    const requestId = fetchRequestRef.current + 1;
    fetchRequestRef.current = requestId;

    productsByIdRef.current.forEach((_, id) => {
      if (!favoriteIdSet.has(id)) {
        productsByIdRef.current.delete(id);
      }
    });
    unavailableFavoriteIdsRef.current.forEach((id) => {
      if (!favoriteIdSet.has(id)) {
        unavailableFavoriteIdsRef.current.delete(id);
      }
    });

    if (favoriteIds.length === 0) {
      productsByIdRef.current.clear();
      unavailableFavoriteIdsRef.current.clear();
      setProducts([]);
      setIsLoading(false);
      return;
    }

    setProducts(
      favoriteIds
        .map((id) => productsByIdRef.current.get(id))
        .filter((product): product is Product => product !== undefined)
    );

    const missingIds = favoriteIds.filter(
      (id) => !productsByIdRef.current.has(id) && !unavailableFavoriteIdsRef.current.has(id)
    );

    if (missingIds.length === 0) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    fetchActiveProductsByIds(missingIds)
      .then((items) => {
        if (!isMounted || fetchRequestRef.current !== requestId) return;

        const fetchedIds = new Set(items.map((item) => item.id));
        items.forEach((item) => {
          productsByIdRef.current.set(item.id, item);
        });
        missingIds.forEach((id) => {
          if (!fetchedIds.has(id)) {
            unavailableFavoriteIdsRef.current.add(id);
          }
        });

        setProducts(
          favoriteIds
            .map((id) => productsByIdRef.current.get(id))
            .filter((product): product is Product => product !== undefined)
        );
      })
      .catch((err) => {
          console.error('Favori ürünler çekilirken hata:', err);
      })
      .finally(() => {
        if (isMounted && fetchRequestRef.current === requestId) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [favorites]);

  return (
    <div className="favorites-page-surface pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)] min-h-screen bg-stone-50 transition-colors duration-300 pb-12 md:pb-24">
      <Seo title="Favorilerim | ilen Design" robots="noindex,nofollow,noarchive" />
      <main className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0 pb-6 md:pb-10">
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
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>

        {isLoading && products.length === 0 ? (
          <div
            className="favorites-state-card flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-stone-100 shadow-sm px-6 text-center"
          >
            <div className="favorites-heart-orb w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mb-6">
              <Heart className="favorites-heart-icon w-10 h-10 text-stone-200" />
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
                  isFavorite={favorites.has(product.id)}
                  toggleFavorite={toggleFavorite}
                />
              </div>
            ))}
          </div>
        ) : (
          <div
            className="favorites-state-card flex flex-col items-center justify-center py-20 bg-white rounded-[3rem] border border-stone-100 shadow-sm px-6 text-center"
          >
            <div className="favorites-heart-orb w-20 h-20 bg-stone-50 rounded-full flex items-center justify-center mb-6">
              <Heart className="favorites-heart-icon w-10 h-10 text-stone-200" />
            </div>
            <h2 className="mb-4 font-sans text-2xl font-normal text-stone-950">Henüz favori ürününüz yok</h2>
            <p className="text-stone-500 mb-8 max-w-sm">
              Beğendiğiniz ürünleri daha sonra kolayca bulmak için kalp ikonuna tıklayarak favorilerinize ekleyebilirsiniz.
            </p>
            <Link
              to="/urunler"
              className="app-cta app-cta--primary app-cta--icon-end"
            >
              Ürünleri Keşfet
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
