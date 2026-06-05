import type { Product } from '../types';
import { getProductCategorySearchText } from './productCategoryFields';
import { normalizeTurkishAscii } from './turkishSlug.js';

const TOKEN_MIN_LENGTH = 2;
const TOKEN_PREFIX_MAX_LENGTH = 4;
const PRODUCT_SEARCH_TERM_LIMIT = 48;

export const normalizeProductSearchQuery = (value: string) =>
  normalizeTurkishAscii(value)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenizeSearchText = (value: string) =>
  normalizeProductSearchQuery(value)
    .split(/[\s-]+/)
    .filter((token) => token.length >= TOKEN_MIN_LENGTH);

export const getProductSearchToken = (query: string) => {
  const tokens = tokenizeSearchText(query);
  return tokens[tokens.length - 1] || '';
};

// Tum alanlar opsiyonel: snapshot urunlerinde (SnapshotProduct) bazi alanlar
// (description vb.) undefined olabilir; kullanim zaten null-safe (.filter(Boolean)).
type SearchableProductFields = Partial<Pick<Product, 'name' | 'category' | 'description' | 'seoKeywords' | 'categoryName' | 'categoryNames' | 'colorName'>>;

export const getProductSearchText = (product: SearchableProductFields) =>
  normalizeProductSearchQuery([product.name, getProductCategorySearchText(product), product.colorName, product.description, product.seoKeywords].filter(Boolean).join(' '));

export const productMatchesSearch = (
  product: SearchableProductFields,
  query: string
) => {
  const normalizedQuery = normalizeProductSearchQuery(query);
  if (!normalizedQuery) return false;

  const searchableText = getProductSearchText(product);
  if (searchableText.includes(normalizedQuery)) return true;

  return tokenizeSearchText(normalizedQuery).every((token) => searchableText.includes(token));
};

export const buildProductSearchTerms = (
  product: SearchableProductFields
) => {
  const terms = new Set<string>();

  tokenizeSearchText([product.name, getProductCategorySearchText(product), product.colorName, product.description, product.seoKeywords].filter(Boolean).join(' ')).forEach((token) => {
    const maxPrefixLength = Math.min(token.length, TOKEN_PREFIX_MAX_LENGTH);
    for (let length = TOKEN_MIN_LENGTH; length <= maxPrefixLength; length += 1) {
      terms.add(token.slice(0, length));
    }
    terms.add(token);
  });

  return Array.from(terms).slice(0, PRODUCT_SEARCH_TERM_LIMIT);
};
