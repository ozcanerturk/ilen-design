import type { CSSProperties } from 'react';
import {
  AlarmClock,
  Bell,
  Clock,
  Flame,
  Gift,
  Hourglass,
  Sparkles,
  Star,
  TimerReset,
  TrendingUp,
  Zap,
  type LucideIcon,
} from '../components/ui/InlineIcons';
import type { ProductCardMessage } from '../types';

export const MAX_PRODUCT_CARD_MESSAGES = 10;

export interface ProductCardMessageIconOption {
  id: string;
  label: string;
  icon: LucideIcon;
  suggestedColor: string;
}

export const PRODUCT_CARD_MESSAGE_ICONS: ProductCardMessageIconOption[] = [
  { id: 'flame', label: 'Çok Satan / Sıcak', icon: Flame, suggestedColor: '#EA580C' },
  { id: 'zap', label: 'Flaş Fırsat', icon: Zap, suggestedColor: '#CA8A04' },
  { id: 'clock', label: 'Süre Azalıyor', icon: Clock, suggestedColor: '#DC2626' },
  { id: 'hourglass', label: 'Son Saatler', icon: Hourglass, suggestedColor: '#D97706' },
  { id: 'alarm', label: 'Acele Et', icon: AlarmClock, suggestedColor: '#B91C1C' },
  { id: 'timer', label: 'Geri Sayım', icon: TimerReset, suggestedColor: '#C2410C' },
  { id: 'bell', label: 'Duyuru', icon: Bell, suggestedColor: '#9333EA' },
  { id: 'sparkles', label: 'Bugüne Özel', icon: Sparkles, suggestedColor: '#0F766E' },
  { id: 'star', label: 'Öne Çıkan', icon: Star, suggestedColor: '#0EA5E9' },
  { id: 'trending', label: 'Yükselen', icon: TrendingUp, suggestedColor: '#2563EB' },
  { id: 'gift', label: 'Hediye / Kampanya', icon: Gift, suggestedColor: '#DB2777' },
];

const ICON_BY_ID = new Map(PRODUCT_CARD_MESSAGE_ICONS.map((option) => [option.id, option]));

export const getProductCardMessageIcon = (iconId?: string): LucideIcon | null => {
  if (!iconId) return null;
  return ICON_BY_ID.get(iconId)?.icon || null;
};

export const getProductCardMessageIconOption = (iconId?: string) =>
  iconId ? ICON_BY_ID.get(iconId) || null : null;

export interface ProductCardMessageColorPreset {
  id: string;
  label: string;
  value: string;
}

export const PRODUCT_CARD_MESSAGE_COLOR_PRESETS: ProductCardMessageColorPreset[] = [
  { id: 'critical', label: 'Kritik', value: '#B91C1C' },
  { id: 'urgent', label: 'Aciliyet', value: '#DC2626' },
  { id: 'hot', label: 'Sıcak', value: '#EA580C' },
  { id: 'warm', label: 'Uyarı', value: '#D97706' },
  { id: 'amber', label: 'Amber', value: '#CA8A04' },
  { id: 'fresh', label: 'Taze', value: '#0F766E' },
  { id: 'info', label: 'Bilgi', value: '#0EA5E9' },
  { id: 'royal', label: 'Premium', value: '#2563EB' },
  { id: 'plum', label: 'Özel', value: '#9333EA' },
  { id: 'rose', label: 'Kampanya', value: '#DB2777' },
];

