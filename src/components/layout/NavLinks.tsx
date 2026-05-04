import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Minus, Plus } from 'lucide-react';
import { getCategoryPath } from '../../utils/seo';

type NavLinksProps = {
  categories?: string[];
  navbarTheme?: string;
  isScrolled?: boolean;
};

export function NavLinks({ categories = [], navbarTheme = 'light', isScrolled = false }: NavLinksProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const location = useLocation();
  const isFooterTheme = navbarTheme === 'footer';
  const isDarkNavbar = navbarTheme === 'dark';
  const isDarkSurface = isFooterTheme || isDarkNavbar;

  const getLinkClass = (path: string, exact = false) => {
    const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
    if (isDarkSurface) {
      return `transition-colors ${isActive ? 'text-[#D4AF37]' : 'text-stone-100 hover:text-[#D4AF37]'}`;
    }

    return `transition-colors ${isActive ? 'text-[#c09d2f]' : 'hover:text-[#c09d2f]'}`;
  };

  return (
    <div className={`hidden lg:flex flex-1 items-center justify-center gap-6 xl:gap-8 text-[15px] xl:text-[16px] font-medium ${isDarkSurface ? 'text-stone-100' : 'text-stone-600'}`}>
      <Link to="/" className={getLinkClass('/', true)}>Ana Sayfa</Link>

      <div
        className="relative group"
        onMouseEnter={() => setIsDropdownOpen(true)}
        onMouseLeave={() => setIsDropdownOpen(false)}
      >
        <Link to="/urunler" className={`py-4 flex items-center gap-1 h-full ${getLinkClass('/urun')}`}>
          Ürünler
        </Link>

        {isDropdownOpen && categories.length > 0 && (
          <div
            className={`absolute top-full left-1/2 -translate-x-1/2 mt-0 w-56 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden z-50 py-3 ${
              navbarTheme === 'footer'
                ? (isScrolled ? 'bg-[#0a261d]/95 border border-[#D4AF37]/20' : 'bg-[#0a261d] border border-[#D4AF37]/20')
                : navbarTheme === 'dark'
                  ? (isScrolled ? 'bg-stone-950/95 border border-stone-800' : 'bg-stone-950 border border-stone-800')
                  : (isScrolled ? 'bg-white/95 border border-stone-200/50' : 'bg-white border border-stone-200/50')
            }`}
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-80" />

            <div className="px-4 pb-2 mb-2 border-b border-stone-100">
              <Link
                to="/urunler"
                className={`text-xs font-bold uppercase tracking-widest transition-colors inline-block ${isDarkSurface ? 'text-[#D4AF37]/80 hover:text-[#D4AF37]' : 'text-stone-400 hover:text-[#c09d2f]'}`}
              >
                TÜMÜNÜ GÖR
              </Link>
            </div>

            <div className="flex flex-col px-2">
              {categories.map((category) => (
                <Link
                  key={category}
                  to={getCategoryPath(category)}
                  className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isDarkSurface ? 'text-stone-100 hover:bg-white/10 hover:text-[#D4AF37]' : 'text-stone-600 hover:bg-stone-50 hover:text-[#0a261d]'}`}
                >
                  <span>{category}</span>
                  <span className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-[#D4AF37]">
                    &rarr;
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <Link to="/calismalarimiz" className={getLinkClass('/calismalarimiz')}>Çalışmalarımız</Link>
      <Link to="/hakkimizda" className={getLinkClass('/hakkimizda')}>Hakkımızda</Link>
      <Link to="/iletisim" className={getLinkClass('/iletisim')}>İletişim</Link>
    </div>
  );
}

export function MobileNavLinks({ onClose, categories = [] }: { onClose: () => void; categories?: string[] }) {
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const location = useLocation();

  const getLinkClass = (path: string, exact = false) => {
    const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
    return `text-left py-2 border-b border-stone-100 transition-colors ${isActive ? 'text-[#c09d2f]' : 'hover:text-[#c09d2f]'}`;
  };

  return (
    <>
      <Link to="/" onClick={onClose} className={getLinkClass('/', true)}>Ana Sayfa</Link>

      <div className="flex flex-col border-b border-stone-100">
        <div className="flex items-center justify-between">
          <Link to="/urunler" onClick={onClose} className={`flex-1 py-2 text-left transition-colors ${location.pathname.startsWith('/urun') ? 'text-[#c09d2f]' : 'hover:text-[#c09d2f]'}`}>
            Ürünler
          </Link>
          {categories.length > 0 && (
            <button
              onClick={() => setIsProductsOpen(!isProductsOpen)}
              className="p-2 text-stone-500 hover:text-[#c09d2f]"
            >
              {isProductsOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </button>
          )}
        </div>

        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${isProductsOpen && categories.length > 0 ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col pl-4 gap-2 pb-2">
              {categories.map((category) => (
                <Link
                  key={category}
                  to={getCategoryPath(category)}
                  onClick={onClose}
                  className={`py-1 text-xs transition-colors ${location.pathname === getCategoryPath(category) ? 'text-[#c09d2f]' : 'text-stone-500 hover:text-[#c09d2f]'}`}
                >
                  {category}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Link to="/calismalarimiz" onClick={onClose} className={getLinkClass('/calismalarimiz')}>Çalışmalarımız</Link>
      <Link to="/favoriler" onClick={onClose} className={`text-left py-2 border-b border-stone-100 flex items-center justify-between transition-colors ${location.pathname.startsWith('/favoriler') ? 'text-[#c09d2f]' : 'hover:text-[#c09d2f]'}`}>Favoriler <Heart className="w-4 h-4" /></Link>
      <Link to="/hakkimizda" onClick={onClose} className={getLinkClass('/hakkimizda')}>Hakkımızda</Link>
      <Link to="/iletisim" onClick={onClose} className={`text-left py-2 transition-colors ${location.pathname.startsWith('/iletisim') ? 'text-[#c09d2f]' : 'hover:text-[#c09d2f]'}`}>İletişim</Link>
    </>
  );
}
