import { X } from 'lucide-react';
import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { BrandLogo } from './BrandLogo';
import { MobileNavLinks } from './NavLinks';

type MobileDrawerProps = {
  categories: string[];
  onClose: () => void;
};

export function MobileDrawer({ categories, onClose }: MobileDrawerProps) {
  const drawerRef = useModalAccessibility<HTMLDivElement>({ onClose });

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className="mobile-drawer-backdrop fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-sm lg:hidden"
      />
      <div
        ref={drawerRef}
        className="mobile-drawer-panel fixed inset-y-0 left-0 z-50 flex w-[min(86vw,340px)] flex-col overflow-hidden border-r border-stone-100 bg-white shadow-xl shadow-stone-950/15 transition-colors duration-300 lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Mobil menü"
        tabIndex={-1}
      >
        <div className="mobile-drawer-header flex items-center justify-between border-b border-stone-100 bg-white px-5 py-5">
          <div className="min-w-0">
            <BrandLogo variant="drawer" />
          </div>
          <button
            onClick={onClose}
            className="mobile-drawer-close ml-3 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center text-stone-600 transition-colors duration-200 hover:text-[#c09d2f] active:scale-95"
            aria-label="Menuyu kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="mobile-drawer-body flex-1 overflow-y-auto bg-white px-6 py-5">
          <div className="mobile-drawer-kicker mb-2 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-stone-400">MENÜ</span>
            <span className="mobile-drawer-kicker-line ml-4 h-px flex-1 bg-stone-200" aria-hidden="true" />
          </div>
          <nav className="mobile-drawer-nav text-[15px] font-semibold text-stone-700" aria-label="Mobil menü">
            <MobileNavLinks onClose={onClose} categories={categories} />
          </nav>
        </div>
      </div>
    </>
  );
}
