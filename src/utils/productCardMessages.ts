import type { CSSProperties } from 'react';
import {
  AlarmClock,
  Award,
  BadgeCheck,
  Bell,
  Clock,
  Crown,
  Flame,
  Gem,
  Gift,
  Heart,
  Hourglass,
  Leaf,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  TimerReset,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from '../components/ui/InlineIcons';
import type { ProductCardMessage } from '../types';

// Bir urune/kutuphaneye normalize edilirken tutulacak azami kart mesaji sayisi.
// DEFAULT_PRODUCT_CARD_MESSAGES'tan BUYUK olmali; aksi halde varsayilan
// kutuphanenin son mesajlari .slice ile kirpilir ve Rozet sekmesindeki secici
// listede HIC gorunmez (orn. "Özel Ölçüye Üretim", "Dilediğiniz Renkte"). Bu
// deger firebase-functions/exportHomepageSnapshot.js ile AYNI tutulmali.
export const MAX_PRODUCT_CARD_MESSAGES = 30;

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
  { id: 'crown', label: 'Premium / Lüks', icon: Crown, suggestedColor: '#A16207' },
  { id: 'gem', label: 'Değerli / Mücevher', icon: Gem, suggestedColor: '#0D9488' },
  { id: 'ruler', label: 'Özel Ölçü / Ölçüye Göre', icon: Ruler, suggestedColor: '#8A5A2B' },
  { id: 'award', label: 'Ödüllü / Kalite', icon: Award, suggestedColor: '#B45309' },
  { id: 'badge-check', label: 'Sertifikalı / Onaylı', icon: BadgeCheck, suggestedColor: '#15803D' },
  { id: 'shield-check', label: 'Garantili', icon: ShieldCheck, suggestedColor: '#047857' },
  { id: 'leaf', label: 'Doğal / Organik', icon: Leaf, suggestedColor: '#16A34A' },
  { id: 'heart', label: 'Müşteri Favorisi', icon: Heart, suggestedColor: '#E11D48' },
  { id: 'users', label: 'Topluluk / Popüler', icon: Users, suggestedColor: '#7C3AED' },
];

const ICON_BY_ID = new Map(PRODUCT_CARD_MESSAGE_ICONS.map((option) => [option.id, option]));
const ICON_ORDER_BY_ID = new Map(PRODUCT_CARD_MESSAGE_ICONS.map((option, index) => [option.id, index]));

export const getProductCardMessageIcon = (iconId?: string): LucideIcon | null => {
  if (!iconId) return null;
  return ICON_BY_ID.get(iconId)?.icon || null;
};

export const getProductCardMessageIconOption = (iconId?: string) =>
  iconId ? ICON_BY_ID.get(iconId) || null : null;

