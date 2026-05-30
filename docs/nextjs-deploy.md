# Next.js + Cloudflare Workers Deploy Rehberi

Bu doküman `nextjs-migration` branch'inin **Cloudflare Workers** üzerinde nasıl deploy edileceğini anlatır.

> **Durum (Faz 10):** Repo'daki Vite kodu kaldırıldı; branch artık yalnızca Next.js
> build/deploy ediyor. Canlı `www.ilendesign.com` **DNS henüz çevrilmediği için** hâlâ
> eski Vite + Cloudflare Pages deploy'unda çalışıyor (önceki bir deploy'dan). DNS
> cutover en son adım (aşağıda "Production cutover").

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
npm run next:cloudflare:build:fresh
```

Bu script şunları **sırayla** yapar:
1. `npm --prefix firebase-functions ci` — snapshot export bağımlılıkları
2. `snapshot:homepage` — ürün/içerik snapshot'ını **Firestore'dan tazeler** (`public/homepage-snapshot.json`, `sitemap.xml`, `robots.txt`)
3. `validate:homepage-snapshot` — snapshot geçerlilik kontrolü
4. `next build` — güncel snapshot'ı bundle'a gömer (SSG)
5. `opennextjs-cloudflare build` — `.open-next/worker.js` üretir

**Neden `:fresh`?** Admin panelinden ürün/içerik sürekli değişiyor. Her deploy'da
snapshot Firestore'dan tazelenmezse site bayat veriyle build'lenir. Admin değişiklik
yapınca `/api/deploy` → Cloudflare deploy hook → bu build → güncel snapshot.

> **NOT (snapshot izni):** Build ortamında `FIREBASE_SERVICE_ACCOUNT` (base64,
> **Build** variable olarak) tanımlıysa Admin SDK ile **tüm** ürünler (private dahil)
> export edilir. Tanımlı değilse public Firestore REST fallback'e düşer ve yalnızca
> `isActive == true` public ürünleri çeker (build yine de başarılı olur). Secret
> Runtime değil **Build** tarafında olmalı — aksi halde build sırasında okunamaz.

> **Eski/yanlış build command:** `npm run build:cloudflare` (artık YOK — Vite build
> ediyordu, `.open-next` üretmiyordu, stale deploy'lara sebep oluyordu).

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
npm run dev          # = next dev, localhost:3001
npm run next:dev     # ayni komut (alias)
```

> Vite kaldırıldı; eski `npm run dev` (vite, :3000) artık yok.

## Local production build test

```bash
# Next build (SSG, snapshot repo'daki commit'liyi kullanir)
npm run next:build

# Snapshot'i Firestore'dan tazeleyerek build (CI'in yaptigi)
npm run next:build:with-snapshot       # ALLOW_PUBLIC_FIRESTORE_REST_SNAPSHOT=true gerekir

# Next + OpenNext Cloudflare bundle (Windows'ta WSL önerilir)
npm run next:cloudflare:build          # snapshot tazelemez
npm run next:cloudflare:build:fresh    # CI build command (snapshot tazeler)

# Local prod sunucu
npm run next:start   # localhost:3001
```

## Mimari notlar

