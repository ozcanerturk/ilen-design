import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, Menu } from 'lucide-react';

const getCategoryPath = (cat: string) => `/urunler?kategori=${encodeURIComponent(cat)}`;

export type NavLinksProps = {
  categories?: string[];
  navbarTheme?: string;
  isScrolled?: boolean;
};

export type MobileNavLinksProps = {
  categories?: string[];
  onClose?: () => void;
};

export type MainNavItem = {
  label: string;
  to: string;
  exact?: boolean;
  matchPath?: string;
};

const MAIN_NAV_ITEMS: MainNavItem[] = [
  { label: 'ANA SAYFA', to: '/', exact: true },
  { label: 'ÜRÜNLER', to: '/urunler', matchPath: '/urun' },
  { label: 'PORTFOLYO', to: '/calismalarimiz' },
  { label: 'HAKKIMIZDA', to: '/hakkimizda' },
  { label: 'S.S.S.', to: '/sikca-sorulan-sorular' },
  { label: 'İLETİŞİM', to: '/iletisim' },
];

const getMainNavIsActive = (pathname: string, item: MainNavItem) => {
  if (item.exact) return pathname === item.to;
  if (item.matchPath) return pathname.startsWith(item.matchPath);
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
};

const getMainNavLinkClass = (isActive: boolean) =>
  `group relative flex h-full shrink-0 items-center justify-center text-[12px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500 ease-out ${
    isActive ? 'text-[#c09d2f]' : 'text-stone-500 hover:text-[#c09d2f] focus-visible:text-[#c09d2f]'
  }`;

const getMainNavUnderlineClass = (isActive: boolean) =>
  `pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-center bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-90 transition-transform duration-500 ease-out ${
    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
  }`;

