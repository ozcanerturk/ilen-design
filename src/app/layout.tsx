import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.ilendesign.com'),
  title: {
    default: 'Doğal ve Özgün Tasarımlı Ahşap Saksılar',
    template: '%s | İlen Design',
  },
  description:
    'İlen Design; el işçiliği ahşap saksı, bahçe çiti ve doğal dış mekan tasarımlarını özel ölçü seçenekleriyle sunar.',
  applicationName: 'İlen Design',
  openGraph: {
    type: 'website',
    locale: 'tr_TR',
    siteName: 'İlen Design',
    images: ['/favicon/favicon-512x512.png'],
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-next: legacy <Seo> komponenti bu attribute'u gorunce no-op'a gecer.
    // Vite tarafinda data-next yoktur, Seo eski sekilde DOM'a meta yazar.
    <html lang="tr" data-next="1">
      <body>{children}</body>
    </html>
  );
}
