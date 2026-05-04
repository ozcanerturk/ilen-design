import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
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
import {
  getProductSearchToken,
  normalizeProductSearchQuery,
  productMatchesSearch,
} from '../utils/productSearch';
import {
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  hasSnapshotHomeProducts,
  readCachedHomepageSnapshot,
} from './homepageSnapshot';

const sortByOrder = (products: Product[]) => {
  return products.sort(
    (a, b) =>
      (typeof a.order === 'number' ? a.order : 9999) -
      (typeof b.order === 'number' ? b.order : 9999)
  );
};

const isDiscountedCategory = (category?: string) => /ndirim/i.test(category || '');

const isDiscountedProduct = (product: Product) => {
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

let activeProductsCache: Product[] | null = null;
let homeProductsCache: HomeProducts | null = null;
const ACTIVE_PRODUCTS_PREVIEW_LIMIT = 80;
const SEARCH_FALLBACK_LIMIT = 72;
const FIRESTORE_IN_QUERY_LIMIT = 10;

export interface ProductPageOptions {
  pageSize?: number;
  category?: string;
  sortBy?: string;
  after?: QueryDocumentSnapshot<DocumentData> | null;
}

export interface ProductPageResult {
  products: Product[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export interface HomeProducts {
  deals: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
}

const readProducts = async (constraints: QueryConstraint[]): Promise<Product[]> => {
  await ensureAppCheck();
  const snapshot = await getDocs(query(collection(dbLite, 'products'), ...constraints));
  return snapshot.docs.map((d) => ({ ...(d.data() as Product), id: d.id }));
};

const chunkIds = (ids: string[], chunkSize = FIRESTORE_IN_QUERY_LIMIT) => {
  const chunks: string[][] = [];
  for (let index = 0; index < ids.length; index += chunkSize) {
    chunks.push(ids.slice(index, index + chunkSize));
  }
  return chunks;
};

export const fetchActiveProducts = async (forceRefresh = false): Promise<Product[]> => {
  if (activeProductsCache && !forceRefresh) {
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
  const products = snapshot.docs.map((d) => ({ ...(d.data() as Product), id: d.id }));
  activeProductsCache = sortByOrder(products);
  return activeProductsCache;
};

export const fetchActiveProductSearchResults = async (
  searchTerm: string,
  pageSize = 6
): Promise<Product[]> => {
  const normalizedSearchTerm = normalizeProductSearchQuery(searchTerm);
  const searchToken = getProductSearchToken(normalizedSearchTerm);
  if (!searchToken) return [];

  const dedupeProducts = (products: Product[]) => {
    const seenIds = new Set<string>();
    return products.filter((product) => {
      if (seenIds.has(product.id)) return false;
      seenIds.add(product.id);
      return true;
    });
  };

  let indexedMatches: Product[] = [];

  try {
    indexedMatches = await readProducts([
      where('isActive', '==', true),
      where('searchTerms', 'array-contains', searchToken),
      limit(pageSize * 2),
    ]);
  } catch (err) {
    console.warn('Urun arama indeksi kullanilamadi, sinirli yedek sorguya geciliyor:', err);
  }

  const filteredIndexedMatches = indexedMatches.filter((product) =>
    productMatchesSearch(product, normalizedSearchTerm)
  );

  if (filteredIndexedMatches.length >= pageSize) {
    return filteredIndexedMatches.slice(0, pageSize);
  }

  const fallbackProducts = await readProducts([
    where('isActive', '==', true),
    orderBy('order', 'asc'),
    orderBy('__name__', 'asc'),
    limit(SEARCH_FALLBACK_LIMIT),
  ]);

  return dedupeProducts([...filteredIndexedMatches, ...fallbackProducts])
    .filter((product) => productMatchesSearch(product, normalizedSearchTerm))
    .slice(0, pageSize);
};

export const fetchActiveProductById = async (id: string): Promise<Product | null> => {
  await ensureAppCheck();
  const snapshot = await getDoc(doc(dbLite, 'products', id));
  if (!snapshot.exists()) return null;

  const product = { ...(snapshot.data() as Product), id: snapshot.id };
  return product.isActive === true ? product : null;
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
      const product = { ...(productDoc.data() as Product), id: productDoc.id };
      if (product.isActive === true) {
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
  const constraints: QueryConstraint[] = [
    where('isActive', '==', true),
  ];

  if (currentProduct.category) {
    constraints.push(where('category', '==', currentProduct.category));
  }

  constraints.push(orderBy('order', 'asc'), orderBy('__name__', 'asc'), limit(pageSize + 1));

  const products = await readProducts(constraints);
  return products.filter((product) => product.id !== currentProduct.id).slice(0, pageSize);
};

export const fetchHomeProducts = async (forceRefresh = false): Promise<HomeProducts> => {
  if (homeProductsCache && !forceRefresh) {
    return homeProductsCache;
  }

  if (!forceRefresh) {
    const cachedSnapshot = readCachedHomepageSnapshot();
    if (hasSnapshotHomeProducts(cachedSnapshot)) {
      homeProductsCache = {
        deals: cachedSnapshot?.homeProducts?.deals || [],
        bestSellers: cachedSnapshot?.homeProducts?.bestSellers || [],
        newArrivals: cachedSnapshot?.homeProducts?.newArrivals || [],
      };
      return homeProductsCache;
    }

    const publicSnapshot = await fetchPublicHomepageSnapshot();
    if (hasSnapshotHomeProducts(publicSnapshot)) {
      homeProductsCache = {
        deals: publicSnapshot?.homeProducts?.deals || [],
        bestSellers: publicSnapshot?.homeProducts?.bestSellers || [],
        newArrivals: publicSnapshot?.homeProducts?.newArrivals || [],
      };
      return homeProductsCache;
    }

    const firestoreSnapshot = await fetchFirestoreHomepageSnapshot();
    if (hasSnapshotHomeProducts(firestoreSnapshot)) {
      homeProductsCache = {
        deals: firestoreSnapshot?.homeProducts?.deals || [],
        bestSellers: firestoreSnapshot?.homeProducts?.bestSellers || [],
        newArrivals: firestoreSnapshot?.homeProducts?.newArrivals || [],
      };
      return homeProductsCache;
    }
  }

  const [dealsByFlag, bestSellers, newArrivals] = await Promise.all([
    readProducts([
      where('isActive', '==', true),
      where('isPriceDropped', '==', true),
      orderBy('order', 'asc'),
      limit(8),
    ]),
    readProducts([
      where('isActive', '==', true),
      where('isBestSeller', '==', true),
      orderBy('order', 'asc'),
      limit(8),
    ]),
    readProducts([
      where('isActive', '==', true),
      where('isNewArrival', '==', true),
      orderBy('createdAt', 'desc'),
      limit(8),
    ]),
  ]);

  let deals = dealsByFlag.filter((product) => {
    if (!product.discount) return true;
    const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
    return Number.isNaN(discountValue) || discountValue > 0;
  });

  if (deals.length === 0) {
    const fallbackProducts = await readProducts([
      where('isActive', '==', true),
      orderBy('order', 'asc'),
      limit(40),
    ]);

    deals = fallbackProducts
      .filter((product) => {
        if (!product.discount) return false;
        const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
        return discountValue > 0;
      })
      .slice(0, 8);
  }

  homeProductsCache = {
    deals,
    bestSellers,
    newArrivals,
  };

  return homeProductsCache;
};

export const fetchActiveProductPage = async ({
  pageSize = 24,
  category,
  sortBy = 'default',
  after,
}: ProductPageOptions = {}): Promise<ProductPageResult> => {
  const constraints: QueryConstraint[] = [where('isActive', '==', true)];
  const shouldFilterDiscounted = isDiscountedCategory(category);

  if (shouldFilterDiscounted) {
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

    if (after) {
      constraints.push(startAfter(after));
    }

    const queryLimit = pageSize * 3;
    constraints.push(limit(queryLimit));

    await ensureAppCheck();
    const snapshot = await getDocs(query(collection(dbLite, 'products'), ...constraints));
    const products = snapshot.docs
      .map((d) => ({ ...(d.data() as Product), id: d.id }))
      .filter(isDiscountedProduct)
      .slice(0, pageSize);

    return {
      products,
      lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
      hasMore: snapshot.docs.length === queryLimit,
    };
  }

  if (category && category !== 'Tüm Ürünler') {
    if (category === 'Çok Satanlar') {
      constraints.push(where('isBestSeller', '==', true));
    } else {
      constraints.push(where('category', '==', category));
    }
  }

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

  if (after) {
    constraints.push(startAfter(after));
  }

  constraints.push(limit(pageSize));

  await ensureAppCheck();
  const snapshot = await getDocs(query(collection(dbLite, 'products'), ...constraints));
  const products = snapshot.docs.map((d) => ({ ...(d.data() as Product), id: d.id }));

  return {
    products,
    lastDoc: snapshot.docs[snapshot.docs.length - 1] ?? null,
    hasMore: snapshot.docs.length === pageSize,
  };
};
