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
        className="fixed inset-0 bg-stone-900/60 z-50 backdrop-blur-sm lg:hidden"
      />
      <div
        className="fixed inset-y-0 left-0 w-[280px] bg-white z-50 shadow-2xl flex flex-col lg:hidden transition-colors duration-300"
      >
        <div className="p-6 border-b border-[#D4AF37]/30 flex justify-between items-center bg-[#0a261d]">
          <div className="flex flex-col items-center flex-1">
            <BrandLogo variant="drawer" darkSurface />
          </div>
          <button onClick={onClose} className="p-2 text-[#D4AF37]/70 hover:text-[#D4AF37] rounded-full hover:bg-white/10 transition-colors flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex flex-col p-6 gap-6 font-medium text-stone-700 text-lg">
          <MobileNavLinks onClose={onClose} categories={categories} />
        </div>
      </div>
    </>
  );
}
