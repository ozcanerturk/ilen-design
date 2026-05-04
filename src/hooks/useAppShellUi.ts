import React from 'react';
import { runAfterCriticalPaint, runAfterPageSettled } from '../utils/runAfterCriticalPaint';

const COOKIE_CONSENT_KEY = 'cookie-consent';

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
  const [shouldLoadPeripheralUi, setShouldLoadPeripheralUi] = React.useState(false);
  const [isScrolled, setIsScrolled] = React.useState(() =>
    typeof window !== 'undefined' ? window.scrollY > 50 : false
  );
  const isScrolledRef = React.useRef(isScrolled);

  React.useEffect(() => {
    window.dispatchEvent(new Event('ilen:app-mounted'));
  }, []);

  React.useEffect(() => {
    if (hasCookieConsentChoice()) return;
    return runAfterPageSettled(() => {
      if (!hasCookieConsentChoice()) {
        setShouldLoadCookieConsent(true);
      }
    });
  }, []);

  React.useEffect(() => {
    return runAfterCriticalPaint(() => setShouldLoadPeripheralUi(true), 2600);
  }, []);

  React.useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;

      window.requestAnimationFrame(() => {
        const nextIsScrolled = window.scrollY > 50;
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

    const updateHeaderHeight = () => {
      document.documentElement.style.setProperty('--app-header-height', `${Math.ceil(header.offsetHeight)}px`);
    };

    updateHeaderHeight();
    const observer = new ResizeObserver(updateHeaderHeight);
    observer.observe(header);
    window.addEventListener('resize', updateHeaderHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeaderHeight);
    };
  }, []);

  return {
    headerRef,
    isScrolled,
    shouldLoadCookieConsent,
    shouldLoadPeripheralUi,
  };
};
