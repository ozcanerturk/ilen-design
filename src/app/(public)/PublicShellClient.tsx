'use client';

// AppHeader/Footer/NavLinks/CookieConsent legacy component'leri react-router-dom'dan
// Link/useNavigate/useLocation import ediyor. next.config.mjs'deki webpack alias
// bu import'lari src/app/_lib/react-router-next-shim.tsx'e yonlendirir; shim
// React Router API'lerini Next router uzerine kurar. Boylece MemoryRouter
// sarmaya gerek yok, gercek navigasyon ve dogru hydration calisir.
import React, { useEffect, useState, type ReactNode } from 'react';
import type { AddToCart } from '@/src/types';
import ChunkErrorGuard from '@/src/app/_lib/ChunkErrorGuard';
import { AppHeader } from '@/src/components/layout/AppHeader';
import { FavoriteToast } from '@/src/components/ui/FavoriteToast';
import { CartToast } from '@/src/components/ui/CartToast';
import { COOKIE_CONSENT_KEY, COOKIE_CONSENT_ACCEPTED_VALUE } from '@/src/constants/storage';
import { ShopInteractionsProvider } from '@/src/contexts/ShopInteractionsContext';
import { useAnnouncementBanners } from '@/src/hooks/useAnnouncementBanners';
import { AnnouncementProvider } from '@/src/contexts/AnnouncementContext';
import { useAppShellUi } from '@/src/hooks/useAppShellUi';
import { useCart } from '@/src/hooks/useCart';
import { useFavorites } from '@/src/hooks/useFavorites';
import { useHeaderCategories } from '@/src/hooks/useHeaderCategories';
import { useHeaderSearch } from '@/src/hooks/useHeaderSearch';
import { useSnapshotSync } from '@/src/hooks/useSnapshotSync';
import { writeLocalStorageIfChanged } from '@/src/utils/localStorage';
import { loadPublicDarkThemeStyles, PUBLIC_DARK_THEME_STORAGE_KEY } from '@/src/utils/publicDarkThemeStyles';

// import factory'leri ayri tutuluyor ki hem React.lazy hem de kullanici acmadan
// ONCE prefetch (chunk'i onceden indir) icin kullanilabilsin. MobileDrawer ve
// CartSidebar acilirken Suspense fallback'i (neredeyse tam genislikte beyaz panel +
// spinner) gosteriyordu; chunk onceden indirilince fallback hic gorunmeden aninda acilir.
const importCookieConsent = () => import('@/src/components/CookieConsent');
const importCartSidebar = () => import('@/src/components/cart/CartSidebar').then((m) => ({ default: m.CartSidebar }));
const importFooter = () => import('@/src/components/layout/Footer').then((m) => ({ default: m.Footer }));
const importFloatingWhatsAppButton = () => import('@/src/components/layout/FloatingWhatsAppButton').then((m) => ({ default: m.FloatingWhatsAppButton }));
const importMobileDrawer = () => import('@/src/components/layout/MobileDrawer').then((m) => ({ default: m.MobileDrawer }));

const CookieConsent = React.lazy(importCookieConsent);
const CartSidebar = React.lazy(importCartSidebar);
const Footer = React.lazy(importFooter);
const FloatingWhatsAppButton = React.lazy(importFloatingWhatsAppButton);
const MobileDrawer = React.lazy(importMobileDrawer);

// Prefetch yalnizca bir kez tetiklensin diye basit guard. import() zaten cache'li
// ama gereksiz cagriyi da onleriz.
let mobileDrawerPrefetched = false;
const prefetchMobileDrawer = () => {
  if (mobileDrawerPrefetched) return;
  mobileDrawerPrefetched = true;
  void importMobileDrawer().catch(() => {
    mobileDrawerPrefetched = false;
  });
};

const ANALYTICS_BOOTSTRAP_DELAY_MS = 8000;

