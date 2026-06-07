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
export const PRODUCT_DETAIL_MAIN_IMAGE_SIZES =
  '(max-width: 640px) min(440px, calc(100vw - 32px)), (max-width: 768px) 520px, (max-width: 1280px) 46vw, 560px';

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
// (en buyuk) icin varyantlar. Onceki set en buyuk 750px'te bitiyordu; detay sayfasi
// retina'da ~1120px, fullscreen ~3840px istedigi icin 750w gerilip BULANIK gozukuyordu.
// 1200w detay+kart netligini, 1600w fullscreen/zoom netligini saglar. Kalite de
// yukseltildi (artefakt azaltma). Kaynak gorsel daha kucukse o genislik atlanir
// (upload akisi kaynak genislikten buyuk varyanti atlar) - gereksiz upsample yok.
// Kalite yukseltildi (WebP ~0.88-0.90, AVIF tavani imageUpload AVIF_QUALITY_CAP=0.88
// ile sinirlanir). Detay/fullscreen netligi onceki 0.84-0.87 setine gore belirgin
// artar; her varyant ayri dosya yuklendiginden 5MB/dosya limitine takilma riski dusuk.
export const PRODUCT_VARIANTS: VariantConfig[] = [
  { width: 300, suffix: '300w', quality: 0.88 },
  { width: 600, suffix: '600w', quality: 0.89 },
  { width: 900, suffix: '900w', quality: 0.9 },
  { width: 1200, suffix: '1200w', quality: 0.9 },
  { width: 1600, suffix: '1600w', quality: 0.9 },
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
