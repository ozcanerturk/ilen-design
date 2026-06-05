# İlen Design — Teknik SEO Denetimi (Haziran 2026)

> Canlı site üzerinde yapılan teknik kontrollerin sonuçları. Çoğu alan
> **mükemmel**; düzeltilmesi gereken bir bulgu ve birkaç iyileştirme fırsatı var.

---

## ✅ Sağlam Olanlar (Dokunmayın)

| Kontrol | Sonuç |
|---------|-------|
| HTTPS zorunlu | ✅ https://ilendesign.com → www'lu https'e 301 |
| 404 sayfası | ✅ Olmayan URL gerçekten 404 dönüyor (soft-404 yok) |
| Benzersiz `<title>` | ✅ Her sayfa farklı, "- İlen Design" ekli |
| Canonical etiketleri | ✅ Tüm sayfalarda doğru, www'lu mutlak URL |
| Meta description | ✅ Benzersiz, anahtar kelimeli |
| `lang="tr"` | ✅ Doğru |
| Structured data | ✅ Organization, WebSite, WebPage, Product, FAQPage, Breadcrumb |
| Sitemap | ✅ 47 URL, görsel sitemap'li |
| Robots.txt | ✅ Doğru, sitemap'e işaret ediyor |
| SSG/Prerender | ✅ Googlebot içeriği JS'siz görüyor |
| Mobil uyum | ✅ Responsive |

---

## 🔴 Düzeltilmesi Gereken Bulgu

### http://ilendesign.com (www'suz + http) → 522 hatası

**Tespit:**
- `http://www.ilendesign.com` → 200 ✅
- `https://ilendesign.com` → 301 → www'lu ✅
- `http://ilendesign.com` (www'suz, http) → **522 (bağlantı hatası)** ❌

**Sorun:** Kullanıcı tarayıcıya düz `ilendesign.com` yazarsa (http, www'suz),
bazı durumlarda 522 alabilir. Bu çoğunlukla tarayıcılar otomatik https'e
yükselttiği için son kullanıcıyı az etkiler, ama:
- Bazı eski istemciler/botlar takılabilir.
- "ilendesign.com" şeklinde paylaşılan linkler bazı ortamlarda kırılabilir.

**Çözüm (kod değil, Cloudflare ayarı):**
- Cloudflare DNS panelinde kök domain (`ilendesign.com`, www'suz) için A/AAAA
  veya CNAME kaydının **proxied (turuncu bulut)** olduğundan emin olun.
- Cloudflare → SSL/TLS → Edge Certificates → **"Always Use HTTPS"** açık olsun.
- Gerekirse bir **Redirect Rule:** `http(s)://ilendesign.com/*` → `https://www.ilendesign.com/$1` (301).

> Bu, kod tabanında değil Cloudflare panelinde çözülür. Acil değil ama
> tamamlanması iyi olur.

---

## 🟡 İyileştirme Fırsatları

### 1. Blog içeriği çok ince (EN ÖNCELİKLİ)
- Mevcut 2 yazı ~150-176 kelime → Google "thin content" görür.
- **Çözüm:** `seo-blog-icerikleri.md`'deki zenginleştirilmiş + yeni yazılar.

### 2. Ürün galerileri boş (0/28)
- Çoklu resim ve zengin ürün sayfası için galeri gerekli.
- **Çözüm:** `seo-urun-galeri-rehberi.md`.

### 3. Ürün açıklamaları birebir aynı (duplicate)
- 28 ürün tek açıklama paylaşıyor.
- **Çözüm:** `seo-urun-icerikleri.md` (hazır benzersiz metinler).

### 4. hreflang yok (şimdilik gerekli değil)
- Site tek dilli (tr). Tek dil olduğu sürece hreflang **gerekmez**.
- Gelecekte İngilizce sürüm eklenirse hreflang gerekir.

### 5. İç linkleme zenginleştirilebilir
- Footer'a kategori linkleri eklendi ✅ (önceki çalışmada).
- **Sonraki:** Blog yazılarından ürün/kategoriye, ürün açıklamalarından ilgili
  ürünlere doğal iç linkler. Her yeni içerikte iç link kuralını uygulayın.

### 6. Portfolyo projelerine ayrı URL (gelecek fırsatı)
- Şu an 4 proje tek sayfada (`/calismalarimiz`).
- Her projeye ayrı URL (`/calismalarimiz/proje-adi`) verilirse her biri ayrı
  indekslenir; "Kadıköy kafe ahşap saksı" gibi uzun kuyruklu aramalarda çıkar.
- Bu daha büyük bir yapısal değişiklik; içerik dolduğunda değerlendirilebilir.

---

## Core Web Vitals / Hız

Sayfalar SSG + Cloudflare CDN + optimize görseller (AVIF/WebP) + font preload
ile geliyor; teknik temel hız için **çok iyi** kurulmuş. Gerçek alan verisi için:

- **Google Search Console → Core Web Vitals** raporunu izleyin (gerçek kullanıcı
  verisi; en güvenilir kaynak).
- **PageSpeed Insights** (https://pagespeed.web.dev/) ile tek tek sayfa test edin.
- Hedef: LCP < 2.5s, CLS < 0.1, INP < 200ms.

> Kod tarafında CLS guard, hero preload, image preconnect gibi optimizasyonlar
> zaten mevcut. Gerçek veride sorun çıkarsa ona göre müdahale edilir.

---

## Öncelik Sırası

1. **İçerik** (blog + ürün açıklamaları + galeri) — en yüksek etki, kod gerekmez
2. **Google Search Console kurulumu** — ölçüm olmadan körlemesine gidilmez
3. **http www'suz 522** — Cloudflare ayarı, tamamlama işi
4. **Backlink + Google Business** — otorite (bkz. `seo-google-kurulum.md`)
5. Portfolyo ayrı URL — gelecek yapısal iyileştirme
