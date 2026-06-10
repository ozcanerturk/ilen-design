import React from 'react';
import { Link, useNavigate } from '@/src/lib/navigation';
import {
  HeartIcon as Heart,
  MenuIcon as Menu,
  SearchIcon as Search,
  ShoppingBagIcon as ShoppingBag,
  XIcon as X,
} from '../ui/InlineIcons';
import type { Product } from '../../types';
import { CONTACT_INSTAGRAM_URL } from '../../constants/contact';
import { BrandLogo, InstagramIcon } from './BrandLogo';
import { DealButton } from './DealButton';
import { NavLinks } from './NavLinks';
import type { NavbarTheme } from './appHeaderTypes';
import { useAnnouncementContext } from '../../contexts/AnnouncementContext';
import { renderAnnouncementRichText } from '../announcement/AnnouncementRichText';
import { getProductPath } from '../../utils/seo';
import { requestProductsScrollTop } from '../../utils/productsScroll';
import { getSmallestImageVariantUrl } from '../../utils/imageVariants';
import { resizeImageUrl } from '../../utils/imageResizing';

// Arama dropdown'indaki kucuk (40-48px) urun gorseli. Eskiden tam boy
// product.imageUrl indiriliyordu (yuzlerce KB, dropdown'da gereksiz veri +
// gec acilma). En kucuk varyanti alip Cloudflare Image Resizing ile 96px'e
// (retina 2x) dusuruyoruz; sarmalanamayan URL'ler aynen doner (guvenli no-op).
const getSearchThumbUrl = (product: Product) =>
  resizeImageUrl(getSmallestImageVariantUrl(product.imageVariants) || product.imageUrl, {
    width: 96,
    format: 'auto',
  });

type AppHeaderProps = {
  headerRef: React.RefObject<HTMLDivElement | null>;
  navbarTheme: NavbarTheme;
  isScrolled: boolean;
  navCategories: string[];
  onOpenMobileMenu: () => void;
  onPrefetchMobileMenu?: () => void;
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
  favorites: Set<string>;
  totalItems: number;
  onOpenCart: () => void;
  showThemeToggle?: boolean;
  isDarkTheme?: boolean;
  onToggleDarkTheme?: () => void;
};

// Duyuru cubugu arka plani artik index.css'te .app-header-announcement
// uzerinden (acik: #103b2d) ve darkTheme.css'te .public-dark-theme override'i
// (koyu: #1b1b1b) ile yonetilir. Renkler React state yerine pre-paint eklenen
// .public-dark-theme class'ina bagli oldugu icin ilk boyamada dogru gelir.
const ANNOUNCEMENT_TEXT_COLOR = '#ffffff';