export function ProjectNavLinks({ categories = [], navbarTheme: _navbarTheme = 'light', isScrolled = false }: NavLinksProps) {
  const location = useLocation();
  const productDropdownEnabled = false;

  if (isScrolled) {
    return null;
  }

  return (
    <div className="hidden h-[52px] overflow-visible border-t border-stone-100 bg-white/95 md:flex">
      <div className="relative mx-auto grid h-full w-full max-w-7xl grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-4 text-[12px] font-semibold uppercase tracking-[0.2em] text-stone-500 sm:px-6 lg:gap-8 lg:px-8">
        <div className="group/cat relative z-10 flex h-full items-center">
          <button
            type="button"
            className="relative flex h-full items-center gap-2 text-[12px] font-bold uppercase tracking-[0.15em] text-stone-600 transition-colors duration-300 hover:text-[#c09d2f] focus-visible:text-[#c09d2f] focus-visible:outline-none"
            aria-haspopup="true"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-stone-500 shadow-sm ring-1 ring-stone-100/80 transition-all duration-300 group-hover/cat:bg-[#D4AF37]/10 group-hover/cat:text-[#D4AF37] group-focus-within/cat:bg-[#D4AF37]/10 group-focus-within/cat:text-[#D4AF37]">
              <Menu className="h-3.5 w-3.5" strokeWidth={2.15} />
            </span>
            <span className="whitespace-nowrap transition-colors duration-300 group-hover/cat:text-[#c09d2f] group-focus-within/cat:text-[#c09d2f]">KATEGORİLER</span>
            <ChevronDown className="h-3 w-3 text-stone-500 transition-all duration-300 group-hover/cat:-rotate-180 group-hover/cat:text-[#c09d2f] group-focus-within/cat:-rotate-180 group-focus-within/cat:text-[#c09d2f]" />
            <span className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-90 transition-transform duration-500 ease-out group-hover/cat:scale-x-100 group-focus-within/cat:scale-x-100" />
          </button>

          <div className="invisible absolute left-0 top-full z-50 w-[252px] translate-y-4 pt-3 opacity-0 transition-all duration-500 ease-out group-hover/cat:visible group-hover/cat:translate-y-0 group-hover/cat:opacity-100 group-focus-within/cat:visible group-focus-within/cat:translate-y-0 group-focus-within/cat:opacity-100">
            <div className="relative overflow-hidden rounded-2xl border border-stone-100/90 bg-white/95 shadow-2xl shadow-stone-950/10 ring-1 ring-white/80 backdrop-blur-2xl">
              <div className="absolute left-0 top-0 h-[2px] w-full bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-95"></div>

              <div className="border-b border-stone-100/80 px-3 py-3 text-center">
                <Link
                  to="/urunler"
                  className="inline-block text-[11px] font-bold uppercase tracking-[0.18em] text-stone-500 transition-colors duration-300 hover:text-[#c09d2f]"
                >
                  Tümünü Gör
                </Link>
              </div>

              <div className="flex max-h-[420px] flex-col overflow-y-auto px-2 py-2">
                {categories?.map((category) => (
                  <Link
                    key={category}
                    to={getCategoryPath(category)}
                    className="group/item flex items-center justify-between rounded-xl px-3.5 py-3 transition-all duration-300 hover:bg-stone-50"
                  >
                    <span className="w-full truncate text-left text-[11px] font-bold uppercase tracking-[0.15em] text-stone-600 transition-colors duration-300 group-hover/item:text-[#D4AF37]">
                      {category}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 -translate-x-2 text-[#D4AF37] opacity-0 transition-all duration-300 group-hover/item:translate-x-0 group-hover/item:opacity-100" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="flex h-full min-w-0 items-center justify-end gap-4 lg:justify-center lg:gap-10 xl:gap-14">
          {MAIN_NAV_ITEMS.map((item) => {
            const isActive = getMainNavIsActive(location.pathname, item);

            if (productDropdownEnabled && (item.label === 'ÜRÜNLER' || item.label === 'Ürünler')) {
              return (
                <div key={item.label} className="group/urunler relative flex h-full shrink-0 items-center">
                  <Link to={item.to} className={getMainNavLinkClass(isActive)}>
                    <span className="whitespace-nowrap">{item.label}</span>
                    <span className={getMainNavUnderlineClass(isActive)}></span>
                  </Link>

                  {categories && categories.length > 0 && (
                    <div className="invisible absolute left-1/2 top-full z-50 w-[240px] -translate-x-1/2 translate-y-4 pt-3 opacity-0 transition-all duration-500 group-hover/urunler:visible group-hover/urunler:translate-y-0 group-hover/urunler:opacity-100">
                      <div className="relative overflow-hidden rounded-2xl border border-stone-100 bg-white/95 shadow-xl shadow-black/5 backdrop-blur-2xl dark:border-stone-800 dark:bg-stone-900/95 dark:shadow-[0_10px_40px_rgba(0,0,0,0.3)]">
                        <div className="absolute left-0 top-0 h-[2px] w-full bg-gradient-to-r from-[#D4AF37]/50 via-[#f7e089] to-[#D4AF37]/50 opacity-80"></div>

                        <div className="mb-2 border-b border-stone-100 px-4 py-3 text-center dark:border-stone-800/50">
                          <Link
                            to="/urunler"
                            className="inline-block text-[10px] font-bold uppercase tracking-widest text-stone-500 transition-colors hover:text-[#c09d2f] dark:text-stone-400 dark:hover:text-[#D4AF37]"
                          >
                            Tümünü Gör
                          </Link>
                        </div>

                        <div className="flex max-h-[420px] flex-col overflow-y-auto px-2 pb-2">
                          {categories.map((category) => (
                            <Link
                              key={category}
                              to={getCategoryPath(category)}
                              className="group/item flex items-center justify-between rounded-xl px-3 py-2.5 transition-all duration-300 hover:bg-stone-50 dark:hover:bg-stone-950/50"
                            >
                              <span className="w-full truncate text-left text-[11px] font-semibold uppercase tracking-[0.1em] text-stone-600 transition-colors group-hover/item:text-[#D4AF37] dark:text-stone-300">
                                {category}
                              </span>
                              <ChevronRight className="h-3.5 w-3.5 shrink-0 -translate-x-2 text-stone-300 opacity-0 transition-all duration-300 group-hover/item:translate-x-0 group-hover/item:text-[#D4AF37] group-hover/item:opacity-100 dark:text-stone-600" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link key={item.label} to={item.to} className={getMainNavLinkClass(isActive)}>
                <span className="whitespace-nowrap">{item.label}</span>
                <span className={getMainNavUnderlineClass(isActive)}></span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export { ProjectNavLinks as NavLinks };

export function MobileNavLinks({ categories = [], onClose }: MobileNavLinksProps) {
  const location = useLocation();

  return (
    <>
      {MAIN_NAV_ITEMS.map((item) => {
        const isActive = getMainNavIsActive(location.pathname, item);
        const showCategories = false;

        return (
          <div key={item.label} className="overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm">
            <Link
              to={item.to}
              onClick={onClose}
              className={`flex items-center justify-between rounded-xl px-4 py-3 transition-colors duration-200 ${
                isActive
                  ? 'bg-black text-[#D4AF37]'
                  : 'text-stone-700 hover:bg-stone-50 hover:text-black'
              }`}
            >
              <span className="text-sm font-bold uppercase tracking-[0.14em]">{item.label}</span>
              <ChevronRight className={`h-4 w-4 ${isActive ? 'text-[#D4AF37]' : 'text-stone-300'}`} />
            </Link>

            {showCategories && (
              <div className="border-t border-stone-100 bg-stone-50/60 px-2 py-2">
                <Link
                  to="/urunler"
                  onClick={onClose}
                  className="mb-1 flex items-center justify-between rounded-lg px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-stone-500 transition-colors hover:bg-white hover:text-[#D4AF37]"
                >
                  Tümünü Gör
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
                <div className="max-h-64 overflow-y-auto">
                  {categories.map((category) => (
                    <Link
                      key={category}
                      to={getCategoryPath(category)}
                      onClick={onClose}
                      className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold uppercase tracking-[0.1em] text-stone-500 transition-colors hover:bg-white hover:text-[#D4AF37]"
                    >
                      <span className="truncate">{category}</span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
