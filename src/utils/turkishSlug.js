// @ts-check

/** @type {Record<string, string>} */
const TURKISH_CHAR_MAP = {
  '\u00e7': 'c',
  '\u011f': 'g',
  '\u0131': 'i',
  '\u00f6': 'o',
  '\u015f': 's',
  '\u00fc': 'u',
};

/**
 * Shared ESM helper used by the Vite app, Node build scripts, and Firebase
 * Functions via dynamic import. Keep this file as .js unless those callers are
 * moved to a compiled shared package.
 *
 * @param {unknown} value
 * @returns {string}
 */
export const normalizeTurkishAscii = (value) =>
  String(value || '')
    .trim()
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u00e7\u011f\u0131\u00f6\u015f\u00fc]/g, (char) => TURKISH_CHAR_MAP[char] || char);
