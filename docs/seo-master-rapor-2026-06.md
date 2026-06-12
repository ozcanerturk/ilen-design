# İlen Design — SEO MASTER RAPORU (Eksiksiz Birleşik Doküman)

> **Tarih:** 11 Haziran 2026 · **Site:** www.ilendesign.com
> **Hedef:** "dış mekan ahşap saksı" ve türevi aramalarda Google'da rakiplerin üzerine çıkmak.
>
> Bu doküman, üç turda yapılan TÜM analizlerin eksiksiz birleşimidir:
> 47 canlı URL'nin tek tek taranması · iç link grafiği çıkarımı · 7 farklı Google
> araması (SERP) analizi · 6 rakip sayfanın teknik sökümü · terim frekans (açık)
> analizi · Product şemasının alan alan doğrulaması · HTTP/cache/görsel altyapı
> denetimi · marka/off-page denetimi · 5 kod hatasının satır düzeyinde izlenmesi.

---

## A. YÖNETİCİ ÖZETİ — SIRALAMA DENKLEMİ

**(Teknik üstünlük ✅) × (İç link mimarisi 🔴) × (Kelime derinliği 🔴) × (Otorite/Marka 🔴)**

Çarpım olduğu için sıfır kalan çarpan her şeyi sıfırlar. Durum:

| Çarpan | Durum | Kanıt |
|---|---|---|
| Teknik / şema altyapısı | ✅ Rakiplerin tamamından üstün | İncelenen 6 rakibin HİÇBİRİNDE Product veya FAQPage şeması yok; sizde iade+kargo+ölçü+yorum dahil tam set var |
| İç link mimarisi | 🔴 Kırık (kök neden: lazy footer) | Footer SEO linkleri sunucu HTML'inde hiç yok; blog siteden kopuk ada; hedef sayfa sadece 7 iç link alıyor |
| Kelime derinliği | 🔴 Açık var | Hedef sayfa 878 kelime vs #1 rakip ~2.959; 28 ürün açıklaması kopya; blog 2 yazı × ~150-220 kelime; "çiçeklik" 0 kez |
| Otorite / marka | 🔴 Sıfır noktası | "İlen Design" tırnaklı aramada bile site çıkmıyor; CrUX saha verisi yok (trafik eşiğin altında); backlink izi yok. GSC KURULU ✅ → gerçek sıra verisi artık elinizde (S.1) |

**En kritik tek mesaj:** Kod tarafındaki en büyük kazanç footer'ın SSR'a alınması
(daha önce yapılmış SEO çalışmasını fiilen devreye alır). Kod dışındaki en büyük
kazançlar: GSC kurulumu, 28 ürün metni, blog, Google Business + marka inşası.

---

## B. METODOLOJİ — NELER YAPILDI

