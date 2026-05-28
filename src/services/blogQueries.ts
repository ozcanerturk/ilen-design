import type { ResponsiveImageVariant } from '../utils/imageVariants';

export type BlogPostStatus = 'draft' | 'published';

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  coverImageVariants?: ResponsiveImageVariant[];
  coverImageAlt: string;
  category?: string;
  tags?: string[];
  author?: string;
  publishedAt?: string;
  updatedAt?: string;
  status: BlogPostStatus;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  seoNoIndex?: boolean;
  readingTimeMinutes?: number;
  order?: number;
}

type FirestoreRecord = Record<string, unknown>;

type CacheEntry = {
  posts: BlogPost[];
  cachedAt: number;
};

const PUBLIC_BLOG_CACHE_TTL_MS = 5 * 60 * 1000;
const PUBLIC_BLOG_RETRY_COOLDOWN_MS = 30_000;
const PUBLIC_BLOG_FIRESTORE_TIMEOUT_MS = 7000;

let publishedCache: CacheEntry | null = null;
let publishedRequest: Promise<BlogPost[]> | null = null;
let publishedFailure: { error: unknown; failedAt: number } | null = null;
let bySlugCache = new Map<string, { post: BlogPost; cachedAt: number }>();

const isFresh = (entry: CacheEntry | null) =>
  Boolean(entry && Date.now() - entry.cachedAt < PUBLIC_BLOG_CACHE_TTL_MS);

const shouldThrottleRetry = (failure: { error: unknown; failedAt: number } | null) =>
  Boolean(failure && Date.now() - failure.failedAt < PUBLIC_BLOG_RETRY_COOLDOWN_MS);

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number, message: string) =>
  new Promise<T>((resolve, reject) => {
    const timeoutId = globalThis.setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);

    promise
      .then(resolve, reject)
      .finally(() => globalThis.clearTimeout(timeoutId));
  });

const readString = (value: unknown): string => (typeof value === 'string' ? value : '');

const readImageVariants = (value: unknown): ResponsiveImageVariant[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const variants = value
    .filter((variant): variant is FirestoreRecord =>
      Boolean(variant) &&
      typeof variant === 'object' &&
      typeof (variant as FirestoreRecord).url === 'string' &&
      typeof (variant as FirestoreRecord).width === 'number'
    )
    .map((variant) => ({
      url: variant.url as string,
      width: variant.width as number,
      format: (variant.format === 'avif' || variant.format === 'webp'
        ? variant.format
        : undefined) as ResponsiveImageVariant['format'],
    }));
  return variants.length > 0 ? variants : undefined;
};

const readStringArray = (value: unknown): string[] | undefined => {
  if (!Array.isArray(value)) return undefined;
  const items = value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  return items.length > 0 ? items : undefined;
};

const readStatus = (value: unknown): BlogPostStatus =>
  value === 'published' ? 'published' : 'draft';

export const normalizeBlogPost = (id: string, data: FirestoreRecord | null | undefined): BlogPost | null => {
  if (!data || typeof data !== 'object') return null;
  const slug = readString(data.slug).trim();
  const title = readString(data.title).trim();
  if (!slug || !title) return null;

  const status = readStatus(data.status);
  const excerpt = readString(data.excerpt).trim();
  const content = readString(data.content);
  const coverImageUrl = readString(data.coverImageUrl).trim();
  const coverImageAlt = readString(data.coverImageAlt).trim() || title;
  const publishedAt = readString(data.publishedAt).trim();
  const updatedAt = readString(data.updatedAt).trim();

  return {
    id,
    slug,
    title,
    excerpt,
    content,
    coverImageUrl,
    coverImageVariants: readImageVariants(data.coverImageVariants),
    coverImageAlt,
    category: readString(data.category).trim() || undefined,
    tags: readStringArray(data.tags),
    author: readString(data.author).trim() || undefined,
    publishedAt: publishedAt || undefined,
    updatedAt: updatedAt || undefined,
    status,
    seoTitle: readString(data.seoTitle).trim() || undefined,
    seoDescription: readString(data.seoDescription).trim() || undefined,
    seoKeywords: readString(data.seoKeywords).trim() || undefined,
    seoNoIndex: data.seoNoIndex === true,
    readingTimeMinutes:
      typeof data.readingTimeMinutes === 'number' && Number.isFinite(data.readingTimeMinutes)
        ? data.readingTimeMinutes
        : undefined,
    order: typeof data.order === 'number' && Number.isFinite(data.order) ? data.order : undefined,
  };
};

const sortByPublishedDesc = (posts: BlogPost[]) =>
  [...posts].sort((a, b) => {
    const aDate = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const bDate = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (bDate !== aDate) return bDate - aDate;
    return a.title.localeCompare(b.title, 'tr');
  });

const loadPublishedBlogPosts = async (): Promise<BlogPost[]> => {
  const [{ collection, getDocs, query, where }, { dbLite }, { ensureAppCheck }] = await Promise.all([
    import('firebase/firestore/lite'),
    import('./firebaseDbLite'),
    import('./firebaseAppCheck'),
  ]);

  await ensureAppCheck();
  const snapshot = await getDocs(
    query(collection(dbLite, 'blogPosts'), where('status', '==', 'published'))
  );

  const posts: BlogPost[] = [];
  snapshot.forEach((docSnap) => {
    const post = normalizeBlogPost(docSnap.id, docSnap.data() as FirestoreRecord);
    if (post) posts.push(post);
  });
  return sortByPublishedDesc(posts);
};

export const fetchPublishedBlogPosts = (): Promise<BlogPost[]> => {
  if (isFresh(publishedCache)) return Promise.resolve(publishedCache!.posts);
  if (publishedRequest) return publishedRequest;
  if (shouldThrottleRetry(publishedFailure)) return Promise.reject(publishedFailure!.error);

  const request = withTimeout(
    loadPublishedBlogPosts(),
    PUBLIC_BLOG_FIRESTORE_TIMEOUT_MS,
    'Blog yazilari okunamadi (zaman asimi).'
  )
    .then((posts) => {
      publishedCache = { posts, cachedAt: Date.now() };
      publishedFailure = null;
      posts.forEach((post) => {
        bySlugCache.set(post.slug, { post, cachedAt: Date.now() });
      });
      return posts;
    })
    .catch((error) => {
      publishedFailure = { error, failedAt: Date.now() };
      throw error;
    })
    .finally(() => {
      publishedRequest = null;
    });

  publishedRequest = request;
  return request;
};

export const readCachedPublishedBlogPosts = (): BlogPost[] | null =>
  isFresh(publishedCache) ? publishedCache!.posts : null;

export const fetchPublishedBlogPostBySlug = async (slug: string): Promise<BlogPost | null> => {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) return null;

  const cached = bySlugCache.get(normalizedSlug);
  if (cached && Date.now() - cached.cachedAt < PUBLIC_BLOG_CACHE_TTL_MS) {
    return cached.post;
  }

  const posts = isFresh(publishedCache) ? publishedCache!.posts : await fetchPublishedBlogPosts();
  return posts.find((post) => post.slug.toLowerCase() === normalizedSlug) || null;
};

export const invalidateBlogCache = () => {
  publishedCache = null;
  publishedRequest = null;
  publishedFailure = null;
  bySlugCache = new Map();
};

export const estimateReadingTimeMinutes = (content: string): number => {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 1;
  return Math.max(1, Math.round(words / 220));
};
