import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { NavbarTheme, TopBannerMessage, BannerAnimationMode } from '../components/layout/appHeaderTypes';
import type { Product } from '../types';
import { getProductCategoryNames, getProductPrimaryCategoryName } from '../utils/productCategoryFields';
import { buildImageSrcSet, getBannerImageSizes, getImageVariantFormat, type ImageVariantFormat, type ResponsiveImageVariant } from '../utils/imageVariants';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { subscribeToLocalStorageKey } from '../utils/storageEvents';

export interface HomepageSnapshot {
  version: number;
  updatedAt?: unknown;
  generatedAt?: unknown;
  layoutVerifiedAt?: unknown;
  navbarTheme?: NavbarTheme;
  announcementKnown?: boolean;
  announcementMessages?: TopBannerMessage[];
  heroLayout?: HomepageHeroLayout;
  heroSliderSettings?: HomepageHeroSliderSettings;
  heroBannersKnown?: boolean;
  promoPostersKnown?: boolean;
  storiesKnown?: boolean;
  faqsKnown?: boolean;
  testimonialsKnown?: boolean;
  portfolioItemsKnown?: boolean;
  aboutImagesKnown?: boolean;
  productCategories?: string[];
  heroBanners?: HeroBanner[];
  promoPosters?: PromoPoster[];
  stories?: PromoPoster[];
  faqs?: HomepageFaq[];
  testimonials?: HomepageTestimonial[];
  portfolioItems?: HomepagePortfolioItem[];
  aboutImages?: HomepageAboutImage[];
  allProducts?: Product[];
  homeProducts?: {
    deals?: Product[];
    bestSellers?: Product[];
    newArrivals?: Product[];
  };
}

export type HomepageHeroLayout = 'flex' | 'slider';

export interface HomepageHeroSliderSettings {
  autoplayMs: number;
  showArrows: boolean;
  showDots: boolean;
  autoplayEnabled?: boolean;
}

export const DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS: HomepageHeroSliderSettings = {
  autoplayMs: 7000,
  showArrows: true,
  showDots: true,
  autoplayEnabled: true,
};

export interface PromoPoster {
  id: string;
  title?: string;
  subtitle?: string;
  eyebrow?: string;
  dateLabel?: string;
  link?: string;
  imageUrl?: string;
  imageVariants?: ResponsiveImageVariant[];
  secondImageUrl?: string;
  secondImageVariants?: ResponsiveImageVariant[];
  logoText?: string;
  bgColor?: string;
  textColor?: string;
  accentColor?: string;
  layout?: 'image-left' | 'image-right' | 'product-cutout' | 'catalog-center' | 'two-images-left' | 'logo-top' | 'background-cover' | 'text-banner' | 'typography';
  width?: '1/4' | '1/3' | '1/2' | '2/3' | 'full' | 'auto';
  titleSize?: string;
  subtitleSize?: string;
  eyebrowSize?: string;
  dateSize?: string;
  logoSize?: string;
  posterHeight?: string;
  borderRadius?: string;
  overlayOpacity?: string;
  imageObjectPosition?: string;
  imageObjectPositionMobile?: string;
  textAlign?: 'left' | 'center' | 'right';
  badgePosition?: 'top-edge' | 'top-right' | 'text-top' | 'hidden';
  isActive?: boolean;
  order?: number;
}

export interface HomepageFaq {
  id: string;
  question: string;
  answer: string;
  order?: number;
}

export interface HomepageTestimonial {
  id: string;
  name: string;
  role?: string;
  comment: string;
  rating?: number;
  order?: number;
  date?: string;
}

export interface HomepagePortfolioItem {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  gallery?: string[];
  galleryImageVariants?: Record<string, ResponsiveImageVariant[]>;
  projectName?: string;
  category?: string;
  location?: string;
  year?: string;
  description?: string;
  caption?: string;
  order: number;
  youtubeUrl?: string;
}

export interface HomepageAboutImage {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  alt: string;
  order: number;
  isActive: boolean;
}

const SNAPSHOT_CACHE_KEY = 'homepageSnapshot';
const INLINE_SNAPSHOT_ID = 'homepage-snapshot-inline';
const PUBLIC_SNAPSHOT_URL = '/homepage-snapshot.json';
const SNAPSHOT_READ_MEMO_TTL_MS = 100;
const HERO_MOBILE_MEDIA = '(max-width: 767px)';
const HERO_DESKTOP_MEDIA = '(min-width: 768px)';
const HOMEPAGE_LAYOUT_KNOWN_MAX_AGE_MS = 60 * 1000;
const VALID_NAVBAR_THEMES = ['light', 'dark', 'footer'] as const;
export const DEFAULT_NAVBAR_THEME: NavbarTheme = 'dark';

let publicSnapshotPromise: Promise<HomepageSnapshot | null> | null = null;
let firestoreSnapshotPromise: Promise<HomepageSnapshot | null> | null = null;
let lastHomepageHeroPreloadSignature = '';
let hasLoggedHomepageSnapshotCacheWriteError = false;
let cachedHomepageSnapshotReadResult: {
  readAt: number;
  snapshot: HomepageSnapshot | null;
} | null = null;
const homepageSnapshotCacheListeners = new Set<(snapshot: HomepageSnapshot) => void>();

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const normalizeProductSeoImageAlt = (product: Product) => {
  const alt = typeof product.seoImageAlt === 'string' ? product.seoImageAlt.trim() : '';
  if (alt && alt !== '- İlen Design' && alt !== 'İlen Design' && alt !== '- ilen Design' && alt !== 'ilen Design') return alt;

  const name = typeof product.name === 'string' ? product.name.trim() : '';
  return name ? `${name} - İlen Design` : undefined;
};

const normalizeProductSnapshot = (product: Product): Product => {
  const seoImageAlt = normalizeProductSeoImageAlt(product);
  const categoryName = getProductPrimaryCategoryName(product);
  const categoryNames = getProductCategoryNames(product);
  const normalizedProduct = {
    ...product,
    ...(categoryName ? { category: product.category || categoryName, categoryName: product.categoryName || categoryName } : {}),
    ...(categoryNames.length > 0 ? { categoryNames } : {}),
    seoImageAlt,
  };

  return normalizedProduct;
};

