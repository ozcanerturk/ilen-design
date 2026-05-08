import type { ProductCategory } from '../types';

export type CategoryItem = Omit<ProductCategory, 'id'>;

let categoryCache: CategoryItem[] | null = null;
let categoryCacheUpdatedAt = 0;
let categoryRequest: Promise<CategoryItem[]> | null = null;
let categoryFailure: { error: unknown; failedAt: number } | null = null;

const CATEGORY_CACHE_TTL_MS = 5 * 60 * 1000;
const CATEGORY_RETRY_COOLDOWN_MS = 30_000;

export const invalidateCategoryCache = () => {
  categoryCache = null;
  categoryCacheUpdatedAt = 0;
  categoryRequest = null;
  categoryFailure = null;
};

export const readCategoryCache = (loadCategories: () => Promise<CategoryItem[]>) => {
  if (categoryCache && Date.now() - categoryCacheUpdatedAt < CATEGORY_CACHE_TTL_MS) {
    return Promise.resolve(categoryCache);
  }
  if (categoryRequest) return categoryRequest;
  if (categoryFailure && Date.now() - categoryFailure.failedAt < CATEGORY_RETRY_COOLDOWN_MS) {
    return Promise.reject(categoryFailure.error);
  }

  categoryRequest = loadCategories()
    .then((categories) => {
      categoryCache = categories;
      categoryCacheUpdatedAt = Date.now();
      categoryFailure = null;
      return categories;
    })
    .catch((error) => {
      categoryFailure = { error, failedAt: Date.now() };
      throw error;
    })
    .finally(() => {
      categoryRequest = null;
    });

  return categoryRequest;
};
