import React from 'react';
import { readLocalStorage, writeJsonLocalStorageIfChanged } from '../utils/localStorage';

const FAVORITES_STORAGE_KEY = 'favorites';

const parseFavoritesValue = (saved: string | null): string[] => {
  if (!saved) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    return [];
  }

  return Array.isArray(parsed)
    ? parsed.filter((id): id is string => typeof id === 'string' && id.trim() !== '')
    : [];
};

const readInitialFavorites = () => {
  return parseFavoritesValue(readLocalStorage(FAVORITES_STORAGE_KEY));
};

export const __favoritesTestUtils = {
  parseFavoritesValue,
};

export const useFavorites = () => {
  const [favorites, setFavorites] = React.useState<string[]>([]);
  const [hasHydratedFavorites, setHasHydratedFavorites] = React.useState(false);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const toastTimeoutRef = React.useRef<number | null>(null);

  const showFavoriteToast = React.useCallback((message: string) => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }

    setToastMessage(message);
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 3000);
  }, []);

  const toggleFavorite = React.useCallback((id: string) => {
    if (!id) return;
    setFavorites((prev) => {
      const isRemoving = prev.includes(id);
      if (isRemoving) {
        showFavoriteToast('Ürün favorilerden çıkarıldı');
      } else {
        showFavoriteToast('Ürün favorilere eklendi');
      }
      return isRemoving ? prev.filter((favoriteId) => favoriteId !== id) : [...prev, id];
    });
  }, [showFavoriteToast]);

  React.useEffect(() => {
    setFavorites(readInitialFavorites());
    setHasHydratedFavorites(true);
  }, []);

  React.useEffect(() => {
    if (!hasHydratedFavorites) return;
    writeJsonLocalStorageIfChanged(FAVORITES_STORAGE_KEY, favorites);
  }, [favorites, hasHydratedFavorites]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== FAVORITES_STORAGE_KEY) return;

      setFavorites(parseFavoritesValue(event.newValue));
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  React.useEffect(() => () => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
  }, []);

  return {
    favorites,
    toastMessage,
    toggleFavorite,
  };
};
