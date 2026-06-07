// Urun detay sayfasi ANA gorseli (LCP) icin server-side preload helper.
//
// PERF: Urun detay tasarimi (legacy ProductDetail) SSG'de prerender ediliyor;
// ana gorsel HTML body'sinin ~39KB icinde (gec) yer aliyor ve <head>'de preload
// HINT'i YOKTU. Tarayici gorseli ancak HTML'i o noktaya kadar parse edip
// preload-scanner ile bulunca indirmeye basliyordu -> ozellikle mobil/yavas
// baglantida ana gorsel "gec aciliyor"du. Bu helper, urunun ana gorselinden
// (varsa AVIF, yoksa WebP) responsive bir <link rel=preload as=image> uretir;
// boylece tarayici HTML'i alir almaz LCP gorselini indirmeye baslar.
//
// KRITIK: imagesizes, galeri <img>'inin sizes'i (PRODUCT_DETAIL_MAIN_IMAGE_SIZES)
// ile TAM AYNI olmali; aksi halde preload edilen varyant ile gercekte secilen
// varyant farkli cikar ve preload bosa gider.
import {
  buildImageSrcSet,
  getImageVariantFormat,
  PRODUCT_DETAIL_MAIN_IMAGE_SIZES,
  type ResponsiveImageVariant,
} from '@/src/utils/imageVariants';

interface ProductImageLike {
  imageUrl?: string;
  imageVariants?: ResponsiveImageVariant[];
}

export interface ProductHeroPreload {
  href: string;
  imageSrcSet?: string;
  imageSizes?: string;
  type?: string;
}

const smallestVariantUrl = (
  variants: ResponsiveImageVariant[] | undefined,
  format?: 'avif'
): string | undefined =>
  [...(variants || [])]
    .filter((v) => {
      if (!v.url || v.width <= 0) return false;
      const f = getImageVariantFormat(v);
      return format ? f === format : f !== 'avif';
    })
    .sort((a, b) => a.width - b.width)[0]?.url;

// Urun ana gorseli icin preload link prop'lari. AVIF varyanti varsa onu
// (en kucuk varyant href + tam srcset), yoksa WebP'yi, hicbiri yoksa duz
// imageUrl'i preload eder. Gorsel yoksa null doner (preload eklenmez).
export function getProductHeroPreload(
  product: ProductImageLike | null | undefined
): ProductHeroPreload | null {
  if (!product?.imageUrl) return null;

  const avifSrcSet = buildImageSrcSet(product.imageVariants, 'avif');
  if (avifSrcSet) {
    return {
      href: smallestVariantUrl(product.imageVariants, 'avif') || product.imageUrl,
      imageSrcSet: avifSrcSet,
      imageSizes: PRODUCT_DETAIL_MAIN_IMAGE_SIZES,
      type: 'image/avif',
    };
  }

  const webpSrcSet = buildImageSrcSet(product.imageVariants, 'webp');
  if (webpSrcSet) {
    return {
      href: smallestVariantUrl(product.imageVariants) || product.imageUrl,
      imageSrcSet: webpSrcSet,
      imageSizes: PRODUCT_DETAIL_MAIN_IMAGE_SIZES,
      type: 'image/webp',
    };
  }

  // Varyant yok (eski urunler): duz tam-boy gorseli preload et.
  return { href: product.imageUrl };
}
