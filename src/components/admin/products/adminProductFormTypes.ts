import type {
  Product,
  ProductCardMessage,
  ProductCustomBadge,
} from '../../../types';
import type { ResponsiveImageVariant } from '../../../utils/imageVariants';

export type AdminProductFormTab = 'temel' | 'gorsel' | 'etiket' | 'seo';
export type AdminProductCardBadgeVisibility = NonNullable<Product['cardBadgeVisibility']>;
export type AdminProductSystemBadgeSettings = NonNullable<Product['systemBadgeSettings']>;

export type AdminProductFormData = {
  id: string;
  name: string;
  description: string;
  price: number;
  oldPrice: number;
  discount: string;
  imageUrl: string;
  imageVariants: ResponsiveImageVariant[];
  imageObjectPosition?: string;
  imageObjectPositionMobile?: string;
  category: string;
  categoryIds: string[];
  categoryNames: string[];
  colorId?: string;
  colorName?: string;
  colorHex?: string;
  gallery: string[];
  galleryImageVariants?: Record<string, ResponsiveImageVariant[]>;
  galleryObjectPositions?: string[];
  galleryObjectPositionsMobile?: string[];
  isBestSeller: boolean;
  isNewArrival: boolean;
  isFeaturedDeal: boolean;
  youtubeUrl: string;
  seoTitle?: string;
  seoDescription?: string;
  seoSlug?: string;
  seoImageAlt?: string;
  seoKeywords?: string;
  seoNoIndex?: boolean;
  sku?: string;
  brand?: string;
  isAvailable?: boolean;
  dimensions?: Product['dimensions'];
  isLowStock?: boolean;
  isActive?: boolean;
  isPriceDropped?: boolean;
  cardBadgeVisibility: AdminProductCardBadgeVisibility;
  systemBadgeSettings: AdminProductSystemBadgeSettings;
  customBadges: ProductCustomBadge[];
  cardMessages: ProductCardMessage[];
  youtubePosition?: 'gallery' | 'description';
  order?: number;
};
