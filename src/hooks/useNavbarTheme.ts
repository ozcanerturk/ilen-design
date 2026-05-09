import React from 'react';
import type { NavbarTheme } from '../components/layout/appHeaderTypes';
import {
  DEFAULT_NAVBAR_THEME,
  fetchFirestoreHomepageSnapshot,
  isHomepageNavbarTheme,
  onHomepageSnapshotCached,
  readCachedHomepageSnapshot,
  snapshotNavbarTheme,
} from '../services/homepageSnapshot';
import { writeLocalStorageIfChanged } from '../utils/localStorage';

const readCachedNavbarTheme = (): NavbarTheme | null => {
  try {
    const saved = localStorage.getItem('navbarTheme');
    if (isHomepageNavbarTheme(saved)) return saved;
  } catch {
    // ignore
  }

  return null;
};

export const useNavbarTheme = (disableRemoteFetch = false) => {
  const initialCachedNavbarTheme = React.useMemo(() => readCachedNavbarTheme(), []);
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialSnapshotNavbarTheme = React.useMemo(
    () => isHomepageNavbarTheme(initialSnapshot?.navbarTheme) ? snapshotNavbarTheme(initialSnapshot) : null,
    [initialSnapshot]
  );
  const [navbarTheme, setNavbarTheme] = React.useState<NavbarTheme>(
    initialSnapshotNavbarTheme ?? initialCachedNavbarTheme ?? DEFAULT_NAVBAR_THEME
  );
  const lastNavbarThemeUpdateRef = React.useRef(0);

  React.useEffect(() => {
    const applyNavbarTheme = (theme: unknown) => {
      if (!isHomepageNavbarTheme(theme)) return;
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

    const unsubscribeSnapshot = onHomepageSnapshotCached((snapshot) => {
      if (isHomepageNavbarTheme(snapshot.navbarTheme)) {
        applyNavbarTheme(snapshot.navbarTheme);
      }
    });

    window.addEventListener('navbarThemeChanged', handleNavbarThemeChanged);
    window.addEventListener('storage', handleStorage);

    return () => {
      unsubscribeSnapshot();
      window.removeEventListener('navbarThemeChanged', handleNavbarThemeChanged);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  React.useEffect(() => {
    if (disableRemoteFetch) return;

    let isMounted = true;
    const requestStartedAt = Date.now();

    const applyRemoteTheme = (theme: unknown) => {
      if (!isMounted) return true;
      if (!isHomepageNavbarTheme(theme)) return false;
      // Storage/custom events are explicit local updates and should win over remote fetch,
      // including the rare case where both timestamps land in the same millisecond.
      if (lastNavbarThemeUpdateRef.current >= requestStartedAt) return true;

      setNavbarTheme(theme);
      writeLocalStorageIfChanged('navbarTheme', theme);
      return true;
    };

    fetchFirestoreHomepageSnapshot(true)
      .then((snapshot) => {
        if (applyRemoteTheme(snapshot?.navbarTheme)) return null;

        return Promise.all([
          import('firebase/firestore/lite'),
          import('../services/firebaseDbLite'),
          import('../services/firebaseAppCheck'),
        ])
          .then(([{ doc, getDoc }, { dbLite }, { ensureAppCheck }]) =>
            ensureAppCheck().then(() => getDoc(doc(dbLite, 'settings', 'general')))
          );
      })
      .then((docSnap) => {
        if (!docSnap || !isMounted || !docSnap.exists()) return;
        const data = docSnap.data();
        applyRemoteTheme(data.navbarTheme ?? DEFAULT_NAVBAR_THEME);
      })
      .catch((error) => {
        if (import.meta.env.DEV) {
          console.warn('Navbar tema ayarı yüklenemedi:', error);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [disableRemoteFetch]);

  return navbarTheme;
};
