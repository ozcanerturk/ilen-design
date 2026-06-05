'use client';

/**
 * react-router-dom -> Next.js navigation uyumluluk katmani.
 *
 * Legacy component'ler (AppHeader, Footer, NavLinks, ProductCard, home/*,
 * product-detail/*) hala `import { Link, useNavigate, ... } from 'react-router-dom'`
 * kullaniyor. Next App Router'da React Router yok; MemoryRouter ile sarmak
 * navigasyonu bozuyor (link tiklaninca tarayici URL'i degismiyor + hydration
 * mismatch / React #418).
 *
 * next.config.mjs'de webpack alias ile 'react-router-dom' bu module yonlendirilir.
 * Boylece tum legacy component'ler dokunulmadan Next router'i kullanir.
 *
 * Desteklenen API: Link, useNavigate, useLocation, useParams, useSearchParams.
 */

import NextLink from 'next/link';
import {
  usePathname,
  useRouter,
  useParams as useNextParams,
} from 'next/navigation';
import React, { forwardRef } from 'react';

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string | { pathname?: string; search?: string; hash?: string };
  replace?: boolean;
  state?: unknown;
  reloadDocument?: boolean;
  // Next'e ozel: Next App Router'in navigasyon SONRASI scroll'u kendi yonetmesini
  // (scroll-to-top / pozisyon geri yukleme) KAPATIR. Urunler gibi kalici layout +
  // window virtualizer iceren rotalarda Next'in scroll geri yuklemesi bizim manuel
  // scroll'umuzla yarisip "footer -> en ust -> footer" ziplamasi yaratiyordu;
  // scroll={false} verince scroll'un tek sahibi requestProductsScrollTop olur.
  scroll?: boolean;
};

const resolveTo = (to: LinkProps['to']): string => {
  if (typeof to === 'string') return to;
  const pathname = to.pathname ?? '';
  const search = to.search ?? '';
  const hash = to.hash ?? '';
  return `${pathname}${search}${hash}`;
};

// React Router <Link to="..."> -> Next <Link href="...">
export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, state, reloadDocument, scroll, ...rest },
  ref
) {
  const href = resolveTo(to);
  // state/replace/reloadDocument react-router'a ozel; Next Link'te karsiligi
  // yok veya farkli. Cogu kullanim sadece `to` kullaniyor. scroll, NextLink'e
  // dogrudan iletilir (default true; false verilince Next scroll'a dokunmaz).
  return <NextLink ref={ref} href={href} replace={replace} scroll={scroll} {...rest} />;
});

// React Router useNavigate -> Next router.push/replace.
// `scroll` react-router'da yok; Next'e ozel geriye-uyumlu bir ek. false verilirse
// Next navigasyonda sayfayi en uste KAYDIRMAZ (orn. urunler kategori degisimi —
// kalici liste korunurken scroll konumu da korunsun).
export function useNavigate() {
  const router = useRouter();
  return React.useCallback(
    (to: string | number, options?: { replace?: boolean; scroll?: boolean }) => {
      if (typeof to === 'number') {
        // navigate(-1) / navigate(1) gibi history navigasyonu
        if (to < 0) router.back();
        else router.forward();
        return;
      }
      const navOptions = options?.scroll === false ? { scroll: false } : undefined;
      if (options?.replace) router.replace(to, navOptions);
      else router.push(to, navOptions);
    },
    [router]
  );
}

// React Router useLocation -> Next pathname.
// NOT: useSearchParams() KULLANMIYORUZ — o, SSG prerender sirasinda Suspense
// boundary zorunlu kilip build'i patlatiyor (urun SSG sayfalari). search/hash
// degerlerini client'ta window.location'dan okuyoruz; server'da bos string.
export function useLocation() {
  const pathname = usePathname();
  const isClient = typeof window !== 'undefined';
  return {
    pathname: pathname ?? '/',
    search: isClient ? window.location.search : '',
    hash: isClient ? window.location.hash : '',
    state: null,
    key: 'default',
  };
}

// React Router useParams -> Next useParams
export function useParams<T extends Record<string, string | undefined>>(): T {
  return (useNextParams() ?? {}) as T;
}

// React Router useSearchParams -> [URLSearchParams, setter].
// Next useSearchParams() yerine window.location.search kullaniyoruz (SSG-safe).
// Cogu legacy kullanim sadece okuma yapiyor.
export function useSearchParams(): [URLSearchParams, (next: URLSearchParams) => void] {
  const router = useRouter();
  const pathname = usePathname();
  const isClient = typeof window !== 'undefined';
  const params = new URLSearchParams(isClient ? window.location.search : '');
  const setParams = (next: URLSearchParams) => {
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname ?? '/');
  };
  return [params, setParams];
}

// react-router-dom'dan import edilebilecek diger seyler icin no-op fallback'ler.
// (BrowserRouter/Routes/Route legacy kodda kullanilmiyorsa gerek yok ama
//  guvenli olsun diye basit gecisler ekliyoruz.)
export const BrowserRouter = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const MemoryRouter = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const Routes = ({ children }: { children: React.ReactNode }) => <>{children}</>;
export const Route = ({ element }: { element?: React.ReactNode }) => <>{element ?? null}</>;
export const Outlet = () => null;
export const NavLink = Link;

export default {
  Link,
  NavLink,
  useNavigate,
  useLocation,
  useParams,
  useSearchParams,
  BrowserRouter,
  MemoryRouter,
  Routes,
  Route,
  Outlet,
};
