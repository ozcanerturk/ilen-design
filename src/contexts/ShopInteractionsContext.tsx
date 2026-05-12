import React from 'react';
import type { AddToCart } from '../types';

type ShopInteractionsStateValue = {
  favorites: Set<string>;
};

type ShopInteractionsApiValue = {
  addToCart: AddToCart;
  toggleFavorite: (id: string) => void;
};

const ShopInteractionsStateContext = React.createContext<ShopInteractionsStateValue | null>(null);
const ShopInteractionsApiContext = React.createContext<ShopInteractionsApiValue | null>(null);

export const ShopInteractionsProvider = ({
  state,
  api,
  children,
}: {
  state: ShopInteractionsStateValue;
  api: ShopInteractionsApiValue;
  children: React.ReactNode;
}) => (
  <ShopInteractionsStateContext.Provider value={state}>
    <ShopInteractionsApiContext.Provider value={api}>
      {children}
    </ShopInteractionsApiContext.Provider>
  </ShopInteractionsStateContext.Provider>
);

export const useShopInteractionsState = () => {
  const context = React.useContext(ShopInteractionsStateContext);
  if (!context) {
    throw new Error('useShopInteractionsState must be used within ShopInteractionsProvider');
  }
  return context;
};

export const useShopInteractionsApi = () => {
  const context = React.useContext(ShopInteractionsApiContext);
  if (!context) {
    throw new Error('useShopInteractionsApi must be used within ShopInteractionsProvider');
  }
  return context;
};
