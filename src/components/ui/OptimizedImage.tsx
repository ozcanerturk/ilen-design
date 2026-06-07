import React, { forwardRef } from 'react';
import { getResponsiveImageProps, getResponsiveImageSourceProps } from '../../utils/imageVariants';
import type { ResponsiveImageVariant } from '../../utils/imageVariants';

export interface OptimizedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'srcSet' | 'sizes' | 'src'> {
  src: string;
  imageType: 'banner' | 'product';
  variants?: ResponsiveImageVariant[];
  sizesOverride?: string;
  pictureClassName?: string;
  // Cloudflare Image Resizing ile mevcut (buyuk) gorselleri on-the-fly kucult.
  // WebP kaynaktan format=auto cikti -> AVIF destekli tarayici yine AVIF alir ama
  // ~%75 kucuk. Tek <source> (auto) uretilir; ayri AVIF/WebP source yerine.
  resize?: boolean;
}

// React 19, camelCase `fetchPriority` prop'unu HTML'e GECERSIZ `fetchPriority`
// attribute'u olarak yaziyor (tarayici tanimaz; gecerli olan lowercase
// `fetchpriority`). Sonucta LCP gorselleri yuksek oncelik ALMIYORDU. Bu yardimci,
// camelCase prop'u render'dan once gecerli lowercase attribute'a cevirir; React
// lowercase'i dogru cikarir (uretimde uyarisiz). Tum OptimizedImage kullananlari
// (urun detay, kartlar, banner'lar) tek noktadan korur.
const withLowercaseFetchPriority = <T extends { fetchPriority?: React.ImgHTMLAttributes<HTMLImageElement>['fetchPriority'] }>(
  props: T
): Omit<T, 'fetchPriority'> & { fetchpriority?: 'high' | 'low' | 'auto' } => {
  const { fetchPriority, ...rest } = props;
  return fetchPriority ? { ...rest, fetchpriority: fetchPriority } : rest;
};

export const OptimizedImage = forwardRef<HTMLImageElement, OptimizedImageProps>(
  ({ src, imageType, variants, sizesOverride, pictureClassName, className, style, resize, ...props }, ref) => {
    const imgProps = withLowercaseFetchPriority(props);
    const baseProps = getResponsiveImageProps(src, imageType, className, style, variants, sizesOverride, resize);
    const baseSizes = 'sizes' in baseProps ? (baseProps.sizes as string) : undefined;

    // resize: tek source (WebP kaynak + format=auto). Aksi halde klasik AVIF + WebP source.
    if (resize) {
      const autoSource = getResponsiveImageSourceProps(variants, baseSizes, 'webp', true);
      if (!autoSource) {
        return <img ref={ref} {...baseProps} {...imgProps} />;
      }
      return (
        <picture className={pictureClassName || 'contents'}>
          <source {...autoSource} />
          <img ref={ref} {...baseProps} {...imgProps} />
        </picture>
      );
    }

    const avifSource = getResponsiveImageSourceProps(variants, baseSizes, 'avif');
    const webpSource = getResponsiveImageSourceProps(variants, baseSizes, 'webp');

    if (!avifSource && !webpSource) {
      return <img ref={ref} {...baseProps} {...imgProps} />;
    }

    return (
      <picture className={pictureClassName || 'contents'}>
        {avifSource && <source {...avifSource} />}
        {webpSource && <source {...webpSource} />}
        <img ref={ref} {...baseProps} {...imgProps} />
      </picture>
    );
  }
);

OptimizedImage.displayName = 'OptimizedImage';
