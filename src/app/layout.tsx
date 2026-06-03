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

// DARK TEMA FOUC FIX (paint'ten ONCE calisir): dark tercih localStorage'da varsa
// <html>'e 'public-dark-theme' class'ini ve KRITIK arka plan/metin rengini ANINDA
// uygular. Asil dark stil (darkTheme.css) React mount'unda lazy yuklenir; o gelene
// kadarki bosluğu bu kucuk inline <style> doldurur -> acik tema flash'i olmaz.
// React DISI calisir (state'i render'da localStorage'dan okumak server(light) !=
// client(dark) -> React #418 hydration mismatch yaratirdi). React ilk render'i
// yine light cikar ama gorsel zaten dark oldugundan fark edilmez; hydration sonrasi
// state senkronlanir. Anahtar publicDarkThemeStyles.ts ile ayni ('homeDarkTheme').
// KRITIK arka plan stili: SADECE html/body/app-shell zemini degil, ekranin USTUNDE
// (above-the-fold) gorunup acik renk FLASH'i yaratan tum buyuk yuzeyleri de kapsar.
// Onceki surum yalnizca app-shell zeminini koyu yapiyordu; ANCAK urun kartlari
// (.product-card .bg-white), kategori paneli (.products-category-panel), .bg-stone-50/
// .bg-white section'lari ve .public-page-surface darkTheme.css (lazy, React mount'tan
// SONRA dinamik import) gelene kadar ACIK kaliyordu -> kullanicinin gordugu "once acik
// sonra koyu" flash'i. Bu yuzeyleri de pre-paint inline stille koyulastirip flash'i
// tamamen kaldiriyoruz. darkTheme.css gelince detaylari (kenarlik/golge/metin) inceltir.
const DARK_CRITICAL_CSS = [
  'html.public-dark-theme,html.public-dark-theme body,html.public-dark-theme .app-shell-root{background-color:#141414 !important;color:#fff !important;}',
  'html.public-dark-theme .public-page-surface{background-color:#141414 !important;}',
  'html.public-dark-theme .public-page-surface .bg-white,html.public-dark-theme .public-page-surface .bg-stone-50,html.public-dark-theme .public-page-surface .bg-stone-100{background-color:#1b1b1b !important;}',
  'html.public-dark-theme .public-page-surface>.bg-white,html.public-dark-theme .public-page-surface>.bg-stone-50,html.public-dark-theme .public-page-surface>.bg-stone-100,html.public-dark-theme .public-page-surface section.bg-white,html.public-dark-theme .public-page-surface section.bg-stone-50{background-color:#141414 !important;}',
  'html.public-dark-theme .product-card{background-color:#1b1b1b !important;border-color:rgba(255,255,255,0.08) !important;}',
  'html.public-dark-theme .product-card .bg-\\[\\#f4f1eb\\]{background-color:#232323 !important;}',
  'html.public-dark-theme .products-category-panel{background-color:#1b1b1b !important;border-color:rgba(255,255,255,0.1) !important;}',
  'html.public-dark-theme .product-card-category{color:#D4AF37 !important;}',
].join('');

const DARK_THEME_INIT_SCRIPT = `(function(){try{
if(localStorage.getItem('homeDarkTheme')!=='true')return;
var d=document.documentElement;
d.classList.add('public-dark-theme');
var s=document.createElement('style');
s.id='ilen-dark-critical';
s.textContent=${JSON.stringify(DARK_CRITICAL_CSS)};
document.head.appendChild(s);
}catch(e){}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-next: legacy <Seo> komponenti bu attribute'u gorunce no-op'a gecer.
    // Vite tarafinda data-next yoktur, Seo eski sekilde DOM'a meta yazar.
    <html lang="tr" data-next="1" suppressHydrationWarning>
      <head>
        {/* PERF: Inter (latin-ext) fontunu erken preload et. index.css'teki
            @font-face self-host woff2 + font-display:swap kullaniyor (iyi), ama
            preload olmadan tarayici fonti ancak CSS indirilip parse edilince
            kesfediyor -> metin once fallback fontla cizilip sonra Inter'e geciyor
            (FOUT + kucuk metin kaymasi). latin-ext varyantini onceliyoruz cunku
            Turkce karakterler (s/g/i/o/u/c) orada; latin-ext gelince Turkce
            metin tek seferde dogru fontla boyanir. crossOrigin: woff2 istekleri
            CORS-anonim modunda cekilir (font fetch zorunlulugu). */}
        <link
          rel="preload"
          href="/fonts/static/inter-latin-ext-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {/* PERF: Tum urun/banner gorselleri ayri bir origin'den
            (image-uploader.ilendesignn.workers.dev) geliyor. preconnect olmadan
            tarayici ilk <img> HTML'de gorunene kadar bu origin'e baglanmiyor;
            DNS + TCP + TLS handshake gorsel indirmesinden ONCE seri yasaniyor ve
            ozellikle mobil/yavas baglantida gorseller gec aciliyordu. preconnect
            ile baglanti HTML parse edilirken paralel kurulur -> ilk gorsel hazir
            baglantiyi bulur. crossOrigin: <img> istekleri anonim CORS modunda. */}
        <link
          rel="preconnect"
          href="https://image-uploader.ilendesignn.workers.dev"
          crossOrigin="anonymous"
        />
        <link rel="dns-prefetch" href="https://image-uploader.ilendesignn.workers.dev" />
        <script dangerouslySetInnerHTML={{ __html: HEADER_HEIGHT_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DARK_THEME_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
