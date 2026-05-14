import type {
  Product,
  ProductSystemBadgeKey,
  ProductSystemBadgeSettings,
} from '../../../types';
import type { ComponentType, CSSProperties } from 'react';
import {
  Clock,
  Flame,
  Percent,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { getProductSystemBadgeSettings, isProductSystemBadgeVisible } from '../../../utils/productCustomBadges';

export type AdminProductBadge = {
  key: ProductSystemBadgeKey;
  label: string;
  shortLabel?: string;
  icon: ComponentType<{ className?: string; style?: CSSProperties }>;
  settings: ProductSystemBadgeSettings;
};

export const getDiscountValue = (product: Pick<Product, 'discount' | 'oldPrice' | 'price'>) => {
  if (product.discount) {
    return product.discount.replace(/[^0-9]/g, '');
  }
  if (product.oldPrice && product.oldPrice > product.price) {
    return String(Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100));
  }
  return '';
};

export const getAdminProductBadges = (
  product: Pick<Product, 'discount' | 'oldPrice' | 'price' | 'isPriceDropped' | 'isNewArrival' | 'isBestSeller' | 'isLowStock' | 'cardBadgeVisibility' | 'systemBadgeSettings'>
) => {
  const discountValue = getDiscountValue(product);
  const badges: Array<AdminProductBadge | false | '' | undefined> = [
    discountValue && {
      key: 'discount',
      label: `%${discountValue} İndirim`,
      shortLabel: `%${discountValue}`,
      icon: Percent,
      settings: getProductSystemBadgeSettings(product, 'discount'),
    },
    product.isPriceDropped && {
      key: 'priceDropped',
      label: 'Fiyat Düştü',
      shortLabel: 'Düştü',
      icon: TrendingDown,
      settings: getProductSystemBadgeSettings(product, 'priceDropped'),
    },
    product.isNewArrival && {
      key: 'newArrival',
      label: 'Yeni',
      icon: Sparkles,
      settings: getProductSystemBadgeSettings(product, 'newArrival'),
    },
    product.isBestSeller && {
      key: 'bestSeller',
      label: 'Popüler',
      icon: Flame,
      settings: getProductSystemBadgeSettings(product, 'bestSeller'),
    },
    product.isLowStock && {
      key: 'lowStock',
      label: 'Az Kaldı',
      shortLabel: 'Az',
      icon: Clock,
      settings: getProductSystemBadgeSettings(product, 'lowStock'),
    },
  ];

  return badges.filter((badge): badge is AdminProductBadge => {
    if (!badge) return false;
    return isProductSystemBadgeVisible(badge.settings);
  });
};
