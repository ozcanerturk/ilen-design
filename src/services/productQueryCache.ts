import type { Product } from '../types';

export interface HomeProducts {
  deals: Product[];
  bestSellers: Product[];
  newArrivals: Product[];
}

let activeProductsCache: Product[] | null = null;
let activeProductsCacheExpiresAt = 0;
let homeProductsCache: HomeProducts | null = null;
let homeProductsCacheExpiresAt = 0;

const activeProductCountCache = new Map<string, { count: number; expiresAt: number }>();

export const getActiveProductsCache = () => (
  activeProductsCache && activeProductsCacheExpiresAt > Date.now()
    ? activeProductsCache
    : null
);

export const setActiveProductsCache = (products: Product[], ttlMs: number) => {
  activeProductsCache = products;
  activeProductsCacheExpiresAt = Date.now() + ttlMs;
  return activeProductsCache;
};

export const getHomeProductsCache = () => (
  homeProductsCache && homeProductsCacheExpiresAt > Date.now()
    ? homeProductsCache
    : null
);

export const setHomeProductsCache = (products: HomeProducts, ttlMs: number) => {
  homeProductsCache = products;
  homeProductsCacheExpiresAt = Date.now() + ttlMs;
  return homeProductsCache;
};

export const getActiveProductCountCache = (cacheKey: string) => {
  const cached = activeProductCountCache.get(cacheKey);
  return cached && cached.expiresAt > Date.now() ? cached.count : null;
};

export const setActiveProductCountCache = (cacheKey: string, count: number, ttlMs: number) => {
  activeProductCountCache.set(cacheKey, {
    count,
    expiresAt: Date.now() + ttlMs,
  });
};

export const clearHomeProductsCache = () => {
  homeProductsCache = null;
  homeProductsCacheExpiresAt = 0;
};

export const clearActiveProductsCache = () => {
  activeProductsCache = null;
  activeProductsCacheExpiresAt = 0;
  activeProductCountCache.clear();
};

export const clearProductQueryCaches = () => {
  clearActiveProductsCache();
  clearHomeProductsCache();
};
