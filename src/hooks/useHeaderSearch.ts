import React from 'react';
import type { Product } from '../types';

const SEARCH_DEBOUNCE_MS = 300;
const PLACEHOLDER_ROTATION_MS = 2500;
const DEFAULT_SEARCH_PLACEHOLDERS = ['Saksı', 'Ahşap', 'Çit'];

export const useHeaderSearch = (navCategories: string[]) => {
  const [searchProducts, setSearchProducts] = React.useState<Product[]>([]);
  const [isSearchLoading, setIsSearchLoading] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);
  const searchPanelRef = React.useRef<HTMLDivElement | null>(null);
  const searchPlaceholders = React.useMemo(
    () => navCategories.length > 0 ? navCategories : DEFAULT_SEARCH_PLACEHOLDERS,
    [navCategories]
  );
  const placeholderText = searchPlaceholders[placeholderIndex % searchPlaceholders.length] || '';

  React.useEffect(() => {
    setPlaceholderIndex(0);
    if (searchPlaceholders.length <= 1) return;

    const intervalId = window.setInterval(() => {
      setPlaceholderIndex((currentIndex) => (currentIndex + 1) % searchPlaceholders.length);
    }, PLACEHOLDER_ROTATION_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [searchPlaceholders]);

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
