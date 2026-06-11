import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  absoluteUrl,
  buildBlogPostingSchema,
  buildBreadcrumbSchema,
  canonicalUrl,
  DEFAULT_OG_IMAGE,
  getBlogPostPath,
  truncateSeoDescription,
} from '@/src/utils/seo';
import { seoToMetadata } from '../../../_lib/seoToMetadata';
import StructuredData from '../../../_lib/StructuredData';
import {
  getBlogPostBySlug,
  getBlogSlugs,
  getRelatedBlogPosts,
} from '../../../_lib/blogSnapshot';
import {
  BLOG_ARTICLE_COVER_SIZES,
  getBlogCoverPreload,
} from '../../../_lib/blogCoverPreload';
import { fetchPriorityAttr, imagePreloadAttrs } from '@/src/utils/fetchPriorityAttr';
import BlogArticle from './BlogArticle';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// SSG: snapshot'taki tum yayinlanmis yazilar build-time'da uretilir.
export function generateStaticParams() {
  return getBlogSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(decodeURIComponent(slug));

  if (!post) {
    return {
      title: 'Yazı bulunamadı',
      description: 'Aradığınız blog yazısı bulunamadı.',
      robots: { index: false, follow: true },
    };
  }

  // Meta description: Google ~155-160 karakterde keser; onceki 300 limiti
  // SERP'te kirpik gorunuyordu (canli denetim: 287 krk). Schema (BlogPosting)
  // tarafindaki 300'luk uzun aciklama asagida ayrica hesaplanir, o serbest.
  const description = truncateSeoDescription(
    post.seoDescription || post.excerpt || post.title
  );
  const url = canonicalUrl(getBlogPostPath(post.slug));
  const ogImage = post.coverImageUrl ? absoluteUrl(post.coverImageUrl) : DEFAULT_OG_IMAGE;

  // Root layout template'i (%s - İlen Design) son eki ekler; seoTitle veya
  // post.title bu eki icerirse cift olusur, temizliyoruz (eski "|" + yeni "-").
  const rawTitle = post.seoTitle || post.title;
  const title = rawTitle.replace(/\s*[|-]\s*İlen Design\s*$/i, '').trim();

  return seoToMetadata({
    title,
    description,
    canonical: url,
    robots: post.seoNoIndex ? 'noindex,follow' : undefined,
    ogTitle: post.seoTitle || `${title} - İlen Design`,
    ogDescription: description,
    ogUrl: url,
    ogType: 'article',
    ogImage,
    ogImageAlt: post.coverImageAlt || post.title,
  });
}

// content (yazi govdesi) snapshot'ta TUTULMAZ -> client'ta canli Firestore'dan
// yuklenir. Bilinmeyen bir slug snapshot'ta yoksa, yine de client deneyebilsin
// diye 404 atmiyoruz; client bulamazsa /blog'a yonlendirir.
export const dynamicParams = true;

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const decodedSlug = decodeURIComponent(slug);
  const post = getBlogPostBySlug(decodedSlug);

  // Snapshot'ta yoksa: build-time olmayan (yeni yayinlanmis) bir yazi olabilir.
  // BlogArticle client'ta Firestore'dan dener; bulamazsa 404 davranisi orada.
  if (!post) {
    return <BlogArticle slug={decodedSlug} initialPost={null} relatedPosts={[]} />;
  }

  const description = truncateSeoDescription(
    post.seoDescription || post.excerpt || post.title,
    300
  );
  const related = getRelatedBlogPosts(post.slug, 3);
  // PERF: kapak (LCP) gorselini head'den preload et; tarayici HTML'i alir
  // almaz indirmeye baslar (gorsel markup'i body'de gec kesfediliyordu).
  const coverPreload = getBlogCoverPreload(post, BLOG_ARTICLE_COVER_SIZES);

  const structuredData = [
    buildBlogPostingSchema({
      title: post.title,
      description,
      slug: post.slug,
      publishedAt: post.publishedAt,
      updatedAt: post.updatedAt,
      author: post.author,
      imageUrl: post.coverImageUrl,
      keywords: post.seoKeywords,
      category: post.category,
    }),
    buildBreadcrumbSchema([
      { name: 'Ana Sayfa', path: '/' },
      { name: 'Blog', path: '/blog' },
      { name: post.title, path: getBlogPostPath(post.slug) },
    ]),
  ];

  return (
    <>
      {coverPreload && (
        <link
          rel="preload"
          as="image"
          href={coverPreload.href}
          {...imagePreloadAttrs(coverPreload)}
          {...(coverPreload.type ? { type: coverPreload.type } : {})}
          {...fetchPriorityAttr('high')}
        />
      )}
      <StructuredData data={structuredData} />
      <BlogArticle slug={post.slug} initialPost={post} relatedPosts={related} />
    </>
  );
}
