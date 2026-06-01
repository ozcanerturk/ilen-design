import {
  fetchPublicHomepageSnapshotFile,
  readCachedHomepageSnapshot,
  type HomepageAboutImage,
  type HomepagePortfolioItem,
  type HomepageSnapshot,
} from './homepageSnapshot';
import type { ImageVariantFormat, ResponsiveImageVariant } from '../utils/imageVariants';

export type PublicFaq = {
  id: string;
  question: string;
  answer: string;
  order: number;
};

export type PublicTestimonial = {
  id: string;
  name: string;
  role: string;
  comment: string;
  rating: number;
  order: number;
  date?: string;
};

export type PublicPortfolioItem = HomepagePortfolioItem;

export type PublicAboutImage = HomepageAboutImage;

export type PublicProductionProcessImage = {
  id: string;
  imageUrl: string;
  imageVariants?: ResponsiveImageVariant[];
  alt: string;
  caption?: string;
  order: number;
  isActive: boolean;
};

export type PublicProductionProcessSettings = {
  youtubeUrl: string;
  videoTitle: string;
  intro: string;
};

type CacheEntry<T> = {
  items: T[];
  cachedAt: number;
};

const PUBLIC_CONTENT_CACHE_TTL_MS = 5 * 60 * 1000;
const PUBLIC_CONTENT_RETRY_COOLDOWN_MS = 30_000;
const PUBLIC_CONTENT_PUBLIC_SNAPSHOT_TIMEOUT_MS = 1800;
const PUBLIC_CONTENT_FIRESTORE_TIMEOUT_MS = 7000;

let faqsCache: CacheEntry<PublicFaq> | null = null;
let faqsRequest: Promise<PublicFaq[]> | null = null;
let faqsFailure: { error: unknown; failedAt: number } | null = null;

let testimonialsCache: CacheEntry<PublicTestimonial> | null = null;
let testimonialsRequest: Promise<PublicTestimonial[]> | null = null;
let testimonialsFailure: { error: unknown; failedAt: number } | null = null;

let portfolioCache: CacheEntry<PublicPortfolioItem> | null = null;
let portfolioRequest: Promise<PublicPortfolioItem[]> | null = null;
let portfolioFailure: { error: unknown; failedAt: number } | null = null;

let aboutImagesCache: CacheEntry<PublicAboutImage> | null = null;
let aboutImagesRequest: Promise<PublicAboutImage[]> | null = null;
let aboutImagesFailure: { error: unknown; failedAt: number } | null = null;

let productionProcessImagesCache: CacheEntry<PublicProductionProcessImage> | null = null;
let productionProcessImagesRequest: Promise<PublicProductionProcessImage[]> | null = null;
let productionProcessImagesFailure: { error: unknown; failedAt: number } | null = null;

let productionProcessSettingsCache: { value: PublicProductionProcessSettings; cachedAt: number } | null = null;
let productionProcessSettingsRequest: Promise<PublicProductionProcessSettings> | null = null;
let productionProcessSettingsFailure: { error: unknown; failedAt: number } | null = null;

const sortByOrder = <T extends { order: number }>(items: T[]) =>
  [...items].sort((a, b) => (a.order || 0) - (b.order || 0));

const isFresh = <T,>(entry: CacheEntry<T> | null) =>
  Boolean(entry && Date.now() - entry.cachedAt < PUBLIC_CONTENT_CACHE_TTL_MS);

const shouldThrottleRetry = (failure: { error: unknown; failedAt: number } | null) =>
  Boolean(failure && Date.now() - failure.failedAt < PUBLIC_CONTENT_RETRY_COOLDOWN_MS);

const readFreshCachedItems = <T,>(entry: CacheEntry<T> | null) =>
  isFresh(entry) ? entry!.items : null;

const readSnapshotFaqs = (snapshot: HomepageSnapshot | null): PublicFaq[] | null => {
  if (!snapshot || snapshot.faqsKnown !== true || !Array.isArray(snapshot.faqs)) return null;

  return sortByOrder((snapshot.faqs || []).map((faq, index) => ({
    id: faq.id,
    question: faq.question,
    answer: faq.answer,
    order: typeof faq.order === 'number' ? faq.order : index,
  })));
};