const normalizeImageVariantFormat = (value: unknown): ImageVariantFormat | undefined =>
  value === 'avif' || value === 'webp' ? value : undefined;

const sanitizeLocalImageVariants = (value: unknown): ResponsiveImageVariant[] | undefined => {
  if (!Array.isArray(value)) return undefined;

  const variants = value
    .filter((variant) =>
      isRecord(variant) &&
      typeof variant.width === 'number' &&
      typeof variant.url === 'string' &&
      variant.url.startsWith('/') &&
      !variant.url.startsWith('//')
    )
    .map((variant) => ({
      width: (variant as Record<string, unknown>).width as number,
      url: (variant as Record<string, unknown>).url as string,
      format: normalizeImageVariantFormat((variant as Record<string, unknown>).format),
    }))
    .sort((a, b) => a.width - b.width);

  return variants.length > 0 ? variants : undefined;
};

const sanitizeImageVariants = (value: unknown): ResponsiveImageVariant[] | undefined => {
  if (!Array.isArray(value)) return undefined;

  const variants = value
    .filter((variant) =>
      isRecord(variant) &&
      typeof variant.width === 'number' &&
      typeof variant.url === 'string' &&
      variant.url.length > 0
    )
    .map((variant) => ({
      width: (variant as Record<string, unknown>).width as number,
      url: (variant as Record<string, unknown>).url as string,
      format: normalizeImageVariantFormat((variant as Record<string, unknown>).format),
    }))
    .sort((a, b) => a.width - b.width);

  return variants.length > 0 ? variants : undefined;
};

const sanitizeImageVariantMap = (
  value: unknown,
  allowedUrls?: string[]
): Record<string, ResponsiveImageVariant[]> | undefined => {
  if (!isRecord(value)) return undefined;
  const allowedUrlSet = allowedUrls ? new Set(allowedUrls.filter(Boolean)) : null;
  const variantsByUrl: Record<string, ResponsiveImageVariant[]> = {};

  Object.entries(value).forEach(([url, variants]) => {
    const normalizedUrl = url.trim();
    if (!normalizedUrl || (allowedUrlSet && !allowedUrlSet.has(normalizedUrl))) return;
    const sanitizedVariants = sanitizeImageVariants(variants);
    if (sanitizedVariants?.length) {
      variantsByUrl[normalizedUrl] = sanitizedVariants;
    }
  });

  return Object.keys(variantsByUrl).length > 0 ? variantsByUrl : undefined;
};

const sanitizeHeroBanners = (value: unknown): HeroBanner[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((banner): banner is HeroBanner =>
    isRecord(banner) &&
    typeof banner.id === 'string' &&
    (typeof banner.imageUrl === 'string' || banner.type === 'text')
  );
};

const sanitizeReviewAggregate = (value: unknown): Product['reviewAggregate'] | undefined => {
  if (!isRecord(value)) return undefined;
  const ratingCount = typeof value.ratingCount === 'number' ? Math.max(0, Math.floor(value.ratingCount)) : 0;
  const ratingAverage = typeof value.ratingAverage === 'number' ? Math.max(0, Math.min(5, value.ratingAverage)) : 0;
  if (ratingCount <= 0 || ratingAverage <= 0) return undefined;
  return {
    ratingCount,
    ratingAverage: Math.round(ratingAverage * 10) / 10,
  };
};

const sanitizeProductReviews = (value: unknown): Product['reviews'] | undefined => {
  if (!Array.isArray(value) || value.length === 0) return undefined;
  const reviews = value
    .filter((r): r is Record<string, unknown> =>
      isRecord(r) &&
      typeof r.authorName === 'string' && r.authorName.trim().length > 0 &&
      typeof r.rating === 'number' && r.rating >= 1 && r.rating <= 5 &&
      typeof r.comment === 'string' && r.comment.trim().length > 0
    )
    .map((r) => ({
      authorName: (r.authorName as string).trim(),
      rating: Math.round(r.rating as number),
      comment: (r.comment as string).trim(),
      ...(typeof r.title === 'string' && r.title.trim() ? { title: r.title.trim() } : {}),
      ...(typeof r.datePublished === 'string' && r.datePublished.trim() ? { datePublished: r.datePublished.trim() } : {}),
    }));
  return reviews.length > 0 ? reviews : undefined;
};

const sanitizeProducts = (value: unknown): Product[] => {
  if (!Array.isArray(value)) return [];

  return value
    .filter((product): product is Product =>
      isRecord(product) &&
      typeof product.id === 'string' &&
      typeof product.name === 'string' &&
      typeof product.price === 'number' &&
      typeof product.imageUrl === 'string'
    )
    .map(normalizeProductSnapshot)
    .map((product) => {
      const reviewAggregate = sanitizeReviewAggregate((product as { reviewAggregate?: unknown }).reviewAggregate);
      const reviews = sanitizeProductReviews((product as { reviews?: unknown }).reviews);
      return {
        ...product,
        ...(reviewAggregate ? { reviewAggregate } : {}),
        ...(reviews ? { reviews } : {}),
      };
    });
};

const sanitizeFaqs = (value: unknown): HomepageFaq[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((faq): faq is HomepageFaq =>
    isRecord(faq) &&
    typeof faq.id === 'string' &&
    typeof faq.question === 'string' &&
    typeof faq.answer === 'string'
  );
};

const sanitizeTestimonials = (value: unknown): HomepageTestimonial[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((testimonial): testimonial is HomepageTestimonial =>
    isRecord(testimonial) &&
    typeof testimonial.id === 'string' &&
    typeof testimonial.name === 'string' &&
    typeof testimonial.comment === 'string'
  );
};

