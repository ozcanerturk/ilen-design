export type ProductReviewSource =
  | 'whatsapp'
  | 'email'
  | 'instagram'
  | 'in-person'
  | 'site-form'
  | 'other';

export interface ProductReviewSubmissionMetadata {
  authorEmail?: string;
  phoneSuffix?: string;
  orderApproxDate?: string;
  productVariant?: string;
  ipHash?: string;
  emailHash?: string;
  userAgent?: string;
  recaptchaScore?: number | null;
  anomalyFlags?: string[];
  submittedAt?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName?: string;
  authorName: string;
  title?: string;
  comment: string;
  rating: number;
  source: ProductReviewSource;
  receivedAt?: string;
  createdAt?: string;
  isPublished: boolean;
  verified?: boolean;
  merchantReply?: string;
  merchantRepliedAt?: string;
  // Musterinin yorumla gonderdigi urun fotograflari. Site formundan kucultulmus
  // WebP data-URL olarak gelir (R2 upload admin yetkisi istedigi icin public
  // gonderimde dogrudan dokumana gomulur; Firestore 1MB dokuman limiti API
  // tarafindaki boyut kontrolleriyle korunur). Maksimum 3 adet.
  images?: string[];
  submissionMetadata?: ProductReviewSubmissionMetadata;
}

export interface ProductReviewAggregate {
  productId: string;
  ratingCount: number;
  ratingAverage: number;
  updatedAt?: string;
  // En son yayinlanan yorumun tarihi (ISO). Urun schema'sina dateModified olarak
  // gecer; Google'a yorumlarin gercek/guncel oldugunu, tarihsiz toplu yorum
  // OLMADIGINI gosteren bir guven sinyalidir.
  latestReviewAt?: string;
}

type FirestoreRecord = Record<string, unknown>;

const READ_TIMEOUT_MS = 7000;
const REVIEW_LIST_CACHE_TTL_MS = 5 * 60 * 1000;
const AGGREGATE_CACHE_TTL_MS = 5 * 60 * 1000;

const reviewListCache = new Map<string, { reviews: ProductReview[]; cachedAt: number }>();
const reviewListRequests = new Map<string, Promise<ProductReview[]>>();
const aggregateCache = new Map<string, { aggregate: ProductReviewAggregate; cachedAt: number }>();
const aggregateRequests = new Map<string, Promise<ProductReviewAggregate | null>>();

const isReviewSource = (value: unknown): value is ProductReviewSource =>
  value === 'whatsapp' ||
  value === 'email' ||
  value === 'instagram' ||
  value === 'in-person' ||
  value === 'site-form' ||
  value === 'other';

const readString = (value: unknown): string => (typeof value === 'string' ? value : '');

const clampRating = (value: unknown): number => {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(5, num));
};

const normalizeMetadata = (value: unknown): ProductReviewSubmissionMetadata | undefined => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const flags = Array.isArray(raw.anomalyFlags)
    ? (raw.anomalyFlags as unknown[]).filter((flag): flag is string => typeof flag === 'string')
    : undefined;
  const out: ProductReviewSubmissionMetadata = {
    authorEmail: typeof raw.authorEmail === 'string' ? raw.authorEmail : undefined,
    phoneSuffix: typeof raw.phoneSuffix === 'string' ? raw.phoneSuffix : undefined,
    orderApproxDate: typeof raw.orderApproxDate === 'string' ? raw.orderApproxDate : undefined,
    productVariant: typeof raw.productVariant === 'string' ? raw.productVariant : undefined,
    ipHash: typeof raw.ipHash === 'string' ? raw.ipHash : undefined,
    emailHash: typeof raw.emailHash === 'string' ? raw.emailHash : undefined,
    userAgent: typeof raw.userAgent === 'string' ? raw.userAgent : undefined,
    recaptchaScore:
      typeof raw.recaptchaScore === 'number'
        ? raw.recaptchaScore
        : raw.recaptchaScore === null
          ? null
          : undefined,
    anomalyFlags: flags && flags.length > 0 ? flags : undefined,
    submittedAt: typeof raw.submittedAt === 'string' ? raw.submittedAt : undefined,
  };
  // Bos metadata donme
  return Object.values(out).some((v) => v !== undefined) ? out : undefined;
};

