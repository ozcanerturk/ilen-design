import type { CSSProperties } from 'react';
import type {
  Product,
  ProductBadgeDesign,
  ProductCustomBadge,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../types';

const clampNumber = (value: string | undefined, fallback: number, min: number, max: number) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
};

const isHexColor = (value: string | undefined) =>
  typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim());

const getHexColor = (value: string | undefined, fallback: string) =>
  isHexColor(value) ? value!.trim() : fallback;

const PRODUCT_BADGE_PADDING_X = 9;
const PRODUCT_BADGE_PADDING_Y = 5;

export const normalizeProductBadgeFontWeight = (
  value: string | undefined,
  fallback = '600'
) => {
  const parsed = Number(value || fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return String(Math.min(700, Math.max(400, parsed)));
};

export const getVisibleCustomProductBadges = (badges?: ProductCustomBadge[]) =>
  (badges || []).filter((badge) =>
    badge.enabled !== false &&
    typeof badge.label === 'string' &&
    badge.label.trim().length > 0
  );

export const PRODUCT_SYSTEM_BADGE_KEYS: ProductSystemBadgeKey[] = [
  'discount',
  'priceDropped',
  'newArrival',
  'bestSeller',
  'lowStock',
];

export const LOCKED_PRODUCT_SYSTEM_BADGE_KEYS: ProductSystemBadgeKey[] = [
  'priceDropped',
  'newArrival',
  'bestSeller',
];

export const isLockedProductSystemBadgeKey = (key: ProductSystemBadgeKey) =>
  LOCKED_PRODUCT_SYSTEM_BADGE_KEYS.includes(key);

const DISCOUNT_BADGE_PADDING_X = 8;
const DISCOUNT_BADGE_PADDING_Y = 4;

const DISCOUNT_BADGE_DESIGN: ProductBadgeDesign = {
  bgColor: '#FFFFFF',
  textColor: '#937200',
  borderColor: '#937200',
  darkBgColor: '#FFFFFF',
  darkTextColor: '#D97706',
  darkBorderColor: '#F2C94C',
  fontSize: '13',
  fontWeight: '700',
  borderWidth: '2',
  borderRadius: '999',
  paddingX: String(DISCOUNT_BADGE_PADDING_X),
  paddingY: String(DISCOUNT_BADGE_PADDING_Y),
  uppercase: true,
  showDot: false,
  showIcon: false,
};

const NEW_ARRIVAL_BADGE_DESIGN: ProductBadgeDesign = {
  bgColor: '#FFFFFF',
  textColor: '#111111',
  borderColor: '#FACC15',
  darkBgColor: '#111111',
  darkTextColor: '#FFFFFF',
  darkBorderColor: '#FACC15',
  fontSize: '10',
  fontWeight: '700',
  borderWidth: '1',
  borderRadius: '999',
  paddingX: String(PRODUCT_BADGE_PADDING_X),
  paddingY: String(PRODUCT_BADGE_PADDING_Y),
  uppercase: true,
  showDot: false,
  showIcon: true,
};

const BEST_SELLER_BADGE_DESIGN: ProductBadgeDesign = {
  bgColor: '#FFFCF3',
  textColor: '#111111',
  borderColor: '#D4AF37',
  darkBgColor: '#111111',
  darkTextColor: '#FFFFFF',
  darkBorderColor: '#655626',
  fontSize: '10',
  fontWeight: '700',
  borderWidth: '1',
  borderRadius: '999',
  paddingX: String(PRODUCT_BADGE_PADDING_X),
  paddingY: String(PRODUCT_BADGE_PADDING_Y),
  uppercase: true,
  showDot: false,
  showIcon: true,
};

const PRICE_DROPPED_BADGE_DESIGN: ProductBadgeDesign = {
  bgColor: '#FFFFFF',
  textColor: '#159447',
  borderColor: '#86D6A4',
  darkBgColor: '#111111',
  darkTextColor: '#FFFFFF',
  darkBorderColor: '#1F6F3A',
  fontSize: '10',
  fontWeight: '600',
  borderWidth: '1',
  borderRadius: '999',
  paddingX: String(PRODUCT_BADGE_PADDING_X),
  paddingY: String(PRODUCT_BADGE_PADDING_Y),
  uppercase: true,
  showDot: false,
  showIcon: true,
};

const FIXED_SYSTEM_BADGE_DESIGNS: Partial<Record<ProductSystemBadgeKey, ProductBadgeDesign>> = {
  discount: DISCOUNT_BADGE_DESIGN,
  priceDropped: PRICE_DROPPED_BADGE_DESIGN,
  newArrival: NEW_ARRIVAL_BADGE_DESIGN,
  bestSeller: BEST_SELLER_BADGE_DESIGN,
};

export const DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS: Record<ProductSystemBadgeKey, ProductSystemBadgeSettings> = {
  discount: {
    cardPlacement: 'image-top-left',
    detailPlacement: 'image-top-left',
    ...DISCOUNT_BADGE_DESIGN,
  },
  priceDropped: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    ...PRICE_DROPPED_BADGE_DESIGN,
  },
  newArrival: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    ...NEW_ARRIVAL_BADGE_DESIGN,
  },
  bestSeller: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    ...BEST_SELLER_BADGE_DESIGN,
  },
  lowStock: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    bgColor: '#FFFFFF',
    textColor: '#DC2626',
    borderColor: '#FCA5A5',
    darkBgColor: '#FFFFFF',
    darkTextColor: '#DC2626',
    darkBorderColor: '#FCA5A5',
    fontSize: '10',
    fontWeight: '600',
    borderWidth: '1',
    borderRadius: '999',
    paddingX: String(PRODUCT_BADGE_PADDING_X),
    paddingY: String(PRODUCT_BADGE_PADDING_Y),
    uppercase: true,
    showDot: false,
    showIcon: true,
  },
};