1. Sitemap'teki 47 URL'nin tamamı canlıdan indirildi; her sayfadan title, meta
   description, H1('ler), kelime sayısı, görsel sayısı, alt'sız görsel sayısı,
   JSON-LD şema tipleri, canonical, OG/Twitter etiketleri çıkarıldı.
2. 47 sayfanın `<a href>` linklerinden iç link grafiği kuruldu: gelen link
   sayıları, çapa metinleri, ana sayfadan BFS derinliği, yetim/ada sayfalar.
3. 7 Google araması yapıldı (ABD lokasyonlu — TR SERP'i birebir olmayabilir;
   kesin sıra verisi yalnızca GSC'den gelir): "dış mekan ahşap saksı",
   "ilendesign ahşap saksı", "özel ölçü ahşap saksı", "ahşap saksı fiyatları",
   "ahşap saksı bakımı nasıl yapılır", "ahşap çiçeklik dış mekan",
   "büyük ahşap saksı dış mekan fiyat" + marka aramaları ("İlen Design",
   "ilendesign", instagram handle).
4. 6 rakip sayfa söküldü: uygunahsap.com, ahsapsaksi.net, parksanahsap.com.tr,
   mertoglu.com.tr, woodzanya.com (+ kirtkirtahsap/evmodo URL kalıpları).
5. Rakip metinleri terim frekansına döküldü, hedef sayfayla kıyaslandı (terim açığı).
6. Product JSON-LD'nin tam alan dökümü alınıp Google Merchant gereksinimleriyle
   karşılaştırıldı.
7. HTTP başlıkları, TTFB zamanlamaları, URL varyant davranışları (trailing
   slash, büyük harf, query, 404), robots metaları, `custom-worker.ts` cache
   davranışı, görsel sunum zinciri (cdn-cgi varyantları, domainler) denetlendi.
8. Hata bulguları kodda satır düzeyine kadar izlendi (5 kod hatası + 1 kök neden).
9. PageSpeed Insights denendi: CrUX saha verisi YOK (düşük trafik göstergesi);
   lab ölçümü API günlük kotasına takıldı (anonim kota — kritik değil, sayfalar
   SSG+CDN+optimize görsellerle geliyor).

---

## C. SAĞLAM OLANLAR — DOKUNMAYIN (canlıda doğrulandı)

| Kontrol | Sonuç |
|---|---|
| Googlebot erişimi | 200 ✅ (Googlebot UA ile test edildi; Cloudflare engellemiyor) |
| HTTPS + HSTS | `max-age=31536000; includeSubDomains; preload` ✅ |
| HTTP sürümü | HTTP/2 ✅ |
| Title'lar | 47/47 benzersiz ✅, hedef kelime başta, "- İlen Design" şablonlu |
| Canonical | Tüm sayfalarda mutlak, www'lu, doğru ✅ |
| Trailing slash | 308 → slash'sız tek kanonik biçim ✅ |
| Olmayan sayfa | Gerçek 404 (soft-404 yok) ✅ |
| `/arama` | noindex,follow ✅ · `/favoriler` noindex,nofollow ✅ |
| Robots.txt | Doğru; `Disallow: /admin`, `Disallow: /*?*` (bilinçli), sitemap işaretli ✅ |
| Sitemap | 47 URL + görsel sitemap; `lastmod` gerçek ve güncel (10 Haziran) ✅ |
| SSG/Prerender | İçerik JS'siz HTML'de ✅ (footer HARİÇ — bkz. F.1) |
| Ürün şeması | Product tam set (detay: Bölüm I) — sektör lideri ✅ |
| Blog şeması | BlogPosting + Person + Breadcrumb + ImageObject ✅ |
| Yerel şema | LocalBusiness + PostalAddress (/iletisim) ✅ |
| Sosyal kartlar | og:title/description/image/image:alt/image:type/locale/site_name/type/url + twitter:card/title/description/image/image:alt — tam set ✅ |
| Favicon/manifest | ico + svg + 16/32 png + webmanifest — eksiksiz ✅ |
| Edge cache (worker) | 1 saat TTL, UA ayrımı yok (cloaking yok), cookie bypass ✅ |
| TTFB | 0.27s (ana) · 0.79s (kategori, cache miss) · 0.27s (ürün) ✅ |
| LCP görsel kurgusu | cdn-cgi varyantları (300w-1146w) + eager + fetchpriority=high + preload ✅ |
| Görsel dosya adları | Anahtar kelimeli (…ahsap-dis-mekan-saksi-antrasit-35x30x100.webp) ✅ |
| AggregateRating | Yalnızca gerçek yorumu olan üründe (sahte yıldız yok) ✅ |

---

## D. 47 SAYFANIN TAM DENETİM TABLOSU (ham veri)

| URL | Kelime | Görsel | Alt'sız | H1 |
|---|---|---|---|---|
| / | 1.020 | 33 | 0 | İlen Design — Doğal ve Özgün Tasarımlı Ahşap Saksılar |
| /urunler | 769 | 20 | 0 | 🔴 ÇİFT: "Tüm Ürünler" ×2 |
| /calismalarimiz | 460 | 5 | 1 | Öne Çıkan Projeler |
| /blog | 285 | 2 | 0 | Blog |
| /musteri-yorumlari | 340 | 1 | 1 | Müşteri Yorumları |
| /sikca-sorulan-sorular | 114 | 1 | 1 | Sıkça Sorulan Sorular |
| /hakkimizda | 295 | 7 | 4 | Ahşaba Hayat Veren Tasarımlar |
| /uretim-surecimiz | **66** | 1 | 1 | Üretim Sürecimiz |
| /iletisim | 169 | 1 | 1 | 🔴 ÇİFT: "İletişim - İlen Design" + "İletişim Bilgileri" |
| /kullanim-sartlari | 247 | 0 | 0 | Kullanım Şartları |
| /cerez-politikasi | 399 | 0 | 0 | Çerez Politikası ve Aydınlatma Metni |
| /urunler/35-lik-ahsap-saksi | 351 | 7 | 0 | 35'lik Ahşap Saksı |
| /urunler/dis-mekan-ahsap-saksi | **878** | 20 | 0 | Dış Mekan Ahşap Saksı |
| /urunler/ahsap-saksi | 715 | 20 | 0 | Ahşap Saksı |
| /urunler/50-lik-ahsap-saksi | 339 | 7 | 0 | 50'lik Ahşap Saksı |
| /urunler/60-lik-ahsap-saksi | 339 | 7 | 0 | 60'lık Ahşap Saksı |
| /urunler/70-lik-ahsap-saksi | 339 | 7 | 0 | 70'lik Ahşap Saksı |
| /blog/…nasil-secilir-boyut-ve-dayaniklilik-rehberi | 191 | 2 | 0 | (yazı başlığı) |
| /blog/…modelleri-ve-fiyatlari | 221 | 2 | 0 | (yazı başlığı) |
| /urun/… (28 ürün sayfası) | 510-586 | 10'ar | 0 | Ürün adı (35'liklerde "Pervazlı" içerir, title içermez) |

Ürün sayfaları tek tek: antrasit-35 (586), antrasit-50 (532), antrasit-60 (514),
antrasit-70 (518), bal-35 (511), bal-50 (522), bal-60 (514), bal-70 (514),
beyaz-35 (513), beyaz-50 (521), beyaz-60 (514), beyaz-70 (514), ham-35 (521),
ham-50 (513), ham-60 (517), ham-70 (511), mavi-35 (518), mavi-50 (514),
mavi-60 (517), mavi-70 (510), sari-35 (515), sari-50 (513), sari-60 (510),
sari-70 (514), turuncu-35 (512), turuncu-50 (514), turuncu-60 (514), turuncu-70 (514).

**Kelime derinliği değerlendirmesi** (thin eşiği ~300):
- 🔴🔴 /uretim-surecimiz (66) — sitenin en ince sayfası, oysa en güçlü E-E-A-T fırsatı
- 🔴 /sikca-sorulan-sorular (114), /iletisim (169), blog yazıları (191/221), /hakkimizda (295), /blog (285)
- 🔴 Boy kategorileri (339-351) — SEO bloğu yok
- 🟡 Ürünler (510-586) — hacim var ama şablondan, benzersiz değil
- ✅ Ana sayfa (1.020), hedef kategori (878 — rakip #1: ~2.959, fark kapatılmalı)

---

## E. TITLE / META DESCRIPTION DENETİMİ

**Title'lar:** 47/47 benzersiz ✅. Örnek kalıplar:
- Ana: "İlen Design - Doğal ve Özgün Ahşap Saksılar" ("dış mekan" İÇERMİYOR — bilinçli karar, bkz. Q.5)
- Kategori: "Dış Mekan Ahşap Saksı Modelleri ve Fiyatları - İlen Design" ✅
- Ürün: "Dış Mekan Ahşap Saksı Antrasit 35x30x100 - İlen Design" ✅

**Meta description sorunları:**
1. 🔴 **Kanibalizasyon:** `/urunler/ahsap-saksi` ile `/urunler/dis-mekan-ahsap-saksi`
   birebir AYNI description'ı kullanıyor → Google hangisini göstereceğine karar
   veremez, genelde ikisi de zayıflar. `ahsap-saksi`ye kendi metni yazılmalı
   (genel/çatı vurgusu), dış mekan mevcut kalmalı.
2. 🔴 **Ürün kopyaları:** 4 grup × 7 ürün aynı desc (yalnızca boy rakamı değişiyor;
   RENK hiç geçmiyor): "Dış mekan ahşap saksı (Yükseklik 35/50/60/70, En 30,
   Uzunluk 100). Özel ölçü, istenilen renk, uygun fiyat!…"
3. 🔴 **70'lik kategorisinde yanlış ölçü:** "70'lik ahşap saksı ve **60 cm** dış
   mekan ahşap saksı modelleri…" — kopyala-yapıştır hatası, admin'den düzeltilmeli.
4. 🔴 **Blog markdown sızıntısı:** "/blog/…nasil-secilir…" desc'i 287 karakter ve
   `**dış mekan ahşap saksı**` yıldızlarıyla basılıyor (kod hatası, bkz. F.3).
5. 🟡 **Uzunluk taşmaları** (Google ~155-160'ta keser): kategori desc'leri 209-210,
   /urunler 180, /iletisim 171, /cerez-politikasi 171 karakter.

---

## F. KOD HATALARI — SATIR DÜZEYİNDE (5 hata + 1 kök neden)

### F.1 🔴🔴 KÖK NEDEN: Lazy Footer — iç link stratejisi HTML'de YOK
- `src/components/layout/Footer.tsx:34-39` kategori SEO linklerini İÇERİYOR
  (önceki SEO çalışmasında eklendi; 27-29. satır yorumu "/urunler/dis-mekan-ahsap-saksi
  önceden YETİM idi" diye gerekçeyi bile yazıyor).
- AMA `src/app/(public)/PublicShellClient.tsx:326-330` footer'ı `React.lazy` +
  `shouldLoadFooter` koşuluyla yüklüyor; `src/hooks/useAppShellUi.ts:27` bu state'i
  `false` başlatıyor ve `useAppShellUi.ts:70`'te `runAfterCriticalPaint(...,
  FOOTER_IDLE_DELAY_MS)` ile YALNIZCA istemcide `true` yapıyor.
- **Sonuç: footer SSG HTML'ine hiç girmiyor.** Ana sayfa HTML'inde
  `/urunler/dis-mekan-ahsap-saksi`, `/blog`, `/uretim-surecimiz`,
  `/kullanim-sartlari` linki 0 adet. Googlebot JS render edebilir ama render
  ikinci dalga/bütçeli, idle-callback headless'ta garantisiz; HTML linki en
  güçlü sinyaldir ve şu an sıfır.
- **Çözüm:** Footer'ın statik link kısmı (keşfet + kategoriler + destek + yasal)
  sunucuda render edilen hafif `<footer>` olarak layout'a alınmalı; etkileşimli/
  ağır kısımlar lazy kalabilir. HTML maliyeti birkaç KB, SEO değeri tüm iç link
  mimarisi. **Kod backlog'unda 1 numara.**

### F.2 🔴 Çift H1 (iki sayfa)
- `/urunler`: `src/app/(public)/urunler/page.tsx:74` sr-only `<h1>Tüm Ürünler</h1>`
  + `src/app/(public)/urunler/Products.tsx:1344` görünür `<h1>{activeCategory}</h1>`
  → aynı metinli 2 H1. (Kategori sayfasında aynı sorun `[kategori]/page.tsx:191-194`'te
  h2'ye düşürülerek çözülmüştü; /urunler atlanmış.)
- `/iletisim`: `src/app/(public)/iletisim/page.tsx:53` sr-only `<h1>İletişim - İlen
  Design</h1>` + `src/app/(public)/iletisim/Contact.tsx:221` görünür `<h1>İletişim
  Bilgileri</h1>`.
- **Çözüm:** her ikisinde sr-only `<h1>` → `<h2>`.

### F.3 🔴 Blog meta description: markdown sızıntısı + 300 karakter
- `src/app/(public)/blog/[slug]/page.tsx:47-50`:
  `truncateSeoDescription(post.seoDescription || post.excerpt || post.title, 300)`
- (a) markdown işaretleri (`**`) temizlenmiyor → SERP'te yıldızlı görünüyor;
  (b) 300 limiti meta için fazla (fonksiyon varsayılanı zaten 155:
  `src/utils/seoPath.js:55-59`).
- **Çözüm:** markdown soyma + meta için 155 (BlogPosting şemasındaki description
  300 kalabilir).

### F.4 🔴 dateModified GELECEK tarihli (kod + veri)
- Canlıda Product şemasında `dateModified: 2026-08-04T21:00Z` (denetim günü 11
  Haziran!) ama sayfadaki yorumlar 8-9 Haziran tarihli.
- Kaynak: `src/app/(public)/urun/[slug]/page.tsx:131` →
  `dateModified: aggregateRating?.latestReviewAt`. Snapshot'taki `latestReviewAt`e
  gelecek tarihli (muhtemelen salt-tarih yanlış girilmiş; `21:00Z` = TR gece
  yarısı izi) bir yorum kaydı karışmış.
- **Çözüm:** (a) Veri: Firestore'da 4-5 Ağustos 2026 tarihli yorum kaydını düzelt;
  (b) Kod guard: gelecek tarihli `latestReviewAt` bugüne kısılsın/yok sayılsın.

### F.5 🟡 Kategori desc'lerine truncate uygulanmıyor
- Kategori `page.tsx:72-75` admin desc'ini olduğu gibi basıyor (canlıda 209-210
  krk). Koddaki "admin desc ~155 tutulur" varsayımı veriyle uyuşmuyor.
- **Çözüm:** metadata yolunda `truncateSeoDescription(desc)` uygula.

### F.6 🟡 Varsayılan OG görseli favicon
- `src/utils/seo.ts:17`: `DEFAULT_OG_IMAGE = …/favicon/favicon-512x512.png` —
  kapak görselsiz sayfaların WhatsApp/Facebook önizlemesi 512px kare favicon.
- **Çözüm:** 1200×630 markalı `og-default.jpg` (ürün kolajı + logo) üret,
  `public/`e koy, sabiti değiştir.

### F.7 🟡 "Pervazlı" title tutarsızlığı — KOD DEĞİL VERİ (kod izlemesiyle netleşti)
- 35'lik ürünlerde H1: "Ahşap Dış Mekan Saksı **Pervazlı** Bal 35x30x100";
  title: "Dış Mekan Ahşap Saksı Bal 35x30x100" (Pervazlı YOK). "Pervazlı ahşap
  saksı" niş aramasını hiçbir title yakalamıyor.
- **Kök neden:** `urun/[slug]/page.tsx:47` title'ı `product.seoTitle ||
  product.name`'den okur, hiçbir şey kırpmaz. Admin'de girilen `seoTitle`
  "Pervazlı"sız yazılmış. **Çözüm:** 28 ürün metni admin'den girilirken
  (S.5) pervazlı modellerin seoTitle'ına "Pervazlı" eklenmeli.

---

## G. VERİ HATALARI (kod değil — admin/Firestore'dan düzeltilecek)

1. 🔴 `ahsap-saksi` kategorisine KENDİ meta description'ı (kanibalizasyon — E.1).
2. 🔴 70'lik kategorisindeki "60 cm" → "70 cm" (E.3).
3. 🔴 28 ürün açıklaması kopya — hazır benzersiz metinler:
   [seo-urun-icerikleri.md](seo-urun-icerikleri.md). Her ürün 5 alan: description,
   seoTitle, seoDescription, seoImageAlt, seoKeywords. Günde 5-6 ürün = 1 hafta.
4. 🔴 Gelecek tarihli yorum kaydı (F.4-a).
5. 🟡 8 görselde alt metni eksik: /hakkimizda (4), /calismalarimiz (1),
   /musteri-yorumlari (1), /sikca-sorulan-sorular (1), /uretim-surecimiz (1),
   /iletisim (1).

---

## H. İÇ LİNK GRAFİĞİ (47 sayfanın tam analizi)

### H.1 Gelen iç link sayıları

| Sayfa | Gelen link | Yorum |
|---|---|---|
| / + 6 hub (iletisim, hakkimizda, urunler, calismalarimiz, musteri-yorumlari, sss) | 47'şer | Header her sayfada ✅ |
| /favoriler, /urunler/indirimli | 47'şer | Header (sitemap dışı) |
| Ürün sayfaları | 8-20 | Benzer ürün karuselleri |
| Boy kategorileri (35/50/60/70'lik) | 14'er | /urunler yan paneli + breadcrumb |
| **/urunler/dis-mekan-ahsap-saksi (HEDEF)** | **7** | 🔴 Ürünlerden bile az |
| /urunler/ahsap-saksi | 7 | 🔴 |
| /blog, 2 blog yazısı | 2'şer | 🔴🔴 ADA: sadece birbirlerine link veriyorlar |
| /uretim-surecimiz, /kullanim-sartlari, /cerez-politikasi | **0** | 🔴🔴 YETİM |

### H.2 Bulgular
- **Blog adası:** /blog ve yazılar siteden HTML linki almıyor; yalnızca
  sitemap'ten keşfediliyor. İçerik stratejisinin motoru bloga PageRank akmıyor.
  (Kök neden: F.1 lazy footer.)
- **Hedef sayfa link açlığında:** Sitenin en önemli sayfası iç link sıralamasında
  sondan üçüncü. Çapa metinleri doğru ("Dış Mekan Ahşap Saksı" ×6, "Dış Mekan
  Ahşap Saksı 28" ×1) ama az.
- **`/urunler/indirimli` tutarsızlığı:** 47 link alıyor, kendi canonical'ı var,
  robots meta YOK (indekslenebilir), ama sitemap'te değil. Karar: kalıcı
  vitrinse lead metni + sitemap ("indirimli ahşap saksı" aramasını yakalar);
  değilse noindex,follow. Öneri: sitemap'e ekle + kısa açıklama bloğu.
- **BFS derinliği:** ana sayfadan kategoriler 2 tık (footer SSR olunca 1 tık
  olur); blog/üretim/yasal sayfalara hiç yol yok.
- **Footer fix sonrası ek iç link önerileri:** ana sayfaya görünür "Kategoriler"
  vitrini; blog yazılarından kategori/ürünlere bağlam linkleri; ürün
  açıklamalarından kategoriye dönüş linki.

---

## I. ŞEMA (JSON-LD) DENETİMİ

### I.1 Sayfa bazında kapsama

| Sayfa | Mevcut şemalar | Eksik/Fırsat |
|---|---|---|
| / | Organization, WebSite, WebPage, SearchAction | Organization'da address/contactPoint yok; sameAs yalnızca Instagram |
| /urunler | CollectionPage, **ItemList** ✅ | — (bu kod kategorilere uyarlanacak) |
| Kategoriler (6) | BreadcrumbList (+yalnız dış-mekanda FAQPage) | **ItemList yok**; 5'inde FAQ yok |
| Ürünler (28) | Product, Offer, OfferShippingDetails, MerchantReturnPolicy, DefinedRegion, Brand, BreadcrumbList (+3'ünde AggregateRating/Review) | Galeri (çoklu image) |
| Blog yazıları | BlogPosting, Person, BreadcrumbList, ImageObject, WebPage | ✅ |
| /blog | CollectionPage, ItemList, BlogPosting, Breadcrumb | ✅ |
| /calismalarimiz | CollectionPage, CreativeWork, ImageObject, ItemList, Place | ✅ |
| /sikca-sorulan-sorular | FAQPage, Question, Answer | Breadcrumb yok (küçük) |
| /iletisim | ContactPage, LocalBusiness, Organization, PostalAddress, Country | ✅ |
| /musteri-yorumlari | **HİÇ YOK** | Asgari WebPage+Breadcrumb; asıl değer: yorumları İLGİLİ ÜRÜN sayfalarına Review olarak akıtmak |
| /hakkimizda | **HİÇ YOK** | AboutPage |
| /uretim-surecimiz | **HİÇ YOK** | WebPage/HowTo (+video çekilirse VideoObject) |

### I.2 Product şeması — tam alan dökümü (örnek: antrasit-35)
Mevcut ve doğru: `name`, `description`, `image`, `category`, `material: Ahşap`,
`color`, `sku`, `productID`, `brand` (Brand: İlen Design), `additionalProperty`
(Yükseklik 35 cm / En 30 cm / Uzunluk 100 cm), `offers.url/price: 1650/
priceCurrency: TRY`, `priceValidUntil: 2027-12-31`, `availability: InStock`,
`itemCondition: NewCondition`, `shippingDetails` (TR; handlingTime 1-3 gün +
transitTime 1-3 gün), `hasMerchantReturnPolicy` (TR, 14 gün, ReturnByMail,
ReturnShippingFees), `aggregateRating` (5/5, 2 oy), `review` ×2 (gerçek, tarihli).

Kusurlar: 🔴 `dateModified` gelecek tarihli (F.4) · 🟡 `image` tek görsel (galeri 0/28)
· 🟡 `gtin/mpn` yok — el yapımı ürün için NORMAL, GSC'de uyarı çıkabilir, ceza değil.

Notlar: AggregateRating yalnızca 3/28 üründe (antrasit-35, antrasit-50, beyaz-50)
— yıldız yalnızca yorumu olan üründe çıkar → yorum kampanyası ürünlere
DAĞITILMALI (Q.4). Sitelinks SearchBox (SearchAction) Google tarafından Ekim
2023'te emekliye ayrıldı — zararsız, kalabilir, efor harcamayın.

---

## J. HTTP / ALTYAPI DENETİMİ

| Kontrol | Sonuç |
|---|---|
| `http://www.ilendesign.com` | 200 ✅ |
| `https://ilendesign.com` | 301 → www ✅ |
| **`http://ilendesign.com` (www'suz+http)** | 🔴 **522 — HÂLÂ BOZUK** (önceki denetimden beri). Çözüm Cloudflare paneli: kök domain kaydı proxied (turuncu bulut) + "Always Use HTTPS" + gerekirse Redirect Rule `ilendesign.com/* → https://www.ilendesign.com/$1` (301) |
| Trailing slash | 308 redirect ✅ |
| BÜYÜK harf URL | 404 (duplicate riski yok) |
| Query'li URL (?utm=…) | 200 + doğru canonical ✅ (robots `?*` taramayı engelliyor — bilinçli, dokunmayın) |
| Ham HTML boyutu | 565KB (ana), ~330-337KB (ürün/kategori) — sıkıştırmayla sorun değil, not |
| Edge cache | `custom-worker.ts`: TTL 1 saat; yalnızca GET + cookie'siz + 200 text/html; UA/bot ayrımı YOK (cloaking riski yok); `_rsc` hariç; Vary-strip yalnız HTML. Yanıttaki 1 yıllık `s-maxage` yalnız worker cache'ini atlayan HEAD'lerde görünür; GET'ler 1 saatlik tazelik alır ✅ |
| GSC | ✅ **KURULU** (DNS doğrulamalı — sayfada meta tag bu yüzden yok). Görev artık kurulum değil, VERİYİ KULLANMAK → S.1 |
| CrUX saha verisi | YOK — normal ve "düzeltilecek" bir şey değil: CrUX, son 28 günde yeterli gerçek Chrome kullanıcısı örneği isteyen bir eşikle çalışır; eşiğin altındaki siteler veri alamaz. GSC'deki Core Web Vitals raporu da aynı kaynağı kullandığından "yeterli veri yok" gösterir. Trafik büyüyünce kendiliğinden dolar — KPI tablosunda (U) trafik eşiği göstergesi olarak zaten izleniyor. O zamana dek hız için lab ölçümü (PageSpeed Insights arayüzü / Lighthouse) yeterli |

---

## K. GÖRSEL ALTYAPI DENETİMİ

- **İki ayrı görsel domaini:** ürün görselleri `image-uploader.ilendesignn.workers.dev`
  (sitemap'te 28 görsel), içerik görselleri `images.ilendesign.com` (2 görsel).
  Öneri: ürün görselleri de `images.ilendesign.com`a alınmalı (worker'a CNAME/route)
  — marka tutarlılığı + workers.dev bağımlılığının kalkması. Göçte eski URL'lere 301 şart.
- Orijinal ürün görseli 426KB WebP; sayfada `/cdn-cgi/image` ile 300w/600w/900w/1146w
  varyantları + LCP `eager + fetchpriority=high + preload` ✅. Schema/sitemap'in
  orijinale işaret etmesi Google Görseller için doğru tercih.
- Ürün görsel alt metinleri dolu ✅; 8 statik sayfa görselinde alt eksik (G.5).
- Galeri 0/28 — ürün başına tek görsel: Google Görseller trafiği ve zengin
  sonuçta çoklu resim kaybı. Rehber: [seo-urun-galeri-rehberi.md](seo-urun-galeri-rehberi.md).

---

## L. SERP ANALİZLERİ — 7 ARAMA (ham sonuçlar)

> Aramalar ABD lokasyonlu; TR SERP birebir olmayabilir. Kesin sıra = yalnızca GSC.

### L.1 "dış mekan ahşap saksı" (ana hedef)
İlk 10: uygunahsap.com (×2), ahsapsaksi.net/saksi/dis-mekan-ahsap-saksi,
akakce.com, trendyol.com, eng.mertoglu.com.tr, parksanahsap.com.tr,
evmodo.com.tr, woodechome.com, kirtkirtahsap.com. **İlen Design YOK.**
Kazanan kalıp: title'da "modelleri/fiyatları" (sizde ✅).

### L.2 "ilendesign ahşap saksı" (marka+kelime)
Sonuçlar tamamen jenerik (akakce, hepsiburada, saksici, cetinkaya, n11,
greenmall, yapaycicekdeposu, ahsapsaksidunyasi, trendyol). **Site çıkmıyor.**

### L.3 "özel ölçü ahşap saksı"
akakce, saksici.net, ciceksepeti, uygunahsap (lambri), woodzanya, architab,
hepsiburada, yildizpark. **Hiçbir üreticinin ADANMIŞ "özel ölçü" sayfası yok →
BOŞ POZİSYON.** Sizin ana farklılaştırıcınız tam bu (bkz. Q.1). Piyasa verisi:
büyük boy 6-7.000 TL, küçük boy 3-4.000 TL.

### L.4 "ahşap saksı fiyatları"
akakce, ahsap-yapimarket, trendyol (199,90-2.850 TL), sahibinden, uygunahsap,
woodzanya, paliahsap (935-4.000 TL), yildizpark, hepsiburada. Fiyat odaklı
SERP; **1.650 TL fiyatınız piyasa ortasının altında, rekabetçi** → fiyat tablolu
içerik fırsatı.

### L.5 "ahşap saksı bakımı nasıl yapılır"
**#1: paliahsap.com'un 2021 tarihli blog yazısı** — üretici blog yazısı bu nişte
5 yıldır tek başına sıralanıyor. Diğerleri: agaclar.net (forum!), ahsap-yapimarket
blog, homify, ahsapconsept ("Modelleri ve **2026 Fiyatları**" — yıl-title kalıbı),
istiklalmoble, kastasaksi. **Düşük rekabet — planlanan "bakım" yazısı en hızlı
kazanılacak sayfa.**

### L.6 "ahşap çiçeklik dış mekan"
#1: kirtkirtahsap (URL'sinde "çiçeklik" geçen ürün sayfası), akakce'nin AYRI
`ahsap-ciceklik` kategorisi, parksan, evmodo, IKEA, uygunahsap'ın "işletmelere
özel ahşap saksı" BLOG yazısı (rakip içerik pazarlaması yapıyor), ciceksepeti,
mandu. **"Çiçeklik" eş anlamlı ailesi doğrulandı — sizde 0 kez geçiyor.**

### L.7 "büyük ahşap saksı dış mekan fiyat"
**uygunahsap 10 sonucun 3'ünü alıyor** (ana sayfa + model bazlı alt sayfalar:
lambri vb.) → model/kullanım bazlı ek sayfalar SERP kapsamını çoğaltıyor.
Hepsiburada kategori ortalaması 2.998 TL (bant ~300-12.500 TL) → 1.650 TL
ortalamanın altında.

### L.8 Marka aramaları ("İlen Design" tırnaklı, "ilendesign", instagram)
Hiçbirinde site/profil çıkmıyor. "ilen design" arayanlar İrlandalı tasarımcının
@ilen.designs hesabını ve "Ahşap Design" adlı İstanbul firmalarını buluyor
(isim çakışması). Rakip @saksiimalat (Salim Design - Saksı İmalatı) 20.000
takipçiyle aramada görünüyor → Instagram bu nişte marka inşa ediyor.

---

## M. RAKİP TEKNİK MATRİSİ (canlıda söküldü)

| Site | Sayfa kelimesi | Product şema | FAQ şema | Yerel şema | Meta desc | Zayıf noktası |
|---|---|---|---|---|---|---|
| **ilendesign.com (siz)** | 878 (hedef) | ✅ tam set | ✅ | ✅ (/iletisim) | ✅ | Kelime hacmi, iç link, yaş, backlink, marka |
| uygunahsap.com (#1) | ~2.959 | ❌ | ❌ | ✅ Store+GeoCoordinates (ana sayfada) | ✅ | Şemasız ürünler; ama içerik hacmi + model alt sayfaları + blog ile SERP'i domine ediyor |
| parksanahsap.com.tr | ~2.057 | ❌ | ❌ | ❌ | ✅ | **SIFIR şema** |
| mertoglu.com.tr | ~1.171 | ❌ | ❌ | ❌ | **YOK** | Desc bile yok; kurumsal sayfası İngilizce |
| woodzanya.com | ~1.077 | ❌ | ❌ | ❌ | ✅ | Yalnızca Breadcrumb |
| ahsapsaksi.net | ölçülemedi | ❌ | ❌ | ❌ | — | **Kırık** (boş title döndürüyor) — geçilebilir |
| akakce/trendyol/hepsiburada/n11 | — | — | — | — | — | Devasa otorite: organikte geçilmez, İÇLERİNDE yer alınır (S.8) |

**Çıkarım:** Rakipler kelime hacmi + domain yaşı + (uygunahsap) yerel sinyalle
sıralanıyor; teknik olarak hepsi zayıf. Kelime hacmi kapatıldığında şema
avantajınız zengin sonuçlarda (yıldız, SSS akordiyonu, fiyat) CTR farkı yaratır.

---

## N. TERİM AÇIĞI ANALİZİ (rakip metin frekansı ↔ hedef sayfa)

Hedef sayfanın en sık terimleri: ahşap(96), saksı(92), mekan(60), satan(20),
fırsat(20), pervazlı(10), antrasit/beyaz/mavi(8'er), özel(6)…

Rakiplerde sık geçip **sizde hiç/az geçen** anlamlı terimler ve aksiyonları:

| Terim | Sizde | Önem | Nereye |
|---|---|---|---|
| **çiçeklik** | 0 | Eş anlamlı arama ailesi; Akakçe'nin ayrı kategorisi var; kirtkirt URL'le #1 | Kategori bloğu ("ahşap çiçeklik olarak da bilinen…"), ürün metinleri, 1 blog yazısı |
| **fiyat** | 2 | Title "Fiyatları" vaat ediyor, sayfa anlatmıyor | Kategori bloğuna fiyat aralığı cümlesi/tablosu |
| **kargo/teslimat** | 0 | Satın alma kararı kriteri; şemada 1-3 gün zaten var | Kategori SSS'ine "Kargo süresi nedir?" + görünür metin |
| **montaj(lı)** | yalnız SSS cevabında | Gerçek farklılaştırıcınız | Lead cümlesine |
| dekoratif, lambri, seperatör(lü) | 0 | Model çeşitliliği sinyali | Uygun düştükçe |
| tahta saksı, saksılık | 0 | Eş anlamlı yakalama | Blog + kategori metni, doğal kullanım |

> ⚠️ Terimler DOĞAL cümleler içinde; eş anlamlı sıralamak (stuffing) spam sinyali.

---

## O. KELİME → SAYFA EŞLEME MATRİSİ

| Arama | Hedef sayfa | Durum | Eksik |
|---|---|---|---|
| dış mekan ahşap saksı | /urunler/dis-mekan-ahsap-saksi | Sayfa hazır | İç link + kelime hacmi + otorite |
| ahşap saksı | /urunler/ahsap-saksi | 🔴 desc kopya, blok yok | E.1 + kategori bloğu |
| ahşap saksı fiyatları | blog "modelleri ve fiyatları" | 🔴 221 kelime | Fiyat tablolu 1.000+ kelime (yıl-title kalıbı değerlendirilebilir) |
| 35/50/60/70'lik ahşap saksı | boy kategorileri | 🔴 thin (339-351) | Boy bazlı SEO blokları |
| özel ölçü ahşap saksı | YOK | 🟢 SERP'te boşluk | Yeni landing page (Q.1) |
| ahşap çiçeklik | hedef kategori (terim olarak) | 🔴 0 kez | N tablosu |
| pervazlı ahşap saksı | ürünler | 🟡 title'da yok | F.7 |
| ahşap saksı bakımı | YOK | 🟢 düşük rekabet (L.5) | Blog yazısı — ilk yayınlanacak |
| indirimli ahşap saksı | /urunler/indirimli | 🟡 sitemap dışı | H.2 kararı |
| kafe/işletme saksı | /calismalarimiz | 🟡 tek sayfa | Proje URL'leri + blog |
| balkon saksı | YOK | Blog planında | Yazı |
| büyük ahşap saksı | YOK | uygunahsap domine | Orta vade: kullanım bazlı sayfa (içerik dolunca) |

---

## P. MARKA / OFF-PAGE DENETİMİ

- "İlen Design" (tırnaklı), "ilendesign", "ilen.designn instagram" → ÜÇÜNDE DE
  site/profil çıkmıyor. Keşfedilebilir off-page ayak izi (dizin, pazaryeri,
  basın, sosyal görünürlük) tespit edilemedi.
- İsim çakışması: @ilen.designs (İrlanda), "Ahşap Design" (İstanbul, 2 ayrı firma),
  ELİNNA vb. Marka araması kazanılmadıkça müşteri sizi ararken başkasını bulur.
- Organization `sameAs` yalnızca Instagram (`instagram.com/ilen.designn`).
- Rakip kanıtı: @saksiimalat 20K takipçi — Instagram bu nişte çalışıyor.
- **Aksiyonlar:** (1) Google Business Profile — marka aramasında panel görünmenin
  en hızlı yolu; (2) Trendyol/Hepsiburada mağaza profilleri — satış + marka çapası
  + link; (3) Instagram bio site linki + handle tutarlılığı + düzenli içerik;
  (4) Yandex/Foursquare/yerel dizinler; (5) `sameAs`e tüm profiller.

---

## Q. İÇERİK MİMARİSİ ÖNERİLERİ

### Q.1 "Özel Ölçü Ahşap Saksı" landing page — SERP'te boş pozisyon
`/ozel-olcu-ahsap-saksi`: adım adım sipariş, ölçü-fiyat mantığı, örnek özel
üretimler, SSS (teslim süresi, renk, maksimum ölçü), WhatsApp CTA. 800+ kelime
+ FAQPage. Rakipsiz aramada ilk sayfa şansı en yüksek yeni sayfa; ziyaretçisi
doğrudan sipariş niyetli.

### Q.2 /uretim-surecimiz → E-E-A-T merkezi (şu an 66 kelime + yetim)
Malzeme seçimi → kesim → membran → boya/vernik → montaj → paketleme; her adım
2-3 cümle + alt metinli atölye fotoğrafı; varsa video → VideoObject. "Gerçek
üretici" kanıtı — rakiplerin çoğu bayi.

### Q.3 /hakkimizda güçlendirme (295 kelime, 4 alt'sız görsel, şemasız)
Kuruluş hikâyesi, kim üretiyor (isim/yüz), kaç yıldır, nerede; AboutPage şeması.

### Q.4 Yorum stratejisi
Yıldız yalnızca yorumlu üründe çıkar (3/28). Müşteriden SATIN ALDIĞI ÜRÜNÜN
sayfasına yorum isteyin: 6-12 üründe 2-3'er yorum > 1 üründe 30 yorum.
Gerçeklik kuralları: [seo-yorum-gercekligi-ispat.md](seo-yorum-gercekligi-ispat.md).

### Q.5 Ana sayfa title kararı (bilinçli trade-off — ŞİMDİLİK DOKUNMAYIN)
Mevcut: "İlen Design - Doğal ve Özgün Ahşap Saksılar" ("dış mekan" yok).
Alternatifin artısı: en güçlü sayfa hedef kelimeye oy verir; eksisi: kategoriyle
kanibalizasyon. GSC kurulu — Performans raporunda ana sayfayı (sayfa filtresi: /)
seçip hangi sorgulardan gösterim aldığına bakın: "dış mekan…" sorgularında
ana sayfa kategorinin önüne geçiyorsa dokunmayın; hiç gösterim almıyorsa
title'a "Dış Mekan Ahşap Saksı" eklemek denenebilir.

### Q.6 Blog kümesi (mevcut 2 yazı 191/221 kelime)
Hazır metinler: [seo-blog-icerikleri.md](seo-blog-icerikleri.md). Sıra: önce
"bakım" yazısı (L.5 kanıtı — en düşük rekabet), sonra fiyat tablolu güncelleme,
sonra: balkon saksı seçimi, kafe/işletme, ahşap vs plastik, saksı ölçüsü rehberi,
renk rehberi (antrasit/bal/beyaz), özel ölçü sipariş. Her yazı 800-1500 kelime +
sonunda kategori/ürün linki. Ritim: ayda 2 yazı.

### Q.7 Orta vade yapısal
Portfolyo projelerine ayrı URL (`/calismalarimiz/[slug]`) — "kafe ahşap saksı"
uzun kuyruğu. Kullanım bazlı kategoriler ("büyük ahşap saksı") — yalnızca mevcut
kategorilerin içerik blokları dolduktan sonra (boş sayfa çoğaltmak zarar).

---

## R. KOD BACKLOG'U — NİHAİ ÖNCELİK SIRASI

> **✅ GÜNCELLEME (11 Haziran 2026): Paket 1'in TAMAMI + kategori SEO blokları
> (Paket 2 #10) KODA UYGULANDI** — typecheck/lint/build doğrulandı; build çıktısı
> HTML'inde footer linkleri, tek H1'ler, ItemList ve zengin Organization teyit edildi.
> **Deploy bekleniyor** (`npm run next:cloudflare:deploy`, admin "Canlıya Yayınla"
> ile taze snapshot alındığından emin olun) → sonrası GSC'den yeniden dizin isteği.
> Notlar: (a) **#8 OG default görseli UYGULANDI** — `public/og-default.jpg`
> (1200×630) eklendi; `DEFAULT_OG_IMAGE` + kök layout + ana sayfa ona işaret
> ediyor. Organization/LocalBusiness `logo` alanı bilinçli olarak KARE favicon'da
> bırakıldı (`SITE_LOGO_IMAGE`) — Google logo alanında kare görsel bekler.
> (b) F.7 "Pervazlı" KOD sorunu ÇIKMADI — title `seoTitle || name`
> okuyor; admin'de seoTitle "Pervazlı"sız girilmiş → 28 ürün metni girilirken
> düzeltilecek VERİ işi (S.5'e taşındı). (c) Kategori sayfasında görünür paragraflar
> artık zengin editoryal içeriği (categorySeoContent) tercih ediyor; admin
> description meta'da kullanılmaya devam ediyor, SSS'te admin önceliği korunuyor.
> (d) dateModified için kod guard'ı eklendi; Firestore'daki ileri tarihli yorum
> kaydının düzeltilmesi (S.4) hâlâ gerekli (kayıt yanlış kalmaya devam ediyor).

**Paket 1 — Acil (~yarım gün, tek deploy):**

| # | İş | Dosya/Satır | Efor | Etki |
|---|---|---|---|---|
| 1 | 🔴🔴 Footer'ı SSR'a al | `PublicShellClient.tsx:326`, `useAppShellUi.ts:70`, `Footer.tsx` | 1-2 saat | **ÇOK YÜKSEK** — yapılmış SEO işini devreye alır; blog adası + yetimler + hedef sayfa link açlığı tek hamlede çözülür |
| 2 | 🔴 dateModified guard (gelecek tarih → bugün) | `urun/[slug]/page.tsx:131` + snapshot üretimi | 30 dk | Orta |
| 3 | 🔴 Çift H1 ×2 (sr-only h1→h2) | `urunler/page.tsx:74`, `iletisim/page.tsx:53` | 5 dk | Orta |
| 4 | 🔴 Blog desc markdown strip + 155 | `blog/[slug]/page.tsx:47` | 15 dk | Orta (CTR) |
| 5 | 🟡 Kategori desc truncate 155 | `urunler/[kategori]/page.tsx:72-75` | 10 dk | Küçük |
| 6 | 🟡 Kategorilere ItemList şeması | `[kategori]/page.tsx` (/urunler'den uyarla) | 30 dk | Orta |
| 7 | 🟡 Organization zenginleştirme (sameAs tümü, address, contactPoint) | `_lib/StructuredData.tsx` | 30 dk | Orta |
| 8 | 🟡 OG default 1200×630 | `utils/seo.ts:17` + `public/` | 30 dk + tasarım | Orta |
| 9 | 🟡 "Pervazlı" title koru | `utils/seo.ts` | 15 dk | Küçük-orta |

> **✅ GÜNCELLEME 2 (11 Haziran 2026, deploy sonrası):** Paket 2'nin #11-#14'ü de
> uygulandı: `/urunler/indirimli` + yeni landing sitemap'e eklendi; /hakkimizda
> (AboutPage) ve /uretim-surecimiz (WebPage) şemaları eklendi (**/musteri-yorumlari
> kullanıcı kararıyla kapsam dışı bırakıldı**); `/ozel-olcu-ahsap-saksi` landing
> page'i yayında (667+ kelime, 5 soruluk FAQPage, WhatsApp CTA, kategorilere
> anahtar kelimeli linkler, footer "Kategoriler" bölümüne eklendi); blog
> yazılarına sunucu-render "İlgili Ürünler" bloğu (3 ürün kartı + dış mekan ve
> özel ölçü linkleri) eklendi. Typecheck/lint/build (55 sayfa) doğrulandı.
> **Yeniden deploy gerekiyor.** Kalan kod işleri: #15 portfolyo URL'leri (içerik
> dolunca), #16 görsel domain konsolidasyonu (Cloudflare yapılandırması gerekli).

**Paket 2 — İçerikle birlikte:**

| # | İş | Efor | Etki |
|---|---|---|---|
| 10 | 5 kategoriye SEO bloğu + SSS (`categorySeoContent.ts`) — N tablosundaki terimler (çiçeklik/fiyat/kargo/montaj) gömülerek | 2-3 saat | **YÜKSEK** |
| 11 | /urunler/indirimli kararı (sitemap + lead VEYA noindex) | 30 dk | Küçük-orta |
| 12 | /musteri-yorumlari + /hakkimizda + /uretim-surecimiz şemaları | 1 saat | Küçük |
| 13 | Özel ölçü landing page (Q.1) | 3-4 saat | **YÜKSEK** (rakipsiz kelime) |
| 14 | Blog "İlgili Ürünler" bloğu (`BlogArticle.tsx`) | 1-2 saat | Orta |
| 15 | Portfolyo proje URL'leri | yarım gün | Orta |
| 16 | Görsel domain konsolidasyonu (workers.dev → images.ilendesign.com, 301'li) | yarım gün | Küçük (uzun vade) |

**Deploy sonrası her pakette:** GSC → güncellenen sayfalar için "Dizine eklenmesini iste".

---

## S. VERİ / OPERASYON BACKLOG'U (kod dışı — asıl sıralama bunlardan gelir)

> **📋 12 Haziran 2026:** Bu bölümün admin paneli işleri, hazır metinlerle tek
> uygulama listesinde toplandı: **[admin-uygulama-listesi-2026-06.md](admin-uygulama-listesi-2026-06.md)**
> (kategori açıklamaları, 28 ürün, 6 blog tam metni, galeri/alt metinleri, yorum
> tarihi düzeltmesi — sıralı, kopyala-yapıştır hazır).

| # | İş | Kaynak/Detay | Etki |
|---|---|---|---|
| 1 | **GSC verisini kullan (kurulu ✅):** (a) Sitemaps → sitemap.xml gönderilmiş mi, durum "Başarılı" mı; (b) Sayfalar → 47 URL'nin kaçı "Dizine eklendi", dışlananlar neden; (c) Performans → "dış mekan ahşap saksı" ve tüm sorgular için ORTALAMA POZİSYON baseline'ını not et; (d) Performans → 11-20. sıradaki (2. sayfa) sorguları listele = en hızlı kazanç hedefleri; (e) Ürünler/Alışveriş raporundaki şema uyarılarını gözden geçir (gtin uyarısı normaldir); (f) her deploy sonrası güncellenen URL'lere "Dizine eklenmesini iste" | **KRİTİK** — gerçek sıra verisi artık elinizde; tüm strateji bu baseline'a göre ince ayarlanacak |
| 2 | Cloudflare: http www'suz 522 düzelt | Bölüm J | Orta |
| 3 | `ahsap-saksi` kategorisine kendi desc'i + 70'lik "60cm" düzeltme | Admin (E.1, E.3) | Yüksek |
| 4 | Gelecek tarihli yorum kaydını düzelt | Firestore (F.4) | Orta |
| 5 | 28 ürün açıklaması (5 alan × 28) | [seo-urun-icerikleri.md](seo-urun-icerikleri.md) — günde 5-6 ürün = 1 hafta | **YÜKSEK** |
| 6 | 8 görsele alt metni | G.5 listesi | Küçük |
| 7 | İlk 8-10 ürüne galeri görseli | [seo-urun-galeri-rehberi.md](seo-urun-galeri-rehberi.md) | Yüksek (Görseller) |
| 8 | Blog: "bakım" yazısı → fiyat tablolu güncelleme → 4 hazır yazı → ayda 2 ritim | [seo-blog-icerikleri.md](seo-blog-icerikleri.md), Q.6 | **YÜKSEK** |
| 9 | Google Business Profile + ürünlere dağıtılmış 10-15 gerçek yorum | P + Q.4 | **YÜKSEK** (yerel + marka) |
| 10 | Pazaryeri mağazaları (Trendyol/Hepsiburada/n11) | SERP'in yarısı onlarda; profil = link + marka | Yüksek |
| 11 | Backlink: dizinler → dekorasyon blogları/mikro-influencer → yerel basın ("el yapımı atölye" hikâyesi) | Satın alınmış toplu link YASAK (ceza) | Yüksek (uzun vade) |
| 12 | Üretim süreci fotoğraf/video çekimi | Q.2 | Orta (E-E-A-T) |
| 13 | Marka tutarlılığı: handle/isim her yerde aynı; ambalaj/fatura/kartvizitte site | P | Orta |

---

## S2. İLERİ DÜZEY FIRSATLAR (12 Haziran araştırması — henüz yapılmayanlar)

> 2026 e-ticaret SEO gündemi tarandı; sitenize uygulanabilir, henüz listede
> olmayan fırsatlar:

1. **AI Overviews çift-kanal stratejisi** — 2026 verisi: "en iyi/karşılaştırma"
   tipi aramalarda AI Overview oranı %83'e çıktı; "satın al" niyetli aramalarda
   %13'te sabit. Anlamı: **blog içerikleri AI alıntı kanalı, ürün/kategori
   sayfaları klasik SEO kanalı** olarak ayrı optimize edilmeli. Sizde altyapı
   hazır (FAQ'lar, karşılaştırma yazısı/tablosu, zengin Product şeması — AI
   motorları şema güncellemelerini 30-60 günde yeniden değerlendiriyor). Kural:
   her H2/H3 bölümü, sayfanın geri kalanına ihtiyaç duymadan TEK BAŞINA cevap
   verebilsin (yeni blog metinleri bu prensiple yazıldı).
2. **IndexNow — ✅ UYGULANDI (12 Haziran)** — Bing + Yandex'e anlık URL
   bildirimi (Bing'de tıklanan URL'lerin %17'si IndexNow kaynaklı; Yandex
   TR'de anlamlı). Kurulum: `public/<anahtar>.txt` doğrulama dosyası +
   `scripts/indexnow-ping.mjs` (canlı sitemap'ı okuyup api.indexnow.org'a
   POST eder; HATA OLSA BİLE exit 0 — deploy'u kıramaz) + deploy zincirinin
   son adımı olarak otomatik çalışır (`npm run seo:indexnow` ile manuel de
   tetiklenir; `--dry-run` destekler). İlk gerçek ping bir sonraki deploy'da
   (anahtar dosyası yayına çıktıktan sonra) doğrulanacak.
3. **Bing Webmaster Tools + Yandex Webmaster kaydı** — GSC'nin Bing/Yandex
   karşılığı; sitemap gönderimi 10'ar dakika. Bing verisi ChatGPT/Copilot
   aramalarını da besliyor.
4. **Ürün videoları (altyapı kodda HAZIR)** — ürünlere `youtubeUrl` girildiğinde
   VideoObject şeması OTOMATİK üretiliyor ama hiçbir üründe video yok. 30-60
   sn'lik üretim/kullanım videoları: YouTube kanalı + ürün sayfası zengin
   sonucu + marka araması, üç kuş tek taş.
5. **Pinterest** — bahçe/dekorasyon nişinin en güçlü görsel arama motoru;
   ürün ve uygulama fotoğrafları panolarla siteye sürekli trafik + nofollow
   da olsa marka sinyali taşır. Haftada 15 dk'lık iş.
6. **Google Merchant Center (araştırılacak)** — ücretsiz ürün listeleme
   (Alışveriş sekmesi) sitenizdeki Product şemasını otomatik okuyabiliyor;
   WhatsApp-sipariş modelinin program şartlarına uygunluğu denenerek görülmeli.

## T. 90 GÜNLÜK UYGULAMA PLANI

| Dönem | İşler |
|---|---|
| **Hafta 1** | GSC baseline çıkar (S.1: sitemap durumu, indekslenen sayfa sayısı, hedef kelime pozisyonu, 2. sayfa sorguları) · Google Business aç · Cloudflare 522 · Kod Paket 1 (footer SSR dahil) + deploy + yeniden dizin · İlk 6 ürün metni · Yorum tarihi düzeltme |
| **Hafta 2** | Kod Paket 2'nin 10-12'si (kategori blokları, indirimli, şemalar) + deploy · 6 ürün metni · ahsap-saksi desc + 70'lik düzeltme |
| **Hafta 3-4** | Kalan 16 ürün metni · "Bakım" blog yazısı yayını · 2 mevcut yazıyı zenginleştir (fiyat tablosu dahil) · İlk 8-10 galeri görseli · 8 alt metni |
| **Hafta 5-6** | 4 hazır blog yazısı · Özel ölçü landing page + İlgili Ürünler bloğu · Pazaryeri başvuruları · İlk 10 Google yorumu (ürünlere dağıtılmış) |
| **Ay 2** | 4 yeni blog yazısı · Backlink kampanyası (dizinler + 2-3 blog/influencer teması) · GSC ilk veri analizi · Üretim süreci çekimi + sayfa yeniden yazımı |
| **Ay 3** | GSC'de 11-20. sıradaki kelimelere içerik takviyesi · Portfolyo URL kararı · Ana sayfa title kararı (Q.5, GSC verisiyle) · Aylık ritim: 2 yazı + 2-3 backlink teması + haftalık GBP aktivitesi |

---

## U. ÖLÇÜM — KPI TABLOSU

| Metrik | Nerede | 90 gün hedefi |
|---|---|---|
| "dış mekan ahşap saksı" sırası | GSC → Performans | İlk 2 sayfa (6. ayda ilk sayfa) |
| İndekslenen sayfa | GSC → Sayfalar | 47/47 (+yeni sayfalar) |
| Organik tıklama/gösterim | GSC → Performans | Aydan aya artış |
| Hedef sayfanın iç link sayısı | Bu rapor H.1 yöntemi | 7 → 47+ (footer SSR sonrası) |
| Ürün benzersizliği | E.2 testi | 28/28 benzersiz |
| Blog | /blog | ≥8 yazı, ≥800 kelime, ayda 2 ritim |
| Yıldızlı ürün (AggregateRating) | Şema denetimi | 3 → 10+ |
| Google Business yorum | Profil | ≥10 gerçek yorum |
| Backlink (dofollow domain) | Ahrefs/Ubersuggest ücretsiz | ≥10 alan adı |
| CrUX saha verisi | PageSpeed Insights | Veri oluşması (trafik eşiği göstergesi) |
| Marka araması "İlen Design" | GSC → Sorgular | Gösterim/tıklama oluşması |

---

## V. RİSKLER VE GERÇEKÇİ BEKLENTİLER

- **Zamanlama:** Google yeni içeriği 6-12 haftada değerlendirir; anlamlı sıralama
  hareketi 3-6 ay. "Bir gecede 1. sıra" yolu yok.
- **Yapılmaması gerekenler (ceza riski):** satın alınmış/toplu backlink, sahte
  veya teşvikli yorum (aggregateRating canlıda aktif — yorumlar GERÇEK kalmalı),
  keyword stuffing (özellikle N tablosu terimlerini doğal kullanın), kopya/AI
  şablon içerik, boş sayfa çoğaltma.
- **En büyük risk uygulamama riski:** Bu üç turun en net bulgusu, hazır işlerin
  (ürün metinleri, blog metinleri, GSC, galeri) aylardır beklemesi ve yapılmış
  işin (footer linkleri) teknik bir detay yüzünden devre dışı olmasıdır.
- **Süreklilik:** 3. aydan sonra ritim — ayda 2 blog, ayda 2-3 backlink teması,
  haftalık Google Business aktivitesi. Rakip (#1) blog yazıyor; boş durmuyorlar.
- **Dışarıdan ölçülebilecek her şey ölçüldü.** GSC kurulu olduğu için gerçek
  sıralama/sorgu verisi de artık elinizde — S.1'deki baseline bu hafta
  çıkarılmalı; bundan sonraki tüm içerik kararları (hangi sayfaya takviye,
  ana sayfa title'ı, yeni landing page'ler) o veriye göre verilecek.

---

## W. DOKÜMAN HARİTASI

| Doküman | İçerik |
|---|---|
| **Bu dosya** | Tüm analizlerin eksiksiz birleşimi (master) |
| [seo-kapsamli-rapor-2026-06.md](seo-kapsamli-rapor-2026-06.md) | 1. tur: kapsamlı rapor + 90 günlük plan |
| [seo-derin-analiz-2026-06.md](seo-derin-analiz-2026-06.md) | 2-3. tur: derin analiz (Bölüm 1-23) |
| [seo-yol-haritasi.md](seo-yol-haritasi.md) | Ana indeks (eski) |
| [seo-google-kurulum.md](seo-google-kurulum.md) | GSC + Google Business kurulum adımları |
| [seo-urun-icerikleri.md](seo-urun-icerikleri.md) | 28 ürün için HAZIR benzersiz metinler |
| [seo-blog-icerikleri.md](seo-blog-icerikleri.md) | HAZIR blog yazıları (tam metin) |
| [seo-urun-galeri-rehberi.md](seo-urun-galeri-rehberi.md) | Galeri görseli uygulama rehberi |
| [seo-yorum-gercekligi-ispat.md](seo-yorum-gercekligi-ispat.md) | Yorum gerçekliği kuralları |
| [seo-teknik-denetim.md](seo-teknik-denetim.md) | Önceki teknik denetim |
| [seo-strateji.md](seo-strateji.md) | Strateji/backlink/marka detayı |
| [seo-paylasim-ve-coklu-resim.md](seo-paylasim-ve-coklu-resim.md) | Paylaşım önizlemesi (tamamlandı) |
