import type { ReactNode } from 'react';
import PublicShellClient from './PublicShellClient';

// (public) route group — admin haricindeki tum sayfalar bu shell altinda render edilir.
// Header/Footer/CartSidebar/CookieConsent burada mount edilir.
// Tum children server component olarak kalabilir; shell client component'dir.

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <PublicShellClient>{children}</PublicShellClient>;
}
