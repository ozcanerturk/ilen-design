'use client';

import React from 'react';
import type { Product } from '@/src/types';
import { useShopInteractionsApi, useShopInteractionsState } from '@/src/contexts/ShopInteractionsContext';
import {
  onHomepageSnapshotCached,
  type HomepageSnapshot,
} from '@/src/services/homepageSnapshot';
import DealsSection from './DealsSection';

// Kart gorselleri artik SSR HTML'de native lazy ile geliyor; eager sayisini
// zamanlayiciyla acmak (eski 1.4s reveal) gorselleri JS'e bagliyordu. Ilk 2 kart
// (mobilde gorunen kart sayisi) dogrudan eager: HTML parse edilir edilmez iner.
const DEALS_EAGER_IMAGES_COUNT = 2;

type HomeDealsSsrSectionProps = {
  initialProducts: Product[];
};

const getSnapshotDeals = (snapshot: HomepageSnapshot | null | undefined): Product[] =>
  (snapshot?.homeProducts?.deals || []) as Product[];

export default function HomeDealsSsrSection({ initialProducts }: HomeDealsSsrSectionProps) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const [products, setProducts] = React.useState<Product[]>(initialProducts);

  React.useEffect(() => (
    onHomepageSnapshotCached((snapshot) => {
      const nextDeals = getSnapshotDeals(snapshot);
      if (nextDeals.length > 0) {
        setProducts(nextDeals);
      }
    })
  ), []);

  if (products.length === 0) return null;

  return (
    <div className="home-page-surface transition-colors duration-300">
      <DealsSection
        products={products}
        isLoading={false}
        addToCart={addToCart}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        eagerImagesCount={DEALS_EAGER_IMAGES_COUNT}
      />
    </div>
  );
}
