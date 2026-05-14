import type { CSSProperties } from 'react';

export interface VariantConfig {
  width: number;
  suffix: string;
  quality?: number;
}

export interface ResponsiveImageVariant {
  width: number;
  url: string;
}

export const getBannerImageSizes = (width?: string) => {
  if (width === '1/2') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 624px';
  }
  if (width === '1/3') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 416px';
  }
  if (width === '2/3') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 840px';
  }
  if (width === 'full') {
    return '(max-width: 768px) 100vw, (max-width: 1280px) 100vw, 1600px';
  }
  return '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1440px';
};

export const BANNER_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.82 },
  { width: 800, suffix: '800w', quality: 0.82 },
  { width: 1200, suffix: '1200w', quality: 0.85 },
  { width: 1600, suffix: '1600w', quality: 0.84 },
  { width: 1920, suffix: '1920w', quality: 0.82 },
];

export const PRODUCT_VARIANTS: VariantConfig[] = [
  { width: 250, suffix: '250w', quality: 0.82 },
  { width: 500, suffix: '500w', quality: 0.82 },
  { width: 750, suffix: '750w', quality: 0.85 },
];

export const STORY_THUMBNAIL_VARIANTS: VariantConfig[] = [
  { width: 96, suffix: '96w', quality: 0.78 },
  { width: 160, suffix: '160w', quality: 0.8 },
  { width: 240, suffix: '240w', quality: 0.82 },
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

export const getSmallestImageVariantUrl = (variants?: ResponsiveImageVariant[]) => {
  if (!variants?.length) return undefined;
  return variants
    .filter((variant) => variant.url && variant.width > 0)
    .sort((a, b) => a.width - b.width)[0]?.url;
};

export const buildImageSrcSet = (variants?: ResponsiveImageVariant[]) => {
  if (!variants?.length) return undefined;
  const uniqueVariants = variants
    .filter((variant) => variant.url && variant.width > 0)
    .sort((a, b) => a.width - b.width)
    .filter((variant, index, all) => all.findIndex(item => item.width === variant.width) === index);

  return uniqueVariants.length > 0
    ? uniqueVariants.map((variant) => `${variant.url} ${variant.width}w`).join(', ')
    : undefined;
};
