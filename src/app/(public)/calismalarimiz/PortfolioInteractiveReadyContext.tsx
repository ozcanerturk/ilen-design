'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

// Statik SSR ilk-ekran blogu (PortfolioFirstRowSSR) ile mount olan interaktif
// portfolyo listesi (calismalarimiz/Portfolio) arasinda kopru. Interaktif liste
// mount olunca markReady() cagrilir; statik blok (StaticPortfolioGate) gizlenir.
//
// urunler/ProductsInteractiveReadyContext ile AYNI kalip; tek fark isimler.
const PortfolioInteractiveReadyContext = createContext<{
  isReady: boolean;
  markReady: () => void;
}>({ isReady: false, markReady: () => undefined });

export function PortfolioInteractiveReadyProvider({ children }: { children: ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  return (
    <PortfolioInteractiveReadyContext.Provider
      value={{ isReady, markReady: () => setIsReady(true) }}
    >
      {children}
    </PortfolioInteractiveReadyContext.Provider>
  );
}

export function usePortfolioInteractiveReady() {
  return useContext(PortfolioInteractiveReadyContext);
}

// Statik ilk-ekran blogunu interaktif liste hazir olana kadar gosterir. Hazir
// olunca DOM'dan kaldirmaz, gizler -> tarayici layout ziplatmaz (CLS yok).
export function StaticPortfolioGate({ children }: { children: ReactNode }) {
  const { isReady } = usePortfolioInteractiveReady();
  if (isReady) return null;
  return <>{children}</>;
}
