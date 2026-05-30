'use client';

import dynamic from 'next/dynamic';

// Legacy (Vite) urunler listeleme tasarimini Next icinde client-only mount eder.
// Kategori filtreleri, siralama menusu, urun kartlari, sonsuz kaydirma buradan
// gelir. SEO HTML'i server page.tsx'te (sr-only urun listesi) uretiliyor.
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

export default function ProductsClient() {
  return <Products />;
}
