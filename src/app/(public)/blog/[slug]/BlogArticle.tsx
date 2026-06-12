'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Facebook,
} from 'lucide-react';
import type { SnapshotBlogPost } from '../../../_lib/blogSnapshot';
import { BLOG_ARTICLE_COVER_SIZES } from '../../../_lib/blogCoverPreload';
import { ResponsivePicture } from '@/src/components/ui/ResponsivePicture';
import {
  fetchPublishedBlogPostBySlug,
  type BlogPost as FirestoreBlogPost,
} from '@/src/services/blogQueries';
import { renderBlogContent } from '@/src/utils/blogContent';
import { canonicalUrl, getBlogPostPath } from '@/src/utils/seo';

const formatBlogDate = (value: string | undefined): string => {
  if (!value) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' });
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

/* Paylaşım butonları — makale sonunda yatay, xl+ ekranda sol rayda dikey. */
const ShareCluster: React.FC<{
  vertical?: boolean;
  shareUrl: string;
  shareTitle: string;
  copied: boolean;
  onCopy: () => void;
}> = ({ vertical, shareUrl, shareTitle, copied, onCopy }) => {
  const itemClass =
    'inline-flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white shadow-sm transition-colors';
  return (
    <div className={vertical ? 'flex flex-col items-center gap-2.5' : 'flex items-center gap-2'}>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${shareTitle} — ${shareUrl}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp'ta paylaş"
        className={`${itemClass} text-[#25D366] hover:border-[#25D366]/50 hover:bg-[#25D366]/5`}
      >
        <WhatsAppIcon className="h-4 w-4" />
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="X'te paylaş"
        className={`${itemClass} text-stone-900 hover:border-stone-400`}
      >
        <XIcon className="h-3.5 w-3.5" />
      </a>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Facebook'ta paylaş"
        className={`${itemClass} text-[#1877F2] hover:border-[#1877F2]/50 hover:bg-[#1877F2]/5`}
      >
        <Facebook className="h-4 w-4" />
      </a>
      <button
        type="button"
        onClick={onCopy}
        aria-label="Bağlantıyı kopyala"
        className={
          vertical
            ? `${itemClass} ${copied ? '!border-[#0a261d] !bg-[#0a261d] text-white' : 'text-stone-600 hover:border-stone-400'}`
            : `inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[12px] font-semibold shadow-sm transition-colors ${
                copied
                  ? 'border-[#0a261d] bg-[#0a261d] text-white'
                  : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
              }`
        }
      >
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        {!vertical && (copied ? 'Kopyalandı' : 'Kopyala')}
      </button>
    </div>
  );
};

interface BlogArticleProps {
  slug: string;
  /** Snapshot'tan gelen META veri (SSG ile HTML'de hazir). content YOK. */
  initialPost: SnapshotBlogPost | null;
  relatedPosts: SnapshotBlogPost[];
  /** Sunucuda render edilen ek bloklar (orn. "İlgili Ürünler" SEO ic-link
      bolumu). Client bilesenin children'i RSC payload'inda server-rendered
      kalir -> linkler ilk HTML'de; ayrica blog-page-surface icinde durdugu
      icin dark tema override'lari uygulanir. */
  children?: React.ReactNode;
}

export default function BlogArticle({ slug, initialPost, relatedPosts, children }: BlogArticleProps) {
  const router = useRouter();
  // Govde (content) icin Firestore'dan gelen tam yazi.
  const [fullPost, setFullPost] = useState<FirestoreBlogPost | null>(null);
  const [contentState, setContentState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [notFound, setNotFound] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [copied, setCopied] = useState(false);

  // Govdeyi (ve snapshot yoksa tum yaziyi) canli Firestore'dan yukle.
  useEffect(() => {
    let mounted = true;
    if (!slug) {
      setNotFound(true);
      setContentState('error');
      return () => {
        mounted = false;
      };
    }
    setContentState('loading');
    fetchPublishedBlogPostBySlug(slug)
      .then((post) => {
        if (!mounted) return;
        if (!post) {
          // Snapshot'ta da yoksa gercekten yok -> 404 davranisi.
          if (!initialPost) setNotFound(true);
          setContentState('error');
          return;
        }
        setFullPost(post);
        setContentState('ready');
      })
      .catch(() => {
        if (!mounted) return;
        if (!initialPost) setNotFound(true);
        setContentState('error');
      });
    return () => {
      mounted = false;
    };
  }, [slug, initialPost]);

  // Snapshot yoksa ve canli da bulamadiysak /blog'a yonlendir.
  useEffect(() => {
    if (notFound && !initialPost) {
      const id = window.setTimeout(() => router.replace('/blog'), 1200);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [notFound, initialPost, router]);

  // Okuma ilerlemesi + scroll-to-top.
  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0);
      setShowScrollTop(scrollTop > 600);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [contentState]);

  // SSG meta tercih edilir; yoksa canli yaziya dus.
  const meta = useMemo(() => {
    if (initialPost) {
      return {
        title: initialPost.title,
        excerpt: initialPost.excerpt,
        coverImageUrl: initialPost.coverImageUrl,
        coverImageVariants: initialPost.coverImageVariants,
        coverImageAlt: initialPost.coverImageAlt || initialPost.title,
        category: initialPost.category,
        author: initialPost.author,
        publishedAt: initialPost.publishedAt,
        readingTimeMinutes: initialPost.readingTimeMinutes,
        tags: initialPost.tags,
        slug: initialPost.slug,
      };
    }
    if (fullPost) {
      return {
        title: fullPost.title,
        excerpt: fullPost.excerpt,
        coverImageUrl: fullPost.coverImageUrl,
        coverImageVariants: fullPost.coverImageVariants,
        coverImageAlt: fullPost.coverImageAlt || fullPost.title,
        category: fullPost.category || '',
        author: fullPost.author || 'İlen Design',
        publishedAt: fullPost.publishedAt || '',
        readingTimeMinutes: fullPost.readingTimeMinutes || 0,
        tags: fullPost.tags || [],
        slug: fullPost.slug,
      };
    }
    return null;
  }, [initialPost, fullPost]);

  const shareUrl = meta ? canonicalUrl(getBlogPostPath(meta.slug)) : '';
  const shareTitle = meta?.title || '';
  const hasCover = Boolean(meta?.coverImageUrl);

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

  // Gercekten bulunamadi durumu (ne snapshot ne canli).
  if (notFound && !meta) {
    return (
      <div className="public-page-surface blog-page-surface min-h-screen bg-stone-50 text-stone-900 transition-colors duration-300">
        <div className="mx-auto max-w-3xl px-4 pt-[calc(var(--app-header-height,6rem)+3rem)] pb-16 text-center">
          <p className="text-2xl font-bold tracking-tight text-stone-900">Yazı bulunamadı.</p>
          <p className="mt-2 text-sm text-stone-500">Blog'a yönlendiriliyorsunuz…</p>
          <Link
            href="/blog"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#0a261d] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
          >
            Blog'a Dön <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="public-page-surface blog-page-surface min-h-screen bg-stone-50 text-stone-900 transition-colors duration-300">
      {/* Okuma ilerleme çubuğu */}
      <div className="fixed left-0 top-0 z-50 h-[2px] w-full bg-transparent" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-[#D4AF37] to-[#F8DE7A] transition-[width] duration-150 ease-out"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      <article>
        {/* Hero bandi — ortalanmis baslik blogu; kapak gorseli bandin uzerine
            tasar. Renk inline style ile (bg-[#0a261d] utility'si dark temada
            altina cevrildigi icin); dark override'i .blog-hero-band kuralinda. */}
        <header
          className="blog-hero-band relative overflow-hidden"
          style={{ backgroundColor: '#0a261d' }}
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(560px 220px at 50% 0%, rgba(212, 175, 55, 0.14), transparent 70%)',
            }}
            aria-hidden="true"
          />
          <div
            className={`relative mx-auto max-w-4xl px-4 pt-[calc(var(--app-header-height,6rem)+2.25rem)] text-center sm:px-6 ${
              hasCover ? 'pb-32 sm:pb-40' : 'pb-12 sm:pb-14'
            }`}
          >
            <nav
              aria-label="Konum"
              className="mb-6 flex flex-wrap items-center justify-center gap-1.5 text-[12px] font-medium text-white/40"
            >
              <Link href="/" className="transition-colors hover:text-[#D4AF37]">
                Ana Sayfa
              </Link>
              <span className="text-white/25">/</span>
              <Link href="/blog" className="transition-colors hover:text-[#D4AF37]">
                Blog
              </Link>
              {meta?.category && (
                <>
                  <span className="text-white/25">/</span>
                  <span className="text-white/70">{meta.category}</span>
                </>
              )}
            </nav>

            {meta && (
              <>
                {meta.category && (
                  <span className="mb-4 inline-flex items-center rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4AF37]">
                    {meta.category}
                  </span>
                )}
                <h1 className="mx-auto max-w-3xl text-balance text-3xl font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[44px]">
                  {meta.title}
                </h1>
                {meta.excerpt && (
                  <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-white/65 sm:text-[17px]">
                    {meta.excerpt}
                  </p>
                )}

                <div className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[13px] font-medium text-white/60">
                  <span className="inline-flex items-center gap-2 font-semibold text-white">
                    <span className="blog-gold-chip flex h-8 w-8 items-center justify-center rounded-full bg-[#D4AF37] text-[12px] font-bold text-[#0a261d]">
                      {(meta.author || 'İ').charAt(0).toUpperCase()}
                    </span>
                    {meta.author}
                  </span>
                  {meta.publishedAt && (
                    <>
                      <span className="text-white/25">·</span>
                      <span>{formatBlogDate(meta.publishedAt)}</span>
                    </>
                  )}
                  {meta.readingTimeMinutes ? (
                    <>
                      <span className="text-white/25">·</span>
                      <span>{meta.readingTimeMinutes} dk okuma</span>
                    </>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Kapak görseli — bandin uzerine tasar; SSG ile anında HTML'de (LCP) */}
        {meta?.coverImageUrl && (
          <div className="relative z-10 mx-auto -mt-24 max-w-4xl px-4 sm:-mt-28 sm:px-6">
            <figure className="overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/10 sm:rounded-3xl">
              {/* CLS fix: kapaklar upload pipeline'inda 16:9 normalize ediliyor
                  (orn. 768x432). width/height + aspect-[16/9] ile tarayici alani
                  GORSEL INMEDEN rezerve eder; eskiden boyutsuz <img> yuklenince
                  altindaki tum makale govdesi asagi itiliyordu. sizes degeri
                  page.tsx'teki preload ile AYNI sabitten (BLOG_ARTICLE_COVER_SIZES)
                  gelir; ikisi senkron kalmali. */}
              <ResponsivePicture
                src={meta.coverImageUrl}
                variants={meta.coverImageVariants}
                sizes={BLOG_ARTICLE_COVER_SIZES}
                alt={meta.coverImageAlt}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                width={768}
                height={432}
                className="block aspect-[16/9] h-auto w-full object-cover"
              />
            </figure>
          </div>
        )}

        {/* Govde kolonu + xl ekranda sol yapiskan paylasim rayi */}
        <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6 sm:pt-12">
          {meta && (
            <aside className="absolute inset-y-0 -left-24 hidden w-14 xl:block">
              <div className="sticky top-[calc(var(--app-header-height,6rem)+2.5rem)] flex flex-col items-center gap-3 pt-1">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">
                  Paylaş
                </span>
                <ShareCluster
                  vertical
                  shareUrl={shareUrl}
                  shareTitle={shareTitle}
                  copied={copied}
                  onCopy={handleCopy}
                />
              </div>
            </aside>
          )}

          {/* Yazı gövdesi — Firestore'dan canlı */}
          {contentState === 'loading' ? (
            // CLS: govde Firestore'dan gec gelir; iskelete min yukseklik
            // rezerve ederek icerik gelince etiket/paylasim/ilgili-yazilar
            // bloklarinin viewport icinde buyuk sicrama yapmasini azaltiyoruz
            // (makaleler her zaman bir ekran boyundan uzun).
            <div className="min-h-[60vh] space-y-3" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-4 animate-pulse rounded-full bg-stone-100"
                  style={{ width: `${[100, 96, 88, 100, 92, 70][i]}%` }}
                />
              ))}
            </div>
          ) : contentState === 'error' && !fullPost ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-5 text-center text-sm font-semibold text-amber-800">
              Yazı içeriği şu an yüklenemedi. Lütfen sayfayı yenileyin.
            </div>
          ) : fullPost ? (
            <div className="blog-post-content">{renderBlogContent(fullPost.content)}</div>
          ) : null}

          {/* Etiketler + paylaşım (paylasim xl'de sol rayda) */}
          {meta && (
            <div className="mt-10 flex flex-col gap-4 border-t border-stone-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              {meta.tags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {meta.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-stone-100 px-3 py-1 text-[12px] font-medium text-stone-600"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : (
                <div />
              )}

              <div className="flex items-center gap-2.5 xl:hidden">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400">
                  Paylaş
                </span>
                <ShareCluster
                  shareUrl={shareUrl}
                  shareTitle={shareTitle}
                  copied={copied}
                  onCopy={handleCopy}
                />
              </div>
            </div>
          )}

          {/* Yazar kartı */}
          {meta && (
            <div className="mt-8 flex items-center gap-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0a261d] text-[16px] font-bold text-white">
                {(meta.author || 'İ').charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-bold tracking-tight text-stone-900">{meta.author}</p>
                <p className="mt-0.5 text-[13px] leading-relaxed text-stone-500">
                  Doğal ve özgün ahşap saksı, bahçe çiti ve dış mekan ürünleri atölyesi.
                </p>
              </div>
              <Link
                href="/hakkimizda"
                className="ml-auto hidden shrink-0 items-center gap-1 text-[13px] font-semibold text-[#0a261d] transition-colors hover:text-[#D4AF37] sm:inline-flex"
              >
                Hakkımızda
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Sunucuda render edilen ek bloklar (İlgili Ürünler vb.) */}
          {children}

          <div className="mt-8">
            <Link
              href="/blog"
              className="group/back inline-flex items-center gap-1.5 text-[13px] font-semibold text-stone-500 transition-colors hover:text-[#0a261d]"
            >
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover/back:-translate-x-1" />
              Tüm Yazılar
            </Link>
          </div>
        </div>

        {/* İlgili yazılar */}
        {relatedPosts.length > 0 && (
          <section className="border-t border-stone-200">
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
              <div className="mb-7 flex items-center justify-between gap-3">
                <h2 className="text-2xl font-bold tracking-tight text-stone-900">İlgili Yazılar</h2>
                <Link
                  href="/blog"
                  className="group/all inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0a261d] transition-colors hover:text-[#D4AF37]"
                >
                  Tümünü Gör
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/all:translate-x-1" />
                </Link>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {relatedPosts.map((related) => (
                  <Link
                    key={related.id}
                    href={getBlogPostPath(related.slug)}
                    className="group/rel flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-stone-900">
                      {related.coverImageUrl ? (
                        <ResponsivePicture
                          src={related.coverImageUrl}
                          variants={related.coverImageVariants}
                          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
                          alt={related.coverImageAlt || related.title}
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover/rel:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-stone-700 to-stone-900 text-stone-500">
                          <BookOpen className="h-9 w-9" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col gap-2.5 p-5">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold uppercase tracking-[0.14em]">
                        {related.category && (
                          <span className="text-[#0a261d]">{related.category}</span>
                        )}
                        {related.category && related.publishedAt && (
                          <span className="text-stone-300">·</span>
                        )}
                        {related.publishedAt && (
                          <span className="font-semibold text-stone-400">
                            {formatBlogDate(related.publishedAt)}
                          </span>
                        )}
                      </div>
                      <h3 className="line-clamp-2 text-[17px] font-bold leading-snug tracking-tight text-stone-900">
                        {related.title}
                      </h3>
                      {related.excerpt && (
                        <p className="line-clamp-2 text-[13.5px] leading-relaxed text-stone-600">
                          {related.excerpt}
                        </p>
                      )}
                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
                        {related.readingTimeMinutes ? (
                          <span className="text-[12px] font-semibold text-stone-400">
                            {related.readingTimeMinutes} dk okuma
                          </span>
                        ) : (
                          <span />
                        )}
                        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-400 transition-colors duration-300 group-hover/rel:border-[#0a261d] group-hover/rel:bg-[#0a261d] group-hover/rel:text-white">
                          <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
                        </span>
                      </div>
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
        className={`fixed bottom-5 right-5 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-[#0a261d] text-white shadow-lg transition-all duration-300 hover:bg-[#D4AF37] hover:text-[#0a261d] ${
          showScrollTop ? 'opacity-100' : 'pointer-events-none translate-y-3 opacity-0'
        }`}
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