// Yorum gorselleri: yalnizca data-URL (site formu) veya https URL (ileride R2'ye
// tasinirsa) kabul edilir; baska string'ler sessizce elenir.
const normalizeReviewImages = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const images = value
    .filter((item): item is string =>
      typeof item === 'string' && (item.startsWith('data:image/') || item.startsWith('https://'))
    )
    .slice(0, 3);
  return images.length > 0 ? images : undefined;
};

export const normalizeProductReview = (id: string, data: FirestoreRecord | null | undefined): ProductReview | null => {
  if (!data || typeof data !== 'object') return null;
  const productId = readString(data.productId).trim();
  const authorName = readString(data.authorName).trim();
  const comment = readString(data.comment).trim();
  if (!productId || !authorName || !comment) return null;

  const rating = Math.round(clampRating(data.rating));
  if (rating < 1 || rating > 5) return null;

  return {
    id,
    productId,
    productName: readString(data.productName).trim() || undefined,
    authorName,
    title: readString(data.title).trim() || undefined,
    comment,
    rating,
    source: isReviewSource(data.source) ? data.source : 'other',
    receivedAt: readString(data.receivedAt).trim() || undefined,
    createdAt: readString(data.createdAt).trim() || undefined,
    isPublished: data.isPublished === true,
    verified: data.verified === true,
    merchantReply: readString(data.merchantReply).trim() || undefined,
    merchantRepliedAt: readString(data.merchantRepliedAt).trim() || undefined,
    images: normalizeReviewImages(data.images),
    submissionMetadata: normalizeMetadata(data.submissionMetadata),
  };
};

export const normalizeProductReviewAggregate = (
  productId: string,
  data: FirestoreRecord | null | undefined
): ProductReviewAggregate | null => {
  if (!data || typeof data !== 'object') return null;
  const ratingCount = typeof data.ratingCount === 'number' ? Math.max(0, Math.floor(data.ratingCount)) : 0;
  const ratingAverage = clampRating(data.ratingAverage);
  if (ratingCount <= 0) return null;
  return {
    productId,
    ratingCount,
    ratingAverage: Math.round(ratingAverage * 10) / 10,
    updatedAt: readString(data.updatedAt).trim() || undefined,
  };
};

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, message: string) =>
  new Promise<T>((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => reject(new Error(message)), timeoutMs);
    promise.then(resolve, reject).finally(() => globalThis.clearTimeout(timeoutId));
  });

const sortReviews = (reviews: ProductReview[]) =>
  [...reviews].sort((a, b) => (b.receivedAt || '').localeCompare(a.receivedAt || ''));

