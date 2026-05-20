import React from 'react';
import type { Product } from '../types';

const SEARCH_DEBOUNCE_MS = 300;
const TYPEWRITER_PLACEHOLDERS = ['Ahşap Saksı', 'Ahşap Pervazlı Saksı', 'Bahçe Çiti', 'Deck Döşemesi'];
const TYPEWRITER_TYPE_MS = 140;
const TYPEWRITER_DELETE_MS = 80;
const TYPEWRITER_HOLD_MS = 1400;
const TYPEWRITER_RESTART_MS = 280;
const HEADER_SEARCH_ROOT_SELECTOR = '[data-header-search-root="true"]';

export const useHeaderSearch = (_navCategories: string[]) => {
  const [searchProducts, setSearchProducts] = React.useState<Product[]>([]);
  const [isSearchLoading, setIsSearchLoading] = React.useState(false);
  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const searchPanelRef = React.useRef<HTMLDivElement | null>(null);
  const searchPlaceholders = TYPEWRITER_PLACEHOLDERS;
  const placeholderText = ''; // Handled by CSS

  React.useEffect(() => {
    const term = searchQuery.trim();
    if (!isSearchOpen || term.length === 0) {
      setSearchProducts([]);
      setIsSearchLoading(false);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();
    setIsSearchLoading(true);

    const timeout = window.setTimeout(() => {
      import('../services/productQueries')
        .then(({ fetchActiveProductSearchResults }) => fetchActiveProductSearchResults(term, 6))
        .then((items) => {
          if (isMounted && !controller.signal.aborted) {
            setSearchProducts(items);
          }
        })
        .catch((err) => {
          if (!isMounted || controller.signal.aborted) return;
          console.error('Arama urunleri cekilirken hata:', err);
          setSearchProducts([]);
        })
        .finally(() => {
          if (isMounted && !controller.signal.aborted) {
            setIsSearchLoading(false);
          }
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      isMounted = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [isSearchOpen, searchQuery]);

  React.useEffect(() => {
    if (!isSearchOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      const targetElement = target instanceof Element ? target : target instanceof Node ? target.parentElement : null;

      if (!targetElement?.closest(HEADER_SEARCH_ROOT_SELECTOR)) {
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
