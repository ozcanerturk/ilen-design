'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Search, Sparkles, X } from 'lucide-react';
import type { SnapshotBlogPost } from '../../_lib/blogSnapshot';
import { BLOG_FEATURED_COVER_SIZES } from '../../_lib/blogCoverPreload';
import { ResponsivePicture } from '@/src/components/ui/ResponsivePicture';
import { getBlogPostPath } from '@/src/utils/seo';

const ALL = '__all__';

const formatBlogDate = (value: string): string => {
  if (!value) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('tr-TR', { year: 'numeric', month: 'long', day: 'numeric' });
};

/* Öne çıkan — hero bandinin uzerine tasan split kart (gorsel 3/5 + metin 2/5). */
const FeaturedPost: React.FC<{ post: SnapshotBlogPost }> = ({ post }) => (
  <Link
    href={getBlogPostPath(post.slug)}
    className="group grid overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-xl transition-shadow duration-300 hover:shadow-2xl md:grid-cols-5"
  >
    <div className="relative aspect-[16/10] overflow-hidden bg-stone-900 md:col-span-3 md:aspect-auto md:min-h-[380px]">
      {post.coverImageUrl ? (
        <ResponsivePicture
          src={post.coverImageUrl}
          variants={post.coverImageVariants}
          // sizes, page.tsx'teki preload ile AYNI sabitten gelir (senkron).
          sizes={BLOG_FEATURED_COVER_SIZES}
          alt={post.coverImageAlt || post.title}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-700 to-stone-900 text-stone-500">
          <BookOpen className="h-12 w-12" />
        </div>
      )}
      <span className="blog-gold-chip absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a261d] shadow-md">
        <Sparkles className="h-3 w-3" strokeWidth={2.5} />
        Öne Çıkan
      </span>
    </div>

    <div className="flex flex-col justify-center gap-3.5 p-6 sm:p-8 md:col-span-2 lg:p-10">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold uppercase tracking-[0.14em]">
        {post.category && <span className="text-[#0a261d]">{post.category}</span>}
        {post.category && post.publishedAt && <span className="text-stone-300">·</span>}
        {post.publishedAt && (
          <span className="font-semibold text-stone-400">{formatBlogDate(post.publishedAt)}</span>
        )}
      </div>

      <h2 className="line-clamp-3 text-2xl font-bold leading-[1.18] tracking-tight text-stone-900 sm:text-[28px]">
        {post.title}
      </h2>

      {post.excerpt && (
        <p className="line-clamp-3 text-[15px] leading-relaxed text-stone-600">{post.excerpt}</p>
      )}

      <div className="mt-2 flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
        {post.readingTimeMinutes ? (
          <span className="text-[12px] font-semibold text-stone-400">
            {post.readingTimeMinutes} dk okuma
          </span>
        ) : (
          <span />
        )}
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[#0a261d]">
          Yazıyı Oku
          <ArrowRight
            className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
            strokeWidth={2.5}
          />
        </span>
      </div>
    </div>
  </Link>
);

/* Standart kart — cerceveli, gorsel ustte; altta meta/baslik/ozet + alt satir. */
const PostCard: React.FC<{ post: SnapshotBlogPost; eager?: boolean; large?: boolean }> = ({
  post,
  eager,
  large,
}) => (
  <Link
    href={getBlogPostPath(post.slug)}
    className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
  >
    <div
      className={`relative overflow-hidden bg-stone-900 ${large ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}
    >
      {post.coverImageUrl ? (
        <ResponsivePicture
          src={post.coverImageUrl}
          variants={post.coverImageVariants}
          sizes={
            large
              ? '(max-width: 1023px) 100vw, 50vw'
              : '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw'
          }
          alt={post.coverImageAlt || post.title}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-700 to-stone-900 text-stone-500">
          <BookOpen className="h-9 w-9" />
        </div>
      )}
    </div>

    <div className={`flex flex-1 flex-col gap-2.5 ${large ? 'p-6' : 'p-5'}`}>
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-bold uppercase tracking-[0.14em]">
        {post.category && <span className="text-[#0a261d]">{post.category}</span>}
        {post.category && post.publishedAt && <span className="text-stone-300">·</span>}
        {post.publishedAt && (
          <span className="font-semibold text-stone-400">{formatBlogDate(post.publishedAt)}</span>
        )}
      </div>

      <h3
        className={`line-clamp-2 font-bold leading-snug tracking-tight text-stone-900 ${
          large ? 'text-[21px]' : 'text-[17px]'
        }`}
      >
        {post.title}
      </h3>

      {post.excerpt && (
        <p className={`line-clamp-2 leading-relaxed text-stone-600 ${large ? 'text-[14.5px]' : 'text-[13.5px]'}`}>
          {post.excerpt}
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-stone-100 pt-4">
        {post.readingTimeMinutes ? (
          <span className="text-[12px] font-semibold text-stone-400">
            {post.readingTimeMinutes} dk okuma
          </span>
        ) : (
          <span />
        )}
        <span className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-400 transition-colors duration-300 group-hover:border-[#0a261d] group-hover:bg-[#0a261d] group-hover:text-white">
          <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
        </span>
      </div>
    </div>
  </Link>
);

interface BlogIndexProps {
  posts: SnapshotBlogPost[];
}

export default function BlogIndex({ posts }: BlogIndexProps) {
  const [activeCategory, setActiveCategory] = useState<string>(ALL);
  const [searchTerm, setSearchTerm] = useState('');

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((post) => {
      if (post.category) counts.set(post.category, (counts.get(post.category) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }, [posts]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const isFiltering = activeCategory !== ALL || normalizedSearch.length > 0;

  const filtered = useMemo(() => {
    return posts.filter((post) => {
      if (activeCategory !== ALL && post.category !== activeCategory) return false;
      if (!normalizedSearch) return true;
      const haystack = `${post.title} ${post.excerpt} ${post.category} ${post.tags.join(' ')}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [posts, activeCategory, normalizedSearch]);

  // Featured yalnizca filtresiz, varsayilan goruntude gosterilir.
  const showFeatured = !isFiltering && filtered.length > 0;
  const featured = showFeatured ? filtered[0] : null;
  const gridPosts = showFeatured ? filtered.slice(1) : filtered;

  // Editoryel hiyerarsi: varsayilan goruntude ilk 2 yazi buyuk kart (2 kolon),
  // kalanlar standart 3'lu grid. Filtrelenmis sonuclar tek tip 3'lu grid.
  const leadPosts = showFeatured ? gridPosts.slice(0, 2) : [];
  const restPosts = showFeatured ? gridPosts.slice(2) : gridPosts;

  const clearFilters = () => {
    setActiveCategory(ALL);
    setSearchTerm('');
  };

  const tabClass = (active: boolean) =>
    `relative shrink-0 pb-3 text-[13.5px] font-semibold whitespace-nowrap transition-colors ${
      active ? 'text-stone-900' : 'text-stone-500 hover:text-[#0a261d]'
    }`;

  return (
    <div className="public-page-surface blog-page-surface min-h-screen bg-stone-50 text-stone-900 transition-colors duration-300">
      {/* Hero bandi — header ile ayni marka yesili, kesintisiz devam eder.
          Renk inline style ile verilir (bg-[#0a261d] utility'si dark temada
          altina cevrildigi icin); dark override'i .blog-hero-band kuralinda. */}
      <section
        className="blog-hero-band relative overflow-hidden"
        style={{ backgroundColor: '#0a261d' }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(640px 240px at 85% 10%, rgba(212, 175, 55, 0.16), transparent 70%)',
          }}
          aria-hidden="true"
        />
        <div
          className={`relative mx-auto max-w-6xl px-4 pt-[calc(var(--app-header-height,6rem)+2.5rem)] sm:px-6 lg:px-8 ${
            showFeatured ? 'pb-28 sm:pb-36' : 'pb-12 sm:pb-14'
          }`}
        >
          <nav
            aria-label="Konum"
            className="mb-6 flex items-center gap-1.5 text-[12px] font-medium text-white/40"
          >
            <Link href="/" className="transition-colors hover:text-[#D4AF37]">
              Ana Sayfa
            </Link>
            <span className="text-white/25">/</span>
            <span className="text-white/70">Blog</span>
          </nav>

          <div className="mb-4 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
            <span className="h-px w-8 bg-[#D4AF37]" />
            İlen Design Rehberi
          </div>

          <h1 className="text-4xl font-bold leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Blog
          </h1>

          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/65 sm:text-base">
            Ahşap saksı seçimi, bahçe çiti bakımı ve dış mekan tasarımı üzerine ilham veren
            rehberler ve pratik öneriler.
          </p>

          {posts.length > 0 && (
            <div className="mt-6 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/45">
              <span>{posts.length} Yazı</span>
              {categories.length > 0 && (
                <>
                  <span className="h-1 w-1 rounded-full bg-[#D4AF37]/60" />
                  <span>{categories.length} Kategori</span>
                </>
              )}
            </div>
          )}
        </div>
      </section>

      <main
        className={`mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8 ${
          showFeatured ? 'relative z-10 -mt-16 sm:-mt-24' : 'pt-8'
        }`}
      >
        {/* Bandin uzerine tasan one cikan kart */}
        {featured && (
          <div className="mb-12 sm:mb-14">
            <FeaturedPost post={featured} />
          </div>
        )}

        {/* Sekme tarzi kategori filtresi + arama */}
        {posts.length > 0 && (
          <div className="mb-9 flex flex-col gap-4 border-b border-stone-200 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div
              className="-mx-1 flex items-center gap-6 overflow-x-auto px-1"
              style={{ scrollbarWidth: 'none' }}
              role="tablist"
              aria-label="Kategoriler"
            >
              <button type="button" onClick={() => setActiveCategory(ALL)} className={tabClass(activeCategory === ALL)}>
                Tümü
                {activeCategory === ALL && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D4AF37]" />
                )}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setActiveCategory(cat.name)}
                  className={tabClass(activeCategory === cat.name)}
                >
                  {cat.name}
                  {activeCategory === cat.name && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#D4AF37]" />
                  )}
                </button>
              ))}
            </div>

            <label className="blog-search group mb-3 flex h-10 w-full items-center gap-2.5 rounded-full border border-stone-200 bg-white pl-4 pr-2 shadow-sm transition-colors focus-within:border-[#D4AF37] focus-within:ring-2 focus-within:ring-[#D4AF37]/15 sm:w-64 sm:shrink-0">
              <Search className="h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Yazılarda ara…"
                className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[14px] text-stone-800 outline-none placeholder:text-stone-400 focus:outline-none focus:ring-0"
                aria-label="Blog yazılarında ara"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Aramayı temizle"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>
          </div>
        )}

        {/* İçerik */}
        {posts.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white px-6 py-16 text-center shadow-sm">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#D4AF37]/10">
              <BookOpen className="h-6 w-6 text-[#D4AF37]" />
            </span>
            <p className="text-xl font-bold tracking-tight text-stone-900">
              Yakında ilk yazımız burada olacak.
            </p>
            <p className="mt-1.5 text-sm text-stone-500">Sizin için rehber içerikler hazırlıyoruz.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-stone-200 bg-white px-6 py-14 text-center shadow-sm">
            <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#D4AF37]/10">
              <Search className="h-6 w-6 text-[#D4AF37]" />
            </span>
            <p className="text-xl font-bold tracking-tight text-stone-900">Sonuç bulunamadı.</p>
            <p className="mt-1.5 text-sm text-stone-500">Farklı bir arama veya kategori deneyin.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#0a261d] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
            >
              <X className="h-3.5 w-3.5" />
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <div className="space-y-6 lg:space-y-8">
            {leadPosts.length > 0 && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
                {leadPosts.map((post) => (
                  <PostCard key={post.id} post={post} large />
                ))}
              </div>
            )}
            {restPosts.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                {restPosts.map((post, idx) => (
                  <PostCard key={post.id} post={post} eager={!showFeatured && idx < 3} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
