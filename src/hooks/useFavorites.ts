import React from 'react';
import { readLocalStorage, writeJsonLocalStorageIfChanged } from '../utils/localStorage';
import { subscribeToLocalStorageKey } from '../utils/storageEvents';

const FAVORITES_STORAGE_KEY = 'favorites';

const parseFavoritesValue = (saved: string | null): Set<string> => {
  if (!saved) return new Set();

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    return new Set();
  }

  return new Set(
    Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string' && id.trim() !== '')
      : []
  );
};

const readInitialFavorites = () => {
  return parseFavoritesValue(readLocalStorage(FAVORITES_STORAGE_KEY));
};

export const __favoritesTestUtils = {
  parseFavoritesValue,
};

export const useFavorites = () => {
  // KRITIK (hydration): ilk render SUNUCU ile birebir ayni olmali. Sunucuda
  // localStorage yok -> bos favoriler; initializer'da localStorage okursak
  // client ilk render'i dolu favorilerle olusur -> mismatch -> React #418.
  // Ilk deger HER ZAMAN bos; gercek favoriler hydration SONRASI yuklenir.
  // `hasHydrated` persist effect'inin gercek favoriler yuklenmeden bos []
  // yazip kullaniciyi silmesini engeller.
  const [favorites, setFavorites] = React.useState<Set<string>>(() => new Set());
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const toastTimeoutRef = React.useRef<number | null>(null);
  const persistTimeoutRef = React.useRef<number | null>(null);
  const hasHydratedRef = React.useRef(false);

  React.useEffect(() => {
    const stored = readInitialFavorites();
    if (stored.size > 0) setFavorites(stored);
    hasHydratedRef.current = true;
  }, []);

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
      const next = new Set(prev);
      const isRemoving = next.has(id);
      if (isRemoving) {
        next.delete(id);
        showFavoriteToast('Ürün favorilerden çıkarıldı');
      } else {
        next.add(id);
        showFavoriteToast('Ürün favorilere eklendi');
      }
      return next;
    });
  }, [showFavoriteToast]);

  React.useEffect(() => {
    // Hydration tamamlanmadan yazma: ilk render'in bos favorileri
    // localStorage'daki gercek favorileri ezmesin.
    if (!hasHydratedRef.current) return;

    if (persistTimeoutRef.current !== null) {
      window.clearTimeout(persistTimeoutRef.current);
    }

    persistTimeoutRef.current = window.setTimeout(() => {
      writeJsonLocalStorageIfChanged(FAVORITES_STORAGE_KEY, Array.from(favorites));
      persistTimeoutRef.current = null;
    }, 300);

    return () => {
      if (persistTimeoutRef.current !== null) {
        window.clearTimeout(persistTimeoutRef.current);
        persistTimeoutRef.current = null;
      }
    };
  }, [favorites]);

  React.useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.storageArea !== localStorage || event.key !== FAVORITES_STORAGE_KEY) return;

      setFavorites(parseFavoritesValue(event.newValue));
    };

    return subscribeToLocalStorageKey(FAVORITES_STORAGE_KEY, handleStorage);
  }, []);

  React.useEffect(() => () => {
    if (toastTimeoutRef.current !== null) {
      window.clearTimeout(toastTimeoutRef.current);
    }
    if (persistTimeoutRef.current !== null) {
      window.clearTimeout(persistTimeoutRef.current);
    }
  }, []);

  return {
    favorites,
    toastMessage,
    toggleFavorite,
  };
};
