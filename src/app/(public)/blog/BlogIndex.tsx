'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, BookOpen, Clock, Search, Sparkles, X } from 'lucide-react';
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

const Meta: React.FC<{ date?: string; minutes?: number; className?: string }> = ({
  date,
  minutes,
  className = '',
}) => (
  <div className={`flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] ${className}`}>
    {date && <span>{formatBlogDate(date)}</span>}
    {minutes ? (
      <>
        {date && <span className="opacity-40">·</span>}
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" strokeWidth={2} />
          {minutes} dk okuma
        </span>
      </>
    ) : null}
  </div>
);

/* Hero — büyük öne çıkan yazı (yatay split kart) */
const FeaturedPost: React.FC<{ post: SnapshotBlogPost }> = ({ post }) => (
  <Link
    href={getBlogPostPath(post.slug)}
    className="group relative grid overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:ring-1 hover:ring-[#D4AF37]/40 md:grid-cols-2"
  >
    {/* Görsel */}
    <div className="relative aspect-[16/10] overflow-hidden bg-stone-900 md:aspect-auto md:min-h-[340px]">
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
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-[1.2s] ease-out group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-700 to-stone-900 text-stone-500">
          <BookOpen className="h-12 w-12" />
        </div>
      )}
      <div className="blog-gold-chip absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-[#0a261d] shadow-md">
        <Sparkles className="h-3 w-3" strokeWidth={2.5} />
        Öne Çıkan
      </div>
    </div>

    {/* Metin */}
    <div className="flex flex-col justify-center gap-3 p-6 sm:p-8 lg:p-10">
      <div className="flex items-center gap-2.5">
        {post.category && (
          <span className="rounded-full bg-[#0a261d] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white">
            {post.category}
          </span>
        )}
        <Meta date={post.publishedAt} minutes={post.readingTimeMinutes} className="text-stone-400" />
      </div>

      <h2 className="font-serif text-2xl leading-[1.15] text-stone-900 transition-colors group-hover:text-[#0a261d] sm:text-3xl lg:text-[34px]">
        {post.title}
      </h2>

      {post.excerpt && (
        <p className="line-clamp-3 text-[15px] leading-relaxed text-stone-600">{post.excerpt}</p>
      )}

      <span className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-[0.12em] text-[#0a261d]">
        Yazıyı Oku
        <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2.5} />
      </span>
    </div>
  </Link>
);

