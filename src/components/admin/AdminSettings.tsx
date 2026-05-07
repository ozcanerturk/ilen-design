import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore/lite';
import { Settings, ShieldCheck, UserMinus, UserPlus } from 'lucide-react';
import { grantAdminClaim, revokeAdminClaim } from '../../services/adminClaims';
import { db } from '../../services/firebaseDb';
import { writeLocalStorageIfChanged } from '../../utils/localStorage';
import { showAdminToast } from '../ui/AdminToast';

type NavbarTheme = 'light' | 'dark' | 'footer';
type GeneralSettings = {
  navbarTheme?: NavbarTheme;
};

const UID_REGEX = /^[a-zA-Z0-9]{1,128}$/;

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

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Bilinmeyen bir hata oluştu.';

export default function AdminSettings() {
  const [navbarTheme, setNavbarTheme] = useState<NavbarTheme>(() => readCachedNavbarTheme() || 'light');
  const [isSavingNavbarTheme, setIsSavingNavbarTheme] = useState(false);
  const [adminUid, setAdminUid] = useState('');
  const [adminClaimAction, setAdminClaimAction] = useState<'grant' | 'revoke' | null>(null);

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
    } catch (error) {
      publishNavbarTheme(previousTheme);
      showAdminToast('Hata: ' + getErrorMessage(error), 'error');
    } finally {
      setIsSavingNavbarTheme(false);
    }
  };

  const handleAdminClaimSubmit = async (action: 'grant' | 'revoke') => {
    const uid = adminUid.trim();
    if (!UID_REGEX.test(uid)) {
      showAdminToast('Geçerli bir Firebase UID girin. UID 1-128 alfanümerik karakter olmalıdır.', 'warning');
      return;
    }

    setAdminClaimAction(action);

    try {
      const response = action === 'grant'
        ? await grantAdminClaim(uid)
        : await revokeAdminClaim(uid);

      showAdminToast(response.message || 'Admin yetkisi güncellendi.', 'success');
      setAdminUid('');
    } catch (error) {
      showAdminToast(`Admin yetkisi güncellenemedi: ${getErrorMessage(error)}`, 'error');
    } finally {
      setAdminClaimAction(null);
    }
  };

  return (
    <div className="mb-6 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(320px,0.9fr)]">
      <div className="rounded-xl border border-stone-100 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5 text-stone-600" aria-hidden="true" />
          <span className="text-sm font-semibold text-stone-700">Navbar Teması</span>
        </div>
        <div className="max-w-xs">
          <select
            value={navbarTheme}
            onChange={(event) => handleNavbarThemeChange(event.target.value as NavbarTheme)}
            disabled={isSavingNavbarTheme}
            className="block w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-2.5 text-sm font-medium text-stone-900 shadow-sm outline-none transition-colors hover:bg-stone-50 focus:border-[#D4AF37] focus:ring-[#D4AF37] disabled:cursor-wait disabled:opacity-70"
          >
            <option value="light">Açık</option>
            <option value="dark">Dark</option>
            <option value="footer">Footer</option>
          </select>
        </div>
      </div>

      <form
        className="rounded-xl border border-stone-100 bg-white p-6 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          void handleAdminClaimSubmit('grant');
        }}
      >
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">Admin Yetkisi</h2>
            <p className="mt-1 text-xs leading-5 text-stone-500">
              Firebase UID ile admin yetkisi verin veya kaldırın. Kendi yetkinizi kaldırma isteği backend tarafından reddedilir.
            </p>
          </div>
        </div>

        <label htmlFor="admin-claim-uid" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-500">
          Firebase UID
        </label>
        <input
          id="admin-claim-uid"
          type="text"
          value={adminUid}
          onChange={(event) => setAdminUid(event.target.value)}
          placeholder="Kullanıcı UID"
          autoComplete="off"
          spellCheck={false}
          className="block h-11 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-sm font-medium text-stone-900 outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
        />

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="submit"
            disabled={adminClaimAction !== null}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0A261D] px-3 text-sm font-bold text-white transition-colors hover:bg-[#12382c] disabled:cursor-wait disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {adminClaimAction === 'grant' ? 'Veriliyor...' : 'Yetki Ver'}
          </button>
          <button
            type="button"
            disabled={adminClaimAction !== null}
            onClick={() => {
              void handleAdminClaimSubmit('revoke');
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-bold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-wait disabled:opacity-60"
          >
            <UserMinus className="h-4 w-4" aria-hidden="true" />
            {adminClaimAction === 'revoke' ? 'Kaldırılıyor...' : 'Yetkiyi Kaldır'}
          </button>
        </div>
      </form>
    </div>
  );
}
