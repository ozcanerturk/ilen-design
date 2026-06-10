import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from '@/src/lib/navigation';
import { type DocumentData, type QueryDocumentSnapshot } from 'firebase/firestore/lite';
import { ArrowUpDown, ChevronDown, Menu } from '@/src/components/ui/InlineIcons';
import ProductCard from '@/src/components/ProductCard';
import Seo from '@/src/components/Seo';
import {
  ALL_PRODUCTS_CATEGORY,
  BEST_SELLERS_CATEGORY,
  DISCOUNTED_CATEGORY,
} from '@/src/constants/productCategories';
import {
  fetchPublicHomepageSnapshotFile,
  readCachedHomepageSnapshot,
  type HomepageSnapshot,
} from '@/src/services/homepageSnapshot';
import type { Product } from '@/src/types';
import { getProductCategoryNames, productBelongsToCategory } from '@/src/utils/productCategoryFields';
import { getProductColorDisplay } from '@/src/utils/productColor';
import { runAfterPageSettled } from '@/src/utils/runAfterCriticalPaint';
import { buildWebPageSchema, canonicalUrl, getCategoryPath, getCategorySlug } from '@/src/utils/seo';
import { getCategoryLead } from '@/src/app/(public)/urunler/[kategori]/categorySeoContent';
import { useShopInteractionsState, useShopInteractionsApi } from '@/src/contexts/ShopInteractionsContext';
import { readLocalStorage, writeJsonLocalStorageIfChanged } from '@/src/utils/localStorage';
import { PRODUCTS_MOBILE_NAV_SCROLL_KEY } from '@/src/constants/storage';
import { useWindowVirtualizer } from '@tanstack/react-virtual';

const PAGE_SIZE = 24;
const INITIAL_PRODUCT_PLACEHOLDER_COUNT = 6;
const PRODUCT_REVEAL_BATCH_SIZES = {
  mobile: 14,
  tablet: 15,
  desktop: 20,
} as const;

const resolveProductRevealBatchSize = () => {
  if (typeof window === 'undefined') return PRODUCT_REVEAL_BATCH_SIZES.desktop;
  if (window.matchMedia('(max-width: 767px)').matches) return PRODUCT_REVEAL_BATCH_SIZES.mobile;
  if (window.matchMedia('(max-width: 1279px)').matches) return PRODUCT_REVEAL_BATCH_SIZES.tablet;
  return PRODUCT_REVEAL_BATCH_SIZES.desktop;
};

// PERF: Urunler/kategoriler statik snapshot'tan (/homepage-snapshot.json +
// localStorage) tam geliyor. Snapshot her admin degisiminde rebuild oluyor,
// yani zaten taze. Firestore canli tazeleme (fetchActiveProductPage +
// fetchProductFilterCategories) bu yuzden neredeyse ayni veriyi tekrar cekip
// AppCheck -> reCAPTCHA (~748KB) yukluyordu. Katalog kucukken (urun < PAGE_SIZE,
// sayfalama tetiklenmiyor) Firestore tazeleme marjinal; bu flag ile kapatildi.
// Katalog buyurse (>24 urun, gercek sayfalama gerekirse) false yapilabilir.
const PREFER_SNAPSHOT_ONLY = true;
const PRODUCT_FILTER_CATEGORIES_CACHE_KEY = 'cachedProductFilterCategories';
const PRODUCT_FILTER_CATEGORIES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : React.useLayoutEffect;
const REMOVED_DEFAULT_PRODUCT_CATEGORIES = new Set(['Saksı']);
const SORT_OPTIONS = [
  { value: 'default', label: 'Varsayılan' },
  // "Çok Satanlar" artik kategori (filtre) DEGIL, bir SIRALAMA secenegi: tum
  // urunler listede kalir, isBestSeller olanlar uste alinir. Eski /urunler/cok-satanlar
  // URL'i (SSG) geriye uyumlu calismaya devam eder; resolveSortFromUrl bu slug'i
  // bu siralamaya cevirir.
  { value: 'best-sellers', label: 'Çok Satanlar' },
  { value: 'newest', label: 'En Yeniler' },
  { value: 'price-asc', label: 'En Düşük Fiyat' },
  { value: 'price-desc', label: 'En Yüksek Fiyat' },
];

// "cok-satanlar" URL slug'i -> 'best-sellers' siralamasi. Eski kategori-stili
// /urunler/cok-satanlar linkleri (ve SSG sayfasi) artik bu siralamayi acar.
const BEST_SELLERS_SORT_SLUG = 'cok-satanlar';

const formatCategoryLabel = (category: string) => category.toLocaleUpperCase('tr-TR');

const normalizeCategoryInput = (value: string | null | undefined) => (value || '').trim();

const resolveNamedCategory = (categoryNames: string[], rawValue: string | null | undefined) => {
  const value = normalizeCategoryInput(rawValue);
  if (!value) return null;

  const valueSlug = getCategorySlug(value);
  if (valueSlug === 'indirimli') return DISCOUNTED_CATEGORY;
  // "cok-satanlar" artik bir KATEGORI degil siralama; URL gelse de aktif kategori
  // "Tüm Ürünler" olur (siralama resolveSortFromUrl ile ayarlanir).
  if (valueSlug === BEST_SELLERS_SORT_SLUG) return ALL_PRODUCTS_CATEGORY;

  const valueLabel = formatCategoryLabel(value);
  return categoryNames.find((category) => {
    if (category === value) return true;
    if (formatCategoryLabel(category) === valueLabel) return true;
    return getCategorySlug(category) === valueSlug;
  }) || value;
};

// URL'den baslangic siralamasini cozer. Eski /urunler/cok-satanlar linkleri (ve
// SSG sayfasi) artik "Çok Satanlar" siralamasini ('best-sellers') acar; diger
// tum durumlarda varsayilan siralama.
const resolveSortFromUrl = (
  rawSlug: string | null | undefined,
  rawParam: string | null | undefined
) => {
  const slug = getCategorySlug(normalizeCategoryInput(rawSlug));
  const param = getCategorySlug(normalizeCategoryInput(rawParam));
  if (slug === BEST_SELLERS_SORT_SLUG || param === BEST_SELLERS_SORT_SLUG) {
    return 'best-sellers';
  }
  return 'default';
};

const mergeUniqueProducts = (existing: Product[], incoming: Product[]) => {
  const seenIds = new Set(existing.map((product) => product.id));
  const uniqueIncoming = incoming.filter((product) => {
    if (seenIds.has(product.id)) return false;
    seenIds.add(product.id);
    return true;
  });

  return [...existing, ...uniqueIncoming];
};

