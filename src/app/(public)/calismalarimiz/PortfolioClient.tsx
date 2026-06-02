'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { usePortfolioInteractiveReady } from './PortfolioInteractiveReadyContext';

// Interaktif legacy portfolyo listesi (modal, hover galeri, tam-ekran goruntu).
// SSR ILK-EKRAN: bu liste JS inip mount olana kadar PortfolioFirstRowSSR'in
// statik kartlari (StaticPortfolioGate icinde) gosterilir. Bu bilesen loading
// fallback'i RENDER ETMEZ (null) -> statik kartlar gorunur kalir, sonra
// interaktif liste devralir. Mount tamamlaninca markReady() ile statik blok
// (StaticPortfolioGate) gizlenir (CLS'siz takas).
//
// urunler/PersistentProductsClient.tsx ile ayni kalip; portfolyoda kategori
// parametresi olmadigi icin daha basit.
const Portfolio = dynamic(() => import('@/src/legacy-pages/Portfolio'), {
  ssr: false,
  loading: () => null,
});

export default function PortfolioClient() {
  const { markReady } = usePortfolioInteractiveReady();
  const [hasSignaledReady, setHasSignaledReady] = useState(false);

  // Interaktif liste chunk'i inip bu bilesen calistiginda mount tamamdir;
  // bir frame sonra statik SSR blogunu gizlemesi icin context'e haber ver.
  useEffect(() => {
    if (hasSignaledReady) return;
    const id = window.requestAnimationFrame(() => {
      setHasSignaledReady(true);
      markReady();
    });
    return () => window.cancelAnimationFrame(id);
  }, [hasSignaledReady, markReady]);

  return <Portfolio />;
}
