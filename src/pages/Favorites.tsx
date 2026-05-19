import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, ArrowRight } from '../components/ui/InlineIcons';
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
    <div className="favorites-page-surface min-h-screen bg-stone-50 transition-colors duration-300">
      <Seo title="Favorilerim | ilen Design" robots="noindex,nofollow,noarchive" />

      <section className="relative w-full overflow-hidden bg-[#0a261d] pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+1.5rem)] pb-3 sm:pb-5 lg:pb-6 dark-theme-hero">
        <div className="absolute inset-0 w-full">
          <picture>
            <source type="image/avif" srcSet="/comment_bg.avif" />
            <img
              src="/comment_bg.webp"
              alt=""
              className="block h-full w-full min-w-full object-cover opacity-60"
              loading="eager"
              decoding="async"
            />
          </picture>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a261d] via-[#0a261d]/40 to-transparent"></div>
        </div>
        <div className="relative z-10 mx-auto max-w-4xl px-3 text-center sm:px-5 lg:px-8">
          <span className="mb-3 block text-[10px] font-bold uppercase tracking-[0.24em] text-white md:mb-4 md:text-xs">
            BEĞENDİĞİNİZ TASARIMLAR
          </span>
          <h1 className="font-serif text-3xl font-normal text-[#D4AF37] md:text-4xl lg:text-5xl">
            Favorilerim
          </h1>
          <div className="mx-auto mt-6 mb-0 h-[1px] w-12 bg-[#D4AF37] md:mt-7 md:mb-0 md:w-16" />
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-3 pt-3 pb-3 sm:px-5 sm:pt-5 sm:pb-5 lg:px-8 lg:pt-6 lg:pb-6 xl:px-0">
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
          <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6">
            {products.map((product) => (
              <div key={product.id} className="h-full">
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
