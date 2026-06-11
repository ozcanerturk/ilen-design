# İlen Design — Derin SEO Analizi (Sayfa Sayfa Denetim + Kod Bulguları)

> Tarih: 11 Haziran 2026 · [Kapsamlı raporun](seo-kapsamli-rapor-2026-06.md) devamı/derinleştirmesi.
> Bu analizde canlı sitedeki **47 URL'nin tamamı tek tek tarandı** (title, meta,
> H1, kelime sayısı, görsel alt metinleri, JSON-LD şemaları), 3 farklı hedef
> aramada SERP incelendi, 6 rakip sayfa söküldü ve hatalar kod satırı
> düzeyinde kaynağına kadar izlendi.

---

> **⚠️ EN KRİTİK BULGU (2. tur analizde eklendi):** Footer istemcide lazy
> yüklendiği için footer'daki tüm SEO iç-linkleri (kategoriler, blog, üretim
> süreci) **sunucu HTML'inde hiç yok** — blog siteden kopuk ada, hedef sayfa
> link açlığında. Detay ve çözüm: **[Bölüm 10](#10--kök-neden-bulgusu-lazy-footer--i̇ç-link-stratejisi-htmlde-yok)**.
> Nihai öncelik sıralaması: **Bölüm 17**.

## 1. Bu Derin Analizin YENİ Bulguları (önceki raporda olmayanlar)

| # | Bulgu | Ciddiyet | Tür |
|---|-------|----------|-----|
| 1 | `/urunler` sayfasında **çift H1** ("Tüm Ürünler" ×2) | 🔴 | Kod hatası |
| 2 | `/iletisim` sayfasında **çift H1** | 🔴 | Kod hatası |
| 3 | Blog meta description'ına **markdown yıldızları sızıyor** (`**dış mekan ahşap saksı**`) ve 287 karaktere taşıyor | 🔴 | Kod hatası |
| 4 | `/urunler/ahsap-saksi` ile `/urunler/dis-mekan-ahsap-saksi` **birebir aynı meta description** kullanıyor → kanibalizasyon | 🔴 | Veri (admin) |
| 5 | `/urunler/70-lik-ahsap-saksi` açıklamasında **"60 cm" yazıyor** (kopyala-yapıştır hatası) | 🟠 | Veri (admin) |
| 6 | `/uretim-surecimiz` sadece **66 kelime** — sitenin en ince sayfası, oysa en güçlü E-E-A-T fırsatı | 🟠 | İçerik |
| 7 | `/musteri-yorumlari` sayfasında **hiç şema yok** (sayfada Review/anlamlı işaretleme sıfır) | 🟡 | Kod fırsatı |
| 8 | AggregateRating (yıldız) **28 üründen sadece 3'ünde** var — yorumlar tek üründe toplanmış | 🟡 | Süreç |
| 9 | **8 görselde alt metni eksik** (hakkımızda 4, çalışmalarımız/yorumlar/SSS/üretim/iletişim 1'er) | 🟡 | İçerik |
| 10 | Varsayılan OG görseli **512px kare favicon** — kapak görselsiz sayfaların paylaşım önizlemesi zayıf | 🟡 | Kod fırsatı |
| 11 | Kategori meta description'ları 209-210 karakter (Google ~155-160'ta keser; truncate uygulanmıyor) | 🟡 | Kod |
| 12 | "Pervazlı" ürünlerde H1'de "Pervazlı" var, title'da yok → "pervazlı ahşap saksı" araması kaçıyor | 🟡 | Kod/veri |
| 13 | "özel ölçü ahşap saksı" SERP'inde hiçbir üreticinin adanmış sayfası yok → **boş pozisyon** | 🟢 Fırsat | Strateji |
| 14 | İncelenen 6 rakibin **hiçbirinde Product veya FAQPage şeması yok** → zengin sonuç alanı tamamen sizde | 🟢 Avantaj | — |

---

## 2. 47 Sayfanın Tam Denetim Özeti

### 2.1 Kelime derinliği haritası (Google'ın "thin content" eşiği ~300 kelime)

| Sayfa / Grup | Kelime | Durum |
|---|---|---|
| Ana sayfa | 1.020 | ✅ İyi (rakip #1: ~2.959 — fark kapatılabilir) |
| /urunler/dis-mekan-ahsap-saksi | 878 | ✅ SEO bloğu çalışıyor; 1.200+ hedeflenebilir |
| /urunler/ahsap-saksi | 715 | 🟡 SEO bloğu yok ama liste dolu |
| /urunler (Tüm Ürünler) | 769 | 🟡 |
| Boy kategorileri (35/50/60/70'lik) | 339-351 | 🔴 Thin — SEO bloğu yok (kapsamlı rapor 5.1) |
| Ürün sayfaları (28) | 510-586 | 🟡 Hacim yeterli ama içerik şablondan; benzersiz değil |
| Blog yazıları (2) | 191-221 | 🔴 Thin |
| /hakkimizda | 295 | 🔴 Thin + E-E-A-T zayıf |
| /uretim-surecimiz | **66** | 🔴🔴 Sitenin en ince sayfası |
| /sikca-sorulan-sorular | 114 | 🔴 Thin (SSS'ler kategori sayfalarına dağılmış olabilir; yine de büyütülebilir) |
| /iletisim | 169 | 🟡 İletişim için kabul edilebilir |
| /calismalarimiz | 460 | 🟡 4 proje tek sayfada |
| /musteri-yorumlari | 340 | 🟡 Şemasız (aşağıda) |

### 2.2 Title/Description denetimi

- ✅ **47 sayfanın TAMAMINDA title benzersiz** — temiz.
- 🔴 Description tekrarları: 4 grup × 7 ürün (boy bazında kopya — renk hiç
  geçmiyor) + `ahsap-saksi` ↔ `dis-mekan-ahsap-saksi` kategorileri birebir aynı.
- 🟡 Uzunluk taşmaları: kategori desc'leri 209-210 krk, /urunler 180 krk,
  blog yazısı 287 krk (üstelik markdown'lı). Google ~155-160'ta keser; kesilen
  kısım tıklama oranına (CTR) çalışmaz.
- 🔴 `70-lik` kategorisinin desc'i: "70'lik ahşap saksı ve **60 cm** dış mekan…" —
  yanlış ölçü, admin'den düzeltilmeli.

### 2.3 Şema (JSON-LD) kapsama matrisi

| Sayfa | Mevcut | Eksik / Fırsat |
|---|---|---|
| Ana sayfa | Organization, WebSite, WebPage, SearchAction | Organization'da `address`/`contactPoint` yok; `sameAs` sadece Instagram |
| /urunler | CollectionPage + **ItemList ✅** | — (bu kod kategori sayfalarına uyarlanacak) |
| Kategori sayfaları | Breadcrumb (+1'inde FAQ) | **ItemList yok**, 5'inde FAQ yok |
| Ürün sayfaları | Product, Offer, iade+kargo, Brand, Breadcrumb (3'ünde AggregateRating) | ✅ Sektörün en iyisi — rakiplerin sıfırı var |
| Blog yazıları | BlogPosting, Person, Breadcrumb, ImageObject | ✅ İyi |
| /calismalarimiz | CollectionPage, CreativeWork, Place | ✅ İyi |
| /sikca-sorulan-sorular | FAQPage | Breadcrumb yok (küçük) |
| /musteri-yorumlari | **HİÇ YOK** | En azından WebPage+Breadcrumb; yorumlar ürünle eşleşiyorsa ilgili ürün sayfasına Review olarak akıtmak daha değerli |
| /hakkimizda | **HİÇ YOK** | AboutPage + Organization referansı |
| /uretim-surecimiz | **HİÇ YOK** | WebPage/HowTo + (video çekilirse) VideoObject |

### 2.4 Görsel SEO

- Ürün görselleri: alt metinler tam ✅, ürün başına 1 görsel 🔴 (galeri 0/28 —
  Google Görseller trafiği ve ürün zengin sonucundaki çoklu resim kaybı).
- Alt metni eksik 8 görsel: `/hakkimizda` (4), `/calismalarimiz` (1),
  `/musteri-yorumlari` (1), `/sikca-sorulan-sorular` (1), `/uretim-surecimiz` (1),
  `/iletisim` (1).
- Görsel sitemap ✅ mevcut.

---

## 3. Kod Hataları — Kaynak Satırlarıyla

### 3.1 🔴 Çift H1 (iki sayfada) — kategori fix'inin atladığı yerler
Kategori sayfasındaki çift H1 daha önce düzeltilmişti
(`urunler/[kategori]/page.tsx:191-194`'teki açıklama bunu belgeler), ama aynı
kalıp iki sayfada duruyor:

1. **/urunler:** `src/app/(public)/urunler/page.tsx:74` — sr-only SEO bloğunda
   `<h1>Tüm Ürünler</h1>` var; görünür `<h1>` ise `urunler/Products.tsx:1344`'ten
   geliyor (`{activeCategory}` = "Tüm Ürünler"). Sonuç: aynı metinli 2 H1.
   **Çözüm:** sr-only bloktaki `<h1>`'i `<h2>`'ye düşür (kategori sayfasındaki
   çözümün aynısı).
2. **/iletisim:** `src/app/(public)/iletisim/page.tsx:53` sr-only
   `<h1>İletişim - İlen Design</h1>` + `iletisim/Contact.tsx:221` görünür
   `<h1>İletişim Bilgileri</h1>`. **Çözüm:** sr-only'deki `<h1>` → `<h2>`.

> Çift H1 tek başına ceza getirmez ama Google'a verilen başlık sinyalini
> sulandırır; kategori sayfasında düzeltilme gerekçesi neyse burada da aynısı geçerli.

### 3.2 🔴 Blog meta description: markdown sızıntısı + 300 karakter
`src/app/(public)/blog/[slug]/page.tsx:47-50`:
```ts
const description = truncateSeoDescription(
  post.seoDescription || post.excerpt || post.title,
  300
);
```
Canlı çıktı: `"Bu yazıda, **dış mekan ahşap saksı** seçerken..."` (287 krk).
İki sorun: (a) markdown işaretleri (`**`) temizlenmiyor — arama sonucunda
yıldızlı görünür; (b) 300 limiti meta description için fazla
(`truncateSeoDescription` varsayılanı zaten 155: `src/utils/seoPath.js:55`).
**Çözüm:** markdown soyma (`value.replace(/[*_#>\[\]`]/g, '')` benzeri ya da
excerpt'i kaynağında düz metin üretmek) + meta için 155 limit (BlogPosting
şemasındaki `description` 300 kalabilir, orası serbest).

### 3.3 🟡 Kategori meta description'larına truncate uygulanmıyor
Kategori `page.tsx:72-75` admin'den gelen description'ı kullanıyor; canlıda
209-210 karakter basılıyor. Koddaki not "admin desc ~155 tutulur" varsayımına
dayanmış ama veri öyle değil. **Çözüm:** metadata yolunda
`truncateSeoDescription(desc)` (155) uygula — savunmacı olur, admin verisine
güvenmez.

### 3.4 🟡 Varsayılan OG görseli favicon
`src/utils/seo.ts:17`: `DEFAULT_OG_IMAGE = ${SITE_URL}/favicon/favicon-512x512.png`.
Kapak görseli olmayan her sayfanın WhatsApp/Facebook önizlemesi 512px kare
favicon. **Çözüm:** 1200×630 markalı bir `og-default.jpg` üret (ürün kolajı +
logo), `public/`e koy, sabiti değiştir. Tıklama oranına doğrudan etki.

### 3.5 🟡 Yorum sayfasına şema
`/musteri-yorumlari` hiç JSON-LD üretmiyor. Asgari: WebPage + Breadcrumb.
Daha değerlisi: yorumlar hangi ürüne aitse o ürünün Product şemasına `review`
alanı olarak akıtmak (3 üründe çalışan AggregateRating altyapısı zaten var).
Not: bağımsız "yorumlar sayfası"na kuruluş için aggregateRating koymak
Google'da yıldız ÇIKARMAZ (self-serving review kuralı) — bu yüzden öncelik
yorumları ürün sayfalarına bağlamakta.

### 3.6 🟡 "Pervazlı" tutarsızlığı
35'lik ürünlerde görünür H1: "Ahşap Dış Mekan Saksı **Pervazlı** Bal 35x30x100";
title: "Dış Mekan Ahşap Saksı Bal 35x30x100" (Pervazlı yok). "Pervazlı ahşap
saksı" niş bir arama terimi ve şu an hiçbir title'da geçmiyor. **Çözüm:** ürün
title üretiminde ürün adındaki "Pervazlı"yı korumak (muhtemelen
`utils/seo.ts`'teki ProductSeoFields → title kurgusunda ad normalizasyonu
kırpıyor; tek satırlık kontrol).

---

## 4. Veri Hataları (kod değil — admin panelinden düzeltilecek)

1. **`ahsap-saksi` kategorisi kendi meta description'ını almalı.** Şu an dış
   mekan kategorisiyle birebir aynı → Google iki sayfadan hangisini "dış mekan
   ahşap saksı"ya göstereceğine karar veremez (kanibalizasyon) ve genelde
   ikisini de zayıflatır. Öneri farklılaştırma: `ahsap-saksi` = genel/çatı
   ("Ahşap saksı modelleri: iç-dış mekan, 35-70 cm boylar, 7 renk…"),
   `dis-mekan-ahsap-saksi` = mevcut metin kalsın.
2. **70'lik kategorisindeki "60 cm" düzeltilsin** ("70'lik ahşap saksı ve 70 cm…").
3. **28 ürün açıklaması** — önceki rapordaki en kritik iş; metinler
   [seo-urun-icerikleri.md](seo-urun-icerikleri.md)'de hazır. Bu tarama, kopyanın
   renkleri bile içermediğini doğruladı (boy başına tek metin, 4 grup × 7 kopya).
4. **8 görsele alt metni** (Bölüm 2.4 listesi) — admin'den/koddan görsel başına
   tanımlayıcı alt ("İlen Design atölyesinde ahşap saksı üretimi" gibi).

---

## 5. SERP İstihbaratı — 3 Arama, Rakip Matrisi, Fiyat Verisi

> Aramalar ABD lokasyonludur; TR SERP birebir aynı olmayabilir. Kesin sıra
> verisi için GSC şart. Yine de rakip seti ve içerik kalıpları nettir.

### 5.1 Rakip teknik matrisi (bugün canlıda söküldü)

| Site | Kelime | Product şema | FAQ şema | Yerel şema | Meta desc | Zayıf noktası |
|---|---|---|---|---|---|---|
| **ilendesign.com** (siz) | 878 (hedef sayfa) | ✅ (iade+kargo dahil) | ✅ | ✅ (/iletisim) | ✅ | Kelime hacmi, yaş, backlink |
| uygunahsap.com (#1) | ~2.959 | ❌ | ❌ | ✅ Store+Geo | ✅ | Şemasız ürünler, dağınık içerik |
| parksanahsap.com.tr | ~2.057 | ❌ | ❌ | ❌ | ✅ | **Sıfır şema** |
| mertoglu.com.tr | ~1.171 | ❌ | ❌ | ❌ | **YOK** | Desc bile yok; kurumsal sayfa İngilizce |
| woodzanya.com | ~1.077 | ❌ | ❌ | ❌ | ✅ | Sadece breadcrumb |
| ahsapsaksi.net | ölçülemedi | ❌ | ❌ | ❌ | — | Sayfa boş title döndürüyor (kırık) |

**Çıkarım:** Rakipler kelime hacmi + domain yaşıyla sıralanıyor, teknik olarak
hepsi zayıf. Siz kelime hacmini kapattığınız an (kategori blokları + blog +
benzersiz ürün metinleri), şema avantajınız zengin sonuçlarda (yıldız, SSS
akordiyonu, fiyat) görünür fark yaratır — bu CTR'ı, CTR da sıralamayı besler.

### 5.2 Üç aramanın kalıpları

- **"dış mekan ahşap saksı"** → üreticiler + pazaryeri karması. Kazanan kalıp:
  title'da "modelleri/fiyatları" (sizde ✅ var).
- **"özel ölçü ahşap saksı"** → SONUÇLARDA ADANMIŞ SAYFA YOK; pazaryeri ve
  genel kategori sayfaları dönüyor. Sizin ana farklılaştırıcınız tam bu →
  Bölüm 6.1'deki landing page önerisi.
- **"ahşap saksı fiyatları"** → fiyat odaklı; SERP'ten toplanan piyasa verisi:
  Trendyol 200-2.850 TL, Pali Ahşap 935-4.000 TL, büyük boylar 6-7.000 TL.
  **Sizin 1.650 TL'niz piyasa ortasında, rekabetçi.** "Modelleri ve fiyatları"
  blog yazınız güncel fiyat aralığı tablosuyla büyütülürse bu aramayı yakalar
  (fiyat şeffaflığı olan üretici azınlıkta).

### 5.3 Hedef kelime matrisi (sayfa eşlemesiyle)

| Kelime | Hedef sayfa | Durum | Eksik |
|---|---|---|---|
| dış mekan ahşap saksı | /urunler/dis-mekan-ahsap-saksi | Sayfa hazır | Otorite + kelime hacmi |
| ahşap saksı | /urunler/ahsap-saksi | 🔴 Desc kopya, SEO bloğu yok | Bölüm 4.1 + kategori bloğu |
| ahşap saksı fiyatları | blog "modelleri ve fiyatları" | 🔴 221 kelime | Fiyat tablolu 1.000+ kelime |
| 35/50/60/70'lik ahşap saksı | boy kategorileri | 🔴 Thin (339 kelime) | Boy bazlı SEO blokları |
| özel ölçü ahşap saksı | YOK | 🟢 SERP'te boşluk | Yeni landing page (6.1) |
| pervazlı ahşap saksı | ürün sayfaları | 🟡 Title'da geçmiyor | Bölüm 3.6 fix |
| ahşap saksı bakımı | YOK | Blog planında | Yazı yayını |
| kafe/işletme saksı | /calismalarimiz | 🟡 Tek sayfa | Proje URL'leri + blog |
| balkon saksı | YOK | Blog planında | Yazı yayını |

---

## 6. Yapısal / İçerik Mimarisi Önerileri (yeni)

### 6.1 "Özel Ölçü Ahşap Saksı" landing page — SERP'te boş pozisyon
`/ozel-olcu-ahsap-saksi` (veya `/urunler/ozel-olcu-ahsap-saksi`):
nasıl sipariş verilir (adım adım), ölçü-fiyat mantığı, örnek özel üretimler
(çalışmalarımızdan), SSS (teslim süresi, renk, maksimum ölçü), WhatsApp CTA.
800+ kelime + FAQPage şeması. Rakipsiz bir aramada ilk sayfa şansı en yüksek
yeni sayfa budur ve gelen ziyaretçi doğrudan sipariş niyetlidir.

### 6.2 /uretim-surecimiz → E-E-A-T merkezi
66 kelimelik sayfa, sitenin "deneyim ve uzmanlık kanıtı" sayfası olmalı:
malzeme seçimi → kesim → membran → boya/vernik → montaj → paketleme, her adım
2-3 cümle + atölye fotoğrafı (alt metinli). Varsa kısa üretim videosu →
VideoObject şeması (altyapı üründe zaten kurulu). Bu sayfa hem Google'a hem
müşteriye "gerçek üretici" sinyalidir; rakiplerin çoğu bayi/pazaryeri.

### 6.3 /hakkimizda güçlendirme
295 kelime + 4 altsız görsel → kuruluş hikâyesi, kim üretiyor (isim/yüz),
kaç yıldır, nerede; AboutPage şeması. E-E-A-T'nin "kim bu site?" sorusunun
cevabı burası.

### 6.4 Yorum stratejisi düzeltmesi
Yıldız (AggregateRating) sadece yorum alan üründe çıkar; şu an 3/28. Yorum
toplama kampanyasında müşteriden **satın aldığı ürünün sayfasına** yorum
istenmeli (tek genel sayfaya değil) — 6-12 üründe 2-3'er yorum, 1 üründe 30
yorumdan daha fazla zengin sonuç üretir. Gerçeklik kuralları:
[seo-yorum-gercekligi-ispat.md](seo-yorum-gercekligi-ispat.md).

### 6.5 Ana sayfa title kararı (bilinçli trade-off)
Mevcut: "İlen Design - Doğal ve Özgün Ahşap Saksılar" — marka odaklı, "dış
mekan" geçmiyor. Seçenek: "İlen Design - Dış Mekan Ahşap Saksı | Doğal ve
Özgün Tasarımlar". Artısı: en güçlü sayfanız (ana sayfa) hedef kelimeye de oy
verir; eksisi: kategori sayfasıyla hafif kanibalizasyon riski. **Önerim:**
şimdilik DOKUNMAYIN; GSC kurulduktan 4-6 hafta sonra ana sayfa hangi
sorgulardan gösterim alıyor görüp karar verin. Veri yokken bu değişiklik kumar.

---

## 7. Güncellenmiş Kod Backlog'u (öncelik sıralı, efor/etki)

| # | İş | Dosya | Efor | Etki |
|---|----|----|------|------|
| 1 | Çift H1 fix (/urunler + /iletisim) | `urunler/page.tsx:74`, `iletisim/page.tsx:53` | 5 dk | Orta |
| 2 | Blog desc markdown strip + 155 limit | `blog/[slug]/page.tsx:47`, `utils/seoPath.js` | 15 dk | Orta (CTR) |
| 3 | Kategori desc truncate (155) | `urunler/[kategori]/page.tsx:72-75` | 10 dk | Küçük |
| 4 | 5 kategoriye SEO bloğu + SSS | `categorySeoContent.ts` | 2-3 saat (metin dahil) | **Yüksek** |
| 5 | Kategori sayfalarına ItemList | `[kategori]/page.tsx` (/urunler'deki koddan uyarla) | 30 dk | Orta |
| 6 | Organization zenginleştirme (sameAs, address, contactPoint) | `_lib/StructuredData.tsx` | 30 dk | Orta |
| 7 | OG default görseli (1200×630) | `utils/seo.ts:17` + `public/` | 30 dk + tasarım | Orta (paylaşım CTR) |
| 8 | "Pervazlı" title düzeltmesi | `utils/seo.ts` title kurgusu | 15 dk | Küçük-orta (niş kelime) |
| 9 | /musteri-yorumlari + /hakkimizda + /uretim-surecimiz şemaları | ilgili page.tsx'ler | 1 saat | Küçük |
| 10 | Özel ölçü landing page | yeni route | 3-4 saat | **Yüksek** (rakipsiz kelime) |
| 11 | Blog "İlgili Ürünler" bloğu | `BlogArticle.tsx` | 1-2 saat | Orta (iç link) |
| 12 | Portfolyo proje URL'leri | `/calismalarimiz/[slug]` | yarım gün | Orta (uzun kuyruk) |

**Tek deploy paketi önerisi:** #1-#8 birlikte (yaklaşık yarım gün) → deploy →
GSC'den yeniden indeksleme. #10-#12 içerik hazır olunca ikinci paket.

## 8. Veri/İçerik Backlog'u (kod dışı — admin/operasyon)

| # | İş | Kaynak | Etki |
|---|----|----|------|
| 1 | GSC kurulumu + sitemap + dizin istekleri | [seo-google-kurulum.md](seo-google-kurulum.md) | **Kritik** (ölçüm) |
| 2 | `ahsap-saksi` kategorisine kendi desc'i; 70'lik "60 cm" düzeltmesi | Admin | Yüksek |
| 3 | 28 ürün açıklaması | [seo-urun-icerikleri.md](seo-urun-icerikleri.md) | **Yüksek** |
| 4 | 8 görsele alt metni | Admin/kod | Küçük |
| 5 | Ürün galerileri (ilk 8-10 ürün) | [seo-urun-galeri-rehberi.md](seo-urun-galeri-rehberi.md) | Yüksek (Görseller) |
| 6 | Blog: 2 yazıyı büyüt + 4 hazır yazı + fiyat tablolu güncelleme | [seo-blog-icerikleri.md](seo-blog-icerikleri.md) | **Yüksek** |
| 7 | Google Business + ürüne-dağıtılmış yorum kampanyası | Bölüm 6.4 | **Yüksek** (yerel) |
| 8 | Pazaryeri mağazaları + backlink | Kapsamlı rapor 6.5-6.6 | Yüksek (otorite) |
| 9 | Üretim süreci fotoğraf/video çekimi | Bölüm 6.2 | Orta (E-E-A-T) |

---

## 10. 🔴🔴 KÖK NEDEN BULGUSU: Lazy Footer — İç Link Stratejisi HTML'de Yok

> İkinci tur derin analizde (iç link grafiği + kod izleme) bulunan, **bu
> dokümandaki en önemli teknik bulgu.**

**Tespit zinciri:**
1. 47 sayfanın iç link grafiği çıkarıldı → ana sayfa HTML'inde
   `/urunler/dis-mekan-ahsap-saksi`, `/blog`, `/uretim-surecimiz`,
   `/kullanim-sartlari` linklerinin **hiçbiri yok** (0 adet).
2. Oysa `src/components/layout/Footer.tsx:34-39`'da kategori linkleri mevcut —
   önceki SEO çalışmasında eklenmiş; 27-29. satırlardaki yorum
   "/urunler/dis-mekan-ahsap-saksi önceden YETİM idi" diye gerekçesini bile yazıyor.
3. Kök neden: Footer, `PublicShellClient.tsx:326-330`'da `shouldLoadFooter`
   koşuluyla `React.lazy` üzerinden yükleniyor; `useAppShellUi.ts:27`'de bu
   state `false` başlıyor ve `useAppShellUi.ts:70`'te
   `runAfterCriticalPaint(..., FOOTER_IDLE_DELAY_MS)` ile **yalnızca istemcide,
   boyamadan sonra** `true` oluyor. **Sonuç: footer SSG HTML'ine hiç girmiyor.**

**Etkisi (grafikle ölçüldü):**
- `/blog` ve 2 blog yazısı **siteden kopuk ada** — yalnızca sitemap'ten keşfediliyor,
  hiçbir sayfadan HTML linki almıyor. İçerik/otorite stratejisinin motoru blog'a
  site içinden PageRank akmıyor.
- `/uretim-surecimiz`, `/kullanim-sartlari`, `/cerez-politikasi` **yetim** (0 link).
- Hedef sayfa `/urunler/dis-mekan-ahsap-saksi` yalnızca **7 iç link** alıyor
  (ürün sayfaları 8-20, hub sayfalar 47 alırken) — sitenin en önemli sayfası,
  iç link sıralamasında sondan üçüncü.
- Googlebot JS render edebilir, ama: (a) render ikinci dalga ve bütçeli,
  (b) idle-callback tetiklemesi headless ortamda garantili değil, (c) HTML'deki
  link en güçlü sinyaldir — şu an o sinyal sıfır.

**Çözüm (kod):** Footer'ın statik link kısmı SSG HTML'ine girmeli. En temizi:
statik linkler (keşfet + kategoriler + destek + yasal) sunucuda render edilen
hafif bir `<footer>` olarak layout'a alınır; etkileşimli/ağır kısımlar lazy
kalabilir. Statik footer'ın HTML maliyeti birkaç KB — SEO değeri ise tüm iç
link mimarisi. Bu fix, 5.1'deki kategori SEO bloklarından bile öncelikli, çünkü
**daha önce yapılmış SEO çalışmasını fiilen devreye alır.**

---

## 11. İç Link Grafiği — Sayılarla (47 sayfa tarandı)

| Sayfa | Gelen iç link | Yorum |
|---|---|---|
| / ve 6 hub sayfa (iletisim, hakkimizda, urunler, calismalarimiz, musteri-yorumlari, sss) | 47 | Header'dan her sayfada ✅ |
| Ürün sayfaları | 8-20 | Benzer ürün karuselleri besliyor |
| Boy kategorileri | 14 | /urunler yan paneli + breadcrumb |
| **`/urunler/dis-mekan-ahsap-saksi` (HEDEF)** | **7** | 🔴 Ürün sayfalarından bile az |
| `/urunler/ahsap-saksi` | 7 | 🔴 |
| `/blog` + 2 yazı | 2-2-2 | 🔴🔴 Ada — sadece birbirlerine link veriyorlar |
| `/uretim-surecimiz`, yasal sayfalar | **0** | 🔴🔴 Yetim |

Ek bulgular:
- Hedef sayfaya çapa metinleri doğru ("Dış Mekan Ahşap Saksı") ama yetersiz sayıda.
- `/favoriler` noindex,nofollow ✅ doğru. **`/urunler/indirimli` ise tutarsız:**
  47 iç link alıyor, kendi canonical'ı var, robots meta YOK (indekslenebilir),
  ama sitemap'te değil. Karar verilmeli: kalıcı bir vitrin sayfasıysa lead metni
  yazılıp sitemap'e eklenmeli ("indirimli ahşap saksı" aramasını yakalar);
  değilse `noindex,follow` verilmeli. Önerim: sitemap'e ekleyip kısa bir
  açıklama bloğu yazmak.
- İç link önerileri (footer fix'ine ek): ana sayfaya görünür "Kategoriler"
  vitrin bölümü; blog yazılarından kategori/ürünlere bağlam linkleri; ürün
  açıklamalarından kategoriye dönüş linki.

---

## 12. HTTP / Altyapı Denetimi

| Kontrol | Sonuç |
|---|---|
| HTTP sürümü | HTTP/2 ✅ |
| HSTS | `max-age=31536000; includeSubDomains; preload` ✅ mükemmel |
| Edge cache | `s-maxage=31536000` (custom worker) ✅ |
| TTFB | 0.27s (ana), 0.79s (kategori, muhtemel cache miss), 0.27s (ürün) ✅ |
| Trailing slash | 308 → slash'sız ✅ tek kanonik biçim |
| BÜYÜK harf URL | 404 (duplicate riski yok, kabul edilebilir) |
| Olmayan sayfa | Gerçek 404 ✅ |
| Query'li URL | 200 + doğru canonical ✅ (robots `?*` taramayı zaten engelliyor) |
| `/arama` | `noindex,follow` ✅ |
| `/favoriler` | `noindex,nofollow` ✅ |
| Ham HTML boyutu | 565KB (ana), ~330-337KB (ürün/kategori) — sıkıştırma ile sorun değil; not olarak kalsın |
| http://ilendesign.com | 🔴 hâlâ 522 (kapsamlı rapor 2.2-1) |

---

## 13. Product Şeması — Alan Alan Doğrulama (Google Merchant gereksinimleri)

Tam dökümü alınan örnek üründe **mevcut ve doğru:** `name`, `description`,
`image`, `category`, `material`, `color`, `sku`, `productID`, `brand`,
`additionalProperty` (Yükseklik/En/Uzunluk ölçüleri!), `offers.price/priceCurrency`,
`priceValidUntil`, `availability`, `itemCondition`, `shippingDetails`
(handlingTime 1-3 gün + transitTime 1-3 gün), `hasMerchantReturnPolicy`
(14 gün, posta ile), gerçek tarihli `review` + `aggregateRating`. Bu kapsam
**incelenen tüm rakiplerden ileri** — Google'ın ürün zengin sonuçları için
istediği neredeyse her şey var.

**Bulunan 2 kusur:**
1. 🔴 **`dateModified: 2026-08-04` — GELECEK tarihli** (denetim günü 11 Haziran
   2026). Google tutarsız tarih sinyallerini güvenilmez sayar. Kaynak büyük
   ihtimalle Firestore'daki ürün `updatedAt` verisi veya snapshot tarihi —
   admin verisi mi kod mu, izlenip düzeltilmeli (kod tarafında "gelecek tarihse
   bugüne kıs" savunması da eklenebilir).
2. 🟡 `gtin/mpn` yok — el yapımı ürün için **normaldir**, ceza değil; GSC
   "Ürünler" raporunda uyarı olarak görünebilir, yok sayılabilir.

---

## 14. Görsel Altyapı Denetimi

- **İki ayrı görsel alan adı kullanılıyor:** ürün görselleri
  `image-uploader.ilendesignn.workers.dev` (sitemap'te 28 görsel), içerik
  görselleri `images.ilendesign.com` (2 görsel). Öneri: ürün görsellerini de
  `images.ilendesign.com` üzerinden sunmak (workers.dev'e CNAME/route) —
  marka tutarlılığı, workers.dev alan bağımlılığının kalkması ve tüm görsel
  sinyalinin kendi domaininizde birikmesi. Acil değil; göç sırasında eski
  URL'lerden 301 şart.
- Orijinal ürün görseli 426KB WebP — ancak sayfada `/cdn-cgi/image` ile
  300w/600w/900w/1146w varyantları üretiliyor, LCP görseli `eager +
  fetchpriority=high + preload` ✅. Performans kurgusu doğru; schema/sitemap'in
  orijinale işaret etmesi de Google Görseller için doğru tercih.
- Görsel dosya adları anahtar kelimeli ✅ (`...ahsap-dis-mekan-saksi-antrasit-35x30x100.webp`).
- Ürün görseli alt metinleri dolu ✅; statik sayfalardaki 8 altsız görsel
  (Bölüm 2.4) hâlâ geçerli.

---

## 15. Terim Açığı Analizi (rakip metinleri ↔ hedef sayfa)

Üç rakip sayfanın metni terim frekansına dökülüp hedef sayfayla kıyaslandı.
Rakiplerde sık geçip **sizde hiç geçmeyen** anlamlı terimler:

| Terim | Neden önemli | Nereye eklenmeli |
|---|---|---|
| **çiçeklik** | Türkçe'de eş anlamlı arama ailesi; Akakçe'nin ayrı "ahşap çiçeklik" kategorisi bile var; sizde 0 kez | Kategori SEO bloğu ("ahşap çiçeklik olarak da bilinen…"), ürün açıklamaları, 1 blog yazısı |
| **fiyat** (sizde sadece 2) | Title "Fiyatları" vaat ediyor, sayfada fiyat bilgisi anlatılmıyor | Kategori bloğuna fiyat aralığı cümlesi/tablosu ("35'likten 70'liğe 1.650-X TL") |
| **kargo / teslimat** | Satın alma niyetli aramaların karar kriteri | Kategori SSS'ine "Kargo süresi nedir?" sorusu (şemada zaten 1-3 gün var — görünür metne de yazılmalı) |
| **montaj / montajlı** | Sizin gerçek farklılaştırıcınız; sadece SSS cevabında | Lead cümlesine ("montajlı gönderilir") |
| **dekoratif, lambri, seperatör(lü)** | Model/özellik çeşitliliği sinyali | Uygun düştükçe açıklamalara |
| tahta saksı, saksılık | Eş anlamlı yakalama | Blog + kategori metni, doğal kullanım |

> Uyarı: bu terimler **doğal cümleler içinde** eklenmeli; art arda eş anlamlı
> sıralamak (keyword stuffing) spam sinyalidir.

---

## 16. Ek SERP Doğrulamaları (2. tur aramalar)

- **"ahşap saksı bakımı nasıl yapılır"** → #1 sonuç paliahsap.com'un **2021
  tarihli blog yazısı**; forumlar (agaclar.net) ilk sayfada. Kanıt: bu nişte
  üretici blog yazısı düşük rekabetle yıllarca sıralanıyor — planlanan "bakım"
  yazısı en hızlı kazanılabilir bilgi-arama sayfanız.
- **"ahşap çiçeklik dış mekan"** → kirtkirtahsap'ın URL'sinde "çiçeklik" geçen
  ürün sayfası #1; Akakçe'nin ayrı `ahsap-ciceklik` kategorisi listede. Terim
  açığı bulgusunu doğruluyor.
- Title kalıbı gözlemi: ahsapconsept.com "Ahşap Saksı Modelleri ve **2026
  Fiyatları**" — yıl içeren title güncellik/CTR kalıbı; fiyat tablolu blog
  yazısı güncellenirken değerlendirilebilir.
- uygunahsap.com'un "işletmelere özel ahşap saksı" blog yazısı da SERP'lere
  giriyor — #1 rakip içerik pazarlaması yapıyor; boş durmayacaklar.

---

## 17. NİHAİ Öncelik Sıralaması (tüm turların birleşimi)

**Kod — acil paket (yarım gün, tek deploy):**
1. 🔴🔴 **Footer'ı SSR'a al** (Bölüm 10) — yapılmış SEO işini devreye alır; blog
   adasını, yetim sayfaları ve hedef sayfanın link açlığını tek hamlede çözer
2. 🔴 dateModified gelecek tarih düzeltmesi (Bölüm 13)
3. 🔴 Çift H1 ×2 (Bölüm 3.1)
4. 🔴 Blog desc markdown + 155 (Bölüm 3.2)
5. 🟡 Kategori desc truncate, ItemList, Organization, OG default, Pervazlı title (Bölüm 3, 7)

**Kod — ikinci paket:**
6. 5 kategori SEO bloğu — Bölüm 15'teki terimler (çiçeklik, fiyat, kargo, montaj) gömülerek
7. /urunler/indirimli kararı (Bölüm 11)
8. Özel ölçü landing page + blog "İlgili Ürünler" + portfolyo URL'leri

**Veri/operasyon (kodsuz):** GSC → ürün metinleri (28) → ahsap-saksi desc
ayrıştırma + 70'lik "60cm" düzeltme → galeri görselleri → blog yazıları
(önce "bakım" yazısı — Bölüm 16 kanıtı) → Google Business + dağıtılmış yorumlar
→ pazaryeri + backlink.

---

## 19. Marka / Off-Page Denetimi — Sıfır Noktasındasınız

> 3. tur araştırmada marka ayak izi dışarıdan ölçüldü (ABD lokasyonlu arama
> uyarısı geçerli; ama tırnaklı birebir marka aramaları için sonuç yine de anlamlı).

- **"İlen Design" (tırnaklı), "ilendesign", "ilen.designn instagram"** —
  üç aramada da siteniz/profiliniz ÇIKMIYOR. Markanın Google'da keşfedilebilir
  off-page ayak izi (dizin, pazaryeri, basın, sosyal görünürlük) tespit edilemedi.
- **İsim karmaşası riski:** "ilen design" arayanlar İrlandalı bir tasarımcının
  @ilen.designs Instagram'ını, "ahşap design" adlı İstanbul firmalarını
  buluyor. Marka araması kazanılmadıkça müşteri sizi ararken başkasını bulur.
- **Rakip kanıtı — Instagram bu nişte çalışıyor:** @saksiimalat ("Salim Design -
  Saksı İmalatı") 20.000 takipçiyle aramada çıkıyor. Sizin Organization
  şemanızdaki tek sosyal profil @ilen.designn ve aramada görünmüyor.
- **Aksiyonlar (öncelik sırasıyla):** (1) Google Business Profile — marka
  aramasında sağ panelde görünmenin en hızlı yolu; (2) pazaryeri mağaza
  profilleri (Trendyol/Hepsiburada) — hem satış hem marka çapası; (3) Instagram
  bio'da site linki + handle'ın her yerde tutarlı yazımı + düzenli içerik;
  (4) Yandex/Foursquare/yerel dizin kayıtları; (5) Organization `sameAs`'e tüm
  profillerin eklenmesi (bilgi paneli eşleşmesi için).

---

## 20. dateModified Kök Nedeni Bulundu (kod izleme + canlı veri)

- Kaynak: `src/app/(public)/urun/[slug]/page.tsx:131` →
  `dateModified: aggregateRating?.latestReviewAt` ("en son yorumun tarihi").
- Canlı çelişki: şemada `dateModified: 2026-08-04T21:00Z`, ama sayfadaki iki
  yorumun tarihi 8-9 Haziran. Yani snapshot'taki `latestReviewAt` değerine
  **gelecek tarihli (muhtemelen yanlış girilmiş) bir yorum kaydı** karışmış.
  `21:00:00Z` deseni, TR saatiyle gece yarısı = salt-tarih girilmiş bir kaydın
  izini taşıyor.
- **Çözüm iki katmanlı:** (a) Veri: Firestore'da ilgili ürünün yorumlarında
  4-5 Ağustos 2026 tarihli kaydı bulup düzeltin; (b) Kod (savunma):
  `latestReviewAt` hesaplanırken/şemaya yazılırken gelecek tarihliyse bugüne
  kısılmalı veya yok sayılmalı — bir dahaki yanlış veri girişinde şema yine
  bozulmasın.

---

## 21. Edge Cache & Teknik Ek Doğrulamalar (3. tur)

- **`custom-worker.ts` SEO açısından sağlıklı:** HTML cache TTL **1 saat**
  (`CACHE_TTL=3600`) → Googlebot'a en fazla 1 saat bayat içerik gider; UA/bot
  ayrımı yok → **cloaking riski yok**; cookie'li istek cache dışı; yalnızca
  200+text/html cache'lenir. (Yanıt başlıklarındaki 1 yıllık `s-maxage`
  yalnızca worker cache'ini atlayan HEAD isteklerinde görünür — GET'ler 1
  saatlik TTL alır.)
- Sitemap `lastmod` değerleri gerçek ve güncel (10 Haziran 2026) ✅ —
  dateModified'taki gelecek-tarih hatası sitemap'e bulaşmamış.
- Sosyal kartlar tam set ✅: `og:title/description/image/image:alt/image:type/
  locale/site_name/type/url` + `twitter:card/title/description/image/image:alt`.
- Favicon/manifest seti eksiksiz ✅ (ico + svg + png boyutları + webmanifest).

---

## 22. Ek SERP: "büyük ahşap saksı dış mekan fiyat"

- **uygunahsap.com 10 sonucun 3'ünü tek başına alıyor** — ana sayfa + model
  bazlı alt sayfalar (`/ahsap-saksilar/lambri-ahsap-saksi` vb.). Ders: model/
  kullanım bazlı ek kategori sayfaları SERP kapsamını çoğaltıyor. Sizin
  boy-bazlı yapınıza (35-70'lik) orta vadede kullanım bazlı sayfalar
  eklenebilir: "büyük ahşap saksı", "kafe ahşap saksıları" (önce mevcut
  kategorilerin içerik blokları dolmalı — boş sayfa çoğaltmak zarar verir).
- Hepsiburada kategori ortalaması 2.998 TL; pazar bandı ~300-12.500 TL.
  **1.650 TL fiyatınız ortalamanın altında** — kategori bloğunda ve blog fiyat
  tablosunda bu açıkça kullanılmalı ("ortalama pazar fiyatının altında, üretici
  fiyatı" mesajı).

---

## 23. Sonuç — Tek Paragraf

Sitenin teknik şema altyapısı incelenen 6 rakibin tamamından üstün; buna
karşılık derin taramada **bir kök neden** (lazy footer — iç link stratejisinin
HTML'de hiç var olmaması; blog ada, üretim süreci yetim, hedef sayfa 7 linkte),
4 somut kod hatası (çift H1 ×2, markdown'lı meta description, gelecek tarihli
dateModified — kök nedeni Bölüm 20'de), 2 veri hatası (kategori desc kopyası —
kanibalizasyon — ve 70'likte "60 cm"), ölçülmüş bir semantik açık ("çiçeklik" 0,
"fiyat" 2 kez) ve **sıfır noktasında bir marka/off-page varlığı** (Bölüm 19)
bulundu. Kod+veri tarafının tamamı ~1 günlük kod + 1 haftalık veri girişiyle
kapanır. Denklem: **(teknik üstünlük ✅) × (iç link mimarisi 🔴 footer fix'iyle
✅ olur) × (kelime derinliği 🔴) × (otorite/marka 🔴)** — çarpım olduğu için
sıfır kalan çarpan her şeyi sıfırlar. Kelime tarafında en hızlı kazanımlar:
5 kategori SEO bloğu (çiçeklik/fiyat/kargo terimleriyle), özel ölçü landing
page'i, "bakım" blog yazısı; otorite/marka tarafında: GSC + Google Business +
pazaryeri profilleri + ürünlere dağıtılmış gerçek yorumlar + backlink temasları.
**Dışarıdan ölçülebilecek her şey bu üç turda ölçüldü; bundan sonraki tek kör
nokta gerçek sıralama verisidir ve onu yalnızca Google Search Console verir.**
