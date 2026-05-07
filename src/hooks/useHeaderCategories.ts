import React from 'react';
import { DISCOUNTED_CATEGORY } from '../constants/productCategories';
import { readCachedHomepageSnapshot } from '../services/homepageSnapshot';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';

const HEADER_CATEGORIES_FETCH_DELAY_MS = 2400;
const HEADER_CATEGORIES_CACHE_KEY = 'cachedNavCategories';
const HEADER_CATEGORIES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

type HeaderCategoriesCache = {
  items: string[];
  isFresh: boolean;
};

const SNAPSHOT_EXCLUDED_NAV_CATEGORIES = new Set([DISCOUNTED_CATEGORY]);

const readCachedNavCategories = (): HeaderCategoriesCache => {
  try {
    const cached = localStorage.getItem(HEADER_CATEGORIES_CACHE_KEY);
    if (!cached) return { items: [], isFresh: false };

    const parsed = JSON.parse(cached);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
      return { items: [], isFresh: false };
    }

    const items = parsed.items.filter((item: unknown): item is string =>
      typeof item === 'string' && item.trim().length > 0
    );
    const savedAt = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0;

    return {
      items,
      isFresh: items.length > 0 && Date.now() - savedAt < HEADER_CATEGORIES_CACHE_TTL_MS,
    };
  } catch {
    return { items: [], isFresh: false };
  }
};

const readSnapshotNavCategories = () => {
  const snapshot = readCachedHomepageSnapshot();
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
  const initialSnapshotCategories = React.useMemo(
    () => disableRemoteFetch && !initialCategoryCache.isFresh ? readSnapshotNavCategories() : [],
    [disableRemoteFetch, initialCategoryCache.isFresh]
  );
  const [navCategories, setNavCategories] = React.useState<string[]>(
    initialCategoryCache.items.length > 0 ? initialCategoryCache.items : initialSnapshotCategories
  );

  React.useEffect(() => {
    if (initialCategoryCache.isFresh) return undefined;

    if (disableRemoteFetch) {
      setNavCategories((prev) => prev.length > 0 ? prev : readSnapshotNavCategories());
      return undefined;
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
    };
  }, [disableRemoteFetch, initialCategoryCache.isFresh]);

  return navCategories;
};
