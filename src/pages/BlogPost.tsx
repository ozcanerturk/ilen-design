import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Calendar,
  Check,
  Clock,
  Copy,
  Facebook,
  Tag,
  User,
} from 'lucide-react';
import Seo from '../components/Seo';
import {
  fetchPublishedBlogPostBySlug,
  fetchPublishedBlogPosts,
  type BlogPost as BlogPostModel,
} from '../services/blogQueries';
import { renderBlogContent } from '../utils/blogContent';
import {
  absoluteUrl,
  buildBlogPostingSchema,
  buildBreadcrumbSchema,
  canonicalUrl,
  DEFAULT_OG_IMAGE,
  getBlogPostPath,
  truncateSeoDescription,
} from '../utils/seo';

const formatBlogDate = (value: string | undefined) => {
  if (!value) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('tr-TR', { year: 'numeric', month: 'short', day: 'numeric' });
};

const WhatsAppIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

const XIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

export default function BlogPostPage() {
  const params = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const slug = params.slug?.trim() || '';
  const [post, setPost] = useState<BlogPostModel | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<BlogPostModel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (!slug) {
      setNotFound(true);
      setIsLoading(false);
      return () => {
        isMounted = false;
      };
    }
    setIsLoading(true);
    setNotFound(false);

    Promise.all([fetchPublishedBlogPostBySlug(slug), fetchPublishedBlogPosts()])
      .then(([nextPost, allPosts]) => {
        if (!isMounted) return;
        if (!nextPost) {
          setNotFound(true);
          setPost(null);
        } else {
          setPost(nextPost);
          const sameCategory = allPosts.filter(
            (item) =>
              item.id !== nextPost.id &&
              (nextPost.category ? (item.category || '') === nextPost.category : true)
          );
          const fallback = allPosts.filter((item) => item.id !== nextPost.id);
          const seen = new Set<string>();
          const combined = [...sameCategory, ...fallback].filter((item) => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
          setRelatedPosts(combined.slice(0, 4));
        }
      })
      .catch(() => {
        if (isMounted) setNotFound(true);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [slug]);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
      setScrollProgress(progress);
      setShowScrollTop(scrollTop > 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [post]);

  const seoCanonical = useMemo(() => (post ? canonicalUrl(getBlogPostPath(post.slug)) : ''), [post]);
  const seoDescription = useMemo(() => {
    if (!post) return '';
    return truncateSeoDescription(post.seoDescription || post.excerpt || post.title, 300);
  }, [post]);
  const seoTitle = post ? (post.seoTitle || `${post.title} | ilen Design`) : 'Blog yazısı yükleniyor | ilen Design';
  const seoImage = post?.coverImageUrl ? absoluteUrl(post.coverImageUrl) : DEFAULT_OG_IMAGE;
  const seoStructuredData = useMemo(() => {
    if (!post) return undefined;
    return [
      buildBlogPostingSchema({
        title: post.title,
        description: seoDescription,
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
  }, [post, seoDescription]);

  useEffect(() => {
    if (notFound) {
      const timeoutId = window.setTimeout(() => {
        navigate('/blog', { replace: true });
      }, 0);
      return () => window.clearTimeout(timeoutId);
    }
    return undefined;
  }, [notFound, navigate]);

  const shareUrl = post ? canonicalUrl(getBlogPostPath(post.slug)) : '';
  const shareTitle = post?.title || '';

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* noop */
    }
  };

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <div className="public-page-surface blog-page-surface min-h-screen bg-[#fafaf9] text-stone-900">
      <Seo
        title={seoTitle}
        description={seoDescription || 'ilen Design blog yazısı.'}
        canonical={seoCanonical}
        ogTitle={seoTitle}
        ogDescription={seoDescription || 'ilen Design blog yazısı.'}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonical}
        ogImage={seoImage}
        ogType="article"
        robots={post?.seoNoIndex ? 'noindex,follow' : undefined}
        structuredData={seoStructuredData}
      />

      <div className="fixed left-0 top-0 z-50 h-0.5 w-full bg-transparent" aria-hidden="true">
        <div
          className="h-full bg-[#D4AF37] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <article className="pt-[calc(var(--app-header-height,6rem)+0.75rem)]">
        <div className="mx-auto max-w-3xl px-3 pb-10 sm:px-4 lg:px-6">
          {/* Compact breadcrumb */}
          <nav aria-label="Konum" className="mb-3 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500">
            <Link to="/" className="hover:text-[#0a261d]">Ana Sayfa</Link>
            <span className="text-stone-300">/</span>
            <Link to="/blog" className="hover:text-[#0a261d]">Blog</Link>
            {post?.category && (
              <>
                <span className="text-stone-300">/</span>
                <span className="text-[#0a261d]">{post.category}</span>
              </>
            )}
          </nav>

          {isLoading ? (
            <div className="space-y-3">
              <div className="h-3 w-32 animate-pulse rounded bg-stone-200" />
              <div className="h-8 w-full animate-pulse rounded bg-stone-200" />
              <div className="h-8 w-4/5 animate-pulse rounded bg-stone-200" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-stone-100" />
              <div className="aspect-[16/9] w-full animate-pulse rounded-lg bg-stone-200" />
              <div className="space-y-2 pt-1">
                <div className="h-3 w-full animate-pulse rounded bg-stone-100" />
                <div className="h-3 w-11/12 animate-pulse rounded bg-stone-100" />
                <div className="h-3 w-10/12 animate-pulse rounded bg-stone-100" />
              </div>
            </div>
          ) : !post ? (
            <div className="rounded-lg border border-stone-200 bg-white px-4 py-8 text-center">
              <p className="text-sm font-bold text-stone-700">Yazı bulunamadı.</p>
              <Link
                to="/blog"
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#0a261d] hover:text-[#D4AF37]"
              >
                Blog'a dön <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <>
              {/* Compact header */}
              <header className="mb-4">
                <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">
                  {post.category && (
                    <span className="inline-flex items-center gap-1 text-[#0a261d]">
                      <Tag className="h-2.5 w-2.5" />
                      {post.category}
                    </span>
                  )}
                  {post.publishedAt && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-2.5 w-2.5" />
                      {formatBlogDate(post.publishedAt)}
                    </span>
                  )}
                  {post.readingTimeMinutes && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-2.5 w-2.5" />
                      {post.readingTimeMinutes} dk
                    </span>
                  )}
                  {post.author && (
                    <span className="inline-flex items-center gap-1">
                      <User className="h-2.5 w-2.5" />
                      {post.author}
                    </span>
                  )}
                </div>
                <h1 className="font-serif text-2xl leading-tight text-stone-900 sm:text-3xl lg:text-[34px]">
                  {post.title}
                </h1>
                {post.excerpt && (
                  <p className="mt-2 text-[15px] leading-snug text-stone-600 sm:text-base">
                    {post.excerpt}
                  </p>
                )}
              </header>

              {post.coverImageUrl && (
                <figure className="mb-5 overflow-hidden rounded-lg border border-stone-200">
                  <img
                    src={post.coverImageUrl}
                    alt={post.coverImageAlt || post.title}
                    loading="eager"
                    decoding="async"
                    className="block w-full object-cover"
                  />
                </figure>
              )}

              <div className="blog-post-content">{renderBlogContent(post.content)}</div>

              {/* Tags + Share compact row */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-4">
                {post.tags && post.tags.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {post.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600 hover:bg-stone-200 hover:text-[#0a261d]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : <div />}

                <div className="flex items-center gap-1.5">
                  <span className="mr-1 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500">
                    Paylaş:
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`${shareTitle} — ${shareUrl}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp'ta paylaş"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-stone-200 bg-white text-[#25D366] transition-colors hover:border-[#25D366]/50"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="X'te paylaş"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-stone-200 bg-white text-stone-900 transition-colors hover:border-stone-400"
                  >
                    <XIcon className="h-3 w-3" />
                  </a>
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook'ta paylaş"
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-stone-200 bg-white text-[#1877F2] transition-colors hover:border-[#1877F2]/50"
                  >
                    <Facebook className="h-3.5 w-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    aria-label="Bağlantıyı kopyala"
                    className={`inline-flex h-7 items-center gap-1 rounded border px-2 text-[10px] font-bold uppercase tracking-[0.1em] transition-colors ${
                      copied
                        ? 'border-[#0a261d] bg-[#0a261d] text-white'
                        : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
                    }`}
                  >
                    {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    {copied ? 'Kopyalandı' : 'Kopyala'}
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <Link
                  to="/blog"
                  className="group/back inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500 hover:text-[#0a261d]"
                >
                  <ArrowLeft className="h-3 w-3 transition-transform group-hover/back:-translate-x-0.5" />
                  Tüm Yazılar
                </Link>
              </div>
            </>
          )}
        </div>

        {/* Related posts - compact grid */}
        {!isLoading && post && relatedPosts.length > 0 && (
          <section className="border-t border-stone-200 bg-white py-8">
            <div className="mx-auto max-w-6xl px-3 sm:px-4 lg:px-6">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2 className="font-serif text-lg text-stone-900 sm:text-xl">
                  Diğer Yazılar
                  <span className="ml-1.5 text-sm font-normal text-stone-400">·{relatedPosts.length}</span>
                </h2>
                <Link
                  to="/blog"
                  className="group/all inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a261d] hover:text-[#D4AF37]"
                >
                  Tümünü Gör
                  <ArrowRight className="h-3 w-3 transition-transform group-hover/all:translate-x-0.5" />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {relatedPosts.map((related) => (
                  <Link
                    key={related.id}
                    to={getBlogPostPath(related.slug)}
                    className="group/rel flex h-full flex-col overflow-hidden rounded-lg border border-stone-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4AF37]/50 hover:shadow-md"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
                      {related.coverImageUrl ? (
                        <img
                          src={related.coverImageUrl}
                          alt={related.coverImageAlt || related.title}
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover/rel:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-stone-300">
                          <Tag className="h-6 w-6" />
                        </div>
                      )}
                      {related.category && (
                        <span className="absolute left-2 top-2 rounded-sm bg-white/95 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#0a261d] shadow-sm">
                          {related.category}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-1.5 p-3">
                      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.1em] text-stone-500">
                        {related.publishedAt && <span>{formatBlogDate(related.publishedAt)}</span>}
                        {related.readingTimeMinutes && (
                          <>
                            {related.publishedAt && <span className="text-stone-300">·</span>}
                            <span className="inline-flex items-center gap-0.5">
                              <Clock className="h-2.5 w-2.5" />
                              {related.readingTimeMinutes}dk
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="line-clamp-2 font-serif text-[14px] leading-snug text-stone-900 transition-colors group-hover/rel:text-[#0a261d]">
                        {related.title}
                      </h3>
                      {related.excerpt && (
                        <p className="line-clamp-2 text-[11.5px] leading-snug text-stone-600">
                          {related.excerpt}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </article>

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Sayfa başına dön"
        className={`fixed bottom-4 right-4 z-40 flex h-9 w-9 items-center justify-center rounded-full bg-[#0a261d] text-white shadow-md transition-all duration-200 hover:bg-[#D4AF37] hover:text-[#0a261d] ${
          showScrollTop ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
        }`}
      >
        <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.5} />
      </button>
    </div>
  );
}
