import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { Product } from '../types';
import { db } from './firebaseDb';
import {
  cacheHomepageSnapshot,
  readCachedHomepageSnapshot,
  type HomepageSnapshot,
  type HomepageStory,
} from './homepageSnapshot';

const SNAPSHOT_PRODUCT_LIMIT = 8;
const SNAPSHOT_HERO_LIMIT = 8;
const SNAPSHOT_STORY_LIMIT = 12;

const sortByOrder = <T extends { order?: number }>(items: T[]) =>
  [...items].sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));

const isDiscountedProduct = (product: Product) => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const stripUndefined = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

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
  isBestSeller: product.isBestSeller || false,
  isNewArrival: product.isNewArrival || false,
  isLowStock: product.isLowStock || false,
  isActive: product.isActive !== false,
  isPriceDropped: product.isPriceDropped || false,
  cardBadgeVisibility: product.cardBadgeVisibility,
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

const cacheHomepageSnapshotPatch = (patch: Partial<HomepageSnapshot>) => {
  const cached = readCachedHomepageSnapshot();
  cacheHomepageSnapshot({
    version: 1,
    ...cached,
    ...patch,
    updatedAt: new Date().toISOString(),
  });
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
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
    .slice(0, SNAPSHOT_PRODUCT_LIMIT)
    .map(compactProduct);

  return { deals, bestSellers, newArrivals };
};

export const writeHomepageProductSnapshot = async (products: Product[]) => {
  const homeProducts = buildHomepageProductSnapshot(products);

  await setDoc(
    doc(db, 'settings', 'homepageSnapshot'),
    {
      version: 1,
      homeProducts,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  cacheHomepageSnapshotPatch({ homeProducts });
};

export const writeHomepageHeroSnapshot = async (heroBanners: HeroBanner[]) => {
  const sortedHeroBanners = sortByOrder(heroBanners)
    .slice(0, SNAPSHOT_HERO_LIMIT)
    .map(compactHeroBanner);

  await setDoc(
    doc(db, 'settings', 'homepageSnapshot'),
    {
      version: 1,
      heroBanners: sortedHeroBanners,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  cacheHomepageSnapshotPatch({ heroBanners: sortedHeroBanners });
};

export const writeHomepageStorySnapshot = async (stories: HomepageStory[]) => {
  const sortedStories = sortByOrder(stories)
    .slice(0, SNAPSHOT_STORY_LIMIT)
    .map(compactStory);

  await setDoc(
    doc(db, 'settings', 'homepageSnapshot'),
    {
      version: 1,
      stories: sortedStories,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  cacheHomepageSnapshotPatch({ stories: sortedStories, storiesKnown: true });
};