export const normalizeSystemBadgeSettings = (
  settings?: Product['systemBadgeSettings']
): NonNullable<Product['systemBadgeSettings']> =>
  PRODUCT_SYSTEM_BADGE_KEYS.reduce<NonNullable<Product['systemBadgeSettings']>>((acc, key) => {
    const mergedSettings = {
      ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
      ...(settings?.[key] || {}),
      ...(FIXED_SYSTEM_BADGE_DESIGNS[key] || {}),
    };
    acc[key] = {
      ...mergedSettings,
      fontWeight: normalizeProductBadgeFontWeight(
        mergedSettings.fontWeight,
        DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key].fontWeight
      ),
    };
    return acc;
  }, {});

export const isProductSystemBadgeVisible = (settings?: ProductSystemBadgeSettings) =>
  settings?.cardPlacement !== 'hidden' || settings?.detailPlacement !== 'hidden';

export const ensureLockedProductSystemBadgesVisible = (
  settings?: Product['systemBadgeSettings']
): NonNullable<Product['systemBadgeSettings']> => {
  const normalizedSettings = normalizeSystemBadgeSettings(settings);

  LOCKED_PRODUCT_SYSTEM_BADGE_KEYS.forEach((key) => {
    if (isProductSystemBadgeVisible(normalizedSettings[key])) return;

    normalizedSettings[key] = {
      ...normalizedSettings[key],
      cardPlacement: DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key].cardPlacement,
      detailPlacement: DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key].detailPlacement,
    };
  });

  return normalizedSettings;
};

export const getProductSystemBadgeSettings = (
  product: Pick<Product, 'systemBadgeSettings' | 'cardBadgeVisibility'>,
  key: ProductSystemBadgeKey
): ProductSystemBadgeSettings => {
  const setting = {
    ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
    ...(product.systemBadgeSettings?.[key] || {}),
    ...(FIXED_SYSTEM_BADGE_DESIGNS[key] || {}),
  };

  setting.fontWeight = normalizeProductBadgeFontWeight(
    setting.fontWeight,
    DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key].fontWeight
  );

  if (!product.systemBadgeSettings?.[key]?.cardPlacement && product.cardBadgeVisibility?.[key] === false) {
    setting.cardPlacement = 'hidden';
  }

  return setting;
};

const getBadgeStyle = (
  design: ProductBadgeDesign,
  defaults: ProductBadgeDesign,
  options: { compact?: boolean; floating?: boolean } = {}
): CSSProperties => {
  const fontSize = clampNumber(design.fontSize, clampNumber(defaults.fontSize, options.compact ? 10 : 11, 8, 18), 8, 18);
  const paddingX = clampNumber(design.paddingX, clampNumber(defaults.paddingX, PRODUCT_BADGE_PADDING_X, 0, 20), 0, 20);
  const paddingY = clampNumber(design.paddingY, clampNumber(defaults.paddingY, PRODUCT_BADGE_PADDING_Y, 0, 20), 0, 20);
  const borderRadius = 999;
  const borderWidth = clampNumber(design.borderWidth, clampNumber(defaults.borderWidth, 1, 0, 6), 0, 6);
  const bgColor = getHexColor(design.bgColor, defaults.bgColor || '#0A261D');
  const textColor = getHexColor(design.textColor, defaults.textColor || '#F6D65B');
  const borderColor = getHexColor(design.borderColor, defaults.borderColor || bgColor);
  const darkBgColor = getHexColor(design.darkBgColor, defaults.darkBgColor || bgColor);
  const darkTextColor = getHexColor(design.darkTextColor, defaults.darkTextColor || textColor);
  const darkBorderColor = getHexColor(design.darkBorderColor, defaults.darkBorderColor || borderColor);

  return {
    '--product-badge-dark-bg': darkBgColor,
    '--product-badge-dark-text': darkTextColor,
    '--product-badge-dark-border': darkBorderColor,
    backgroundColor: `var(--product-badge-bg, ${bgColor})`,
    color: `var(--product-badge-text, ${textColor})`,
    borderColor: `var(--product-badge-border, ${borderColor})`,
    borderRadius,
    borderWidth,
    borderStyle: 'solid',
    fontFamily: '"Inter", sans-serif',
    fontSynthesis: 'none',
    fontSize,
    fontWeight: normalizeProductBadgeFontWeight(design.fontWeight, defaults.fontWeight || '600'),
    letterSpacing: 0,
    lineHeight: 1.2,
    padding: `${paddingY}px ${paddingX}px`,
    textTransform: 'none',
    boxShadow: options.floating ? '0 10px 24px rgba(0,0,0,0.16)' : undefined,
  } as CSSProperties;
};

