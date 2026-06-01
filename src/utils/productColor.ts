export const PRODUCT_COLOR_HEX_PATTERN = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

export const normalizeProductColorName = (value: unknown): string => (
  typeof value === 'string' ? value.trim() : ''
);

export const normalizeProductColorHex = (value: unknown): string => {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';

  const withHash = raw.startsWith('#') ? raw : `#${raw}`;
  if (!PRODUCT_COLOR_HEX_PATTERN.test(withHash)) return '';

  if (withHash.length === 4) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  return withHash.toUpperCase();
};

export const getProductColorDisplay = (
  colorName: unknown,
  colorHex: unknown,
): { name: string; hex: string } | null => {
  const name = normalizeProductColorName(colorName);
  const hex = normalizeProductColorHex(colorHex);

  return name && hex ? { name, hex } : null;
};
