'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import { getProductBySlug } from '../../../_lib/productSnapshot';

// Legacy (Vite) urun detay tasarimini Next icinde client-only mount eder.
// SEO HTML'i server page.tsx'te (sr-only blok + JSON-LD) uretiliyor; bu bilesen
// hidrasyon sonrasi gercek gorunur tasarimi (galeri, rozetler, yorumlar,
// benzer urunler) render eder.
//
// KRITIK slug -> id cevirisi: Next route param'i `slug` (= seoSlug || id),
// ama legacy ProductDetail useProductDetailData(id) ile Firestore doc id'sini
// bekler. Snapshot'tan slug'a karsilik gelen gercek id'yi bulup idOverride
// olarak geciriyoruz.
const ProductDetail = dynamic(() => import('@/src/legacy-pages/ProductDetail'), {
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

export default function ProductDetailClient() {
  const params = useParams<{ slug?: string }>();
  const slug = params?.slug ?? '';
  const productId = getProductBySlug(slug)?.id ?? slug;

  return <ProductDetail idOverride={productId} />;
}
