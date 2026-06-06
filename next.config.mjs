// Next.js config — kullanildigi senaryolar:
//   1) `npm run next:dev`  -> local dev (3001 portunda, Vite 3000'i kullanir)
//   2) `npm run next:build` -> production build (.next/ dizinine)
//   3) `npx opennextjs-cloudflare build` -> Cloudflare Pages icin worker bundle
//
// SSR/SSG karari her sayfada `export const dynamic = 'force-static'` / 'force-dynamic'
// veya `generateStaticParams` ile yapilir. Default: SSG nerede mumkunse.

import path from 'node:path';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  // OpenNext (Cloudflare adapter) standalone output bekliyor.
  output: 'standalone',

  // GUVENLIK HEADER'LARI — TUM route'lara (HTML sayfalari dahil).
  // KRITIK: public/_headers dosyasi YALNIZCA statik assets'e (_next/static, favicon)
  // uygulaniyor; OpenNext Worker'dan render edilen HTML sayfalarina (/, /iletisim,
  // /admin ...) DEGMIYOR. Bu yuzden CSP/X-Frame/HSTS gibi korumalar HTML'de eksikti
  // (clickjacking + XSS riski). headers() bunlari Worker response'una ekler.
  // CSP, _headers'taki ile ayni tutuldu (reCAPTCHA/Firebase/YouTube/image-uploader izinleri).
  async headers() {
    // DEV: Next.js dev modu (React Fast Refresh + webpack HMR) script'leri
    // tarayicida eval() ile degerlendirir; bu da CSP'de 'unsafe-eval' gerektirir.
    // Production'da eval() yoktur -> 'unsafe-eval' SADECE dev'de eklenir, canli
    // CSP siki kalir ('wasm-unsafe-eval' WASM icin yeterli, bkz. asagi).
    const isDev = process.env.NODE_ENV !== 'production';
    const devScriptEval = isDev ? " 'unsafe-eval'" : '';

    const csp = [
      "default-src 'none'",
      // 'unsafe-inline': Next App Router inline hydration script'leri (self.__next_f.push)
      // ve JSON-LD enjekte ediyor; nonce middleware olmadan bunlar 'self' ile bloklanir
      // -> beyaz ekran. Vitrin sitesi icin denge: inline'a izin ama digerleri kapali.
      // 'wasm-unsafe-eval': admin gorsel yukleme akisi AVIF varyantlarini tarayicida
      // @jsquash/avif (WebAssembly) ile uretir. Bu direktif olmadan tarayici WASM
      // derlemesini (WebAssembly.compile/instantiate) bloklar -> AVIF encode patlar
      // -> kod sessizce WebP fallback'e duser ve gorsellerin AVIF varyanti hic
      // uretilmez. 'wasm-unsafe-eval' sadece WASM derlemesine izin verir (genel
      // eval() acmaz), bu yuzden 'unsafe-eval'den cok daha dar/guvenli.
      `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${devScriptEval} https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://apis.google.com https://accounts.google.com https://www.googletagmanager.com https://static.cloudflareinsights.com`,
      "script-src-elem 'self' 'unsafe-inline' https://www.google.com https://www.gstatic.com https://www.recaptcha.net https://apis.google.com https://accounts.google.com https://www.googletagmanager.com https://static.cloudflareinsights.com",
      "script-src-attr 'none'",
      "style-src 'self' 'unsafe-inline'",
      "style-src-elem 'self' 'unsafe-inline'",
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://firebasestorage.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://content-firebaseappcheck.googleapis.com https://images.ilendesign.com https://image-uploader.ilendesignn.workers.dev https://www.google.com https://apis.google.com https://accounts.google.com https://*.recaptcha.net https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://stats.g.doubleclick.net https://cloudflareinsights.com https://*.cloudflareinsights.com",
      "frame-src https://www.google.com https://accounts.google.com https://apis.google.com https://*.firebaseapp.com https://www.youtube.com https://www.youtube-nocookie.com https://www.recaptcha.net",
      "font-src 'self' data:",
      "manifest-src 'self'",
      "media-src 'self' https: blob:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ].join('; ');

    return [
      {
        source: '/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: csp },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
        ],
      },
    ];
  },


  // Next icin ayri tsconfig kullan. tsconfig.next.json src/app/** kapsar;
  // src/ icindeki Vite kodu (import.meta.env/hot, *.css) icin tip tanimlari
  // src/vite-env.d.ts'te ambient olarak tanimli ve tsconfig.next.json include'una
  // eklendi. Bu sayede gercek type hatalari build'i durdurur (ignoreBuildErrors KAPALI).
  typescript: {
    tsconfigPath: './tsconfig.next.json',
  },
  // ESLint Next build'inin DISINDA tutuluyor: bu repo flat config (eslint.config.js)
  // + ESLint 10 kullaniyor, Next'in dahili `next lint` entegrasyonu (eslint-config-next,
  // .eslintrc tabanli) bununla uyumsuz. Lint ayri kapi olarak `npm run lint:code` ile
  // (CI'da ve `npm run verify` icinde) calisir; build'i bloklamak yerine acikca calistirilir.
  eslint: {
    ignoreDuringBuilds: true,
  },

  // Cloudflare Pages icin: opennext kendi optimize ettigi image loader'i kullanir.
  // Eski projede Cloudflare Workers tabanli image-uploader var; ona dokunmuyoruz.
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.ilendesign.com',
      },
      // Eski R2 worker domaini: mevcut Firestore/snapshot verilerinde gomulu eski
      // gorsel URL'leri hala bu host'tan servis ediliyor (custom domain eklenince
      // .workers.dev kapanmaz). Yeni yuklemeler images.ilendesign.com'a gider.
      {
        protocol: 'https',
        hostname: 'image-uploader.ilendesignn.workers.dev',
      },
    ],
  },

  // trailingSlash KAPALI: OpenNext (Cloudflare Workers) trailing slash'li
  // istegi (/urun/x/) SSG asset'ine (/urun/x.html, prerender-manifest'te
  // slash'siz kayitli) maplemekte basarisiz oluyordu -> urun detay 404.
  // Slash'siz URL semasi (/urun/x) ile sorun cozuluyor.
  // NOT: Eski Vite site /urun/x/ kullaniyordu; Google yeni slash'siz URL'leri
  // yeniden indeksleyecek. Canonical ve sitemap de slash'siz uretiliyor.
  trailingSlash: false,

  // src/ dizinindeki eski Vite kodu Next build'inin disinda tutulur.
  // Sadece app/ ve kok dizindeki Next dosyalari derlenir.
  // (Next pageExtensions zaten 'src/pages' ile cakismaz cunku 'src/' kullanmiyoruz.)

  // Eski API endpoint'leri sirasiyla tasinacak; bu arada Cloudflare Pages Functions
  // (functions/ dizini) calismaya devam edebilir cunku Next build sirasinda
  // functions/ dizinine dokunmaz.

  // Vite-style `import.meta.env.VITE_*` calisini Next webpack build sirasinda
  // process.env'den dolduran sim. Bu sayede src/legacy-pages ve src/services
  // icindeki Vite-spesifik env okumalari Next ortaminda da calisir.
  //
  // Cloudflare Workers env'inde VITE_* degiskenleri tanimliysa otomatik gecer.
  // Tanimli degilse undefined verir, koddaki guard'lar (?. ve ??) bunu tolere eder.
  webpack: (config, { webpack }) => {
    // Kodda gecen TUM import.meta.env.VITE_* isimleri burada listeli olmali.
    // Eger bir isim DefinePlugin'de tanimsiz kalirsa, `import.meta.env`
    // ifadesi runtime'da undefined olur ve `.VITE_X` erisimi crash eder
    // (orn. VITE_FIREBASE_APPCHECK_DEBUG_TOKEN .env.local'de yoktu -> patlama).
    // Bu yuzden bilinen tum degiskenleri onceden '' ile dolduruyoruz; sonra
    // process.env'de varsa gercek deger uzerine yazilir.
    const KNOWN_VITE_KEYS = [
      'VITE_FIREBASE_API_KEY',
      'VITE_FIREBASE_AUTH_DOMAIN',
      'VITE_FIREBASE_PROJECT_ID',
      'VITE_FIREBASE_STORAGE_BUCKET',
      'VITE_FIREBASE_MESSAGING_SENDER_ID',
      'VITE_FIREBASE_APP_ID',
      'VITE_FIREBASE_MEASUREMENT_ID',
      'VITE_FIREBASE_APP_CHECK_SITE_KEY',
      'VITE_FIREBASE_APPCHECK_DEBUG_TOKEN',
      'VITE_RECAPTCHA_V3_SITE_KEY',
      'VITE_IMAGE_UPLOADER_URL',
      'VITE_WHATSAPP_NUMBER',
      'VITE_SITE_URL',
      'VITE_BUSINESS_STREET_ADDRESS',
      'VITE_BUSINESS_ADDRESS_LOCALITY',
      'VITE_BUSINESS_ADDRESS_REGION',
      'VITE_BUSINESS_POSTAL_CODE',
      // Odeme altyapisi feature flag (client UI gorunurlugu). bkz. src/config/payments.ts
      'VITE_PAYMENTS_ENABLED',
    ];

    // import.meta.env'in tum degerlerini once bir obje olarak topla.
    const envObject = {
      DEV: false,
      PROD: true,
      MODE: 'production',
      SSR: false,
    };
    // Bilinen tum VITE anahtarlarini bos string ile tanimla (crash onleme).
    for (const key of KNOWN_VITE_KEYS) {
      envObject[key] = process.env[key] ?? '';
    }
    // process.env'deki diger VITE_* degiskenlerini de ekle (listede olmasa bile).
    for (const [key, value] of Object.entries(process.env)) {
      if (key.startsWith('VITE_')) {
        envObject[key] = value ?? '';
      }
    }

    const defines = {};
    // KRITIK: `import.meta.env` ifadesini TEK BASINA da define et. Aksi halde
    // kod `import.meta.env?.VITE_X` (optional chaining) kullaninca DefinePlugin
    // `import.meta.env.VITE_X` (duz nokta) pattern'iyle eslesmez; `import.meta.env`
    // undefined kalir ve `?.` -> undefined doner (orn. WhatsApp numarasi bos gelir).
    // Tam obje literal'i hem `import.meta.env?.X` hem `import.meta.env.X` icin calisir.
    defines['import.meta.env'] = JSON.stringify(envObject);
    // Ayrica her anahtari ayri ayri da define et (dogrudan erisim optimizasyonu).
    for (const [key, value] of Object.entries(envObject)) {
      defines[`import.meta.env.${key}`] = JSON.stringify(value);
    }
    config.plugins.push(new webpack.DefinePlugin(defines));

    // react-router-dom -> Next navigation shim alias.
    // Legacy component'ler (AppHeader, Footer, NavLinks, ProductCard, home/*)
    // react-router-dom'dan Link/useNavigate/useLocation/useParams/useSearchParams
    // import ediyor. MemoryRouter ile sarmak navigasyonu bozuyordu (link tiklayinca
    // URL degismiyor + React #418 hydration mismatch). Bu alias ile tum react-router-dom
    // import'lari Next router uzerine kurulu shim'e yonlenir.
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      'react-router-dom': path.resolve(process.cwd(), 'src/app/_lib/react-router-next-shim.tsx'),
    };

    return config;
  },
};

// Bundle analizi: `npm run analyze` (ANALYZE=true next build) ile acilir.
// @next/bundle-analyzer kuruluysa .next icin interaktif treemap uretir; kurulu
// degilse next.config sessizce normal config'i kullanir (build kirilmaz).
async function withAnalyzer(config) {
  if (process.env.ANALYZE !== 'true') return config;
  try {
    const { default: bundleAnalyzer } = await import('@next/bundle-analyzer');
    return bundleAnalyzer({ enabled: true })(config);
  } catch {
    console.warn(
      '[analyze] @next/bundle-analyzer bulunamadi. Kurmak icin: npm i -D @next/bundle-analyzer'
    );
    return config;
  }
}

export default await withAnalyzer(nextConfig);