const loadPublishedReviewsForProduct = async (productId: string): Promise<ProductReview[]> => {
  const [{ collection, getDocs, query, where }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(
    query(
      collection(dbLite, 'productReviews'),
      where('productId', '==', productId),
      where('isPublished', '==', true)
    )
  );

  const reviews: ProductReview[] = [];
  snapshot.forEach((docSnap) => {
    const review = normalizeProductReview(docSnap.id, docSnap.data() as FirestoreRecord);
    if (review && review.isPublished) reviews.push(review);
  });
  return sortReviews(reviews);
};

export const fetchPublishedReviewsForProduct = (productId: string): Promise<ProductReview[]> => {
  const normalizedId = productId.trim();
  if (!normalizedId) return Promise.resolve([]);

  const cached = reviewListCache.get(normalizedId);
  if (cached && Date.now() - cached.cachedAt < REVIEW_LIST_CACHE_TTL_MS) {
    return Promise.resolve(cached.reviews);
  }

  const existing = reviewListRequests.get(normalizedId);
  if (existing) return existing;

  const request = withTimeout(
    loadPublishedReviewsForProduct(normalizedId),
    READ_TIMEOUT_MS,
    'Yorumlar yuklenirken zaman asimi olustu.'
  )
    .then((reviews) => {
      reviewListCache.set(normalizedId, { reviews, cachedAt: Date.now() });
      return reviews;
    })
    .finally(() => {
      reviewListRequests.delete(normalizedId);
    });

  reviewListRequests.set(normalizedId, request);
  return request;
};

export const readCachedReviewsForProduct = (productId: string): ProductReview[] | null => {
  const cached = reviewListCache.get(productId.trim());
  if (!cached) return null;
  return Date.now() - cached.cachedAt < REVIEW_LIST_CACHE_TTL_MS ? cached.reviews : null;
};

const loadAggregateFromDocument = async (productId: string): Promise<ProductReviewAggregate | null> => {
  const [{ doc, getDoc }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDoc(doc(dbLite, 'productReviewAggregates', productId));
  if (!snapshot.exists()) return null;
  return normalizeProductReviewAggregate(productId, snapshot.data() as FirestoreRecord);
};

export const fetchProductReviewAggregate = (productId: string): Promise<ProductReviewAggregate | null> => {
  const normalizedId = productId.trim();
  if (!normalizedId) return Promise.resolve(null);

  const cached = aggregateCache.get(normalizedId);
  if (cached && Date.now() - cached.cachedAt < AGGREGATE_CACHE_TTL_MS) {
    return Promise.resolve(cached.aggregate);
  }

  const existing = aggregateRequests.get(normalizedId);
  if (existing) return existing;

  const request = withTimeout(
    loadAggregateFromDocument(normalizedId),
    READ_TIMEOUT_MS,
    'Yorum ozetleri yuklenirken zaman asimi olustu.'
  )
    .then((aggregate) => {
      if (aggregate) {
        aggregateCache.set(normalizedId, { aggregate, cachedAt: Date.now() });
      }
      return aggregate;
    })
    .catch(() => null)
    .finally(() => {
      aggregateRequests.delete(normalizedId);
    });

  aggregateRequests.set(normalizedId, request);
  return request;
};

export const invalidateProductReviewCache = (productId: string) => {
  const normalizedId = productId.trim();
  reviewListCache.delete(normalizedId);
  aggregateCache.delete(normalizedId);
  reviewListRequests.delete(normalizedId);
  aggregateRequests.delete(normalizedId);
};

const loadAllPublishedReviewsForProductAdmin = async (productId: string): Promise<ProductReview[]> => {
  const [{ collection, getDocs, query, where }, { db }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDb'),
  ]);
  const snapshot = await getDocs(
    query(
      collection(db, 'productReviews'),
      where('productId', '==', productId),
      where('isPublished', '==', true)
    )
  );
  const reviews: ProductReview[] = [];
  snapshot.forEach((docSnap) => {
    const review = normalizeProductReview(docSnap.id, docSnap.data() as FirestoreRecord);
    if (review) reviews.push(review);
  });
  return reviews;
};

export const computeAggregateFromReviews = (reviews: ProductReview[]): { ratingCount: number; ratingAverage: number } => {
  if (reviews.length === 0) return { ratingCount: 0, ratingAverage: 0 };
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return {
    ratingCount: reviews.length,
    ratingAverage: Math.round((total / reviews.length) * 10) / 10,
  };
};

// Yayinlanan yorumlar arasinda en yeni tarih (ISO). receivedAt (siparis/yorum
// tarihi) once, yoksa createdAt. Gecerli tarih yoksa undefined doner.
const computeLatestReviewAt = (reviews: ProductReview[]): string | undefined => {
  let latestMs = 0;
  let latestIso: string | undefined;
  reviews.forEach((review) => {
    const raw = (review.receivedAt || review.createdAt || '').trim();
    if (!raw) return;
    const ms = new Date(raw).getTime();
    if (!Number.isFinite(ms) || ms <= latestMs) return;
    latestMs = ms;
    latestIso = new Date(ms).toISOString();
  });
  return latestIso;
};

export const recomputeAndStoreAggregate = async (productId: string): Promise<ProductReviewAggregate | null> => {
  const normalizedId = productId.trim();
  if (!normalizedId) return null;

  const [{ doc, setDoc, deleteDoc }, { db }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDb'),
  ]);

  const reviews = await loadAllPublishedReviewsForProductAdmin(normalizedId);
  const { ratingCount, ratingAverage } = computeAggregateFromReviews(reviews);

  if (ratingCount === 0) {
    try {
      await deleteDoc(doc(db, 'productReviewAggregates', normalizedId));
    } catch {
      // Aggregate may not exist yet — safe to ignore.
    }
    invalidateProductReviewCache(normalizedId);
    return null;
  }

  const latestReviewAt = computeLatestReviewAt(reviews);
  const aggregate: ProductReviewAggregate = {
    productId: normalizedId,
    ratingCount,
    ratingAverage,
    updatedAt: new Date().toISOString(),
    ...(latestReviewAt ? { latestReviewAt } : {}),
  };

  await setDoc(doc(db, 'productReviewAggregates', normalizedId), aggregate);
  invalidateProductReviewCache(normalizedId);
  return aggregate;
};
