'use client';

import dynamic from 'next/dynamic';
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

  // Statik SSR ilk-satirini ANCAK Portfolio gercek kartlari bastiktan SONRA gizlet
  // (flash fix). Onceden mount'tan bir rAF sonra gizleniyordu; kartlar boyanmadan
  // statik satir kaldirilinca sayfa cokup hero/baslik alani bir an ziplayip
  // duzeliyordu. onInteractiveReady kartlar DOM'a girince (useLayoutEffect) cagrilir.
  return <Portfolio onInteractiveReady={markReady} />;
}
