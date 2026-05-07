import React from 'react';
import type { NavbarTheme } from '../components/layout/appHeaderTypes';
import { writeLocalStorageIfChanged } from '../utils/localStorage';
import { runAfterPageSettled } from '../utils/runAfterCriticalPaint';

const VALID_NAVBAR_THEMES = ['light', 'dark', 'footer'] as const;
const NAVBAR_THEME_REFRESH_DELAY_MS = 3000;

const isNavbarTheme = (value: unknown): value is NavbarTheme =>
  typeof value === 'string' && (VALID_NAVBAR_THEMES as readonly string[]).includes(value);

const readCachedNavbarTheme = (): NavbarTheme | null => {
  try {
    const saved = localStorage.getItem('navbarTheme');
    if (isNavbarTheme(saved)) return saved;
  } catch {
    // ignore
  }

  return null;
};

export const useNavbarTheme = (disableRemoteFetch = false) => {
  const initialCachedNavbarTheme = React.useMemo(() => readCachedNavbarTheme(), []);
  const [navbarTheme, setNavbarTheme] = React.useState<NavbarTheme>(initialCachedNavbarTheme ?? 'light');
  const lastNavbarThemeUpdateRef = React.useRef(0);

  React.useEffect(() => {
    const applyNavbarTheme = (theme: unknown) => {
      if (!isNavbarTheme(theme)) return;
      lastNavbarThemeUpdateRef.current = Date.now();
      setNavbarTheme(theme);

      try {
        writeLocalStorageIfChanged('navbarTheme', theme);
      } catch {
        // ignore
      }
    };

    const handleNavbarThemeChanged = (event: Event) => {
      applyNavbarTheme((event as CustomEvent).detail);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'navbarTheme') {
        applyNavbarTheme(event.newValue);
      }
    };

    window.addEventListener('navbarThemeChanged', handleNavbarThemeChanged);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener('navbarThemeChanged', handleNavbarThemeChanged);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  React.useEffect(() => {
    if (initialCachedNavbarTheme || disableRemoteFetch) return;

    let isMounted = true;
    const requestStartedAt = Date.now();
    const cancel = runAfterPageSettled(() => {
      Promise.all([
        import('firebase/firestore/lite'),
        import('../services/firebaseDbLite'),
        import('../services/firebaseAppCheck'),
      ])
        .then(([{ doc, getDoc }, { dbLite }, { ensureAppCheck }]) =>
          ensureAppCheck().then(() => getDoc(doc(dbLite, 'settings', 'general')))
        )
        .then((docSnap) => {
          if (!isMounted || !docSnap.exists()) return;

          const data = docSnap.data();
          const theme = isNavbarTheme(data.navbarTheme) ? data.navbarTheme : 'light';
          // Storage/custom events are explicit local updates and should win over a delayed remote fetch,
          // including the rare case where both timestamps land in the same millisecond.
          if (lastNavbarThemeUpdateRef.current >= requestStartedAt) return;

          setNavbarTheme(theme);
          writeLocalStorageIfChanged('navbarTheme', theme);
        })
        .catch((error) => {
          if (import.meta.env.DEV) {
            console.warn('Navbar tema ayarı yüklenemedi:', error);
          }
        });
    }, NAVBAR_THEME_REFRESH_DELAY_MS);

    return () => {
      isMounted = false;
      cancel();
    };
  }, [disableRemoteFetch, initialCachedNavbarTheme]);

  return navbarTheme;
};