const readSnapshotTestimonials = (snapshot: HomepageSnapshot | null): PublicTestimonial[] | null => {
  if (!snapshot || snapshot.testimonialsKnown !== true || !Array.isArray(snapshot.testimonials)) return null;

  return sortByOrder((snapshot.testimonials || []).map((testimonial, index) => ({
    id: testimonial.id,
    name: testimonial.name,
    role: testimonial.role || '',
    comment: testimonial.comment,
    rating: typeof testimonial.rating === 'number' ? testimonial.rating : 5,
    order: typeof testimonial.order === 'number' ? testimonial.order : index,
    date: testimonial.date || '',
  })));
};

const readSnapshotPortfolioItems = (snapshot: HomepageSnapshot | null): PublicPortfolioItem[] | null => {
  if (!snapshot || snapshot.portfolioItemsKnown !== true || !Array.isArray(snapshot.portfolioItems)) return null;

  return sortByOrder((snapshot.portfolioItems || []).filter((item) => (
    Boolean(item.youtubeUrl) || Boolean(item.imageUrl)
  )));
};

const readSnapshotAboutImages = (snapshot: HomepageSnapshot | null): PublicAboutImage[] | null => {
  if (!snapshot || snapshot.aboutImagesKnown !== true || !Array.isArray(snapshot.aboutImages)) return null;

  return sortByOrder((snapshot.aboutImages || []).filter((item) => (
    item.isActive !== false && Boolean(item.imageUrl)
  )));
};

const testimonialsNeedLiveDateRefresh = (items: PublicTestimonial[] | null | undefined) =>
  Boolean(items?.length && items.every((testimonial) => !testimonial.date));

const readCachedOrSnapshotItems = <T,>(
  cache: CacheEntry<T> | null,
  readSnapshotItems: (snapshot: HomepageSnapshot | null) => T[] | null,
  updateCache: (entry: CacheEntry<T>) => void
) => {
  const cachedItems = readFreshCachedItems(cache);
  if (cachedItems) return cachedItems;

  const snapshotItems = readSnapshotItems(readCachedHomepageSnapshot());
  if (!snapshotItems) return null;

  const entry = { items: snapshotItems, cachedAt: Date.now() };
  updateCache(entry);
  return entry.items;
};

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, message: string) =>
  new Promise<T>((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);

    promise
      .then(resolve, reject)
      .finally(() => globalThis.clearTimeout(timeoutId));
  });

const readPublicSnapshotItems = <T,>(
  readSnapshotItems: (snapshot: HomepageSnapshot | null) => T[] | null,
  updateCache: (entry: CacheEntry<T>) => void
) => {
  const cachedSnapshotItems = readSnapshotItems(readCachedHomepageSnapshot());
  if (cachedSnapshotItems) {
    const entry = { items: cachedSnapshotItems, cachedAt: Date.now() };
    updateCache(entry);
    return Promise.resolve(entry.items);
  }

  return withTimeout(
    fetchPublicHomepageSnapshotFile(),
    PUBLIC_CONTENT_PUBLIC_SNAPSHOT_TIMEOUT_MS,
    'Public homepage snapshot timed out'
  )
    .then((snapshot) => {
      const snapshotItems = readSnapshotItems(snapshot);
      if (!snapshotItems) return null;

      const entry = { items: snapshotItems, cachedAt: Date.now() };
      updateCache(entry);
      return entry.items;
    })
    .catch(() => null);
};

export const updatePublicContentCacheFromSnapshot = (snapshot: HomepageSnapshot | null) => {
  const snapshotFaqs = readSnapshotFaqs(snapshot);
  if (snapshotFaqs) {
    faqsCache = { items: snapshotFaqs, cachedAt: Date.now() };
  }

  const snapshotTestimonials = readSnapshotTestimonials(snapshot);
  if (snapshotTestimonials) {
    testimonialsCache = { items: snapshotTestimonials, cachedAt: Date.now() };
  }

  const snapshotPortfolioItems = readSnapshotPortfolioItems(snapshot);
  if (snapshotPortfolioItems) {
    portfolioCache = { items: snapshotPortfolioItems, cachedAt: Date.now() };
  }

  const snapshotAboutImages = readSnapshotAboutImages(snapshot);
  if (snapshotAboutImages) {
    aboutImagesCache = { items: snapshotAboutImages, cachedAt: Date.now() };
  }
};

