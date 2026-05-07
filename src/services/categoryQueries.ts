import { collection, getDocs } from 'firebase/firestore/lite';
import {
  ALL_PRODUCTS_CATEGORY,
  BEST_SELLERS_CATEGORY,
  DISCOUNTED_CATEGORY,
  RESERVED_PRODUCT_FILTER_CATEGORIES,
} from '../constants/productCategories';
import { dbLite } from './firebaseDbLite';
import { ensureAppCheck } from './firebaseAppCheck';
import { readCategoryCache } from './categoryCache';
import type { CategoryItem } from './categoryCache';

const loadOrderedCategories = async () => {
  await ensureAppCheck();

  const snapshot = await getDocs(collection(dbLite, 'categories'));
  const categoryMap = new Map<string, CategoryItem>();

  snapshot.forEach((docSnap) => {
    const data = docSnap.data();
    if (data.isActive === false) return;

    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (!name) return;

    const order = typeof data.order === 'number' ? data.order : 9999;
    const existing = categoryMap.get(name);
    if (!existing || order < existing.order) {
      categoryMap.set(name, { name, order });
    }
  });

  return Array.from(categoryMap.values()).sort((a, b) => a.order - b.order);
};

const readOrderedCategories = () => readCategoryCache(loadOrderedCategories);

export const fetchNavCategories = async () => {
  const categories = await readOrderedCategories();
  return categories
    .filter((category) => category.name !== DISCOUNTED_CATEGORY)
    .map((category) => category.name);
};

export const fetchProductFilterCategories = async () => {
  const categories = await readOrderedCategories();
  const customCategories = categories
    .filter((category) => !RESERVED_PRODUCT_FILTER_CATEGORIES.has(category.name))
    .map((category) => category.name);

  return [ALL_PRODUCTS_CATEGORY, BEST_SELLERS_CATEGORY, DISCOUNTED_CATEGORY, ...customCategories];
};
