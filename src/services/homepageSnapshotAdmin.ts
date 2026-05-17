import { deleteField, doc, serverTimestamp, setDoc } from 'firebase/firestore/lite';
import { getFunctions, httpsCallable } from 'firebase/functions';
import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { NavbarTheme, TopBannerMessage } from '../components/layout/appHeaderTypes';
import type { Product, ProductCategory } from '../types';
import { RESERVED_PRODUCT_FILTER_CATEGORIES } from '../constants/productCategories';
import { normalizeProductCardMessages } from '../utils/productCardMessages';
import { app } from './firebaseApp';
import { ensureAppCheck } from './firebaseAppCheck';
import { db } from './firebaseDb';
import {
  cacheHomepageSnapshot,
  readCachedHomepageSnapshot,
  sanitizeAnnouncementMessages,
  type HomepageSnapshot,
  type HomepageHeroLayout,
  type HomepageHeroSliderSettings,
  type HomepageStorySettings,
  type HomepageStory,
  type HomepageFaq,
  type HomepageTestimonial,
} from './homepageSnapshot';

const SNAPSHOT_PRODUCT_LIMIT = 8;
const SNAPSHOT_HERO_LIMIT = 8;
const SNAPSHOT_STORY_LIMIT = 12;
const SNAPSHOT_PUBLIC_CONTENT_LIMIT = 20;
const SNAPSHOT_ANNOUNCEMENT_LIMIT = 8;

interface SnapshotPatchCallableRequest {
  patch: Partial<HomepageSnapshot>;
  removeAllProducts?: boolean;
}

interface SnapshotPatchCallableResponse {
  success: boolean;
  updatedKeys?: string[];
}

const writeHomepageSnapshotPatchCallable = httpsCallable<
  SnapshotPatchCallableRequest,
  SnapshotPatchCallableResponse
>(
  getFunctions(app, 'europe-west1'),
  'writeHomepageSnapshotPatch'
);

const isCallableEligibleError = (err: unknown) => {
  const value = err as { code?: unknown; name?: unknown; message?: unknown } | null | undefined;
  if (!value) return false;

  if (value.code === 'permission-denied') return true;

  if (typeof value.message === 'string') {
    const message = value.message.toLowerCase();
    if (message.includes('insufficient permissions')) return true;
    if (message.includes('permission_denied')) return true;
  }

  return false;
};

const sortByOrder = <T extends { order?: number }>(items: T[]) =>
  [...items].sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));

const timestampToMillis = (value: Product['createdAt']) => {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  return value.seconds * 1000 + Math.floor(value.nanoseconds / 1_000_000);
};

const isDiscountedProduct = (product: Product) => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const isFeaturedDealProduct = (product: Product) => {
  if (typeof product.isFeaturedDeal === 'boolean') return product.isFeaturedDeal;
  return isDiscountedProduct(product);
};

const stripUndefined = <T,>(value: T): T => {
  if (Array.isArray(value)) {
    return value
      .map((item) => stripUndefined(item))
      .filter((item) => item !== undefined) as T;
  }

  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefined(item)])
    ) as T;
  }

  return value;
};

const compactProductCustomBadges = (badges: Product['customBadges']): Product['customBadges'] =>
  (badges || [])
    .filter((badge) => badge?.id && badge?.label)
    .slice(0, 10)
    .map((badge) => stripUndefined({
      id: badge.id,
      label: badge.label,
      shortLabel: badge.shortLabel,
      enabled: badge.enabled,
      cardPlacement: badge.cardPlacement,
      detailPlacement: badge.detailPlacement,
      bgColor: badge.bgColor,
      textColor: badge.textColor,
      borderColor: badge.borderColor,
      darkBgColor: badge.darkBgColor,
      darkTextColor: badge.darkTextColor,
      darkBorderColor: badge.darkBorderColor,
      fontSize: badge.fontSize,
      fontWeight: badge.fontWeight,
      borderRadius: badge.borderRadius,
      paddingX: badge.paddingX,
      paddingY: badge.paddingY,
      uppercase: badge.uppercase,
      showDot: badge.showDot,
      showIcon: (badge as { showIcon?: unknown }).showIcon,
    }));

