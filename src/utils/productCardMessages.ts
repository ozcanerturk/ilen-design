import type { CSSProperties } from 'react';
import type { ProductCardMessage } from '../types';

export const MAX_PRODUCT_CARD_MESSAGES = 10;

export const DEFAULT_PRODUCT_CARD_MESSAGES: ProductCardMessage[] = [
  {
    id: 'default-discount-ending',
    text: '⏰ İndirim Süresi Bitiyor',
    enabled: true,
    textColor: '#DC2626',
  },
  {
    id: 'default-last-hours',
    text: '⌛ Son Saatler!',
    enabled: true,
    textColor: '#D97706',
  },
  {
    id: 'default-best-seller-deal',
    text: '🔥 Çok Satan Fırsat',
    enabled: true,
    textColor: '#EA580C',
  },
  {
    id: 'default-flash-deal',
    text: '⚡ Flaş Fırsat',
    enabled: true,
    textColor: '#CA8A04',
  },
  {
    id: 'default-before-deal-ends',
    text: '⏰ Fırsat Bitmeden Al',
    enabled: true,
    textColor: '#B91C1C',
  },
  {
    id: 'default-today-only',
    text: '✦ Bugüne Özel',
    enabled: true,
    textColor: '#0F766E',
  },
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const asOptionalString = (value: unknown) =>
  typeof value === 'string' ? value : undefined;

const asOptionalBoolean = (value: unknown) =>
  typeof value === 'boolean' ? value : undefined;

export const createProductCardMessageId = () =>
  `card-message-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export const createProductCardMessage = (
  overrides: Partial<ProductCardMessage> = {},
): ProductCardMessage => ({
  id: overrides.id || createProductCardMessageId(),
  text: overrides.text || 'İndirim süresi azalıyor',
  enabled: overrides.enabled ?? true,
  textColor: overrides.textColor || '#DC2626',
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

export const getVisibleProductCardMessages = (messages?: ProductCardMessage[]) =>
  normalizeProductCardMessages(messages).filter((message) => message.enabled !== false);

export const getProductCardMessageKey = (message: ProductCardMessage) => message.id;

export const getProductCardMessageStyle = (message: ProductCardMessage): CSSProperties => {
  const color = message.textColor || '#DC2626';

  return {
    color,
    fontWeight: 800,
    letterSpacing: '0.01em',
    textShadow: `0 0 12px ${color}33`,
  };
};
