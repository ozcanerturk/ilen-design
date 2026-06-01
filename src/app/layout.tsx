import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.ilendesign.com'),
  title: {
    default: 'İlen Design - Doğal ve Özgün Ahşap Saksılar',
    template: '%s - İlen Design',
  },
  description:
    'İlen Design; el işçiliği ahşap saksı, bahçe çiti ve doğal dış mekan tasarımlarını özel ölçü seçenekleriyle sunar.',
  applicationName: 'İlen Design',
  // Favicon + manifest. Next, icons metadata'si olmadan favicon <link>'lerini
  // URETMEZ; eski Vite index.html'deki tam favicon setini buraya tasidik.
  // Dosyalar public/favicon/ + public/site.webmanifest altinda.
  icons: {
    icon: [
      // Gercek .ico dosyasi public/favicon.ico'da. /favicon.ico redirect route'u
      // (src/app/favicon.ico/route.ts) kaldirildi: 308 -> /favicon/favicon.svg
      // prerender'inda Cloudflare Worker host'u (localhost:3000) gomulup canlida
      // ERR_CONNECTION_REFUSED veriyordu. Statik dosyayi dogrudan servis ediyoruz.
      { url: '/favicon.ico', type: 'image/x-icon', sizes: '32x32' },
      { url: '/favicon/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/favicon/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/favicon/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicon/favicon-48x48.png', type: 'image/png', sizes: '48x48' },
      { url: '/favicon/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
    ],
    apple: [
      { url: '/favicon/apple-touch-icon.png', sizes: '180x180' },
    ],
  },
  manifest: '/site.webmanifest',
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

// CLS guard (paint'ten ONCE calisir): --app-header-height'i onceki ziyaretten
// cache'lenmis gercek deger ile set eder. Header (duyuru cubugu dahil) JS ile mount
// olup olculene kadar CSS default'u (78/106px) kullaniliyordu; gercek deger ~176-183px
// oldugundan, var degisince hero floor'u (calc(var + bannerHeight)) ve tum sayfalarin
// pt-[calc(var ...)] padding'i KAYIYORDU (ozellikle mobilde olculen ~98px). Cache'i
// erken uygulayinca donen ziyaretcide ilk paint dogru yukseklikle baslar -> shift yok.
// React DISI calisir (localStorage'i render'da okumak #418 yaratirdi); cache yoksa
// sessizce CSS default'a duser. Anahtar useAppShellUi.ts yazimi ile ayni format.
const HEADER_HEIGHT_INIT_SCRIPT = `(function(){try{
var d=document.documentElement;
var vp=window.matchMedia('(min-width: 768px)').matches?'desktop':'mobile';
var p='ilen:app-header-height:'+vp+':';
var v=localStorage.getItem(p+'banner')||localStorage.getItem(p+'plain');
var n=v?parseInt(v,10):0;
if(n>=48&&n<=220){d.style.setProperty('--app-header-height',n+'px');}
}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-next: legacy <Seo> komponenti bu attribute'u gorunce no-op'a gecer.
    // Vite tarafinda data-next yoktur, Seo eski sekilde DOM'a meta yazar.
    <html lang="tr" data-next="1" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HEADER_HEIGHT_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