function PanelLoadingFallback({ label, side }: { label: string; side: 'left' | 'right' }) {
  const panelPositionClass = side === 'right' ? 'right-0' : 'left-0';
  // Panel acilirken chunk henuz inmediyse gosterilir (prefetch sayesinde nadiren).
  // Bos beyaz blok yerine asil panel boyutunu (w-[min(88vw,360px)]) ve koyu ust
  // serit hissini taklit eden hafif bir iskelet -> "sayfa beyaz oldu" hissi olmaz.
  return (
    <div className={`fixed inset-0 z-[60] bg-stone-950/35 backdrop-blur-sm${side === 'left' ? ' mobile-drawer-backdrop' : ''}`} role="status" aria-live="polite" aria-label={label}>
      <div className={`absolute inset-y-0 ${panelPositionClass} flex w-[min(88vw,360px)] max-w-sm flex-col bg-white shadow-2xl shadow-stone-950/15${side === 'left' ? ' mobile-drawer-panel' : ''}`}>
        <div className="flex items-center justify-between bg-[#0a261d] px-4 py-4">
          <span className="h-5 w-28 rounded bg-white/15" aria-hidden="true" />
          <span className="h-10 w-10 shrink-0 rounded-full bg-white/10" aria-hidden="true" />
        </div>
        <div className="flex flex-1 flex-col gap-3 px-4 py-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="h-9 w-full animate-pulse rounded-xl bg-stone-100" aria-hidden="true" />
          ))}
        </div>
      </div>
    </div>
  );
}

const readPublicDarkThemePreference = () => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(PUBLIC_DARK_THEME_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

// <html> uzerindeki dark tema isaretini (FOUC fix icin inline script'in ekledigi
// 'public-dark-theme' class'i + kritik inline <style>) React state'iyle senkron
// tutar. Dark kapatilinca temizlenmezse inline kritik stilin html'e koydugu
// !important arka plan, light temada da sayfayi koyu birakir.
const syncDocumentDarkTheme = (isDark: boolean) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('public-dark-theme', isDark);
  if (!isDark) {
    document.getElementById('ilen-dark-critical')?.remove();
  }
};

