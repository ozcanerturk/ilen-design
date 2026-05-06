import React from 'react';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';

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
  try {
    return parseFavoritesValue(localStorage.getItem(FAVORITES_STORAGE_KEY));
  } catch (error) {
    console.error('Favorites parse error', error);
    return [];
  }
};

export const useFavorites = () => {
  const [favorites, setFavorites] = React.useState<string[]>(readInitialFavorites);
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const toastTimeoutRef = React.useRef<number | null>(null);

  const showFavoriteToast = React.useCallback(() => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }

    setToastMessage('Ürün favorilere eklendi');
    toastTimeoutRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimeoutRef.current = null;
    }, 3000);
  }, []);

  const toggleFavorite = React.useCallback((id: string) => {
    if (!id) return;
    setFavorites((prev) => {
      const isRemoving = prev.includes(id);
      if (!isRemoving) {
        showFavoriteToast();
      }
      return isRemoving ? prev.filter((favoriteId) => favoriteId !== id) : [...prev, id];
    });
  }, [showFavoriteToast]);

  React.useEffect(() => {
    writeJsonLocalStorageIfChanged(FAVORITES_STORAGE_KEY, favorites);
  }, [favorites]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== FAVORITES_STORAGE_KEY) return;

      try {
        setFavorites(parseFavoritesValue(event.newValue));
      } catch (error) {
        console.error('Favorites storage sync error', error);
        setFavorites([]);
      }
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
