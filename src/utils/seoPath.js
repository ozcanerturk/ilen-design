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
 * @param {unknown} value
 * @param {number} [maxLength]
 * @returns {string}
 */
export const truncateSeoDescription = (value = '', maxLength = 155) => {
  const normalized = String(value).replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}...`;
};