/* Standart editöryel kart — görsel üstte, metin altta */
const PostCard: React.FC<{ post: SnapshotBlogPost; eager?: boolean }> = ({ post, eager }) => (
  <Link
    href={getBlogPostPath(post.slug)}
    className="group flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:ring-1 hover:ring-[#D4AF37]/40"
  >
    <div className="relative aspect-[16/10] overflow-hidden bg-stone-900">
      {post.coverImageUrl ? (
        <ResponsivePicture
          src={post.coverImageUrl}
          variants={post.coverImageVariants}
          sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw"
          alt={post.coverImageAlt || post.title}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-700 to-stone-900 text-stone-500">
          <BookOpen className="h-9 w-9" />
        </div>
      )}
      {post.category && (
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#0a261d] shadow-sm backdrop-blur-sm">
          {post.category}
        </span>
      )}
      <span className="absolute right-3 top-3 flex h-8 w-8 translate-y-1 items-center justify-center rounded-full bg-[#0a261d] text-white opacity-0 shadow-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <ArrowUpRight className="h-4 w-4" strokeWidth={2.5} />
      </span>
    </div>

    <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
      <Meta date={post.publishedAt} minutes={post.readingTimeMinutes} className="text-stone-400" />
      <h3 className="line-clamp-2 font-serif text-[18px] leading-snug text-stone-900 transition-colors group-hover:text-[#0a261d] sm:text-[19px]">
        {post.title}
      </h3>
      {post.excerpt && (
        <p className="line-clamp-3 text-[13.5px] leading-relaxed text-stone-600">{post.excerpt}</p>
      )}
      <div className="mt-auto pt-1">
        <span className="inline-block h-[2px] w-7 bg-[#D4AF37] transition-all duration-500 group-hover:w-12" />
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
      <main className="mx-auto max-w-6xl px-4 pt-[calc(var(--app-header-height,6rem)+1.5rem)] pb-16 sm:px-6 lg:px-8">
        {/* Editöryel başlık bloğu */}
        <header className="mb-8">
          <nav
            aria-label="Konum"
            className="mb-4 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-400"
          >
            <Link href="/" className="transition-colors hover:text-[#0a261d]">
              Ana Sayfa
            </Link>
            <span className="text-stone-300">/</span>
            <span className="text-[#0a261d]">Blog</span>
          </nav>

          <div className="flex flex-col gap-4 border-b border-stone-200 pb-7 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">
                <span className="h-px w-6 bg-[#D4AF37]" />
                İlen Design Rehberi
              </div>
              <h1 className="font-serif text-4xl leading-[1.05] text-stone-900 sm:text-5xl lg:text-[56px]">
                Blog
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-stone-500">
                Ahşap saksı seçimi, bahçe çiti bakımı ve dış mekan tasarımı üzerine ilham veren
                rehberler ve pratik öneriler.
              </p>
            </div>
            {posts.length > 0 && (
              <div className="shrink-0 sm:text-right">
                <div className="font-serif text-3xl text-[#0a261d] tabular-nums sm:text-4xl">
                  {posts.length}
                </div>
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-400">
                  {posts.length === 1 ? 'Yazı' : 'Yazı'}
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Arama + kategori filtre */}
        {posts.length > 0 && (
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="blog-search group flex h-11 w-full items-center gap-2.5 rounded-xl border border-stone-200 bg-white pl-3.5 pr-2 shadow-sm transition-colors focus-within:border-[#D4AF37] focus-within:ring-2 focus-within:ring-[#D4AF37]/15 sm:w-72 sm:shrink-0">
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
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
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
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[12px] font-bold uppercase tracking-[0.1em] transition-colors ${
                    activeCategory === ALL
                      ? 'bg-[#0a261d] text-white shadow-sm'
                      : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-stone-300'
                  }`}
                >
                  Tümü
                  <span className="text-[10px] opacity-60">{posts.length}</span>
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setActiveCategory(cat.name)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[12px] font-bold uppercase tracking-[0.1em] transition-colors ${
                      activeCategory === cat.name
                        ? 'bg-[#0a261d] text-white shadow-sm'
                        : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-stone-300'
                    }`}
                  >
                    {cat.name}
                    <span className="text-[10px] opacity-60">{cat.count}</span>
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
            <p className="font-serif text-xl text-stone-900">Yakında ilk yazımız burada olacak.</p>
            <p className="mt-1.5 text-sm text-stone-500">Sizin için rehber içerikler hazırlıyoruz.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center">
            <Search className="mx-auto mb-3 h-8 w-8 text-stone-400" />
            <p className="font-serif text-xl text-stone-900">Sonuç bulunamadı.</p>
            <p className="mt-1.5 text-sm text-stone-500">
              Farklı bir arama veya kategori deneyin.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0a261d] px-4 text-[12px] font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0a261d]"
            >
              <X className="h-3.5 w-3.5" />
              Filtreleri Temizle
            </button>
          </div>
        ) : (
          <>
            {featured && (
              <div className="mb-10 sm:mb-12">
                <FeaturedPost post={featured} />
              </div>
            )}

            {gridPosts.length > 0 && (
              <>
                {showFeatured && (
                  <div className="mb-6 flex items-center gap-3">
                    <h2 className="font-serif text-xl text-stone-900 sm:text-2xl">Tüm Yazılar</h2>
                    <span className="h-px flex-1 bg-stone-200" />
                  </div>
                )}
                {/* Dikey bosluk yataydan biraz genis (gap-y-7): kartlar satir
                    satir okunan editoryel ritim kazanir. */}
                <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-6">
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
