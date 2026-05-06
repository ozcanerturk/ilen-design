import { collection, getDocs } from 'firebase/firestore/lite';
import { ensureAppCheck } from './firebaseAppCheck';
import { dbLite } from './firebaseDbLite';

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
};

type CacheEntry<T> = {
  items: T[];
  cachedAt: number;
};

const PUBLIC_CONTENT_CACHE_TTL_MS = 5 * 60 * 1000;
const PUBLIC_CONTENT_RETRY_COOLDOWN_MS = 30_000;

let faqsCache: CacheEntry<PublicFaq> | null = null;
let faqsRequest: Promise<PublicFaq[]> | null = null;
let faqsFailure: { error: unknown; failedAt: number } | null = null;

let testimonialsCache: CacheEntry<PublicTestimonial> | null = null;
let testimonialsRequest: Promise<PublicTestimonial[]> | null = null;
let testimonialsFailure: { error: unknown; failedAt: number } | null = null;

const isFresh = <T,>(entry: CacheEntry<T> | null) =>
  Boolean(entry && Date.now() - entry.cachedAt < PUBLIC_CONTENT_CACHE_TTL_MS);

const shouldThrottleRetry = (failure: { error: unknown; failedAt: number } | null) =>
  Boolean(failure && Date.now() - failure.failedAt < PUBLIC_CONTENT_RETRY_COOLDOWN_MS);

const readFreshCachedItems = <T,>(entry: CacheEntry<T> | null) =>
  isFresh(entry) ? entry!.items : null;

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

  const nextRequest = loadItems()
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
    });
  });

  return items.sort((a, b) => (a.order || 0) - (b.order || 0));
};

export const readCachedPublicFaqs = () => readFreshCachedItems(faqsCache);

export const fetchPublicFaqs = () =>
  readCachedCollection(
    faqsCache,
    faqsRequest,
    faqsFailure,
    loadFaqs,
    (entry) => { faqsCache = entry; },
    (nextRequest) => { faqsRequest = nextRequest; },
    (nextFailure) => { faqsFailure = nextFailure; }
  );

export const readCachedPublicTestimonials = () => readFreshCachedItems(testimonialsCache);

export const fetchPublicTestimonials = () =>
  readCachedCollection(
    testimonialsCache,
    testimonialsRequest,
    testimonialsFailure,
    loadTestimonials,
    (entry) => { testimonialsCache = entry; },
    (nextRequest) => { testimonialsRequest = nextRequest; },
    (nextFailure) => { testimonialsFailure = nextFailure; }
  );
