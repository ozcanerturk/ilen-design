import React, { forwardRef } from 'react';
import {
  buildImageSrcSet,
  getResponsiveImageSourceProps,
  getSmallestImageVariantUrl,
  type ResponsiveImageVariant,
} from '../../utils/imageVariants';

export interface ResponsivePictureProps extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'sizes'> {
  src: string;
  variants?: ResponsiveImageVariant[];
  sizes?: string;
  pictureClassName?: string;
}

export const ResponsivePicture = forwardRef<HTMLImageElement, ResponsivePictureProps>(
  ({ src, variants, sizes, pictureClassName, ...props }, ref) => {
    const webpSrcSet = buildImageSrcSet(variants, 'webp');
    const avifSource = getResponsiveImageSourceProps(variants, sizes, 'avif');
    const webpSource = getResponsiveImageSourceProps(variants, sizes, 'webp');
    // React 19 camelCase `fetchPriority`'yi gecersiz HTML attribute'u olarak
    // cikariyor -> LCP onceligi calismiyordu. Gecerli lowercase'e ceviriyoruz.
    const { fetchPriority, ...restProps } = props;
    const imageProps = {
      src: getSmallestImageVariantUrl(variants) || src,
      ...(webpSrcSet ? { srcSet: webpSrcSet, sizes } : {}),
      ...restProps,
      ...(fetchPriority ? { fetchpriority: fetchPriority } : {}),
    };

    if (!avifSource && !webpSource) {
      return <img ref={ref} {...imageProps} />;
    }

    return (
      <picture className={pictureClassName || 'contents'}>
        {avifSource && <source {...avifSource} />}
        {webpSource && <source {...webpSource} />}
        <img ref={ref} {...imageProps} />
      </picture>
    );
  }
);

ResponsivePicture.displayName = 'ResponsivePicture';
