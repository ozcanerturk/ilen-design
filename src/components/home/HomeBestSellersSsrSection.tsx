'use client';

import React from 'react';
import type { Product } from '@/src/types';
import { useShopInteractionsApi, useShopInteractionsState } from '@/src/contexts/ShopInteractionsContext';
import {
  onHomepageSnapshotCached,
  type HomepageSnapshot,
} from '@/src/services/homepageSnapshot';
import BestSellersSection from './BestSellersSection';

type HomeBestSellersSsrSectionProps = {
  initialProducts: Product[];
};

const getSnapshotBestSellers = (snapshot: HomepageSnapshot | null | undefined): Product[] =>
  (snapshot?.homeProducts?.bestSellers || []) as Product[];

export default function HomeBestSellersSsrSection({ initialProducts }: HomeBestSellersSsrSectionProps) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const [products, setProducts] = React.useState<Product[]>(initialProducts);

  React.useEffect(() => (
    onHomepageSnapshotCached((snapshot) => {
      const nextBestSellers = getSnapshotBestSellers(snapshot);
      if (nextBestSellers.length > 0) {
        setProducts(nextBestSellers);
      }
    })
  ), []);

  if (products.length === 0) return null;

  return (
    <div className="home-page-surface transition-colors duration-300">
      <BestSellersSection
        products={products}
        isLoading={false}
        addToCart={addToCart}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
      />
    </div>
  );
}
