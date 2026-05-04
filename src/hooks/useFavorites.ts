import React from 'react';
import { writeJsonLocalStorageIfChanged } from '../utils/localStorage';

const readInitialFavorites = () => {
  try {
    const saved = localStorage.getItem('favorites');
    if (!saved) return [];

    const parsed = JSON.parse(saved);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id.trim() !== '')
      : [];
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
    writeJsonLocalStorageIfChanged('favorites', favorites);
  }, [favorites]);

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
