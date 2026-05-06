import { X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { MobileNavLinks } from './NavLinks';

type MobileDrawerProps = {
  categories: string[];
  onClose: () => void;
};

export function MobileDrawer({ categories, onClose }: MobileDrawerProps) {
  return (
    <>
      <div
        onClick={onClose}
        className="fixed inset-0 z-50 bg-stone-950/35 backdrop-blur-sm lg:hidden"
      />
      <div
        className="fixed inset-y-0 left-0 z-50 flex w-[min(86vw,340px)] flex-col overflow-hidden border-r border-stone-100 bg-white shadow-xl shadow-stone-950/15 transition-colors duration-300 lg:hidden"
      >
        <div className="flex items-center justify-between border-b border-stone-100 bg-white px-4 py-4">
          <div className="min-w-0">
            <BrandLogo variant="drawer" />
          </div>
          <button
            onClick={onClose}
            className="ml-3 inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-stone-200 bg-stone-50 text-stone-700 transition-all duration-200 hover:border-[#D4AF37]/40 hover:bg-white hover:text-black active:scale-95"
            aria-label="Menuyu kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto bg-stone-50/70 p-4">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-stone-400">MENU</span>
            <span className="ml-3 h-px flex-1 bg-stone-200/80" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-2 text-[15px] font-semibold text-stone-700">
            <MobileNavLinks onClose={onClose} categories={categories} />
          </div>
        </div>
      </div>
    </>
  );
}