- **`src/app/`**: Next App Router. Public sayfalar `(public)/` route group içinde.
- **Hibrit mimari (KALICI)**: `src/legacy-pages/` eski React Router + Firestore client sayfalarını barındırır. Next sayfaları bunları `dynamic({ ssr: false })` ile sarıp client'ta mount eder ([LegacyPageMount.tsx](../src/app/_lib/LegacyPageMount.tsx), `*Client.tsx` wrapper'ları). **`src/legacy-pages/` SİLİNMEZ** — site ona bağlı. Faz 10'da sadece **Vite altyapısı** kaldırıldı, legacy-pages değil. (İleride Faz 11+ olarak bu sayfalar gerçek React Server Component'e dönüştürülebilir; ayrı ve büyük bir iş.)
- **Ürün sayfaları (hibrit + SEO)**: `/urunler`, `/urunler/[kategori]`, `/urun/[slug]` server'da SEO HTML'i (`sr-only` blok + JSON-LD) üretir, üstüne legacy tasarımı client'ta mount eder. `[kategori]` özel filtreleri (`indirimli`, `cok-satanlar`) `SPECIAL_FILTERS` ile SSG'lenir, `notFound()` atlanır.
- **`src/app/_lib/productSnapshot.ts`**: Build sırasında `public/homepage-snapshot.json` okur (JSON import; `fs.readFileSync` DEĞİL — Workers'da yok). Ürün SSG bundan beslenir.
- **Ürün detay snapshot fallback**: [useProductDetailData.ts](../src/hooks/useProductDetailData.ts) Firestore başarısız olursa (AppCheck 403 dahil) ürünü `homepage-snapshot.json`'dan gösterir. AppCheck takılsa bile ürün detay çalışır.
- **`<Seo>` komponenti**: `<html data-next="1">` görünce no-op'a geçer (legacy mount çift meta yazmaz; server metadata kazanır).
- **`import.meta.env` shim**: [next.config.mjs](../next.config.mjs) DefinePlugin'i `import.meta.env`'i hem obje literal'i hem her anahtarı ayrı define eder. Optional chaining (`import.meta.env?.VITE_X`) bu yüzden çalışır (yoksa WhatsApp numarası gibi değerler boş gelir).
- **API**: `src/app/api/{contact,deploy,reviews}` Next route handler'ları. Eski `functions/api/` (Cloudflare Pages Functions) **silindi**.

## AppCheck 403 notu

Firebase AppCheck (reCAPTCHA v3) yalnızca konsola **kayıtlı domain'ler** için token üretir.
Test worker domain'i (`*.workers.dev`) ve localhost kayıtlı değilse Firestore okumaları
`AppCheck: 403` verir. Ürün detay **snapshot fallback** sayesinde yine çalışır; ürünler
listesi de snapshot'tan beslenir. Asıl prod domain (`www.ilendesign.com`) AppCheck'te
kayıtlı olduğundan cutover sonrası canlı veri sorunsuz akar. `initial-throttle` (24s)
görülürse domain ekleme/propagasyon beklenir.

## Deploy sonrası test

Browser'da kontrol et:
- `/` → header + footer var, ürün carousel'leri yüklenir
- `/urunler/` → 11 ürün HTML body'de görünür (View Source kontrol)
- `/urun/ahsap-dis-mekan-saksi-35x30x100/` → ürün adı, fiyat, açıklama, görsel
- `/iletisim/` → form yüklenir; gerçek mesaj göndermeden önce env secret'ları doğrula
- `/admin/` → Firebase Auth login akışı
- View Source: her ürün/kategori sayfasında `<title>`, `<meta description>`, `<link canonical>`, `og:*`, Product JSON-LD

## Production cutover (Faz 10)

Sıralama **riskten → güvene**. DNS en son ve ayrı.

### Yapıldı ✅
- [x] `ilen-design-next` Workers projesi test edildi (kategori/WhatsApp/ürün detay düzeltildi, smoke test temiz)
- [x] **Vite altyapısı kaldırıldı** (commit `a3af533`): Vite entry chain (`index.html`, `src/main.tsx`, `src/App.tsx`, `src/AppRoutes.tsx`, `src/initialSeoBootstrap.ts`), Vite araçları (`vite.config.ts`, `scripts/prerender-seo.mjs`, `scripts/harden-csp.mjs`), eski `functions/api/`, ve `vite`/`@vitejs/plugin-react`/`@tailwindcss/vite` bağımlılıkları.
  - ⚠️ **`src/legacy-pages/` KALDI** — hibrit mimari ona bağlı (yukarı bak). Eski plandaki "legacy-pages sil" adımı **iptal**.
- [x] `package.json` Vite script'leri kaldırıldı; `dev` → `next dev`.

### Kalan adımlar (sırayla, kullanıcı onayıyla)
1. **`nextjs-migration` → `main` merge.** Merge sonrası Cloudflare Dashboard → Build → **Production branch**'i `nextjs-migration`'dan **`main`**'e çevir (yoksa main build edilmez).
2. **Build env kontrolü**: `FIREBASE_SERVICE_ACCOUNT` **Build** variable olarak ekli mi (snapshot tam export için). Tüm `VITE_*` build variable'lar mevcut mu.
3. **DNS cutover (EN SON, geri dönüşü yavaş)**: `www.ilendesign.com` → `ilen-design-next` Worker'a yönlendir. Önce throttle/propagasyon ve canlı veri akışını doğrula.
4. **Eski projeyi pasifleştir**: DNS yeni Worker'da stabilse eski `ilen-design` Pages projesinin deploy'larını durdur (hemen silme; rollback için bir süre beklet).

### Rollback
DNS değişikliğinden önce her şey geri alınabilir (canlı site Vite'ta). DNS sonrası sorun çıkarsa DNS'i eski kayda geri al (propagasyon gecikmesi olur).
