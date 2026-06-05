# İlen Design — SEO Strateji ve Yol Haritası

> Hedef: "dış mekan ahşap saksı", "ahşap saksı", "bahçe saksı" ve benzeri
> aramalarda Google'da ilk sayfaya / ilk sıralara çıkmak.
> Tarih: Haziran 2026.

---

## 0. Önce Durum: Neredesiniz?

**Teknik SEO altyapınız çok güçlü** (çoğu rakipten iyi):
- Next.js SSG ile Googlebot ürünleri JS'siz görüyor
- Hedef anahtar kelime tam slug'da: `/urunler/dis-mekan-ahsap-saksi`
- Product, Organization, LocalBusiness, FAQ, Breadcrumb JSON-LD şemaları
- Doğru sitemap, canonical, robots, OG etiketleri
- Sahte rating yok (Google cezasından korunmuşsunuz)

**Sıralamayı engelleyen şey teknik değil; şu 3 alan:**
1. **İçerik derinliği** — ürün açıklamaları birbirinin aynısı, blog zayıf (2 yazı)
2. **Domain otoritesi / backlink** — Google sizi henüz "otorite" görmüyor
3. **Yerel/marka sinyalleri** — Google Business, yorumlar, marka aramaları

Bu dokümandaki kod değişiklikleri (footer iç-link, kategori SEO bloğu, tek h1)
1. maddenin teknik kısmını çözer. Geri kalanı bu yol haritasıyla yapılır.

---

## 1. HEMEN YAPILACAKLAR (Bu Hafta) — Ücretsiz, En Yüksek Etki

### 1.1 Google Search Console (GSC) — ZORUNLU
Bu olmadan körlemesine çalışıyorsunuz. Hangi kelimede kaçıncı sıradasınız,
hangi sayfa indexlenmedi — hepsini buradan görürsünüz.

1. https://search.google.com/search-console adresine girin
2. "URL prefix" ile `https://www.ilendesign.com` ekleyin
3. Doğrulama: DNS TXT kaydı veya HTML dosyası (DNS önerilir)
4. **Sitemap gönderin:** Sitemaps → `sitemap.xml` ekleyin
5. **URL Denetimi:** `/urunler/dis-mekan-ahsap-saksi` URL'sini denetleyip
   "Dizine eklenmesini iste" deyin (deploy SONRASI — yeni içerik blokları girince)

> GSC'de 2-4 hafta veri biriktikten sonra "Performans" sekmesinde gerçek
> sıralamalarınızı göreceksiniz. Stratejinin geri kalanını ona göre ayarlayın.

### 1.2 Google Business Profile (Google Haritalar / İşletme) — ZORUNLU
Yerel ve marka aramalarında ("ahşap saksı [şehir]", "İlen Design") devasa etki.

1. https://business.google.com → işletme oluşturun
2. Kategori: "Mobilya üreticisi" / "Bahçe mağazası" / "El sanatları"
3. Adres, telefon, çalışma saatleri, web sitesi (www.ilendesign.com)
4. **Ürün fotoğrafları yükleyin** (10+ kaliteli görsel)
5. **İlk 5-10 müşteriden Google yorumu isteyin** — yerel SEO'nun yakıtı budur

### 1.3 Deploy + Yeniden Dizine Aldırma
1. Bu branch'i deploy edin: `npm run next:cloudflare:deploy`
2. GSC'de şu sayfaları "Dizine eklenmesini iste" ile gönderin:
   - `/urunler/dis-mekan-ahsap-saksi` (yeni SEO bloğu + FAQ ile)
   - Ürün açıklamalarını güncelledikçe ürün sayfaları

---

## 2. İÇERİK (2-6 Hafta) — Orta Vadeli Motor

### 2.1 Ürün Açıklamalarını Benzersizleştir — KRİTİK
**Sorun:** Şu an 28 ürünün TAMAMI birebir aynı açıklamayı kullanıyor.
Google bunu "duplicate/thin content" görüp her ürün sayfasını zayıflatıyor.

**Çözüm:** `docs/seo-urun-icerikleri.md` dosyasında her ürün için hazır,
benzersiz metinler var. Admin panelinde her ürün için şu alanları doldurun:
- Açıklama (description)
- SEO Başlığı (seoTitle)
- SEO Açıklaması (seoDescription)
- SEO Görsel Alt Metni (seoImageAlt)
- SEO Anahtar Kelimeler (seoKeywords)

> 28 ürün × 5 alan = sabır işi ama EN yüksek getirili içerik işidir. Günde
> 5-6 ürün yaparsanız bir haftada biter.

### 2.2 Blog Konu Kümesi (Topic Cluster) — Otorite İnşası
Google bir konuda "otorite" olmanızı ister. Tek kelimeye değil, konunun
TAMAMINA hâkim olan siteyi üste çıkarır. Şu an 2 yazınız var; hedef 8-10.

Yazılacak yazılar (her biri 800-1500 kelime, ürün/kategori sayfalarına link versin):

