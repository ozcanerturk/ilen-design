import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, useLocation } from 'react-router-dom';
import type { Product } from './types';
import { AppRoutes } from './AppRoutes';
import { AppHeader } from './components/layout/AppHeader';
import { FavoriteToast } from './components/ui/FavoriteToast';
import { useAnnouncementBanners } from './hooks/useAnnouncementBanners';
import { useAppShellUi } from './hooks/useAppShellUi';
import { useCart } from './hooks/useCart';
import { useFavorites } from './hooks/useFavorites';
import { useHeaderCategories } from './hooks/useHeaderCategories';
import { useHeaderSearch } from './hooks/useHeaderSearch';
import { useNavbarTheme } from './hooks/useNavbarTheme';

const CookieConsent = React.lazy(() => import('./components/CookieConsent'));
const CartSidebar = React.lazy(() => import('./components/cart/CartSidebar').then((module) => ({ default: module.CartSidebar })));
const FloatingWhatsAppButton = React.lazy(() => import('./components/layout/FloatingWhatsAppButton').then((module) => ({ default: module.FloatingWhatsAppButton })));
const Footer = React.lazy(() => import('./components/layout/Footer').then((module) => ({ default: module.Footer })));
const MobileDrawer = React.lazy(() => import('./components/layout/MobileDrawer').then((module) => ({ default: module.MobileDrawer })));

function FooterPlaceholder() {
  return <div className="mt-auto min-h-[320px] bg-[#0a261d]" aria-hidden="true" />;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const isAdminPath = (pathname: string) =>
  (pathname.replace(/\/+$/, '') || '/') === '/admin';

function AppShell() {
  const { pathname } = useLocation();
  const disablePublicShellRemoteFetch = !isAdminPath(pathname);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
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

  const handleAddToCart = React.useCallback((product: Product) => {
    addToCart(product);
  }, [addToCart]);

  return (
    <>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen bg-stone-50 font-sans text-stone-800 transition-colors duration-300">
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
        />

        {isMobileMenuOpen && (
          <React.Suspense fallback={null}>
            <MobileDrawer categories={navCategories} onClose={() => setIsMobileMenuOpen(false)} />
          </React.Suspense>
        )}

        <div className="flex-1">
          <AppRoutes addToCart={handleAddToCart} favorites={favorites} toggleFavorite={toggleFavorite} />
        </div>

        {shouldLoadPeripheralUi && (
          <React.Suspense fallback={null}>
            <FloatingWhatsAppButton />
          </React.Suspense>
        )}

        {shouldLoadPeripheralUi ? (
          <React.Suspense fallback={<FooterPlaceholder />}>
            <Footer />
          </React.Suspense>
        ) : (
          <FooterPlaceholder />
        )}

        {isCartOpen && (
          <React.Suspense fallback={null}>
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

        {shouldLoadCookieConsent && (
          <React.Suspense fallback={null}>
            <CookieConsent />
          </React.Suspense>
        )}
      </div>
    </>
  );
}

export default function App() {
  return (
    <Router>
      <AppShell />
    </Router>
  );
}