const readCachedCollection = <T,>(
  cache: CacheEntry<T> | null,
  request: Promise<T[]> | null,
  failure: { error: unknown; failedAt: number } | null,
  loadItems: () => Promise<T[]>,
  updateCache: (entry: CacheEntry<T> | null) => void,
  updateRequest: (nextRequest: Promise<T[]> | null) => void,
  updateFailure: (nextFailure: { error: unknown; failedAt: number } | null) => void
) => {
  if (isFresh(cache)) return Promise.resolve(cache!.items);
  if (request) return request;
  if (shouldThrottleRetry(failure)) return Promise.reject(failure!.error);

  const nextRequest = withTimeout(
    loadItems(),
    PUBLIC_CONTENT_FIRESTORE_TIMEOUT_MS,
    'Public content request timed out'
  )
    .then((items) => {
      updateCache({ items, cachedAt: Date.now() });
      updateFailure(null);
      return items;
    })
    .catch((error) => {
      updateFailure({ error, failedAt: Date.now() });
      throw error;
    })
    .finally(() => {
      updateRequest(null);
    });

  updateRequest(nextRequest);
  return nextRequest;
};

const loadFaqs = async () => {
  const [{ collection, getDocs }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(collection(dbLite, 'faqs'));
  const items: PublicFaq[] = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    items.push({
      id: docSnap.id,
      question: typeof data.question === 'string' ? data.question : '',
      answer: typeof data.answer === 'string' ? data.answer : '',
      order: typeof data.order === 'number' ? data.order : 9999,
    });
  });

  return items.sort((a, b) => (a.order || 0) - (b.order || 0));
};

const loadTestimonials = async () => {
  const [{ collection, getDocs }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(collection(dbLite, 'testimonials'));
  const items: PublicTestimonial[] = [];

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    items.push({
      id: docSnap.id,
      name: typeof data.name === 'string' ? data.name : '',
      role: typeof data.role === 'string' ? data.role : '',
      comment: typeof data.comment === 'string' ? data.comment : '',
      rating: typeof data.rating === 'number' ? data.rating : 5,
      order: typeof data.order === 'number' ? data.order : 9999,
      date: typeof data.date === 'string' ? data.date : '',
    });
  });

  return items.sort((a, b) => (a.order || 0) - (b.order || 0));
};

const readImageVariants = (value: unknown): ResponsiveImageVariant[] =>
  Array.isArray(value)
    ? value
      .filter((variant) => (
        typeof variant?.url === 'string' &&
        typeof variant?.width === 'number' &&
        variant.width > 0
      ))
      .map((variant) => ({
        width: variant.width as number,
        url: variant.url as string,
        format: (variant.format === 'avif' || variant.format === 'webp' ? variant.format : undefined) as ImageVariantFormat | undefined,
      }))
    : [];

const readImageVariantMap = (
  value: unknown,
  allowedUrls: string[]
): Record<string, ResponsiveImageVariant[]> | undefined => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const allowedUrlSet = new Set(allowedUrls.filter(Boolean));
  const variantsByUrl: Record<string, ResponsiveImageVariant[]> = {};

  Object.entries(value as Record<string, unknown>).forEach(([url, variants]) => {
    if (!allowedUrlSet.has(url)) return;
    const imageVariants = readImageVariants(variants);
    if (imageVariants.length > 0) {
      variantsByUrl[url] = imageVariants;
    }
  });

  return Object.keys(variantsByUrl).length > 0 ? variantsByUrl : undefined;
};

const loadPortfolioItems = async () => {
  const [{ collection, getDocs, orderBy, query }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(query(collection(dbLite, 'portfolio'), orderBy('order', 'asc')));
  const items: PublicPortfolioItem[] = [];
  let fallbackOrder = 0;

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const gallery = Array.isArray(data.gallery) ? data.gallery.filter((item): item is string => typeof item === 'string') : [];

    items.push({
      id: docSnap.id,
      imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
      imageVariants: readImageVariants(data.imageVariants),
      gallery,
      galleryImageVariants: readImageVariantMap(data.galleryImageVariants, gallery),
      projectName: typeof data.projectName === 'string' ? data.projectName : '',
      location:
        typeof data.location === 'string'
          ? data.location
          : typeof data.clientLocation === 'string'
            ? data.clientLocation
            : '',
      category:
        typeof data.category === 'string'
          ? data.category
          : typeof data.caption === 'string'
            ? data.caption
            : '',
      description: typeof data.description === 'string' ? data.description : '',
      caption:
        typeof data.caption === 'string'
          ? data.caption
          : typeof data.category === 'string'
            ? data.category
            : '',
      youtubeUrl: typeof data.youtubeUrl === 'string' ? data.youtubeUrl : '',
      year: typeof data.year === 'string' ? data.year : '',
      order: typeof data.order === 'number' ? data.order : fallbackOrder,
    });
    fallbackOrder += 1;
  });

  return sortByOrder(items);
};

