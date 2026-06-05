import type { Product } from '../types';

const normalizeCategoryKey = (value: string) =>
  value.trim().toLocaleLowerCase('tr-TR');

const uniqueStrings = (values: Array<string | null | undefined>) => {
  const seen = new Set<string>();
  const items: string[] = [];

  values.forEach((value) => {
    const item = (value || '').trim();
    if (!item) return;

    const key = normalizeCategoryKey(item);
    if (seen.has(key)) return;

    seen.add(key);
    items.push(item);
  });

  return items;
};

export const getProductPrimaryCategoryName = (
  product: Partial<Pick<Product, 'category' | 'categoryName' | 'categoryNames'>>
) =>
  (product.categoryName || product.category || product.categoryNames?.[0] || '').trim();

export const getProductCategoryNames = (
  product: Partial<Pick<Product, 'category' | 'categoryName' | 'categoryNames'>>
) =>
  uniqueStrings([
    ...(Array.isArray(product.categoryNames) ? product.categoryNames : []),
    product.categoryName,
    product.category,
  ]);

export const getProductCategoryIds = (
  product: Pick<Product, 'categoryId' | 'categoryIds'>
) =>
  uniqueStrings([
    ...(Array.isArray(product.categoryIds) ? product.categoryIds : []),
    product.categoryId,
  ]);

export const productBelongsToCategory = (
  product: Pick<Product, 'category' | 'categoryName' | 'categoryNames'>,
  category: string
) => {
  const categoryKey = normalizeCategoryKey(category);
  if (!categoryKey) return false;

  return getProductCategoryNames(product).some(
    (productCategory) => normalizeCategoryKey(productCategory) === categoryKey
  );
};

export const getProductCategorySearchText = (
  product: Partial<Pick<Product, 'category' | 'categoryName' | 'categoryNames'>>
) => getProductCategoryNames(product).join(' ');
