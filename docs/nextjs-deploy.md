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
- **Hibrit mimari**: Eski `src/legacy-pages/` sayfaları Faz 11'de rota klasörlerine taşındı (örn. `src/app/(public)/urunler/Products.tsx`, `src/app/(public)/Home.tsx`, `src/app/admin/AdminPanel.tsx`) ve `react-router-dom` shim'i tamamen söküldü — navigasyon artık [src/lib/navigation.tsx](../src/lib/navigation.tsx) (Next router üzerine ince katman; `to` prop'u, `scroll={false}`, SSG-safe search/hash). Veri client-side Firestore/snapshot'tan gelen sayfalar `*Client.tsx` wrapper'larında `dynamic({ ssr: false })` ile mount edilmeye devam eder; bu bilinçli bir desendir (SSR ilk-satır/SSR bölüm + interaktif takas, CLS invariantı korunur).
- **Ürün sayfaları (hibrit + SEO)**: `/urunler`, `/urunler/[kategori]`, `/urun/[slug]` server'da SEO HTML'i (`sr-only` blok + JSON-LD) üretir, üstüne legacy tasarımı client'ta mount eder. `[kategori]` özel filtreleri (`indirimli`, `cok-satanlar`) `SPECIAL_FILTERS` ile SSG'lenir, `notFound()` atlanır.
- **`src/app/_lib/productSnapshot.ts`**: Build sırasında `public/homepage-snapshot.json` okur (JSON import; `fs.readFileSync` DEĞİL — Workers'da yok). Ürün SSG bundan beslenir.
- **Ürün detay snapshot fallback**: [useProductDetailData.ts](../src/hooks/useProductDetailData.ts) Firestore başarısız olursa (AppCheck 403 dahil) ürünü `homepage-snapshot.json`'dan gösterir. AppCheck takılsa bile ürün detay çalışır.
- **`<Seo>` komponenti**: `<html data-next="1">` görünce no-op'a geçer (legacy mount çift meta yazmaz; server metadata kazanır).
- **Ortam değişkenleri**: Faz 11'de `import.meta.env.VITE_*` + DefinePlugin shim'i kaldırıldı; tüm public değerler standart `process.env.NEXT_PUBLIC_*` ile okunur (Next build-time inline eder; erişimler literal olmalı, obje üzerinden dinamik okuma client'ta boş kalır). GitHub Actions'ta kaynak Variables hâlâ `VITE_*` adlı, workflow bunları `NEXT_PUBLIC_*` env anahtarlarına eşler.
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
  - [x] **Faz 11 — `src/legacy-pages/` tamamen kaldırıldı**: ölü sayfalar (Blog, BlogPost, NotFound, CookiePolicy, TermsOfUse) + `LegacyPageMount` silindi; kalan 11 sayfa rota klasörlerine taşındı; `react-router-dom` shim/alias/bağımlılığı söküldü (`src/lib/navigation.tsx` kaldı); `import.meta.env.VITE_*` → `process.env.NEXT_PUBLIC_*`, DefinePlugin ve `vite-env.d.ts` kaldırıldı.
- [x] `package.json` Vite script'leri kaldırıldı; `dev` → `next dev`.

### Kalan adımlar (sırayla, kullanıcı onayıyla)
1. **`nextjs-migration` → `main` merge.** Merge sonrası Cloudflare Dashboard → Build → **Production branch**'i `nextjs-migration`'dan **`main`**'e çevir (yoksa main build edilmez).
2. **Build env kontrolü**: `FIREBASE_SERVICE_ACCOUNT` **Build** variable olarak ekli mi (snapshot tam export için). Tüm `VITE_*` build variable'lar mevcut mu.
3. **DNS cutover (EN SON, geri dönüşü yavaş)** — aşağıdaki detaylı adımlar.
4. **Eski projeyi pasifleştir**: DNS yeni Worker'da stabilse eski `ilen-design` Pages projesinin deploy'larını durdur (hemen silme; rollback için bir süre beklet).

---

## DNS Cutover — www.ilendesign.com → Next Worker (ADIM ADIM)

**Mevcut durum (doğrulandı):** `www.ilendesign.com` Cloudflare Pages'te (eski Vite); apex
`ilendesign.com` → www'ye 301; domain Cloudflare'da yönetiliyor (nameserver CF). Yani
cutover **tek Cloudflare panelinden** yapılır, harici DNS sağlayıcı yok.

**Hedef:** `www.ilendesign.com` → `ilen-design-next` Worker.

### ÖN HAZIRLIK (DNS'e dokunmadan, geri dönüşü var)

1. **Worker'da custom domain'i EKLE** (DNS değişmeden önce, sertifika hazırlansın):
   - Dashboard → Workers & Pages → **ilen-design-next** → **Settings → Domains & Routes** → **Add → Custom Domain**
   - `www.ilendesign.com` yaz → Add. Cloudflare sertifika hazırlar (birkaç dk).
   - ⚠️ Bu adım www'yi HEMEN worker'a YÖNLENDİRMEZ çünkü www zaten Pages'e bağlı; Cloudflare çakışmayı yönetir. Asıl geçiş aşağıda.

2. **Firebase AppCheck domain kaydı** (zaten ekli olmalı): Firebase Console → App Check →
   reCAPTCHA → `www.ilendesign.com` ve `ilendesign.com` kayıtlı mı doğrula. (Test worker
   `*.workers.dev` 403 veriyordu; prod domain kayıtlı olmalı.)

3. **Son smoke test** test worker'da: tüm sayfalar 200, ürünler/WhatsApp/form çalışıyor.

### CUTOVER (DNS değişimi — geri dönüşü propagasyon nedeniyle yavaş)

Cloudflare Pages → Worker geçişi: **www'nin Pages custom domain bağını kaldırıp Worker'a
vermek** gerekir (ikisi aynı anda aynı hostname'i tutamaz).

4. **Eski Pages projesinden www'yi ÇÖZ:**
   - Dashboard → Workers & Pages → **(eski Pages projesi, muhtemelen `ilen-design`)** →
     **Custom domains** → `www.ilendesign.com` yanında **Remove**.
   - Bu an itibarıyla www kısa süre 522/kesinti gösterebilir; hızlı ol.

5. **Worker custom domain'i AKTİFLEŞTİR:**
   - Adım 1'de eklediğin custom domain artık www'yi worker'a bağlar. Eklenmediyse şimdi ekle
     (ilen-design-next → Domains & Routes → Add Custom Domain → `www.ilendesign.com`).
   - Cloudflare DNS'te `www` için CNAME otomatik worker'a yönlenir.

6. **Apex `ilendesign.com`** zaten www'ye 301 yönleniyor — dokunma. (İstersen apex'i de
   worker'a custom domain olarak ekleyebilirsin ama mevcut redirect yeterli.)

### DOĞRULAMA (cutover sonrası, hemen)

7. Birkaç dk bekle (propagasyon), sonra:
   ```bash
   curl -sI https://www.ilendesign.com/ | grep -iE "x-opennext|server-timing|cf-ray"
   ```
   - **`x-opennext: 1` görünmeli** (Worker'dan geliyor; eski `Cloudflare Pages static` GİTMELİ).
   - `/`, `/urunler/`, `/urun/.../`, `/iletisim/`, `/admin/` → 200.
   - **Canlı veri**: AppCheck artık çalışmalı (prod domain kayıtlı) → ürünler Firestore'dan
     da gelebilir (snapshot fallback zaten vardı).
   - Güvenlik header'ları (CSP, X-Frame) + cache (`_next/static` immutable) doğrula.

### ROLLBACK (sorun çıkarsa)

8. Worker custom domain'i kaldır + www'yi tekrar eski Pages projesine custom domain olarak
   ekle. Propagasyon birkaç dk. Eski Pages projesini **bu yüzden silme** — rollback ağı.

### CUTOVER SONRASI (stabil olduktan sonra, günler içinde)

9. Eski `ilen-design` Pages projesinin otomatik deploy'larını durdur (Settings → Builds →
   pause), ama projeyi **hemen silme** (1-2 hafta rollback için beklet).
10. Eski Vite Pages build env'leri/secret'ları artık gereksiz; temizlenebilir.

### Notlar / riskler
- **Kısa kesinti**: Adım 4-5 arası www birkaç saniye/dakika erişilemez olabilir. Düşük
  trafikli bir saatte yap.
- **TTL/propagasyon**: Cloudflare proxy'li olduğu için genelde hızlı (saniyeler-dakikalar),
  ama tarayıcı/DNS cache nedeniyle bazı kullanıcılar kısa süre eskiyi görebilir.
- **Sertifika**: Custom domain eklerken Cloudflare otomatik SSL verir; "Active" olmasını bekle.
- DNS cutover'ı CI deploy'larından bağımsızdır — deploy kotası harcamaz.

### Rollback
DNS değişikliğinden önce her şey geri alınabilir (canlı site Vite'ta). DNS sonrası sorun çıkarsa DNS'i eski kayda geri al (propagasyon gecikmesi olur).
