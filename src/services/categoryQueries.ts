import { collection, getDocs } from 'firebase/firestore/lite';
import { dbLite } from './firebaseDbLite';
import { ensureAppCheck } from './firebaseAppCheck';

const ALL_PRODUCTS_CATEGORY = 'T\u00fcm \u00dcr\u00fcnler';
const BEST_SELLERS_CATEGORY = '\u00c7ok Satanlar';
const DISCOUNTED_CATEGORY = '\u0130ndirimli \u00dcr\u00fcnler';
const RESERVED_FILTER_CATEGORIES = new Set([
  ALL_PRODUCTS_CATEGORY,
  BEST_SELLERS_CATEGORY,
  DISCOUNTED_CATEGORY,
]);

type CategoryItem = {
  name: string;
  order: number;
};

let categoryCache: CategoryItem[] | null = null;
let categoryRequest: Promise<CategoryItem[]> | null = null;

const readOrderedCategories = async () => {
  if (categoryCache) return categoryCache;
  if (categoryRequest) return categoryRequest;

  await ensureAppCheck();

  categoryRequest = getDocs(collection(dbLite, 'categories'))
    .then((snapshot) => {
      const categoryMap = new Map<string, CategoryItem>();

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const name = typeof data.name === 'string' ? data.name.trim() : '';
        if (!name) return;

        const order = typeof data.order === 'number' ? data.order : 9999;
        const existing = categoryMap.get(name);
        if (!existing || order < existing.order) {
          categoryMap.set(name, { name, order });
        }
      });

      categoryCache = Array.from(categoryMap.values()).sort((a, b) => a.order - b.order);
      return categoryCache;
    })
    .finally(() => {
      categoryRequest = null;
    });

  return categoryRequest;
};

export const fetchNavCategories = async () => {
  const categories = await readOrderedCategories();
  return categories
    .filter((category) => category.name !== DISCOUNTED_CATEGORY)
    .map((category) => category.name);
};

export const fetchProductFilterCategories = async () => {
  const categories = await readOrderedCategories();
  const customCategories = categories
    .filter((category) => !RESERVED_FILTER_CATEGORIES.has(category.name))
    .map((category) => category.name);

  return [ALL_PRODUCTS_CATEGORY, BEST_SELLERS_CATEGORY, DISCOUNTED_CATEGORY, ...customCategories];
};