export const orderProductCardMessagesByIconSequence = (messages: ProductCardMessage[]) =>
  messages
    .map((message, index) => ({ message, index }))
    .sort((a, b) => {
      const aOrder = a.message.icon ? ICON_ORDER_BY_ID.get(a.message.icon) : undefined;
      const bOrder = b.message.icon ? ICON_ORDER_BY_ID.get(b.message.icon) : undefined;
      const orderDiff = (aOrder ?? Number.MAX_SAFE_INTEGER) - (bOrder ?? Number.MAX_SAFE_INTEGER);

      return orderDiff || a.index - b.index;
    })
    .map(({ message }) => message);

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
  { id: 'gold', label: 'Altın / Lüks', value: '#A16207' },
  { id: 'bronze', label: 'Bronz', value: '#B45309' },
  { id: 'emerald', label: 'Zümrüt', value: '#047857' },
  { id: 'natural', label: 'Doğal', value: '#16A34A' },
  { id: 'jade', label: 'Yeşim', value: '#0D9488' },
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
    icon: 'alarm',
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
  {
    id: 'default-premium-collection',
    text: 'Premium Koleksiyon',
    enabled: true,
    textColor: '#A16207',
    icon: 'crown',
  },
  {
    id: 'default-atelier-made',
    text: 'Atölye Üretimi',
    enabled: true,
    textColor: '#B45309',
    icon: 'award',
  },
  {
    id: 'default-carefully-designed',
    text: 'Özenle Tasarlandı',
    enabled: true,
    textColor: '#0D9488',
    icon: 'gem',
  },
  {
    id: 'default-certified-production',
    text: 'Sertifikalı Üretim',
    enabled: true,
    textColor: '#15803D',
    icon: 'badge-check',
  },
  {
    id: 'default-quality-guaranteed',
    text: 'Kalite Garantili',
    enabled: true,
    textColor: '#047857',
    icon: 'shield-check',
  },
  {
    id: 'default-natural-material',
    text: 'Doğal Malzeme',
    enabled: true,
    textColor: '#16A34A',
    icon: 'leaf',
  },
  {
    id: 'default-customer-favorite',
    text: 'Müşteri Favorisi',
    enabled: true,
    textColor: '#E11D48',
    icon: 'heart',
  },
  {
    id: 'default-editors-choice',
    text: 'Editörün Seçimi',
    enabled: true,
    textColor: '#2563EB',
    icon: 'star',
  },
  {
    id: 'default-highly-rated',
    text: 'Çok Beğenildi',
    enabled: true,
    textColor: '#7C3AED',
    icon: 'users',
  },
  {
    id: 'default-luxury-touch',
    text: 'Lüks Dokunuş',
    enabled: true,
    textColor: '#854D0E',
    icon: 'sparkles',
  },
  {
    id: 'default-custom-size',
    text: 'Özel Ölçüye Üretim',
    enabled: true,
    // Kullanici istegi: bu mesaj yazisi kahverengi olsun (mavi yerine). #8A5A2B
    // projede zaten kullanilan sicak kahverengi (Yeni Gelenler vurgusu ile ayni).
    textColor: '#8A5A2B',
    icon: 'ruler',
  },
  {
    id: 'default-custom-color',
    text: 'Dilediğiniz Renkte',
    enabled: true,
    textColor: '#16A34A',
    icon: 'leaf',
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

const PRODUCT_CARD_MESSAGE_COMPARE_FIELDS = [
  'id',
  'text',
  'enabled',
  'bgColor',
  'textColor',
  'borderColor',
  'icon',
] as const satisfies readonly (keyof ProductCardMessage)[];

export const areProductCardMessagesEqual = (
  current: ProductCardMessage[] | undefined,
  next: ProductCardMessage[] | undefined,
) => {
  if (current === next) return true;

  const currentMessages = normalizeProductCardMessages(current);
  const nextMessages = normalizeProductCardMessages(next);
  if (currentMessages.length !== nextMessages.length) return false;

  return currentMessages.every((message, index) => {
    const nextMessage = nextMessages[index];
    return !!nextMessage && PRODUCT_CARD_MESSAGE_COMPARE_FIELDS.every((field) =>
      Object.is(message[field], nextMessage[field])
    );
  });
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

const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const sanitized = hex.replace('#', '').trim();
  if (sanitized.length !== 3 && sanitized.length !== 6) return null;

  const fullHex = sanitized.length === 3
    ? sanitized.split('').map((char) => char + char).join('')
    : sanitized;

  const intVal = Number.parseInt(fullHex, 16);
  if (Number.isNaN(intVal)) return null;

  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255,
  };
};

const toRgba = (hex: string, alpha: number): string => {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
};

export const getProductCardMessageStyle = (message: ProductCardMessage): CSSProperties => {
  const color = message.textColor || '#DC2626';

  return {
    ['--pcm-color' as string]: color,
    ['--pcm-tint' as string]: toRgba(color, 0.08),
    ['--pcm-tint-strong' as string]: toRgba(color, 0.14),
    ['--pcm-border' as string]: toRgba(color, 0.22),
    ['--pcm-shadow' as string]: toRgba(color, 0.18),
    ['--pcm-glow' as string]: toRgba(color, 0.32),
    color,
  } as CSSProperties;
};
