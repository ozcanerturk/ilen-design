'use client';

import type { Product } from '@/src/types';
import ProductDetail from './ProductDetail';

// Urun detay tasarimini Next icinde render eder.
//
// SSR/PRERENDER: dynamic(..., { ssr: false }) YOK; bu client component build
// sirasinda prerender edilir ve tasarim (galeri, baslik, fiyat, aciklama,
// rozetler) STATIK HTML'e gomulur. Boylece:
//   - ilk paint = dolu urun sayfasi (spinner yok) -> LCP belirgin duser.
//   - Googlebot JS calistirmadan tasarimi gorur.
//   - Worker RUNTIME'da render YOK; render build-time'da bir kez yapilir.
//
// KRITIK (bundle): initialProduct/initialSimilarProducts SERVER page.tsx'te
// snapshot'tan turetilip PROP olarak gelir. Onceden bu dosya productSnapshot'i
// import ediyordu; o modul homepage-snapshot.json'u (tum katalog, ~316KB JS)
// client bundle'ina gomuyordu. Prop akisiyla RSC payload'ina yalnizca BU urunun
// birkac KB'lik verisi girer; prerender HTML'i ve client ilk render'i ayni
// prop'lardan beslendigi icin hydration-safe kalir.
type ProductDetailClientProps = {
  productId: string;
  initialProduct: Product | null;
  initialSimilarProducts: Product[];
};

export default function ProductDetailClient({
  productId,
  initialProduct,
  initialSimilarProducts,
}: ProductDetailClientProps) {
  return (
    <ProductDetail
      idOverride={productId}
      initialSimilarProducts={initialSimilarProducts}
      initialProduct={initialProduct}
    />
  );
}
