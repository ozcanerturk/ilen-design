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

const MOBILE_NAV_ITEMS: MainNavItem[] = [
  ...MAIN_NAV_ITEMS.slice(0, 5),
  { label: 'YORUMLAR', to: '/musteri-yorumlari' },
  MAIN_NAV_ITEMS[5],
];

const getMainNavIsActive = (pathname: string, item: MainNavItem) => {
  if (item.exact) return pathname === item.to;
  if (item.matchPath) return pathname.startsWith(item.matchPath);
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
};

const getMainNavLinkClass = (isActive: boolean, isDarkSurface = false) =>
  `group relative flex h-full shrink-0 items-center justify-center text-[11.5px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500 ease-out ${
    isActive
      ? 'text-[#c09d2f]'
      : isDarkSurface
        ? 'text-stone-300 hover:text-[#D4AF37] focus-visible:text-[#D4AF37]'
        : 'text-stone-500 hover:text-[#c09d2f] focus-visible:text-[#c09d2f]'
  }`;

const getMainNavUnderlineClass = (isActive: boolean) =>
  `pointer-events-none absolute bottom-0 left-0 h-[3px] w-full origin-center bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-100 transition-transform duration-600 ease-out ${
    isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
  }`;

export function ProjectNavLinks({ categories = [], navbarTheme = 'light', isScrolled = false }: NavLinksProps) {
  const location = useLocation();
  const productDropdownEnabled = false;
  const shouldShowCategoryNav = !location.pathname.startsWith('/urunler');
  const isFooterNavbar = navbarTheme === 'footer';
  const isDarkNavbar = navbarTheme === 'dark';
  const isDarkSurface = isFooterNavbar || isDarkNavbar;
  const navBarClass = isFooterNavbar
    ? 'border-[#D4AF37]/20 bg-[#0a261d]'
    : isDarkNavbar
      ? 'border-white/10 bg-stone-950'
      : 'border-stone-100 bg-white/95';
  const navTextClass = isDarkSurface ? 'text-stone-300' : 'text-stone-500';
  const categoryButtonClass = isDarkSurface
    ? 'text-stone-200 hover:text-[#D4AF37] focus-visible:text-[#D4AF37]'
    : 'text-stone-600 hover:text-[#c09d2f] focus-visible:text-[#c09d2f]';
  const categoryIconShellClass = isDarkSurface
    ? 'bg-white/10 text-stone-200 ring-white/10 group-hover/cat:bg-[#D4AF37]/15 group-hover/cat:text-[#D4AF37] group-focus-within/cat:bg-[#D4AF37]/15 group-focus-within/cat:text-[#D4AF37]'
    : 'bg-white text-stone-500 ring-stone-100/80 group-hover/cat:bg-[#D4AF37]/10 group-hover/cat:text-[#D4AF37] group-focus-within/cat:bg-[#D4AF37]/10 group-focus-within/cat:text-[#D4AF37]';
  const categoryChevronClass = isDarkSurface
    ? 'text-stone-300 group-hover/cat:text-[#D4AF37] group-focus-within/cat:text-[#D4AF37]'
    : 'text-stone-500 group-hover/cat:text-[#c09d2f] group-focus-within/cat:text-[#c09d2f]';
  const dropdownSurfaceClass = isDarkSurface
    ? 'border-white/10 bg-stone-950/95 shadow-black/30 ring-white/10'
    : 'border-stone-100/90 bg-white/95 shadow-stone-950/10 ring-white/80';
  const dropdownDividerClass = isDarkSurface ? 'border-white/10' : 'border-stone-100/80';
  const dropdownHeaderLinkClass = isDarkSurface
    ? 'text-stone-300 hover:text-[#D4AF37]'
    : 'text-stone-500 hover:text-[#c09d2f]';
  const dropdownItemClass = isDarkSurface ? 'hover:bg-white/10' : 'hover:bg-stone-50';
  const dropdownItemTextClass = isDarkSurface
    ? 'text-stone-200 group-hover/item:text-[#D4AF37]'
    : 'text-stone-600 group-hover/item:text-[#D4AF37]';

  if (isScrolled) {
    return null;
  }

  return (
    <div className={`hidden h-[52px] overflow-visible border-t transition-colors duration-300 md:flex ${navBarClass}`}>
      <div className={`relative mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-2 px-4 text-[11.5px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 sm:px-6 lg:gap-3 lg:px-8 xl:grid xl:grid-cols-[auto_minmax(0,1fr)] xl:gap-8 ${navTextClass}`}>
        <div className="group/cat relative z-10 flex h-full w-[168px] shrink-0 items-center justify-start md:ml-0 lg:w-[184px] xl:-ml-8">
          {shouldShowCategoryNav ? (
          <>
          <button
            type="button"
            className={`relative flex h-full items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.15em] transition-colors duration-300 focus-visible:outline-none ${categoryButtonClass}`}
            aria-haspopup="true"
          >
            <span className={`flex h-7 w-7 items-center justify-center rounded-full shadow-sm ring-1 transition-all duration-300 ${categoryIconShellClass}`}>
              <Menu className="h-4 w-4" strokeWidth={2.15} />
            </span>
            <span className="whitespace-nowrap transition-colors duration-300 group-hover/cat:text-[#c09d2f] group-focus-within/cat:text-[#c09d2f]">KATEGORİLER</span>
            <ChevronDown className={`h-3 w-3 transition-all duration-300 group-hover/cat:-rotate-180 group-focus-within/cat:-rotate-180 ${categoryChevronClass}`} />
            <span className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-full origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-90 transition-transform duration-500 ease-out group-hover/cat:scale-x-100 group-focus-within/cat:scale-x-100" />
          </button>

          <div className="invisible absolute left-0 top-full z-50 w-[252px] translate-y-4 pt-3 opacity-0 transition-all duration-500 ease-out group-hover/cat:visible group-hover/cat:translate-y-0 group-hover/cat:opacity-100 group-focus-within/cat:visible group-focus-within/cat:translate-y-0 group-focus-within/cat:opacity-100">
            <div className={`relative overflow-hidden rounded-2xl border shadow-2xl ring-1 backdrop-blur-2xl transition-colors duration-300 ${dropdownSurfaceClass}`}>
              <div className="absolute left-0 top-0 h-[2px] w-full bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-95"></div>

              <div className={`border-b px-3 py-3 text-center ${dropdownDividerClass}`}>
                <Link
                  to="/urunler"
                  className={`inline-block text-[11px] font-bold uppercase tracking-[0.18em] transition-colors duration-300 ${dropdownHeaderLinkClass}`}
                >
                  Tümünü Gör
                </Link>
              </div>

              <div className="flex max-h-[420px] flex-col overflow-y-auto px-2 py-2">
                {categories?.map((category) => (
                  <Link
                    key={category}
                    to={getCategoryPath(category)}
                    className={`group/item flex items-center justify-between rounded-xl px-3.5 py-3 transition-all duration-300 ${dropdownItemClass}`}
                  >
                    <span className={`w-full truncate text-left text-[11px] font-bold uppercase tracking-[0.15em] transition-colors duration-300 ${dropdownItemTextClass}`}>
                      {category}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 -translate-x-2 text-[#D4AF37] opacity-0 transition-all duration-300 group-hover/item:translate-x-0 group-hover/item:opacity-100" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
          </>
          ) : (
            <span className="block h-full w-full" aria-hidden="true" />
          )}
        </div>

        <div className="contents xl:flex xl:h-full xl:min-w-0 xl:-translate-x-20 xl:items-center xl:justify-center xl:gap-14">
          {MAIN_NAV_ITEMS.map((item) => {
            const isActive = getMainNavIsActive(location.pathname, item);

            if (productDropdownEnabled && (item.label === 'ÜRÜNLER' || item.label === 'Ürünler')) {
              return (
                <div key={item.label} className="group/urunler relative flex h-full shrink-0 items-center">
                  <Link to={item.to} className={getMainNavLinkClass(isActive, isDarkSurface)}>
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
              <Link key={item.label} to={item.to} className={getMainNavLinkClass(isActive, isDarkSurface)}>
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
      {MOBILE_NAV_ITEMS.map((item) => {
        const isActive = getMainNavIsActive(location.pathname, item);
        const showCategories = false;

        return (
          <div
            key={item.label}
            className="mobile-nav-item border-b border-stone-100 last:border-b-0"
            data-active={isActive}
          >
            <Link
              to={item.to}
              onClick={onClose}
              className={`mobile-nav-link group flex items-center justify-between px-1 py-4 transition-colors duration-200 ${
                isActive
                  ? 'text-[#c09d2f]'
                  : 'text-stone-700 hover:text-[#c09d2f]'
              }`}
            >
              <span className="text-[13px] font-bold uppercase tracking-[0.16em]">{item.label}</span>
              <ChevronRight className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 ${isActive ? 'text-[#D4AF37]' : 'text-stone-300 group-hover:text-[#D4AF37]'}`} />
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
