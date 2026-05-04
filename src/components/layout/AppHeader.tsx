import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, Tag, X } from 'lucide-react';
import type { Product } from '../../types';
import { BrandLogo } from './BrandLogo';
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
  const isFooterNavbar = navbarTheme === 'footer';
  const isDarkNavbar = navbarTheme === 'dark';
  const isDarkNavbarSurface = isFooterNavbar || isDarkNavbar;

  return (
    <div ref={headerRef} className="fixed top-0 left-0 right-0 z-50 w-full">
      {(hadBannerLastSession || bannerMessages.length > 0) && (
        <div
          style={{ display: (bannerLoaded && bannerMessages.length === 0) ? 'none' : 'flex' }}
          className="bg-[#0a261d] text-[#D4AF37] text-[9px] sm:text-xs font-bold py-2 px-4 tracking-[0.1em] sm:tracking-[0.2em] relative min-h-[36px] flex items-center justify-center text-center leading-tight overflow-hidden"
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
                      <span className="text-[#D4AF37]/45">•</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )}

      <div>
        <nav className={`transition-[background-color,border-color,box-shadow,padding] duration-300 border-b ${
          isFooterNavbar
            ? 'border-[#D4AF37]/20'
            : isDarkNavbar
              ? 'border-stone-800'
              : 'border-stone-200'
        } ${
          navbarTheme === 'footer'
            ? (isScrolled ? 'bg-[#0a261d]/95 backdrop-blur-md shadow-sm py-2' : 'bg-[#0a261d] py-4')
            : navbarTheme === 'dark'
              ? (isScrolled ? 'bg-stone-950/95 backdrop-blur-md shadow-sm py-2' : 'bg-stone-950 py-4')
              : (isScrolled ? 'bg-white/95 backdrop-blur-md shadow-sm py-2' : 'bg-white py-4')
        }`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="lg:hidden w-10 flex justify-start">
              <button
                onClick={onOpenMobileMenu}
                className={`p-2 -ml-2 transition-colors ${isDarkNavbarSurface ? 'text-[#D4AF37] hover:text-white' : 'text-stone-700 hover:text-[#0a261d]'}`}
              >
                <Menu className="w-6 h-6" />
              </button>
            </div>

            <Link to="/" className="hidden lg:flex w-32 shrink-0 cursor-pointer select-none" aria-label="ilen Design ana sayfa">
              <BrandLogo variant="desktop" darkSurface={isDarkNavbarSurface} className="w-full" />
            </Link>

            <Link to="/" className="lg:hidden flex cursor-pointer select-none" aria-label="ilen Design ana sayfa">
              <BrandLogo variant="mobile" darkSurface={isDarkNavbarSurface} />
            </Link>

            <NavLinks
              categories={navCategories}
              navbarTheme={navbarTheme}
              isScrolled={isScrolled}
            />

            <div className="flex items-center justify-end flex-1 lg:w-80 lg:flex-none gap-1.5 lg:gap-2 flex-nowrap">
              <div ref={searchPanelRef} className="relative hidden lg:flex items-center">
                <button
                  onClick={onToggleSearch}
                  className={`relative h-11 w-11 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:ring-offset-2 focus:ring-offset-white ${
                    isSearchOpen
                      ? 'bg-[#0a261d] text-[#D4AF37] shadow-lg shadow-[#0a261d]/20'
                      : isDarkNavbarSurface
                        ? 'text-[#D4AF37] hover:bg-white/10 hover:text-white'
                        : 'text-stone-700 hover:bg-stone-100 hover:text-[#0a261d]'
                  }`}
                  aria-label="Urun ara"
                  aria-expanded={isSearchOpen}
                >
                  <Search className="mx-auto h-5 w-5" />
                </button>

                {isSearchOpen && (
                  <div className="absolute right-0 top-full z-50 mt-4 w-[430px] overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-white shadow-2xl shadow-stone-900/20 ring-1 ring-white/70 transition-colors duration-300">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d]" />
                    <div className="p-4">
                      <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 transition-colors focus-within:border-[#D4AF37]/70 focus-within:bg-white focus-within:ring-4 focus-within:ring-[#D4AF37]/10">
                        <Search className="h-4 w-4 shrink-0 text-[#c09d2f]" />
                        <input
                          autoFocus
                          type="text"
                          placeholder={placeholderText}
                          value={searchQuery}
                          onChange={(e) => onSearchQueryChange(e.target.value)}
                          className="h-8 w-full bg-transparent text-sm font-medium text-stone-900 outline-none placeholder:text-stone-400"
                        />
                        {searchQuery && (
                          <button
                            onClick={() => onSearchQueryChange('')}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-200 hover:text-stone-800"
                            aria-label="Aramayi temizle"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {!hasSearchTerm && (
                        <div className="pt-4">
                          <div className="mb-3 flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-stone-400">Populer aramalar</span>
                            <Link
                              to="/urunler"
                              onClick={onCloseSearch}
                              className="text-xs font-semibold text-[#0a261d] transition-colors hover:text-[#c09d2f]"
                            >
                              Tum urunler
                            </Link>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {searchSuggestions.map((suggestion) => (
                              <button
                                key={suggestion}
                                onClick={() => onSearchQueryChange(suggestion)}
                                className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 transition-all hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/10 hover:text-[#0a261d]"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {hasSearchTerm && (
                        <div className="pt-4">
                          <div className="mb-2 flex items-center justify-between px-1">
                            <span className="text-xs font-semibold text-stone-500">
                              {isSearchLoading
                                ? 'Araniyor...'
                                : filteredSearchProducts.length > 0
                                  ? `${filteredSearchProducts.length} sonuc`
                                  : 'Sonuc bulunamadi'}
                            </span>
                            {!isSearchLoading && filteredSearchProducts.length > visibleSearchProducts.length && (
                              <span className="text-[11px] text-stone-400">Ilk {visibleSearchProducts.length} gosteriliyor</span>
                            )}
                          </div>
                          <div className="max-h-[360px] overflow-y-auto pr-1">
                            {visibleSearchProducts.map((product) => (
                              <Link
                                key={product.id}
                                to={`/urun/${product.id}`}
                                onClick={onCloseSearch}
                                className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-stone-50"
                              >
                                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-stone-100 bg-stone-100">
                                  <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" referrerPolicy="no-referrer" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <h4 className="truncate text-sm font-bold text-stone-900">{product.name}</h4>
                                  <div className="mt-1 flex items-center justify-between gap-3">
                                    <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-stone-400">{product.category}</p>
                                    <p className="shrink-0 text-sm font-bold text-[#c09d2f]">{product.price.toLocaleString('tr-TR')} TL</p>
                                  </div>
                                </div>
                              </Link>
                            ))}
                            {isSearchLoading && (
                              <div className="flex flex-col items-center justify-center py-10 text-center text-sm font-semibold text-stone-400">
                                Araniyor...
                              </div>
                            )}
                            {!isSearchLoading && filteredSearchProducts.length === 0 && (
                              <div className="flex flex-col items-center justify-center py-10 text-center">
                                Sonuc bulunamadi.
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="border-t border-stone-100 bg-stone-50/80 px-4 py-3 text-center transition-colors duration-300">
                      <Link to="/urunler" onClick={onCloseSearch} className="text-[11px] font-bold uppercase tracking-[0.2em] text-stone-500 transition-colors hover:text-[#0a261d]">
                        Tum Urunleri Gor
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              <Link to="/favoriler" className={`p-2 transition-colors relative ${isDarkNavbarSurface ? 'text-[#D4AF37] hover:text-white' : 'text-stone-700 hover:text-[#c09d2f]'}`}>
                <Heart className={`w-5 h-5 transition-colors ${favorites.length > 0 ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                {favorites.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#D4AF37] text-[#0a261d] text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                    {favorites.length}
                  </span>
                )}
              </Link>

              <Link
                to="/urunler?kategori=indirimli"
                className="relative flex items-center gap-1 lg:gap-1.5 px-2 lg:px-[18px] py-2 rounded-full font-medium text-sm uppercase tracking-wider transition-[background-color,border-color,box-shadow,color,transform] duration-500 ease-out bg-gradient-to-r from-[#D4AF37] to-[#e6c13e] text-white shadow-[0_0_10px_rgba(212,175,55,0.8)] hover:shadow-[0_0_18px_rgba(212,175,55,0.95)] hover:-translate-y-px hover:scale-[1.025] group border border-[#F1D570] overflow-hidden whitespace-nowrap shrink-0"
              >
                <span className="absolute top-0 -left-[100%] w-full h-full block bg-gradient-to-r from-transparent via-white/60 to-transparent will-change-transform animate-[sweep_3s_infinite_ease-in-out] z-0" />
                <Tag className="w-4 h-4 relative z-10" />
                <span className="relative z-10 drop-shadow-md">FIRSATLAR</span>
              </Link>

              <button
                onClick={onOpenCart}
                className={`p-2 -mr-2 md:mr-0 relative flex items-center justify-center transition duration-200 ${isDarkNavbarSurface ? 'text-[#D4AF37] hover:text-white' : 'text-stone-700 hover:text-[#0a261d]'}`}
              >
                <ShoppingBag className="w-6 h-6" />
                {totalItems > 0 && (
                  <span className="absolute top-0 right-0 bg-[#D4AF37] text-[#0a261d] text-[10px] font-bold rounded-full w-[18px] h-[18px] flex items-center justify-center transform translate-x-1 -translate-y-1 shadow-md border-2 border-white">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </nav>
      </div>
    </div>
  );
}
