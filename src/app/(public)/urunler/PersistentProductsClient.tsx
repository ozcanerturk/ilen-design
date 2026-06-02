'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useProductsInteractiveReady } from './ProductsInteractiveReadyContext';

// Tek, KALICI legacy (Vite) urunler listesi. urunler/layout.tsx icinde bir kez
// mount edilir; /urunler ile /urunler/[kategori] arasinda gezinirken Next layout
// child rotalar arasinda KORUNDUGU icin bu bilesen REMOUNT OLMAZ. Boylece kategori
// degistirince spinner'a donup urunleri bastan yuklemek yerine ayni instance
// URL'deki kategoriyi okuyup yerinde filtreler (state + scroll korunur).
//
// SSR ILK-EKRAN: interaktif liste JS inip mount olana kadar her page, kategori-aware
// statik kartlari (ProductsFirstRowSSR) gosterir. Bu bilesen loading fallback'i
// RENDER ETMEZ (null) -> statik kartlar gorunur kalir, sonra interaktif liste
// devralir. Mount tamamlaninca context'teki markReady() cagrilir; tum statik
// bloklar (StaticFirstRowGate) gizlenir (CLS'siz takas).
const Products = dynamic(() => import('@/src/legacy-pages/Products'), {
  ssr: false,
  loading: () => null,
});

export default function PersistentProductsClient() {
  // Kategori slug'i URL'den okunur; /urunler'de undefined, /urunler/[kategori]'de
  // dolu. Legacy Products categorySlugOverride ile filtreyi yerinde gunceller.
  const params = useParams<{ kategori?: string }>();
  const { markReady } = useProductsInteractiveReady();
  const [hasSignaledReady, setHasSignaledReady] = useState(false);

  // Interaktif liste chunk'i inip bu bilesen calistiginda mount tamamdir;
  // bir frame sonra statik SSR bloklarini gizlemesi icin context'e haber ver.
  useEffect(() => {
    if (hasSignaledReady) return;
    const id = window.requestAnimationFrame(() => {
      setHasSignaledReady(true);
      markReady();
    });
    return () => window.cancelAnimationFrame(id);
  }, [hasSignaledReady, markReady]);

  return <Products categorySlugOverride={params?.kategori ?? ''} />;
}
