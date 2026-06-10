import React from 'react';
import { Link } from '@/src/lib/navigation';
import { Heart, ArrowRight } from '@/src/components/ui/InlineIcons';
import type { Product } from '@/src/types';
import Seo from '@/src/components/Seo';
import { PublicPageHero } from '@/src/components/layout/PublicPageHero';
import { useShopInteractionsState, useShopInteractionsApi } from '@/src/contexts/ShopInteractionsContext';
import { requestProductsScrollTop } from '@/src/utils/productsScroll';

const ProductCard = React.lazy(() => import('@/src/components/ProductCard'));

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

    import('@/src/services/productQueries')
      .then(({ fetchActiveProductsByIds }) => fetchActiveProductsByIds(missingIds))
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
      <Seo title="Favorilerim | İlen Design" robots="noindex,nofollow,noarchive" />

      <PublicPageHero eyebrow="BEĞENDİĞİNİZ TASARIMLAR" title="Favorilerim" imageBase="/header-bg-2" />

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
          <React.Suspense
            fallback={(
              <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6" aria-hidden="true">
                {products.map((product) => (
                  <div key={product.id} className="aspect-[3/4] rounded-[10px] border border-stone-100 bg-white shadow-sm" />
                ))}
              </div>
            )}
          >
            <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6">
              {products.map((product) => (
                <div key={product.id} className="h-full">
                  <ProductCard
                    product={product}
                    addToCart={addToCart}
                    isFavorite={favorites.has(product.id)}
                    toggleFavorite={toggleFavorite}
                    imageSizes="(max-width: 639px) calc(50vw - 22px), (max-width: 767px) calc(50vw - 24px), (max-width: 1279px) calc(33vw - 24px), calc(25vw - 28px)"
                  />
                </div>
              ))}
            </div>
          </React.Suspense>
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
              scroll={false}
              onClick={() => requestProductsScrollTop('/urunler')}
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
