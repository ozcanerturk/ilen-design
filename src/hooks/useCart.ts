import React from 'react';
import type { CartItem, Product } from '../types';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';

const readInitialCart = (): CartItem[] => {
  try {
    const saved = localStorage.getItem('cart');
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
  } catch (error) {
    console.error('Cart parse error', error);
    return [];
  }
};

export const useCart = () => {
  const [cart, setCart] = React.useState<CartItem[]>(readInitialCart);
  const [isCartOpen, setIsCartOpen] = React.useState(false);

  const addToCart = React.useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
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
    writeJsonLocalStorageIfChanged('cart', cart);
  }, [cart]);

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
    const phoneNumber = import.meta.env.VITE_WHATSAPP_NUMBER as string;
    let message = "Merhaba! ilen Design mağazanızdan sipariş vermek istiyorum:\n\n";

    cart.forEach((item) => {
      message += `- ${item.quantity}x ${item.name} (${(item.price * item.quantity).toLocaleString('tr-TR')} TL)\n`;
    });

    if (totalSavings > 0) {
      message += `\nToplam Kazancım: ${totalSavings.toLocaleString('tr-TR')} TL`;
    }

    message += `\nAra Toplam: ${totalPrice.toLocaleString('tr-TR')} TL\n\nSiparişim için teslimat ve ödeme detayları hakkında görüşebilir miyiz?`;

    window.open(
      `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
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