const sanitizePortfolioItems = (value: unknown): HomepagePortfolioItem[] => {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> =>
      isRecord(item) &&
      typeof item.id === 'string' &&
      (typeof item.imageUrl === 'string' || typeof item.youtubeUrl === 'string')
    )
    .map((item, index) => {
      const imageUrl = typeof item.imageUrl === 'string' ? item.imageUrl : '';
      const gallery = Array.isArray(item.gallery)
        ? item.gallery.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
        : [];

      return {
        id: item.id as string,
        imageUrl,
        imageVariants: sanitizeImageVariants(item.imageVariants),
        gallery,
        galleryImageVariants: sanitizeImageVariantMap(item.galleryImageVariants, gallery),
        projectName: typeof item.projectName === 'string' ? item.projectName : '',
        category: typeof item.category === 'string' ? item.category : typeof item.caption === 'string' ? item.caption : '',
        location: typeof item.location === 'string' ? item.location : typeof item.clientLocation === 'string' ? item.clientLocation : '',
        year: typeof item.year === 'string' ? item.year : '',
        description: typeof item.description === 'string' ? item.description : '',
        caption: typeof item.caption === 'string' ? item.caption : typeof item.category === 'string' ? item.category : '',
        order: typeof item.order === 'number' ? item.order : index,
        youtubeUrl: typeof item.youtubeUrl === 'string' ? item.youtubeUrl : '',
      };
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));
};

const sanitizeAboutImages = (value: unknown): HomepageAboutImage[] => {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> =>
      isRecord(item) &&
      typeof item.id === 'string' &&
      typeof item.imageUrl === 'string' &&
      item.imageUrl.trim().length > 0 &&
      item.isActive !== false
    )
    .map((item, index) => ({
      id: item.id as string,
      imageUrl: item.imageUrl as string,
      imageVariants: sanitizeImageVariants(item.imageVariants),
      alt: typeof item.alt === 'string' ? item.alt : 'İlen Design hakkinda gorsel',
      order: typeof item.order === 'number' ? item.order : index,
      isActive: true,
    }))
    .sort((a, b) => (a.order || 0) - (b.order || 0));
};

const sanitizePromoPosters = (value: unknown): PromoPoster[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((poster): poster is PromoPoster =>
    isRecord(poster) &&
    typeof poster.id === 'string' &&
    (!hasOwn(poster, 'title') || typeof poster.title === 'string') &&
    poster.isActive !== false
  ).map((poster) => ({
    ...poster,
    imageVariants: sanitizeLocalImageVariants(poster.imageVariants),
    secondImageVariants: sanitizeLocalImageVariants(poster.secondImageVariants),
  }));
};

const sanitizeCategoryNames = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const categoryNames: string[] = [];
  value.forEach((category) => {
    if (typeof category !== 'string') return;
    const name = category.trim();
    if (!name || seen.has(name)) return;
    seen.add(name);
    categoryNames.push(name);
  });

  return categoryNames;
};

const hasOwn = (value: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

export const isHomepageNavbarTheme = (value: unknown): value is NavbarTheme =>
  typeof value === 'string' && (VALID_NAVBAR_THEMES as readonly string[]).includes(value);

const normalizeAnnouncementMode = (mode?: unknown): BannerAnimationMode => {
  if (mode === 'marqueeFast' || mode === 'marqueeSlow') return 'marquee';
  if (
    mode === 'marquee' ||
    mode === 'marqueeReverse' ||
    mode === 'marqueeSingle' ||
    mode === 'slider' ||
    mode === 'countdown'
  ) {
    return mode;
  }

  return 'marquee';
};

const normalizeAnnouncementSpeed = (speed?: unknown) =>
  typeof speed === 'number' && Number.isFinite(speed)
    ? Math.min(10, Math.max(1, Math.round(speed)))
    : 5;

export const sanitizeAnnouncementMessages = (value: unknown): TopBannerMessage[] => {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is Record<string, unknown> =>
      isRecord(item) &&
      typeof item.text === 'string' &&
      item.text.trim().length > 0
    )
    .map((item) => {
      const position: TopBannerMessage['position'] =
        item.position === 'left' || item.position === 'right' ? item.position : 'center';
      const message: TopBannerMessage = {
        text: String(item.text).trim(),
        position,
        animationMode: normalizeAnnouncementMode(item.animationMode),
        animationSpeed: normalizeAnnouncementSpeed(item.animationSpeed),
        isSticky: item.isSticky === true,
        order: typeof item.order === 'number' && Number.isFinite(item.order) ? item.order : 0,
      };

      if (typeof item.countdownEndsAt === 'string' && item.countdownEndsAt.trim()) {
        message.countdownEndsAt = item.countdownEndsAt;
      }

      return message;
    })
    .sort((a, b) => (a.order || 0) - (b.order || 0));
};

const isMobileOnlyHeroBanner = (banner: HeroBanner | null | undefined) => {
  const value = (banner as { showOnlyOnMobile?: unknown } | null | undefined)?.showOnlyOnMobile;
  return value === true || value === 'true';
};

const sanitizeHeroLayout = (value: unknown): HomepageHeroLayout =>
  value === 'slider' ? 'slider' : 'flex';

export const sanitizeHeroSliderSettings = (value: unknown): HomepageHeroSliderSettings => {
  if (!isRecord(value)) return DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS;
  const autoplayMs = typeof value.autoplayMs === 'number'
    ? Math.max(3000, Math.min(15000, value.autoplayMs))
    : DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS.autoplayMs;

  return {
    autoplayMs,
    showArrows: typeof value.showArrows === 'boolean' ? value.showArrows : true,
    showDots: typeof value.showDots === 'boolean' ? value.showDots : true,
    autoplayEnabled: typeof value.autoplayEnabled === 'boolean' ? value.autoplayEnabled : true,
  };
};