function AnalyticsPageViewTracker() {
  useEffect(() => {
    let isCancelled = false;
    try {
      if (localStorage.getItem(COOKIE_CONSENT_KEY) !== COOKIE_CONSENT_ACCEPTED_VALUE) return;
    } catch {
      return;
    }
    const timeoutId = window.setTimeout(() => {
      void import('@/src/services/analytics')
        .then(async ({ initAnalytics, trackPageView }) => {
          await initAnalytics();
          if (!isCancelled) trackPageView(window.location.pathname + window.location.search);
        })
        .catch(() => {});
    }, ANALYTICS_BOOTSTRAP_DELAY_MS);
    return () => {
      isCancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, []);
  return null;
}

export default function PublicShellClient({ children }: { children: ReactNode }) {
  const disablePublicShellRemoteFetch = true;
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  // KRITIK: ilk render SUNUCU ile birebir ayni olmali (hydration). Sunucuda
  // window yok -> light tema render edilir; localStorage'daki dark tercihini
  // initializer'da okursak client ilk render'i dark olur -> server(light) !=
  // client(dark) -> React #418 hydration mismatch. Bu yuzden ilk deger HER ZAMAN
  // false; gercek tercih asagidaki useEffect ile hydration SONRASI uygulanir.
  const [isPublicDarkTheme, setIsPublicDarkTheme] = useState(false);

  const navCategories = useHeaderCategories(disablePublicShellRemoteFetch);
  const {
    headerRef,
    isScrolled,
    shouldLoadCookieConsent,
    shouldLoadFooter,
    shouldLoadPeripheralUi,
  } = useAppShellUi();
  const announcementValue = useAnnouncementBanners(disablePublicShellRemoteFetch);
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
  useSnapshotSync();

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
    cartToastMessage,
  } = useCart();
  const { favorites, toastMessage, toggleFavorite } = useFavorites();

  const handleAddToCart = React.useCallback<AddToCart>((product, quantity) => {
    addToCart(product, quantity);
  }, [addToCart]);

  const shopInteractionsState = React.useMemo(() => ({ favorites }), [favorites]);
  const shopInteractionsApi = React.useMemo(() => ({
    addToCart: handleAddToCart,
    toggleFavorite,
  }), [handleAddToCart, toggleFavorite]);

  const shouldUsePublicDarkTheme = isPublicDarkTheme;
  const navbarTheme = shouldUsePublicDarkTheme ? 'dark' : 'light';

  const togglePublicDarkTheme = React.useCallback(() => {
    setIsPublicDarkTheme((currentValue) => {
      const nextValue = !currentValue;
      if (nextValue) {
        void loadPublicDarkThemeStyles().catch(() => {});
      }
      try {
        writeLocalStorageIfChanged(PUBLIC_DARK_THEME_STORAGE_KEY, String(nextValue));
      } catch {
        // localStorage erisilemeyebilir (private mode / quota); tema yine de uygulanir.
      }
      window.dispatchEvent(new CustomEvent('themeChanged', { detail: { isDark: nextValue } }));
      return nextValue;
    });
  }, []);

  // PERF: Mobil menu chunk'ini bos zamanda (idle) onceden indir. Boylece kullanici
  // hamburger'a bastiginda Suspense fallback'i (beyaz panel + spinner) hic gorunmeden
  // menu aninda acilir. requestIdleCallback ile ilk yukleme/etkilesimi yavaslatmaz.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const ric = window.requestIdleCallback;
    if (typeof ric === 'function') {
      const id = ric(() => prefetchMobileDrawer(), { timeout: 3000 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timeoutId = window.setTimeout(prefetchMobileDrawer, 1800);
    return () => window.clearTimeout(timeoutId);
  }, []);

  // Hydration SONRASI: localStorage'daki dark tema tercihini oku ve uygula.
  // Mount'tan sonra calistigi icin (ilk render artik tamamlanmis) hydration
  // mismatch yaratmaz. Tercih dark ise state guncellenir, asagidaki stil
  // yukleme effect'i de tetiklenir.
  useEffect(() => {
    if (readPublicDarkThemePreference()) {
      setIsPublicDarkTheme(true);
    }
  }, []);

  useEffect(() => {
    // <html> isaretini state ile senkronla (toggle ile acma/kapama + inline
    // script'in pre-paint uyguladigi durumu React'in kontrolune al).
    syncDocumentDarkTheme(shouldUsePublicDarkTheme);
    if (!shouldUsePublicDarkTheme) return;
    void loadPublicDarkThemeStyles().catch(() => {});
  }, [shouldUsePublicDarkTheme]);

  return (
    <>
      <ChunkErrorGuard />
      <AnalyticsPageViewTracker />
      <div className={`app-shell-root flex min-h-screen flex-col font-sans transition-colors duration-300 ${shouldUsePublicDarkTheme ? 'public-dark-theme bg-[#141414] text-white' : 'bg-stone-50 text-stone-800'}`}>
        {toastMessage && <FavoriteToast message={toastMessage} />}
        {cartToastMessage && <CartToast message={cartToastMessage} />}

        <AnnouncementProvider value={announcementValue}>
          <AppHeader
            headerRef={headerRef}
            navbarTheme={navbarTheme}
            isScrolled={isScrolled}
            navCategories={navCategories}
            onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
            onPrefetchMobileMenu={prefetchMobileDrawer}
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
        </AnnouncementProvider>

        {isMobileMenuOpen && (
          <React.Suspense fallback={<PanelLoadingFallback side="left" label="Menü yükleniyor..." />}>
            <MobileDrawer
              categories={navCategories}
              onClose={() => setIsMobileMenuOpen(false)}
              showThemeToggle
              isDarkTheme={shouldUsePublicDarkTheme}
              onToggleDarkTheme={togglePublicDarkTheme}
            />
          </React.Suspense>
        )}

        <main id="main-content" className="public-page-surface flex-1 transition-colors duration-300">
          <ShopInteractionsProvider state={shopInteractionsState} api={shopInteractionsApi}>
            {children}
          </ShopInteractionsProvider>
        </main>

        {shouldLoadPeripheralUi && (
          <React.Suspense fallback={null}>
            <FloatingWhatsAppButton />
          </React.Suspense>
        )}

        {shouldLoadFooter && (
          <React.Suspense fallback={null}>
            <Footer />
          </React.Suspense>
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

        {shouldLoadCookieConsent && (
          <React.Suspense fallback={null}>
            <CookieConsent />
          </React.Suspense>
        )}
      </div>
    </>
  );
}