const compactProduct = (product: Product): Product => stripUndefined({
  id: product.id,
  name: product.name,
  description: product.description || '',
  price: product.price,
  oldPrice: product.oldPrice,
  discount: product.discount,
  imageUrl: product.imageUrl,
  imageVariants: product.imageVariants || [],
  imageObjectPosition: product.imageObjectPosition,
  imageObjectPositionMobile: product.imageObjectPositionMobile,
  gallery: product.gallery || [],
  galleryObjectPositions: product.galleryObjectPositions || [],
  galleryObjectPositionsMobile: product.galleryObjectPositionsMobile || [],
  category: product.category,
  categoryId: product.categoryId,
  categoryName: product.categoryName || product.category,
  isBestSeller: product.isBestSeller || false,
  isNewArrival: product.isNewArrival || false,
  isFeaturedDeal: typeof product.isFeaturedDeal === 'boolean' ? product.isFeaturedDeal : undefined,
  isLowStock: product.isLowStock || false,
  isActive: product.isActive !== false,
  isPriceDropped: product.isPriceDropped || false,
  cardBadgeVisibility: product.cardBadgeVisibility,
  systemBadgeSettings: product.systemBadgeSettings,
  customBadges: compactProductCustomBadges(product.customBadges),
  cardMessages: normalizeProductCardMessages(product.cardMessages),
  seoTitle: product.seoTitle,
  seoDescription: product.seoDescription,
  seoSlug: product.seoSlug,
  seoImageAlt: product.seoImageAlt,
  seoKeywords: product.seoKeywords,
  seoNoIndex: product.seoNoIndex || false,
  sku: product.sku,
  brand: product.brand,
  isAvailable: product.isAvailable !== false,
  order: typeof product.order === 'number' ? product.order : 9999,
});

const compactHeroBanner = (banner: HeroBanner): HeroBanner => {
  const compact = { ...banner };
  delete (compact as Record<string, unknown>).createdAt;
  delete (compact as Record<string, unknown>).updatedAt;
  return stripUndefined(compact);
};

const compactStory = (story: HomepageStory): HomepageStory => stripUndefined({
  id: story.id,
  title: story.title || '',
  imageUrl: story.imageUrl || '',
  thumbnailUrl: story.thumbnailUrl || '',
  thumbnailVariants: story.thumbnailVariants || [],
  thumbnailObjectPosition: story.thumbnailObjectPosition,
  thumbnailObjectPositionMobile: story.thumbnailObjectPositionMobile,
  items: Array.isArray(story.items)
    ? story.items.map((item) => ({
        type: item.type || 'image',
        url: item.url || '',
      })).filter((item) => item.url)
    : [],
  order: typeof story.order === 'number' ? story.order : 9999,
});

const compactFaq = (faq: HomepageFaq): HomepageFaq => stripUndefined({
  id: faq.id,
  question: faq.question || '',
  answer: faq.answer || '',
  order: typeof faq.order === 'number' ? faq.order : 9999,
});

const compactTestimonial = (testimonial: HomepageTestimonial): HomepageTestimonial => stripUndefined({
  id: testimonial.id,
  name: testimonial.name || '',
  role: testimonial.role || '',
  comment: testimonial.comment || '',
  rating: typeof testimonial.rating === 'number' ? testimonial.rating : 5,
  order: typeof testimonial.order === 'number' ? testimonial.order : 9999,
});

const cacheHomepageSnapshotPatch = (
  patch: Partial<HomepageSnapshot>,
  options: { removeAllProducts?: boolean } = {}
) => {
  const cached = readCachedHomepageSnapshot();
  const nextSnapshot: HomepageSnapshot = {
    version: 1,
    ...cached,
    ...patch,
    updatedAt: new Date().toISOString(),
  };

  if (options.removeAllProducts) {
    delete nextSnapshot.allProducts;
  }

  cacheHomepageSnapshot(nextSnapshot);
};

export const writeHomepageSnapshotPatch = async (
  patch: Partial<HomepageSnapshot>,
  options: { removeAllProducts?: boolean } = {}
) => {
  const sanitizedPatch = stripUndefined(patch);
  cacheHomepageSnapshotPatch(sanitizedPatch, options);

  const shouldRemoveAllProducts = options.removeAllProducts === true;
  const directPayload: Record<string, unknown> = {
    version: 1,
    ...sanitizedPatch,
    updatedAt: serverTimestamp(),
  };
  if (shouldRemoveAllProducts) {
    directPayload.allProducts = deleteField();
  }

  try {
    await setDoc(
      doc(db, 'settings', 'homepageSnapshot'),
      directPayload,
      { merge: true }
    );
  } catch (err) {
    if (!isCallableEligibleError(err)) throw err;

    await ensureAppCheck();
    await writeHomepageSnapshotPatchCallable({
      patch: sanitizedPatch,
      removeAllProducts: shouldRemoveAllProducts,
    });
  }
};

