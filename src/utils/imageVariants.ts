export interface VariantConfig {
  width: number;
  suffix: string;
  quality?: number;
}

export interface ResponsiveImageVariant {
  width: number;
  url: string;
}

export const BANNER_VARIANTS: VariantConfig[] = [
  { width: 400, suffix: '400w', quality: 0.82 },
  { width: 800, suffix: '800w', quality: 0.82 },
  { width: 1200, suffix: '1200w', quality: 0.85 },
];

export const PRODUCT_VARIANTS: VariantConfig[] = [
  { width: 250, suffix: '250w', quality: 0.82 },
  { width: 500, suffix: '500w', quality: 0.82 },
  { width: 750, suffix: '750w', quality: 0.85 },
];

export const getResponsiveImageProps = (
  url: string,
  type: 'banner' | 'product',
  className?: string,
  style?: React.CSSProperties,
  variants?: ResponsiveImageVariant[]
) => {
  if (!url) return {};

  const srcSet = buildImageSrcSet(variants);

  return {
    src: url,
    ...(srcSet ? { srcSet, sizes: type === 'banner' ? '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px' : '(max-width: 768px) 45vw, 250px' } : {}),
    loading: 'lazy' as const,
    decoding: 'async' as const,
    style: { aspectRatio: type === 'banner' ? '16/9' : '1/1', ...style },
    className,
  };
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