export const normalizeHomepageSnapshot = (value: unknown): HomepageSnapshot | null => {
  if (!isRecord(value)) return null;

  const heroBannersKnown = typeof value.heroBannersKnown === 'boolean'
    ? value.heroBannersKnown
    : hasOwn(value, 'heroBanners') && Array.isArray(value.heroBanners);
  const navbarTheme = isHomepageNavbarTheme(value.navbarTheme) ? value.navbarTheme : undefined;
  const announcementKnown = typeof value.announcementKnown === 'boolean'
    ? value.announcementKnown
    : hasOwn(value, 'announcementMessages') && Array.isArray(value.announcementMessages);
  const announcementMessages = sanitizeAnnouncementMessages(value.announcementMessages);
  const heroBanners = sanitizeHeroBanners(value.heroBanners);
  const promoPostersKnown = typeof value.promoPostersKnown === 'boolean'
    ? value.promoPostersKnown
    : hasOwn(value, 'promoPosters') && Array.isArray(value.promoPosters);
  const promoPosters = sanitizePromoPosters(value.promoPosters);
  const storiesKnown = typeof value.storiesKnown === 'boolean'
    ? value.storiesKnown
    : hasOwn(value, 'stories') && Array.isArray(value.stories);
  const stories = sanitizePromoPosters(value.stories);
  const faqsKnown = hasOwn(value, 'faqs') && Array.isArray(value.faqs);
  const faqs = sanitizeFaqs(value.faqs);
  const testimonialsKnown = hasOwn(value, 'testimonials') && Array.isArray(value.testimonials);
  const testimonials = sanitizeTestimonials(value.testimonials);
  const portfolioItemsKnown = typeof value.portfolioItemsKnown === 'boolean'
    ? value.portfolioItemsKnown
    : hasOwn(value, 'portfolioItems') && Array.isArray(value.portfolioItems);
  const portfolioItems = sanitizePortfolioItems(value.portfolioItems);
  const aboutImagesKnown = typeof value.aboutImagesKnown === 'boolean'
    ? value.aboutImagesKnown
    : hasOwn(value, 'aboutImages') && Array.isArray(value.aboutImages);
  const aboutImages = sanitizeAboutImages(value.aboutImages);
  const allProducts = sanitizeProducts(value.allProducts);
  const productCategories = sanitizeCategoryNames(value.productCategories);
  const homeProductsKnown = hasOwn(value, 'homeProducts') && isRecord(value.homeProducts);
  const rawHomeProducts = homeProductsKnown ? value.homeProducts as Record<string, unknown> : {};
  const homeProducts = homeProductsKnown
    ? {
        deals: sanitizeProducts(rawHomeProducts.deals),
        bestSellers: sanitizeProducts(rawHomeProducts.bestSellers),
        newArrivals: sanitizeProducts(rawHomeProducts.newArrivals),
      }
    : undefined;

  if (
    heroBanners.length === 0 &&
    !heroBannersKnown &&
    !navbarTheme &&
    !announcementKnown &&
    announcementMessages.length === 0 &&
    promoPosters.length === 0 &&
    !promoPostersKnown &&
    stories.length === 0 &&
    !storiesKnown &&
    faqs.length === 0 &&
    !faqsKnown &&
    testimonials.length === 0 &&
    !testimonialsKnown &&
    portfolioItems.length === 0 &&
    !portfolioItemsKnown &&
    aboutImages.length === 0 &&
    !aboutImagesKnown &&
    productCategories.length === 0 &&
    allProducts.length === 0 &&
    (!homeProducts || (
      homeProducts.deals.length === 0 &&
      homeProducts.bestSellers.length === 0 &&
      homeProducts.newArrivals.length === 0
    ))
  ) {
    return null;
  }

  return {
    version: typeof value.version === 'number' ? value.version : 1,
    updatedAt: value.updatedAt,
    generatedAt: value.generatedAt,
    layoutVerifiedAt: value.layoutVerifiedAt,
    navbarTheme,
    announcementKnown,
    announcementMessages,
    heroLayout: sanitizeHeroLayout(value.heroLayout),
    heroSliderSettings: sanitizeHeroSliderSettings(value.heroSliderSettings),
    heroBannersKnown,
    promoPostersKnown,
    faqsKnown,
    testimonialsKnown,
    productCategories,
    heroBanners,
    promoPosters,
    storiesKnown,
    stories,
    faqs,
    testimonials,
    portfolioItemsKnown,
    portfolioItems,
    aboutImagesKnown,
    aboutImages,
    allProducts,
    ...(homeProducts ? { homeProducts } : {}),
  };
};

const timestampToMillis = (value: unknown): number => {
  if (!value) return 0;

  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  if (typeof value === 'number') {
    return value > 1_000_000_000_000 ? value : value * 1000;
  }

  if (!isRecord(value)) return 0;

  const toMillis = value.toMillis;
  if (typeof toMillis === 'function') {
    try {
      const millis = toMillis.call(value);
      return typeof millis === 'number' && Number.isFinite(millis) ? millis : 0;
    } catch {
      return 0;
    }
  }

  const seconds = typeof value.seconds === 'number'
    ? value.seconds
    : typeof value._seconds === 'number'
      ? value._seconds
      : 0;
  const nanoseconds = typeof value.nanoseconds === 'number'
    ? value.nanoseconds
    : typeof value._nanoseconds === 'number'
      ? value._nanoseconds
      : 0;

  return seconds > 0 ? seconds * 1000 + Math.floor(nanoseconds / 1_000_000) : 0;
};

const snapshotFreshness = (snapshot: HomepageSnapshot | null | undefined) =>
  timestampToMillis(snapshot?.layoutVerifiedAt) ||
  timestampToMillis(snapshot?.updatedAt) ||
  timestampToMillis(snapshot?.generatedAt);

export const getHomepageSnapshotFreshness = snapshotFreshness;

export const isHomepageSnapshotLayoutFresh = (snapshot: HomepageSnapshot | null | undefined) => {
  const freshness = snapshotFreshness(snapshot);
  if (freshness <= 0) return false;

  const age = Date.now() - freshness;
  return age >= 0 && age <= HOMEPAGE_LAYOUT_KNOWN_MAX_AGE_MS;
};

const parseSnapshotJson = (text: string | null | undefined) => {
  if (!text) return null;
  try {
    return normalizeHomepageSnapshot(JSON.parse(text));
  } catch {
    return null;
  }
};

const isFirestorePermissionDeniedError = (error: unknown) => {
  const value = error as { code?: unknown; name?: unknown; message?: unknown } | null | undefined;
  return (
    value?.code === 'permission-denied' ||
    value?.name === 'FirebaseError' &&
      typeof value.message === 'string' &&
      value.message.includes('insufficient permissions')
  );
};

const readInlineHomepageSnapshot = () => {
  if (typeof document === 'undefined') return null;
  return parseSnapshotJson(document.getElementById(INLINE_SNAPSHOT_ID)?.textContent);
};

