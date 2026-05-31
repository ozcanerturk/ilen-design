import type { ReactNode } from 'react';
import PublicShellClient from './PublicShellClient';

// (public) route group — admin haricindeki tum sayfalar bu shell altinda render edilir.
// Header/Footer/CartSidebar/CookieConsent burada mount edilir.
// Tum children server component olarak kalabilir; shell client component'dir.

// CACHE: `revalidate` BILEREK verilmiyor. revalidate=3600 sayfalari ISR yapiyordu;
// ISR kalici bir incremental cache store ister, OpenNext'te tanimli olmayinca her
// istek Worker'da yeniden SSR render ediliyor ve free plan CPU limiti asilinca
// Error 1102 cikiyordu (bkz open-next.config.ts). revalidate olmadan sayfalar TAM
// STATIK: staticAssetsIncrementalCache prerender HTML'i ASSETS'ten servis eder,
// per-istek SSR olmaz. Icerik tazeligi admin "Canliya Yayinla" -> tam yeniden build
// + deploy (ASSETS tazelenir, deploy.yml zone cache'i purge eder) ile saglanir.

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicShellClient>{children}</PublicShellClient>;
}
