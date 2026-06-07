import type { CSSProperties } from 'react';

export interface VariantConfig {
  width: number;
  suffix: string;
  quality?: number;
}

export type ImageVariantFormat = 'avif' | 'webp';

export interface ResponsiveImageVariant {
  width: number;
  url: string;
  format?: ImageVariantFormat;
}

// Urun detay ANA gorseli icin sizes. Hem galeri <img>/<source> (sizesOverride)
// hem de SSG <head> preload (imagesizes) TAM AYNI degeri kullanmali; aksi halde
// tarayici preload edilen varyantla gercekte secilen varyanti FARKLI hesaplar ve
// preload ya bosa gider ya da yanlis (cogu zaman daha buyuk) dosyayi indirir.
//
// PERF (mobil LCP): Onceki mobil deger `min(440px, 100vw-32px)` (~358px) retina'da
// ~716px isteyip 600w (~146KB, eski kalite) varyanti SECTIRIYORDU -> yavas 4G'de
// LCP gorseli gec geliyordu. Mobil hedef 300px'e cekildi: 1x'te 300w (~48KB), retina'da
// en fazla 600w (yeni dusuk kalite ile ~50-70KB). Gozle fark cok az, indirme cok daha
// hizli. Tablet/masaustu degerleri korundu (orada bant genisligi sorun degil).
export const PRODUCT_DETAIL_MAIN_IMAGE_SIZES =
  '(max-width: 640px) 300px, (max-width: 768px) 520px, (max-width: 1280px) 46vw, 560px';

export const SPLIT_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 624px';
export const THIRD_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 416px';
export const TWO_THIRDS_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 840px';
export const FULL_BANNER_IMAGE_SIZES = '(max-width: 768px) 400px, (max-width: 1280px) 800px, 1200px';
export const DEFAULT_BANNER_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px';

export const getBannerImageSizes = (width?: string) => {
  if (width === '1/2') {
    return SPLIT_BANNER_IMAGE_SIZES;
  }
  if (width === '1/3') {
    return THIRD_BANNER_IMAGE_SIZES;
  }
  if (width === '2/3') {
    return TWO_THIRDS_BANNER_IMAGE_SIZES;
  }
  if (width === 'full') {
    return FULL_BANNER_IMAGE_SIZES;
  }
  return DEFAULT_BANNER_IMAGE_SIZES;
};

export const BANNER_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.84 },
  { width: 800, suffix: '800w', quality: 0.85 },
  { width: 1200, suffix: '1200w', quality: 0.87 },
  { width: 1600, suffix: '1600w', quality: 0.88 },
];

export const HERO_BANNER_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.84 },
  { width: 800, suffix: '800w', quality: 0.85 },
  { width: 1200, suffix: '1200w', quality: 0.87 },
  { width: 1600, suffix: '1600w', quality: 0.88 },
];

export const CONTENT_IMAGE_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.84 },
  { width: 800, suffix: '800w', quality: 0.86 },
  { width: 1200, suffix: '1200w', quality: 0.88 },
  { width: 1600, suffix: '1600w', quality: 0.88 },
];

// Urun gorselleri: kart (kucuk genislikler) + detay sayfasi (orta) + fullscreen/zoom
// (en buyuk) icin varyantlar. Kaynak gorsel daha kucukse o genislik atlanir
// (upload akisi kaynak genislikten buyuk varyanti atlar) - gereksiz upsample yok.
//
// PERF (gorsel boyutu): Onceki set kalite 0.88-0.90 ile cok agir dosyalar
// uretiyordu (600w AVIF ~146KB) -> mobil/yavas baglantida LCP gorseli gec
// geliyordu. AVIF, WebP'den cok daha verimli oldugu icin bu kaliteler gereksiz
// yuksekti. Kaliteler dengeli seviyeye cekildi (AVIF tavani AVIF_QUALITY_CAP ile
// ayrica sinirli) -> ~600w AVIF ~50-70KB'a iner, gozle fark edilmez. Ayrica mobil
// LCP icin 400w varyanti eklendi (300w ile 600w arasi bosluk; mobilde ideal hedef).
// NOT: Bu degerler UPLOAD aninda kullanilir -> yalnizca YENI yuklenen/yeniden
// kaydedilen urunlere uygulanir; mevcut gorseller eski boyutta kalir.
export const PRODUCT_VARIANTS: VariantConfig[] = [
  { width: 300, suffix: '300w', quality: 0.7 },
  { width: 400, suffix: '400w', quality: 0.68 },
  { width: 600, suffix: '600w', quality: 0.66 },
  { width: 900, suffix: '900w', quality: 0.64 },
  { width: 1200, suffix: '1200w', quality: 0.62 },
  { width: 1600, suffix: '1600w', quality: 0.6 },
];

export const getResponsiveImageProps = (
  url: string,
  type: 'banner' | 'product',
  className?: string,
  style?: CSSProperties,
  variants?: ResponsiveImageVariant[],
  sizesOverride?: string
) => {
  if (!url) return {};

  const srcSet = buildImageSrcSet(variants);
  const fallbackSrc = getSmallestImageVariantUrl(variants) || url;

  return {
    src: fallbackSrc,
    ...(srcSet ? {
      srcSet,
      sizes: sizesOverride || (type === 'banner' ? getBannerImageSizes() : '(max-width: 768px) 45vw, 250px'),
    } : {}),
    loading: 'lazy' as const,
    decoding: 'async' as const,
    style: { aspectRatio: type === 'banner' ? '16/9' : '1/1', ...style },
    className,
  };
};

export const getImageVariantFormat = (variant: ResponsiveImageVariant): ImageVariantFormat | undefined => {
  if (variant.format === 'avif' || variant.format === 'webp') return variant.format;
  const url = variant.url.split(/[?#]/, 1)[0]?.toLowerCase() || '';
  if (url.endsWith('.avif')) return 'avif';
  if (url.endsWith('.webp')) return 'webp';
  return undefined;
};

export const getSmallestImageVariantUrl = (variants?: ResponsiveImageVariant[]) => {
  if (!variants?.length) return undefined;
  return variants
    .filter((variant) => variant.url && variant.width > 0 && getImageVariantFormat(variant) !== 'avif')
    .sort((a, b) => a.width - b.width)[0]?.url;
};

export const buildImageSrcSet = (
  variants?: ResponsiveImageVariant[],
  format?: ImageVariantFormat
) => {
  if (!variants?.length) return undefined;
  const uniqueVariants = variants
    .filter((variant) => {
      if (!variant.url || variant.width <= 0) return false;
      const variantFormat = getImageVariantFormat(variant);
      return format ? variantFormat === format : variantFormat !== 'avif';
    })
    .sort((a, b) => a.width - b.width)
    .filter((variant, index, all) => all.findIndex(item => (
      item.width === variant.width && getImageVariantFormat(item) === getImageVariantFormat(variant)
    )) === index);

  return uniqueVariants.length > 0
    ? uniqueVariants.map((variant) => `${variant.url} ${variant.width}w`).join(', ')
    : undefined;
};

export const getResponsiveImageSourceProps = (
  variants: ResponsiveImageVariant[] | undefined,
  sizes: string | undefined,
  format: ImageVariantFormat
) => {
  const srcSet = buildImageSrcSet(variants, format);
  return srcSet ? { type: `image/${format}`, srcSet, sizes } : null;
};
