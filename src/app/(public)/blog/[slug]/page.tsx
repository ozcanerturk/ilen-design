import type { Metadata } from 'next';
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
import Link from 'next/link';
import {
  getBlogPostBySlug,
  getBlogSlugs,
  getRelatedBlogPosts,
} from '../../../_lib/blogSnapshot';
import { getAllProducts } from '../../../_lib/productSnapshot';
import { getProductPath } from '@/src/utils/seo';
import { resizeImageUrl } from '@/src/utils/imageResizing';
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

  // SEO IC-LINK: "İlgili Ürünler" — blog yazisindan urun/kategori sayfalarina
  // SUNUCUDA render edilen linkler. Blog, otorite stratejisinin motoru;
  // kazandigi otoriteyi bu blokla urun sayfalarina akitir (ic link denetimi
  // bulgusu: blog yazilari urunlere hic link vermiyordu). Urunler snapshot'tan
  // deterministik secilir (gorselli ilk 3); gorseller /cdn-cgi/image ile
  // kucultulur, lazy yuklenir (LCP'ye etkisi yok). Blok, BlogArticle'a children
  // olarak gecer: RSC payload'inda server-rendered kalir (linkler ilk HTML'de)
  // ve blog-page-surface icine girdigi icin dark tema override'lari uygulanir.
  const relatedProducts = getAllProducts()
    .filter((p) => Boolean(p.imageUrl))
    .slice(0, 3);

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
      <BlogArticle slug={post.slug} initialPost={post} relatedPosts={related}>
        {relatedProducts.length > 0 && (
          <section
            aria-label="İlgili ürünler"
            className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <div className="mb-1 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <span className="h-px w-5 bg-[#D4AF37]" />
              Atölyeden
            </div>
            <h2 className="mb-5 text-xl font-bold tracking-tight text-stone-900">
              İlgili Ürünler
            </h2>
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5">
              {relatedProducts.map((product) => (
                <li key={product.id}>
                  <Link href={getProductPath(product)} className="group block">
                    <span className="block overflow-hidden rounded-xl ring-1 ring-stone-200">
                      <img
                        src={resizeImageUrl(product.imageUrl ?? '', { width: 400 })}
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    </span>
                    <span className="mt-2.5 block truncate text-[14px] font-semibold text-stone-900">
                      {product.name}
                    </span>
                    {typeof product.price === 'number' && (
                      <span className="mt-0.5 block text-[13px] font-medium text-stone-500">
                        {product.price.toLocaleString('tr-TR')} ₺
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-stone-100 pt-5 text-[14.5px] leading-relaxed text-stone-600">
              Tüm modeller için{' '}
              <Link
                href="/urunler/dis-mekan-ahsap-saksi"
                className="font-semibold text-[#0a261d] underline decoration-[#D4AF37] underline-offset-2 hover:text-[#D4AF37]"
              >
                dış mekan ahşap saksı
              </Link>{' '}
              koleksiyonumuzu inceleyin; ölçünüz standart boyların dışındaysa{' '}
              <Link
                href="/ozel-olcu-ahsap-saksi"
                className="font-semibold text-[#0a261d] underline decoration-[#D4AF37] underline-offset-2 hover:text-[#D4AF37]"
              >
                özel ölçü ahşap saksı
              </Link>{' '}
              üretimimize göz atın.
            </p>
          </section>
        )}
      </BlogArticle>
    </>
  );
}