// DEV: localStorage snapshot cache'ini YOKSAY. Onceki dev/canli ziyaretlerden
// kalan bayat 'homepageSnapshot' anahtari, public/homepage-snapshot.json'dan
// (SSG kaynagi) farkli/fazla urun icerip listeyi kirletiyor ve o urunlerde 404
// uretiyordu. Dev'de tek dogruluk kaynagi inline + public JSON olsun. Production
// (Cloudflare) etkilenmez; orada cache + Firestore akisi aynen calisir.
const SKIP_LOCAL_SNAPSHOT_CACHE =
  typeof process !== 'undefined' && process.env?.NODE_ENV === 'development';

const readLocalHomepageSnapshot = () => {
  if (SKIP_LOCAL_SNAPSHOT_CACHE) return null;
  if (typeof localStorage === 'undefined') return null;
  try {
    return parseSnapshotJson(localStorage.getItem(SNAPSHOT_CACHE_KEY));
  } catch {
    return null;
  }
};

const memoizeReadCachedHomepageSnapshot = (snapshot: HomepageSnapshot | null) => {
  cachedHomepageSnapshotReadResult = {
    readAt: Date.now(),
    snapshot,
  };
  return snapshot;
};

const invalidateCachedHomepageSnapshotRead = () => {
  cachedHomepageSnapshotReadResult = null;
};

export const readCachedHomepageSnapshot = (): HomepageSnapshot | null => {
  const now = Date.now();
  if (
    cachedHomepageSnapshotReadResult &&
    now - cachedHomepageSnapshotReadResult.readAt >= 0 &&
    now - cachedHomepageSnapshotReadResult.readAt <= SNAPSHOT_READ_MEMO_TTL_MS
  ) {
    return cachedHomepageSnapshotReadResult.snapshot;
  }

  const inlineSnapshot = readInlineHomepageSnapshot();
  const localSnapshot = readLocalHomepageSnapshot();

  if (inlineSnapshot && localSnapshot) {
    const localFreshness = snapshotFreshness(localSnapshot);
    const inlineFreshness = snapshotFreshness(inlineSnapshot);
    return memoizeReadCachedHomepageSnapshot(
      localFreshness > 0 && localFreshness > inlineFreshness ? localSnapshot : inlineSnapshot
    );
  }

  return memoizeReadCachedHomepageSnapshot(inlineSnapshot || localSnapshot);
};

const hasSnapshotItems = (items: unknown) =>
  Array.isArray(items) && items.length > 0;

const fillSnapshotFallbackFields = (
  primary: HomepageSnapshot,
  fallback: HomepageSnapshot | null | undefined,
) => {
  if (!fallback) return primary;

  const nextSnapshot: HomepageSnapshot = { ...primary };
  if (!hasSnapshotItems(nextSnapshot.allProducts) && hasSnapshotItems(fallback.allProducts)) {
    nextSnapshot.allProducts = fallback.allProducts;
  }
  if (!nextSnapshot.homeProducts && fallback.homeProducts) {
    nextSnapshot.homeProducts = fallback.homeProducts;
  }
  if (!hasSnapshotItems(nextSnapshot.productCategories) && hasSnapshotItems(fallback.productCategories)) {
    nextSnapshot.productCategories = fallback.productCategories;
  }
  if (nextSnapshot.portfolioItemsKnown !== true && fallback.portfolioItemsKnown === true) {
    nextSnapshot.portfolioItemsKnown = true;
    nextSnapshot.portfolioItems = fallback.portfolioItems || [];
  }
  if (nextSnapshot.aboutImagesKnown !== true && fallback.aboutImagesKnown === true) {
    nextSnapshot.aboutImagesKnown = true;
    nextSnapshot.aboutImages = fallback.aboutImages || [];
  }

  return nextSnapshot;
};

const chooseHomepageSnapshot = (
  candidate: HomepageSnapshot | null | undefined,
  cachedSnapshot: HomepageSnapshot | null | undefined,
) => {
  if (candidate && cachedSnapshot) {
    const candidateFreshness = snapshotFreshness(candidate);
    const cachedFreshness = snapshotFreshness(cachedSnapshot);
    if (candidateFreshness > 0 && candidateFreshness >= cachedFreshness) {
      return fillSnapshotFallbackFields(candidate, cachedSnapshot);
    }
    return fillSnapshotFallbackFields(cachedSnapshot, candidate);
  }

  return candidate || cachedSnapshot || null;
};

let isHomepageSnapshotStorageListenerRegistered = false;

const notifyHomepageSnapshotCached = (snapshot: HomepageSnapshot) => {
  homepageSnapshotCacheListeners.forEach((listener) => {
    try {
      listener(snapshot);
    } catch {
      // Cache listeners must not break snapshot hydration.
    }
  });
};

const registerHomepageSnapshotStorageListener = () => {
  if (isHomepageSnapshotStorageListenerRegistered || typeof window === 'undefined') return;

  isHomepageSnapshotStorageListenerRegistered = true;
  subscribeToLocalStorageKey(SNAPSHOT_CACHE_KEY, (event) => {
    if (event.storageArea !== localStorage || event.key !== SNAPSHOT_CACHE_KEY) return;

    const snapshot = parseSnapshotJson(event.newValue);
    if (!snapshot) return;

    memoizeReadCachedHomepageSnapshot(snapshot);
    publicSnapshotPromise = null;
    firestoreSnapshotPromise = null;
    preloadHomepageHeroImages(snapshot);
    notifyHomepageSnapshotCached(snapshot);
  });
};

export const cacheHomepageSnapshot = (snapshot: HomepageSnapshot | null) => {
  if (!snapshot) return;
  try {
    const cachedSnapshot = readCachedHomepageSnapshot();
    const cachedFreshness = snapshotFreshness(cachedSnapshot);
    const nextFreshness = snapshotFreshness(snapshot);

    if (cachedSnapshot && cachedFreshness > 0 && nextFreshness > 0 && cachedFreshness > nextFreshness) {
      return;
    }

    writeJsonLocalStorageIfChanged(SNAPSHOT_CACHE_KEY, snapshot);
    memoizeReadCachedHomepageSnapshot(snapshot);
    publicSnapshotPromise = null;
    firestoreSnapshotPromise = null;
    notifyHomepageSnapshotCached(snapshot);
  } catch (err) {
    invalidateCachedHomepageSnapshotRead();
    if (!hasLoggedHomepageSnapshotCacheWriteError) {
      hasLoggedHomepageSnapshotCacheWriteError = true;
      console.warn('Homepage snapshot cache yazilamadi:', err);
    }
  }
};

