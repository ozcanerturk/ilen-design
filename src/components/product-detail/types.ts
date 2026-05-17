import type { ResponsiveImageVariant } from '../../utils/imageVariants';

export type ProductDetailMedia = {
  type: 'image' | 'youtube';
  url: string;
  variants?: ResponsiveImageVariant[];
  objectPosition?: string;
  objectPositionMobile?: string;
};
