import React, { useState, useEffect } from 'react';
import { db } from '../../services/firebaseDb';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Settings } from 'lucide-react';
import { writeLocalStorageIfChanged } from '../../utils/localStorage';
import { showAdminToast } from '../ui/AdminToast';

type NavbarTheme = 'light' | 'dark' | 'footer';
type GeneralSettings = {
  navbarTheme?: NavbarTheme;
};

const isNavbarTheme = (value: unknown): value is NavbarTheme =>
  value === 'light' || value === 'dark' || value === 'footer';

let cachedGeneralSettings: GeneralSettings | null = null;
let generalSettingsPromise: Promise<GeneralSettings | null> | null = null;

const readCachedNavbarTheme = () => {
  try {
    const cachedTheme = localStorage.getItem('navbarTheme');
    return isNavbarTheme(cachedTheme) ? cachedTheme : null;
  } catch {
    return null;
  }
};

const loadGeneralSettings = () => {
  if (cachedGeneralSettings) {
    return Promise.resolve(cachedGeneralSettings);
  }

  if (!generalSettingsPromise) {
    generalSettingsPromise = getDoc(doc(db, 'settings', 'general'))
      .then((docSnap) => {
        const data = docSnap.exists() ? docSnap.data() : {};
        const settings: GeneralSettings = {
          navbarTheme: isNavbarTheme(data.navbarTheme) ? data.navbarTheme : undefined,
        };
        cachedGeneralSettings = settings;
        return settings;
      })
      .catch((err) => {
        generalSettingsPromise = null;
        throw err;
      });
  }

  return generalSettingsPromise;
};

export default function AdminSettings() {
  const [navbarTheme, setNavbarTheme] = useState<NavbarTheme>(() => readCachedNavbarTheme() || 'light');
  const [isSavingNavbarTheme, setIsSavingNavbarTheme] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await loadGeneralSettings();
        if (settings?.navbarTheme) {
          setNavbarTheme(settings.navbarTheme);
        }
      } catch (err) {
        console.error('Ayarlar yüklenemedi', err);
      }
    };
    loadSettings();
  }, []);

  const publishNavbarTheme = (theme: NavbarTheme) => {
    setNavbarTheme(theme);

    try {
      writeLocalStorageIfChanged('navbarTheme', theme);
      window.dispatchEvent(new CustomEvent('navbarThemeChanged', { detail: theme }));
    } catch {
      // Local preview sync is best-effort; Firestore remains the source of truth.
    }
  };

  const handleNavbarThemeChange = async (theme: NavbarTheme) => {
    const previousTheme = navbarTheme;

    publishNavbarTheme(theme);
    setIsSavingNavbarTheme(true);

    try {
      await setDoc(doc(db, 'settings', 'general'), { navbarTheme: theme, updatedAt: serverTimestamp() }, { merge: true });
      cachedGeneralSettings = { ...(cachedGeneralSettings || {}), navbarTheme: theme };
      generalSettingsPromise = Promise.resolve(cachedGeneralSettings);
    } catch (err: any) {
      publishNavbarTheme(previousTheme);
      showAdminToast('Hata: ' + err.message);
    } finally {
      setIsSavingNavbarTheme(false);
    }
  };

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-stone-100 overflow-hidden p-6 flex flex-wrap gap-4 items-center">
      <div className="flex items-center gap-2 mr-4">
        <Settings className="w-5 h-5 text-stone-600" />
        <span className="text-sm font-medium text-stone-600">Navbar Teması:</span>
      </div>
      <div className="flex-1 min-w-[200px] max-w-xs">
        <select
          value={navbarTheme}
          onChange={(e) => handleNavbarThemeChange(e.target.value as NavbarTheme)}
          disabled={isSavingNavbarTheme}
          className="bg-white border border-stone-200 text-stone-900 text-sm rounded-lg focus:ring-[#D4AF37] focus:border-[#D4AF37] block w-full p-2.5 outline-none shadow-sm cursor-pointer hover:bg-stone-50 transition-colors font-medium disabled:cursor-wait disabled:opacity-70"
        >
          <option value="light">Açık</option>
          <option value="dark">Dark</option>
          <option value="footer">Footer</option>
        </select>
      </div>
    </div>
  );
}
