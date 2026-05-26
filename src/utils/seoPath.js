// @ts-check

import { normalizeTurkishAscii } from './turkishSlug.js';

/**
 * Shared ESM helper used by the Vite app, Node build scripts, and Firebase
 * Functions via dynamic import. Keep this file as .js unless those callers are
 * moved to a compiled shared package.
 *
 * @param {unknown} value
 * @param {string} [fallback]
 * @returns {string}
 */
export const slugifySeo = (value, fallback = 'sayfa') => {
  const slug = normalizeTurkishAscii(value)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

  return slug || fallback;
};

/**
 * @param {{ id?: unknown, name?: unknown, seoSlug?: unknown }} product
 * @returns {string}
 */
export const getSeoProductSlug = (product) =>
  slugifySeo(product?.seoSlug || product?.name || product?.id || 'urun', 'urun');

/**
 * Product URLs normally include both the Firestore id and the SEO slug so an id
 * change is visible in the route. When they are already the same segment, keep
 * the public URL compact instead of repeating it twice.
 *
 * @param {{ id?: unknown, name?: unknown, seoSlug?: unknown }} product
 * @returns {string}
 */
export const getSeoProductPath = (product) => {
  const id = String(product?.id || '').trim();
  const slug = getSeoProductSlug(product);
  if (!id) return `/urun/${encodeURIComponent(slug)}`;

  return id === slug
    ? `/urun/${encodeURIComponent(slug)}`
    : `/urun/${encodeURIComponent(id)}/${encodeURIComponent(slug)}`;
};

/**
 * @param {unknown} value
 * @param {number} [maxLength]
 * @returns {string}
 */
export const truncateSeoDescription = (value = '', maxLength = 155) => {
  const normalized = String(value).replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}...`;
};