export const onHomepageSnapshotCached = (listener: (snapshot: HomepageSnapshot) => void) => {
  registerHomepageSnapshotStorageListener();
  homepageSnapshotCacheListeners.add(listener);
  return () => {
    homepageSnapshotCacheListeners.delete(listener);
  };
};

// Layout "known" flag'leri artık freshness TTL'ine bağlı değil. Cache verisi varsa
// banner yüksekliği/poster yerleşimi gibi LAYOUT bilgileri her zaman güvenilir kabul
// edilir; aksi halde cache 60sn'den eskidiğinde fallback default yükseklikler kullanılıp
// Firestore gerçek değeri ile birlikte sayfa zıplamasi (CLS) yaşanıyor. Snapshot
// içeriği (banner sayısı/url) zaten fetchFirestoreHomepageSnapshot() ile arka planda
// tazeleniyor — bayat cache'in layout boyutlarını da yıktırması gereksiz.
export const snapshotHeroBannersKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.heroBannersKnown === true;

export const snapshotPromoPostersKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.promoPostersKnown === true;

// "Confirmed empty" = sadece Firestore'dan dogrulanan (layoutVerifiedAt yazilmis)
// snapshot'larda guvenilir. Inline/public JSON'dan gelen "heroBannersKnown=true,
// heroBanners=[]" gibi durumlarda layoutVerifiedAt henuz YOK; bunu "boş, kesin" diye
// kabul edip yer ayırmamak sayfa zıplamasi yaratiyor (Firestore'dan banner gelince
// hero birden eklenip altindaki bolumler kayiyor). Bu helper'lar "yer ayirayim mi"
// karari icin kullanilir; "known" helper'lari mevcut content fetch akisini bozmasin
// diye dokunulmadi.
export const snapshotHeroBannersConfirmedEmpty = (snapshot: HomepageSnapshot | null | undefined) => (
  snapshotHeroBannersKnown(snapshot) &&
  timestampToMillis(snapshot?.layoutVerifiedAt) > 0 &&
  (snapshot?.heroBanners?.length || 0) === 0
);

export const snapshotPromoPostersConfirmedEmpty = (snapshot: HomepageSnapshot | null | undefined) => (
  snapshotPromoPostersKnown(snapshot) &&
  timestampToMillis(snapshot?.layoutVerifiedAt) > 0 &&
  (snapshot?.promoPosters?.length || 0) === 0
);

export const snapshotNavbarTheme = (snapshot: HomepageSnapshot | null | undefined): NavbarTheme =>
  isHomepageNavbarTheme(snapshot?.navbarTheme) ? snapshot.navbarTheme : DEFAULT_NAVBAR_THEME;

export const snapshotAnnouncementKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.announcementKnown === true;

export const snapshotAnnouncementMessages = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshotAnnouncementKnown(snapshot) ? (snapshot?.announcementMessages || []) : null;

export const snapshotHasPublicShell = (snapshot: HomepageSnapshot | null | undefined) =>
  isHomepageNavbarTheme(snapshot?.navbarTheme) || snapshotAnnouncementKnown(snapshot);

const HERO_BANNER_HEIGHT_DEFAULT_DESKTOP = 560;
const HERO_BANNER_HEIGHT_DEFAULT_TABLET = 520;
const HERO_BANNER_HEIGHT_DEFAULT_MOBILE = 260;
const HERO_BANNER_HEIGHT_MIN = 220;
const HERO_BANNER_HEIGHT_MAX = 560;
const HERO_BANNER_HEIGHT_MAX_MOBILE = 320;

const clampHeroHeight = (value: number, fallback: number, max = HERO_BANNER_HEIGHT_MAX) => {
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.max(HERO_BANNER_HEIGHT_MIN, Math.min(max, Math.round(value)));
};

const isMobileOnlyBanner = (banner: HeroBanner | null | undefined) => {
  const value = (banner as { showOnlyOnMobile?: unknown } | null | undefined)?.showOnlyOnMobile;
  return value === true || value === 'true';
};

export const computeHeroReservedHeight = (
  banners: HeroBanner[] | undefined,
  isMobile: boolean,
  isTablet = false,
): number => {
  if (!banners || banners.length === 0) return 0;
  const visible = banners.filter((banner) => isMobile ? isMobileOnlyBanner(banner) : !isMobileOnlyBanner(banner));
  if (visible.length === 0) return 0;
  if (!isMobile && isTablet) return HERO_BANNER_HEIGHT_DEFAULT_TABLET;

  const heights = visible.map((banner) => {
    const raw = isMobile ? (banner as { mobileHeight?: unknown }).mobileHeight : (banner as { bannerHeight?: unknown }).bannerHeight;
    const numeric = Number(raw);
    return clampHeroHeight(
      numeric,
      isMobile ? HERO_BANNER_HEIGHT_DEFAULT_MOBILE : HERO_BANNER_HEIGHT_DEFAULT_DESKTOP,
      isMobile ? HERO_BANNER_HEIGHT_MAX_MOBILE : HERO_BANNER_HEIGHT_MAX
    );
  });

  return Math.max(...heights);
};

const POSTER_HEIGHT_DEFAULT = 168;
const POSTER_HEIGHT_DEFAULT_COMPACT = 152;
const POSTER_HEIGHT_MIN = 96;
const POSTER_HEIGHT_MAX = 360;

export const computePromoPostersReservedHeight = (
  posters: PromoPoster[] | undefined,
): number => {
  if (!posters || posters.length === 0) return 0;
  const active = posters.filter((poster) => poster.isActive !== false);
  if (active.length === 0) return 0;

  const heights = active.map((poster) => {
    const raw = Number(poster.posterHeight);
    if (Number.isFinite(raw) && raw > 0) {
      return Math.max(POSTER_HEIGHT_MIN, Math.min(POSTER_HEIGHT_MAX, Math.round(raw)));
    }
    const isCompact = poster.width === '1/4' || poster.width === '1/3' || !poster.width;
    return isCompact ? POSTER_HEIGHT_DEFAULT_COMPACT : POSTER_HEIGHT_DEFAULT;
  });

  return Math.max(...heights);
};

