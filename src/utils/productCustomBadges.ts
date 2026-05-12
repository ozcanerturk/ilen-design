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

export const normalizeProductBadgeFontWeight = (
  value: string | undefined,
  fallback = '600'
) => {
  const parsed = Number(value || fallback);
  if (!Number.isFinite(parsed)) return fallback;
  return String(Math.min(600, Math.max(400, parsed)));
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

const DISCOUNT_BADGE_DESIGN: Pick<
  ProductBadgeDesign,
  'bgColor' | 'textColor' | 'borderColor' | 'darkBgColor' | 'darkTextColor' | 'darkBorderColor'
> = {
  bgColor: '#FFFFFF',
  textColor: '#EAB308',
  borderColor: '#EAB308',
  darkBgColor: '#FFFFFF',
  darkTextColor: '#EAB308',
  darkBorderColor: '#EAB308',
};

export const DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS: Record<ProductSystemBadgeKey, ProductSystemBadgeSettings> = {
  discount: {
    cardPlacement: 'image-top-left',
    detailPlacement: 'image-top-left',
    ...DISCOUNT_BADGE_DESIGN,
    fontSize: '13',
    fontWeight: '600',
    borderWidth: '1',
    borderRadius: '12',
    paddingX: '8',
    paddingY: '3',
    uppercase: false,
    showDot: false,
    showIcon: false,
  },
  priceDropped: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    bgColor: '#ECFDF5',
    textColor: '#047857',
    borderColor: '#A7F3D0',
    darkBgColor: '#064E3B',
    darkTextColor: '#A7F3D0',
    darkBorderColor: '#10B981',
    fontSize: '10',
    fontWeight: '500',
    borderRadius: '999',
    paddingX: '10',
    paddingY: '4',
    uppercase: true,
    showDot: false,
    showIcon: true,
  },
  newArrival: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    bgColor: '#0A261D',
    textColor: '#D4AF37',
    borderColor: '#0A261D',
    darkBgColor: '#0A261D',
    darkTextColor: '#D4AF37',
    darkBorderColor: '#0A261D',
    fontSize: '10',
    fontWeight: '600',
    borderRadius: '999',
    paddingX: '10',
    paddingY: '4',
    uppercase: true,
    showDot: false,
    showIcon: true,
  },
  bestSeller: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    bgColor: '#D4AF37',
    textColor: '#0A261D',
    borderColor: '#D4AF37',
    darkBgColor: '#D4AF37',
    darkTextColor: '#0A261D',
    darkBorderColor: '#D4AF37',
    fontSize: '10',
    fontWeight: '700',
    borderRadius: '999',
    paddingX: '10',
    paddingY: '4',
    uppercase: true,
    showDot: false,
    showIcon: true,
  },
  lowStock: {
    cardPlacement: 'info-under-title',
    detailPlacement: 'title-under',
    bgColor: '#FEF2F2',
    textColor: '#DC2626',
    borderColor: '#FECACA',
    darkBgColor: '#450A0A',
    darkTextColor: '#FCA5A5',
    darkBorderColor: '#991B1B',
    fontSize: '10',
    fontWeight: '500',
    borderRadius: '999',
    paddingX: '10',
    paddingY: '4',
    uppercase: true,
    showDot: false,
    showIcon: true,
  },
};

export const normalizeSystemBadgeSettings = (
  settings?: Product['systemBadgeSettings']
): NonNullable<Product['systemBadgeSettings']> =>
  PRODUCT_SYSTEM_BADGE_KEYS.reduce<NonNullable<Product['systemBadgeSettings']>>((acc, key) => {
    const mergedSettings = key === 'discount'
      ? { ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS.discount, ...DISCOUNT_BADGE_DESIGN }
      : {
          ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
          ...(settings?.[key] || {}),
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
  if (key === 'discount') {
    return {
      ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS.discount,
      ...DISCOUNT_BADGE_DESIGN,
      fontWeight: normalizeProductBadgeFontWeight(
        DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS.discount.fontWeight,
        DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS.discount.fontWeight
      ),
    };
  }

  const setting = {
    ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
    ...(product.systemBadgeSettings?.[key] || {}),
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
  const paddingX = clampNumber(design.paddingX, clampNumber(defaults.paddingX, options.compact ? 8 : 10, 4, 24), 4, 24);
  const paddingY = clampNumber(design.paddingY, clampNumber(defaults.paddingY, options.compact ? 3 : 4, 2, 14), 2, 14);
  const borderRadius = clampNumber(design.borderRadius, clampNumber(defaults.borderRadius, 999, 0, 999), 0, 999);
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
    paddingX: options.compact ? '8' : '10',
    paddingY: options.compact ? '3' : '4',
    uppercase: true,
  }, options);

export const getProductSystemBadgeStyle = (
  key: ProductSystemBadgeKey,
  settings?: ProductSystemBadgeSettings,
  options: { compact?: boolean; floating?: boolean } = {}
): CSSProperties =>
  getBadgeStyle(
    {
      ...DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
      ...(settings || {}),
      ...(key === 'discount' ? DISCOUNT_BADGE_DESIGN : {}),
    },
    DEFAULT_PRODUCT_SYSTEM_BADGE_SETTINGS[key],
    options
  );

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
