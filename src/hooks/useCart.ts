import React from 'react';
import type { CartItem, Product } from '../types';
import { readLocalStorage, writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { subscribeToLocalStorageKey } from '../utils/storageEvents';
import { openWhatsAppMessage, showWhatsAppUnavailableMessage, trimWhatsAppMessageToHrefLimit } from '../utils/whatsapp';

const CART_STORAGE_KEY = 'cart';
const MAX_CART_ITEM_QUANTITY = 99;
const MAX_CART_ITEMS = 100;
const MAX_CART_TEXT_LENGTH = 500;
const MAX_CART_URL_LENGTH = 2048;

const clampCartQuantity = (quantity: number) =>
  Math.min(MAX_CART_ITEM_QUANTITY, Math.max(1, Math.floor(quantity)));

const sanitizeCartString = (value: unknown, maxLength = MAX_CART_TEXT_LENGTH) =>
  typeof value === 'string' ? value.trim().slice(0, maxLength) : '';

const isValidCartNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

const sanitizeCartItem = (value: unknown): CartItem | null => {
  if (value === null || typeof value !== 'object') return null;

  const record = value as Record<string, unknown>;
  const id = sanitizeCartString(record.id, 120);
  const name = sanitizeCartString(record.name, 180);
  const imageUrl = sanitizeCartString(record.imageUrl, MAX_CART_URL_LENGTH);

  if (!id || !name || !imageUrl || !isValidCartNumber(record.price) || !isValidCartNumber(record.quantity)) {
    return null;
  }

  const oldPrice = isValidCartNumber(record.oldPrice) ? record.oldPrice : undefined;

  return {
    id,
    name,
    description: sanitizeCartString(record.description, 1000),
    price: record.price,
    oldPrice,
    discount: sanitizeCartString(record.discount, 32) || undefined,
    imageUrl,
    category: sanitizeCartString(record.category, 120),
    categoryId: sanitizeCartString(record.categoryId, 120) || undefined,
    categoryName: sanitizeCartString(record.categoryName, 120) || undefined,
    seoSlug: sanitizeCartString(record.seoSlug, 160) || undefined,
    quantity: clampCartQuantity(record.quantity),
  };
};

const parseCartValue = (saved: string | null): CartItem[] => {
  if (!saved) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  return parsed
    .slice(0, MAX_CART_ITEMS)
    .map(sanitizeCartItem)
    .filter((item): item is CartItem => item !== null);
};

const readInitialCart = (): CartItem[] => {
  return parseCartValue(readLocalStorage(CART_STORAGE_KEY));
};

export const __cartTestUtils = {
  clampCartQuantity,
  sanitizeCartItem,
  parseCartValue,
  MAX_CART_ITEMS,
};

export const useCart = () => {
  // KRITIK (hydration): ilk render SUNUCU ile birebir ayni olmali. Sunucuda
  // localStorage yok -> bos sepet; initializer'da localStorage okursak client
  // ilk render'i dolu sepetle olusur -> server(0) != client(N) -> React #418.
  // Bu yuzden ilk deger HER ZAMAN bos; gercek sepet hydration SONRASI asagidaki
  // useEffect ile yuklenir. `hasHydrated` persist effect'inin, gercek sepet
  // yuklenmeden ONCE localStorage'a bos [] yazip kullaniciyi silmesini engeller.
  const [cart, setCart] = React.useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = React.useState(false);
  const [cartToastMessage, setCartToastMessage] = React.useState<string | null>(null);
  const toastTimeoutRef = React.useRef<number | null>(null);
  const hasHydratedRef = React.useRef(false);

  React.useEffect(() => {
    const stored = readInitialCart();
    if (stored.length > 0) setCart(stored);
    hasHydratedRef.current = true;
  }, []);

  const showCartToast = React.useCallback((message: string) => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    setCartToastMessage(message);
    toastTimeoutRef.current = window.setTimeout(() => {
      setCartToastMessage(null);
      toastTimeoutRef.current = null;
    }, 3000);
  }, []);

  React.useEffect(() => () => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
  }, []);

  const addToCart = React.useCallback((product: Product, quantity = 1) => {
    if (!Number.isFinite(quantity) || quantity <= 0) return;

    const quantityToAdd = clampCartQuantity(quantity);
    let didReachLimit = false;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: clampCartQuantity(item.quantity + quantityToAdd) }
            : item
        );
      }
      if (prev.length >= MAX_CART_ITEMS) {
        didReachLimit = true;
        return prev;
      }
      return [...prev, { ...product, quantity: quantityToAdd }];
    });

    const isDesktopViewport = typeof window !== 'undefined'
      && typeof window.matchMedia === 'function'
      && window.matchMedia('(min-width: 768px)').matches;

    if (isDesktopViewport) {
      setIsCartOpen(true);
    } else if (!didReachLimit) {
      showCartToast(`${product.name} sepete eklendi`);
    }
  }, [showCartToast]);

  const updateQuantity = React.useCallback((id: string, delta: number) => {
    if (!Number.isFinite(delta)) return;

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQuantity = item.quantity + delta;
          return { ...item, quantity: nextQuantity > 0 ? clampCartQuantity(nextQuantity) : 0 };
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = React.useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  React.useEffect(() => {
    // Hydration tamamlanmadan yazma: aksi halde ilk render'in bos [] sepeti,
    // localStorage'daki gercek sepeti ezip kullanicinin urunlerini siler.
    if (!hasHydratedRef.current) return;

    const timer = setTimeout(() => {
      try {
        writeJsonLocalStorageIfChanged(CART_STORAGE_KEY, cart);
      } catch (error) {
        if (error instanceof Error && error.name === 'QuotaExceededError') {
          showCartToast("Depolama alanı dolu, sepet kaydedilemedi");
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [cart, showCartToast]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== CART_STORAGE_KEY) return;
      // Merge logic: just taking the latest for now, but a true merge might involve combining items.
      // We will parse the new value and just set it to avoid race condition of empty carts overriding.
      const newCart = parseCartValue(event.newValue);
      setCart((prev) => {
        // If the new cart has items, use it. A more complex merge could be implemented.
        if (newCart.length > 0 || prev.length === 0) return newCart;
        return prev;
      });
    };

    return subscribeToLocalStorageKey(CART_STORAGE_KEY, handleStorage);
  }, []);

  const cartTotals = React.useMemo(() => {
    let totalItems = 0;
    let totalPrice = 0;
    let totalSavings = 0;

    cart.forEach((item) => {
      totalItems += item.quantity;
      totalPrice += item.price * item.quantity;
      if (item.oldPrice && item.oldPrice > item.price) {
        totalSavings += (item.oldPrice - item.price) * item.quantity;
      }
    });

    return { totalItems, totalPrice, totalSavings };
  }, [cart]);

  const { totalItems, totalPrice, totalSavings } = cartTotals;

  const handleCheckout = React.useCallback(() => {
    let message = "Merhaba! İlen Design mağazanızdan sipariş vermek istiyorum:\n\n";

    cart.forEach((item) => {
      message += `- ${item.quantity}x ${item.name} (${(item.price * item.quantity).toLocaleString('tr-TR')} TL)\n`;
    });

    message += `\nAra Toplam: ${totalPrice.toLocaleString('tr-TR')} TL\n\nKargo ücreti hakkında da bilgi almak isterim. Teslimat ve ödeme detayları için görüşebilir miyiz?`;

    const trimmedMessage = trimWhatsAppMessageToHrefLimit(message);

    if (!openWhatsAppMessage(trimmedMessage)) {
      showWhatsAppUnavailableMessage();
    }
  }, [cart, totalPrice]);

  return {
    cart,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
    totalSavings,
    handleCheckout,
    cartToastMessage,
  };
};
