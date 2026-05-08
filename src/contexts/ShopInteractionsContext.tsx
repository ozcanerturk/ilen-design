import React from 'react';
import type { AddToCart } from '../types';

type ShopInteractionsContextValue = {
  addToCart: AddToCart;
  favorites: string[];
  toggleFavorite: (id: string) => void;
};

const ShopInteractionsContext = React.createContext<ShopInteractionsContextValue | null>(null);

export const ShopInteractionsProvider = ({
  value,
  children,
}: {
  value: ShopInteractionsContextValue;
  children: React.ReactNode;
}) => (
  <ShopInteractionsContext.Provider value={value}>
    {children}
  </ShopInteractionsContext.Provider>
);

export const useShopInteractions = () => {
  const context = React.useContext(ShopInteractionsContext);
  if (!context) {
    throw new Error('useShopInteractions must be used within ShopInteractionsProvider');
  }
  return context;
};

