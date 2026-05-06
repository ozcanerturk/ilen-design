import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../../types';
import { BrandLogo } from './BrandLogo';
import { DealButton } from './DealButton';
import { NavLinks } from './NavLinks';
import type { NavbarTheme, TopBannerMessage } from './appHeaderTypes';

type MarqueeLoopItem = {
  repeat: number;
  items: TopBannerMessage[];
  isDuplicateHalf: boolean;
};

type AppHeaderProps = {
  headerRef: React.RefObject<HTMLDivElement | null>;
  hadBannerLastSession: boolean;
  bannerLoaded: boolean;
  bannerMessages: TopBannerMessage[];
  shouldUseSingleMarqueeBanner: boolean;
  bannerIndex: number;
  singleMarqueeCycle: number;
  activeSingleMarqueeDuration: number;
  activeSingleMarqueeMessage?: TopBannerMessage;
  onSingleMarqueeEnd: () => void;
  shouldUseMarqueeBanner: boolean;
  marqueeBannerAnimationName: string;
  marqueeBannerDuration: number;
  marqueeLoopItems: MarqueeLoopItem[];
  navbarTheme: NavbarTheme;
  isScrolled: boolean;
  navCategories: string[];
  onOpenMobileMenu: () => void;
  searchPanelRef: React.RefObject<HTMLDivElement | null>;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  placeholderText: string;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  onCloseSearch: () => void;
  hasSearchTerm: boolean;
  searchSuggestions: string[];
  isSearchLoading: boolean;
  filteredSearchProducts: Product[];
  visibleSearchProducts: Product[];
  favorites: string[];
  totalItems: number;
  onOpenCart: () => void;
};

