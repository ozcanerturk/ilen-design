'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';

// Tek, KALICI legacy (Vite) urunler listesi. urunler/layout.tsx icinde bir kez
// mount edilir; /urunler ile /urunler/[kategori] arasinda gezinirken Next layout
// child rotalar arasinda KORUNDUGU icin bu bilesen REMOUNT OLMAZ. Boylece kategori
// degistirince spinner'a donup urunleri bastan yuklemek yerine ayni instance
// URL'deki kategoriyi okuyup yerinde filtreler (state + scroll korunur).
//
// Onceki kurulumda /urunler -> ProductsClient, /urunler/[kategori] -> CategoryClient
// AYRI page'lerde ayri instance mount ediyordu; rota degisimi tam remount yaratiyor,
// "sayfa bastan yenileniyor" hissi veriyordu.
const Products = dynamic(() => import('@/src/legacy-pages/Products'), {
  ssr: false,
  loading: () => (
    <div className="min-h-screen pt-[calc(var(--app-header-height,6rem)+2rem)] text-center">
      <span
        className="inline-block h-8 w-8 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin"
        aria-hidden="true"
      />
    </div>
  ),
});

export default function PersistentProductsClient() {
  // Kategori slug'i URL'den okunur; /urunler'de undefined, /urunler/[kategori]'de
  // dolu. Legacy Products categorySlugOverride ile filtreyi yerinde gunceller.
  const params = useParams<{ kategori?: string }>();
  return <Products categorySlugOverride={params?.kategori ?? ''} />;
}