const getBadgeStyleOptionsKey = (options: { compact?: boolean; floating?: boolean } = {}) =>
  `${options.compact === true ? 'compact' : 'regular'}:${options.floating === true ? 'floating' : 'inline'}`;

const productSystemBadgeStyleCache = new WeakMap<ProductSystemBadgeSettings, Map<string, CSSProperties>>();
const defaultProductSystemBadgeStyleCache = new Map<string, CSSProperties>();

export const getCustomProductBadgeStyle = (
  badge: ProductCustomBadge,
  options: { compact?: boolean; floating?: boolean } = {}
): CSSProperties =>
  getBadgeStyle(badge, {
    bgColor: '#0A261D',
    textColor: '#F6D65B',
    borderColor: '#0A261D',
    darkBgColor: '#F6D65B',
    darkTextColor: '#0A261D',
    darkBorderColor: '#D4AF37',
    fontSize: options.compact ? '10' : '11',
    fontWeight: '500',
    borderRadius: '999',
    paddingX: String(PRODUCT_BADGE_PADDING_X),
    paddingY: String(PRODUCT_BADGE_PADDING_Y),
    uppercase: true,
  }, options);

export const getProductSystemBadgeStyle = (
  key: ProductSystemBadgeKey,
  settings?: ProductSystemBadgeSettings,
  options: { compact?: boolean; floating?: boolean } = {}
): CSSProperties => {
  const optionsKey = getBadgeStyleOptionsKey(options);
  const cacheKey = `${key}:${optionsKey}`;

  if (settings) {
    let styleCache = productSystemBadgeStyleCache.get(settings);
    const cachedStyle = styleCache?.get(cacheKey);
    if (cachedStyle) return cachedStyle;

    const style = getBadgeStyle(
      {
        ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
        ...settings,
        ...(FIXED_SYSTEM_BADGE_DESIGNS[key] || {}),
      },
      DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
      options
    );

    if (!styleCache) {
      styleCache = new Map();
      productSystemBadgeStyleCache.set(settings, styleCache);
    }
    styleCache.set(cacheKey, style);
    return style;
  }

  const cachedStyle = defaultProductSystemBadgeStyleCache.get(cacheKey);
  if (cachedStyle) return cachedStyle;

  const style = getBadgeStyle(
    {
      ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
      ...(FIXED_SYSTEM_BADGE_DESIGNS[key] || {}),
    },
    DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
    options
  );
  defaultProductSystemBadgeStyleCache.set(cacheKey, style);
  return style;
};

export const getProductSystemBadgeClassName = (key: ProductSystemBadgeKey) => {
  if (key === 'newArrival') return 'gap-1 shadow-[0_2px_8px_rgba(28,25,23,0.10)]';
  if (key === 'bestSeller') return 'gap-1';
  if (key === 'priceDropped') return 'gap-1 shadow-[0_2px_8px_rgba(34,197,94,0.14)]';
  return 'gap-1.5';
};

export const getProductSystemBadgeIconClassName = (key: ProductSystemBadgeKey, fallback = 'h-3 w-3') => {
  const baseClassName = `${fallback} shrink-0`;
  if (key === 'newArrival') return `${baseClassName} text-[#D4AF37]`;
  if (key === 'bestSeller') return baseClassName;
  if (key === 'priceDropped') return `${baseClassName} text-[#22C55E] drop-shadow-[0_1px_2px_rgba(34,197,94,0.2)]`;
  if (key === 'lowStock') return `${baseClassName} text-[#DC2626]`;
  return baseClassName;
};

export const getProductSystemBadgeIconStyle = (key: ProductSystemBadgeKey): CSSProperties | undefined => {
  if (key === 'bestSeller') return { color: 'rgba(194,65,12,1)' };
  return undefined;
};

export const getCustomProductBadgeText = (badge: ProductCustomBadge, compact = false) => {
  let text = compact && badge.shortLabel ? badge.shortLabel : badge.label || '';
  if (badge.uppercase !== false) text = text.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
  return text;
};

export const getProductSystemBadgeText = (
  settings: ProductSystemBadgeSettings,
  fallbackLabel: string,
  fallbackShortLabel: string | undefined,
  compact = false
) => {
  let text = compact ? (settings.shortLabel || fallbackShortLabel || settings.label || fallbackLabel) : (settings.label || fallbackLabel);
  if (settings.uppercase !== false) text = text.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
  return text;
};
