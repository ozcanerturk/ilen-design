import type { HeroBanner } from '../components/admin/AdminHeroBanners';
import type { Product } from '../types';
import { buildImageSrcSet } from '../utils/imageVariants';

export interface HomepageSnapshot {
  version: number;
  updatedAt?: unknown;
  generatedAt?: unknown;
  storiesKnown?: boolean;
  heroBanners?: HeroBanner[];
  stories?: HomepageStory[];
  homeProducts?: {
    deals?: Product[];
    bestSellers?: Product[];
    newArrivals?: Product[];
  };
}

export interface HomepageStory {
  id: string;
  title?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  items?: Array<{
    type?: string;
    url?: string;
  }>;
  order?: number;
}

const SNAPSHOT_CACHE_KEY = 'homepageSnapshot';
const INLINE_SNAPSHOT_ID = 'homepage-snapshot-inline';
const PUBLIC_SNAPSHOT_URL = '/homepage-snapshot.json';
const HERO_IMAGE_SIZES = '(max-width: 768px) 100vw, (max-width: 1280px) 67vw, 1200px';

let publicSnapshotPromise: Promise<HomepageSnapshot | null> | null = null;
let firestoreSnapshotPromise: Promise<HomepageSnapshot | null> | null = null;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

const sanitizeHeroBanners = (value: unknown): HeroBanner[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((banner): banner is HeroBanner =>
    isRecord(banner) &&
    typeof banner.id === 'string' &&
    (typeof banner.imageUrl === 'string' || banner.type === 'text')
  );
};

const sanitizeProducts = (value: unknown): Product[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((product): product is Product =>
    isRecord(product) &&
    typeof product.id === 'string' &&
    typeof product.name === 'string' &&
    typeof product.price === 'number' &&
    typeof product.imageUrl === 'string'
  );
};

const sanitizeStories = (value: unknown): HomepageStory[] => {
  if (!Array.isArray(value)) return [];

  return value.filter((story): story is HomepageStory =>
    isRecord(story) &&
    typeof story.id === 'string' &&
    (
      typeof story.imageUrl === 'string' ||
      typeof story.thumbnailUrl === 'string' ||
      Array.isArray(story.items)
    )
  );
};

const hasOwn = (value: Record<string, unknown>, key: string) =>
  Object.prototype.hasOwnProperty.call(value, key);