const areProductListsShallowEqual = (current: Product[], next: Product[]) => {
  if (current === next) return true;
  if (current.length !== next.length) return false;
  for (let index = 0; index < current.length; index += 1) {
    if (current[index] !== next[index]) return false;
  }
  return true;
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

const compareByOrder = (a: Product, b: Product) =>
  (typeof a.order === 'number' ? a.order : 9999) -
  (typeof b.order === 'number' ? b.order : 9999);

const sortSnapshotProducts = (items: Product[], sortBy: string) => {
  const products = [...items];
  if (sortBy === 'price-asc') return products.sort((a, b) => a.price - b.price);
  if (sortBy === 'price-desc') return products.sort((a, b) => b.price - a.price);
  if (sortBy === 'newest') {
    return products.sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
  }
  // "Çok Satanlar" siralamasi: isBestSeller olanlar USTE (kendi aralarinda
  // order'a gore), digerleri altta. Filtre DEGIL -> tum urunler listede kalir.
  if (sortBy === 'best-sellers') {
    return products.sort((a, b) => {
      const aBest = a.isBestSeller ? 0 : 1;
      const bBest = b.isBestSeller ? 0 : 1;
      if (aBest !== bBest) return aBest - bBest;
      return compareByOrder(a, b);
    });
  }

  return products.sort(compareByOrder);
};

const filterSnapshotProducts = (items: Product[], category: string, sortBy: string) => {
  let filtered = items;
  if (category === DISCOUNTED_CATEGORY) {
    filtered = items.filter(isDiscountedProduct);
  } else if (category === BEST_SELLERS_CATEGORY) {
    filtered = items.filter((product) => product.isBestSeller);
  } else if (category && category !== ALL_PRODUCTS_CATEGORY) {
    filtered = items.filter((product) => productBelongsToCategory(product, category));
  }

  return sortSnapshotProducts(filtered, sortBy);
};

const addUniqueCategory = (categories: string[], seen: Set<string>, category: string | undefined) => {
  const name = (category || '').trim();
  if (!name || REMOVED_DEFAULT_PRODUCT_CATEGORIES.has(name) || seen.has(name)) return;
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

const readCachedProductFilterCategories = () => {
  try {
    const cached = readLocalStorage(PRODUCT_FILTER_CATEGORIES_CACHE_KEY);
    if (!cached) return [];

    const parsed = JSON.parse(cached);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return [];

    const savedAt = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0;
    if (Date.now() - savedAt > PRODUCT_FILTER_CATEGORIES_CACHE_TTL_MS) return [];

    return parsed.items.filter((item: unknown): item is string =>
      typeof item === 'string' && item.trim().length > 0
    );
  } catch {
    return [];
  }
};

const getSnapshotCategories = (
  snapshot: HomepageSnapshot | null | undefined,
  items: Product[]
) => {
  // NOT: BEST_SELLERS_CATEGORY artik kategori pill'i DEGIL (siralama secenegine
  // tasindi); bu yuzden filtre listesine eklenmez.
  const baseCategories = [ALL_PRODUCTS_CATEGORY];
  if (items.some(isDiscountedProduct)) baseCategories.push(DISCOUNTED_CATEGORY);

  const productCategories = items.flatMap((product) => getProductCategoryNames(product));
  return mergeCategoryLists(baseCategories, snapshot?.productCategories || [], productCategories);
};

// Renk filtresi secenekleri: aktif kategorideki urunlerin colorName/colorHex
// ciftlerinden turetilir (admin urun formunda tanimlanan renkler). Ayni isimli
// renk tek secenek olur; siralama once urun sayisina, sonra ada gore.
type ProductColorOption = { name: string; hex: string; count: number };

const getProductColorOptions = (items: Product[]): ProductColorOption[] => {
  const byName = new Map<string, ProductColorOption>();
  items.forEach((product) => {
    const display = getProductColorDisplay(product.colorName, product.colorHex);
    if (!display) return;
    const existing = byName.get(display.name);
    if (existing) {
      existing.count += 1;
    } else {
      byName.set(display.name, { ...display, count: 1 });
    }
  });
  return [...byName.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'tr')
  );
};

const productMatchesColors = (product: Product, selectedColors: Set<string>) => {
  const display = getProductColorDisplay(product.colorName, product.colorHex);
  return display ? selectedColors.has(display.name) : false;
};

// Acik renkli takozlarda (beyaz, krem) dis cizgi olmadan yuzey kaybolur.
const isLightHexColor = (hex: string) => {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 200;
};

const ColorSwatch = ({ hex, className = '' }: { hex: string; className?: string }) => (
  <span
    aria-hidden="true"
    className={`shrink-0 rounded-full ${isLightHexColor(hex) ? 'ring-1 ring-inset ring-stone-300' : ''} ${className}`}
    style={{ backgroundColor: hex }}
  />
);

const ProductCardPlaceholder = () => (
  <div className="h-full rounded-[1.35rem] border border-stone-100 bg-white p-2 shadow-sm" aria-hidden="true">
    <div className="aspect-[4/5] rounded-[1.05rem] bg-stone-100" />
    <div className="flex items-start justify-between gap-3 px-3 pb-3 pt-5 md:px-4 md:pb-4">
      <div className="min-w-0 flex-1">
        <div className="h-5 w-4/5 rounded-full bg-stone-100" />
        <div className="mt-3 h-4 w-1/2 rounded-full bg-stone-100" />
      </div>
      <div className="h-10 w-20 shrink-0 rounded-lg bg-stone-100" />
    </div>
  </div>
);

const getProductVirtualLayoutSignature = (product: Product) => [
  product.id,
  product.name,
  product.oldPrice ? 'old-price' : 'no-old-price',
  product.discount || '',
  product.isPriceDropped ? 'price-drop' : '',
  product.cardMessages?.length || 0,
  product.customBadges?.length || 0,
  product.colorName || '',
  product.colorHex || '',
  getProductCategoryNames(product).join(','),
].join(':');

interface ProductsPageProps {
  // Next.js hibrit mount'unda kategori rotasi [kategori] oldugu icin (legacy
  // useParams().categorySlug beklerken Next `kategori` verir) slug buradan
  // gecirilir. Vite tarafinda prop verilmez -> useParams().categorySlug'a dusulur.
  categorySlugOverride?: string;
  // Interaktif liste GERCEK urun kartlarini bastiginda cagrilir. PersistentProducts
  // Client bu sinyalle statik SSR ilk-satirini gizler (StaticFirstRowGate). Onceden
  // mount'tan bir rAF sonra gizleniyordu; bu component agir oldugu icin kartlar
  // henuz boyanmadan statik satir KALDIRILIP sayfa cokuyor, altindaki SEO blogu
  // bir an yukari ziplayip sonra duzeliyordu (kullanici: "Hakkinda yazisi flash").
  onInteractiveReady?: () => void;
}

const ProductsPage = React.memo(function ProductsPage({ categorySlugOverride, onInteractiveReady }: ProductsPageProps = {}) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialSnapshotProducts = React.useMemo(() => getSnapshotProducts(initialSnapshot), [initialSnapshot]);
  const deferredCatalogHydrationDelay = React.useMemo(
    () => initialSnapshotProducts.length > 0 ? 700 : 0,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [] // Only computed once: initial snapshot is read synchronously on mount
  );
  const initialSnapshotCategories = React.useMemo(
    () => mergeCategoryLists(
      getSnapshotCategories(initialSnapshot, initialSnapshotProducts),
      readCachedProductFilterCategories()
    ),
    [initialSnapshot, initialSnapshotProducts]
  );
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { categorySlug: routeCategorySlug } = useParams<{ categorySlug?: string }>();
  const categorySlug = categorySlugOverride ?? routeCategorySlug;
  const [snapshotProducts, setSnapshotProducts] = useState<Product[]>(initialSnapshotProducts);
  const [products, setProducts] = useState<Product[]>(() =>
    filterSnapshotProducts(initialSnapshotProducts, ALL_PRODUCTS_CATEGORY, 'default').slice(0, PAGE_SIZE)
  );
  const [isSnapshotHydrating, setIsSnapshotHydrating] = useState(initialSnapshotProducts.length === 0);
  const [lastProductDoc, setLastProductDoc] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [isLoadingProducts, setIsLoadingProducts] = useState(false);
  const [productLoadError, setProductLoadError] = useState<string | null>(null);
  const [liveProductTotal, setLiveProductTotal] = useState<number | null>(null);
  const [categories, setCategories] = useState<string[]>(initialSnapshotCategories);
  const [isLoadingCategories, setIsLoadingCategories] = useState(initialSnapshotCategories.length <= 1);
  const [categoryLoadError, setCategoryLoadError] = useState<string | null>(null);
  const [hasLiveProductsStarted, setHasLiveProductsStarted] = useState(false);
  // Eski /urunler/cok-satanlar URL'i ile gelinirse baslangic siralamasi
  // "Çok Satanlar" ('best-sellers') olur; diger her durumda varsayilan.
  const [sortBy, setSortBy] = useState(() =>
    resolveSortFromUrl(categorySlug, searchParams.get('kategori'))
  );
  const [isSortMenuOpen, setIsSortMenuOpen] = useState(false);
  // Renk filtresi (coklu secim, secili renklerden HERHANGI birine uyan urunler).
  // Kategori filtresinden BAGIMSIZ ve URL'e yazilmaz (kategori SEO rotasi,
  // renk gecici bir gorunum filtresi).
  const [selectedColors, setSelectedColors] = useState<Set<string>>(() => new Set());
  const [productRevealBatchSize, setProductRevealBatchSize] = useState<number>(() => resolveProductRevealBatchSize());
  const [visibleProductLimit, setVisibleProductLimit] = useState<number>(() => resolveProductRevealBatchSize());
  const [isProductTransitionPending, startProductTransition] = React.useTransition();
  const observerTarget = useRef<HTMLDivElement>(null);
  const sortMenuRef = useRef<HTMLDivElement>(null);
  const productGridRef = useRef<HTMLDivElement>(null);
  const isLoadingProductsRef = useRef(false);
  const productRequestIdRef = useRef(0);
  const location = useLocation();
  const selectedSortLabel = SORT_OPTIONS.find((option) => option.value === sortBy)?.label || SORT_OPTIONS[0].label;
  const categoryParam = searchParams.get('kategori');
  const shouldShowInitialProductPlaceholders = !hasLiveProductsStarted && products.length === 0 && isSnapshotHydrating;
  const shouldShowCategoryPlaceholders = isLoadingCategories && categories.length <= 1;
  const shouldSettleProductGrid = isProductTransitionPending;
  const productsRef = useRef(products);
  const hasMoreProductsRef = useRef(hasMoreProducts);
  const productRevealBatchSizeRef = useRef(productRevealBatchSize);
  const [productGridScrollMargin, setProductGridScrollMargin] = useState(0);
  const [productGridWidth, setProductGridWidth] = useState(0);
  // Renk secenekleri aktif kategorideki (zaten filtrelenmis) listeden turetilir;
  // boylece kategoride olmayan renkler gosterilmez.
  const availableColors = React.useMemo(() => getProductColorOptions(products), [products]);
  const displayedProducts = React.useMemo(
    () => selectedColors.size === 0
      ? products
      : products.filter((product) => productMatchesColors(product, selectedColors)),
    [products, selectedColors]
  );
  const visibleProducts = React.useMemo(
    () => shouldShowInitialProductPlaceholders ? displayedProducts : displayedProducts.slice(0, visibleProductLimit),
    [displayedProducts, shouldShowInitialProductPlaceholders, visibleProductLimit]
  );

  // Statik SSR ilk-satirini ANCAK gercek urun kartlari DOM'a bastiktan SONRA
  // gizlettir (flash fix). useLayoutEffect: paint'ten ONCE, ama kartlar render
  // edildikten sonra calisir -> statik satir gizlenince yerini hemen interaktif
  // kartlar alir, sayfa cokmez, alttaki SEO blogu ziplamaz. Placeholder modunda
  // (henuz gercek urun yok) sinyal verilmez.
  const hasSignaledInteractiveReadyRef = useRef(false);
  useIsomorphicLayoutEffect(() => {
    if (hasSignaledInteractiveReadyRef.current) return;
    if (shouldShowInitialProductPlaceholders) return;
    if (visibleProducts.length === 0) return;
    hasSignaledInteractiveReadyRef.current = true;
    onInteractiveReady?.();
  }, [shouldShowInitialProductPlaceholders, visibleProducts.length, onInteractiveReady]);
  const hiddenProductCount = shouldShowInitialProductPlaceholders
    ? 0
    : Math.max(0, displayedProducts.length - visibleProductLimit);
  const shouldShowManualProductReveal = hiddenProductCount > 0;
  const shouldShowNoColorMatchMessage =
    !shouldShowInitialProductPlaceholders &&
    selectedColors.size > 0 &&
    displayedProducts.length === 0 &&
    products.length > 0;

  const [columns, setColumns] = useState(2);

  useEffect(() => {
    let rafId = 0;
    const updateColumns = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const width = window.innerWidth;
        const nextColumns = width >= 1280 ? 4 : width >= 768 ? 3 : 2;
        setColumns((current) => current === nextColumns ? current : nextColumns);
      });
    };
    updateColumns();
    window.addEventListener('resize', updateColumns);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateColumns);
    };
  }, []);

  // Fresh arrival -> en uste kaydir. Anasayfadaki "Tumunu Incele/Gor" / FIRSATLAR
  // linkleri /urunler veya /urunler/indirimli'ye gider; kullanici anasayfada
  // asagi kaydirmisken tiklayinca bu sayfa MOUNT olur ve window scroll konumu (ile
  // window virtualizer'in scrollMargin'i) devralinip sayfanin en altina (footer'a)
  // dusuyordu. Mount'ta en uste alip virtualizer'i dogru konumdan baslatiriz; bir de
  // sonraki frame'de tekrar (ic icerik mount olup yuksekligi degisince tarayicinin
  // konum geri yuklemesini ezmek icin). NOT: Sayfa-ici kategori degisimi bileseni
  // REMOUNT ETMEZ (urunler/layout.tsx kalici), bu yuzden bu effect orada tetiklenmez
  // -> handleCategoryChange'in scroll:false konum korumasi bozulmaz.
  useEffect(() => {
    const scrollTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    scrollTop();
    // Bu bilesen dynamic(ssr:false) ile ASENKRON yuklenir; mount aninda window
    // scroll konumu onceki sayfadan (orn. urun detay ya da anasayfada asagi
    // kaydirilmis) devralinir ve window virtualizer scrollMargin'i ile birlesince
    // sayfanin altina (footer'a) dusebiliyor. Tek rAF, async chunk + virtualizer
    // yukseklik oturma yarisini her zaman kazanmiyordu (orn. FIRSATLAR ->
    // /urunler/indirimli). Bir rAF + kisa gecikmeli tekrar ile tarayicinin/virtualizer'in
    // konum geri yuklemesini guvenilir sekilde ezeriz.
    const rafId = window.requestAnimationFrame(scrollTop);
    const timeoutId = window.setTimeout(scrollTop, 140);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const shouldScrollToTop = (() => {
      try {
        if (window.sessionStorage.getItem(PRODUCTS_MOBILE_NAV_SCROLL_KEY) !== '1') return false;
        window.sessionStorage.removeItem(PRODUCTS_MOBILE_NAV_SCROLL_KEY);
        return true;
      } catch {
        return false;
      }
    })();

    if (!shouldScrollToTop) return;

    const scrollTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    scrollTop();
    const rafId = window.requestAnimationFrame(scrollTop);
    const timeoutId = window.setTimeout(scrollTop, 140);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timeoutId);
    };
  }, [location.pathname, location.search]);

  const updateProductGridScrollMargin = React.useCallback(() => {
    const node = productGridRef.current;
    if (!node) return;

    const rect = node.getBoundingClientRect();
    const nextScrollMargin = rect.top + window.scrollY;
    setProductGridScrollMargin((currentScrollMargin) => (
      Math.abs(currentScrollMargin - nextScrollMargin) < 1 ? currentScrollMargin : nextScrollMargin
    ));
    setProductGridWidth((currentWidth) => (
      Math.abs(currentWidth - rect.width) < 1 ? currentWidth : rect.width
    ));
  }, []);

  useEffect(() => {
    let rafId = 0;
    const scheduleMeasurement = () => {
      window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(updateProductGridScrollMargin);
    };

    scheduleMeasurement();
    window.addEventListener('resize', scheduleMeasurement);
    window.addEventListener('orientationchange', scheduleMeasurement);

    const resizeObserver = typeof ResizeObserver !== 'undefined' && productGridRef.current
      ? new ResizeObserver(scheduleMeasurement)
      : null;
    if (productGridRef.current) resizeObserver?.observe(productGridRef.current);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', scheduleMeasurement);
      window.removeEventListener('orientationchange', scheduleMeasurement);
      resizeObserver?.disconnect();
    };
  }, [updateProductGridScrollMargin]);

  const rowCount = Math.ceil(visibleProducts.length / columns);
  // Ilk iki satirdaki kartlar (ilk ekran) gorseli hemen yuklesin; gerisi defer
  // edilip kaydirinca yuklenir. columns'a bagli: mobil(2)->4, tablet(3)->6, masaustu(4)->8.
  const eagerImageCount = columns * 2;
  const estimateProductRowSize = React.useCallback(() => {
    if (columns === 2) return 380;
    if (productGridWidth <= 0) return columns >= 4 ? 480 : 520;

    const rowGap = columns >= 4 ? 24 : 20;
    const rowPaddingBottom = rowGap;
    const cardWidth = Math.max(0, (productGridWidth - rowGap * (columns - 1)) / columns);

    return Math.ceil(cardWidth * (6 / 5) + 128 + rowPaddingBottom);
  }, [columns, productGridWidth]);
  const productGridMeasurementKey = React.useMemo(() => (
    shouldShowInitialProductPlaceholders
      ? `placeholders:${columns}:${INITIAL_PRODUCT_PLACEHOLDER_COUNT}`
      : `${columns}:${visibleProducts.map(getProductVirtualLayoutSignature).join('|')}`
  ), [columns, visibleProducts, shouldShowInitialProductPlaceholders]);
  const rowVirtualizer = useWindowVirtualizer({
    count: shouldShowInitialProductPlaceholders ? Math.ceil(INITIAL_PRODUCT_PLACEHOLDER_COUNT / columns) : rowCount,
    estimateSize: estimateProductRowSize,
    overscan: columns === 2 ? 2 : 3,
    scrollMargin: productGridScrollMargin,
    getItemKey: (index) => {
      if (shouldShowInitialProductPlaceholders) {
        return `placeholder-row:${columns}:${index}`;
      }

      const rowProducts = visibleProducts.slice(index * columns, index * columns + columns);
      return rowProducts.length > 0
        ? `${columns}:${rowProducts.map(getProductVirtualLayoutSignature).join('|')}`
        : `${columns}:row-${index}`;
    },
  });
  // CLS FIX: Snapshot-only modda (PREFER_SNAPSHOT_ONLY) katalog sinirli ve bundle'da
  // hazir (~28 urun). Virtualizer kategori degisiminde iki soruna yol aciyordu:
  // (1) products.length PAGE_SIZE esigini gecince grid implementasyonu (virtualizer
  // <-> duz grid) takas oluyor, (2) getTotalSize() tahminle baslayip olcumden sonra
  // oturunca yukseklik zipliyor -> alttaki kartlar yukaridan asagi kayiyordu.
  // Kucuk katalog icin virtualizer'i kapatip her zaman duz CSS grid (dogal akis
  // yuksekligi) kullaniriz; implementasyon takasi ve tahmin/olcum dongusu olmaz.
  // Buyuk Firestore-sayfalamali katalog gerekirse (PREFER_SNAPSHOT_ONLY=false)
  // virtualizer eski kosulla tekrar devreye girer.
  const shouldUseProductVirtualizer =
    !PREFER_SNAPSHOT_ONLY &&
    columns >= 3 &&
    !shouldShowInitialProductPlaceholders &&
    visibleProducts.length > PAGE_SIZE;
  const measureProductVirtualRow = React.useCallback((node: HTMLDivElement | null) => {
    rowVirtualizer.measureElement(node);
  }, [rowVirtualizer]);
  const measureVisibleProductRows = React.useCallback(() => {
    productGridRef.current
      ?.querySelectorAll<HTMLDivElement>('[data-index]')
      .forEach((node) => rowVirtualizer.measureElement(node));
  }, [rowVirtualizer]);

  const categoryCounts = React.useMemo(() => {
    const counts = new Map<string, number>();
    categories.forEach((category) => counts.set(category, 0));

    let allProductsCount = 0;
    let bestSellersCount = 0;
    let discountedCount = 0;

    snapshotProducts.forEach((product) => {
      allProductsCount += 1;
      if (product.isBestSeller) bestSellersCount += 1;
      if (isDiscountedProduct(product)) discountedCount += 1;

      const productCategories = new Set(getProductCategoryNames(product));
      productCategories.forEach((category) => {
        if (counts.has(category)) {
          counts.set(category, (counts.get(category) || 0) + 1);
        }
      });
    });

    counts.set(ALL_PRODUCTS_CATEGORY, allProductsCount);
    counts.set(BEST_SELLERS_CATEGORY, bestSellersCount);
    counts.set(DISCOUNTED_CATEGORY, discountedCount);
    return counts;
  }, [categories, snapshotProducts]);

  const resolveCategoryFromUrl = React.useCallback((categoryNames: string[]) => {
    const categoryFromParam = resolveNamedCategory(categoryNames, categoryParam);
    if (categoryFromParam) return categoryFromParam;

    const categoryFromSlug = resolveNamedCategory(categoryNames, categorySlug);
    if (categoryFromSlug) return categoryFromSlug;

    return ALL_PRODUCTS_CATEGORY;
  }, [categoryParam, categorySlug]);

  const [activeCategory, setActiveCategory] = useState(() => {
    return resolveCategoryFromUrl(initialSnapshotCategories);
  });
  const activeCategoryRef = useRef(activeCategory);
  const sortByRef = useRef(sortBy);
  const resolveCategoryFromUrlRef = useRef(resolveCategoryFromUrl);
  // H1 altindaki SEO lead (eski "X ürün gösteriliyor" sayisinin yerine). Sayinin
  // SEO degeri yoktu; kategori sayaci zaten kategori pill rozetinde var. Lead,
  // hedef anahtar kelimeyi dogal iceren tek cumle; SSR (ProductsFirstRowSSR) ile
  // AYNI kaynaktan (getCategoryLead) -> takasta metin degismez. Slug, aktif
  // kategori adindan turetilir (in-place kategori degisiminde de dogru calisir).
  const categoryLead = React.useMemo(
    () => getCategoryLead(
      activeCategory,
      activeCategory !== ALL_PRODUCTS_CATEGORY ? getCategorySlug(activeCategory) : undefined
    ),
    [activeCategory]
  );
  const getCategoryDisplayCount = React.useCallback((category: string) => {
    if (category !== activeCategory) return null;

    if (hasLiveProductsStarted) {
      return liveProductTotal ?? categoryCounts.get(category) ?? null;
    }

    return categoryCounts.get(category) ?? 0;
  }, [activeCategory, categoryCounts, hasLiveProductsStarted, liveProductTotal]);
  const resolvedUrlCategory = resolveCategoryFromUrl(categories);
  const isCategoryPage = activeCategory !== ALL_PRODUCTS_CATEGORY;
  const seoCanonicalPath = isCategoryPage ? getCategoryPath(activeCategory) : '/urunler';
  const seoTitle = isCategoryPage ? `${activeCategory} | İlen Design` : 'Tüm Ürünler | İlen Design';
  const seoDescription = isCategoryPage
    ? `${activeCategory} kategorisindeki el işçiliği ahşap saksı, bahçe çiti ve dekoratif dış mekan tasarımlarını keşfedin.`
    : 'Koleksiyonumuzdaki tüm el işçiliği ahşap saksı, bahçe çiti ve dekoratif tasarımları keşfedin.';
  const seoCanonicalUrl = React.useMemo(() => canonicalUrl(seoCanonicalPath), [seoCanonicalPath]);
  const seoStructuredData = React.useMemo(
    () => buildWebPageSchema(seoTitle, seoDescription, seoCanonicalPath, 'CollectionPage'),
    [seoDescription, seoTitle, seoCanonicalPath]
  );
  const shouldWaitForCategoryResolution = Boolean(
    hasLiveProductsStarted &&
    (categorySlug || categoryParam) &&
    categorySlug !== 'indirimli' &&
    categoryParam !== 'indirimli' &&
    (isLoadingCategories || activeCategory !== resolvedUrlCategory)
  );

  useEffect(() => {
    updateProductGridScrollMargin();
  }, [
    activeCategory,
    // Mobil renk satiri / bos-sonuc mesaji grid'in ustunde yer kaplar; gorunum
    // degisince virtualizer scrollMargin'i yeniden olculmeli.
    availableColors.length,
    categoryLoadError,
    columns,
    productLoadError,
    shouldShowCategoryPlaceholders,
    shouldShowNoColorMatchMessage,
    updateProductGridScrollMargin,
  ]);

  useIsomorphicLayoutEffect(() => {
    if (!shouldUseProductVirtualizer) return;

    rowVirtualizer.measure();
    measureVisibleProductRows();

    const rafId = window.requestAnimationFrame(measureVisibleProductRows);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    activeCategory,
    measureVisibleProductRows,
    productGridMeasurementKey,
    rowVirtualizer,
    shouldUseProductVirtualizer,
    sortBy,
  ]);

  useEffect(() => {
    productsRef.current = products;
  }, [products]);

  useEffect(() => {
    hasMoreProductsRef.current = hasMoreProducts;
  }, [hasMoreProducts]);

  useEffect(() => {
    productRevealBatchSizeRef.current = productRevealBatchSize;
  }, [productRevealBatchSize]);

  useEffect(() => {
    setVisibleProductLimit(productRevealBatchSizeRef.current);
  }, [activeCategory, sortBy, selectedColors]);

  // Kategori degisince renk secimi sifirlanir: yeni kategoride o renkler
  // olmayabilir; sessizce bos liste gostermek yerine temiz baslangic.
  useEffect(() => {
    setSelectedColors((current) => (current.size === 0 ? current : new Set()));
  }, [activeCategory]);

  useEffect(() => {
    const mobileQuery = window.matchMedia('(max-width: 767px)');
    const tabletQuery = window.matchMedia('(min-width: 768px) and (max-width: 1279px)');

    const syncRevealBatchSize = () => {
      const nextBatchSize = resolveProductRevealBatchSize();
      const previousBatchSize = productRevealBatchSizeRef.current;
      productRevealBatchSizeRef.current = nextBatchSize;
      setProductRevealBatchSize(nextBatchSize);
      setVisibleProductLimit((currentLimit) => {
        if (currentLimit === previousBatchSize || currentLimit < nextBatchSize) {
          return nextBatchSize;
        }
        return currentLimit;
      });
    };

    syncRevealBatchSize();
    mobileQuery.addEventListener('change', syncRevealBatchSize);
    tabletQuery.addEventListener('change', syncRevealBatchSize);
    return () => {
      mobileQuery.removeEventListener('change', syncRevealBatchSize);
      tabletQuery.removeEventListener('change', syncRevealBatchSize);
    };
  }, []);

  useEffect(() => {
    sortByRef.current = sortBy;
  }, [sortBy]);

  useEffect(() => {
    resolveCategoryFromUrlRef.current = resolveCategoryFromUrl;
  }, [resolveCategoryFromUrl]);

  useEffect(() => {
    let isMounted = true;

    const applySnapshot = (snapshot: HomepageSnapshot | null) => {
      if (!isMounted) return;
      const nextProducts = getSnapshotProducts(snapshot);
      if (nextProducts.length === 0) {
        setCategories((currentCategories) => mergeCategoryLists(currentCategories, getSnapshotCategories(snapshot, [])));
        setIsLoadingCategories(false);
        return;
      }
      const snapshotCategories = getSnapshotCategories(snapshot, nextProducts);
      const snapshotActiveCategory = resolveCategoryFromUrlRef.current(snapshotCategories);
      const snapshotPageProducts = filterSnapshotProducts(nextProducts, snapshotActiveCategory, sortByRef.current).slice(0, PAGE_SIZE);
      setSnapshotProducts((prev) => areProductListsShallowEqual(prev, nextProducts) ? prev : nextProducts);
      setProducts((prev) => prev.length > 0 ? prev : snapshotPageProducts);
      setCategories((currentCategories) => mergeCategoryLists(currentCategories, snapshotCategories));
      setProductLoadError(null);
      if (snapshotCategories.length > 1) {
        setCategoryLoadError(null);
      }
      setIsLoadingCategories(false);
    };

    applySnapshot(initialSnapshot);

    // PERF: snapshot kategorileri yeterli; Firestore'dan kategori tazelemesi
    // (reCAPTCHA tetikler) yalnizca PREFER_SNAPSHOT_ONLY kapaliyken yapilir.
    if (!PREFER_SNAPSHOT_ONLY) {
      import('@/src/services/categoryQueries')
        .then(({ fetchProductFilterCategories }) => fetchProductFilterCategories())
        .then((categoryNames) => {
          if (!isMounted) return;
          setCategories((currentCategories) => mergeCategoryLists(categoryNames, currentCategories));
          writeJsonLocalStorageIfChanged(PRODUCT_FILTER_CATEGORIES_CACHE_KEY, {
            items: categoryNames,
            savedAt: Date.now(),
          });
          setCategoryLoadError(null);
          setIsLoadingCategories(false);
        })
        .catch((err) => {
          console.error('Kategori sekmeleri yüklenirken hata:', err);
          if (isMounted) {
            setCategoryLoadError('Kategori filtreleri yüklenemedi. Ürünleri yine de görüntüleyebilirsiniz.');
            setIsLoadingCategories(false);
          }
        });
    } else {
      setIsLoadingCategories(false);
    }

    const cancel = runAfterPageSettled(() => {
      fetchPublicHomepageSnapshotFile()
        .then(applySnapshot)
        .catch((err) => {
          console.error('Snapshot ürünleri yüklenirken hata:', err);
          if (isMounted && initialSnapshotProducts.length === 0) {
            setProductLoadError('Ürünler şu anda yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.');
          }
        })
        .finally(() => {
          if (isMounted) {
            setIsLoadingCategories(false);
            setIsSnapshotHydrating(false);
            // PERF: snapshot-only modda "canli mod"a gecmiyoruz. hasLiveProductsStarted
            // false kalinca filtreleme/siralama snapshot uzerinden (Firestore'suz,
            // reCAPTCHA'siz) yapilir; aksi halde kod Firestore'a yonelirdi.
            if (!PREFER_SNAPSHOT_ONLY) {
              setHasLiveProductsStarted(true);
            }
          }
        });
    }, deferredCatalogHydrationDelay);

    return () => {
      isMounted = false;
      cancel();
    };
  }, [deferredCatalogHydrationDelay, initialSnapshot, initialSnapshotProducts.length]);

  useEffect(() => {
    setActiveCategory(resolveCategoryFromUrl(categories));
  }, [categories, resolveCategoryFromUrl]);

  const loadProductPage = React.useCallback(async (
    reset = false,
    afterDoc: QueryDocumentSnapshot<DocumentData> | null = null,
    categoryOverride?: string,
    forceLive = false
  ) => {
    // PERF: snapshot-only modda Firestore urun cagrisi (reCAPTCHA) yapilmaz.
    // Urunler/filtreleme/siralama tamamen snapshot uzerinden calisir.
    if (PREFER_SNAPSHOT_ONLY) return;
    if (!forceLive && !hasLiveProductsStarted) return;
    if (shouldWaitForCategoryResolution) return;
    if (!reset && isLoadingProductsRef.current) return;

    if (reset) {
      setLiveProductTotal(null);
      setProductLoadError(null);
    }

    const requestId = reset ? productRequestIdRef.current + 1 : productRequestIdRef.current;
    productRequestIdRef.current = requestId;
    isLoadingProductsRef.current = true;
    setIsLoadingProducts(true);
    try {
      const { fetchActiveProductPage } = await import('@/src/services/productQueries');
      const result = await fetchActiveProductPage({
        pageSize: PAGE_SIZE,
        category: categoryOverride || activeCategory,
        sortBy,
        after: reset ? null : afterDoc,
        includeTotalCount: reset,
      });

      if (requestId !== productRequestIdRef.current) return;

      setProducts((prev) => (reset ? result.products : mergeUniqueProducts(prev, result.products)));
      setLastProductDoc(result.lastDoc);
      setHasMoreProducts(result.hasMore);
      setProductLoadError(null);
      if (reset || result.totalCount !== null) {
        setLiveProductTotal(result.totalCount);
      }
    } catch (err) {
      if (requestId !== productRequestIdRef.current) return;
      console.error('Ürün sayfası yüklenirken hata:', err);
      const snapshotFallbackProducts = reset
        ? filterSnapshotProducts(snapshotProducts, categoryOverride || activeCategory, sortBy)
        : [];

      if (snapshotFallbackProducts.length > 0) {
        setProducts(snapshotFallbackProducts);
        setLastProductDoc(null);
        setHasMoreProducts(false);
        setProductLoadError(null);
        setLiveProductTotal(snapshotFallbackProducts.length);
        return;
      }

      setHasMoreProducts(false);
      setProductLoadError(
        reset
          ? 'Ürünler şu anda yüklenemedi. Bağlantınızı kontrol edip tekrar deneyin.'
          : 'Daha fazla ürün yüklenemedi. Biraz sonra tekrar deneyin.'
      );
      if (reset) setLiveProductTotal(null);
    } finally {
      if (requestId === productRequestIdRef.current) {
        isLoadingProductsRef.current = false;
        setIsLoadingProducts(false);
      }
    }
  }, [activeCategory, hasLiveProductsStarted, shouldWaitForCategoryResolution, snapshotProducts, sortBy]);

  useEffect(() => {
    if (hasLiveProductsStarted) return;
    // Snapshot-only modda (PREFER_SNAPSHOT_ONLY) TUM filtrelenmis urunler bundle'da
    // hazir; sayfalama Firestore'a bagli oldugu icin slice(0, PAGE_SIZE) ile 24'e
    // kirpinca kalan urunler ("daha fazla yukle" calismadigindan) hic gorunmuyordu
    // (orn. 24/28). Snapshot tam oldugu icin hepsini gosteririz; gorunur satirlari
    // virtualizer yonettigi icin performans sorunu olmaz.
    const nextProducts = filterSnapshotProducts(snapshotProducts, activeCategory, sortBy);
    startProductTransition(() => {
      setProducts((prev) => areProductListsShallowEqual(prev, nextProducts) ? prev : nextProducts);
    });
    setLastProductDoc(null);
    setHasMoreProducts(false);
    setIsLoadingProducts(false);
    setProductLoadError(null);
    setLiveProductTotal(nextProducts.length);
  }, [activeCategory, hasLiveProductsStarted, snapshotProducts, sortBy, startProductTransition]);

  useEffect(() => {
    if (!hasLiveProductsStarted) {
      activeCategoryRef.current = activeCategory;
      return;
    }
    setLiveProductTotal(null);
    if (shouldWaitForCategoryResolution) return;

    const categoryChanged = activeCategoryRef.current !== activeCategory;
    const canSortLoadedProductsWithoutFirestore =
      !categoryChanged &&
      productsRef.current.length > 0 &&
      !hasMoreProductsRef.current;

    if (canSortLoadedProductsWithoutFirestore) {
      const nextProducts = filterSnapshotProducts(productsRef.current, activeCategory, sortBy);
      startProductTransition(() => {
        setProducts((prev) => areProductListsShallowEqual(prev, nextProducts) ? prev : nextProducts);
      });
      setLastProductDoc(null);
      setHasMoreProducts(false);
      setIsLoadingProducts(false);
      setProductLoadError(null);
      setLiveProductTotal(nextProducts.length);
      return;
    }

    activeCategoryRef.current = activeCategory;
    setLastProductDoc(null);
    setHasMoreProducts(false);
    void loadProductPage(true);
  }, [activeCategory, hasLiveProductsStarted, loadProductPage, shouldWaitForCategoryResolution, sortBy, startProductTransition]);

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

    // scroll: false -> kategori degisiminde sayfa en uste kaymasin. Kalici urun
    // listesi (urunler/layout.tsx) remount olmadigindan konum korunur; kullanici
    // kaldigi yerden filtreli sonuclari gorur. `scroll` react-router'in
    // NavigateOptions tipinde yok; Next shim'i (react-router-next-shim) destekler,
    // bu yuzden cast ile geciyoruz.
    const navigateWithScroll = navigate as unknown as (
      to: string,
      options: { scroll?: boolean }
    ) => void;
    startProductTransition(() => {
      navigateWithScroll(nextPath, { scroll: false });
    });
  };

  const handleShowMoreProducts = () => {
    setVisibleProductLimit((currentLimit) => Math.min(displayedProducts.length, currentLimit + productRevealBatchSize));
  };

  const handleColorToggle = (colorName: string) => {
    startProductTransition(() => {
      setSelectedColors((current) => {
        const next = new Set(current);
        if (next.has(colorName)) {
          next.delete(colorName);
        } else {
          next.add(colorName);
        }
        return next;
      });
    });
  };

  const handleClearColors = () => {
    startProductTransition(() => {
      setSelectedColors((current) => (current.size === 0 ? current : new Set()));
    });
  };

  // CLS fix (KRITIK, olculen shift ~1.0): Next tarafinda statik SSR ilk-ekran
  // (StaticFirstRowGate, Products iskeletinin birebir kopyasi) zaten gorunurken
  // placeholder iskeletini BOYAMA. Onceden bu min-h-screen iskelet, veri gelmeden
  // statik blogun USTUNE mount olup tum icerigi bir ekran asagi itiyor, veri
  // gelince de geri ziplatiyordu. null donunce ilk gercek boya = kartlar;
  // onInteractiveReady ayni commit'te statik blogu kaldirir -> tek boyada
  // kesintisiz takas. onInteractiveReady yoksa (saf SPA kullanim) eski
  // placeholder davranisi aynen surer. (Sinyal sonrasi bu kosul tekrar true
  // OLAMAZ: sinyal yalnizca urunler doluyken atilir, o andan itibaren
  // shouldShowInitialProductPlaceholders kalici false'tur.)
  if (onInteractiveReady && shouldShowInitialProductPlaceholders) {
    return null;
  }

  return (
    <div className="pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+12px)] min-h-screen bg-stone-50 transition-colors duration-300 pb-3 sm:pb-5 lg:pb-6">
      <Seo
        title={seoTitle}
        description={seoDescription}
        canonical={seoCanonicalUrl}
        ogTitle={seoTitle}
        ogDescription={seoDescription}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={seoCanonicalUrl}
        structuredData={seoStructuredData}
      />

      <main className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
        <div className="mb-3 sm:mb-5 lg:hidden">
          <div className="products-category-panel relative max-w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-2 shadow-sm shadow-stone-900/[0.04]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[4px] bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-95" />
            <div className="mb-2 flex items-center justify-between gap-3 px-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500 sm:text-[11px] sm:tracking-[0.16em]">KATEGORİLER</span>
              <Menu className="h-4 w-4 shrink-0 text-[#D4AF37]" />
            </div>
            <nav
              aria-label="Product categories"
              className="max-w-full min-w-0 snap-x overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] sm:pb-1 [&::-webkit-scrollbar]:hidden"
            >
              <div className="flex w-max items-center gap-1.5 sm:gap-2">
              {shouldShowCategoryPlaceholders ? (
                Array.from({ length: 5 }, (_, idx) => (
                  <span
                    key={`category-pill-placeholder-${idx}`}
                    className="h-9 w-24 shrink-0 rounded-full bg-stone-100 sm:h-10 sm:w-28"
                    aria-hidden="true"
                  />
                ))
              ) : categories.map((category) => {
                const isActive = activeCategory === category;
                const count = getCategoryDisplayCount(category);
                const shouldShowCount = count !== null;

                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleCategoryChange(category)}
                    aria-pressed={isActive}
                    className={`products-category-option group inline-flex h-9 max-w-[138px] shrink-0 snap-start appearance-none items-center justify-center gap-1.5 rounded-full border px-2.5 text-[10px] font-medium leading-tight tracking-normal transition-all duration-200 ease-out cursor-pointer focus:outline-none sm:h-10 sm:max-w-[190px] sm:gap-2 sm:px-3 sm:text-[12px] sm:font-semibold ${
                      isActive
                        ? 'border-black bg-black text-white shadow-md shadow-black/10'
                        : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-[#D4AF37]/45 hover:bg-[#D4AF37]/10 hover:text-black'
                    }`}
                  >
                    <span className="min-w-0 truncate whitespace-nowrap">{category}</span>
                    {shouldShowCount && (
                      <span
                        className={`products-category-count flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold tracking-normal transition-colors sm:h-5 sm:w-5 sm:text-[10px] ${
                          isActive ? 'bg-[#D4AF37] text-black' : 'bg-white text-stone-400 group-hover:bg-white group-hover:text-black'
                        }`}
                      >
                        {count ?? 0}
                      </span>
                    )}
                  </button>
                );
              })}
              </div>
            </nav>

            {/* Renk filtresi (mobil): kategori pill'lerinin altinda yatay kaydirilabilir
                renk cipleri. Yalnizca aktif kategoride renkli urun varsa gorunur. */}
            {availableColors.length > 0 && (
              <div className="mt-2 border-t border-stone-100 px-1.5 pb-1 pt-2">
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500 sm:text-[11px] sm:tracking-[0.16em]">RENKLER</span>
                  {selectedColors.size > 0 && (
                    <button
                      type="button"
                      onClick={handleClearColors}
                      className="cursor-pointer text-[10px] font-semibold text-stone-400 underline-offset-2 transition-colors hover:text-stone-700 hover:underline sm:text-[11px]"
                    >
                      Temizle ({selectedColors.size})
                    </button>
                  )}
                </div>
                <div className="max-w-full min-w-0 snap-x overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] sm:pb-1 [&::-webkit-scrollbar]:hidden">
                  <div className="flex w-max items-center gap-1.5 sm:gap-2">
                    {availableColors.map((color) => {
                      const isActive = selectedColors.has(color.name);
                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => handleColorToggle(color.name)}
                          aria-pressed={isActive}
                          className={`group inline-flex h-9 max-w-[150px] shrink-0 snap-start appearance-none items-center justify-center gap-1.5 rounded-full border px-2.5 text-[10px] font-medium leading-tight transition-all duration-200 ease-out cursor-pointer focus:outline-none sm:h-10 sm:max-w-[190px] sm:gap-2 sm:px-3 sm:text-[12px] sm:font-semibold ${
                            isActive
                              ? 'border-black bg-black text-white shadow-md shadow-black/10'
                              : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-[#D4AF37]/45 hover:bg-[#D4AF37]/10 hover:text-black'
                          }`}
                        >
                          <ColorSwatch hex={color.hex} className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                          <span className="min-w-0 truncate whitespace-nowrap">{color.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[250px_minmax(0,1fr)]">
          <aside className="hidden lg:block lg:self-start">
            <div
              className="sticky transition-[top] duration-300 ease-out"
              // --app-header-offset: header'in CANLI (scroll'da daraltilmis)
              // yuksekligi; sticky sidebar collapse edilen header'in hemen
              // altina tutunmaya devam etsin. --app-header-height artik sabit
              // TAM yukseklik oldugu icin burada kullanilmaz (52px bosluk
              // kalirdi); JS calismadan once fallback olarak ona duser.
              style={{ top: 'calc(var(--app-header-offset, var(--app-header-height, 6rem)) + 0.75rem)' }}
            >
              <div className="products-category-panel relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm shadow-stone-900/[0.04]">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[4px] bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-95" />
                <div className="products-category-header border-b border-stone-100 bg-gradient-to-b from-white to-stone-50 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">Filtrele</span>
                      <h2 className="mt-1 text-sm font-bold uppercase leading-none tracking-[0.14em] text-stone-950">KATEGORİLER</h2>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-[#D4AF37]">
                      <Menu className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              <nav aria-label="Ürün kategorileri" className="max-h-[calc(100vh-var(--app-header-height,6rem)-4rem)] overflow-y-auto p-2">
                {shouldShowCategoryPlaceholders ? (
                  Array.from({ length: 7 }, (_, idx) => (
                    <span
                      key={`category-sidebar-placeholder-${idx}`}
                      className="mb-2 block h-12 rounded-xl bg-stone-100"
                      aria-hidden="true"
                    />
                  ))
                ) : categories.map((category) => {
                  const isActive = activeCategory === category;
                  const count = getCategoryDisplayCount(category);
                  const shouldShowCount = count !== null;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => handleCategoryChange(category)}
                      aria-pressed={isActive}
                      className={`products-category-option group mb-1.5 flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left text-[13px] font-semibold tracking-normal transition-all duration-200 cursor-pointer focus:outline-none ${
                        isActive
                          ? 'border-black bg-black text-white shadow-md shadow-black/12'
                          : 'border-transparent text-stone-600 hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 hover:text-black'
                      }`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full transition-colors duration-200 ${isActive ? 'bg-[#D4AF37]' : 'bg-stone-200 group-hover:bg-[#D4AF37]'}`} />
                      <span className="min-w-0 flex-1 truncate">{category}</span>
                      {shouldShowCount && (
                        <span
                          className={`products-category-count flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-normal transition-colors ${
                            isActive ? 'bg-[#D4AF37] text-black' : 'bg-stone-100 text-stone-400 group-hover:bg-white group-hover:text-black'
                          }`}
                        >
                          {count ?? 0}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              </div>

              {/* Renk filtresi (masaustu): kategori panelinin altinda ayri panel.
                  Coklu secim; secili renklerden herhangi birine uyan urunler kalir. */}
              {availableColors.length > 0 && (
                <div className="products-category-panel relative mt-3 overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm shadow-stone-900/[0.04]">
                  <div className="products-category-header border-b border-stone-100 bg-gradient-to-b from-white to-stone-50 px-4 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">Filtrele</span>
                        <h2 className="mt-1 text-sm font-bold uppercase leading-none tracking-[0.14em] text-stone-950">RENKLER</h2>
                      </div>
                      {selectedColors.size > 0 && (
                        <button
                          type="button"
                          onClick={handleClearColors}
                          className="shrink-0 cursor-pointer rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] text-stone-500 transition-colors hover:bg-stone-200 hover:text-stone-800"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="p-2">
                    {availableColors.map((color) => {
                      const isActive = selectedColors.has(color.name);
                      return (
                        <button
                          key={color.name}
                          type="button"
                          onClick={() => handleColorToggle(color.name)}
                          aria-pressed={isActive}
                          className={`products-category-option group mb-1.5 flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-[13px] font-semibold tracking-normal transition-all duration-200 cursor-pointer focus:outline-none last:mb-0 ${
                            isActive
                              ? 'border-black bg-black text-white shadow-md shadow-black/12'
                              : 'border-transparent text-stone-600 hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 hover:text-black'
                          }`}
                        >
                          <ColorSwatch hex={color.hex} className="h-4 w-4" />
                          <span className="min-w-0 flex-1 truncate">{color.name}</span>
                          <span
                            className={`products-category-count flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold tracking-normal transition-colors ${
                              isActive ? 'bg-[#D4AF37] text-black' : 'bg-stone-100 text-stone-400 group-hover:bg-white group-hover:text-black'
                            }`}
                          >
                            {color.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </aside>

          <section className="min-w-0">
            <div className="mb-3 sm:mb-5 lg:mb-6">
              <div className="flex w-full items-center justify-between gap-2 sm:items-end sm:gap-4">
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-medium leading-tight text-stone-950 md:text-2xl">{activeCategory}</h1>
                  {/* SEO lead: H1 altinda hedef anahtar kelimeli kisa tanitim
                      cumlesi (eski "X ürün gösteriliyor" sayisi yerine; sayinin SEO
                      degeri yok, kategori sayaci pill rozetinde zaten var).
                      ProductsFirstRowSSR ile AYNI metin -> takasta degisim/CLS yok. */}
                  <p className="mt-1 line-clamp-2 text-xs font-normal leading-snug text-stone-500 md:text-sm">
                    {categoryLead}
                  </p>
                </div>
                <div ref={sortMenuRef} className="products-sort-menu relative w-[136px] shrink-0 min-[380px]:w-36 sm:w-52 md:w-56">
                <button
                  type="button"
                  onClick={() => setIsSortMenuOpen((isOpen) => !isOpen)}
                  className="products-sort-button flex min-h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-left shadow-sm shadow-stone-900/[0.03] transition-colors hover:border-stone-300 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 focus-visible:ring-offset-2 sm:min-h-11 sm:gap-2.5 sm:px-3.5 sm:py-2.5"
                  aria-haspopup="listbox"
                  aria-expanded={isSortMenuOpen}
                >
                  <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <ArrowUpDown className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                    <span className="products-sort-label min-w-0 truncate text-[13px] font-medium text-stone-800 sm:text-sm">
                      {selectedSortLabel}
                    </span>
                  </span>
                  <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-stone-400 transition-transform sm:h-4 sm:w-4 ${isSortMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {isSortMenuOpen && (
                  <div
                    role="listbox"
                    className="products-sort-dropdown absolute right-0 z-30 mt-2 w-full min-w-full max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl border border-stone-200 bg-white p-1.5 shadow-xl shadow-stone-900/10 sm:min-w-52"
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
                            startProductTransition(() => {
                              setSortBy(option.value);
                            });
                            setIsSortMenuOpen(false);
                          }}
                          className={`products-sort-option flex min-h-10 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors sm:px-3.5 sm:py-2.5 sm:text-sm ${
                            isSelected
                              ? 'bg-[#D4AF37]/12 text-[#0a261d]'
                              : 'text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          <span className="min-w-0 truncate">{option.label}</span>
                          {isSelected && <span className="products-sort-dot h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
                </div>
              </div>
            </div>

            {(productLoadError || categoryLoadError) && (
              <div
                className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-stone-800 sm:mb-5"
                role="alert"
              >
                {productLoadError && (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="font-medium">{productLoadError}</p>
                    <button
                      type="button"
                      onClick={() => void loadProductPage(true)}
                      disabled={isLoadingProducts}
                      className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-[#0a261d] px-4 text-xs font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#D4AF37] hover:text-stone-950 disabled:cursor-wait disabled:opacity-60"
                    >
                      Tekrar Dene
                    </button>
                  </div>
                )}
                {categoryLoadError && (
                  <p className={productLoadError ? 'mt-2 text-xs text-stone-600' : 'text-sm font-medium'}>
                    {categoryLoadError}
                  </p>
                )}
              </div>
            )}

            {shouldShowNoColorMatchMessage && (
              <div className="mb-3 flex flex-col items-start gap-3 rounded-xl border border-stone-200 bg-white px-4 py-4 text-sm text-stone-700 sm:mb-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="font-medium">Seçili renklerde ürün bulunamadı. Farklı bir renk deneyin veya filtreyi temizleyin.</p>
                <button
                  type="button"
                  onClick={handleClearColors}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#0a261d] px-4 text-xs font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#D4AF37] hover:text-stone-950"
                >
                  Filtreyi Temizle
                </button>
              </div>
            )}

            {!shouldUseProductVirtualizer ? (
              <div
                ref={productGridRef}
                className={`grid w-full grid-cols-2 items-stretch gap-3 pb-3 transition-opacity duration-150 ease-out sm:gap-4 sm:pb-4 md:grid-cols-3 md:gap-5 md:pb-5 xl:grid-cols-4 xl:gap-6 xl:pb-6 ${shouldSettleProductGrid ? 'opacity-90' : 'opacity-100'}`}
              >
                {shouldShowInitialProductPlaceholders
                  ? Array.from({ length: INITIAL_PRODUCT_PLACEHOLDER_COUNT }, (_, idx) => (
                      <ProductCardPlaceholder key={`product-placeholder-${idx}`} />
                    ))
                  : visibleProducts.map((product, idx) => (
                      <div key={product.id} className="h-full">
                        <ProductCard
                          product={product}
                          addToCart={addToCart}
                          isFavorite={favorites.has(product.id)}
                          toggleFavorite={toggleFavorite}
                          // Ilk ekran (ilk iki satir = columns*2) hemen yuklenir;
                          // ilk satir (columns) oncelikli. Sabit idx>3/idx<2 yerine
                          // sutun sayisina gore -> masaustunde de ilk ekran dolar.
                          deferImages={idx >= eagerImageCount}
                          prioritizeImage={idx < columns}
                          imageSizes="(max-width: 639px) calc(50vw - 22px), (max-width: 767px) calc(50vw - 24px), (max-width: 1279px) calc(33vw - 24px), calc(25vw - 28px)"
                        />
                      </div>
                    ))}
              </div>
            ) : (
              <div
                ref={productGridRef}
                className={`relative w-full transition-opacity duration-150 ease-out ${shouldSettleProductGrid ? 'opacity-90' : 'opacity-100'}`}
                style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const fromIndex = virtualRow.index * columns;
                  const toIndex = Math.min(fromIndex + columns, shouldShowInitialProductPlaceholders ? INITIAL_PRODUCT_PLACEHOLDER_COUNT : visibleProducts.length);

                  return (
                    <div
                      key={virtualRow.key}
                      data-index={virtualRow.index}
                      ref={measureProductVirtualRow}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        transform: `translateY(${virtualRow.start - productGridScrollMargin}px)`,
                      }}
                      className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 md:grid-cols-3 md:gap-5 xl:grid-cols-4 xl:gap-6 pb-3 sm:pb-4 md:pb-5 xl:pb-6"
                    >
                      {shouldShowInitialProductPlaceholders
                        ? Array.from({ length: toIndex - fromIndex }, (_, idx) => (
                            <ProductCardPlaceholder key={`product-placeholder-${fromIndex + idx}`} />
                          ))
                        : visibleProducts.slice(fromIndex, toIndex).map((product, idx) => {
                            const absoluteIdx = fromIndex + idx;
                            return (
                              <div key={product.id} className="h-full">
                                <ProductCard
                                  product={product}
                                  addToCart={addToCart}
                                  isFavorite={favorites.has(product.id)}
                                  toggleFavorite={toggleFavorite}
                                  deferImages={absoluteIdx >= eagerImageCount}
                                  prioritizeImage={absoluteIdx < columns}
                                  imageSizes="(max-width: 639px) calc(50vw - 22px), (max-width: 767px) calc(50vw - 24px), (max-width: 1279px) calc(33vw - 24px), calc(25vw - 28px)"
                                />
                              </div>
                            );
                          })}
                    </div>
                  );
                })}
              </div>
            )}

            {shouldShowManualProductReveal && (
              <div className="mt-1 flex justify-center pb-4 sm:mt-2 sm:pb-5 lg:pb-6">
                <button
                  type="button"
                  onClick={handleShowMoreProducts}
                  className="app-cta app-cta--primary group"
                >
                  Daha fazla göster
                  <ChevronDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {hasLiveProductsStarted && (hasMoreProducts || isLoadingProducts) && (
              <div ref={observerTarget} className="mt-3 flex justify-center py-4 sm:mt-5 sm:py-5 lg:mt-6 lg:py-6">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#D4AF37] border-t-transparent"></div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
});

export default ProductsPage;
