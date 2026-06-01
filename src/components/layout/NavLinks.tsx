import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronRight, Menu, Moon, Sun } from '../ui/InlineIcons';
import { CONTACT_INSTAGRAM_URL } from '../../constants/contact';
import { PRODUCTS_MOBILE_NAV_SCROLL_KEY } from '../../constants/storage';
import { getCategoryPath } from '../../utils/seo';
import { InstagramIcon } from './BrandLogo';

export type NavLinksProps = {
  categories?: string[];
  navbarTheme?: string;
  isScrolled?: boolean;
  showThemeToggle?: boolean;
  isDarkTheme?: boolean;
  onToggleDarkTheme?: () => void;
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
  { label: 'PORTFOLYO', to: '/calismalarimiz' },
  { label: 'HAKKIMIZDA', to: '/hakkimizda' },
  { label: 'YORUMLAR', to: '/musteri-yorumlari' },
  { label: 'S.S.S.', to: '/sikca-sorulan-sorular' },
  { label: 'İLETİŞİM', to: '/iletisim' },
];

const MOBILE_NAV_ITEMS: MainNavItem[] = [
  { label: 'ANA SAYFA', to: '/', exact: true },
  { label: 'ÜRÜNLER', to: '/urunler' },
  { label: 'PORTFOLYO', to: '/calismalarimiz' },
  { label: 'HAKKIMIZDA', to: '/hakkimizda' },
  { label: 'YORUMLAR', to: '/musteri-yorumlari' },
  { label: 'S.S.S.', to: '/sikca-sorulan-sorular' },
  { label: 'İLETİŞİM', to: '/iletisim' },
];

const getMainNavIsActive = (pathname: string, item: MainNavItem) => {
  if (item.exact) return pathname === item.to;
  if (item.matchPath) return pathname.startsWith(item.matchPath);
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
};

const getMainNavLinkClass = (isActive: boolean, isDarkSurface = false) =>
  `group relative flex h-full shrink-0 items-center justify-center text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors duration-300 ease-out lg:text-[11px] lg:tracking-[0.16em] xl:text-[11.5px] xl:tracking-[0.2em] ${isActive
    ? 'text-[#c09d2f]'
    : isDarkSurface
      ? 'text-stone-300 hover:text-[#D4AF37] focus-visible:text-[#D4AF37]'
      : 'text-stone-500 hover:text-[#c09d2f] focus-visible:text-[#c09d2f]'
  }`;

const getMainNavUnderlineClass = (isActive: boolean) =>
  `pointer-events-none absolute bottom-0 left-0 h-[3px] w-full origin-center bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-100 transition-transform duration-600 ease-out ${isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
  }`;

