import React from 'react';
import { COOKIE_CONSENT_KEY } from '../constants/storage';
import { APP_HEADER_SUB_NAV_HEIGHT } from '../components/layout/appHeaderTypes';
import { runAfterCriticalPaint, runAfterPageSettled } from '../utils/runAfterCriticalPaint';

const COOKIE_CONSENT_IDLE_DELAY_MS = 18000;
const FOOTER_IDLE_DELAY_MS = 1200;
const PERIPHERAL_UI_IDLE_DELAY_MS = 2600;
// v2: v1 anahtarlari scroll'dayken olculen DARALTILMIS (52px eksik) yuksekligi
// icerebiliyordu (alt-nav collapse bug'i). Versiyonu artirarak eski zehirli
// degerleri komple yok sayiyoruz; cache yokken init script CSS default'a duser
// ve default'lar tam yukseklige esit oldugu icin ilk paint yine dogru olur.
// layout.tsx HEADER_HEIGHT_INIT_SCRIPT ile AYNI prefix kullanilmali.
const APP_HEADER_HEIGHT_CACHE_PREFIX = 'ilen:app-header-height:v2';

const hasCookieConsentChoice = () => {
  try {
    return localStorage.getItem(COOKIE_CONSENT_KEY) !== null;
  } catch {
    return true;
  }
};

export const useAppShellUi = () => {
  const headerRef = React.useRef<HTMLDivElement | null>(null);
  const [shouldLoadCookieConsent, setShouldLoadCookieConsent] = React.useState(false);
  const [shouldLoadFooter, setShouldLoadFooter] = React.useState(false);
  const [shouldLoadPeripheralUi, setShouldLoadPeripheralUi] = React.useState(false);
  // Hydration: ilk render sunucu ile ayni olmali (window.scrollY initializer'da
  // okunursa, scroll edilmis sayfa yenilenince client ilk render'i true olur ->
  // server(false) != client(true) -> #418). Ilk deger sabit false; gercek scroll
  // durumu asagidaki scroll effect'inde mount'ta handleScroll() ile set edilir.
  const [isScrolled, setIsScrolled] = React.useState(false);
  const isScrolledRef = React.useRef(isScrolled);

  React.useEffect(() => {
    window.dispatchEvent(new Event('ilen:app-mounted'));
  }, []);

  React.useEffect(() => {
    if (hasCookieConsentChoice()) return;

    let hasRequestedConsent = false;
    const requestConsent = () => {
      if (hasRequestedConsent || hasCookieConsentChoice()) return;
      hasRequestedConsent = true;
      setShouldLoadCookieConsent(true);
    };

    const cancelIdleFallback = runAfterPageSettled(requestConsent, COOKIE_CONSENT_IDLE_DELAY_MS);
    const interactionEvents = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;
    const handleFirstInteraction = () => {
      cancelIdleFallback();
      requestConsent();
    };

    interactionEvents.forEach((eventName) => {
      window.addEventListener(eventName, handleFirstInteraction, { passive: true, once: true });
    });

    return () => {
      cancelIdleFallback();
      interactionEvents.forEach((eventName) => {
        window.removeEventListener(eventName, handleFirstInteraction);
      });
    };
  }, []);

  React.useEffect(() => {
    return runAfterCriticalPaint(() => setShouldLoadFooter(true), FOOTER_IDLE_DELAY_MS);
  }, []);

  React.useEffect(() => {
    return runAfterCriticalPaint(() => setShouldLoadPeripheralUi(true), PERIPHERAL_UI_IDLE_DELAY_MS);
  }, []);

  React.useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;

      window.requestAnimationFrame(() => {
        const scrollY = window.scrollY;
        const nextIsScrolled = isScrolledRef.current
          ? scrollY > 20
          : scrollY > 80;
        if (isScrolledRef.current !== nextIsScrolled) {
          isScrolledRef.current = nextIsScrolled;
          setIsScrolled(nextIsScrolled);
        }
        ticking = false;
      });
      ticking = true;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  React.useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let frameId = 0;
    let lastHeaderHeight = 0;

    const writeCachedHeaderHeight = (height: number) => {
      try {
        const viewportKey = window.matchMedia('(min-width: 768px)').matches ? 'desktop' : 'mobile';
        const bannerKey = header.dataset.hasBannerReserve === 'true' ? 'banner' : 'plain';
        localStorage.setItem(`${APP_HEADER_HEIGHT_CACHE_PREFIX}:${viewportKey}:${bannerKey}`, String(height));
      } catch {
        // Header measurement cache is an optional CLS guard.
      }
    };

    // CLS FIX (KRITIK): NavLinks alt navigasyonu scroll'da 52px -> 0 collapse
    // oluyor. Eskiden header.offsetHeight dogrudan --app-header-height'e ve
    // localStorage cache'ine yaziliyordu; scroll'dayken olculen KISA deger
    // cache'lenince, sayfa yenilendiginde pre-paint init script ilk paint'i
    // 52px eksik baslatiyor, hydration tam yuksekligi olcunce TUM icerik 52px
    // asagi kayiyordu (anasayfa/urunler/urun-detay/blog'da bildirilen CLS;
    // Playwright ile dogrulandi: shift=0.031-0.033, +52px). Cozum: collapse
    // edilen kismi GERI EKLEYIP var'i her zaman TAM (acik) yukseklik olarak
    // tutmak. Boylece var scroll sirasinda da degismez (scroll-collapse'in
    // sayfa padding'ini oynatmasi da biter). display:none (mobil) durumunda
    // alt nav zaten yerlesimde yok -> telafi eklenmez.
    const measureFullHeaderHeight = () => {
      let height = header.offsetHeight;
      const subNav = header.querySelector<HTMLElement>('[data-app-header-sub-nav]');
      if (subNav && getComputedStyle(subNav).display !== 'none') {
        height += Math.max(0, APP_HEADER_SUB_NAV_HEIGHT - subNav.offsetHeight);
      }
      return Math.ceil(height);
    };

    const updateHeaderHeight = () => {
      frameId = 0;
      // Sticky elemanlar (urunler kategori sidebar'i vb.) collapse edilmis
      // gercek header yuksekligini izlesin diye AYRI canli degisken: layout
      // padding'leri stabil --app-header-height'i, sticky offset'ler ise
      // --app-header-offset'i kullanir.
      document.documentElement.style.setProperty('--app-header-offset', `${Math.ceil(header.offsetHeight)}px`);

      const nextHeaderHeight = measureFullHeaderHeight();
      if (nextHeaderHeight === lastHeaderHeight) return;

      lastHeaderHeight = nextHeaderHeight;
      document.documentElement.style.setProperty('--app-header-height', `${nextHeaderHeight}px`);
      if (nextHeaderHeight >= 48 && nextHeaderHeight <= 220) {
        writeCachedHeaderHeight(nextHeaderHeight);
      }
    };

    const scheduleHeaderHeightUpdate = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(updateHeaderHeight);
    };

    updateHeaderHeight();
    const observer = new ResizeObserver(scheduleHeaderHeightUpdate);
    observer.observe(header);
    window.addEventListener('resize', scheduleHeaderHeightUpdate);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      observer.disconnect();
      window.removeEventListener('resize', scheduleHeaderHeightUpdate);
    };
  }, []);

  return {
    headerRef,
    isScrolled,
    shouldLoadCookieConsent,
    shouldLoadFooter,
    shouldLoadPeripheralUi,
  };
};
