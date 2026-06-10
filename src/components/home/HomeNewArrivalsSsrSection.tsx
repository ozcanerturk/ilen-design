'use client';

import React from 'react';
import type { Product } from '@/src/types';
import { useShopInteractionsApi, useShopInteractionsState } from '@/src/contexts/ShopInteractionsContext';
import {
  onHomepageSnapshotCached,
  type HomepageSnapshot,
} from '@/src/services/homepageSnapshot';
import NewArrivalsSection from './NewArrivalsSection';

type HomeNewArrivalsSsrSectionProps = {
  initialProducts: Product[];
};

const getSnapshotNewArrivals = (snapshot: HomepageSnapshot | null | undefined): Product[] =>
  (snapshot?.homeProducts?.newArrivals || []) as Product[];

// "Yeni Gelenler" bolumu, deals/bestSellers ile AYNI SSR-seed deseninde:
// build-time snapshot urunleri server HTML'e basilir (legacy Home'un client
// fetch + IntersectionObserver gate zinciri beklenmez), client'ta daha taze
// snapshot cache'lenirse liste yerinde guncellenir.
export default function HomeNewArrivalsSsrSection({ initialProducts }: HomeNewArrivalsSsrSectionProps) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const [products, setProducts] = React.useState<Product[]>(initialProducts);

  React.useEffect(() => (
    onHomepageSnapshotCached((snapshot) => {
      const nextNewArrivals = getSnapshotNewArrivals(snapshot);
      if (nextNewArrivals.length > 0) {
        setProducts(nextNewArrivals);
      }
    })
  ), []);

  if (products.length === 0) return null;

  return (
    <div className="home-page-surface transition-colors duration-300">
      <NewArrivalsSection
        products={products}
        isLoading={false}
        addToCart={addToCart}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
      />
    </div>
  );
}
