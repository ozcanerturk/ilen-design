import type { ReactNode } from 'react';
import PublicShellClient from './PublicShellClient';

// (public) route group — admin haricindeki tum sayfalar bu shell altinda render edilir.
// Header/Footer/CartSidebar/CookieConsent burada mount edilir.
// Tum children server component olarak kalabilir; shell client component'dir.

// CACHE: revalidate verilmezse OpenNext SSG sayfalara `s-maxage=31536000` (1 yil)
// koyuyordu. Deploy sonrasi zone cache purge KACARSA (deploy.yml purge adimi en kotu
// senaryoda sessiz gecebilir) eski HTML edge'de cok uzun kalabiliyordu. 1 saatlik
// revalidate ile OpenNext stale-while-revalidate uretir: purge kacsa bile sayfa en
// fazla 1 saat bayat kalir, arka planda tazelenir. Icerik degisiklikleri zaten
// admin "Canliya Yayinla" -> deploy ile aninda yeniden build oluyor.
export const revalidate = 3600;

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicShellClient>{children}</PublicShellClient>;
}
