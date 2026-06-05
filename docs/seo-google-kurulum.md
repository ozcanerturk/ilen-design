# İlen Design — Google Search Console & Business Kurulum Rehberi

> **Bu olmadan SEO körlemesine gider.** Hangi kelimede kaçıncı sıradasınız,
> hangi sayfa indekslenmedi, hangi hata var — hepsini buradan görürsünüz.
> İki ücretsiz araç: **Search Console** (arama performansı) ve
> **Business Profile** (yerel/marka aramaları).

---

## BÖLÜM 1: Google Search Console (GSC) — ZORUNLU

### Ne işe yarar?
- Hangi kelimelerde çıktığınızı ve sıranızı gösterir (Performans raporu)
- Hangi sayfaların indekslendiğini/indekslenmediğini gösterir
- Teknik hataları (404, schema, mobil, Core Web Vitals) raporlar
- Sitemap gönderme ve "yeniden indeksleme isteği" yapma imkanı

### Kurulum adımları

**1. Hesap oluştur**
- https://search.google.com/search-console adresine Google hesabınızla girin
- "Mülk ekle" → **"URL ön eki"** seçin
- `https://www.ilendesign.com` yazın (www'lu hali!)

**2. Doğrulama (en güvenilir: DNS)**
- Google bir TXT kaydı verir
- Cloudflare → DNS → Records → "Add record":
  - Type: **TXT**
  - Name: `@` (kök domain)
  - Content: Google'ın verdiği `google-site-verification=...` değeri
- Kaydet → GSC'de "Doğrula"

> Alternatif: HTML dosyası yükleme de var ama DNS daha kalıcıdır.

**3. Sitemap gönder**
- GSC → sol menü → **Site Haritaları (Sitemaps)**
- Şunu girin: `sitemap.xml` → Gönder
- Birkaç gün içinde "Başarılı" olur ve URL'ler indekslenmeye başlar

**4. Önemli sayfaları manuel indeksletme**
- Üstteki arama kutusuna URL girin (örn. `/urunler/dis-mekan-ahsap-saksi`)
- "URL Denetimi" → "Dizine eklenmesini iste"
- Yeni içerik yayınladıkça (blog, güncellenen ürün) bunu tekrarlayın

### GSC'de ilk 2-4 hafta
Veri birikmesi zaman alır. 2-4 hafta sonra **Performans** sekmesinde:
- Hangi sorgularda çıkıyorsunuz?
- Ortalama sıranız kaç?
- Tıklama oranınız (CTR) ne?

Bu veriye göre stratejiyi ayarlayın: yüksek gösterim + düşük tıklama olan
sayfaların başlık/açıklamasını iyileştirin; 2. sayfada (11-20. sıra) olan
kelimelere içerik takviyesi yapın (en hızlı kazanç oradadır).

---

## BÖLÜM 2: Google Business Profile (İşletme / Haritalar) — ZORUNLU

### Ne işe yarar?
- Yerel aramalarda ("ahşap saksı İstanbul", "Sancaktepe ahşap saksı") çıkma
- Google Haritalar'da görünme
- Marka araması ("İlen Design") yapanlara işletme kartı gösterme
- Müşteri yorumları toplama (yerel SEO'nun en güçlü yakıtı)

### Kurulum adımları

**1. Profil oluştur**
- https://business.google.com → "İşletmenizi yönetin"
- İşletme adı: **İlen Design**
- Kategori: "Mobilya üreticisi" (ana) + "Bahçe mağazası", "El sanatları" (ek)

**2. Konum**
- Adres: Merve Mah. Efeler Sk. No:2/A, Sancaktepe / İstanbul
- (Müşteri kabul ediyorsanız adresi gösterin; sadece teslimatsa hizmet alanı
  olarak "İstanbul" + çevre iller girin)

**3. İletişim ve detaylar**
- Telefon: 0537 341 81 90
- Web sitesi: https://www.ilendesign.com
- Çalışma saatleri
- Hizmetler: özel ölçü ahşap saksı, dış mekan tasarım, vb.

**4. Doğrulama**
- Google genelde posta kartı (kod) veya telefon/video ile doğrular
- Talimatları izleyin (birkaç gün sürebilir)

**5. Profili zenginleştir (KRİTİK)**
- **10+ kaliteli fotoğraf** yükleyin (ürünler + gerçek projeler)
- Portfolyodaki gerçek kafe/işletme projelerinin fotoğraflarını ekleyin
- "Ürünler" bölümüne ahşap saksı modellerini ekleyin

**6. Yorum toplayın (en önemli adım)**
- İlk 5-10 memnun müşterinizden Google yorumu isteyin
- Çalıştığınız kafe/işletmelerden yorum + fotoğraf rica edin
- Yorumlara her zaman yanıt verin (Google aktif işletmeyi ödüllendirir)

---

## BÖLÜM 3: Bonus Araçlar

### Bing Webmaster Tools (5 dk, kolay kazanç)
- https://www.bing.com/webmasters
- GSC'den doğrudan içe aktarma yapabilir
- Bing + Yahoo aramalarını da kapsar (küçük ama ücretsiz trafik)

### PageSpeed Insights (hız testi)
- https://pagespeed.web.dev/
- Ürün/kategori sayfalarınızı tek tek test edin
- Skor düşükse `seo-teknik-denetim.md`'ye göre müdahale

### Google Rich Results Test (schema testi)
- https://search.google.com/test/rich-results
- Ürün sayfası URL'si girin → Product, FAQPage şemalarının geçerli olduğunu
  doğrulayın (iade politikası + kargo dahil)

---

## İlk Hafta Yapılacaklar Özeti

- [ ] Google Search Console kur + DNS doğrula
- [ ] Sitemap gönder (`sitemap.xml`)
- [ ] Ana sayfa + hedef kategori URL'lerini indeksletme isteği gönder
- [ ] Google Business Profile oluştur + doğrula
- [ ] Business'a 10+ fotoğraf yükle
- [ ] İlk 5 müşteriden yorum iste
- [ ] (Bonus) Bing Webmaster Tools'a ekle

> Bu altyapı kurulduktan sonra her hafta GSC'ye bakıp ilerlemeyi izleyin.
> Stratejinin geri kalanı (içerik + backlink) bu verilerle yönlenir.
