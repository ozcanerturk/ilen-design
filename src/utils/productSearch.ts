import type { Product } from '../types';

const TURKISH_CHAR_MAP: Record<string, string> = {
  '\u00e7': 'c',
  '\u011f': 'g',
  '\u0131': 'i',
  '\u00f6': 'o',
  '\u015f': 's',
  '\u00fc': 'u',
};

const TOKEN_MIN_LENGTH = 2;
const TOKEN_PREFIX_MAX_LENGTH = 20;
const PRODUCT_SEARCH_TERM_LIMIT = 90;

export const normalizeProductSearchQuery = (value: string) =>
  value
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00e7\u011f\u0131\u00f6\u015f\u00fc]/g, (char) => TURKISH_CHAR_MAP[char] || char)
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

export const getProductSearchText = (product: Pick<Product, 'name' | 'category' | 'description' | 'seoKeywords'>) =>
  normalizeProductSearchQuery([product.name, product.category, product.description, product.seoKeywords].filter(Boolean).join(' '));

export const productMatchesSearch = (
  product: Pick<Product, 'name' | 'category' | 'description' | 'seoKeywords'>,
  query: string
) => {
  const normalizedQuery = normalizeProductSearchQuery(query);
  if (!normalizedQuery) return false;

  const searchableText = getProductSearchText(product);
  if (searchableText.includes(normalizedQuery)) return true;

  return tokenizeSearchText(normalizedQuery).every((token) => searchableText.includes(token));
};

export const buildProductSearchTerms = (
  product: Pick<Product, 'name' | 'category' | 'description' | 'seoKeywords'>
) => {
  const terms = new Set<string>();

  tokenizeSearchText([product.name, product.category, product.description, product.seoKeywords].filter(Boolean).join(' ')).forEach((token) => {
    const maxPrefixLength = Math.min(token.length, TOKEN_PREFIX_MAX_LENGTH);
    for (let length = TOKEN_MIN_LENGTH; length <= maxPrefixLength; length += 1) {
      terms.add(token.slice(0, length));
    }
  });

  return Array.from(terms).slice(0, PRODUCT_SEARCH_TERM_LIMIT);
};