export function ProjectNavLinks({
  categories = [],
  navbarTheme = 'light',
  isScrolled = false,
  showThemeToggle = false,
  isDarkTheme = false,
  onToggleDarkTheme,
}: NavLinksProps) {
  const location = useLocation();
  const shouldShowCategoryNav = !location.pathname.startsWith('/urunler');
  const isFooterNavbar = navbarTheme === 'footer';
  const isDarkNavbar = navbarTheme === 'dark';
  const isNavbarSurfaceDark = true;
  const isDropdownSurfaceDark = isDarkNavbar || isFooterNavbar || isDarkTheme;
  const navBarClass = isDarkNavbar
    ? 'border-white/10 bg-stone-950'
    : 'border-[#D4AF37]/20 bg-[#0a261d]';
  const navTextClass = isNavbarSurfaceDark ? 'text-stone-300' : 'text-stone-500';
  const categoryButtonClass = isNavbarSurfaceDark
    ? 'border-white/15 bg-white/[0.03] text-stone-100 hover:border-[#D4AF37]/35 hover:bg-white/[0.06] hover:text-[#D4AF37] focus-visible:border-[#D4AF37]/35 focus-visible:text-[#D4AF37]'
    : 'border-stone-200/80 bg-white/80 text-stone-700 hover:border-[#D4AF37]/35 hover:bg-white hover:text-[#c09d2f] focus-visible:border-[#D4AF37]/35 focus-visible:text-[#c09d2f]';
  const categoryIconShellClass = isNavbarSurfaceDark
    ? 'text-stone-200 group-hover/cat:text-[#D4AF37] group-focus-within/cat:text-[#D4AF37]'
    : 'text-stone-600 group-hover/cat:text-[#D4AF37] group-focus-within/cat:text-[#D4AF37]';
  const categoryChevronClass = isNavbarSurfaceDark
    ? 'text-stone-300 group-hover/cat:text-[#D4AF37] group-focus-within/cat:text-[#D4AF37]'
    : 'text-stone-500 group-hover/cat:text-[#c09d2f] group-focus-within/cat:text-[#c09d2f]';
  const dropdownSurfaceClass = isDropdownSurfaceDark
    ? 'border-white/10 bg-stone-950/95 shadow-black/30 ring-white/10'
    : 'border-stone-200/50 bg-white/95 shadow-stone-950/10 ring-white/80';
  const dropdownDividerClass = isDropdownSurfaceDark ? 'border-white/10' : 'border-stone-100/80';
  const dropdownHeaderLinkClass = isDropdownSurfaceDark
    ? 'text-stone-300 hover:text-[#D4AF37]'
    : 'text-stone-600 hover:text-[#c09d2f]';
  const dropdownItemClass = isDropdownSurfaceDark ? 'hover:bg-white/10' : 'hover:bg-stone-50';
  const dropdownItemTextClass = isDropdownSurfaceDark
    ? 'text-stone-200 group-hover/item:text-[#D4AF37]'
    : 'text-stone-700 group-hover/item:text-[#c09d2f]';
  const actionButtonClass = isNavbarSurfaceDark
    ? 'text-stone-200 hover:bg-white/10 hover:text-[#D4AF37]'
    : 'text-stone-600 hover:bg-stone-100 hover:text-[#c09d2f]';
  const categoryLinks = React.useMemo(() => (
    categories.map((category) => (
      <Link
        key={category}
        to={getCategoryPath(category)}
        className={`group/item flex items-center justify-between rounded-xl px-3.5 py-3 transition-all duration-300 ${dropdownItemClass}`}
      >
        <span className={`w-full truncate text-left text-[12px] font-semibold normal-case tracking-normal transition-colors duration-300 ${dropdownItemTextClass}`}>
          {category}
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0 -translate-x-2 text-[#D4AF37] opacity-0 transition-all duration-300 group-hover/item:translate-x-0 group-hover/item:opacity-100" />
      </Link>
    ))
  ), [categories, dropdownItemClass, dropdownItemTextClass]);
  const mainNavLinks = React.useMemo(() => (
    MAIN_NAV_ITEMS.map((item) => {
      const isActive = getMainNavIsActive(location.pathname, item);

      return (
        <Link key={item.label} to={item.to} className={getMainNavLinkClass(isActive, isNavbarSurfaceDark)}>
          <span className="whitespace-nowrap">{item.label}</span>
          <span className={getMainNavUnderlineClass(isActive)}></span>
        </Link>
      );
    })
  ), [isNavbarSurfaceDark, location.pathname]);

  return (
    <div
      data-app-header-sub-nav
      className={`hidden border-y md:flex ${navBarClass}`}
      style={{
        height: isScrolled ? 0 : 52,
        overflow: isScrolled ? 'hidden' : 'visible',
        borderTopWidth: isScrolled ? 0 : 1,
        borderBottomWidth: isScrolled ? 0 : 1,
        transform: isScrolled ? 'translate3d(0, -100%, 0)' : 'translate3d(0, 0, 0)',
        opacity: isScrolled ? 0 : 1,
        transition: 'transform 220ms cubic-bezier(0.4, 0, 0.2, 1), opacity 180ms ease-out',
        willChange: 'transform, opacity',
        pointerEvents: isScrolled ? 'none' : 'auto',
      }}
      inert={isScrolled ? true : undefined}
    >
      <div className={`relative mx-auto grid h-full w-full max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 text-[11.5px] font-semibold uppercase tracking-[0.2em] transition-colors duration-300 sm:px-5 lg:gap-4 lg:px-8 xl:gap-8 xl:px-0 ${navTextClass}`}>
        <div className="group/cat relative z-10 flex h-full w-[146px] shrink-0 items-center justify-start md:ml-0 lg:w-[168px] xl:w-[184px]">
          {shouldShowCategoryNav ? (
            <>
              <button
                type="button"
                className={`relative flex h-10 items-center gap-2.5 rounded-md border px-4 text-[10.5px] font-bold uppercase tracking-[0.12em] shadow-sm transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/35 lg:text-[11.5px] lg:tracking-[0.15em] ${categoryButtonClass}`}
                aria-haspopup="true"
              >
                <span className={`flex h-5 w-5 items-center justify-center transition-colors duration-300 ${categoryIconShellClass}`}>
                  <Menu className="h-5 w-5" strokeWidth={2.2} />
                </span>
                <span className="whitespace-nowrap transition-colors duration-300 group-hover/cat:text-[#c09d2f] group-focus-within/cat:text-[#c09d2f]">ÜRÜNLER</span>
                <ChevronDown className={`h-3 w-3 transition-all duration-300 group-hover/cat:-rotate-180 group-focus-within/cat:-rotate-180 ${categoryChevronClass}`} />
                <span className="pointer-events-none absolute bottom-0 left-0 h-[3px] w-full origin-center scale-x-0 bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent opacity-90 transition-transform duration-300 ease-out group-hover/cat:scale-x-100 group-focus-within/cat:scale-x-100" />
              </button>

              <div className="invisible absolute left-0 top-full z-50 w-[252px] translate-y-4 pt-3 opacity-0 transition-all duration-150 ease-out group-hover/cat:visible group-hover/cat:translate-y-0 group-hover/cat:opacity-100 group-hover/cat:duration-300 group-focus-within/cat:visible group-focus-within/cat:translate-y-0 group-focus-within/cat:opacity-100 group-focus-within/cat:duration-300">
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
                    {categoryLinks}
                  </div>
                </div>
              </div>
            </>
          ) : (
            <span className="block h-full w-full" aria-hidden="true" />
          )}
        </div>

        <div className="flex h-full min-w-0 items-center justify-center gap-5 min-[900px]:gap-6 lg:gap-7 xl:gap-12 2xl:gap-14">
          {mainNavLinks}
        </div>

        <div className="flex h-full shrink-0 items-center justify-end gap-1">
          <a
            href={CONTACT_INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${actionButtonClass}`}
            aria-label="Instagram hesabını aç"
          >
            <InstagramIcon className="h-5 w-5" />
          </a>

          {showThemeToggle && onToggleDarkTheme && (
            <button
              type="button"
              onClick={onToggleDarkTheme}
              className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${actionButtonClass}`}
              aria-label={isDarkTheme ? 'Açık temaya geç' : 'Koyu temaya geç'}
              aria-pressed={isDarkTheme}
            >
              {isDarkTheme ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export const NavLinks = React.memo(ProjectNavLinks);

export function MobileNavLinks({ onClose, categories = [] }: MobileNavLinksProps) {
  const location = useLocation();
  const [isProductsOpen, setIsProductsOpen] = React.useState(false);
  const requestProductsScrollTop = React.useCallback(() => {
    if (typeof window === 'undefined') return;

    try {
      window.sessionStorage.setItem(PRODUCTS_MOBILE_NAV_SCROLL_KEY, '1');
    } catch {
      // Best-effort scroll restoration hint.
    }

    const scrollTop = () => window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    scrollTop();
    window.requestAnimationFrame(scrollTop);
    window.setTimeout(scrollTop, 140);
  }, []);
  const handleProductsLinkClick = React.useCallback(() => {
    requestProductsScrollTop();
    onClose?.();
  }, [onClose, requestProductsScrollTop]);
  const toggleProductsMenu = React.useCallback(() => {
    setIsProductsOpen((current) => !current);
  }, []);
  const categoryLinks = React.useMemo(() => (
    categories.map((category) => (
      <Link
        key={category}
        to={getCategoryPath(category)}
        onClick={handleProductsLinkClick}
        className="block py-2.5 px-3 text-[12px] font-semibold normal-case tracking-normal text-stone-600 hover:text-[#c09d2f] transition-colors"
      >
        {category}
      </Link>
    ))
  ), [categories, handleProductsLinkClick]);

  return (
    <>
      {MOBILE_NAV_ITEMS.map((item) => {
        const isActive = getMainNavIsActive(location.pathname, item);

        if (item.label === 'ÜRÜNLER' && categories.length > 0) {
          return (
            <div
              key={item.label}
              className="mobile-nav-item border-b border-stone-100 py-0.5 last:border-b-0 flex flex-col"
              data-active={isActive}
            >
              <button
                type="button"
                onClick={toggleProductsMenu}
                aria-expanded={isProductsOpen}
                className={`mobile-nav-link group w-full flex items-center justify-between rounded-xl px-3 py-3.5 transition-colors duration-200 ${isActive
                    ? 'bg-[#D4AF37]/10 text-[#c09d2f]'
                    : 'text-stone-700 hover:bg-stone-50 hover:text-[#c09d2f]'
                  }`}
              >
                <span className="text-[13px] font-bold uppercase tracking-[0.16em]">{item.label}</span>
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isProductsOpen ? '-rotate-180' : ''} ${isActive ? 'text-[#D4AF37]' : 'text-stone-300 group-hover:text-[#D4AF37]'}`} />
              </button>
              
              <div
                className={`mobile-nav-products-submenu flex flex-col overflow-hidden transition-opacity duration-150 ease-out ${
                  isProductsOpen ? 'mt-1 opacity-100' : 'hidden opacity-0'
                }`}
              >
                <div className="flex flex-col pl-4 pr-2 pb-2">
                  <Link
                    to="/urunler"
                    onClick={handleProductsLinkClick}
                    className="block py-2.5 px-3 text-[11px] font-bold uppercase tracking-[0.15em] text-stone-600 hover:text-[#c09d2f] transition-colors"
                  >
                    Tümünü Gör
                  </Link>
                  {categoryLinks}
                </div>
              </div>
            </div>
          );
        }

        return (
          <div
            key={item.label}
            className="mobile-nav-item border-b border-stone-100 py-0.5 last:border-b-0"
            data-active={isActive}
          >
            <Link
              to={item.to}
              onClick={onClose}
              className={`mobile-nav-link group flex items-center justify-between rounded-xl px-3 py-3.5 transition-colors duration-200 ${isActive
                  ? 'bg-[#D4AF37]/10 text-[#c09d2f]'
                  : 'text-stone-700 hover:bg-stone-50 hover:text-[#c09d2f]'
                }`}
            >
              <span className="text-[13px] font-bold uppercase tracking-[0.16em]">{item.label}</span>
              <ChevronRight className={`h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 ${isActive ? 'text-[#D4AF37]' : 'text-stone-300 group-hover:text-[#D4AF37]'}`} />
            </Link>

          </div>
        );
      })}
    </>
  );
}