export const buildHomepageProductSnapshot = (products: Product[]): Partial<HomepageSnapshot> => {
  const activeProducts = products.filter((product) => product.isActive !== false);
  const orderedProducts = sortByOrder(activeProducts);

  const deals = orderedProducts
    .filter(isFeaturedDealProduct)
    .slice(0, SNAPSHOT_PRODUCT_LIMIT)
    .map(compactProduct);

  const bestSellers = orderedProducts
    .filter((product) => product.isBestSeller)
    .slice(0, SNAPSHOT_PRODUCT_LIMIT)
    .map(compactProduct);

  const newArrivals = [...activeProducts]
    .filter((product) => product.isNewArrival)
    .sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt))
    .slice(0, SNAPSHOT_PRODUCT_LIMIT)
    .map(compactProduct);

  return {
    homeProducts: { deals, bestSellers, newArrivals },
  };
};

export const writeHomepageProductSnapshot = async (products: Product[]) => {
  await writeHomepageSnapshotPatch(buildHomepageProductSnapshot(products), { removeAllProducts: true });
};

export const buildHomepageCategorySnapshot = (categories: ProductCategory[]): Partial<HomepageSnapshot> => {
  const seen = new Set<string>(RESERVED_PRODUCT_FILTER_CATEGORIES);
  const productCategories = sortByOrder(categories)
    .filter((category) => category.isActive !== false)
    .map((category) => category.name.trim())
    .filter((name) => {
      if (!name || seen.has(name)) return false;
      seen.add(name);
      return true;
    });

  return { productCategories };
};

export const writeHomepageCategorySnapshot = async (categories: ProductCategory[]) => {
  await writeHomepageSnapshotPatch(buildHomepageCategorySnapshot(categories));
};

export const writeHomepageNavbarThemeSnapshot = async (navbarTheme: NavbarTheme) => {
  await writeHomepageSnapshotPatch({ navbarTheme });
};

export const writeHomepageAnnouncementSnapshot = async (announcementMessages: TopBannerMessage[]) => {
  await writeHomepageSnapshotPatch({
    announcementKnown: true,
    announcementMessages: sanitizeAnnouncementMessages(announcementMessages).slice(0, SNAPSHOT_ANNOUNCEMENT_LIMIT),
  });
};

export const buildHomepageHeroSnapshot = (
  heroBanners: HeroBanner[],
  heroLayout?: HomepageHeroLayout,
  heroSliderSettings?: HomepageHeroSliderSettings
): Partial<HomepageSnapshot> => {
  const sortedHeroBanners = sortByOrder(heroBanners)
    .slice(0, SNAPSHOT_HERO_LIMIT)
    .map(compactHeroBanner);

  return {
    heroBanners: sortedHeroBanners,
    heroBannersKnown: true,
    ...(heroLayout ? { heroLayout } : {}),
    ...(heroSliderSettings ? { heroSliderSettings } : {}),
  };
};

export const writeHomepageHeroSnapshot = async (
  heroBanners: HeroBanner[],
  heroLayout?: HomepageHeroLayout,
  heroSliderSettings?: HomepageHeroSliderSettings
) => {
  await writeHomepageSnapshotPatch(buildHomepageHeroSnapshot(heroBanners, heroLayout, heroSliderSettings));
};

export const buildHomepageStorySnapshot = (stories: HomepageStory[]): Partial<HomepageSnapshot> => {
  const sortedStories = sortByOrder(stories)
    .slice(0, SNAPSHOT_STORY_LIMIT)
    .map(compactStory);

  return { stories: sortedStories, storiesKnown: true };
};

export const writeHomepageStorySnapshot = async (stories: HomepageStory[]) => {
  await writeHomepageSnapshotPatch(buildHomepageStorySnapshot(stories));
};

export const writeHomepageStorySettingsSnapshot = async (storySettings: HomepageStorySettings) => {
  await writeHomepageSnapshotPatch({ storySettings });
};

export const buildHomepageFaqSnapshot = (faqs: HomepageFaq[]): Partial<HomepageSnapshot> => {
  const sortedFaqs = sortByOrder(faqs)
    .filter((faq) => faq.question && faq.answer)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactFaq);

  return { faqs: sortedFaqs, faqsKnown: true };
};

export const writeHomepageFaqSnapshot = async (faqs: HomepageFaq[]) => {
  await writeHomepageSnapshotPatch(buildHomepageFaqSnapshot(faqs));
};

export const buildHomepageTestimonialSnapshot = (testimonials: HomepageTestimonial[]): Partial<HomepageSnapshot> => {
  const sortedTestimonials = sortByOrder(testimonials)
    .filter((testimonial) => testimonial.name && testimonial.comment)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactTestimonial);

  return { testimonials: sortedTestimonials, testimonialsKnown: true };
};

export const writeHomepageTestimonialSnapshot = async (testimonials: HomepageTestimonial[]) => {
  await writeHomepageSnapshotPatch(buildHomepageTestimonialSnapshot(testimonials));
};
