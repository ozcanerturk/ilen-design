import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUp, BookOpen, Clock, Search, Sparkles, X } from 'lucide-react';
import Seo from '../components/Seo';
import {
  fetchPublishedBlogPosts,
  readCachedPublishedBlogPosts,
  type BlogPost,
} from '../services/blogQueries';
import {
  buildBlogCollectionSchema,
  buildBreadcrumbSchema,
  canonicalUrl,
  DEFAULT_OG_IMAGE,
  getBlogPostPath,
} from '../utils/seo';

const PAGE_TITLE = 'Blog | ilen Design';
const PAGE_DESCRIPTION =
  'Ahşap saksı seçimi, bahçe çiti bakımı, dış mekan ahşap tasarımları ve daha fazlası — ilen Design rehber yazıları.';

const ALL_CATEGORIES = '__all__';

const formatBlogDate = (value: string | undefined) => {
  if (!value) return '';
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return '';
  return new Date(ms).toLocaleDateString('tr-TR', { year: 'numeric', month: 'short', day: 'numeric' });
};

const BlogCard: React.FC<{ post: BlogPost; eager?: boolean; featured?: boolean }> = ({ post, eager, featured }) => (
  <Link
    to={getBlogPostPath(post.slug)}
    className="group relative block aspect-[4/5] overflow-hidden rounded-xl bg-stone-900 shadow-sm ring-1 ring-stone-200 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:ring-[#D4AF37]/50"
  >
    {/* Image */}
    {post.coverImageUrl ? (
      <img
        src={post.coverImageUrl}
        alt={post.coverImageAlt || post.title}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
      />
    ) : (
      <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-stone-700 to-stone-900 text-stone-500">
        <BookOpen className="h-10 w-10" />
      </div>
    )}

    {/* Gradient overlay — text readability */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10" />

    {/* Top badges */}
    <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
      {featured && (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37] px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-[#0a261d] shadow-md">
          <Sparkles className="h-2.5 w-2.5" strokeWidth={2.5} />
          Öne Çıkan
        </span>
      )}
      {post.category && (
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.1em] text-white shadow-sm backdrop-blur-md ring-1 ring-white/20">
          {post.category}
        </span>
      )}
    </div>

    {/* Bottom content */}
    <div className="absolute inset-x-0 bottom-0 p-3 sm:p-3.5">
      {/* Gold accent line */}
      <div className="mb-2 h-0.5 w-6 bg-[#D4AF37] transition-all duration-500 group-hover:w-10" />

      <h2 className="line-clamp-3 font-serif text-[15px] leading-[1.25] text-white drop-shadow-md transition-colors group-hover:text-[#F8DE7A] sm:text-[16px]">
        {post.title}
      </h2>

      {/* Meta row at very bottom */}
      <div className="mt-2 flex items-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.08em] text-white/70">
        {post.publishedAt && <span>{formatBlogDate(post.publishedAt)}</span>}
        {post.readingTimeMinutes && (
          <>
            {post.publishedAt && <span className="text-white/30">·</span>}
            <span className="inline-flex items-center gap-0.5">
              <Clock className="h-2.5 w-2.5" />
              {post.readingTimeMinutes}dk
            </span>
          </>
        )}
      </div>
    </div>
  </Link>
);

const CompactSkeleton: React.FC = () => (
  <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-stone-200 ring-1 ring-stone-200" aria-hidden="true">
    <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-stone-200 via-stone-100 to-stone-200" />
    <div className="absolute inset-x-0 bottom-0 space-y-2 p-3">
      <div className="h-0.5 w-6 bg-stone-300" />
      <div className="h-3.5 w-5/6 animate-pulse rounded bg-stone-300" />
      <div className="h-3.5 w-3/4 animate-pulse rounded bg-stone-300" />
      <div className="h-2.5 w-1/3 animate-pulse rounded bg-stone-300" />
    </div>
  </div>
);

