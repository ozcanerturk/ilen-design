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

/* Kart meta satiri: kategori (marka renginde) · tarih · okuma suresi. */
const Meta: React.FC<{ post: SnapshotBlogPost; withCategory?: boolean }> = ({
  post,
  withCategory,
}) => (
  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400">
    {withCategory && post.category && (
      <>
        <span className="text-[#0a261d]">{post.category}</span>
        <span className="text-stone-300">·</span>
      </>
    )}
    {post.publishedAt && <span>{formatBlogDate(post.publishedAt)}</span>}
    {post.readingTimeMinutes ? (
      <>
        <span className="text-stone-300">·</span>
        <span>{post.readingTimeMinutes} dk</span>
      </>
    ) : null}
  </div>
);

/* Hero — tam genislik overlay kart: gorsel uzerine gradyan + beyaz metin.
   Beyaz metin gradyan uzerinde durdugu icin acik/koyu temada ayni okunur. */
const FeaturedPost: React.FC<{ post: SnapshotBlogPost }> = ({ post }) => (
  <Link
    href={getBlogPostPath(post.slug)}
    className="group relative block overflow-hidden rounded-3xl bg-stone-900 shadow-sm transition-shadow duration-300 hover:shadow-xl"
  >
    <div className="relative aspect-[4/3] sm:aspect-[16/8] lg:aspect-[21/9]">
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
      {/* Alt-agirlikli karartma: overlay metnin okunurlugu icin. */}
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/5"
        aria-hidden="true"
      />
    </div>

    <div className="absolute inset-x-0 bottom-0 flex flex-col items-start gap-2.5 p-5 sm:gap-3 sm:p-8 lg:p-10">
      <div className="flex flex-wrap items-center gap-2">
        <span className="blog-gold-chip inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#0a261d]">
          <Sparkles className="h-3 w-3" strokeWidth={2.5} />
          Öne Çıkan
        </span>
        {post.category && (
          <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-sm">
            {post.category}
          </span>
        )}
      </div>

      <h2 className="line-clamp-3 max-w-3xl text-2xl font-bold leading-[1.12] tracking-tight text-white sm:text-3xl lg:text-4xl">
        {post.title}
      </h2>

      {post.excerpt && (
        <p className="hidden max-w-2xl text-[15px] leading-relaxed text-white/75 sm:line-clamp-2">
          {post.excerpt}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/65">
        {post.publishedAt && <span>{formatBlogDate(post.publishedAt)}</span>}
        {post.readingTimeMinutes ? (
          <>
            {post.publishedAt && <span className="text-white/30">·</span>}
            <span>{post.readingTimeMinutes} dk okuma</span>
          </>
        ) : null}
      </div>

      <span className="mt-1 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-[12px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur-sm transition-colors duration-300 group-hover:bg-[#D4AF37] group-hover:text-[#0a261d]">
        Yazıyı Oku
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={2.5} />
      </span>
    </div>
  </Link>
);

/* Standart kart — cerceve/kutu yok: yuvarlak gorsel + altinda metin (magazin). */
const PostCard: React.FC<{ post: SnapshotBlogPost; eager?: boolean }> = ({ post, eager }) => (
  <Link href={getBlogPostPath(post.slug)} className="group flex h-full flex-col">
    <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-stone-900 ring-1 ring-stone-200">
      {post.coverImageUrl ? (
        <ResponsivePicture
          src={post.coverImageUrl}
          variants={post.coverImageVariants}
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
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
      <span className="absolute right-3 top-3 flex h-8 w-8 translate-y-1 items-center justify-center rounded-full bg-[#0a261d] text-white opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
      </span>
    </div>

    <div className="flex flex-1 flex-col gap-2 px-0.5 pt-4">
      <Meta post={post} withCategory />
      <h3 className="line-clamp-2 text-[19px] font-semibold leading-snug tracking-[-0.01em] text-stone-900 transition-colors duration-300 group-hover:text-[#0a261d]">
        {post.title}
      </h3>
      {post.excerpt && (
        <p className="line-clamp-2 text-[14px] leading-relaxed text-stone-600">{post.excerpt}</p>
      )}
      <div className="mt-auto pt-2">
        <span className="block h-[2px] w-8 bg-[#D4AF37] transition-all duration-500 group-hover:w-14" />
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

  const clearFilters = () => {
    setActiveCategory(ALL);
    setSearchTerm('');
  };

  return (
    <div className="public-page-surface blog-page-surface min-h-screen bg-stone-50 text-stone-900 transition-colors duration-300">
      <main className="mx-auto max-w-6xl px-4 pt-[calc(var(--app-header-height,6rem)+1.5rem)] pb-20 sm:px-6 lg:px-8">
        {/* Baslik blogu */}
        <header className="mb-8 sm:mb-10">
          <nav
            aria-label="Konum"
            className="mb-5 flex items-center gap-1.5 text-[12px] font-medium text-stone-400"
          >
            <Link href="/" className="transition-colors hover:text-[#0a261d]">
              Ana Sayfa
            </Link>
            <span className="text-stone-300">/</span>
            <span className="text-stone-600">Blog</span>
          </nav>

          <div className="border-b border-stone-200 pb-8">
            <div className="mb-4 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4AF37]">
              <span className="h-px w-7 bg-[#D4AF37]" />
              İlen Design Rehberi
            </div>
            <h1 className="text-4xl font-bold leading-[1.04] tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
              Blog
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-stone-500 sm:text-base">
              Ahşap saksı seçimi, bahçe çiti bakımı ve dış mekan tasarımı üzerine ilham veren
              rehberler ve pratik öneriler.
            </p>
          </div>
        </header>

        {/* Arama + kategori filtre */}
        {posts.length > 0 && (
          <div className="mb-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="blog-search group flex h-11 w-full items-center gap-2.5 rounded-full border border-stone-200 bg-white pl-4 pr-2 shadow-sm transition-colors focus-within:border-[#D4AF37] focus-within:ring-2 focus-within:ring-[#D4AF37]/15 sm:w-72 sm:shrink-0">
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
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Aramayı temizle"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            {categories.length > 0 && (
              <div
                className="-mx-1 flex flex-1 items-center gap-2 overflow-x-auto px-1 py-0.5"
                style={{ scrollbarWidth: 'none' }}
              >
                <button
                  type="button"
                  onClick={() => setActiveCategory(ALL)}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                    activeCategory === ALL
                      ? 'bg-[#0a261d] text-white shadow-sm'
                      : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-stone-300'
                  }`}
                >
                  Tümü
                  <span className="text-[11px] opacity-60">{posts.length}</span>
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setActiveCategory(cat.name)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition-colors ${
                      activeCategory === cat.name
                        ? 'bg-[#0a261d] text-white shadow-sm'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-stone-300'
                    }`}
                  >
                    {cat.name}
                    <span className="text-[11px] opacity-60">{cat.count}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* İçerik */}
        {posts.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-16 text-center">
            <BookOpen className="mx-auto mb-3 h-10 w-10 text-stone-300" />
            <p className="text-xl font-bold tracking-tight text-stone-900">
              Yakında ilk yazımız burada olacak.
            </p>
            <p className="mt-1.5 text-sm text-stone-500">Sizin için rehber içerikler hazırlıyoruz.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center">
            <Search className="mx-auto mb-3 h-8 w-8 text-stone-400" />
            <p className="text-xl font-bold tracking-tight text-stone-900">Sonuç bulunamadı.</p>
            <p className="mt-1.5 text-sm text-stone-500">
              Farklı bir arama veya kategori deneyin.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0a261d] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
            >
              <X className="h-3.5 w-3.5" />
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <>
            {featured && (
              <div className="mb-12 sm:mb-14">
                <FeaturedPost post={featured} />
              </div>
            )}

            {gridPosts.length > 0 && (
              <>
                {showFeatured && (
                  <div className="mb-7 flex items-center gap-3">
                    <h2 className="text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
                      Tüm Yazılar
                    </h2>
                    <span className="h-px flex-1 bg-stone-200" />
                  </div>
                )}
                {/* Dikey bosluk yataydan genis (gap-y-10): cerceve olmayan
                    kartlar satir satir okunan editoryel ritim kazanir. */}
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
                  {gridPosts.map((post, idx) => (
                    <PostCard key={post.id} post={post} eager={!showFeatured && idx < 3} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