const AppHeaderBanner = React.memo(function AppHeaderBanner() {
  const {
    bannerLoaded,
    bannerMessages,
    shouldUseSingleMarqueeBanner,
    bannerIndex,
    singleMarqueeCycle,
    activeSingleMarqueeDuration,
    activeSingleMarqueeMessage,
    onSingleMarqueeEnd,
    shouldUseSliderBanner,
    activeSliderMessage,
    shouldUseCountdownBanner,
    activeCountdownText,
    activeBannerStyle,
    shouldReserveAnnouncementSlot,
    shouldUseMarqueeBanner,
    marqueeBannerAnimationName,
    marqueeBannerDuration,
    marqueeLoopItems,
  } = useAnnouncementContext();

  if (!shouldReserveAnnouncementSlot) return null;

  // Text rengi sabit; admin override edemez. Arka plan ise React state yerine
  // CSS degiskeninden (--announcement-bar-bg) okunur: acik default index.css'te,
  // koyu override darkTheme.css'te .public-dark-theme ile tanimli. Class paint'ten
  // ONCE eklendigi icin banner ilk boyamada dogru renkle gelir -> "once yesil
  // sonra siyah" flash'i biter (eskiden bg isDarkTheme React state'ine bagliydi).
  const themeStyle = {
    backgroundColor: 'var(--announcement-bar-bg)',
    color: ANNOUNCEMENT_TEXT_COLOR,
  };

  return (
    <div
      style={{
        // SABIT yukseklik (onceden clamp(28px, calc(26px + 0.4vw), 36px) idi).
        // vw terimi banner yuksekligini her viewport genisliginde SUREKLI degistirip
        // header toplam yuksekligini (ve --app-header-height'i) oynatiyordu; bu da
        // hero ust padding'inde "cok cok az" CLS yaratiyordu (ilk paint CSS default
        // ile, hydration sonrasi olculen vw'li gercek deger ile -> 1-2px kayma).
        // Breakpoint basina sabit px ile header yuksekligi DETERMINISTIK olur,
        // index.css --app-header-height default'lari ile birebir eslesir -> shift yok.
        height: '32px',
        ...activeBannerStyle,
        ...themeStyle,
      }}
      className="app-header-announcement relative flex items-center justify-center overflow-hidden text-center font-medium leading-none"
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
          {renderAnnouncementRichText(activeSingleMarqueeMessage?.text || '\u00A0')}
        </div>
      ) : shouldUseSliderBanner ? (
        <div className="relative mx-auto w-full max-w-5xl px-2">
          {/* Phantom stack: all messages overlapped via grid; container grows
              to the tallest one so height stays stable when active changes. */}
          <div
            aria-hidden
            className="grid w-full"
            style={{ visibility: 'hidden' }}
          >
            {(bannerMessages.length > 0 ? bannerMessages : [{ text: '\u00A0' }]).map((msg, idx) => (
              <div
                key={`announcement-phantom-${idx}`}
                style={{ gridArea: '1 / 1' }}
                className="flex w-full items-center justify-center text-center"
              >
                {renderAnnouncementRichText(msg.text || '\u00A0')}
              </div>
            ))}
          </div>
          {/* Active visible message overlaid, vertically centered in the reserved box */}
          <div
            className="absolute inset-0 flex items-center justify-center px-2 text-center"
            style={{ visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden' }}
          >
            <span
              key={`announcement-slider-${bannerIndex}-${activeSliderMessage?.text || ''}`}
              className="will-change-transform animate-[announcement-fade-slide_360ms_cubic-bezier(0.22,1,0.36,1)_both]"
            >
              {renderAnnouncementRichText(activeSliderMessage?.text || '\u00A0')}
            </span>
          </div>
        </div>
      ) : shouldUseCountdownBanner ? (
        <div
          className="relative mx-auto flex max-w-5xl items-center justify-center text-balance px-2 tabular-nums"
          style={{ visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden' }}
        >
          {renderAnnouncementRichText(activeCountdownText || activeSliderMessage?.text || '\u00A0')}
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
            <div
              key={loop.repeat}
              className="flex shrink-0 items-center justify-start"
              aria-hidden={loop.isDuplicateHalf}
            >
              {loop.items.map((message, idx) => (
                <span key={`${loop.repeat}-${idx}`} className="inline-flex items-center">
                  <span className="inline-flex items-center">{renderAnnouncementRichText(message.text)}</span>
                  <span className="mx-7 opacity-45 sm:mx-12">&bull;</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
});

export const AppHeader = React.memo(function AppHeader({
  headerRef,
  navbarTheme,
  isScrolled,
  navCategories,
  onOpenMobileMenu,
  onPrefetchMobileMenu,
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
  showThemeToggle = false,
  isDarkTheme = false,
  onToggleDarkTheme,
}: AppHeaderProps) {
  const navigate = useNavigate();
  const [activeSearchItemIndex, setActiveSearchItemIndex] = React.useState(-1);
  const isFooterNavbar = navbarTheme === 'footer';
  const isDarkNavbar = navbarTheme === 'dark';
  const isDarkNavbarSurface = true;
  const isDropdownDarkSurface = isDarkNavbar || isFooterNavbar || isDarkTheme;
  const navSurfaceClass = isDarkNavbarSurface
    ? 'border-[#D4AF37]/20 shadow-black/20'
    : 'border-stone-100 shadow-stone-900/[0.06]';
  const navBackgroundClass = navbarTheme === 'dark'
    ? (isScrolled ? 'bg-stone-950 shadow-md shadow-black/10' : 'bg-stone-950')
    : (isScrolled ? 'bg-[#0a261d] shadow-md shadow-black/10' : 'bg-[#0a261d]');
  const searchShellClass = isDarkNavbarSurface
    ? 'border-[#D4AF37]/20 bg-white/[0.08] text-white shadow-inner shadow-black/20 focus-within:border-[#D4AF37] focus-within:bg-white/[0.12] focus-within:ring-0'
    : 'border-transparent bg-stone-100 text-stone-900 focus-within:border-[#D4AF37] focus-within:bg-white focus-within:ring-0';
  const iconButtonClass = isDarkNavbarSurface
    ? 'text-stone-200 hover:bg-white/10 hover:text-[#D4AF37]'
    : 'text-stone-700 hover:bg-stone-100 hover:text-[#D4AF37]';
  const counterBorderClass = isDarkNavbarSurface ? 'border-[#0a261d]' : 'border-white';
  const headerActionLinkClass = `group/action relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-all min-[380px]:h-10 min-[380px]:w-10 min-[767px]:h-11 min-[767px]:w-11 ${iconButtonClass}`;
  const typewriterPlaceholderClass = isDarkNavbarSurface ? 'text-stone-300/75' : 'text-stone-400';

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

    if (event.key !== 'Enter') return;

    // Enter + vurgulu urun yoksa AMA arama metni varsa: tam arama sonuc sayfasina
    // (/arama?q=...) git. Boylece header arama kutusu, dropdown'daki 5 sonucun
    // otesinde tum sonuclari gosteren sayfaya yonlendirir (Sitelinks Searchbox
    // hedefiyle ayni sayfa).
    if (activeSearchItemIndex < 0) {
      const term = searchQuery.trim();
      if (term.length < 2) return;
      event.preventDefault();
      onCloseSearch();
      navigate(`/arama?q=${encodeURIComponent(term)}`);
      return;
    }

    if (hasSearchTerm) {
      const activeProduct = visibleSearchProducts[activeSearchItemIndex];
      if (!activeProduct) return;

      event.preventDefault();
      onCloseSearch();
      navigate(getProductPath(activeProduct));
      return;
    }

    const activeSuggestion = searchSuggestions[activeSearchItemIndex];
    if (!activeSuggestion) return;

    event.preventDefault();
    onSearchQueryChange(activeSuggestion);
  };

  const desktopSearchListboxId = 'header-search-desktop-listbox';
  const mobileSearchListboxId = 'header-search-mobile-listbox';

  const renderSearchDropdown = (mobile = false) => {
    const listboxId = mobile ? mobileSearchListboxId : desktopSearchListboxId;
    const getOptionId = (index: number) => `${listboxId}-option-${index}`;
    const dropdownBorderClass = isDropdownDarkSurface
      ? 'rounded-2xl border-white/10'
      : mobile
        ? 'rounded-2xl border-stone-200/70'
        : 'rounded-2xl border-stone-200';
    const dropdownSurfaceClass = isDropdownDarkSurface
      ? 'bg-stone-950/95 text-stone-100 shadow-black/40'
      : 'bg-white/95 text-stone-900 shadow-stone-900/10';
    const quickLinkClass = isDropdownDarkSurface
      ? 'text-[#D4AF37] hover:text-[#f0d56b]'
      : 'text-[#0a261d] hover:text-[#c09d2f]';
    const metaTextClass = isDropdownDarkSurface ? 'text-stone-300' : 'text-stone-500';
    const mutedTextClass = isDropdownDarkSurface ? 'text-stone-400' : 'text-stone-400';
    const productImageShellClass = isDropdownDarkSurface
      ? 'border-white/10 bg-white/10'
      : 'border-stone-100 bg-stone-100';
    const productTitleClass = isDropdownDarkSurface ? 'text-stone-100' : 'text-stone-900';
    const footerClass = isDropdownDarkSurface
      ? 'border-white/10 bg-white/[0.04]'
      : 'border-stone-100 bg-stone-50/90';
    const footerLinkClass = isDropdownDarkSurface
      ? 'text-stone-300 hover:text-[#D4AF37]'
      : 'text-stone-600 hover:text-[#0a261d]';

    return (
      <div
        className={`absolute left-0 right-0 top-[calc(100%+0.55rem)] z-50 overflow-hidden border shadow-2xl backdrop-blur-xl transition-colors duration-300 ${dropdownBorderClass} ${dropdownSurfaceClass}`}
      >
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d]" />
        <div className={mobile ? 'p-2 pt-3' : 'p-3 pt-4'}>
          {!hasSearchTerm && (
            <div>
              <div className="mb-3 flex items-center justify-between gap-3 px-1">
                <span className={`text-[11px] font-bold uppercase tracking-[0.18em] ${mutedTextClass}`}>Popüler aramalar</span>
                <Link
                  to="/urunler"
                  scroll={false}
                  onClick={() => { onCloseSearch(); requestProductsScrollTop('/urunler'); }}
                  className={`shrink-0 text-xs font-semibold transition-colors ${quickLinkClass}`}
                >
                  Tüm ürünler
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
                      className={`max-w-full cursor-pointer rounded-full border px-3 py-2 text-xs font-semibold transition-all ${isActive
                        ? isDropdownDarkSurface
                          ? 'border-[#D4AF37]/70 bg-[#D4AF37]/20 text-[#f4dc72]'
                          : 'border-[#D4AF37]/70 bg-[#D4AF37]/15 text-[#0a261d]'
                        : isDropdownDarkSurface
                          ? 'border-white/10 bg-white/[0.06] text-stone-200 hover:border-[#D4AF37]/55 hover:bg-[#D4AF37]/12 hover:text-[#f4dc72]'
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
                <span className={`text-xs font-semibold ${metaTextClass}`}>
                  {isSearchLoading
                    ? 'Aranıyor...'
                    : filteredSearchProducts.length > 0
                      ? `${filteredSearchProducts.length} sonuç`
                      : 'Sonuç bulunamadı'}
                </span>
                {!isSearchLoading && filteredSearchProducts.length > visibleSearchProducts.length && (
                  <span className={`hidden text-[11px] sm:inline ${mutedTextClass}`}>İlk {visibleSearchProducts.length} gösteriliyor</span>
                )}
              </div>
              <div id={listboxId} role="listbox" className={mobile ? 'max-h-[300px] overflow-y-auto pr-1' : 'max-h-[400px] overflow-y-auto pr-1'}>
                {visibleSearchProducts.map((product, index) => {
                  const isActive = index === activeSearchItemIndex;
                  return (
                    <Link
                      id={getOptionId(index)}
                      key={product.id}
                      to={getProductPath(product)}
                      role="option"
                      aria-selected={isActive}
                      onClick={onCloseSearch}
                      className={`group flex min-w-0 items-center gap-3 rounded-xl p-2 transition-colors ${isActive
                        ? 'bg-[#D4AF37]/12'
                        : isDropdownDarkSurface
                          ? 'hover:bg-white/[0.06]'
                          : 'hover:bg-stone-50'
                        }`}
                    >
                      <div className={`${mobile ? 'h-10 w-10' : 'h-12 w-12'} shrink-0 overflow-hidden rounded-lg border ${productImageShellClass}`}>
                        <img
                          src={getSearchThumbUrl(product)}
                          alt={product.name}
                          width={48}
                          height={48}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className={`${mobile ? 'text-xs' : 'text-sm'} truncate font-bold ${productTitleClass}`}>{product.name}</h4>
                        <div className="mt-0.5 flex min-w-0 items-center justify-between gap-3">
                          <p className={`min-w-0 truncate text-[10px] font-semibold normal-case tracking-normal ${mutedTextClass}`}>{product.categoryName || product.category}</p>
                          <p className={mobile ? 'shrink-0 whitespace-nowrap text-xs font-bold text-[#D4AF37]' : 'shrink-0 whitespace-nowrap text-sm font-bold text-[#D4AF37]'}>
                            {product.price.toLocaleString('tr-TR')} TL
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
                {isSearchLoading && (
                  <div className={`flex flex-col items-center justify-center py-8 text-center text-sm font-semibold ${mutedTextClass}`}>
                    Aranıyor...
                  </div>
                )}
                {!isSearchLoading && filteredSearchProducts.length === 0 && (
                  <div className={`flex flex-col items-center justify-center px-4 py-8 text-center text-sm font-semibold ${metaTextClass}`}>
                    Sonuç bulunamadı.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        <div className={`border-t px-4 py-3 text-center transition-colors duration-300 ${footerClass}`}>
          <Link to="/urunler" scroll={false} onClick={() => { onCloseSearch(); requestProductsScrollTop('/urunler'); }} className={`text-[11px] font-bold uppercase tracking-[0.18em] transition-colors ${footerLinkClass}`}>
            Tüm Ürünleri Gör
          </Link>
        </div>
      </div>
    );
  };

  const { shouldReserveAnnouncementSlot } = useAnnouncementContext();

  return (
    <div
      ref={headerRef}
      className="fixed top-0 left-0 right-0 z-50 w-full"
      style={{ contain: 'layout style' }}
      data-has-banner-reserve={shouldReserveAnnouncementSlot ? 'true' : 'false'}
    >
      <AppHeaderBanner />

      <div className="relative w-full">
        <nav
          ref={searchPanelRef}
          className={`app-header-nav relative transition-[background-color,background,box-shadow] duration-300 ${navSurfaceClass} ${navBackgroundClass}`}
        >
          <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
            <div className="app-header-main-row flex items-center justify-between gap-2 py-3 min-[767px]:gap-7">
              <div className="app-header-logo-col flex min-w-0 shrink-0 items-center justify-start gap-2 pl-0 min-[767px]:w-44 min-[767px]:gap-3 lg:w-52">
                <button
                  type="button"
                  onClick={onOpenMobileMenu}
                  onPointerEnter={onPrefetchMobileMenu}
                  onTouchStart={onPrefetchMobileMenu}
                  className={`app-header-mobile-menu-button inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border shadow-sm transition-all duration-200 active:scale-95 min-[767px]:hidden ${isDarkNavbarSurface
                    ? 'border-white/10 bg-white/10 text-stone-100 hover:bg-white/15 hover:text-[#D4AF37]'
                    : 'border-stone-200 bg-white/90 text-stone-800 hover:border-[#D4AF37]/35 hover:text-black'
                    }`}
                  aria-label="Menüyü aç"
                >
                  <Menu className="h-5 w-5" strokeWidth={2.2} />
                </button>

                <Link to="/" className="group/logo flex shrink-0 cursor-pointer select-none items-center justify-start pl-0 ml-0" aria-label="İlen Design ana sayfa">
                  <BrandLogo variant="drawer" align="start" darkSurface={isDarkNavbarSurface} className="app-header-desktop-logo hidden w-36 min-[767px]:flex lg:w-[7.9rem]" />
                  <BrandLogo variant="mobile" darkSurface={isDarkNavbarSurface} className="app-header-mobile-logo flex w-24 min-[380px]:w-28 min-[767px]:hidden" />
                </Link>
              </div>

              <div className="app-header-search-col relative hidden min-w-0 flex-1 min-[767px]:flex min-[767px]:justify-center">
                <div className="relative w-full max-w-[540px] min-[1025px]:max-w-none" data-header-search-root="true">
                <div className={`app-header-search-shell relative flex h-12 w-full items-center gap-3 overflow-hidden rounded-full border px-5 transition-colors duration-300 ${searchShellClass}`}>
                  <span
                    className={`pointer-events-none absolute inset-y-0 left-5 right-14 z-0 flex items-center truncate text-sm font-normal transition-opacity duration-150 ${typewriterPlaceholderClass} ${searchQuery ? 'opacity-0' : 'opacity-100'}`}
                    aria-hidden="true"
                  >
                    <span className="css-typewriter truncate"></span>
                  </span>
                  <input
                    type="text"
                    placeholder=""
                    value={searchQuery}
                    onFocus={openSearchIfNeeded}
                    onKeyDown={handleSearchInputKeyDown}
                    onChange={(event) => {
                      openSearchIfNeeded();
                      onSearchQueryChange(event.target.value);
                    }}
                    className={`relative z-10 h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:font-normal ${isDarkNavbarSurface ? 'placeholder:text-stone-300/75' : 'placeholder:text-stone-400'
                      }`}
                    role="combobox"
                    aria-label="Ürün ara"
                    aria-expanded={isSearchOpen}
                    aria-autocomplete="list"
                    aria-controls={desktopSearchListboxId}
                    aria-activedescendant={activeSearchItemIndex >= 0 ? `${desktopSearchListboxId}-option-${activeSearchItemIndex}` : undefined}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${isDarkNavbarSurface ? 'bg-white/10 text-stone-200 hover:bg-white/15 hover:text-white' : 'bg-stone-200 text-stone-500 hover:bg-stone-300 hover:text-stone-900'
                        }`}
                      aria-label="Aramayı temizle"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <Search className={`h-5 w-5 shrink-0 transition-colors ${isDarkNavbarSurface ? 'text-stone-300' : 'text-stone-400'}`} />
                  )}
                </div>

                {isSearchOpen && renderSearchDropdown()}
                </div>
              </div>

              <div className="app-header-actions-col flex shrink-0 items-center justify-end gap-1 sm:gap-2 min-[767px]:w-[220px] lg:w-[300px]">
                <a
                  href={CONTACT_INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${headerActionLinkClass} min-[767px]:hidden`}
                  aria-label="Instagram hesabını aç"
                >
                  <InstagramIcon className="h-5 w-5 transition-all group-hover/action:scale-110 min-[767px]:h-6 min-[767px]:w-6" />
                </a>

                <DealButton
                  to="/urunler/indirimli"
                  label="FIRSATLAR"
                  className="hidden shrink-0 transition-transform duration-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/45 min-[767px]:inline-flex"
                />

                <Link
                  to="/favoriler"
                  className={headerActionLinkClass}
                  aria-label="Favoriler"
                >
                  <Heart className={`h-5 w-5 transition-all group-hover/action:scale-110 min-[767px]:h-6 min-[767px]:w-6 ${favorites.size > 0 ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                  {favorites.size > 0 && (
                    <span className={`absolute right-0 top-0 flex h-4 min-w-4 translate-x-1/4 -translate-y-1/4 items-center justify-center rounded-full border-2 bg-[#D4AF37] px-1 text-[9px] font-black text-[#0a261d] shadow-sm md:right-1 md:top-1 ${counterBorderClass}`}>
                      {favorites.size}
                    </span>
                  )}
                </Link>

                <button
                  type="button"
                  onClick={onOpenCart}
                  className={headerActionLinkClass}
                  aria-label="Sepeti ac"
                >
                  <ShoppingBag className="h-5 w-5 transition-all group-hover/action:scale-110 min-[767px]:h-6 min-[767px]:w-6" />
                  {totalItems > 0 && (
                    <span className={`absolute right-0 top-0 flex h-5 min-w-5 translate-x-1/4 -translate-y-1/4 items-center justify-center rounded-full border-2 bg-[#D4AF37] px-1 text-[10px] font-black text-[#0a261d] shadow-sm md:right-1 md:top-1 ${counterBorderClass}`}>
                      {totalItems}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div className="app-header-mobile-search pb-4 min-[767px]:hidden">
              <div className="flex items-center gap-2">
                <div className={`relative flex h-10 min-w-0 flex-1 items-center gap-3 overflow-visible rounded-full border px-4 transition-colors duration-300 ${searchShellClass}`} data-header-search-root="true">
                  <span
                    className={`pointer-events-none absolute inset-y-0 left-4 right-11 z-0 flex items-center truncate text-sm font-normal transition-opacity duration-150 ${typewriterPlaceholderClass} ${searchQuery ? 'opacity-0' : 'opacity-100'}`}
                    aria-hidden="true"
                  >
                    <span className="css-typewriter truncate"></span>
                  </span>
                  <input
                    type="text"
                    placeholder=""
                    value={searchQuery}
                    onFocus={openSearchIfNeeded}
                    onKeyDown={handleSearchInputKeyDown}
                    onChange={(event) => {
                      openSearchIfNeeded();
                      onSearchQueryChange(event.target.value);
                    }}
                    className={`relative z-10 h-full min-w-0 flex-1 bg-transparent text-sm font-medium outline-none placeholder:font-normal ${isDarkNavbarSurface ? 'placeholder:text-stone-300/75' : 'placeholder:text-stone-400'
                      }`}
                    role="combobox"
                    aria-label="Ürün ara"
                    aria-expanded={isSearchOpen}
                    aria-autocomplete="list"
                    aria-controls={mobileSearchListboxId}
                    aria-activedescendant={activeSearchItemIndex >= 0 ? `${mobileSearchListboxId}-option-${activeSearchItemIndex}` : undefined}
                  />
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${isDarkNavbarSurface ? 'bg-white/10 text-stone-200 hover:bg-white/15 hover:text-white' : 'bg-stone-200 text-stone-500 hover:bg-stone-300 hover:text-stone-900'
                        }`}
                      aria-label="Aramayı temizle"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  ) : (
                    <Search className={`h-4 w-4 shrink-0 transition-colors ${isDarkNavbarSurface ? 'text-stone-300' : 'text-stone-400'}`} />
                  )}

                  {isSearchOpen && renderSearchDropdown(true)}
                </div>

                <DealButton
                  to="/urunler/indirimli"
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
            showThemeToggle={showThemeToggle}
            isDarkTheme={isDarkTheme}
            onToggleDarkTheme={onToggleDarkTheme}
          />
        </nav>
      </div>
    </div>
  );
});
