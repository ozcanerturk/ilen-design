import type { ResponsiveImageVariant } from './utils/imageVariants';

export type ProductCustomBadgeCardPlacement =
  | 'hidden'
  | 'image-top-left'
  | 'image-top-right'
  | 'info-under-title'
  | 'info-above-price';

export type ProductCustomBadgeDetailPlacement =
  | 'hidden'
  | 'image-top-left'
  | 'title-above'
  | 'title-under'
  | 'price-under'
  | 'description-above';

export interface ProductCustomBadge {
  id: string;
  label: string;
  shortLabel?: string;
  enabled?: boolean;
  cardPlacement?: ProductCustomBadgeCardPlacement;
  detailPlacement?: ProductCustomBadgeDetailPlacement;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  darkBgColor?: string;
  darkTextColor?: string;
  darkBorderColor?: string;
  fontSize?: string;
  fontWeight?: string;
  borderWidth?: string;
  borderRadius?: string;
  paddingX?: string;
  paddingY?: string;
  uppercase?: boolean;
  showDot?: boolean;
}

export interface ProductCardMessage {
  id: string;
  text: string;
  enabled?: boolean;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  icon?: string;
}

export interface FirestoreTimestampLike {
  seconds: number;
  nanoseconds: number;
  toMillis?: () => number;
}

export type ProductSystemBadgeKey =
  | 'discount'
  | 'priceDropped'
  | 'newArrival'
  | 'bestSeller'
  | 'lowStock';

export interface ProductBadgeDesign {
  label?: string;
  shortLabel?: string;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
  darkBgColor?: string;
  darkTextColor?: string;
  darkBorderColor?: string;
  fontSize?: string;
  fontWeight?: string;
  borderWidth?: string;
  borderRadius?: string;
  paddingX?: string;
  paddingY?: string;
  uppercase?: boolean;
  showDot?: boolean;
  showIcon?: boolean;
}

export interface ProductSystemBadgeSettings extends ProductBadgeDesign {
  cardPlacement?: ProductCustomBadgeCardPlacement;
  detailPlacement?: ProductCustomBadgeDetailPlacement;
}

// Kategori sayfasindaki gorunur SSS ogesi. Hem sayfa altinda accordion olarak
// gosterilir hem de FAQPage JSON-LD kaynagidir (Google: gorunmeyen FAQ schema'ya
// ceza verir -> yalnizca gercek gorunur sorulardan uretilir).
export interface ProductCategoryFaq {
  question: string;
  answer: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  order: number;
  isActive?: boolean;
  // Kategori sayfasinin (/urunler/[kategori]) Google arama basligi (<title>).
  // Admin'den girilir; bos ise public taraf kategori adini kullanir (root
  // layout template'i " - İlen Design" ekini ekler).
  seoTitle?: string;
  // Kategori sayfasinin (/urunler/[kategori]) Google meta description'i.
  // Admin'den girilir; bos ise public taraf otomatik sablona duser.
  // NOT: Ayni metin gorunur SEO icerik blogunun ilk paragrafi olarak da kullanilir.
  description?: string;
  // Kategori sayfasi altindaki gorunur SSS bloku + FAQPage schema kaynagi.
  // Admin'den girilir; bos ise SSS blogu ve FAQ schema'si hic uretilmez.
  seoFaqs?: ProductCategoryFaq[];
}

export interface ProductColor {
  id: string;
  name: string;
  hex: string;
  order: number;
  isActive?: boolean;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  oldPrice?: number;
  discount?: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  imageObjectPosition?: string;
  imageObjectPositionMobile?: string;
  gallery?: string[];
  // Galeri gorsellerinin responsive varyantlari, tam-boy URL'e gore anahtarlanir.
  // PARALEL DIZI YERINE map: galeri reorder/remove yapilinca gallery[] sirasi
  // degisir ama URL->variants eslemesi bozulmaz (indeks kaymasi bug'i onlenir).
  // Eski urunlerde bu alan yok; o galeri gorselleri varyantsiz (tam boy) gosterilir.
  galleryImageVariants?: Record<string, ResponsiveImageVariant[]>;
  galleryObjectPositions?: string[];
  galleryObjectPositionsMobile?: string[];
  category: string;
  categoryId?: string;
  categoryName?: string;
  categoryIds?: string[];
  categoryNames?: string[];
  colorId?: string;
  colorName?: string;
  colorHex?: string;
  searchTerms?: string[];
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isFeaturedDeal?: boolean;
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
    width?: string | number;
    depth?: string | number;
    height?: string | number;
  };
  createdAt?: FirestoreTimestampLike;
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
  systemBadgeSettings?: Partial<Record<ProductSystemBadgeKey, ProductSystemBadgeSettings>>;
  customBadges?: ProductCustomBadge[];
  cardMessages?: ProductCardMessage[];
  youtubePosition?: 'gallery' | 'description';
  order?: number;
  // Anasayfa vitrin bolumleri icin BOLUM-BAZLI siralama. Genel `order` tum
  // listelerde ortak siralamayi belirliyordu; bu alanlar her bolumu BAGIMSIZ
  // siralamayi saglar (admin'de surukle-birak ile yazilir). Tanimsizsa ilgili
  // bolum genel `order`a duser (geriye uyumlu).
  dealsOrder?: number;
  bestSellersOrder?: number;
  newArrivalsOrder?: number;
  reviewAggregate?: {
    ratingCount: number;
    ratingAverage: number;
    // En son yayinlanan yorumun tarihi (ISO); urun schema'sinda dateModified olur.
    latestReviewAt?: string;
  };
  // Bireysel yayinlanmis yorumlar (snapshot'a export edilen en yeni N tane).
  // Product schema'sinda `review` node olarak cikar -> Google urun yildizi
  // (rich snippet) icin aggregateRating YANINDA gercek yorum sunar.
  reviews?: ProductReview[];
}

export interface ProductReview {
  authorName: string;
  rating: number;
  comment: string;
  title?: string;
  // ISO tarih; schema'da review datePublished olur.
  datePublished?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

export type AddToCart = (product: Product, quantity?: number) => void;
