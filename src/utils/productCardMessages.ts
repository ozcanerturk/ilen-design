import type { CSSProperties } from 'react';
import type { ProductCardMessage } from '../types';

export const MAX_PRODUCT_CARD_MESSAGES = 10;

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
  enabled: overrides.enabled,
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
      bgColor: asOptionalString(message.bgColor),
      textColor: asOptionalString(message.textColor),
      borderColor: asOptionalString(message.borderColor),
    }))
    .filter((message) => {
      if (!message.text || seen.has(message.id)) return false;
      seen.add(message.id);
      return true;
    })
    .slice(0, MAX_PRODUCT_CARD_MESSAGES);
};

export const getVisibleProductCardMessages = (messages?: ProductCardMessage[]) =>
  normalizeProductCardMessages(messages).filter((message) => message.enabled !== false);

export const getProductCardMessageKey = (message: ProductCardMessage) => message.id;

export const getProductCardMessageStyle = (message: ProductCardMessage): CSSProperties => ({
  color: message.textColor || '#DC2626',
});
