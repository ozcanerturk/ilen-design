# Next.js + Cloudflare Workers Deploy Rehberi

Bu doküman `nextjs-migration` branch'inin **Cloudflare Workers** üzerinde nasıl deploy edileceğini anlatır. Eski Vite + Cloudflare Pages deploy'una etki etmez.

## Önemli kavramlar

- **Build variables**: Build sırasında `process.env.X` olarak görünür. `next.config.mjs`'deki `DefinePlugin` shim'i `VITE_*` değişkenleri **build-time'da bundle'a literal string olarak gömer**.
- **Runtime variables**: Worker çalışırken `getCloudflareContext().env.X` olarak okunur. API route'lar (`contact`, `reviews`, `deploy`) bunu kullanır.

Bu ikisi **ayrı yerlerden** ayarlanır.

## Build variables (build sırasında okunur)

Cloudflare Dashboard → ilen-design-next → **Settings → Build → Variables and secrets**

Public Firebase/site değişkenleri (build-time'da bundle'a inlin'lenir):
- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_APP_CHECK_SITE_KEY`
- `VITE_FIREBASE_APP_ID`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_MEASUREMENT_ID`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_IMAGE_UPLOADER_URL`
- `VITE_RECAPTCHA_V3_SITE_KEY` (`.env.local`'daki tam adına bak)
- `VITE_WHATSAPP_NUMBER`
- `VITE_SITE_URL` = `https://www.ilendesign.com`

Değerleri `.env.local` dosyasından kopyalanır. Tümü **public** (browser'da görünebilir).

## Runtime variables (Worker çalışırken okunur)

Cloudflare Dashboard → ilen-design-next → **Settings → Variables and secrets** (yan menü, "Runtime" altında)

API route'ların kullandığı **secret** değişkenler:
- `RECAPTCHA_V3_SECRET` (`.dev.vars`'dan al)
- `RESEND_API_KEY`
- `RESEND_FROM_EMAIL` (örn. `noreply@ilendesign.com`)
- `RESEND_TO_EMAIL` (örn. `info@ilendesign.com`)
- `FIREBASE_SERVICE_ACCOUNT` (`serviceAccountKey.json`'u base64 encode et: `base64 -w0 serviceAccountKey.json`)
- `CLOUDFLARE_DEPLOY_HOOK_URL` (eski Pages projesinde mevcut)
- `FIREBASE_PROJECT_ID` = `ilendesign`

Tümü **Secret** tipinde olmalı (Plaintext değil).

## Build command

Cloudflare Dashboard → ilen-design-next → **Settings → Build → Build command**:

```
npm run next:cloudflare:build
```

(Bu `next build && opennextjs-cloudflare build --skipNextBuild` script'ini çalıştırır.)

## Deploy command

```
npx wrangler deploy
```

## Production branch

Cloudflare Dashboard → ilen-design-next → **Settings → Build → Production branch**:

```
nextjs-migration
```

`main`'e merge edildiğinde `main` yapılır.

## Bilinen sorunlar ve çözümleri

### `npm ci` "Missing X from lock file"

Lock file ile package.json senkron değil. Local'de:
```bash
rm -rf node_modules package-lock.json
npm install
git add package-lock.json && git commit -m "lock sync" && git push
```

### `Cannot read properties of undefined (reading 'VITE_FIREBASE_API_KEY')`

Build variable eksik. Yukarıdaki "Build variables" listesinin hepsini eklediğinden emin ol. Build sonrası `Settings → Build → Retry deployment`.

### `Application error: a client-side exception`

Bu genelde:
1. Build variable eksik (Firebase init crash → hydration mismatch)
2. `import.meta.env.X` next.config.mjs shim'i içinde tanımsız (DEV/PROD/MODE default değerlerini kontrol et)

Browser console'da kırmızı hatayı oku.

### `Invalid _redirects configuration: Got 404`

`public/_redirects` dosyasında `* /404.html 404` gibi 404 status'lu kural varsa Workers reddeder. Sadece 200/301/302/303/307/308 destekli. Bu repo'da düzeltildi.

## Local development

```bash
# Vite dev (eski, mevcut prod)
npm run dev          # localhost:3000

# Next dev (yeni)
npm run next:dev     # localhost:3001
```

## Local production build test

```bash
# Vite build
npm run build

# Next build
npm run next:build

# Next + OpenNext Cloudflare bundle (Windows'ta WSL önerilir)
npm run next:cloudflare:build
```

## Mimari notlar

- **`src/app/`**: Next App Router. Public sayfalar `(public)/` route group içinde.
- **`src/legacy-pages/`**: Eski Vite + React Router sayfaları. About, Contact, Faqs vs. burada — Next sayfaları `dynamic({ ssr: false })` ile bunları sarıp client'ta mount eder. Faz 10'da Vite kaldırıldığında bu klasör silinir.
- **`src/app/_lib/productSnapshot.ts`**: Build sırasında `public/homepage-snapshot.json` okur. Ürün SSG bundan beslenir.
- **`<Seo>` komponenti**: `<html data-next="1">` görünce no-op'a geçer. Vite tarafında etki yok.
- **`functions/api/`**: Eski Cloudflare Pages Functions. Vite production'ı bunları kullanır. Next prod cutover sonrası `src/app/api/`'a tam geçildiğinde silinir.

## Deploy sonrası test

Browser'da kontrol et:
- `/` → header + footer var, ürün carousel'leri yüklenir
- `/urunler/` → 11 ürün HTML body'de görünür (View Source kontrol)
- `/urun/ahsap-dis-mekan-saksi-35x30x100/` → ürün adı, fiyat, açıklama, görsel
- `/iletisim/` → form yüklenir; gerçek mesaj göndermeden önce env secret'ları doğrula
- `/admin/` → Firebase Auth login akışı
- View Source: her ürün/kategori sayfasında `<title>`, `<meta description>`, `<link canonical>`, `og:*`, Product JSON-LD

## Production cutover (Faz 10+)

1. Yeni `ilen-design-next` Workers projesini test
2. DNS rekorlarını yeni Worker'a yönlendir (`www.ilendesign.com` → `ilen-design-next.workers.dev`)
3. Eski `ilen-design` Pages projesini deploy'ları pasifleştir
4. `nextjs-migration` branch'ini `main`'e merge
5. Vite kodunu sil: `src/legacy-pages/`, `vite.config.ts`, `index.html`, `src/main.tsx`, `scripts/prerender-seo.mjs`, `functions/api/`
6. `package.json` script'lerinden Vite olanları kaldır
