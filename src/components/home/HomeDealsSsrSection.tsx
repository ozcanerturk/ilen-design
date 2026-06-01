'use client';

import React from 'react';
import type { Product } from '@/src/types';
import { useShopInteractionsApi, useShopInteractionsState } from '@/src/contexts/ShopInteractionsContext';
import {
  onHomepageSnapshotCached,
  type HomepageSnapshot,
} from '@/src/services/homepageSnapshot';
import { scheduleHomeDealsReveal } from '@/src/utils/homeOrchestration';
import DealsSection from './DealsSection';

type HomeDealsSsrSectionProps = {
  initialProducts: Product[];
};

const getSnapshotDeals = (snapshot: HomepageSnapshot | null | undefined): Product[] =>
  (snapshot?.homeProducts?.deals || []) as Product[];

export default function HomeDealsSsrSection({ initialProducts }: HomeDealsSsrSectionProps) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const [products, setProducts] = React.useState<Product[]>(initialProducts);
  const [eagerImagesCount, setEagerImagesCount] = React.useState(0);

  React.useEffect(() => scheduleHomeDealsReveal(() => setEagerImagesCount(1)), []);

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
        eagerImagesCount={eagerImagesCount}
      />
    </div>
  );
}