export const DEFAULT_PRODUCT_CARD_MESSAGES: ProductCardMessage[] = [
  {
    id: 'default-discount-ending',
    text: 'İndirim Süresi Bitiyor',
    enabled: true,
    textColor: '#DC2626',
    icon: 'clock',
  },
  {
    id: 'default-last-hours',
    text: 'Son Saatler!',
    enabled: true,
    textColor: '#D97706',
    icon: 'hourglass',
  },
  {
    id: 'default-best-seller-deal',
    text: 'Çok Satan Fırsat',
    enabled: true,
    textColor: '#EA580C',
    icon: 'flame',
  },
  {
    id: 'default-flash-deal',
    text: 'Flaş Fırsat',
    enabled: true,
    textColor: '#CA8A04',
    icon: 'zap',
  },
  {
    id: 'default-before-deal-ends',
    text: 'Fırsat Bitmeden Al',
    enabled: true,
    textColor: '#B91C1C',
    icon: 'alarm',
  },
  {
    id: 'default-today-only',
    text: 'Bugüne Özel',
    enabled: true,
    textColor: '#0F766E',
    icon: 'sparkles',
  },
  {
    id: 'default-trending-week',
    text: 'Bu Hafta Trend',
    enabled: true,
    textColor: '#2563EB',
    icon: 'trending',
  },
  {
    id: 'default-limited-production',
    text: 'Sınırlı Üretim',
    enabled: true,
    textColor: '#7C3AED',
    icon: 'star',
  },
  {
    id: 'default-handcrafted',
    text: 'El İşçiliği',
    enabled: true,
    textColor: '#B45309',
    icon: 'gift',
  },
  {
    id: 'default-few-left',
    text: 'Az Kaldı, Hemen Al',
    enabled: true,
    textColor: '#E11D48',
    icon: 'alarm',
  },
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const asOptionalString = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

const asOptionalBoolean = (value: unknown) =>
  typeof value === 'boolean' ? value : undefined;

const sanitizeIconId = (iconId: unknown): string | undefined => {
  const value = asOptionalString(iconId)?.trim();
  if (!value) return undefined;
  return ICON_BY_ID.has(value) ? value : undefined;
};

export const createProductCardMessageId = () =>
  `card-message-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const createProductCardMessage = (
  overrides: Partial<ProductCardMessage> = {},
): ProductCardMessage => ({
  id: overrides.id || createProductCardMessageId(),
  text: overrides.text || 'İndirim süresi azalıyor',
  enabled: overrides.enabled ?? true,
  textColor: overrides.textColor || '#DC2626',
  icon: sanitizeIconId(overrides.icon) || 'clock',
});

export const normalizeProductCardMessages = (messages: unknown = []): ProductCardMessage[] => {
  const seen = new Set<string>();

  return (Array.isArray(messages) ? messages : [])
    .filter(isRecord)
    .map((message) => createProductCardMessage({
      id: asOptionalString(message.id) || createProductCardMessageId(),
      text: asOptionalString(message.text)?.trim() || '',
      enabled: asOptionalBoolean(message.enabled),
      textColor: asOptionalString(message.textColor),
      icon: sanitizeIconId(message.icon),
    }))
    .filter((message) => {
      if (!message.text || seen.has(message.id)) return false;
      seen.add(message.id);
      return true;
    })
    .slice(0, MAX_PRODUCT_CARD_MESSAGES);
};

export const getDefaultProductCardMessages = () =>
  DEFAULT_PRODUCT_CARD_MESSAGES.map((message) => ({ ...message }));

export const withDefaultProductCardMessages = (messages: unknown = []) => {
  const normalizedMessages = normalizeProductCardMessages(messages);
  const existingKeys = new Set(normalizedMessages.map((message) => message.id));
  const missingDefaults = getDefaultProductCardMessages()
    .filter((message) => !existingKeys.has(message.id));

  return normalizeProductCardMessages([
    ...normalizedMessages,
    ...missingDefaults,
  ]);
};

const DEFAULT_MESSAGES_BY_ID = new Map(
  DEFAULT_PRODUCT_CARD_MESSAGES.map((message) => [message.id, message]),
);

export const resolveProductCardMessage = (message: ProductCardMessage): ProductCardMessage => {
  const canonical = DEFAULT_MESSAGES_BY_ID.get(message.id);
  return canonical ? { ...canonical, enabled: message.enabled ?? canonical.enabled } : message;
};

export const getVisibleProductCardMessages = (messages?: ProductCardMessage[]) =>
  normalizeProductCardMessages(messages)
    .filter((message) => message.enabled !== false)
    .map(resolveProductCardMessage);

export const getProductCardMessageKey = (message: ProductCardMessage) => message.id;

export const getProductCardMessageStyle = (message: ProductCardMessage): CSSProperties => {
  const color = message.textColor || '#DC2626';

  return {
    color,
    fontWeight: 800,
    letterSpacing: '0.01em',
    textShadow: `0 0 14px ${color}26`,
  };
};
