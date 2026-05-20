import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  getCount,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from 'firebase/firestore/lite';
import { dbLite } from './firebaseDbLite';
import { ensureAppCheck } from './firebaseAppCheck';
import type { Product } from '../types';
import { ALL_PRODUCTS_CATEGORY, BEST_SELLERS_CATEGORY } from '../constants/productCategories';
import {
  getProductSearchToken,
  normalizeProductSearchQuery,
  productMatchesSearch,
} from '../utils/productSearch';
import {
  getProductCategoryNames,
  getProductPrimaryCategoryName,
  productBelongsToCategory,
} from '../utils/productCategoryFields';
import { getFilteredPageWindow } from '../utils/paginationWindow';
import {
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  hasSnapshotHomeProducts,
  readCachedHomepageSnapshot,
} from './homepageSnapshot';

const warnInDev = (...args: Parameters<typeof console.warn>) => {
  if (!import.meta.env.PROD) {
    console.warn(...args);
  }
};

const parseProduct = (docId: string, data: DocumentData | undefined): Product | null => {
  if (!data) return null;
  const p = data as Product;
  const categoryName = getProductPrimaryCategoryName(p);
  if (!p.name || typeof p.price !== 'number' || !p.imageUrl || !categoryName) {
    warnInDev(`Product ${docId} is missing required fields. Skipping.`);
    return null;
  }
  return {
    ...p,
    id: docId,
    category: p.category || categoryName,
    categoryName: p.categoryName || categoryName,
    categoryNames: getProductCategoryNames(p),
  };
};

const sortByOrder = (products: Product[]) => {
  return products.sort(
    (a, b) =>
      (typeof a.order === 'number' ? a.order : 9999) -
      (typeof b.order === 'number' ? b.order : 9999)
  );
};

const isDiscountedCategory = (category?: string) => /ndirim/i.test(category || '');

const NON_DIGIT_REGEX = /[^0-9]/g;

const getNumericDiscount = (discount: string | undefined): number => {
  if (!discount) return 0;
  return parseInt(discount.replace(NON_DIGIT_REGEX, ''), 10);
};

