'use client';

import { useParams } from 'next/navigation';
import type { Product } from '@/src/types';
import ProductDetail from '@/src/legacy-pages/ProductDetail';
import { getProductBySlug, getSimilarProducts } from '../../../_lib/productSnapshot';
import { SIMILAR_PRODUCTS_DISPLAY_LIMIT } from '@/src/hooks/useProductDetailData';

// Legacy (Vite) urun detay tasarimini Next icinde render eder.
//
// SSR/PRERENDER: Eskiden dynamic(..., { ssr: false }) ile client-only mount
// ediliyordu; ilk paint'te spinner gozukuyor, asil tasarim ancak JS chunk inip
// hidrate olunca geliyordu. Artik DOGRUDAN import ediliyor -> bu client component
// build sirasinda prerender edilir ve tasarim (galeri, baslik, fiyat, aciklama,
// rozetler) STATIK HTML'e gomulur. Boylece:
//   - ilk paint = dolu urun sayfasi (spinner yok) -> LCP belirgin duser.
//   - Googlebot JS calistirmadan tasarimi gorur (ayri sr-only SEO blogu artik
//     gereksiz; page.tsx'ten kaldirildi).
//   - Worker RUNTIME'da render YOK; render build-time'da bir kez yapilir ->
//     Cloudflare free plan CPU limiti (Error 1102) riski olmaz, sayfa tam statik.
//
// KRITIK slug -> id cevirisi: Next route param'i `slug` (= seoSlug || id),
// ama legacy ProductDetail useProductDetailData(id) ile Firestore doc id'sini
// bekler. Snapshot'tan slug'a karsilik gelen gercek id'yi bulup idOverride
// olarak geciriyoruz. initialProduct/initialSimilarProducts snapshot'tan SENKRON
// turetildigi icin prerender HTML'i de client ilk render'i da AYNI cikti uretir
// (hydration-safe).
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
