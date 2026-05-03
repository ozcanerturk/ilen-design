import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore/lite';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Seo from '../components/Seo';
import { fetchProductFilterCategories } from '../services/categoryQueries';
import { fetchActiveProductPage } from '../services/productQueries';
import type { Product } from '../types';
import { buildWebPageSchema, canonicalUrl, getCategoryPath, getCategorySlug } from '../utils/seo';

interface ProductsProps {
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const PAGE_SIZE = 24;
const ALL_PRODUCTS_CATEGORY = 'Tüm Ürünler';
const DISCOUNTED_CATEGORY = 'İndirimli Ürünler';
const SORT_OPTIONS = [
  { value: 'default', label: 'Varsay\u0131lan' },
  { value: 'newest', label: 'En Yeniler' },
  { value: 'price-asc', label: 'En D\u00fc\u015f\u00fck Fiyat' },
  { value: 'price-desc', label: 'En Y\u00fcksek Fiyat' },
];
const mergeUniqueProducts = (existing: Product[], incoming: Product[]) => {
  const seenIds = new Set(existing.map((product) => product.id));
  const uniqueIncoming = incoming.filter((product) => {
    if (seenIds.has(product.id)) return false;
    seenIds.add(product.id);
    return true;
  });

  return [...existing, ...uniqueIncoming];
};

const ProductsPage = React.memo(function ProductsPage({
  addToCart,
  favorites,
  toggleFavorite,
}: ProductsProps) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [products, setProducts] = useState<Product[]>([]);
  const [lastProductDoc, setLastProductDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreProducts, setHasMoreProducts] = useState(true);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [categories, setCategories] = useState<string[]>([ALL_PRODUCTS_CATEGORY]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [sortBy, setSortBy] = useState('default');
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const isLoadingProductsRef = useRef(false);
  const productRequestIdRef = useRef(0);
  const selectedSortLabel = SORT_OPTIONS.find((option) => option.value === sortBy)?.label || SORT_OPTIONS[0].label;
  const categoryParam = searchParams.get('kategori');
  const resolveCategoryFromUrl = React.useCallback((categoryNames: string[]) => {
    if (categoryParam === 'indirimli' || categorySlug === 'indirimli') return DISCOUNTED_CATEGORY;
    if (categoryParam) return categoryParam;
    if (categorySlug) {
      return categoryNames.find((category) => getCategorySlug(category) === categorySlug) || categorySlug;
    }
    return ALL_PRODUCTS_CATEGORY;
  }, [categoryParam, categorySlug]);

  const [activeCategory, setActiveCategory] = useState(() => {
    const kategori = categoryParam;
    if (kategori === 'indirimli' || categorySlug === 'indirimli') return DISCOUNTED_CATEGORY;
    return kategori || ALL_PRODUCTS_CATEGORY;
  });
  const resolvedUrlCategory = resolveCategoryFromUrl(categories);
  const isCategoryPage = activeCategory !== ALL_PRODUCTS_CATEGORY;
  const seoCanonicalPath = isCategoryPage ? getCategoryPath(activeCategory) : '/urunler';
  const seoTitle = isCategoryPage ? `${activeCategory} | ilen Design` : 'Tüm Ürünler | ilen Design';
  const seoDescription = isCategoryPage
    ? `${activeCategory} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`
    : 'Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin.';
  const shouldWaitForCategoryResolution = Boolean(
    (categorySlug || categoryParam) &&
    categorySlug !== 'indirimli' &&
    categoryParam !== 'indirimli' &&
    (isLoadingCategories || activeCategory !== resolvedUrlCategory)
  );

  useEffect(() => {
    let isMounted = true;

    fetchProductFilterCategories()
      .then((categoryNames) => {
        if (!isMounted) return;
        setCategories(categoryNames);
      })
      .catch((err) => {
        console.error('Kategoriler yüklenirken hata:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoadingCategories(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    setActiveCategory(resolveCategoryFromUrl(categories));
  }, [categories, resolveCategoryFromUrl]);

  const loadProductPage = React.useCallback(async (reset = false) => {
    if (shouldWaitForCategoryResolution) return;
    if (!reset && isLoadingProductsRef.current) return;

    const requestId = reset ? productRequestIdRef.current + 1 : productRequestIdRef.current;
    productRequestIdRef.current = requestId;
    isLoadingProductsRef.current = true;
    setIsLoadingProducts(true);
    try {
      const result = await fetchActiveProductPage({
        pageSize: PAGE_SIZE,
        category: activeCategory,
        sortBy,
        after: reset ? null : lastProductDoc,
      });

      if (requestId !== productRequestIdRef.current) return;

      setProducts((prev) => (reset ? result.products : mergeUniqueProducts(prev, result.products)));
      setLastProductDoc(result.lastDoc);
      setHasMoreProducts(result.hasMore);
    } catch (err) {
      if (requestId !== productRequestIdRef.current) return;
      console.error('Ürün sayfası yüklenirken hata:', err);
      setHasMoreProducts(false);
    } finally {
      if (requestId === productRequestIdRef.current) {
        isLoadingProductsRef.current = false;
        setIsLoadingProducts(false);
      }
    }
  }, [activeCategory, lastProductDoc, shouldWaitForCategoryResolution, sortBy]);

  useEffect(() => {
    if (shouldWaitForCategoryResolution) return;
    setProducts([]);
    setLastProductDoc(null);
    setHasMoreProducts(true);
    void loadProductPage(true);
  }, [activeCategory, shouldWaitForCategoryResolution, sortBy]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreProducts && !isLoadingProducts) {
          void loadProductPage(false);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasMoreProducts, isLoadingProducts, loadProductPage]);

  useEffect(() => {
    if (!isSortMenuOpen) return;

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
        setIsSortMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [isSortMenuOpen]);

  const handleCategoryChange = (category: string) => {
    if (category === ALL_PRODUCTS_CATEGORY) {
      navigate('/urunler');
    } else if (category === DISCOUNTED_CATEGORY) {
      navigate('/urunler/indirimli');
    } else {
      navigate(getCategoryPath(category));
    }
  };

  return (
    <div className="pt-32 md:pt-36 min-h-screen bg-stone-50 dark:bg-stone-900 transition-colors duration-300 pb-12 md:pb-24">
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonical={canonicalUrl(seoCanonicalPath)}
        ogTitle={seoTitle}
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="ilen Design"
        ogUrl={canonicalUrl(seoCanonicalPath)}
        structuredData={buildWebPageSchema(seoTitle, seoDescription, seoCanonicalPath, 'CollectionPage')}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
        <div className="flex flex-col mb-6 w-full text-center items-center">
          <div className="flex gap-2 md:gap-6 text-xs md:text-sm font-medium border-b border-stone-200 dark:border-stone-700 pb-4 w-full justify-center flex-wrap min-h-[45px] px-2">
            {!isLoadingCategories && categories.map((category) => (
              <button
                key={category}
                onClick={() => handleCategoryChange(category)}
                className={`pb-2 whitespace-nowrap transition-colors ${activeCategory === category ? 'text-stone-900 dark:text-white border-b-2 border-[#D4AF37]' : 'text-stone-400 dark:text-stone-500 hover:text-stone-800 dark:hover:text-stone-300'}`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6 md:mb-8 w-full max-w-7xl">
          <p className="inline-flex w-fit items-center rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-500 shadow-sm dark:border-stone-700 dark:bg-stone-800 dark:text-stone-400 md:text-sm">
            {products.length} ürün gösteriliyor
          </p>
          <div ref={sortMenuRef} className="relative w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsSortMenuOpen((isOpen) => !isOpen)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-left shadow-sm transition-colors hover:border-[#D4AF37]/70 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 dark:border-stone-700 dark:bg-stone-800 sm:w-48"
              aria-haspopup="listbox"
              aria-expanded={isSortMenuOpen}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[#c09d2f]" />
                <span className="min-w-0 truncate text-xs font-semibold text-stone-800 dark:text-stone-100">
                  {selectedSortLabel}
                </span>
              </span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform ${isSortMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isSortMenuOpen && (
              <div
                role="listbox"
                className="absolute right-0 z-30 mt-2 w-full min-w-52 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl shadow-stone-900/10 dark:border-stone-700 dark:bg-stone-800"
              >
                {SORT_OPTIONS.map((option) => {
                  const isSelected = sortBy === option.value;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        setSortBy(option.value);
                        setIsSortMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-[#D4AF37]/12 text-[#0a261d] dark:text-[#f0d88a]'
                          : 'text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-700/70'
                      }`}
                    >
                      <span>{option.label}</span>
                      {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 gap-y-6 md:gap-4 md:gap-y-8 sm:gap-6 sm:gap-y-10">
          {products.map((product, idx) => (
            <div
              key={product.id}
            >
              <ProductCard
                product={product}
                addToCart={addToCart}
                isFavorite={favorites.includes(product.id)}
                toggleFavorite={toggleFavorite}
                deferImages={idx >= 6}
              />
            </div>
          ))}
        </div>

        {(hasMoreProducts || isLoadingProducts) && (
          <div ref={observerTarget} className="mt-6 md:mt-12 flex justify-center py-4 md:py-8">
            <div className="w-8 h-8 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </main>
    </div>
  );
});

export default ProductsPage;
