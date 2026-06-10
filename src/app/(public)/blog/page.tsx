import type { Metadata } from 'next';
import Link from 'next/link';
import {
  buildBlogCollectionSchema,
  buildBreadcrumbSchema,
  canonicalUrl,
  DEFAULT_OG_IMAGE,
  getBlogPostPath,
} from '@/src/utils/seo';
import { seoToMetadata } from '../../_lib/seoToMetadata';
import StructuredData from '../../_lib/StructuredData';
import { getAllBlogPosts } from '../../_lib/blogSnapshot';
import {
  BLOG_FEATURED_COVER_SIZES,
  getBlogCoverPreload,
} from '../../_lib/blogCoverPreload';
import { fetchPriorityAttr, imagePreloadAttrs } from '@/src/utils/fetchPriorityAttr';
import BlogIndex from './BlogIndex';

const seoDescription =
  'Ahşap saksı seçimi, bahçe çiti bakımı, dış mekan ahşap tasarımları ve deck döşeme — İlen Design rehber yazıları.';
const seoCanonicalUrl = canonicalUrl('/blog');

export const metadata: Metadata = seoToMetadata({
  title: 'Blog',
  description: seoDescription,
  canonical: seoCanonicalUrl,
  ogTitle: 'Blog - İlen Design',
  ogDescription: seoDescription,
  ogUrl: seoCanonicalUrl,
  ogType: 'website',
  ogImage: DEFAULT_OG_IMAGE,
  ogImageAlt: 'İlen Design Blog — ahşap saksı ve dış mekan tasarımı rehberleri',
  twitterCard: 'summary_large_image',
});

// SSG: tum yayinlanmis blog yazilari HTML'de server-render edilir.
// Eski versiyonda /blog client-only idi -> Googlebot HTML'de tek bir yazi
// linki goremiyordu. Artik snapshot'tan gercek icerik uretiliyor.
export default function BlogPage() {
  const posts = getAllBlogPosts();
  // PERF: varsayilan gorunumde ilk yazi "one cikan" kart olarak eager+high
  // render edilir (LCP adayi); kapagini head'den preload ediyoruz.
  const featuredCoverPreload = getBlogCoverPreload(posts[0], BLOG_FEATURED_COVER_SIZES);

  const structuredData = [
    buildBlogCollectionSchema(
      posts.map((post) => ({
        title: post.title,
        slug: post.slug,
        publishedAt: post.publishedAt,
        excerpt: post.excerpt,
        imageUrl: post.coverImageUrl,
      }))
    ),
    buildBreadcrumbSchema([
      { name: 'Ana Sayfa', path: '/' },
      { name: 'Blog', path: '/blog' },
    ]),
  ];

  return (
    <>
      {featuredCoverPreload && (
        <link
          rel="preload"
          as="image"
          href={featuredCoverPreload.href}
          {...imagePreloadAttrs(featuredCoverPreload)}
          {...(featuredCoverPreload.type ? { type: featuredCoverPreload.type } : {})}
          {...fetchPriorityAttr('high')}
        />
      )}
      <StructuredData data={structuredData} />

      {/* Gercek gorunur tasarim: editoryel liste (featured + grid + filtre). */}
      <BlogIndex posts={posts} />

      {/* SEO blogu: Googlebot JS calistirmadan da tum yazilari ve ic linkleri
          HTML body'sinde gorsun diye. Gorsel olarak gizli (sr-only).
          BlogIndex zaten gercek <a> linkleri render ediyor; bu blok ek
          guvence (filtre state'i ne olursa olsun tum linkler HTML'de). */}
      {posts.length > 0 && (
        <div className="sr-only">
          <h2>Tüm Blog Yazıları</h2>
          <ul>
            {posts.map((post) => (
              <li key={post.id}>
                <Link href={getBlogPostPath(post.slug)}>
                  {post.category && <span>{post.category}</span>}
                  <span>{post.title}</span>
                  {post.excerpt && <span>{post.excerpt}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
