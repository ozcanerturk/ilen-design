import React, { forwardRef } from 'react';
import { getResponsiveImageProps, getResponsiveImageSourceProps } from '../../utils/imageVariants';
import type { ResponsiveImageVariant } from '../../utils/imageVariants';

export interface OptimizedImageProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'srcSet' | 'sizes' | 'src'> {
  src: string;
  imageType: 'banner' | 'product';
  variants?: ResponsiveImageVariant[];
  sizesOverride?: string;
  pictureClassName?: string;
}

export const OptimizedImage = forwardRef<HTMLImageElement, OptimizedImageProps>(
  ({ src, imageType, variants, sizesOverride, pictureClassName, className, style, ...props }, ref) => {
    const baseProps = getResponsiveImageProps(src, imageType, className, style, variants, sizesOverride);
    const avifSource = getResponsiveImageSourceProps(variants, baseProps.sizes as string, 'avif');
    const webpSource = getResponsiveImageSourceProps(variants, baseProps.sizes as string, 'webp');

    if (!avifSource && !webpSource) {
      return <img ref={ref} {...baseProps} {...props} />;
    }

    return (
      <picture className={pictureClassName || 'contents'}>
        {avifSource && <source {...avifSource} />}
        {webpSource && <source {...webpSource} />}
        <img ref={ref} {...baseProps} {...props} />
      </picture>
    );
  }
);

OptimizedImage.displayName = 'OptimizedImage';
