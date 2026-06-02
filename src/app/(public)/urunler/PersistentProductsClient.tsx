'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

// Tek, KALICI legacy (Vite) urunler listesi. urunler/layout.tsx icinde bir kez
// mount edilir; /urunler ile /urunler/[kategori] arasinda gezinirken Next layout
// child rotalar arasinda KORUNDUGU icin bu bilesen REMOUNT OLMAZ. Boylece kategori
// degistirince spinner'a donup urunleri bastan yuklemek yerine ayni instance
// URL'deki kategoriyi okuyup yerinde filtreler (state + scroll korunur).
//
// Onceki kurulumda /urunler -> ProductsClient, /urunler/[kategori] -> CategoryClient
// AYRI page'lerde ayri instance mount ediyordu; rota degisimi tam remount yaratiyor,
// "sayfa bastan yenileniyor" hissi veriyordu.
//
// SSR ILK-EKRAN: interaktif liste JS inip mount olana kadar layout, statik
// server-render kartlari (ProductsFirstRowSSR) gosterir. Bu bilesen interaktif
// listeyi yuklerken loading fallback'i RENDER ETMEZ (null) -> statik kartlar
// gorunur kalir, sonra interaktif liste devralir. Mount tamamlaninca
// onInteractiveReady cagrilir; layout statik blogu gizler (CLS'siz takas).
const Products = dynamic(() => import('@/src/legacy-pages/Products'), {
  ssr: false,
  // loading: null -> chunk inerken statik SSR kartlari (layout'taki
  // ProductsFirstRowSSR) gorunur kalsin; spinner flash'i olmaz.
  loading: () => null,
});

export default function PersistentProductsClient({
  onInteractiveReady,
}: {
  onInteractiveReady?: () => void;
}) {
  // Kategori slug'i URL'den okunur; /urunler'de undefined, /urunler/[kategori]'de
  // dolu. Legacy Products categorySlugOverride ile filtreyi yerinde gunceller.
  const params = useParams<{ kategori?: string }>();
  const [isReady, setIsReady] = useState(false);

  // Interaktif liste chunk'i inip bu bilesen calistiginda mount tamamdir;
  // bir frame sonra statik SSR blogunu gizlemesi icin layout'a haber ver.
  useEffect(() => {
    if (isReady) return;
    const id = window.requestAnimationFrame(() => {
      setIsReady(true);
      onInteractiveReady?.();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isReady, onInteractiveReady]);

  return <Products categorySlugOverride={params?.kategori ?? ''} />;
}
