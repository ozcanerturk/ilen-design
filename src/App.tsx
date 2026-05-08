import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import type { AddToCart } from './types';
import { AppRoutes } from './AppRoutes';
import { AppHeader } from './components/layout/AppHeader';
import { FavoriteToast } from './components/ui/FavoriteToast';
import { ShopInteractionsProvider } from './contexts/ShopInteractionsContext';
import { useAnnouncementBanners } from './hooks/useAnnouncementBanners';
import { useAppShellUi } from './hooks/useAppShellUi';
import { useCart } from './hooks/useCart';
import { useFavorites } from './hooks/useFavorites';
import { useHeaderCategories } from './hooks/useHeaderCategories';
import { useHeaderSearch } from './hooks/useHeaderSearch';
import { useNavbarTheme } from './hooks/useNavbarTheme';
import { writeLocalStorageIfChanged } from './utils/localStorage';

const CookieConsent = React.lazy(() => import('./components/CookieConsent'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const CartSidebar = React.lazy(() => import('./components/cart/CartSidebar').then((module) => ({ default: module.CartSidebar })));
const FloatingWhatsAppButton = React.lazy(() => import('./components/layout/FloatingWhatsAppButton').then((module) => ({ default: module.FloatingWhatsAppButton })));
const Footer = React.lazy(() => import('./components/layout/Footer').then((module) => ({ default: module.Footer })));
const MobileDrawer = React.lazy(() => import('./components/layout/MobileDrawer').then((module) => ({ default: module.MobileDrawer })));

function FooterPlaceholder() {
  return <div className="mt-auto min-h-[320px] bg-[#0a261d]" aria-hidden="true" />;
}

function PanelLoadingFallback({ label, side }: { label: string; side: 'left' | 'right' }) {
  const panelPositionClass = side === 'right' ? 'right-0' : 'left-0';

  return (
    <div className="fixed inset-0 z-[60] bg-stone-950/25 backdrop-blur-[2px]" role="status" aria-live="polite">
      <div className={`absolute inset-y-0 ${panelPositionClass} flex w-full max-w-sm items-center justify-center bg-white shadow-2xl`}>
        <div className="flex flex-col items-center gap-3 text-sm font-semibold text-stone-600">
          <span className="h-8 w-8 rounded-full border-4 border-[#D4AF37] border-t-transparent animate-spin" aria-hidden="true" />
          {label}
        </div>
      </div>
    </div>
  );
}

function AppScrollRestoration() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const scrollPositionsRef = React.useRef(new Map<string, number>());

  useEffect(() => {
    if (!('scrollRestoration' in window.history)) return undefined;

    const previousScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';

    return () => {
      window.history.scrollRestoration = previousScrollRestoration;
    };
  }, []);

  useEffect(() => {
    const scrollKey = location.pathname;
    const scrollPositions = scrollPositionsRef.current;
    const animationFrameId = window.requestAnimationFrame(() => {
      const savedScrollY = scrollPositions.get(scrollKey);
      window.scrollTo(0, navigationType === 'POP' && typeof savedScrollY === 'number' ? savedScrollY : 0);
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      scrollPositions.set(scrollKey, window.scrollY);
    };
  }, [location.pathname, navigationType]);

  return null;
}

const normalizePathname = (pathname: string) => pathname.replace(/\/+$/, '') || '/';
const PUBLIC_DARK_THEME_STORAGE_KEY = 'homeDarkTheme';

const readPublicDarkThemePreference = () => {
  try {
    return localStorage.getItem(PUBLIC_DARK_THEME_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

const isAdminPath = (pathname: string) => {
  const normalizedPathname = normalizePathname(pathname);
  return normalizedPathname === '/admin' || normalizedPathname.startsWith('/admin/');
};

function AdminRouteFallback() {
  return (
    <div className="admin-panel min-h-screen bg-stone-50 p-10 text-center font-sans text-sm font-semibold text-stone-500" role="status" aria-live="polite">
      Yönetici paneli yükleniyor...
    </div>
  );
}

function AdminAppShell() {
  return (
    <>
      <AppScrollRestoration />
      <React.Suspense fallback={<AdminRouteFallback />}>
        <Routes>
          <Route path="/admin/*" element={<AdminPanel />} />
        </Routes>
      </React.Suspense>
    </>
  );
}

function PublicAppShell() {
  const disablePublicShellRemoteFetch = false;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isPublicDarkTheme, setIsPublicDarkTheme] = useState(readPublicDarkThemePreference);
  const navCategories = useHeaderCategories(disablePublicShellRemoteFetch);
  const navbarTheme = useNavbarTheme(disablePublicShellRemoteFetch);
  const {
    headerRef,
    isScrolled,
    shouldLoadCookieConsent,
    shouldLoadPeripheralUi,
  } = useAppShellUi();
  const {
    hadBannerLastSession,
    bannerLoaded,
    bannerMessages,
    shouldUseSingleMarqueeBanner,
    bannerIndex,
    singleMarqueeCycle,
    activeSingleMarqueeDuration,
    activeSingleMarqueeMessage,
    handleSingleMarqueeEnd,
    shouldUseSliderBanner,
    activeSliderMessage,
    shouldUseCountdownBanner,
    activeCountdownText,
    activeBannerStyle,
    shouldUseMarqueeBanner,
    marqueeBannerAnimationName,
    marqueeBannerDuration,
    marqueeLoopItems,
  } = useAnnouncementBanners(disablePublicShellRemoteFetch);
  const {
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
  } = useHeaderSearch(navCategories);
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    totalItems,
    totalPrice,
    totalSavings,
    handleCheckout,
  } = useCart();
  const { favorites, toastMessage, toggleFavorite } = useFavorites();

  const handleAddToCart = React.useCallback<AddToCart>((product, quantity) => {
    addToCart(product, quantity);
  }, [addToCart]);
  const shopInteractions = React.useMemo(() => ({
    addToCart: handleAddToCart,
    favorites,
    toggleFavorite,
  }), [favorites, handleAddToCart, toggleFavorite]);

  const shouldRenderPublicPeripheralUi = shouldLoadPeripheralUi;
  const shouldRenderCookieConsent = shouldLoadCookieConsent;
  const shouldUsePublicDarkTheme = isPublicDarkTheme;

  const togglePublicDarkTheme = React.useCallback(() => {
    setIsPublicDarkTheme((currentValue) => {
      const nextValue = !currentValue;

      try {
        writeLocalStorageIfChanged(PUBLIC_DARK_THEME_STORAGE_KEY, String(nextValue));
      } catch {
        // ignore
      }

      return nextValue;
    });
  }, []);

  return (
    <>
      <AppScrollRestoration />
      <div className={`flex min-h-screen flex-col font-sans transition-colors duration-300 ${shouldUsePublicDarkTheme ? 'public-dark-theme bg-[#141414] text-white' : 'bg-stone-50 text-stone-800'}`}>
        {toastMessage && <FavoriteToast message={toastMessage} />}

        <AppHeader
          headerRef={headerRef}
          hadBannerLastSession={hadBannerLastSession}
          bannerLoaded={bannerLoaded}
          bannerMessages={bannerMessages}
          shouldUseSingleMarqueeBanner={shouldUseSingleMarqueeBanner}
          bannerIndex={bannerIndex}
          singleMarqueeCycle={singleMarqueeCycle}
          activeSingleMarqueeDuration={activeSingleMarqueeDuration}
          activeSingleMarqueeMessage={activeSingleMarqueeMessage}
          onSingleMarqueeEnd={handleSingleMarqueeEnd}
          shouldUseSliderBanner={shouldUseSliderBanner}
          activeSliderMessage={activeSliderMessage}
          shouldUseCountdownBanner={shouldUseCountdownBanner}
          activeCountdownText={activeCountdownText}
          activeBannerStyle={activeBannerStyle}
          shouldUseMarqueeBanner={shouldUseMarqueeBanner}
          marqueeBannerAnimationName={marqueeBannerAnimationName}
          marqueeBannerDuration={marqueeBannerDuration}
          marqueeLoopItems={marqueeLoopItems}
          navbarTheme={navbarTheme}
          isScrolled={isScrolled}
          navCategories={navCategories}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
          searchPanelRef={searchPanelRef}
          isSearchOpen={isSearchOpen}
          onToggleSearch={() => setIsSearchOpen((open) => !open)}
          placeholderText={placeholderText}
          searchQuery={searchQuery}
          onSearchQueryChange={setSearchQuery}
          onCloseSearch={closeSearch}
          hasSearchTerm={hasSearchTerm}
          searchSuggestions={searchSuggestions}
          isSearchLoading={isSearchLoading}
          filteredSearchProducts={filteredSearchProducts}
          visibleSearchProducts={visibleSearchProducts}
          favorites={favorites}
          totalItems={totalItems}
          onOpenCart={() => setIsCartOpen(true)}
          showThemeToggle
          isDarkTheme={shouldUsePublicDarkTheme}
          onToggleDarkTheme={togglePublicDarkTheme}
        />

        {isMobileMenuOpen && (
          <React.Suspense fallback={<PanelLoadingFallback side="left" label="Menü yükleniyor..." />}>
            <MobileDrawer categories={navCategories} onClose={() => setIsMobileMenuOpen(false)} />
          </React.Suspense>
        )}

        <div className="public-page-surface flex-1 transition-colors duration-300">
          <ShopInteractionsProvider value={shopInteractions}>
            <AppRoutes />
          </ShopInteractionsProvider>
        </div>

        {shouldRenderPublicPeripheralUi && (
          <React.Suspense fallback={null}>
            <FloatingWhatsAppButton />
          </React.Suspense>
        )}

        {shouldRenderPublicPeripheralUi ? (
          <React.Suspense fallback={<FooterPlaceholder />}>
            <Footer />
          </React.Suspense>
        ) : (
          <FooterPlaceholder />
        )}

        {isCartOpen && (
          <React.Suspense fallback={<PanelLoadingFallback side="right" label="Sepet yükleniyor..." />}>
            <CartSidebar
              cart={cart}
              totalItems={totalItems}
              totalPrice={totalPrice}
              totalSavings={totalSavings}
              onClose={() => setIsCartOpen(false)}
              onCheckout={handleCheckout}
              onRemove={removeFromCart}
              onUpdateQuantity={updateQuantity}
            />
          </React.Suspense>
        )}

        {shouldRenderCookieConsent && (
          <React.Suspense fallback={null}>
            <CookieConsent />
          </React.Suspense>
        )}
      </div>
    </>
  );
}

function AppShell() {
  const { pathname } = useLocation();
  return isAdminPath(pathname) ? <AdminAppShell /> : <PublicAppShell />;
}

export default function App() {
  return (
    <Router>
      <AppShell />
    </Router>
  );
}