const loadAboutImages = async () => {
  const [{ collection, getDocs, orderBy, query }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(query(collection(dbLite, 'aboutImages'), orderBy('order', 'asc')));
  const items: PublicAboutImage[] = [];
  let fallbackOrder = 0;

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl : '';
    if (!imageUrl) {
      fallbackOrder += 1;
      return;
    }

    items.push({
      id: docSnap.id,
      imageUrl,
      imageVariants: readImageVariants(data.imageVariants),
      alt: typeof data.alt === 'string' ? data.alt : 'İlen Design hakkinda gorsel',
      order: typeof data.order === 'number' ? data.order : fallbackOrder,
      isActive: true,
    });
    fallbackOrder += 1;
  });

  return sortByOrder(items);
};

export const readCachedPublicFaqs = () =>
  readCachedOrSnapshotItems(faqsCache, readSnapshotFaqs, (entry) => { faqsCache = entry; });

export const fetchPublicFaqs = () => {
  const cachedItems = readFreshCachedItems(faqsCache);
  if (cachedItems) return Promise.resolve(cachedItems);

  return readPublicSnapshotItems(readSnapshotFaqs, (entry) => { faqsCache = entry; })
    .then((snapshotItems) => snapshotItems ?? readCachedCollection(
      faqsCache,
      faqsRequest,
      faqsFailure,
      loadFaqs,
      (entry) => { faqsCache = entry; },
      (nextRequest) => { faqsRequest = nextRequest; },
      (nextFailure) => { faqsFailure = nextFailure; }
    ));
};

export const readCachedPublicTestimonials = () =>
  readCachedOrSnapshotItems(testimonialsCache, readSnapshotTestimonials, (entry) => { testimonialsCache = entry; });

export const fetchPublicTestimonials = () => {
  const cachedItems = readFreshCachedItems(testimonialsCache);
  if (cachedItems && !testimonialsNeedLiveDateRefresh(cachedItems)) return Promise.resolve(cachedItems);

  const readLiveTestimonials = () => readCachedCollection(
    null,
    testimonialsRequest,
    testimonialsFailure,
    loadTestimonials,
    (entry) => { testimonialsCache = entry; },
    (nextRequest) => { testimonialsRequest = nextRequest; },
    (nextFailure) => { testimonialsFailure = nextFailure; }
  );

  return readPublicSnapshotItems(readSnapshotTestimonials, (entry) => { testimonialsCache = entry; })
    .then((snapshotItems) => {
      if (snapshotItems && !testimonialsNeedLiveDateRefresh(snapshotItems)) return snapshotItems;

      return readLiveTestimonials().catch((error) => {
        if (snapshotItems) return snapshotItems;
        throw error;
      });
    });
};

export const readCachedPublicPortfolioItems = () =>
  readCachedOrSnapshotItems(portfolioCache, readSnapshotPortfolioItems, (entry) => { portfolioCache = entry; });

export const invalidatePublicPortfolioCache = () => {
  portfolioCache = null;
  portfolioRequest = null;
  portfolioFailure = null;
};

export const fetchPublicPortfolioItems = () => {
  const cachedItems = readFreshCachedItems(portfolioCache);
  if (cachedItems) return Promise.resolve(cachedItems);

  return readPublicSnapshotItems(readSnapshotPortfolioItems, (entry) => { portfolioCache = entry; })
    .then((snapshotItems) => snapshotItems ?? readCachedCollection(
      portfolioCache,
      portfolioRequest,
      portfolioFailure,
      loadPortfolioItems,
      (entry) => { portfolioCache = entry; },
      (nextRequest) => { portfolioRequest = nextRequest; },
      (nextFailure) => { portfolioFailure = nextFailure; }
    ));
};

export const readCachedPublicAboutImages = () =>
  readCachedOrSnapshotItems(aboutImagesCache, readSnapshotAboutImages, (entry) => { aboutImagesCache = entry; });

export const invalidatePublicAboutImagesCache = () => {
  aboutImagesCache = null;
  aboutImagesRequest = null;
  aboutImagesFailure = null;
};

