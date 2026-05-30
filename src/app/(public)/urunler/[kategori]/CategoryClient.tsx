'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';

// Legacy (Vite) urunler tasarimini kategori rotasinda da kullanir. Legacy
// Products bileseni kategori slug'ini URL'den (useParams) okuyup filtreler;
// ayni bilesen hem /urunler hem /urunler/[kategori] icin calisir.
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

export default function CategoryClient() {
  const params = useParams<{ kategori?: string }>();
  return <Products categorySlugOverride={params?.kategori ?? ''} />;
}
