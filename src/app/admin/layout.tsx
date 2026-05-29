import type { Metadata } from 'next';
import type { ReactNode } from 'react';

// Admin sayfalari (public) shell'inin DISINDA. Header/Footer/Cart yok.
// Tum admin sayfalari client-side render, robots.txt'te zaten /admin disallow.

export const metadata: Metadata = {
  title: 'Yonetici Paneli | Ilen Design',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
