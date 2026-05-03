import type { ResponsiveImageVariant } from './utils/imageVariants';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  oldPrice?: number;
  discount?: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  category: string;
  searchTerms?: string[];
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  youtubeUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoSlug?: string;
  seoImageAlt?: string;
  seoKeywords?: string;
  seoNoIndex?: boolean;
  sku?: string;
  brand?: string;
  isAvailable?: boolean;
  dimensions?: {
    width?: string;
    depth?: string;
    height?: string;
  };
  createdAt?: { seconds: number; nanoseconds: number };
  isLowStock?: boolean;
  isActive?: boolean;
  isPriceDropped?: boolean;
  cardBadgeVisibility?: {
    discount?: boolean;
    priceDropped?: boolean;
    newArrival?: boolean;
    bestSeller?: boolean;
    lowStock?: boolean;
  };
  youtubePosition?: 'gallery' | 'description';
  order?: number;
}

export interface CartItem extends Product {
  quantity: number;
}
