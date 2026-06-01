'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';
import type { Product } from '@/src/types';
import { getProductBySlug, getSimilarProducts } from '../../../_lib/productSnapshot';
import { SIMILAR_PRODUCTS_DISPLAY_LIMIT } from '@/src/hooks/useProductDetailData';

// Legacy (Vite) urun detay tasarimini Next icinde client-only mount eder.
// SEO HTML'i server page.tsx'te (sr-only blok + JSON-LD) uretiliyor; bu bilesen
// hidrasyon sonrasi gercek gorunur tasarimi (galeri, rozetler, yorumlar,
// benzer urunler) render eder.
//
// KRITIK slug -> id cevirisi: Next route param'i `slug` (= seoSlug || id),
// ama legacy ProductDetail useProductDetailData(id) ile Firestore doc id'sini
// bekler. Snapshot'tan slug'a karsilik gelen gercek id'yi bulup idOverride
// olarak geciriyoruz.
// Loading fallback, ProductDetail'in kendi isLoadingProduct durumuyla (ProductDetail.tsx)
// AYNI dikey-ortali yerlesimi kullanir. Aksi halde once chunk indirilirken spinner
// yukarida gozukup, ProductDetail mount olup veri yuklenirken ortaya "ziplama"
// yapiyordu. Ayni konum -> kesintisiz, ziplamasiz yukleme.
const ProductDetail = dynamic(() => import('@/src/legacy-pages/ProductDetail'), {
  ssr: false,
  loading: () => (
    <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.5rem)] lg:pt-[calc(var(--app-header-height,6rem)+2.5rem)] pb-8 md:pb-10 lg:pb-12 min-h-screen bg-stone-50 flex flex-col items-center justify-center text-center px-4">
      <span
        className="inline-block h-10 w-10 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin"
        aria-hidden="true"
      />
    </div>
  ),
});

export default function ProductDetailClient() {
  const params = useParams<{ slug?: string }>();
  const slug = params?.slug ?? '';
  const initialProduct = (getProductBySlug(slug) ?? null) as Product | null;
  const productId = initialProduct?.id ?? slug;
  // Benzer urunleri bundle'a gomulu snapshot'tan SENKRON sec; "Ilginizi
  // Cekebilecek Urunler" ag istegi beklemeden ilk paint'te dolu gelir.
  const initialSimilarProducts = getSimilarProducts(
    slug,
    SIMILAR_PRODUCTS_DISPLAY_LIMIT
  ) as unknown as Product[];

  return (
    <ProductDetail
      idOverride={productId}
      initialSimilarProducts={initialSimilarProducts}
      initialProduct={initialProduct}
    />
  );
}
