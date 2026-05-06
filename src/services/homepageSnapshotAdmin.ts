import { deleteField, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { Product } from '../types';
import { db } from './firebaseDb';
import {
  cacheHomepageSnapshot,
  readCachedHomepageSnapshot,
  type HomepageSnapshot,
  type HomepageHeroLayout,
  type HomepageHeroSliderSettings,
  type HomepageStorySettings,
  type PromoPoster,
  type HomepageStory,
  type HomepageFaq,
  type HomepageTestimonial,
} from './homepageSnapshot';

const SNAPSHOT_PRODUCT_LIMIT = 8;
const SNAPSHOT_HERO_LIMIT = 8;
const SNAPSHOT_POSTER_LIMIT = 6;
const SNAPSHOT_STORY_LIMIT = 12;
const SNAPSHOT_PUBLIC_CONTENT_LIMIT = 20;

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

const compactProduct = (product: Product): Product => stripUndefined({
  id: product.id,
  name: product.name,
  description: product.description || '',
  price: product.price,
  oldPrice: product.oldPrice,
  discount: product.discount,
  imageUrl: product.imageUrl,
  imageVariants: product.imageVariants || [],
  gallery: product.gallery || [],
  category: product.category,
  categoryId: product.categoryId,
  categoryName: product.categoryName || product.category,
  isBestSeller: product.isBestSeller || false,
  isNewArrival: product.isNewArrival || false,
  isLowStock: product.isLowStock || false,
  isActive: product.isActive !== false,
  isPriceDropped: product.isPriceDropped || false,
  cardBadgeVisibility: product.cardBadgeVisibility,
  systemBadgeSettings: product.systemBadgeSettings,
  customBadges: product.customBadges || [],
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
  return stripUndefined(compact);
};

const compactPromoPoster = (poster: PromoPoster): PromoPoster => {
  const compact = { ...poster };
  delete (compact as Record<string, unknown>).createdAt;
  delete (compact as Record<string, unknown>).updatedAt;
  return stripUndefined(compact);
};

const compactStory = (story: HomepageStory): HomepageStory => stripUndefined({
  id: story.id,
  title: story.title || '',
  imageUrl: story.imageUrl || '',
  thumbnailUrl: story.thumbnailUrl || '',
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

const writeHomepageSnapshotPatch = async (
  patch: Partial<HomepageSnapshot>,
  options: { removeAllProducts?: boolean } = {}
) => {
  cacheHomepageSnapshotPatch(patch, options);

  await setDoc(
    doc(db, 'settings', 'homepageSnapshot'),
    {
      version: 1,
      ...patch,
      ...(options.removeAllProducts ? { allProducts: deleteField() } : {}),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
};

export const buildHomepageProductSnapshot = (products: Product[]) => {
  const activeProducts = products.filter((product) => product.isActive !== false);
  const orderedProducts = sortByOrder(activeProducts);

  const deals = orderedProducts
    .filter(isDiscountedProduct)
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
  const { homeProducts } = buildHomepageProductSnapshot(products);
  await writeHomepageSnapshotPatch({ homeProducts }, { removeAllProducts: true });
};

export const writeHomepageHeroSnapshot = async (
  heroBanners: HeroBanner[],
  heroLayout?: HomepageHeroLayout,
  heroSliderSettings?: HomepageHeroSliderSettings
) => {
  const sortedHeroBanners = sortByOrder(heroBanners)
    .slice(0, SNAPSHOT_HERO_LIMIT)
    .map(compactHeroBanner);

  await writeHomepageSnapshotPatch({
    heroBanners: sortedHeroBanners,
    ...(heroLayout ? { heroLayout } : {}),
    ...(heroSliderSettings ? { heroSliderSettings } : {}),
  });
};

export const writeHomepagePromoPosterSnapshot = async (promoPosters: PromoPoster[]) => {
  const sortedPromoPosters = sortByOrder(promoPosters)
    .filter((poster) => poster.isActive !== false)
    .slice(0, SNAPSHOT_POSTER_LIMIT)
    .map(compactPromoPoster);

  await writeHomepageSnapshotPatch({ promoPosters: sortedPromoPosters });
};

export const writeHomepageStorySnapshot = async (stories: HomepageStory[]) => {
  const sortedStories = sortByOrder(stories)
    .slice(0, SNAPSHOT_STORY_LIMIT)
    .map(compactStory);

  await writeHomepageSnapshotPatch({ stories: sortedStories, storiesKnown: true });
};

export const writeHomepageStorySettingsSnapshot = async (storySettings: HomepageStorySettings) => {
  await writeHomepageSnapshotPatch({ storySettings });
};

export const writeHomepageFaqSnapshot = async (faqs: HomepageFaq[]) => {
  const sortedFaqs = sortByOrder(faqs)
    .filter((faq) => faq.question && faq.answer)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactFaq);

  await writeHomepageSnapshotPatch({ faqs: sortedFaqs, faqsKnown: true });
};

export const writeHomepageTestimonialSnapshot = async (testimonials: HomepageTestimonial[]) => {
  const sortedTestimonials = sortByOrder(testimonials)
    .filter((testimonial) => testimonial.name && testimonial.comment)
    .slice(0, SNAPSHOT_PUBLIC_CONTENT_LIMIT)
    .map(compactTestimonial);

  await writeHomepageSnapshotPatch({ testimonials: sortedTestimonials, testimonialsKnown: true });
};