| Konu | Hedef Anahtar Kelime |
|------|---------------------|
| ✅ Dış mekan ahşap saksı modelleri ve fiyatları | (mevcut) |
| ✅ Dış mekan ahşap saksı nasıl seçilir | (mevcut) |
| Ahşap saksı bakımı: ömrünü uzatmanın yolları | "ahşap saksı bakımı" |
| Balkon için saksı seçimi ve dekorasyon fikirleri | "balkon saksı" |
| Kafe ve restoranlar için dış mekan saksı kullanımı | "kafe saksı", "işletme saksı" |
| Ahşap saksı mı plastik saksı mı? Karşılaştırma | "ahşap saksı vs plastik" |
| Hangi bitki hangi boy saksıda yetişir? | "saksı ölçüsü", "bitki saksı boyu" |
| Bahçe ve teras dekorasyonunda ahşap kullanımı | "bahçe dekorasyon ahşap" |
| Antrasit, bal, beyaz: ahşap saksı renk rehberi | "ahşap saksı renk" |
| Özel ölçü ahşap saksı nasıl sipariş edilir? | "özel ölçü ahşap saksı" |

> Her blog yazısının SONUNDA ilgili ürün/kategori sayfasına link verin
> ("Dış mekan ahşap saksı modellerimizi inceleyin →"). Bu, otoriteyi o
> sayfalara taşır.

### 2.3 Kategori SEO Bloğunu Diğer Kategorilere de Ekle
`src/app/(public)/urunler/[kategori]/categorySeoContent.ts` dosyasına şu an
sadece `dis-mekan-ahsap-saksi` için içerik var. Aynı yapıyla `ahsap-saksi`,
`35-lik-ahsap-saksi` vb. için de açıklama + SSS ekleyebilirsiniz (isteyin,
hazırlarım). Her kategori sayfası böylece "thin" olmaktan çıkar.

---

## 3. OTORİTE / BACKLINK (1-3 Ay) — Asıl Darboğaz

Google sıralamasının en büyük faktörü hâlâ **başka sitelerden size gelen
kaliteli linkler** (backlink). Teknik ve içerik mükemmel olsa bile, kimse
size link vermiyorsa Google sizi "güvenilir" görmez. Yapılacaklar:

### 3.1 Kolay / Hızlı Linkler
- **Instagram & YouTube biyografisine** web sitesi linki (zaten var; emin olun)
- **Sektörel dizinler:** sahibinden, n11, GittiGidiyor mağaza profilleri →
  web sitenize link
- **Yerel işletme dizinleri:** Google Business, Foursquare, Yandex İşletme
- **Mobilya/dekorasyon forumları** ve Facebook grupları (spam değil, gerçek katkı)

### 3.2 Orta Vadeli Linkler
- **Dekorasyon/bahçe bloglarına** ürün gönderip inceleme/işbirliği
- **Mikro-influencer'lar** (bahçe, balkon, ev dekorasyonu) — ürün karşılığı
  içerik + link
- **Basın bülteni:** "El yapımı ahşap saksı atölyesi" hikâyesiyle yerel haber siteleri

### 3.3 Marka Aramaları (Brand Signals)
Google, insanların "İlen Design" diye aramasını otorite sinyali sayar.
- Instagram/YouTube'da marka adını sürekli kullanın
- Ambalaj, fatura, kartvizitte web sitesi + marka adı
- Müşterilerden "İlen Design" diye Google'da aratıp yorum bırakmasını isteyin

---

## 4. ÖLÇÜM — Neyi Takip Edeceksiniz

| Metrik | Nerede | Hedef |
|--------|--------|-------|
| Hedef kelime sıralaması | GSC → Performans | "dış mekan ahşap saksı" ilk sayfa (3 ay) |
| Dizine eklenen sayfa | GSC → Sayfalar | 47/47 (tümü) |
| Organik tıklama | GSC → Performans | Aydan aya artış |
| Google Business görüntülenme | Business profili | Aydan aya artış |
| Backlink sayısı | Ahrefs/Ubersuggest (ücretsiz sürüm) | Sürekli artış |

---

## 5. GERÇEKÇİ ZAMAN ÇİZELGESİ

- **Hafta 1:** GSC + Google Business kurulumu, deploy, ürün açıklamaları başlangıcı
- **Hafta 2-4:** 28 ürün açıklaması biter, 2-3 blog yazısı, ilk backlink'ler
- **Ay 2:** Blog kümesi büyür, backlink kampanyası, GSC verisiyle ince ayar
- **Ay 3:** İlk ciddi sıralama hareketleri (Google yeni içeriği değerlendirmesi
  6-12 hafta sürer — sabır şart)

> **Önemli gerçek:** SEO'da hiçbir şey "bir gecede" olmaz. Teknik altyapınız
> hazır olduğu için, asıl iş artık SÜREKLİLİK: düzenli içerik + düzenli backlink
> + Google Business'ı canlı tutmak. 3-6 ayda anlamlı sonuç beklenir.

---

## Yapıldı / Yapılacak Kontrol Listesi

**Kod ile yapıldı (bu çalışmada):**
- [x] Kategori sayfasındaki çift `<h1>` düzeltildi (tek h1)
- [x] Footer'a kategori iç-linkleri eklendi (yetim sayfa çözüldü)
- [x] `/urunler/dis-mekan-ahsap-saksi` sayfasına görünür SEO içeriği + SSS
- [x] Kategori sayfasına FAQPage JSON-LD
- [x] 28 ürün için benzersiz açıklama metinleri (`docs/seo-urun-icerikleri.md`)

**Sizin yapacaklarınız (kod dışı):**
- [ ] Branch'i deploy et
- [ ] Google Search Console kur + sitemap gönder
- [ ] Google Business Profile oluştur + yorum topla
- [ ] 28 ürün açıklamasını admin'den güncelle
- [ ] Blog kümesini 8-10 yazıya çıkar
- [ ] Backlink kampanyası başlat
