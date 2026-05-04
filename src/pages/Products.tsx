import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore/lite';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import Seo from '../components/Seo';
import {
  fetchPublicHomepageSnapshotFile,
  readCachedHomepageSnapshot,
  type HomepageSnapshot,
} from '../services/homepageSnapshot';
import type { Product } from '../types';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';
import { buildWebPageSchema, canonicalUrl, getCategoryPath, getCategorySlug } from '../utils/seo';

interface ProductsProps {
  addToCart: (product: Product) => void;
  favorites: string[];
  toggleFavorite: (id: string) => void;
}

const PAGE_SIZE = 24;
const INITIAL_PRODUCT_PLACEHOLDER_COUNT = 6;
const ALL_PRODUCTS_CATEGORY = 'Tüm Ürünler';
const BEST_SELLERS_CATEGORY = 'Çok Satanlar';
const DISCOUNTED_CATEGORY = 'İndirimli Ürünler';
const SORT_OPTIONS = [
  { value: 'default', label: 'Varsayılan' },
  { value: 'newest', label: 'En Yeniler' },
  { value: 'price-asc', label: 'En Düşük Fiyat' },
  { value: 'price-desc', label: 'En Yüksek Fiyat' },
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

const getSnapshotHomeProducts = (snapshot: HomepageSnapshot | null | undefined) => [
  ...(snapshot?.homeProducts?.deals || []),
  ...(snapshot?.homeProducts?.bestSellers || []),
  ...(snapshot?.homeProducts?.newArrivals || []),
];

const shouldUseIncomingProductValue = (value: unknown) => {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
};

const mergeSnapshotProduct = (existing: Product | undefined, incoming: Product) => {
  if (!existing) return incoming;

  const nextProduct: Product = { ...existing };
  Object.entries(incoming).forEach(([key, value]) => {
    if (shouldUseIncomingProductValue(value)) {
      (nextProduct as unknown as Record<string, unknown>)[key] = value;
    }
  });

  return nextProduct;
};

const getSnapshotProducts = (snapshot: HomepageSnapshot | null | undefined) => {
  const productsById = new Map<string, Product>();
  const addProduct = (product: Product | undefined) => {
    if (!product?.id || product.isActive === false) return;
    productsById.set(product.id, mergeSnapshotProduct(productsById.get(product.id), product));
  };

  if (Array.isArray(snapshot?.allProducts) && snapshot.allProducts.length > 0) {
    snapshot.allProducts.forEach(addProduct);
  }
  getSnapshotHomeProducts(snapshot).forEach(addProduct);

  return Array.from(productsById.values());
};

const isDiscountedProduct = (product: Product) => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const timestampToMillis = (value: unknown): number => {
  if (!value) return 0;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (typeof value === 'number') return value > 1_000_000_000_000 ? value : value * 1000;
  if (typeof value !== 'object') return 0;

  const record = value as {
    seconds?: number;
    _seconds?: number;
    nanoseconds?: number;
    _nanoseconds?: number;
  };
  const seconds = typeof record.seconds === 'number' ? record.seconds : record._seconds || 0;
  const nanoseconds = typeof record.nanoseconds === 'number' ? record.nanoseconds : record._nanoseconds || 0;
  return seconds > 0 ? seconds * 1000 + Math.floor(nanoseconds / 1_000_000) : 0;
};

const sortSnapshotProducts = (items: Product[], sortBy: string) => {
  const products = [...items];
  if (sortBy === 'price-asc') return products.sort((a, b) => a.price - b.price);
  if (sortBy === 'price-desc') return products.sort((a, b) => b.price - a.price);
  if (sortBy === 'newest') {
    return products.sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
  }

  return products.sort((a, b) =>
    (typeof a.order === 'number' ? a.order : 9999) -
    (typeof b.order === 'number' ? b.order : 9999)
  );
};

const filterSnapshotProducts = (items: Product[], category: string, sortBy: string) => {
  let filtered = items;
  if (category === DISCOUNTED_CATEGORY) {
    filtered = items.filter(isDiscountedProduct);
  } else if (category === BEST_SELLERS_CATEGORY) {
    filtered = items.filter((product) => product.isBestSeller);
  } else if (category && category !== ALL_PRODUCTS_CATEGORY) {
    filtered = items.filter((product) => product.category === category || product.categoryName === category);
  }

  return sortSnapshotProducts(filtered, sortBy);
};

const addUniqueCategory = (categories: string[], seen: Set<string>, category: string | undefined) => {
  const name = (category || '').trim();
  if (!name || seen.has(name)) return;
  seen.add(name);
  categories.push(name);
};

const mergeCategoryLists = (...categoryGroups: Array<Array<string | undefined>>) => {
  const categories: string[] = [];
  const seen = new Set<string>();

  categoryGroups.forEach((group) => {
    group.forEach((category) => addUniqueCategory(categories, seen, category));
  });

  return categories;
};

const getSnapshotCategories = (
  snapshot: HomepageSnapshot | null | undefined,
  items: Product[]
) => {
  const baseCategories = [ALL_PRODUCTS_CATEGORY];
  if (items.some((product) => product.isBestSeller)) baseCategories.push(BEST_SELLERS_CATEGORY);
  if (items.some(isDiscountedProduct)) baseCategories.push(DISCOUNTED_CATEGORY);

  const productCategories = items.map((product) => product.categoryName || product.category);
  return mergeCategoryLists(baseCategories, snapshot?.productCategories || [], productCategories);
};

const ProductCardPlaceholder = () => (
  <div className="h-full overflow-hidden rounded-2xl border border-stone-100 bg-white shadow-sm" aria-hidden="true">
    <div className="aspect-[5/4] bg-stone-100" />
    <div className="flex flex-col gap-2.5 p-3 md:gap-3 md:p-4">
      <div className="h-2.5 w-16 rounded-full bg-stone-100" />
      <div className="space-y-1.5">
        <div className="h-3.5 w-full rounded-full bg-stone-100" />
        <div className="h-3.5 w-2/3 rounded-full bg-stone-100" />
      </div>
      <div className="min-h-9 pt-1">
        <div className="h-5 w-20 rounded-full bg-stone-100" />
        <div className="mt-1.5 h-2.5 w-14 rounded-full bg-stone-100" />
      </div>
      <div className="h-9 rounded-xl bg-stone-100 md:h-10" />
    </div>
  </div>
);

const ProductsPage = React.memo(function ProductsPage({
  addToCart,
  favorites,
  toggleFavorite,
}: ProductsProps) {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialSnapshotProducts = React.useMemo(() => getSnapshotProducts(initialSnapshot), [initialSnapshot]);
  const initialSnapshotCategories = React.useMemo(
    () => getSnapshotCategories(initialSnapshot, initialSnapshotProducts),
    [initialSnapshot, initialSnapshotProducts]
  );
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [snapshotProducts, setSnapshotProducts] = useState<Product[]>(initialSnapshotProducts);
  const [products, setProducts] = useState<Product[]>(() =>
    filterSnapshotProducts(initialSnapshotProducts, ALL_PRODUCTS_CATEGORY, 'default').slice(0, PAGE_SIZE)
  );
  const [isSnapshotHydrating, setIsSnapshotHydrating] = useState(initialSnapshotProducts.length === 0);
  const [lastProductDoc, setLastProductDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [categories, setCategories] = useState<string[]>(initialSnapshotCategories);
  const [isLoadingCategories, setIsLoadingCategories] = useState(initialSnapshotCategories.length <= 1);
  const hasLiveProductsStarted = false;
  const [sortBy, setSortBy] = useState('default');
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  const [isProductTransitionPending, startProductTransition] = React.useTransition();
  const [isProductGridSettling, setIsProductGridSettling] = useState(false);
  const observerTarget = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const isLoadingProductsRef = useRef(false);
  const productRequestIdRef = useRef(0);
  const didSkipInitialLiveLoadRef = useRef(false);
  const productGridSettlingTimerRef = useRef<number | null>(null);
  const favoriteIds = React.useMemo(() => new Set(favorites), [favorites]);
  const selectedSortLabel = SORT_OPTIONS.find((option) => option.value === sortBy)?.label || SORT_OPTIONS[0].label;
  const categoryParam = searchParams.get('kategori');
  const shouldShowInitialProductPlaceholders = !hasLiveProductsStarted && products.length === 0 && isSnapshotHydrating;
  const shouldSettleProductGrid = isProductGridSettling || isProductTransitionPending;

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
    hasLiveProductsStarted &&
    (categorySlug || categoryParam) &&
    categorySlug !== 'indirimli' &&
    categoryParam !== 'indirimli' &&
    (isLoadingCategories || activeCategory !== resolvedUrlCategory)
  );

  useEffect(() => {
    let isMounted = true;

    const applySnapshot = (snapshot: HomepageSnapshot | null) => {
      if (!isMounted) return;
      const nextProducts = getSnapshotProducts(snapshot);
      if (nextProducts.length === 0) return;
      setSnapshotProducts(nextProducts);
      setCategories(getSnapshotCategories(snapshot, nextProducts));
      setIsLoadingCategories(false);
    };

    applySnapshot(initialSnapshot);

    const cancel = runAfterPageSettled(() => {
      fetchPublicHomepageSnapshotFile()
        .then(applySnapshot)
        .catch((err) => {
          console.error('Snapshot ürünleri yüklenirken hata:', err);
        })
        .finally(() => {
          if (isMounted) {
            setIsLoadingCategories(false);
            setIsSnapshotHydrating(false);
          }
        });

      import('../services/categoryQueries')
        .then(({ fetchProductFilterCategories }) => fetchProductFilterCategories())
        .then((categoryNames) => {
          if (!isMounted) return;
          setCategories((currentCategories) => mergeCategoryLists(categoryNames, currentCategories));
          setIsLoadingCategories(false);
        })
        .catch((err) => {
          console.error('Kategori sekmeleri yüklenirken hata:', err);
        });
    }, 700);

    return () => {
      isMounted = false;
      cancel();
    };
  }, [initialSnapshot]);

  useEffect(() => {
    setActiveCategory(resolveCategoryFromUrl(categories));
  }, [categories, resolveCategoryFromUrl]);

  const markProductGridSettling = React.useCallback(() => {
    setIsProductGridSettling(true);
    if (productGridSettlingTimerRef.current !== null) {
      window.clearTimeout(productGridSettlingTimerRef.current);
    }

    productGridSettlingTimerRef.current = window.setTimeout(() => {
      productGridSettlingTimerRef.current = null;
      setIsProductGridSettling(false);
    }, 220);
  }, []);

  useEffect(() => () => {
    if (productGridSettlingTimerRef.current !== null) {
      window.clearTimeout(productGridSettlingTimerRef.current);
    }
  }, []);

  const loadProductPage = React.useCallback(async (
    reset = false,
    afterDoc: QueryDocumentSnapshot<DocumentData> | null = null,
    categoryOverride?: string,
    forceLive = false
  ) => {
    if (!forceLive && !hasLiveProductsStarted) return;
    if (shouldWaitForCategoryResolution) return;
    if (!reset && isLoadingProductsRef.current) return;

    const requestId = reset ? productRequestIdRef.current + 1 : productRequestIdRef.current;
    productRequestIdRef.current = requestId;
    isLoadingProductsRef.current = true;
    setIsLoadingProducts(true);
    try {
      const { fetchActiveProductPage } = await import('../services/productQueries');
      const result = await fetchActiveProductPage({
        pageSize: PAGE_SIZE,
        category: categoryOverride || activeCategory,
        sortBy,
        after: reset ? null : afterDoc,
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
  }, [activeCategory, hasLiveProductsStarted, shouldWaitForCategoryResolution, sortBy]);

  useEffect(() => {
    if (hasLiveProductsStarted) return;
    const nextProducts = filterSnapshotProducts(snapshotProducts, activeCategory, sortBy);
    startProductTransition(() => {
      setProducts(nextProducts.slice(0, PAGE_SIZE));
    });
    setLastProductDoc(null);
    setHasMoreProducts(false);
    setIsLoadingProducts(false);
  }, [activeCategory, hasLiveProductsStarted, snapshotProducts, sortBy, startProductTransition]);

  useEffect(() => {
    if (!hasLiveProductsStarted) {
      didSkipInitialLiveLoadRef.current = false;
      return;
    }
    if (!didSkipInitialLiveLoadRef.current) {
      didSkipInitialLiveLoadRef.current = true;
      return;
    }
    if (shouldWaitForCategoryResolution) return;

    setLastProductDoc(null);
    setHasMoreProducts(true);
    void loadProductPage(true);
  }, [activeCategory, hasLiveProductsStarted, loadProductPage, shouldWaitForCategoryResolution, sortBy]);

  useEffect(() => {
    if (!hasLiveProductsStarted) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMoreProducts && !isLoadingProducts) {
          void loadProductPage(false, lastProductDoc);
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    if (observerTarget.current) {
      observer.observe(observerTarget.current);
    }

    return () => observer.disconnect();
  }, [hasLiveProductsStarted, hasMoreProducts, isLoadingProducts, lastProductDoc, loadProductPage]);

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
    const nextPath = category === ALL_PRODUCTS_CATEGORY
      ? '/urunler'
      : category === DISCOUNTED_CATEGORY
        ? '/urunler/indirimli'
        : getCategoryPath(category);

    markProductGridSettling();
    startProductTransition(() => {
      navigate(nextPath);
    });
  };

  return (
    <div className="pt-[calc(var(--app-header-height,6rem)+1rem)] min-h-screen bg-stone-50 transition-colors duration-300 pb-12 md:pb-24">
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-6 md:pb-8">
        <div className="mb-5 w-full">
          <nav
            aria-label="Product categories"
            className="flex min-h-[44px] w-full items-center justify-start gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-center md:overflow-visible md:flex-wrap"
          >
            {isLoadingCategories ? (
              Array.from({ length: 5 }, (_, idx) => (
                <span
                  key={`category-pill-placeholder-${idx}`}
                  className="h-9 w-24 shrink-0 rounded-full border border-stone-100 bg-white shadow-sm"
                  aria-hidden="true"
                />
              ))
            ) : categories.map((category) => {
              const isActive = activeCategory === category;

              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleCategoryChange(category)}
                  aria-pressed={isActive}
                  className={`inline-flex h-9 shrink-0 appearance-none items-center justify-center rounded-full border-0 px-3.5 text-xs font-medium leading-none tracking-normal transition-colors duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15 md:h-10 md:px-4 md:text-sm ${
                    isActive
                      ? 'bg-[#0A261D] text-white [border-color:#0A261D]'
                      : 'bg-white text-stone-600 hover:bg-stone-100 hover:text-[#0A261D]'
                  }`}
                >
                  <span className="whitespace-nowrap">{category}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-6 md:mb-8 w-full max-w-7xl">
          <p className="inline-flex w-fit items-center rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-500 shadow-sm md:text-sm">
            {products.length} ürün gösteriliyor
          </p>
          <div ref={sortMenuRef} className="relative w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setIsSortMenuOpen((isOpen) => !isOpen)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-left shadow-sm transition-colors hover:border-[#D4AF37]/70 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/20 sm:w-48"
              aria-haspopup="listbox"
              aria-expanded={isSortMenuOpen}
            >
              <span className="flex min-w-0 items-center gap-2">
                <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-[#c09d2f]" />
                <span className="min-w-0 truncate text-xs font-semibold text-stone-800">
                  {selectedSortLabel}
                </span>
              </span>
              <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform ${isSortMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isSortMenuOpen && (
              <div
                role="listbox"
                className="absolute right-0 z-30 mt-2 w-full min-w-52 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-xl shadow-stone-900/10"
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
                        markProductGridSettling();
                        startProductTransition(() => {
                          setSortBy(option.value);
                        });
                        setIsSortMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-[#D4AF37]/12 text-[#0a261d]'
                          : 'text-stone-600 hover:bg-stone-100'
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

        <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2 gap-y-6 md:gap-4 md:gap-y-8 sm:gap-6 sm:gap-y-10 transition-opacity duration-150 ease-out ${shouldSettleProductGrid ? 'opacity-90' : 'opacity-100'}`}>
          {shouldShowInitialProductPlaceholders ? Array.from({ length: INITIAL_PRODUCT_PLACEHOLDER_COUNT }, (_, idx) => (
            <ProductCardPlaceholder key={`product-placeholder-${idx}`} />
          )) : products.map((product, idx) => (
            <div key={product.id}>
              <ProductCard
                product={product}
                addToCart={addToCart}
                isFavorite={favoriteIds.has(product.id)}
                toggleFavorite={toggleFavorite}
                deferImages={shouldSettleProductGrid || idx >= 6}
                prioritizeImage={!shouldSettleProductGrid && idx < 4}
              />
            </div>
          ))}
        </div>

        {hasLiveProductsStarted && (hasMoreProducts || isLoadingProducts) && (
          <div ref={observerTarget} className="mt-6 md:mt-12 flex justify-center py-4 md:py-8">
            <div className="w-8 h-8 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </main>
    </div>
  );
});

export default ProductsPage;
