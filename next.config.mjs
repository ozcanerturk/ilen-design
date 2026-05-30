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


  // Next icin ayri tsconfig kullan; src/ icindeki Vite kodu Next type check'ine girmesin.
  // ignoreBuildErrors: Vite tarafindaki src/components/admin gibi henuz Next'e
  // tasinmamis kodlari Next build sirasinda type-check yapmamasini sagliyor.
  // Tum tasinma bittikten sonra (Faz 10) bu false'a alinabilir.
  typescript: {
    tsconfigPath: './tsconfig.next.json',
    ignoreBuildErrors: true,
  },
  // Ayni mantik ESLint icin: eski Vite kodu Next ESLint plugin'ine girmesin.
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

export default nextConfig;