export const fetchPublicAboutImages = () => {
  const cachedItems = readFreshCachedItems(aboutImagesCache);
  if (cachedItems) return Promise.resolve(cachedItems);

  return readPublicSnapshotItems(readSnapshotAboutImages, (entry) => { aboutImagesCache = entry; })
    .then((snapshotItems) => snapshotItems ?? readCachedCollection(
      aboutImagesCache,
      aboutImagesRequest,
      aboutImagesFailure,
      loadAboutImages,
      (entry) => { aboutImagesCache = entry; },
      (nextRequest) => { aboutImagesRequest = nextRequest; },
      (nextFailure) => { aboutImagesFailure = nextFailure; }
    ));
};

const loadProductionProcessImages = async () => {
  const [{ collection, getDocs, orderBy, query }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(query(collection(dbLite, 'productionProcessImages'), orderBy('order', 'asc')));
  const items: PublicProductionProcessImage[] = [];
  let fallbackOrder = 0;

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    const imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl : '';
    if (!imageUrl) {
      fallbackOrder += 1;
      return;
    }

    items.push({
      id: docSnap.id,
      imageUrl,
      imageVariants: readImageVariants(data.imageVariants),
      alt: typeof data.alt === 'string' ? data.alt : 'İlen Design atolye gorseli',
      caption: typeof data.caption === 'string' ? data.caption : '',
      order: typeof data.order === 'number' ? data.order : fallbackOrder,
      isActive: data.isActive !== false,
    });
    fallbackOrder += 1;
  });

  return sortByOrder(items).filter((item) => item.isActive);
};

const loadProductionProcessSettings = async (): Promise<PublicProductionProcessSettings> => {
  const [{ doc, getDoc }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDoc(doc(dbLite, 'settings', 'productionProcess'));
  const data = snapshot.exists() ? snapshot.data() : {};

  return {
    youtubeUrl: typeof data?.youtubeUrl === 'string' ? data.youtubeUrl : '',
    videoTitle: typeof data?.videoTitle === 'string' ? data.videoTitle : '',
    intro: typeof data?.intro === 'string' ? data.intro : '',
  };
};

export const readCachedPublicProductionProcessImages = () => {
  const items = readFreshCachedItems(productionProcessImagesCache);
  return items ?? null;
};

export const invalidatePublicProductionProcessCache = () => {
  productionProcessImagesCache = null;
  productionProcessImagesRequest = null;
  productionProcessImagesFailure = null;
  productionProcessSettingsCache = null;
  productionProcessSettingsRequest = null;
  productionProcessSettingsFailure = null;
};

export const fetchPublicProductionProcessImages = () => {
  const cachedItems = readFreshCachedItems(productionProcessImagesCache);
  if (cachedItems) return Promise.resolve(cachedItems);

  return readCachedCollection(
    productionProcessImagesCache,
    productionProcessImagesRequest,
    productionProcessImagesFailure,
    loadProductionProcessImages,
    (entry) => { productionProcessImagesCache = entry; },
    (nextRequest) => { productionProcessImagesRequest = nextRequest; },
    (nextFailure) => { productionProcessImagesFailure = nextFailure; }
  );
};

export const fetchPublicProductionProcessSettings = (): Promise<PublicProductionProcessSettings> => {
  if (productionProcessSettingsCache && Date.now() - productionProcessSettingsCache.cachedAt < PUBLIC_CONTENT_CACHE_TTL_MS) {
    return Promise.resolve(productionProcessSettingsCache.value);
  }
  if (productionProcessSettingsRequest) return productionProcessSettingsRequest;
  if (shouldThrottleRetry(productionProcessSettingsFailure)) {
    return Promise.reject(productionProcessSettingsFailure!.error);
  }

  const nextRequest = withTimeout(
    loadProductionProcessSettings(),
    PUBLIC_CONTENT_FIRESTORE_TIMEOUT_MS,
    'Production process settings request timed out'
  )
    .then((value) => {
      productionProcessSettingsCache = { value, cachedAt: Date.now() };
      productionProcessSettingsFailure = null;
      return value;
    })
    .catch((error) => {
      productionProcessSettingsFailure = { error, failedAt: Date.now() };
      throw error;
    })
    .finally(() => {
      productionProcessSettingsRequest = null;
    });

  productionProcessSettingsRequest = nextRequest;
  return nextRequest;
};
