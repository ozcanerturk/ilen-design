import React from 'react';
import { DISCOUNTED_CATEGORY } from '../constants/productCategories';
import {
  getHomepageSnapshotFreshness,
  onHomepageSnapshotCached,
  readCachedHomepageSnapshot,
  type HomepageSnapshot,
} from '../services/homepageSnapshot';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';

const HEADER_CATEGORIES_FETCH_DELAY_MS = 2400;
const HEADER_CATEGORIES_CACHE_KEY = 'cachedNavCategories';
const HEADER_CATEGORIES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

type HeaderCategoriesCache = {
  items: string[];
  isFresh: boolean;
  savedAt: number;
};

const SNAPSHOT_EXCLUDED_NAV_CATEGORIES = new Set([DISCOUNTED_CATEGORY]);

const readCachedNavCategories = (): HeaderCategoriesCache => {
  try {
    const cached = localStorage.getItem(HEADER_CATEGORIES_CACHE_KEY);
    if (!cached) return { items: [], isFresh: false, savedAt: 0 };

    const parsed = JSON.parse(cached);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
      return { items: [], isFresh: false, savedAt: 0 };
    }

    const items = parsed.items.filter((item: unknown): item is string =>
      typeof item === 'string' && item.trim().length > 0
    );
    const savedAt = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0;

    return {
      items,
      isFresh: items.length > 0 && Date.now() - savedAt < HEADER_CATEGORIES_CACHE_TTL_MS,
      savedAt,
    };
  } catch {
    return { items: [], isFresh: false, savedAt: 0 };
  }
};

const readSnapshotNavCategories = (snapshot: HomepageSnapshot | null = readCachedHomepageSnapshot()) => {
  if (snapshot?.productCategories?.length) {
    return snapshot.productCategories.filter((category) => !SNAPSHOT_EXCLUDED_NAV_CATEGORIES.has(category));
  }

  const products = [
    ...(snapshot?.allProducts || []),
    ...(snapshot?.homeProducts?.deals || []),
    ...(snapshot?.homeProducts?.bestSellers || []),
    ...(snapshot?.homeProducts?.newArrivals || []),
  ];
  const seen = new Set<string>();
  const categories: string[] = [];

  products.forEach((product) => {
    const category = typeof product.category === 'string' ? product.category.trim() : '';
    if (!category || SNAPSHOT_EXCLUDED_NAV_CATEGORIES.has(category) || seen.has(category)) return;
    seen.add(category);
    categories.push(category);
  });

  return categories;
};

export const useHeaderCategories = (disableRemoteFetch = false) => {
  const initialCategoryCache = React.useMemo(() => readCachedNavCategories(), []);
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialSnapshotFreshness = React.useMemo(() => getHomepageSnapshotFreshness(initialSnapshot), [initialSnapshot]);
  const initialSnapshotCategories = React.useMemo(
    () => disableRemoteFetch && (!initialCategoryCache.isFresh || initialSnapshotFreshness >= initialCategoryCache.savedAt)
      ? readSnapshotNavCategories(initialSnapshot)
      : [],
    [disableRemoteFetch, initialCategoryCache.isFresh, initialCategoryCache.savedAt, initialSnapshot, initialSnapshotFreshness]
  );
  const shouldUseInitialSnapshotCategories = initialSnapshotCategories.length > 0 && (
    !initialCategoryCache.isFresh ||
    initialSnapshotFreshness >= initialCategoryCache.savedAt
  );
  const [navCategories, setNavCategories] = React.useState<string[]>(
    shouldUseInitialSnapshotCategories
      ? initialSnapshotCategories
      : initialCategoryCache.items.length > 0
        ? initialCategoryCache.items
        : initialSnapshotCategories
  );

  React.useEffect(() => {
    const unsubscribeSnapshot = onHomepageSnapshotCached((snapshot) => {
      const categories = readSnapshotNavCategories(snapshot);
      if (categories.length === 0) return;
      setNavCategories(categories);
      writeJsonLocalStorageIfChanged(HEADER_CATEGORIES_CACHE_KEY, {
        items: categories,
        savedAt: Date.now(),
      });
    });

    if (initialCategoryCache.isFresh) return unsubscribeSnapshot;

    if (disableRemoteFetch) {
      setNavCategories((prev) => prev.length > 0 ? prev : readSnapshotNavCategories());
      return unsubscribeSnapshot;
    }

    let isMounted = true;
    const cancel = runAfterPageSettled(() => {
      import('../services/categoryQueries')
        .then(({ fetchNavCategories }) => fetchNavCategories())
        .then((categories) => {
          if (!isMounted) return;
          setNavCategories(categories);
          writeJsonLocalStorageIfChanged(HEADER_CATEGORIES_CACHE_KEY, {
            items: categories,
            savedAt: Date.now(),
          });
        })
        .catch((err) => {
          console.error('Kategoriler cekilirken hata:', err);
        });
    }, HEADER_CATEGORIES_FETCH_DELAY_MS);

    return () => {
      isMounted = false;
      cancel();
      unsubscribeSnapshot();
    };
  }, [disableRemoteFetch, initialCategoryCache.isFresh]);

  return navCategories;
};