export const hasSnapshotHomeProducts = (snapshot: HomepageSnapshot | null | undefined) => {
  const products = snapshot?.homeProducts;
  return !!products && (
    (products.deals?.length || 0) > 0 ||
    (products.bestSellers?.length || 0) > 0 ||
    (products.newArrivals?.length || 0) > 0
  );
};

export const snapshotHomeProductsKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  !!snapshot?.homeProducts;

const isHomepagePath = () => {
  if (typeof window === 'undefined') return false;
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  return pathname === '/';
};

const clearHomepageHeroPreloads = () => {
  if (typeof document === 'undefined') return;
  document.querySelectorAll<HTMLLinkElement>('link[data-hero-preload]').forEach((link) => link.remove());
  lastHomepageHeroPreloadSignature = '';
};

const getSortedHeroImageVariants = (
  banner: NonNullable<HomepageSnapshot['heroBanners']>[number] | null | undefined,
  format?: ImageVariantFormat
) =>
  [...(banner?.imageVariants || [])]
    .filter((variant) => {
      if (!variant.url || variant.width <= 0) return false;
      const variantFormat = getImageVariantFormat(variant);
      return format ? variantFormat === format : variantFormat !== 'avif';
    })
    .sort((a, b) => a.width - b.width);

const getHomepageHeroPreloadRequest = (
  banner: NonNullable<HomepageSnapshot['heroBanners']>[number] | null | undefined
) => {
  const avifVariants = getSortedHeroImageVariants(banner, 'avif');
  const format: ImageVariantFormat | undefined = avifVariants.length > 0 ? 'avif' : undefined;
  const variants = format === 'avif' ? avifVariants : getSortedHeroImageVariants(banner);
  const srcSet = buildImageSrcSet(banner?.imageVariants, format);
  const imageSizes = srcSet ? getBannerImageSizes(banner?.width) : '';
  const preloadHref = variants[0]?.url || banner?.imageUrl || '';

  return {
    format,
    imageSizes,
    preloadHref,
    srcSet,
  };
};

export const preloadHomepageHeroImages = (snapshot: HomepageSnapshot | null | undefined) => {
  if (!isHomepagePath()) {
    clearHomepageHeroPreloads();
    return;
  }

  const heroBanners = snapshot?.heroBanners || [];
  const mobileBanner = heroBanners.find(isMobileOnlyHeroBanner) || heroBanners.find((banner) => !isMobileOnlyHeroBanner(banner));
  const desktopBanner = heroBanners.find((banner) => !isMobileOnlyHeroBanner(banner));

  const preloads = mobileBanner && mobileBanner === desktopBanner
    ? [{ banner: mobileBanner, preloadKey: 'hero', media: undefined }]
    : [
        { banner: mobileBanner, preloadKey: 'hero-mobile', media: HERO_MOBILE_MEDIA },
        { banner: desktopBanner, preloadKey: 'hero-desktop', media: HERO_DESKTOP_MEDIA },
      ];
  const signature = preloads
    .map(({ banner, preloadKey, media }) => getHomepageHeroPreloadSignature(banner, preloadKey, media))
    .join('|');

  if (signature === lastHomepageHeroPreloadSignature) return;
  lastHomepageHeroPreloadSignature = signature;

  const expectedKeys = new Set(preloads.map(({ preloadKey }) => preloadKey));
  document.querySelectorAll<HTMLLinkElement>('link[data-hero-preload]').forEach((link) => {
    const key = link.getAttribute('data-hero-preload');
    if (!key || !expectedKeys.has(key)) {
      link.remove();
    }
  });

  preloads.forEach(({ banner, preloadKey, media }) => {
    preloadHomepageHeroBannerImage(banner, preloadKey, media);
  });
};

export const preloadHomepageHeroImage = preloadHomepageHeroImages;

export const preloadHomepageHeroBannerImage = (
  banner: NonNullable<HomepageSnapshot['heroBanners']>[number] | null | undefined,
  preloadKey = 'hero',
  media?: string
) => {
  if (!isHomepagePath()) {
    clearHomepageHeroPreloads();
    return;
  }

  if (!banner?.imageUrl || banner.type === 'video' || banner.type === 'text') {
    document.querySelector<HTMLLinkElement>(`link[data-hero-preload="${preloadKey}"]`)?.remove();
    return;
  }
  const { format, imageSizes, preloadHref, srcSet } = getHomepageHeroPreloadRequest(banner);

  const absolutePreloadHref = new URL(preloadHref, window.location.href).href;
  const existing = document.querySelector<HTMLLinkElement>(`link[data-hero-preload="${preloadKey}"]`);
  if (
    existing?.href === absolutePreloadHref &&
    (existing.media || undefined) === media &&
    (existing.getAttribute('type') || '') === (format ? `image/${format}` : '') &&
    (existing.getAttribute('imagesrcset') || '') === (srcSet || '') &&
    (existing.getAttribute('imagesizes') || '') === (imageSizes || '')
  ) {
    return;
  }
  existing?.remove();

  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = preloadHref;
  link.setAttribute('fetchpriority', 'high');
  link.setAttribute('data-hero-preload', preloadKey);
  if (format) {
    link.type = `image/${format}`;
  }
  if (media) {
    link.media = media;
  }

  if (srcSet) {
    link.setAttribute('imagesrcset', srcSet);
    link.setAttribute('imagesizes', imageSizes);
  }

  document.head.appendChild(link);
};

const getHomepageHeroPreloadSignature = (
  banner: NonNullable<HomepageSnapshot['heroBanners']>[number] | null | undefined,
  preloadKey: string,
  media?: string
) => {
  if (!banner?.imageUrl || banner.type === 'video' || banner.type === 'text') {
    return `${preloadKey}:empty:${media || ''}`;
  }

  const { format, imageSizes, preloadHref, srcSet } = getHomepageHeroPreloadRequest(banner);

  return [
    preloadKey,
    media || '',
    format || '',
    preloadHref,
    srcSet,
    imageSizes,
  ].join('\u0001');
};