export function AppHeader({
  headerRef,
  hadBannerLastSession,
  bannerLoaded,
  bannerMessages,
  shouldUseSingleMarqueeBanner,
  bannerIndex,
  singleMarqueeCycle,
  activeSingleMarqueeDuration,
  activeSingleMarqueeMessage,
  onSingleMarqueeEnd,
  shouldUseMarqueeBanner,
  marqueeBannerAnimationName,
  marqueeBannerDuration,
  marqueeLoopItems,
  navbarTheme,
  isScrolled,
  navCategories,
  onOpenMobileMenu,
  searchPanelRef,
  isSearchOpen,
  onToggleSearch,
  placeholderText,
  searchQuery,
  onSearchQueryChange,
  onCloseSearch,
  hasSearchTerm,
  searchSuggestions,
  isSearchLoading,
  filteredSearchProducts,
  visibleSearchProducts,
  favorites,
  totalItems,
  onOpenCart,
}: AppHeaderProps) {
  const navigate = useNavigate();
  const [activeSearchItemIndex, setActiveSearchItemIndex] = React.useState(-1);
  const isFooterNavbar = navbarTheme === 'footer';
  const isDarkNavbar = navbarTheme === 'dark';
  const isDarkNavbarSurface = isFooterNavbar || isDarkNavbar;
  const navSurfaceClass = isDarkNavbarSurface
    ? 'border-[#D4AF37]/20 shadow-black/20'
    : 'border-stone-100 shadow-stone-900/[0.06]';
  const navBackgroundClass = navbarTheme === 'footer'
    ? (isScrolled ? 'bg-[#0a261d]/95 shadow-lg shadow-black/10' : 'bg-[#0a261d]')
    : navbarTheme === 'dark'
      ? (isScrolled ? 'bg-stone-950/95 shadow-lg shadow-black/10' : 'bg-stone-950')
      : (isScrolled ? 'bg-white/95 shadow-lg shadow-stone-900/[0.08]' : 'bg-white');
  const searchShellClass = isDarkNavbarSurface
    ? 'border-white/10 bg-white/10 text-white focus-within:border-[#D4AF37]/55 focus-within:ring-[#D4AF37]/15'
    : 'border-transparent bg-stone-100 text-stone-900 focus-within:border-[#D4AF37]/50 focus-within:bg-white focus-within:ring-[#D4AF37]/10';
  const iconButtonClass = isDarkNavbarSurface
    ? 'text-stone-200 hover:bg-white/10 hover:text-[#D4AF37]'
    : 'text-stone-700 hover:bg-stone-100 hover:text-[#D4AF37]';
  const counterBorderClass = isDarkNavbarSurface ? 'border-[#0a261d]' : 'border-white';

  const openSearchIfNeeded = () => {
    if (!isSearchOpen) onToggleSearch();
  };

  const clearSearch = () => {
    onSearchQueryChange('');
    setActiveSearchItemIndex(-1);
  };

  const searchOptionCount = hasSearchTerm ? visibleSearchProducts.length : searchSuggestions.length;

  React.useEffect(() => {
    setActiveSearchItemIndex(-1);
  }, [hasSearchTerm, isSearchOpen, searchQuery]);

  React.useEffect(() => {
    setActiveSearchItemIndex((currentIndex) => {
      if (searchOptionCount === 0) return -1;
      return currentIndex >= searchOptionCount ? searchOptionCount - 1 : currentIndex;
    });
  }, [searchOptionCount]);

  const handleSearchInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      openSearchIfNeeded();
      if (searchOptionCount === 0) return;

      event.preventDefault();
      setActiveSearchItemIndex((currentIndex) => currentIndex < 0 ? 0 : (currentIndex + 1) % searchOptionCount);
      return;
    }

    if (event.key === 'ArrowUp') {
      if (searchOptionCount === 0) return;

      event.preventDefault();
      setActiveSearchItemIndex((currentIndex) => currentIndex <= 0 ? searchOptionCount - 1 : currentIndex - 1);
      return;
    }

    if (event.key !== 'Enter' || activeSearchItemIndex < 0) return;

    if (hasSearchTerm) {
      const activeProduct = visibleSearchProducts[activeSearchItemIndex];
      if (!activeProduct) return;

      event.preventDefault();
      onCloseSearch();
      navigate(`/urun/${activeProduct.id}`);
      return;
    }

    const activeSuggestion = searchSuggestions[activeSearchItemIndex];
    if (!activeSuggestion) return;

    event.preventDefault();
    onSearchQueryChange(activeSuggestion);
  };

  const renderSearchDropdown = (mobile = false) => {
    const listboxId = mobile ? 'header-search-mobile-listbox' : 'header-search-desktop-listbox';
    const getOptionId = (index: number) => `${listboxId}-option-${index}`;

    return (
        <div
          className={`absolute left-0 right-0 top-[calc(100%+0.55rem)] z-50 overflow-hidden border bg-white/95 shadow-2xl shadow-stone-900/15 backdrop-blur-xl transition-colors duration-300 ${
            mobile ? 'rounded-2xl border-stone-200/70' : 'rounded-2xl border-stone-100'
          }`}
        >
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d]" />
          <div className={mobile ? 'p-2 pt-3' : 'p-3 pt-4'}>
            {!hasSearchTerm && (
              <div>
                <div className="mb-3 flex items-center justify-between gap-3 px-1">
                  <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-stone-400">Populer aramalar</span>
                  <Link
                    to="/urunler"
                    onClick={onCloseSearch}
                    className="shrink-0 text-xs font-semibold text-[#0a261d] transition-colors hover:text-[#c09d2f]"
                  >
                    Tum urunler
                  </Link>
                </div>
                <div id={listboxId} role="listbox" className="flex flex-wrap gap-2">
                  {searchSuggestions.map((suggestion, index) => {
                    const isActive = index === activeSearchItemIndex;
                    return (
                      <button
                        id={getOptionId(index)}
                        key={suggestion}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => onSearchQueryChange(suggestion)}
                        className={`max-w-full rounded-full border px-3 py-2 text-xs font-semibold transition-all ${
                          isActive
                            ? 'border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#0a261d]'
                            : 'border-stone-200 bg-white text-stone-600 hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/10 hover:text-[#0a261d]'
                        }`}
                      >
                        <span className="block truncate">{suggestion}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {hasSearchTerm && (
              <div>
                <div className="mb-2 flex items-center justify-between gap-3 px-1">
                  <span className="text-xs font-semibold text-stone-500">
                    {isSearchLoading
                      ? 'Araniyor...'
                      : filteredSearchProducts.length > 0
                        ? `${filteredSearchProducts.length} sonuc`
                        : 'Sonuc bulunamadi'}
                  </span>
                  {!isSearchLoading && filteredSearchProducts.length > visibleSearchProducts.length && (
                    <span className="hidden text-[11px] text-stone-400 sm:inline">Ilk {visibleSearchProducts.length} gosteriliyor</span>
                  )}
                </div>
                <div id={listboxId} role="listbox" className={mobile ? 'max-h-[300px] overflow-y-auto pr-1' : 'max-h-[400px] overflow-y-auto pr-1'}>
                  {visibleSearchProducts.map((product, index) => {
                    const isActive = index === activeSearchItemIndex;
                    return (
                      <Link
                        id={getOptionId(index)}
                        key={product.id}
                        to={`/urun/${product.id}`}
                        role="option"
                        aria-selected={isActive}
                        onClick={onCloseSearch}
                        className={`group flex min-w-0 items-center gap-3 rounded-xl p-2 transition-colors ${
                          isActive ? 'bg-[#D4AF37]/10' : 'hover:bg-stone-50'
                        }`}
                      >
                        <div className={mobile ? 'h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-stone-100 bg-stone-100' : 'h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-stone-100 bg-stone-100'}>
                          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" referrerPolicy="no-referrer" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className={mobile ? 'truncate text-xs font-bold text-stone-900' : 'truncate text-sm font-bold text-stone-900'}>{product.name}</h4>
                          <div className="mt-0.5 flex min-w-0 items-center justify-between gap-3">
                            <p className="min-w-0 truncate text-[10px] font-semibold uppercase tracking-wider text-stone-400">{product.category}</p>
                            <p className={mobile ? 'shrink-0 whitespace-nowrap text-xs font-bold text-[#D4AF37]' : 'shrink-0 whitespace-nowrap text-sm font-bold text-[#D4AF37]'}>
                              {product.price.toLocaleString('tr-TR')} TL
                            </p>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                  {isSearchLoading && (
                    <div className="flex flex-col items-center justify-center py-8 text-center text-sm font-semibold text-stone-400">
                      Araniyor...
                    </div>
                  )}
                  {!isSearchLoading && filteredSearchProducts.length === 0 && (
                    <div className="flex flex-col items-center justify-center px-4 py-8 text-center text-sm font-semibold text-stone-500">
                      Sonuc bulunamadi.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="border-t border-stone-100 bg-stone-50/90 px-4 py-3 text-center transition-colors duration-300">
            <Link to="/urunler" onClick={onCloseSearch} className="text-[11px] font-bold uppercase tracking-[0.18em] text-stone-500 transition-colors hover:text-[#0a261d]">
              Tum Urunleri Gor
            </Link>
          </div>
        </div>
    );
  };

  return (
    <div ref={headerRef} className="fixed top-0 left-0 right-0 z-50 w-full">
      {(hadBannerLastSession || bannerMessages.length > 0) && (
        <div
          style={{ display: (bannerLoaded && bannerMessages.length === 0) ? 'none' : 'flex' }}
          className="relative flex min-h-[36px] items-center justify-center overflow-hidden bg-[#0a261d] px-4 py-2 text-center text-[9px] font-bold leading-tight tracking-[0.1em] text-[#D4AF37] sm:text-xs sm:tracking-[0.2em]"
        >
          {shouldUseSingleMarqueeBanner ? (
            <div
              key={`single-marquee-${bannerIndex}-${singleMarqueeCycle}`}
              className="absolute inset-y-0 left-0 flex items-center whitespace-nowrap will-change-transform"
              onAnimationEnd={onSingleMarqueeEnd}
              style={{
                visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden',
                animation: `announcement-marquee-single-right ${activeSingleMarqueeDuration}s linear 1 both`,
              }}
            >
              {activeSingleMarqueeMessage?.text || '\u00A0'}
            </div>
          ) : shouldUseMarqueeBanner ? (
            <div
              className="absolute inset-y-0 left-0 flex w-max shrink-0 items-center whitespace-nowrap will-change-transform hover:[animation-play-state:paused]"
              style={{
                visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden',
                animation: `${marqueeBannerAnimationName} ${marqueeBannerDuration}s linear infinite`,
              }}
            >
              {marqueeLoopItems.map((loop) => (
                <div key={loop.repeat} className="flex shrink-0 items-center gap-8 px-4" aria-hidden={loop.isDuplicateHalf}>
                  {loop.items.map((message, idx) => (
                    <span key={`${loop.repeat}-${idx}`} className="inline-flex items-center gap-8">
                      <span>{message.text}</span>
                      <span className="text-[#D4AF37]/45">&bull;</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}

      <div className="relative w-full">
        <nav
          ref={searchPanelRef}
          className={`relative border-b transition-[background-color,border-color,box-shadow] duration-300 ${navSurfaceClass} ${navBackgroundClass}`}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-0">
            <div className={`flex items-center justify-between gap-3 md:gap-7 ${isScrolled ? 'py-2 md:py-3' : 'py-3 md:py-4'}`}>
              <div className="flex min-w-0 items-center gap-3 md:w-44 lg:w-52">
                <button
                  type="button"
                  onClick={onOpenMobileMenu}
                  className={`-ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all duration-200 active:scale-95 md:hidden ${
                    isDarkNavbarSurface
                      ? 'border-white/10 bg-white/10 text-stone-100 hover:bg-white/15 hover:text-[#D4AF37]'
                      : 'border-stone-200 bg-white/90 text-stone-800 hover:border-[#D4AF37]/35 hover:text-black'
                  }`}
                  aria-label="Menuyu ac"
                >
                  <Menu className="h-5 w-5" strokeWidth={2.2} />
                </button>

                <Link to="/" className="group/logo flex shrink-0 cursor-pointer select-none items-center justify-center" aria-label="ilen Design ana sayfa">
                  <BrandLogo variant="drawer" darkSurface={isDarkNavbarSurface} className="hidden w-36 md:flex lg:w-40" />
                  <BrandLogo variant="mobile" darkSurface={isDarkNavbarSurface} className="flex w-28 md:hidden" />
                </Link>
              </div>

              <div className="relative hidden min-w-0 flex-1 md:flex">
                <div className={`relative flex h-12 w-full items-center gap-3 overflow-hidden rounded-full border px-5 ring-4 ring-transparent transition-all duration-300 ${searchShellClass}`}>
                  <input
                    type="text"
                    placeholder={placeholderText}
                    value={searchQuery}
                    onFocus={openSearchIfNeeded}
                    onKeyDown={handleSearchInputKeyDown}
                    onChange={(event) => {
                      openSearchIfNeeded();
                      onSearchQueryChange(event.target.value);
                    }}
                    className={`h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:font-normal ${
                      isDarkNavbarSurface ? 'placeholder:text-stone-300/75' : 'placeholder:text-stone-400'
                    }`}
                    role="combobox"
                    aria-label="Urun ara"
                    aria-expanded={isSearchOpen}
                    aria-autocomplete="list"
                    aria-controls="header-search-mobile-listbox"
                    aria-activedescendant={activeSearchItemIndex >= 0 ? `header-search-mobile-listbox-option-${activeSearchItemIndex}` : undefined}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isDarkNavbarSurface ? 'bg-white/10 text-stone-200 hover:bg-white/15 hover:text-white' : 'bg-stone-200 text-stone-500 hover:bg-stone-300 hover:text-stone-900'
                      }`}
                      aria-label="Aramayi temizle"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <Search className={`h-5 w-5 shrink-0 transition-colors ${isDarkNavbarSurface ? 'text-stone-300' : 'text-stone-400'}`} />
                  )}
                </div>

                {isSearchOpen && renderSearchDropdown()}
              </div>

              <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2 md:w-[220px] lg:w-[300px]">
                <DealButton
                  to="/urunler?kategori=indirimli"
                  label="FIRSATLAR"
                  mobileLabel="FIRSAT"
                  className="mr-0 hidden shrink-0 transition-transform duration-500 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/45 md:inline-flex lg:mr-1"
                />

                <Link
                  to="/favoriler"
                  className={`group/action relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-all sm:h-11 sm:w-11 ${iconButtonClass}`}
                  aria-label="Favoriler"
                >
                  <Heart className={`h-5 w-5 transition-all group-hover/action:scale-110 md:h-6 md:w-6 ${favorites.length > 0 ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                  {favorites.length > 0 && (
                    <span className={`absolute right-0 top-0 flex h-4 min-w-4 translate-x-1/4 -translate-y-1/4 items-center justify-center rounded-full border-2 bg-[#D4AF37] px-1 text-[9px] font-black text-[#0a261d] shadow-sm md:right-1 md:top-1 ${counterBorderClass}`}>
                      {favorites.length}
                    </span>
                  )}
                </Link>

                <button
                  type="button"
                  onClick={onOpenCart}
                  className={`group/action relative inline-flex h-10 w-10 items-center justify-center rounded-full transition-all sm:h-11 sm:w-11 ${iconButtonClass}`}
                  aria-label="Sepeti ac"
                >
                  <ShoppingBag className="h-5 w-5 transition-all group-hover/action:scale-110 md:h-6 md:w-6" />
                  {totalItems > 0 && (
                    <span className={`absolute right-0 top-0 flex h-5 min-w-5 translate-x-1/4 -translate-y-1/4 items-center justify-center rounded-full border-2 bg-[#D4AF37] px-1 text-[10px] font-black text-[#0a261d] shadow-sm md:right-1 md:top-1 ${counterBorderClass}`}>
                      {totalItems}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="pb-4 md:hidden">
              <div className="flex items-center gap-2">
                <div className={`relative flex h-10 min-w-0 flex-1 items-center gap-3 overflow-visible rounded-full border px-4 ring-2 ring-transparent transition-all duration-300 ${searchShellClass}`}>
                  <input
                    type="text"
                    placeholder={placeholderText}
                    value={searchQuery}
                    onFocus={openSearchIfNeeded}
                    onKeyDown={handleSearchInputKeyDown}
                    onChange={(event) => {
                      openSearchIfNeeded();
                      onSearchQueryChange(event.target.value);
                    }}
                    className={`h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:font-normal ${
                      isDarkNavbarSurface ? 'placeholder:text-stone-300/75' : 'placeholder:text-stone-400'
                    }`}
                    role="combobox"
                    aria-label="Urun ara"
                    aria-expanded={isSearchOpen}
                    aria-autocomplete="list"
                    aria-controls="header-search-desktop-listbox"
                    aria-activedescendant={activeSearchItemIndex >= 0 ? `header-search-desktop-listbox-option-${activeSearchItemIndex}` : undefined}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isDarkNavbarSurface ? 'bg-white/10 text-stone-200 hover:bg-white/15 hover:text-white' : 'bg-stone-200 text-stone-500 hover:bg-stone-300 hover:text-stone-900'
                      }`}
                      aria-label="Aramayi temizle"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <Search className={`h-4 w-4 shrink-0 transition-colors ${isDarkNavbarSurface ? 'text-stone-300' : 'text-stone-400'}`} />
                  )}

                  {isSearchOpen && renderSearchDropdown(true)}
                </div>

                <DealButton
                  to="/urunler?kategori=indirimli"
                  label="FIRSATLAR"
                  mobileLabel="FIRSATLAR"
                  className="inline-flex shrink-0 transition-transform duration-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/45"
                />
              </div>
            </div>
          </div>

          <NavLinks
            categories={navCategories}
            navbarTheme={navbarTheme}
            isScrolled={isScrolled}
          />
        </nav>
      </div>
    </div>
  );
}
