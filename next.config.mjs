// Next.js config — kullanildigi senaryolar:
//   1) `npm run next:dev`  -> local dev (3001 portunda, Vite 3000'i kullanir)
//   2) `npm run next:build` -> production build (.next/ dizinine)
//   3) `npx opennextjs-cloudflare build` -> Cloudflare Pages icin worker bundle
//
// SSR/SSG karari her sayfada `export const dynamic = 'force-static'` / 'force-dynamic'
// veya `generateStaticParams` ile yapilir. Default: SSG nerede mumkunse.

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

  // Eski Vite + React Router URL semasi korunur:
  //   /urunler/   -> liste
  //   /urun/[slug]/ -> detay
  //   /blog/, /hakkimizda/ vs.
  // Bunlar app/ dizini icinde route segment'leri olarak tanimlanacak.
  trailingSlash: true,

  // src/ dizinindeki eski Vite kodu Next build'inin disinda tutulur.
  // Sadece app/ ve kok dizindeki Next dosyalari derlenir.
  // (Next pageExtensions zaten 'src/pages' ile cakismaz cunku 'src/' kullanmiyoruz.)

  // Eski API endpoint'leri sirasiyla tasinacak; bu arada Cloudflare Pages Functions
  // (functions/ dizini) calismaya devam edebilir cunku Next build sirasinda
  // functions/ dizinine dokunmaz.
};

export default nextConfig;
