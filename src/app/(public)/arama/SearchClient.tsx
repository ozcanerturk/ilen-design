'use client';

import React from 'react';
import Link from 'next/link';
import type { Product } from '@/src/types';
import type { SnapshotProduct } from '@/src/app/_lib/productSnapshot';
import { productMatchesSearch } from '@/src/utils/productSearch';
import { requestProductsScrollTop } from '@/src/utils/productsScroll';
import { useShopInteractionsState, useShopInteractionsApi } from '@/src/contexts/ShopInteractionsContext';

const ProductCard = React.lazy(() => import('@/src/components/ProductCard'));

// Dahili arama sonuc sayfasi (/arama?q=...). Urunler SNAPSHOT'tan (build-time
// gomulu) gelir -> Firestore'a HIC gidilmez (App Check / read kotasi dostu;
// site genelindeki snapshot-only stratejisiyle tutarli). Filtreleme tamamen
// client'ta productMatchesSearch ile yapilir. SearchAction (Sitelinks Searchbox)
// hedefi bu sayfadir.
//
// SEO: sayfa robots=noindex (page.tsx metadata) — Google ic-arama sonuc URL'lerini
// indekslemeyi onermez (sonsuz/ince sayfa riski). Ama SearchAction hedefi ve gercek
// kullanici aramasi icin tam islevsel.
const IMAGE_SIZES =
  '(max-width: 639px) calc(50vw - 22px), (max-width: 767px) calc(50vw - 24px), (max-width: 1279px) calc(33vw - 24px), calc(25vw - 28px)';

const readQueryFromUrl = (): string => {
  if (typeof window === 'undefined') return '';
  try {
    return new URLSearchParams(window.location.search).get('q')?.trim() ?? '';
  } catch {
    return '';
  }
};

export default function SearchClient({ products }: { products: SnapshotProduct[] }) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();

  // Ilk render SSR ile ayni olmali (hydration): server'da query okunamaz -> bos
  // baslar; mount sonrasi URL'den okunur. popstate/yeni arama ile guncellenir.
  const [query, setQuery] = React.useState('');
  const [inputValue, setInputValue] = React.useState('');

  React.useEffect(() => {
    const sync = () => {
      const next = readQueryFromUrl();
      setQuery(next);
      setInputValue(next);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  const results = React.useMemo(() => {
    const term = query.trim();
    if (term.length < 2) return [];
    return products.filter((product) => productMatchesSearch(product, term));
  }, [products, query]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const next = inputValue.trim();
    setQuery(next);
    // URL'i guncelle (paylasilabilir + geri tusu calissin); sayfa yenilenmeden.
    const url = next ? `/arama?q=${encodeURIComponent(next)}` : '/arama';
    window.history.pushState(null, '', url);
  };

  const hasQuery = query.trim().length >= 2;

  return (
    <div className="min-h-screen bg-stone-50 pb-12 pt-[calc(var(--app-header-height,6rem)+0.75rem)] transition-colors duration-300 sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+2rem)]">
      <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
        <h1 className="text-xl font-medium leading-tight text-stone-950 md:text-2xl">
          Ürün Arama
        </h1>
        <p className="mt-1 text-xs font-normal leading-snug text-stone-500 md:text-sm">
          Ahşap saksı, bahçe çiti ve dış mekan tasarımları arasında arayın.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex max-w-xl gap-2" role="search">
          <input
            type="search"
            value={inputValue}
            onChange={(event) => setInputValue(event.target.value)}
            placeholder="Örn. dış mekan ahşap saksı"
            aria-label="Ürün ara"
            autoComplete="off"
            className="min-h-11 w-full rounded-xl border border-stone-200 bg-white px-3.5 text-sm text-stone-800 shadow-sm transition-colors focus:border-[#0a261d] focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20"
          />
          <button
            type="submit"
            className="min-h-11 shrink-0 rounded-xl bg-[#0a261d] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
          >
            Ara
          </button>
        </form>

        {hasQuery && (
          <p className="mt-5 text-sm text-stone-600" aria-live="polite">
            <span className="font-semibold text-stone-900">“{query.trim()}”</span> için{' '}
            {results.length > 0
              ? `${results.length} sonuç bulundu.`
              : 'sonuç bulunamadı.'}
          </p>
        )}

        {hasQuery && results.length > 0 && (
          <React.Suspense
            fallback={
              <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="aspect-[5/6] animate-pulse rounded-lg bg-stone-100" />
                ))}
              </div>
            }
          >
            <div className="mt-5 grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6">
              {results.map((product) => (
                <div key={product.id} className="h-full">
                  <ProductCard
                    product={product as unknown as Product}
                    addToCart={addToCart}
                    isFavorite={favorites.has(product.id)}
                    toggleFavorite={toggleFavorite}
                    imageSizes={IMAGE_SIZES}
                  />
                </div>
              ))}
            </div>
          </React.Suspense>
        )}

        {hasQuery && results.length === 0 && (
          <div className="mt-8 rounded-2xl border border-stone-200/80 bg-white p-6 text-center sm:p-8">
            <p className="text-sm text-stone-600">
              Aradığınız ürünü bulamadık. Tüm koleksiyonu görmek için{' '}
              <Link
                href="/urunler"
                scroll={false}
                onClick={() => requestProductsScrollTop('/urunler')}
                className="font-semibold text-[#0a261d] underline underline-offset-2 hover:text-[#D4AF37]"
              >
                Ürünler
              </Link>{' '}
              sayfasına göz atabilirsiniz.
            </p>
          </div>
        )}

        {!hasQuery && (
          <p className="mt-8 text-sm text-stone-500">
            Aramaya başlamak için yukarıdaki kutuya en az 2 karakter girin.
          </p>
        )}
      </div>
    </div>
  );
}
