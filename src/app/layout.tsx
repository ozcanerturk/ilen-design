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
    // 1200x630 markali paylasim gorseli (kare favicon paylasim kartlarinda
    // zayif gorunuyordu). Sayfalar kendi ogImage'ini verirse bunu ezer.
    images: ['/og-default.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
  },
  // Yandex Webmaster dogrulamasi. Next bunu <head>'e
  // <meta name="yandex-verification" content="..."> olarak render eder.
  // HTML dosyasi yontemi OpenNext'in .html strip eden 307 redirect'i +
  // Cloudflare'in body'e challenge-platform <script>'u enjekte etmesi yuzunden
  // "invalid content" veriyordu; meta tag bu pipeline'dan etkilenmiyor.
  verification: {
    yandex: '5b2eb9b0d0abd679',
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
var p='ilen:app-header-height:v2:'+vp+':';
var v=localStorage.getItem(p+'banner')||localStorage.getItem(p+'plain');
var n=v?parseInt(v,10):0;
if(n>=48&&n<=220){d.style.setProperty('--app-header-height',n+'px');}
}catch(e){}})();`;

// DARK TEMA FOUC FIX (paint'ten ONCE calisir): dark tercih localStorage'da varsa
// <html>'e 'public-dark-theme' class'ini ANINDA ekler. Asil dark stiller artik
// ANA CSS paketinde (globals.css -> @import "../darkTheme.css"), .public-dark-theme
// ile kapili ve BLOKLAYAN; bu class ilk paint'ten once eklendigi icin dark kurallar
// daha ilk boyamada uygulanir -> acik tema flash'i tamamen yok olur (eski inline
// kritik <style> band-aid'ine gerek kalmadi). React DISI calisir (state'i render'da
// localStorage'dan okumak server(light) != client(dark) -> React #418 hydration
// mismatch yaratirdi). React ilk render'i yine light cikar ama DOM'daki class +
// bloklayan CSS sayesinde gorsel zaten dark; hydration sonrasi state senkronlanir.
// Anahtar publicDarkThemeStyles.ts ile ayni ('homeDarkTheme').
// NOT: Admin paneli (/admin*) HER ZAMAN acik tema. Dark tercih localStorage'da
// olsa bile admin rotasinda class EKLENMEZ; aksi halde darkTheme.css'in
// html.public-dark-theme body kurallari admin zeminini karartip yazilari
// beyaza ceviriyordu. Public rotalarda eski davranis aynen surer.
const DARK_THEME_INIT_SCRIPT = `(function(){try{
if(location.pathname.indexOf('/admin')===0)return;
if(localStorage.getItem('homeDarkTheme')==='true'){document.documentElement.classList.add('public-dark-theme');}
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
        {/* PERF: Inter latin (ana subset: A-Z, rakamlar, noktalama) preload.
            Onceden SADECE latin-ext preload ediliyordu; oysa urun isimleri,
            basliklar ve fiyatlarin cogu latin subset'inde. O subset CSS parse
            edilene kadar kesfedilmeyince metin once generic fallback (tarayici
            varsayilani; bazi sistemlerde serif gorunur) ile cizilip sonra
            Inter'e geciyordu -> /urunler'e ilk girişte "serif flash". Iki
            subset'i de onceleyince ilk paint dogrudan Inter ile gelir. */}
        <link
          rel="preload"
          href="/fonts/static/inter-latin-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/static/inter-latin-ext-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {/* PERF: Urun/banner gorselleri iki ayri origin'den geliyor
            (images.ilendesign.com + image-uploader.ilendesignn.workers.dev).
            preconnect olmadan tarayici ilk <img>/<link rel=preload> kesfedilene
            kadar bu origin'lere baglanmiyor; DNS + TCP + TLS handshake gorsel
            indirmesinden ONCE seri yasaniyor ve ozellikle mobil/yavas baglantida
            gorseller (hero LCP dahil) gec aciliyordu. preconnect ile baglanti HTML
            parse edilirken paralel kurulur -> ilk gorsel hazir baglantiyi bulur.
            crossOrigin VERILMEZ: <img> ve as="image" preload'lar no-cors +
            credentials modunda calisir; anonim (crossOrigin'li) preconnect soketi
            bu isteklerle AYNI havuzda degildir ve tarayici onu yeniden kullanmaz
            (preconnect bosa gider). */}
        <link rel="preconnect" href="https://images.ilendesign.com" />
        <link rel="dns-prefetch" href="https://images.ilendesign.com" />
        <link rel="preconnect" href="https://image-uploader.ilendesignn.workers.dev" />
        <link rel="dns-prefetch" href="https://image-uploader.ilendesignn.workers.dev" />
        <script dangerouslySetInnerHTML={{ __html: HEADER_HEIGHT_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: DARK_THEME_INIT_SCRIPT }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
