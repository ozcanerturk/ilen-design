import React from 'react';
import type { Product } from '../types';

const SEARCH_DEBOUNCE_MS = 300;
const TYPEWRITER_PLACEHOLDERS = ['Bahçe Çiti', 'Ahşap Saksı', 'Dekoratif Saksı'];
const TYPEWRITER_TYPE_MS = 140;
const TYPEWRITER_DELETE_MS = 80;
const TYPEWRITER_HOLD_MS = 1400;
const TYPEWRITER_RESTART_MS = 280;

export const useHeaderSearch = (_navCategories: string[]) => {
  const [searchProducts, setSearchProducts] = React.useState<Product[]>([]);
  const [isSearchLoading, setIsSearchLoading] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);
  const [placeholderCharCount, setPlaceholderCharCount] = React.useState(0);
  const [isDeletingPlaceholder, setIsDeletingPlaceholder] = React.useState(false);
  const [isPageVisible, setIsPageVisible] = React.useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const searchPanelRef = React.useRef<HTMLDivElement | null>(null);
  const searchPlaceholders = TYPEWRITER_PLACEHOLDERS;
  const currentPlaceholder = searchPlaceholders[placeholderIndex % searchPlaceholders.length] || '';
  const placeholderText = currentPlaceholder.slice(0, placeholderCharCount);

  React.useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  React.useEffect(() => {
    if (!isPageVisible) return;

    const isFullyTyped = placeholderCharCount >= currentPlaceholder.length;
    const isFullyDeleted = placeholderCharCount <= 0;
    const timeoutDelay = isDeletingPlaceholder
      ? TYPEWRITER_DELETE_MS
      : isFullyTyped
        ? TYPEWRITER_HOLD_MS
        : isFullyDeleted
          ? TYPEWRITER_RESTART_MS
          : TYPEWRITER_TYPE_MS;

    const timeoutId = window.setTimeout(() => {
      if (isDeletingPlaceholder) {
        if (isFullyDeleted) {
          setIsDeletingPlaceholder(false);
          setPlaceholderIndex((currentIndex) => (currentIndex + 1) % searchPlaceholders.length);
          return;
        }

        setPlaceholderCharCount((currentCount) => Math.max(0, currentCount - 1));
        return;
      }

      if (isFullyTyped) {
        setIsDeletingPlaceholder(true);
        return;
      }

      setPlaceholderCharCount((currentCount) => Math.min(currentPlaceholder.length, currentCount + 1));
    }, timeoutDelay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [
    currentPlaceholder,
    isDeletingPlaceholder,
    isPageVisible,
    placeholderCharCount,
    searchPlaceholders.length,
  ]);

  React.useEffect(() => {
    const term = searchQuery.trim();
    if (!isSearchOpen || term.length === 0) {
      setSearchProducts([]);
      setIsSearchLoading(false);
      return;
    }

    let isMounted = true;
    setIsSearchLoading(true);

    const timeout = window.setTimeout(() => {
      import('../services/productQueries')
        .then(({ fetchActiveProductSearchResults }) => fetchActiveProductSearchResults(term, 6))
        .then((items) => {
          if (isMounted) setSearchProducts(items);
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error('Arama urunleri cekilirken hata:', err);
          setSearchProducts([]);
        })
        .finally(() => {
          if (isMounted) setIsSearchLoading(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      isMounted = false;
      window.clearTimeout(timeout);
    };
  }, [isSearchOpen, searchQuery]);

  React.useEffect(() => {
    if (!isSearchOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!searchPanelRef.current?.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSearchOpen]);

  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const hasSearchTerm = normalizedSearchQuery.length > 0;
  const filteredSearchProducts = React.useMemo(
    () => hasSearchTerm ? searchProducts : [],
    [hasSearchTerm, searchProducts]
  );
  const visibleSearchProducts = React.useMemo(
    () => filteredSearchProducts.slice(0, 5),
    [filteredSearchProducts]
  );
  const searchSuggestions = React.useMemo(
    () => searchPlaceholders.slice(0, 4),
    [searchPlaceholders]
  );

  const closeSearch = React.useCallback(() => {
    setIsSearchOpen(false);
    setSearchQuery('');
  }, []);

  return {
    searchPanelRef,
    isSearchOpen,
    setIsSearchOpen,
    placeholderText,
    searchQuery,
    setSearchQuery,
    closeSearch,
    hasSearchTerm,
    searchSuggestions,
    isSearchLoading,
    filteredSearchProducts,
    visibleSearchProducts,
  };
};
