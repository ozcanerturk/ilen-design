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
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
