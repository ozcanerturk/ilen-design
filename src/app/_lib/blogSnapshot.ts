// Server-side blog post reader (SSG).
// public/blog-posts.json build sirasinda Firebase Functions ile uretiliyor
// (firebase-functions/exportHomepageSnapshot.js -> writeBlogPostsForPrerender).
// Bu dosya admin'in en son YAYINLADIGI tum blog yazilarinin META verisini
// (baslik, ozet, kapak, kategori, etiket, tarih, okuma suresi) icerir.
//
// DIKKAT: Snapshot bilinerek `content` (yazinin govdesi) ICERMEZ -> JSON
// kucuk kalsin diye. Yazi govdesi /blog/[slug] sayfasinda client'ta canli
// Firestore'dan yuklenir. Liste sayfasi icin govde gerekmedigi icin sorun yok.
//
// KRITIK: fs.readFileSync KULLANMIYORUZ (Cloudflare Workers'ta fs yok).
// productSnapshot.ts ile ayni desen: JSON'u dogrudan import ediyoruz; webpack
// build sirasinda icerigi bundle'a gomer, hem build-time hem runtime calisir.
import blogPostsJson from '../../../public/blog-posts.json';
import type { ResponsiveImageVariant } from '../../utils/imageVariants';

export interface SnapshotBlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string;
  coverImageVariants?: ResponsiveImageVariant[];
  coverImageAlt: string;
  category: string;
  tags: string[];
  author: string;
  publishedAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
  seoTitle: string;
  seoDescription: string;
  seoKeywords: string;
  seoNoIndex: boolean;
  readingTimeMinutes: number;
}

const raw = blogPostsJson as { posts?: Partial<SnapshotBlogPost>[] };

const normalize = (post: Partial<SnapshotBlogPost>): SnapshotBlogPost => ({
  id: post.id ?? post.slug ?? '',
  slug: (post.slug ?? '').trim(),
  title: post.title ?? '',
  excerpt: post.excerpt ?? '',
  coverImageUrl: post.coverImageUrl ?? '',
  coverImageVariants: Array.isArray(post.coverImageVariants)
    ? post.coverImageVariants.filter((variant): variant is ResponsiveImageVariant => (
      typeof variant?.url === 'string' &&
      typeof variant?.width === 'number' &&
      variant.width > 0
    ))
    : undefined,
  coverImageAlt: post.coverImageAlt || post.title || '',
  category: (post.category ?? '').trim(),
  tags: Array.isArray(post.tags) ? post.tags.filter((t) => typeof t === 'string') : [],
  author: post.author || 'İlen Design',
  publishedAt: post.publishedAt ?? '',
  updatedAt: post.updatedAt ?? '',
  status: post.status === 'published' ? 'published' : 'draft',
  seoTitle: post.seoTitle ?? '',
  seoDescription: post.seoDescription ?? '',
  seoKeywords: post.seoKeywords ?? '',
  seoNoIndex: post.seoNoIndex === true,
  readingTimeMinutes:
    typeof post.readingTimeMinutes === 'number' && Number.isFinite(post.readingTimeMinutes)
      ? post.readingTimeMinutes
      : 0,
});

const sortByPublishedDesc = (posts: SnapshotBlogPost[]): SnapshotBlogPost[] =>
  [...posts].sort((a, b) => {
    const aDate = a.publishedAt ? Date.parse(a.publishedAt) : 0;
    const bDate = b.publishedAt ? Date.parse(b.publishedAt) : 0;
    if (bDate !== aDate) return bDate - aDate;
    return a.title.localeCompare(b.title, 'tr');
  });

let cache: SnapshotBlogPost[] | null = null;

/** Tum yayinlanmis blog yazilari, en yeni tarihli ilk. */
export function getAllBlogPosts(): SnapshotBlogPost[] {
  if (cache) return cache;
  const posts = (raw?.posts ?? [])
    .map(normalize)
    .filter((post) => post.slug && post.title && post.status === 'published');
  cache = sortByPublishedDesc(posts);
  return cache;
}

export function getBlogPostBySlug(slug: string): SnapshotBlogPost | null {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) return null;
  return getAllBlogPosts().find((post) => post.slug.toLowerCase() === normalized) ?? null;
}

export function getBlogSlugs(): string[] {
  return getAllBlogPosts().map((post) => post.slug);
}

/** Liste sayfasindaki kategori filtresi icin: benzersiz kategoriler + sayilari. */
export function getBlogCategories(): Array<{ name: string; count: number }> {
  const counts = new Map<string, number>();
  for (const post of getAllBlogPosts()) {
    if (post.category) counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
}

/** Bir yaziya benzer (ayni kategori once) diger yazilar. */
export function getRelatedBlogPosts(slug: string, limit = 3): SnapshotBlogPost[] {
  const current = getBlogPostBySlug(slug);
  if (!current) return [];
  const all = getAllBlogPosts().filter((post) => post.id !== current.id);
  const sameCategory = current.category
    ? all.filter((post) => post.category === current.category)
    : [];
  const seen = new Set<string>();
  const combined = [...sameCategory, ...all].filter((post) => {
    if (seen.has(post.id)) return false;
    seen.add(post.id);
    return true;
  });
  return combined.slice(0, limit);
}