const isDiscountedProduct = (product: Product) => {
  if (typeof product.isFeaturedDeal === 'boolean') return product.isFeaturedDeal;
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = getNumericDiscount(product.discount);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const appendProductSortConstraints = (constraints: QueryConstraint[], sortBy: string) => {
  if (sortBy === 'price-asc') {
    constraints.push(orderBy('price', 'asc'));
  } else if (sortBy === 'price-desc') {
    constraints.push(orderBy('price', 'desc'));
  } else if (sortBy === 'newest') {
    constraints.push(orderBy('createdAt', 'desc'));
  } else {
    constraints.push(orderBy('order', 'asc'));
  }

  constraints.push(orderBy('__name__', 'asc'));
};

const getSnapshotProductPool = () => {
  const snapshot = readCachedHomepageSnapshot();
  const productsById = new Map<string, Product>();
  const addProduct = (product: Product | undefined) => {
    if (!product?.id || product.isActive === false || productsById.has(product.id)) return;
    productsById.set(product.id, product);
  };

  snapshot?.allProducts?.forEach(addProduct);
  snapshot?.homeProducts?.deals?.forEach(addProduct);
  snapshot?.homeProducts?.bestSellers?.forEach(addProduct);
  snapshot?.homeProducts?.newArrivals?.forEach(addProduct);

  return Array.from(productsById.values());
};

let activeProductsCache: Product[] | null = null;
let activeProductsCacheExpiresAt = 0;
let homeProductsCache: HomeProducts | null = null;
let homeProductsCacheExpiresAt = 0;
const ACTIVE_PRODUCTS_PREVIEW_LIMIT = 80;
const FIRESTORE_IN_QUERY_LIMIT = 10;
const ACTIVE_PRODUCTS_CACHE_TTL_MS = 5 * 60 * 1000;
const ACTIVE_PRODUCT_COUNT_CACHE_TTL_MS = 5 * 60 * 1000;
const HOME_PRODUCTS_CACHE_TTL_MS = 5 * 60 * 1000;

const activeProductCountCache = new Map<string, { count: number; expiresAt: number }>();

export interface ProductPageOptions {
  pageSize?: number;
  category?: string;
  sortBy?: string;
  after?: QueryDocumentSnapshot<DocumentData> | null;
  includeTotalCount?: boolean;
}

export interface ProductPageResult {
  products: Product[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
  totalCount: number | null;
}

export interface HomeProducts {
  deals: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
}

const clearHomeProductsCache = () => {
  homeProductsCache = null;
  homeProductsCacheExpiresAt = 0;
};

const clearActiveProductsCache = () => {
  activeProductsCache = null;
  activeProductsCacheExpiresAt = 0;
  activeProductCountCache.clear();
};

export const clearProductQueryCaches = () => {
  clearActiveProductsCache();
  clearHomeProductsCache();
};

const setHomeProductsCache = (products: HomeProducts) => {
  homeProductsCache = products;
  homeProductsCacheExpiresAt = Date.now() + HOME_PRODUCTS_CACHE_TTL_MS;
  return homeProductsCache;
};

const readProducts = async (constraints: QueryConstraint[]): Promise<Product[]> => {
  await ensureAppCheck();
  const snapshot = await getDocs(query(collection(dbLite, 'products'), ...constraints));
  return snapshot.docs
    .map((d) => parseProduct(d.id, d.data()))
    .filter((p): p is Product => p !== null);
};

const getCachedActiveProductCount = async (
  cacheKey: string,
  constraints: QueryConstraint[]
): Promise<number | null> => {
  const cached = activeProductCountCache.get(cacheKey);
  const now = Date.now();

  if (cached && cached.expiresAt > now) {
    return cached.count;
  }

  try {
    const countSnapshot = await getCount(query(collection(dbLite, 'products'), ...constraints));
    const count = countSnapshot.data().count;
    activeProductCountCache.set(cacheKey, {
      count,
      expiresAt: now + ACTIVE_PRODUCT_COUNT_CACHE_TTL_MS,
    });
    return count;
  } catch (err) {
    warnInDev('Urun toplam sayisi alinamadi:', err);
    return null;
  }
};

const chunkIds = (ids: string[], chunkSize = FIRESTORE_IN_QUERY_LIMIT) => {
  const chunks: string[][] = [];
  for (let index = 0; index < ids.length; index += chunkSize) {
    chunks.push(ids.slice(index, index + chunkSize));
  }
  return chunks;
};

export const fetchActiveProducts = async (forceRefresh = false): Promise<Product[]> => {
  if (activeProductsCache && !forceRefresh && activeProductsCacheExpiresAt > Date.now()) {
    return activeProductsCache;
  }

  const activeProductsQuery = query(
    collection(dbLite, 'products'),
    where('isActive', '==', true),
    orderBy('order', 'asc'),
    orderBy('__name__', 'asc'),
    limit(ACTIVE_PRODUCTS_PREVIEW_LIMIT)
  );
  await ensureAppCheck();
  const snapshot = await getDocs(activeProductsQuery);
  const products = snapshot.docs
    .map((d) => parseProduct(d.id, d.data()))
    .filter((p): p is Product => p !== null);
  activeProductsCache = sortByOrder(products);
  activeProductsCacheExpiresAt = Date.now() + ACTIVE_PRODUCTS_CACHE_TTL_MS;
  return activeProductsCache;
};

export const fetchActiveProductSearchResults = async (
  searchTerm: string,
  pageSize = 6
): Promise<Product[]> => {
  const normalizedSearchTerm = normalizeProductSearchQuery(searchTerm);
  const searchToken = getProductSearchToken(normalizedSearchTerm);
  if (!searchToken) return [];

  try {
    const indexedMatches = await readProducts([
      where('isActive', '==', true),
      where('searchTerms', 'array-contains', searchToken),
      limit(pageSize * 2),
    ]);

    return indexedMatches
      .filter((product) => productMatchesSearch(product, normalizedSearchTerm))
      .slice(0, pageSize);
  } catch (err) {
    warnInDev('Urun arama indeksi kullanilamadi:', err);
    return [];
  }
};

export const fetchActiveProductById = async (id: string): Promise<Product | null> => {
  await ensureAppCheck();
  const snapshot = await getDoc(doc(dbLite, 'products', id));
  if (!snapshot.exists()) return null;

  const product = parseProduct(snapshot.id, snapshot.data());
  return product && product.isActive === true ? product : null;
};

export const fetchActiveProductsByIds = async (ids: string[]): Promise<Product[]> => {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return [];

  await ensureAppCheck();

  const snapshots = await Promise.all(
    chunkIds(uniqueIds).map((idBatch) =>
      getDocs(query(collection(dbLite, 'products'), where(documentId(), 'in', idBatch)))
    )
  );

  const productsById = new Map<string, Product>();
  snapshots.forEach((snapshot) => {
    snapshot.docs.forEach((productDoc) => {
      const product = parseProduct(productDoc.id, productDoc.data());
      if (product && product.isActive === true) {
        productsById.set(product.id, product);
      }
    });
  });

  return uniqueIds
    .map((id) => productsById.get(id))
    .filter((product): product is Product => product !== undefined);
};

export const fetchSimilarProducts = async (
  currentProduct: Product,
  pageSize = 6
): Promise<Product[]> => {
  // Kategorisi olmayan ürünler için benzer ürün çekme — tüm ürünler getirilebilir
  const currentCategoryNames = getProductCategoryNames(currentProduct);
  if (currentCategoryNames.length === 0) return [];

  const cachedSimilarProducts = getSnapshotProductPool()
    .filter((product) => (
      product.id !== currentProduct.id &&
      currentCategoryNames.some((categoryName) => productBelongsToCategory(product, categoryName))
    ));

  if (cachedSimilarProducts.length >= pageSize) {
    return sortByOrder(cachedSimilarProducts).slice(0, pageSize);
  }

  const constraints: QueryConstraint[] = [
    where('isActive', '==', true),
    orderBy('order', 'asc'),
    orderBy('__name__', 'asc'),
    limit(Math.max(pageSize * 4, 24)),
  ];

  const products = await readProducts(constraints);
  return products
    .filter((product) => (
      product.id !== currentProduct.id &&
      currentCategoryNames.some((categoryName) => productBelongsToCategory(product, categoryName))
    ))
    .slice(0, pageSize);
};

export const fetchHomeProducts = async (forceRefresh = false): Promise<HomeProducts> => {
  if (forceRefresh) {
    clearHomeProductsCache();
  } else if (homeProductsCache && homeProductsCacheExpiresAt > Date.now()) {
    return homeProductsCache;
  }

  if (!forceRefresh) {
    const cachedSnapshot = readCachedHomepageSnapshot();
    if (hasSnapshotHomeProducts(cachedSnapshot)) {
      return setHomeProductsCache({
        deals: cachedSnapshot?.homeProducts?.deals || [],
        bestSellers: cachedSnapshot?.homeProducts?.bestSellers || [],
        newArrivals: cachedSnapshot?.homeProducts?.newArrivals || [],
      });
    }

    const publicSnapshot = await fetchPublicHomepageSnapshot();
    if (hasSnapshotHomeProducts(publicSnapshot)) {
      return setHomeProductsCache({
        deals: publicSnapshot?.homeProducts?.deals || [],
        bestSellers: publicSnapshot?.homeProducts?.bestSellers || [],
        newArrivals: publicSnapshot?.homeProducts?.newArrivals || [],
      });
    }

    const firestoreSnapshot = await fetchFirestoreHomepageSnapshot();
    if (hasSnapshotHomeProducts(firestoreSnapshot)) {
      return setHomeProductsCache({
        deals: firestoreSnapshot?.homeProducts?.deals || [],
        bestSellers: firestoreSnapshot?.homeProducts?.bestSellers || [],
        newArrivals: firestoreSnapshot?.homeProducts?.newArrivals || [],
      });
    }
  }

  const [dealsByFlag, bestSellers, newArrivals] = await Promise.all([
    readProducts([
      where('isActive', '==', true),
      where('isPriceDropped', '==', true),
      orderBy('order', 'asc'),
      orderBy('__name__', 'asc'),
      limit(8),
    ]),
    readProducts([
      where('isActive', '==', true),
      where('isBestSeller', '==', true),
      orderBy('order', 'asc'),
      orderBy('__name__', 'asc'),
      limit(8),
    ]),
    readProducts([
      where('isActive', '==', true),
      where('isNewArrival', '==', true),
      orderBy('createdAt', 'desc'),
      orderBy('__name__', 'desc'),
      limit(8),
    ]),
  ]);

  let deals = dealsByFlag.filter((product) => {
    if (!product.discount) return true;
    const discountValue = getNumericDiscount(product.discount);
    return Number.isNaN(discountValue) || discountValue > 0;
  });

  if (deals.length === 0) {
    const fallbackProducts = await readProducts([
      where('isActive', '==', true),
      orderBy('order', 'asc'),
      orderBy('__name__', 'asc'),
      limit(40),
    ]);

    deals = fallbackProducts
      .filter(isDiscountedProduct)
      .slice(0, 8);
  }

  return setHomeProductsCache({
    deals,
    bestSellers,
    newArrivals,
  });
};

export const fetchActiveProductPage = async ({
  pageSize = 24,
  category,
  sortBy = 'default',
  after,
  includeTotalCount = false,
}: ProductPageOptions = {}): Promise<ProductPageResult> => {
  const constraints: QueryConstraint[] = [where('isActive', '==', true)];
  const shouldFilterDiscounted = isDiscountedCategory(category);

  if (shouldFilterDiscounted) {
    appendProductSortConstraints(constraints, sortBy);

    if (after) {
      constraints.push(startAfter(after));
    }

    const queryLimit = pageSize * 3;
    constraints.push(limit(queryLimit));

    await ensureAppCheck();
    const snapshot = await getDocs(query(collection(dbLite, 'products'), ...constraints));
    const discountedPageWindow = getFilteredPageWindow(snapshot.docs, pageSize, (item, docSnapshot) => {
      const p = parseProduct(docSnapshot.id, item as DocumentData);
      return p ? isDiscountedProduct(p) : false;
    });
    const products = discountedPageWindow.pageDocs
      .map((docSnapshot) => parseProduct(docSnapshot.id, docSnapshot.data()))
      .filter((p): p is Product => p !== null);

    return {
      products,
      lastDoc: discountedPageWindow.lastDoc,
      hasMore: discountedPageWindow.hasMoreFiltered || snapshot.docs.length === queryLimit,
      totalCount: null,
    };
  }

  if (category && category !== ALL_PRODUCTS_CATEGORY && category !== BEST_SELLERS_CATEGORY) {
    appendProductSortConstraints(constraints, sortBy);

    if (after) {
      constraints.push(startAfter(after));
    }

    const queryLimit = pageSize * 4;
    constraints.push(limit(queryLimit));

    await ensureAppCheck();
    const snapshot = await getDocs(query(collection(dbLite, 'products'), ...constraints));
    const categoryPageWindow = getFilteredPageWindow(snapshot.docs, pageSize, (item, docSnapshot) => {
      const p = parseProduct(docSnapshot.id, item as DocumentData);
      return p ? productBelongsToCategory(p, category) : false;
    });
    const products = categoryPageWindow.pageDocs
      .map((docSnapshot) => parseProduct(docSnapshot.id, docSnapshot.data()))
      .filter((p): p is Product => p !== null);

    return {
      products,
      lastDoc: categoryPageWindow.lastDoc,
      hasMore: categoryPageWindow.hasMoreFiltered || snapshot.docs.length === queryLimit,
      totalCount: null,
    };
  }

  if (category && category !== ALL_PRODUCTS_CATEGORY) {
    if (category === BEST_SELLERS_CATEGORY) {
      constraints.push(where('isBestSeller', '==', true));
    }
  }

  const countConstraints = [...constraints];
  const countCacheKey = `active:${category || 'all'}`;

  appendProductSortConstraints(constraints, sortBy);

  if (after) {
    constraints.push(startAfter(after));
  }

  constraints.push(limit(pageSize));

  await ensureAppCheck();
  const productsQuery = query(collection(dbLite, 'products'), ...constraints);
  const countPromise = includeTotalCount
    ? getCachedActiveProductCount(countCacheKey, countConstraints)
    : Promise.resolve(null);
  const [snapshot, totalCount] = await Promise.all([
    getDocs(productsQuery),
    countPromise,
  ]);
  const products = snapshot.docs
    .map((d) => parseProduct(d.id, d.data()))
    .filter((p): p is Product => p !== null);

  return {
    products,
    lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
    hasMore: snapshot.docs.length === pageSize,
    totalCount,
  };
};
