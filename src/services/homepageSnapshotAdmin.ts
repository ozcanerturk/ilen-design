import { deleteField, doc, serverTimestamp, setDoc } from 'firebase/firestore/lite';
import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { NavbarTheme, TopBannerMessage } from '../components/layout/appHeaderTypes';
import type { Product, ProductCategory } from '../types';
import { RESERVED_PRODUCT_FILTER_CATEGORIES } from '../constants/productCategories';
import { getProductCategoryIds, getProductCategoryNames, getProductPrimaryCategoryName } from '../utils/productCategoryFields';
import { getProductColorDisplay } from '../utils/productColor';
import { normalizeProductCardMessages } from '../utils/productCardMessages';
import { db } from './firebaseDb';
import {
  cacheHomepageSnapshot,
  readCachedHomepageSnapshot,
  sanitizeAnnouncementMessages,
  type HomepageSnapshot,
  type HomepageHeroLayout,
  type HomepageHeroSliderSettings,
  type HomepageFaq,
  type HomepageTestimonial,
} from './homepageSnapshot';

const SNAPSHOT_PRODUCT_LIMIT = 8;
const SNAPSHOT_HERO_LIMIT = 8;
const SNAPSHOT_PUBLIC_CONTENT_LIMIT = 20;
const SNAPSHOT_ANNOUNCEMENT_LIMIT = 8;

const sortByOrder = <T extends { order?: number }>(items: T[]) =>
  [...items].sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));

// Anasayfa vitrin bolumu siralamasi: BOLUM-BAZLI order alani (dealsOrder /
// bestSellersOrder / newArrivalsOrder) varsa onu, yoksa genel `order`a duser.
// Boylece her bolum bagimsiz siralanir ama hicbir bolum-order tanimlanmamissa
// eski (genel order) davranis aynen surer.
const sectionOrderValue = (product: Product, key: keyof Product) => {
  const sectionOrder = product[key];
  if (typeof sectionOrder === 'number' && Number.isFinite(sectionOrder)) return sectionOrder;
  return typeof product.order === 'number' ? product.order : 9999;
};

const sortBySectionOrder = (products: Product[], key: keyof Product) =>
  [...products].sort((a, b) => sectionOrderValue(a, key) - sectionOrderValue(b, key));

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

const compactProductCardMessages = (messages: Product['cardMessages']): Product['cardMessages'] => {
  const normalizedMessages = normalizeProductCardMessages(messages);
  return normalizedMessages.length > 0 ? normalizedMessages : undefined;
};

const compactProductReviews = (reviews: Product['reviews']): Product['reviews'] | undefined => {
  if (!Array.isArray(reviews) || reviews.length === 0) return undefined;
  const compactReviews = reviews
    .filter((review) =>
      typeof review?.authorName === 'string' &&
      review.authorName.trim() &&
      typeof review?.comment === 'string' &&
      review.comment.trim() &&
      typeof review?.rating === 'number' &&
      review.rating >= 1 &&
      review.rating <= 5
    )
    .slice(0, 5)
    .map((review) => stripUndefined({
      authorName: review.authorName.trim(),
      rating: Math.round(review.rating),
      comment: review.comment.trim(),
      title: review.title?.trim() || undefined,
      datePublished: review.datePublished?.trim() || undefined,
    }));

  return compactReviews.length > 0 ? compactReviews : undefined;
};

const compactProduct = (product: Product): Product => {
  const categoryName = getProductPrimaryCategoryName(product);
  const productColor = getProductColorDisplay(product.colorName, product.colorHex);
  return stripUndefined({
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
  category: categoryName,
  categoryId: product.categoryId,
  categoryName,
  categoryIds: getProductCategoryIds(product),
  categoryNames: getProductCategoryNames(product),
  colorId: product.colorId,
  colorName: productColor?.name,
  colorHex: productColor?.hex,
  isBestSeller: product.isBestSeller || false,
  isNewArrival: product.isNewArrival || false,
  isFeaturedDeal: typeof product.isFeaturedDeal === 'boolean' ? product.isFeaturedDeal : undefined,
  isLowStock: product.isLowStock || false,
  isActive: product.isActive !== false,
  isPriceDropped: product.isPriceDropped || false,
  cardBadgeVisibility: product.cardBadgeVisibility,
  systemBadgeSettings: product.systemBadgeSettings,
  customBadges: compactProductCustomBadges(product.customBadges),
  cardMessages: compactProductCardMessages(product.cardMessages),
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
  dealsOrder: typeof product.dealsOrder === 'number' ? product.dealsOrder : undefined,
  bestSellersOrder: typeof product.bestSellersOrder === 'number' ? product.bestSellersOrder : undefined,
  newArrivalsOrder: typeof product.newArrivalsOrder === 'number' ? product.newArrivalsOrder : undefined,
  reviewAggregate: product.reviewAggregate,
  reviews: compactProductReviews(product.reviews),
  });
};

const compactHeroBanner = (banner: HeroBanner): HeroBanner => {
  const compact = { ...banner };
  delete (compact as Record<string, unknown>).createdAt;
  delete (compact as Record<string, unknown>).updatedAt;
  return stripUndefined(compact);
};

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
  date: testimonial.date || '',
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

  await setDoc(
    doc(db, 'settings', 'homepageSnapshot'),
    directPayload,
    { merge: true }
  );
};

export const buildHomepageProductSnapshot = (products: Product[]): Partial<HomepageSnapshot> => {
  const activeProducts = products.filter((product) => product.isActive !== false);

  // Her bolum KENDI siralama alaniyla siralanir (sortBySectionOrder, yoksa genel
  // order'a duser) -> admin'de bolumler bagimsiz surukle-birak ile siralanabilir.
  const deals = sortBySectionOrder(activeProducts.filter(isFeaturedDealProduct), 'dealsOrder')
    .slice(0, SNAPSHOT_PRODUCT_LIMIT)
    .map(compactProduct);

  const bestSellers = sortBySectionOrder(activeProducts.filter((product) => product.isBestSeller), 'bestSellersOrder')
    .slice(0, SNAPSHOT_PRODUCT_LIMIT)
    .map(compactProduct);

  // Yeni Gelenler: admin BIR kez bile bolum-siralamasi yaptiysa (en az bir urunde
  // newArrivalsOrder tanimli) o siralamaya uyulur; aksi halde eski varsayilan
  // (createdAt'e gore en yeni once) korunur.
  const newArrivalProducts = activeProducts.filter((product) => product.isNewArrival);
  const hasManualNewArrivalsOrder = newArrivalProducts.some(
    (product) => typeof product.newArrivalsOrder === 'number'
  );
  const newArrivals = (hasManualNewArrivalsOrder
    ? sortBySectionOrder(newArrivalProducts, 'newArrivalsOrder')
    : [...newArrivalProducts].sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt)))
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