export const normalizeHomepageSnapshot = (value: unknown): HomepageSnapshot | null => {
  if (!isRecord(value)) return null;

  const heroBanners = sanitizeHeroBanners(value.heroBanners);
  const storiesKnown = hasOwn(value, 'stories') && Array.isArray(value.stories);
  const stories = sanitizeStories(value.stories);
  const rawHomeProducts = isRecord(value.homeProducts) ? value.homeProducts : {};
  const homeProducts = {
    deals: sanitizeProducts(rawHomeProducts.deals),
    bestSellers: sanitizeProducts(rawHomeProducts.bestSellers),
    newArrivals: sanitizeProducts(rawHomeProducts.newArrivals),
  };

  if (
    heroBanners.length === 0 &&
    stories.length === 0 &&
    !storiesKnown &&
    homeProducts.deals.length === 0 &&
    homeProducts.bestSellers.length === 0 &&
    homeProducts.newArrivals.length === 0
  ) {
    return null;
  }

  return {
    version: typeof value.version === 'number' ? value.version : 1,
    updatedAt: value.updatedAt,
    generatedAt: value.generatedAt,
    storiesKnown,
    heroBanners,
    stories,
    homeProducts,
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

const snapshotFreshness = (snapshot: HomepageSnapshot | null) =>
  timestampToMillis(snapshot?.updatedAt) || timestampToMillis(snapshot?.generatedAt);

const parseSnapshotJson = (text: string | null | undefined) => {
  if (!text) return null;
  try {
    return normalizeHomepageSnapshot(JSON.parse(text));
  } catch {
    return null;
  }
};

const readInlineHomepageSnapshot = () => {
  if (typeof document === 'undefined') return null;
  return parseSnapshotJson(document.getElementById(INLINE_SNAPSHOT_ID)?.textContent);
};

const readLocalHomepageSnapshot = () => {
  if (typeof localStorage === 'undefined') return null;
  try {
    return parseSnapshotJson(localStorage.getItem(SNAPSHOT_CACHE_KEY));
  } catch {
    return null;
  }
};

export const readCachedHomepageSnapshot = (): HomepageSnapshot | null => {
  const inlineSnapshot = readInlineHomepageSnapshot();
  const localSnapshot = readLocalHomepageSnapshot();

  if (inlineSnapshot && localSnapshot) {
    const localFreshness = snapshotFreshness(localSnapshot);
    const inlineFreshness = snapshotFreshness(inlineSnapshot);
    return localFreshness > 0 && localFreshness >= inlineFreshness ? localSnapshot : inlineSnapshot;
  }

  return inlineSnapshot || localSnapshot;
};

export const cacheHomepageSnapshot = (snapshot: HomepageSnapshot | null) => {
  if (!snapshot) return;
  try {
    localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota/privacy mode errors.
  }
};

export const snapshotStoriesKnown = (snapshot: HomepageSnapshot | null | undefined) =>
  snapshot?.storiesKnown === true;

export const snapshotHasStories = (snapshot: HomepageSnapshot | null | undefined, fallback = true) =>
  snapshotStoriesKnown(snapshot) ? (snapshot?.stories?.length || 0) > 0 : fallback;

export const hasSnapshotHomeProducts = (snapshot: HomepageSnapshot | null | undefined) => {
  const products = snapshot?.homeProducts;
  return !!products && (
    (products.deals?.length || 0) > 0 ||
    (products.bestSellers?.length || 0) > 0 ||
    (products.newArrivals?.length || 0) > 0
  );
};

export const preloadHomepageHeroImage = (snapshot: HomepageSnapshot | null | undefined) => {
  const banner = snapshot?.heroBanners?.[0];
  if (!banner?.imageUrl || banner.type === 'video' || banner.type === 'text') return;

  const existing = document.querySelector<HTMLLinkElement>('link[data-hero-preload="true"]');
  if (existing?.href === banner.imageUrl) return;
  existing?.remove();

  const link = document.createElement('link');
  link.rel = 'preload';
  link.as = 'image';
  link.href = banner.imageUrl;
  link.setAttribute('fetchpriority', 'high');
  link.setAttribute('data-hero-preload', 'true');

  const srcSet = buildImageSrcSet(banner.imageVariants);
  if (srcSet) {
    link.setAttribute('imagesrcset', srcSet);
    link.setAttribute('imagesizes', HERO_IMAGE_SIZES);
  }

  document.head.appendChild(link);
};

export const fetchPublicHomepageSnapshot = () => {
  if (!publicSnapshotPromise) {
    const inlineSnapshot = readCachedHomepageSnapshot();
    publicSnapshotPromise = inlineSnapshot
      ? Promise.resolve(inlineSnapshot)
      : fetch(PUBLIC_SNAPSHOT_URL)
        .then((response) => response.ok ? response.json() : null)
        .then(normalizeHomepageSnapshot)
        .then((snapshot) => {
          cacheHomepageSnapshot(snapshot);
          preloadHomepageHeroImage(snapshot);
          return snapshot;
        })
        .catch(() => null);
  }

  return publicSnapshotPromise;
};

export const fetchFirestoreHomepageSnapshot = (forceRefresh = false) => {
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
      .then((snapshot) => snapshot.exists() ? normalizeHomepageSnapshot(snapshot.data()) : null)
      .then((snapshot) => {
        cacheHomepageSnapshot(snapshot);
        preloadHomepageHeroImage(snapshot);
        return snapshot;
      })
      .catch((err) => {
        console.warn('Homepage snapshot okunamadi:', err);
        return null;
      });
  }

  return firestoreSnapshotPromise;
};

export const warmHomepageSnapshot = () => {
  const cached = readCachedHomepageSnapshot();
  preloadHomepageHeroImage(cached);
  void fetchPublicHomepageSnapshot();
};
