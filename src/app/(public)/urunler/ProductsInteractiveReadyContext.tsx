'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

// Statik SSR ilk-ekran blogu (her page'de, kategori-aware) ile layout'ta KALICI
// duran interaktif liste arasinda kopru. Interaktif liste mount olunca
// markInteractiveReady() cagrilir; tum statik bloklar (StaticFirstRowGate) gizlenir.
//
// NEDEN context: statik blok artik PAGE seviyesinde (kategori bilgisi page'de),
// interaktif liste ise LAYOUT seviyesinde (kalici, remount yok). Ikisi farkli
// agac dallarinda oldugu icin prop gecisi yetmez; context ile flag paylasilir.
const ProductsInteractiveReadyContext = createContext<{
  isReady: boolean;
  markReady: () => void;
}>({ isReady: false, markReady: () => undefined });

export function ProductsInteractiveReadyProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  return (
    <ProductsInteractiveReadyContext.Provider
      value={{ isReady, markReady: () => setIsReady(true) }}
    >
      {children}
    </ProductsInteractiveReadyContext.Provider>
  );
}

export function useProductsInteractiveReady() {
  return useContext(ProductsInteractiveReadyContext);
}

// Statik ilk-ekran blogunu interaktif liste hazir olana kadar gosterir.
// Hazir olunca DOM'dan kaldirmaz, gizler -> tarayici layout ziplatmaz (CLS yok).
export function StaticFirstRowGate({ children }: { children: ReactNode }) {
  const { isReady } = useProductsInteractiveReady();
  if (isReady) return null;
  return <>{children}</>;
}