export const fetchPublicHomepageSnapshot = () => {
  if (!publicSnapshotPromise) {
    const cachedSnapshot = readCachedHomepageSnapshot();
    const inlineSnapshot = readInlineHomepageSnapshot();
    // Inline snapshot artik homeProducts tasimiyor (~52kB HTML tasarrufu).
    // Sadece hero/posters/announcement varsa fast path'i atla, /homepage-snapshot.json
    // dosyasini fetch et — products icin gerekli. Inline above-fold verisi initial
    // render icin zaten readCachedHomepageSnapshot uzerinden tuketiliyor.
    if (inlineSnapshot && snapshotHomeProductsKnown(inlineSnapshot)) {
      // Legacy: inline tam snapshot tasiyor — fast path.
      const snapshot = chooseHomepageSnapshot(inlineSnapshot, cachedSnapshot);
      cacheHomepageSnapshot(snapshot);
      preloadHomepageHeroImages(snapshot);
      publicSnapshotPromise = Promise.resolve(snapshot);
      return publicSnapshotPromise;
    }

    if (inlineSnapshot) {
      // Inline'i ilk paint icin cache'e seed et — hero/posters hemen kullanilsin.
      cacheHomepageSnapshot(inlineSnapshot);
      preloadHomepageHeroImages(inlineSnapshot);
    }

    publicSnapshotPromise = fetch(PUBLIC_SNAPSHOT_URL, { credentials: 'omit' })
      .then((response) => response.ok ? response.json() : null)
      .then(normalizeHomepageSnapshot)
      .then((publicSnapshot) => {
        const publicFreshness = snapshotFreshness(publicSnapshot);
        const cachedFreshness = snapshotFreshness(cachedSnapshot);
        const snapshot = publicFreshness > 0 && publicFreshness >= cachedFreshness
          ? publicSnapshot
          : chooseHomepageSnapshot(publicSnapshot, cachedSnapshot);

        cacheHomepageSnapshot(snapshot);
        preloadHomepageHeroImages(snapshot);
        return snapshot;
      })
      .catch(() => cachedSnapshot);
  }

  return publicSnapshotPromise;
};

export const fetchPublicHomepageSnapshotFile = () => {
  const cachedSnapshot = readCachedHomepageSnapshot();

  return fetch(PUBLIC_SNAPSHOT_URL, { credentials: 'omit' })
    .then((response) => response.ok ? response.json() : null)
    .then(normalizeHomepageSnapshot)
    .then((publicSnapshot) => {
      const publicFreshness = snapshotFreshness(publicSnapshot);
      const cachedFreshness = snapshotFreshness(cachedSnapshot);
      const snapshot = publicFreshness > 0 && publicFreshness >= cachedFreshness
        ? publicSnapshot
        : chooseHomepageSnapshot(publicSnapshot, cachedSnapshot);

      cacheHomepageSnapshot(snapshot);
      preloadHomepageHeroImages(snapshot);
      return snapshot;
    })
    .catch(() => cachedSnapshot);
};

// DEV: Local dev'de Firestore canli tazelemesini KAPATIRIZ. Aksi halde canli
// Firestore snapshot'i (layoutVerifiedAt: Date.now() ile her zaman "en taze")
// localStorage cache'ini ezip, repodaki public/homepage-snapshot.json'dan (SSG
// urun detay sayfalarinin uretildigi kaynak) FARKLI/FAZLA urun gosteriyordu.
// Sonuc: liste fazla urun gosterir ama o urunlerin /urun/[slug] SSG sayfasi
// olmadigi icin 404. Dev'de her sey public snapshot'a sadik kalsin diye no-op'a
// duser (public/cache snapshot doner). Production (Cloudflare Worker) etkilenmez.
const SKIP_FIRESTORE_SNAPSHOT_REFRESH =
  typeof process !== 'undefined' && process.env?.NODE_ENV === 'development';

export const fetchFirestoreHomepageSnapshot = (forceRefresh = false) => {
  if (SKIP_FIRESTORE_SNAPSHOT_REFRESH) {
    // Cache'lenmis (inline/public/localStorage) snapshot'a dus; Firestore'a gitme.
    return Promise.resolve(readCachedHomepageSnapshot());
  }

  if (forceRefresh) {
    firestoreSnapshotPromise = null;
  }

  if (!firestoreSnapshotPromise) {
    firestoreSnapshotPromise = Promise.all([
      import('firebase/firestore/lite'),
      import('./firebaseDbLite'),
      import('./firebaseAppCheck'),
    ])
      .then(([{ doc, getDoc }, { dbLite }, { ensureAppCheck }]) =>
        ensureAppCheck().then(() => getDoc(doc(dbLite, 'settings', 'homepageSnapshot')))
      )
      .then((snapshot) => {
        const normalizedSnapshot = snapshot.exists() ? normalizeHomepageSnapshot(snapshot.data()) : null;
        const verifiedSnapshot = normalizedSnapshot
          ? { ...normalizedSnapshot, layoutVerifiedAt: Date.now() }
          : null;
        cacheHomepageSnapshot(verifiedSnapshot);
        preloadHomepageHeroImages(verifiedSnapshot);
        return verifiedSnapshot;
      })
      .catch((err) => {
        if (!isFirestorePermissionDeniedError(err)) {
          console.warn('Homepage snapshot okunamadi:', err);
        }
        return readCachedHomepageSnapshot();
      });
  }

  return firestoreSnapshotPromise;
};

export const warmHomepageSnapshot = () => {
  const cached = readCachedHomepageSnapshot();
  preloadHomepageHeroImages(cached);
  void fetchPublicHomepageSnapshot();
};

const waitForHomepageSnapshotTimeout = (timeoutMs: number) =>
  new Promise<null>((resolve) => {
    window.setTimeout(() => resolve(null), timeoutMs);
  });

export const bootstrapHomepageSnapshot = async (firestoreTimeoutMs = 1800) => {
  const cached = readCachedHomepageSnapshot();
  preloadHomepageHeroImages(cached);

  const publicSnapshot = await fetchPublicHomepageSnapshot().catch(() => cached);
  const firestoreSnapshot = await Promise.race([
    fetchFirestoreHomepageSnapshot(true),
    waitForHomepageSnapshotTimeout(firestoreTimeoutMs),
  ]).catch(() => null);

  const snapshot = chooseHomepageSnapshot(firestoreSnapshot, publicSnapshot || cached);
  preloadHomepageHeroImages(snapshot);
  return snapshot;
};