export default function Blog() {
  const initialPosts = useMemo(() => readCachedPublishedBlogPosts(), []);
  const [posts, setPosts] = useState<BlogPost[]>(() => initialPosts || []);
  const [isLoading, setIsLoading] = useState(() => initialPosts === null);
  const [hasError, setHasError] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>(ALL_CATEGORIES);
  const [searchTerm, setSearchTerm] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (!initialPosts) setIsLoading(true);
    fetchPublishedBlogPosts()
      .then((items) => {
        if (!isMounted) return;
        setPosts(items);
        setHasError(false);
      })
      .catch((err) => {
        console.error('Blog yazilari yuklenirken hata:', err);
        if (!isMounted) return;
        setHasError(true);
      })
      .finally(() => {
        if (!isMounted) return;
        setIsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [initialPosts]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 600);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((post) => {
      if (post.category && post.category.trim().length > 0) set.add(post.category.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'tr'));
  }, [posts]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    posts.forEach((post) => {
      const cat = (post.category || '').trim();
      if (cat) counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    return counts;
  }, [posts]);

  const normalizedSearch = searchTerm.trim().toLowerCase();
  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (activeCategory !== ALL_CATEGORIES && (post.category || '').trim() !== activeCategory) {
        return false;
      }
      if (!normalizedSearch) return true;
      const haystack = `${post.title} ${post.excerpt} ${post.category || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
      return haystack.includes(normalizedSearch);
    });
  }, [posts, activeCategory, normalizedSearch]);

  const isFiltering = activeCategory !== ALL_CATEGORIES || normalizedSearch.length > 0;

  const seoCanonical = canonicalUrl('/blog');
  const seoStructuredData = useMemo(
    () => [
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
    ],
    [posts]
  );

  const clearFilters = () => {
    setActiveCategory(ALL_CATEGORIES);
    setSearchTerm('');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="public-page-surface blog-page-surface min-h-screen bg-[#fafaf9] text-stone-900">
      <Seo
        title={PAGE_TITLE}
        description={PAGE_DESCRIPTION}
        canonical={seoCanonical}
        ogTitle={PAGE_TITLE}
        ogDescription={PAGE_DESCRIPTION}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={seoCanonical}
        ogImage={DEFAULT_OG_IMAGE}
        structuredData={seoStructuredData}
      />

      <main className="mx-auto max-w-6xl px-3 pt-[calc(var(--app-header-height,6rem)+0.75rem)] pb-10 sm:px-4 lg:px-6">
        {/* Compact page header */}
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <div className="flex items-baseline gap-2">
            <nav aria-label="Konum" className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500">
              <Link to="/" className="hover:text-[#0a261d]">Ana Sayfa</Link>
              <span className="text-stone-300">/</span>
              <span className="text-[#0a261d]">Blog</span>
            </nav>
          </div>
          <div className="text-[11px] text-stone-500">
            <span className="font-bold text-stone-700 tabular-nums">{posts.length}</span> yazı
          </div>
        </div>
        <div className="mb-3 flex items-end gap-3 border-b border-stone-200 pb-3">
          <h1 className="font-serif text-2xl leading-none text-stone-900 sm:text-[28px]">Blog</h1>
          <p className="hidden text-[12.5px] leading-tight text-stone-500 sm:block">
            Ahşap saksı, bahçe çiti ve dış mekan tasarımı üzerine rehberler.
          </p>
        </div>

        {/* Compact toolbar */}
        {posts.length > 0 && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <label className="blog-search group flex h-9 w-full min-w-0 items-center gap-2 rounded-md border border-stone-200 bg-white pl-3 pr-2 transition-colors focus-within:border-[#D4AF37] focus-within:ring-1 focus-within:ring-[#D4AF37]/20 sm:w-64 sm:flex-none">
              <Search className="h-4 w-4 shrink-0 text-stone-400" aria-hidden="true" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Yazılarda ara..."
                className="h-full min-w-0 flex-1 border-0 bg-transparent p-0 text-[13px] leading-none text-stone-800 outline-none placeholder:text-stone-400 focus:outline-none focus:ring-0"
                aria-label="Blog yazılarında ara"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-stone-400 hover:bg-stone-100 hover:text-stone-700"
                  aria-label="Aramayı temizle"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </label>

            {categories.length > 0 && (
              <div
                className="-mx-1 flex flex-1 items-center gap-1 overflow-x-auto px-1"
                style={{ scrollbarWidth: 'none' }}
              >
                <button
                  type="button"
                  onClick={() => setActiveCategory(ALL_CATEGORIES)}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                    activeCategory === ALL_CATEGORIES
                      ? 'bg-[#0a261d] text-white'
                      : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                  }`}
                >
                  Tümü
                  <span className="text-[9px] opacity-60">{posts.length}</span>
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-[11px] font-bold uppercase tracking-[0.1em] transition-colors ${
                      activeCategory === cat
                        ? 'bg-[#0a261d] text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    {cat}
                    <span className="text-[9px] opacity-60">{categoryCounts.get(cat) || 0}</span>
                  </button>
                ))}
              </div>
            )}

            {isFiltering && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 text-[11px] font-bold uppercase tracking-[0.1em] text-stone-600 hover:border-stone-300 hover:text-[#0a261d]"
              >
                <X className="h-3 w-3" />
                Temizle ({filteredPosts.length})
              </button>
            )}
          </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 10 }).map((_, idx) => (
              <CompactSkeleton key={idx} />
            ))}
          </div>
        ) : hasError && posts.length === 0 ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-center text-sm font-bold text-red-700">
            Blog yazıları yüklenemedi. Lütfen daha sonra tekrar deneyin.
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-xl border border-stone-200 bg-white px-6 py-12 text-center">
            <BookOpen className="mx-auto mb-2 h-8 w-8 text-stone-300" />
            <p className="font-serif text-base text-stone-900">Yakında ilk yazımız burada olacak.</p>
            <p className="mt-1 text-xs text-stone-500">Rehber içerikler hazırlıyoruz.</p>
          </div>
        ) : filteredPosts.length > 0 ? (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {filteredPosts.map((post, idx) => (
              <BlogCard
                key={post.id}
                post={post}
                eager={idx < 5}
                featured={!isFiltering && idx === 0}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-stone-200 bg-white px-6 py-10 text-center">
            <Search className="mx-auto mb-2 h-6 w-6 text-stone-400" />
            <p className="font-serif text-base text-stone-900">Sonuç bulunamadı.</p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-[#0a261d] px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-white hover:bg-[#D4AF37] hover:text-[#0a261d]"
            >
              <X className="h-3 w-3" />
              Filtreleri Temizle
            </button>
          </div>
        )}
      </main>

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
