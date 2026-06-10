import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, Sun, X } from '../ui/InlineIcons';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { BrandLogo } from './BrandLogo';
import { MobileNavLinks } from './NavLinks';

type MobileDrawerProps = {
  categories: string[];
  onClose: () => void;
  showThemeToggle?: boolean;
  isDarkTheme?: boolean;
  onToggleDarkTheme?: () => void;
};

// Acilis/kapanis animasyon suresi (index.css .mobile-drawer-panel animation ile
// AYNI olmali). Kapanista panel once soldan disari kayar, sonra gercek onClose
// cagrilir -> simetrik "slider" hissi (aninda yok olmaz).
const DRAWER_ANIMATION_MS = 420;

export function MobileDrawer({
  categories,
  onClose,
  showThemeToggle = false,
  isDarkTheme = false,
  onToggleDarkTheme,
}: MobileDrawerProps) {
  const [isClosing, setIsClosing] = useState(false);
  // Aktif sekme: 'menu' (sayfa baglantilari) veya 'categories' (urun kategorileri).
  // Yalnizca secili sekmenin icerigi gosterilir.
  const [activeTab, setActiveTab] = useState<'menu' | 'categories'>('menu');
  const hasCategories = categories.length > 0;
  const closeTimeoutRef = useRef<number | null>(null);

  // Kapanis: slide-out animasyonunu oynat, bitince gercek onClose. Birden fazla
  // tetiklenmeyi (backdrop + X + Esc) guard'la (isClosing).
  const requestClose = useCallback(() => {
    setIsClosing((alreadyClosing) => {
      if (alreadyClosing) return true;
      if (closeTimeoutRef.current !== null) window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = window.setTimeout(() => {
        closeTimeoutRef.current = null;
        onClose();
      }, DRAWER_ANIMATION_MS);
      return true;
    });
  }, [onClose]);

  const drawerRef = useModalAccessibility<HTMLDivElement>({ onClose: requestClose });
  const [isThemeSyncing, setIsThemeSyncing] = useState(false);
  const themeSyncTimeoutRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (themeSyncTimeoutRef.current !== null) {
      window.clearTimeout(themeSyncTimeoutRef.current);
    }
    if (closeTimeoutRef.current !== null) {
      window.clearTimeout(closeTimeoutRef.current);
    }
  }, []);

  const handleThemeToggle = useCallback(() => {
    setIsThemeSyncing(true);
    onToggleDarkTheme?.();

    if (themeSyncTimeoutRef.current !== null) {
      window.clearTimeout(themeSyncTimeoutRef.current);
    }

    themeSyncTimeoutRef.current = window.setTimeout(() => {
      setIsThemeSyncing(false);
      themeSyncTimeoutRef.current = null;
    }, 120);
  }, [onToggleDarkTheme]);

  return (
    <>
      <div
        onClick={requestClose}
        aria-hidden="true"
        className={`mobile-drawer-backdrop fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-sm lg:hidden ${isClosing ? 'mobile-drawer-backdrop--closing' : ''}`}
      />
      <div
        ref={drawerRef}
        className={`mobile-drawer-panel fixed inset-y-0 left-0 z-50 flex w-[min(88vw,360px)] flex-col overflow-hidden bg-white shadow-2xl shadow-stone-950/15 transition-colors duration-300 lg:hidden ${isThemeSyncing ? 'mobile-drawer-panel--theme-syncing' : ''} ${isClosing ? 'mobile-drawer-panel--closing' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label="Mobil menü"
        tabIndex={-1}
      >
        <div className="mobile-drawer-header flex items-center justify-between border-b border-[#D4AF37]/20 bg-[#0a261d] px-4 py-4">
          <div className="min-w-0 pl-1">
            <BrandLogo variant="drawer" darkSurface={true} />
          </div>
          <button
            type="button"
            onClick={requestClose}
            className="mobile-drawer-close ml-3 inline-flex h-10 w-10 flex-shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/10 text-stone-200 shadow-sm transition-all duration-200 hover:border-[#D4AF37]/40 hover:text-[#c09d2f] hover:bg-white/15 active:scale-95"
            aria-label="Menuyu kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mobile-drawer-body flex-1 overflow-y-auto bg-white px-4 py-4">
          {showThemeToggle && (
            <button
              type="button"
              onClick={handleThemeToggle}
              className="mobile-drawer-theme-toggle mb-4 flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-left shadow-sm transition-all duration-200 hover:border-[#D4AF37]/45 hover:bg-white hover:opacity-80 active:scale-[0.99]"
              aria-label={isDarkTheme ? 'Açık temaya geç' : 'Koyu temaya geç'}
              aria-pressed={isDarkTheme}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className="mobile-drawer-theme-icon flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#0a261d] text-[#D4AF37]">
                  {isDarkTheme ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </span>
                <span className="min-w-0">
                  <span className="mobile-drawer-theme-title block text-[12px] font-black uppercase tracking-[0.16em] text-stone-800">
                    {isDarkTheme ? 'Açık tema' : 'Koyu tema'}
                  </span>
                  <span className="mobile-drawer-theme-subtitle mt-0.5 block text-xs font-medium text-stone-500">
                    {isDarkTheme ? 'Aydınlık görünüme geç' : 'Gece görünümüne geç'}
                  </span>
                </span>
              </span>
              <span className={`mobile-drawer-theme-switch relative h-6 w-11 shrink-0 cursor-pointer rounded-full border transition-colors duration-200 ${
                isDarkTheme ? 'border-[#D4AF37]/55 bg-[#D4AF37]/25' : 'border-stone-300 bg-white'
              }`}>
                <span className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full bg-[#D4AF37] shadow-sm transition-transform duration-200 ${
                  isDarkTheme ? 'translate-x-[22px]' : 'translate-x-1'
                }`} />
              </span>
            </button>
          )}

          {/* Sekmeler: Menü / Kategoriler. Aktif sekme alt cizgi + renkle belli olur.
              Kategori yoksa Kategoriler sekmesi gizlenir (bos sekme gosterilmez). */}
          <div className="mobile-drawer-tabs mb-3 grid grid-cols-2 rounded-xl border border-stone-200 bg-stone-50 p-1" role="tablist" aria-label="Menü sekmeleri">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'menu'}
              onClick={() => setActiveTab('menu')}
              className={`rounded-lg px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 ${
                activeTab === 'menu'
                  ? 'bg-[#0a261d] text-[#D4AF37] shadow-sm'
                  : 'text-stone-500 hover:text-[#0a261d]'
              }`}
            >
              Menü
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'categories'}
              onClick={() => hasCategories && setActiveTab('categories')}
              disabled={!hasCategories}
              className={`rounded-lg px-3 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors duration-200 ${
                activeTab === 'categories'
                  ? 'bg-[#0a261d] text-[#D4AF37] shadow-sm'
                  : hasCategories
                    ? 'text-stone-500 hover:text-[#0a261d]'
                    : 'cursor-not-allowed text-stone-300'
              }`}
            >
              Kategoriler
            </button>
          </div>
          <nav className="mobile-drawer-nav text-[15px] font-semibold text-stone-700" aria-label="Mobil menü">
            <MobileNavLinks onClose={onClose} categories={categories} view={hasCategories ? activeTab : 'menu'} />
          </nav>
        </div>
      </div>
    </>
  );
}
