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
 * Markdown isaretlerini duz metne indirger. Kaynak metinler (blog excerpt /
 * seoDescription) admin'de markdown'li girilebiliyor; canli denetimde meta
 * description'a `**dış mekan ahşap saksı**` yildizlariyla sizdigi goruldu —
 * arama sonucunda/paylasimda ham isaret olarak gorunur. Meta/schema description
 * HER ZAMAN duz metin olmali; burada savunmaci temizlenir.
 * @param {string} value
 * @returns {string}
 */
const stripMarkdownInline = (value) =>
  value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // gorsel -> alt metni
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // link -> gorunen metin
    // Baslik (#) / alinti (>) isaretleri: satir basinda VEYA bosluk sonrasi
    // (excerpt'ler tek satira indirgenmis olabilir, '... metin. ## Baslik ...').
    .replace(/(^|\s)(?:#{1,6}|>+)(?=\s|$)/gm, '$1')
    .replace(/[*_`~]+/g, ''); // kalin/italik/kod vurgu isaretleri

/**
 * @param {unknown} value
 * @param {number} [maxLength]
 * @returns {string}
 */
export const truncateSeoDescription = (value = '', maxLength = 155) => {
  const normalized = stripMarkdownInline(String(value)).replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLength) return normalized;
  return `${normalized.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}...`;
};
