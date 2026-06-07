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
import { resizeImageUrl } from '@/src/utils/imageResizing';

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

// Urun ana gorseli icin preload link prop'lari. AVIF varyanti varsa onu
// (en kucuk varyant href + tam srcset), yoksa WebP'yi, hicbiri yoksa duz
// imageUrl'i preload eder. Gorsel yoksa null doner (preload eklenmez).
export function getProductHeroPreload(
  product: ProductImageLike | null | undefined
): ProductHeroPreload | null {
  if (!product?.imageUrl) return null;

  // KRITIK: Galeri ana gorseli Cloudflare Image Resizing (resize) ile WebP kaynaktan
  // `format=auto` srcset kullaniyor. Preload BIREBIR AYNI URL'leri uretmeli; aksi
  // halde preload (orijinal buyuk AVIF) ile gercekte indirilen (resize'li) gorsel
  // eslesmez ve preload BOSA gider. Bu yuzden resize'li WebP srcset uretiyoruz.
  const resizedSrcSet = buildImageSrcSet(product.imageVariants, 'webp', true);
  if (resizedSrcSet) {
    // href = srcset'in en kucuk uyesiyle BIREBIR ayni olmali (width dahil) ki
    // tarayici preload'u dogru srcset adayina eslestirsin.
    const smallest = [...(product.imageVariants || [])]
      .filter((v) => v.url && v.width > 0 && getImageVariantFormat(v) === 'webp')
      .sort((a, b) => a.width - b.width)[0];
    return {
      href: smallest
        ? resizeImageUrl(smallest.url, { width: smallest.width, format: 'auto' })
        : product.imageUrl,
      imageSrcSet: resizedSrcSet,
      imageSizes: PRODUCT_DETAIL_MAIN_IMAGE_SIZES,
      // type VERILMEZ: gercek cikti Cloudflare'in Accept-bazli karari (avif/webp);
      // sabit type yaniltici olur ve preload eslesmesini bozabilir.
    };
  }

  // Varyant yok (eski urunler): duz tam-boy gorseli preload et.
  return { href: product.imageUrl };
}
