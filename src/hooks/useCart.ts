import React from 'react';
import type { CartItem, Product } from '../types';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { openWhatsAppMessage, showWhatsAppUnavailableMessage } from '../utils/whatsapp';

const CART_STORAGE_KEY = 'cart';

const parseCartValue = (saved: string | null): CartItem[] => {
  if (!saved) return [];

  const parsed = JSON.parse(saved);
  if (!Array.isArray(parsed)) return [];

  return parsed.filter((item): item is CartItem =>
    item !== null &&
    typeof item === 'object' &&
    typeof item.id === 'string' && item.id.length > 0 &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' && item.price >= 0 &&
    typeof item.quantity === 'number' && item.quantity > 0 &&
    typeof item.imageUrl === 'string'
  );
};

const readInitialCart = (): CartItem[] => {
  try {
    return parseCartValue(localStorage.getItem(CART_STORAGE_KEY));
  } catch (error) {
    console.error('Cart parse error', error);
    return [];
  }
};

export const useCart = () => {
  const [cart, setCart] = React.useState<CartItem[]>(readInitialCart);
  const [isCartOpen, setIsCartOpen] = React.useState(false);

  const addToCart = React.useCallback((product: Product, quantity = 1) => {
    const quantityToAdd = Number.isFinite(quantity) ? Math.max(1, Math.floor(quantity)) : 1;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + quantityToAdd } : item
        );
      }
      return [...prev, { ...product, quantity: quantityToAdd }];
    });
    setIsCartOpen(true);
  }, []);

  const updateQuantity = React.useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item)
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromCart = React.useCallback((id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  }, []);

  React.useEffect(() => {
    writeJsonLocalStorageIfChanged(CART_STORAGE_KEY, cart);
  }, [cart]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== CART_STORAGE_KEY) return;

      try {
        setCart(parseCartValue(event.newValue));
      } catch (error) {
        console.error('Cart storage sync error', error);
        setCart([]);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const totalItems = React.useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );
  const totalPrice = React.useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart]
  );
  const totalSavings = React.useMemo(
    () => cart.reduce((sum, item) => {
      if (item.oldPrice && item.oldPrice > item.price) {
        return sum + (item.oldPrice - item.price) * item.quantity;
      }
      return sum;
    }, 0),
    [cart]
  );

  const handleCheckout = React.useCallback(() => {
    let message = "Merhaba! ilen Design mağazanızdan sipariş vermek istiyorum:\n\n";

    cart.forEach((item) => {
      message += `- ${item.quantity}x ${item.name} (${(item.price * item.quantity).toLocaleString('tr-TR')} TL)\n`;
    });

    if (totalSavings > 0) {
      message += `\nToplam Kazancım: ${totalSavings.toLocaleString('tr-TR')} TL`;
    }

    message += `\nAra Toplam: ${totalPrice.toLocaleString('tr-TR')} TL\n\nSiparişim için teslimat ve ödeme detayları hakkında görüşebilir miyiz?`;

    if (!openWhatsAppMessage(message)) {
      showWhatsAppUnavailableMessage();
    }
  }, [cart, totalPrice, totalSavings]);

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
  };
};
