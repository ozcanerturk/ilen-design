'use client';

/**
 * Proje navigasyon primitifleri (Next.js navigation uzerine ince katman).
 *
 * Dogrudan next/link + next/navigation KULLANMIYORUZ cunku davranislar
 * bilincli ozellestirildi:
 *  - Link: `to` prop'u (string veya {pathname,search,hash}) + `scroll={false}`
 *    destegi. Urunler gibi kalici layout + window virtualizer iceren rotalarda
 *    Next'in navigasyon sonrasi scroll geri yuklemesi manuel scroll ile
 *    yarisip "footer -> en ust -> footer" ziplamasi yaratiyordu; scroll={false}
 *    verilince scroll'un tek sahibi requestProductsScrollTop olur.
 *  - useLocation/useSearchParams: Next useSearchParams() KULLANMIYORUZ — o,
 *    SSG prerender sirasinda Suspense boundary zorunlu kilip build'i patlatiyor
 *    (urun SSG sayfalari). search/hash client'ta window.location'dan okunur;
 *    server'da bos string.
 *  - useNavigate: navigate(-1)/navigate(1) history adimlari + replace/scroll
 *    secenekleriyle router.push/replace sarmalayicisi.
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
  // Next App Router'in navigasyon SONRASI scroll'u kendi yonetmesini
  // (scroll-to-top / pozisyon geri yukleme) KAPATIR (default true).
  scroll?: boolean;
};

const resolveTo = (to: LinkProps['to']): string => {
  if (typeof to === 'string') return to;
  const pathname = to.pathname ?? '';
  const search = to.search ?? '';
  const hash = to.hash ?? '';
  return `${pathname}${search}${hash}`;
};

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, scroll, ...rest },
  ref
) {
  const href = resolveTo(to);
  return <NextLink ref={ref} href={href} replace={replace} scroll={scroll} {...rest} />;
});

// router.push/replace sarmalayicisi. `scroll: false` verilirse Next navigasyonda
// sayfayi en uste KAYDIRMAZ (orn. urunler kategori degisimi — kalici liste
// korunurken scroll konumu da korunsun).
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

// pathname + search/hash. search/hash SSG-safe: server'da bos string.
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

export function useParams<T extends Record<string, string | undefined>>(): T {
  return (useNextParams() ?? {}) as T;
}

// [URLSearchParams, setter]. Next useSearchParams() yerine window.location.search
// (SSG-safe, Suspense boundary gerektirmez). Cogu kullanim sadece okuma yapiyor.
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
