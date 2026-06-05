'use client';

// AppHeader/Footer/NavLinks/CookieConsent legacy component'leri react-router-dom'dan
// Link/useNavigate/useLocation import ediyor. next.config.mjs'deki webpack alias
// bu import'lari src/app/_lib/react-router-next-shim.tsx'e yonlendirir; shim
// React Router API'lerini Next router uzerine kurar. Boylece MemoryRouter
// sarmaya gerek yok, gercek navigasyon ve dogru hydration calisir.
import React, { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { AddToCart } from '@/src/types';
import ChunkErrorGuard from '@/src/app/_lib/ChunkErrorGuard';
import { AppHeader } from '@/src/components/layout/AppHeader';
import { MobileDrawer } from '@/src/components/layout/MobileDrawer';
import { CartSidebar } from '@/src/components/cart/CartSidebar';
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
// ONCE prefetch (chunk'i onceden indir) icin kullanilabilsin.
const importCookieConsent = () => import('@/src/components/CookieConsent');
const importFooter = () => import('@/src/components/layout/Footer').then((m) => ({ default: m.Footer }));
const importFloatingWhatsAppButton = () => import('@/src/components/layout/FloatingWhatsAppButton').then((m) => ({ default: m.FloatingWhatsAppButton }));

const CookieConsent = React.lazy(importCookieConsent);
// CartSidebar EAGER (lazy degil): onceden React.lazy + Suspense fallback (sag panel
// iskeleti) idi. Sepete basinca chunk inene kadar iskelet gosterilip sonra GERCEK
// panel ile takas ediliyordu; iskelet (6 jenerik bar) ile gercek panel (urun
// satirlari + footer) yapisi farkli oldugu icin takas an'inda ic ICERIK ZIPLIYORDU
// (kullanicinin bildirdigi "menu icinde CLS"). CartSidebar'in tum bagimliliklari
// (useModalAccessibility, InlineIcons) zaten eager MobileDrawer/AppHeader ile ana
// pakette; eager almak bundle'a neredeyse hic agirlik katmaz ama fallback/takas'i
// TAMAMEN kaldirir -> sepet dogrudan sagdan kayar, ic ziplama yok.
const Footer = React.lazy(importFooter);
const FloatingWhatsAppButton = React.lazy(importFloatingWhatsAppButton);

// MobileDrawer EAGER (lazy degil): onceden React.lazy + Suspense fallback idi.
// Hamburger'a basinca chunk inene kadar fallback iskeleti (koyu ust + gri barlar)
// gosterilip sonra GERCEK drawer ile takas ediliyordu; bu takas drawer ICINDE
// gorsel ziplama ("CLS") gibi gorunuyordu (kullanici bildirdi + 3. ekran goruntusu).
// Drawer'in tum bagimliliklari (useModalAccessibility, BrandLogo, MobileNavLinks,
// InlineIcons) zaten AppHeader/NavLinks ile ana pakette; eager almak bundle'a
// neredeyse hicbir ek agirlik getirmez ama fallback/takas'i TAMAMEN kaldirir ->
// her acilista dogrudan gercek drawer soldan kayar, ic ziplama yok. Drawer artik
// eager oldugu icin prefetch'e gerek yok; AppHeader onPrefetchMobileMenu prop'u
// kirilmasin diye no-op birakildi.
const prefetchMobileDrawer = () => {};

const ANALYTICS_BOOTSTRAP_DELAY_MS = 8000;

const readPublicDarkThemePreference = () => {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(PUBLIC_DARK_THEME_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
};

// <html> uzerindeki dark tema isaretini (FOUC fix icin inline script'in pre-paint
// ekledigi 'public-dark-theme' class'i) React state'iyle senkron tutar. Dark
// stiller artik ana pakette statik ve bu class ile kapili; class kaldirilinca
// dark kurallar otomatik devre disi kalir (eski inline <style> temizligine gerek yok).
const syncDocumentDarkTheme = (isDark: boolean) => {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('public-dark-theme', isDark);
};

// SCROLL CLS + FOOTER FLASH FIX:
// Sorun: Next/tarayici, geri-ileri (back/forward) gezinmede ESKI scroll konumunu
// OTOMATIK geri yukluyordu. Ama urunler/kategori/portfolyo gibi sayfalardaki
// interaktif liste dynamic(ssr:false) ile ASENKRON mount oluyor; o gelene kadar
// sayfa kisa (yalnizca SSR ilk-satir + min-h-screen). Eski (asagi) scroll konumu
// bu KISA sayfaya uygulaninca:
//   - konum icerigin altina/footer'a dusuyor  -> "once footer flash" gorunur
//   - sonra liste mount olup sayfa uzayinca    -> her sey asagi kayar (CLS)
// Bu yuzden tarayici otomatik restorasyonunu KAPATIYORUZ (manual) ve her rota
// degisiminde sayfayi en uste aliyoruz. Kullanici tercihi: liste sayfalarinda
// geri donunce de HER ZAMAN en ustten basla (kayitli konum korunmaz).
//
// ISTISNA: Kalici urunler layout'unda kategori degisimi (/urunler <-> /urunler/[x])
// bileseni REMOUNT ETMEZ ve scroll'u BILEREK korur (handleCategoryChange ->
// scroll:false): kullanici filtreyi yerinde uygularken kaldigi yerde kalsin. Bu
// iki urunler-rotasi arasi gecisi en-uste-scroll'dan muaf tutariz; oradaki
// requestProductsScrollTop akisi kendi davranisini surdurur.
const isProductsListPath = (path: string) => path === '/urunler' || path.startsWith('/urunler/');

function ScrollRestorationController() {
  const pathname = usePathname();
  const previousPathnameRef = React.useRef<string | null>(null);

  // Tarayici otomatik scroll restorasyonunu KAPAT (manual). Bir kez yeter; mount'ta.
  useEffect(() => {
    if (typeof window === 'undefined' || !('scrollRestoration' in window.history)) return;
    const previous = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    return () => {
      try {
        window.history.scrollRestoration = previous;
      } catch {
        // best-effort geri alma
      }
    };
  }, []);

  // Her rota degisiminde en uste al. Istisnalar:
  //  - hash (#bolum) varsa: tarayici hash hedefine gitsin, ezme.
  //  - urunler-rotasi -> urunler-rotasi gecisi: kalici listede yerinde kategori
  //    filtresi; scroll korunsun (yukaridaki not).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = pathname;

    if (window.location.hash) return;
    if (
      previousPathname !== null &&
      isProductsListPath(previousPathname) &&
      isProductsListPath(pathname)
    ) {
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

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
  // mismatch yaratmaz. Tercih dark ise state guncellenir, asagidaki sync
  // effect'i bu yeni state ile tekrar tetiklenip <html>'i koyu birakir.
  useEffect(() => {
    if (readPublicDarkThemePreference()) {
      setIsPublicDarkTheme(true);
    }
  }, []);

  // KRITIK (flash fix): isPublicDarkTheme ilk render'da hydration guvenligi icin
  // HER ZAMAN false. Bu sync effect'i ILK mount'ta false ile calisip <html>'den
  // pre-paint script'in ekledigi .public-dark-theme class'ini bir frame
  // KALDIRIYORDU (donen dark-tema ziyaretcide duyuru bandi + nav "siyah -> bir an
  // yesil -> tekrar siyah" flash'i). Cozum: ILK calistirmada (mount) <html>
  // isaretine HIC dokunma; pre-paint durumu oldugu gibi korunur. Asil tercih
  // yukaridaki effect ile okununca: dark ise state degisip bu effect TEKRAR
  // tetiklenir ve class'i korur; light ise state degismez, effect tetiklenmez ama
  // pre-paint script zaten class eklememistir (dogru). Sonraki tetiklemeler
  // (kullanici toggle'i) her zaman gercek state'i uygular.
  const isFirstThemeSyncRef = React.useRef(true);
  useEffect(() => {
    if (isFirstThemeSyncRef.current) {
      isFirstThemeSyncRef.current = false;
      // Dark ise stilleri yine de hazirla (no-op loader); class'a dokunma.
      if (shouldUsePublicDarkTheme) void loadPublicDarkThemeStyles().catch(() => {});
      return;
    }
    syncDocumentDarkTheme(shouldUsePublicDarkTheme);
    if (!shouldUsePublicDarkTheme) return;
    void loadPublicDarkThemeStyles().catch(() => {});
  }, [shouldUsePublicDarkTheme]);

  return (
    <>
      <ChunkErrorGuard />
      <ScrollRestorationController />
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
          // EAGER drawer: Suspense/fallback YOK -> hamburger'a basinca gercek drawer
          // dogrudan soldan kayar (ic takas/ziplama yok).
          <MobileDrawer
            categories={navCategories}
            onClose={() => setIsMobileMenuOpen(false)}
            showThemeToggle
            isDarkTheme={shouldUsePublicDarkTheme}
            onToggleDarkTheme={togglePublicDarkTheme}
          />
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
          // EAGER cart: Suspense/fallback YOK -> sepete basinca gercek panel
          // dogrudan sagdan kayar (ic takas/ziplama yok).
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
