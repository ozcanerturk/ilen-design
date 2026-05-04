import React from 'react';
import type { Product } from '../types';

const SEARCH_DEBOUNCE_MS = 180;
const DEFAULT_SEARCH_PLACEHOLDERS = ['Saksı', 'Ahşap', 'Çit'];

export const useHeaderSearch = (navCategories: string[]) => {
  const [searchProducts, setSearchProducts] = React.useState<Product[]>([]);
  const [isSearchLoading, setIsSearchLoading] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const searchPanelRef = React.useRef<HTMLDivElement | null>(null);
  const [placeholderIndex, setPlaceholderIndex] = React.useState(0);
  const [placeholderText, setPlaceholderText] = React.useState('');
  const [isDeleting, setIsDeleting] = React.useState(false);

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

  const searchPlaceholders = React.useMemo(
    () => navCategories.length > 0 ? navCategories : DEFAULT_SEARCH_PLACEHOLDERS,
    [navCategories]
  );

  React.useEffect(() => {
    if (!isSearchOpen) {
      setPlaceholderText('');
      setPlaceholderIndex(0);
      setIsDeleting(false);
      return;
    }

    const currentWord = searchPlaceholders[placeholderIndex % searchPlaceholders.length];
    let timeout: number;

    if (isDeleting) {
      timeout = window.setTimeout(() => {
        setPlaceholderText(currentWord.substring(0, placeholderText.length - 1));
        if (placeholderText.length <= 1) {
          setIsDeleting(false);
          setPlaceholderIndex((prev) => prev + 1);
        }
      }, 50);
    } else if (placeholderText === currentWord) {
      timeout = window.setTimeout(() => {
        setIsDeleting(true);
      }, 1500);
    } else {
      timeout = window.setTimeout(() => {
        setPlaceholderText(currentWord.substring(0, placeholderText.length + 1));
      }, 100);
    }

    return () => window.clearTimeout(timeout);
  }, [isSearchOpen, placeholderText, isDeleting, placeholderIndex, searchPlaceholders]);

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
