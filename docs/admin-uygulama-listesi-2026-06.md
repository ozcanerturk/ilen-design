# Admin Panel Uygulama Listesi — Google'da Öne Çıkma Hedefli

> Tarih: 12 Haziran 2026 · Bu liste, admin panelden yapılacak HER ŞEYİ sırasıyla
> içerir; tüm metinler hazır (kopyala-yapıştır). Her bölümün sonunda
> **"Canlıya Yayınla"** deyip GSC'de ilgili sayfaya "Dizine eklenmesini iste"
> yapmayı unutmayın.
>
> Metin kaynakları: ürünler → [seo-urun-icerikleri.md](seo-urun-icerikleri.md)
> (bugün güncellendi), bloglar → [seo-blog-icerikleri.md](seo-blog-icerikleri.md)
> (4 yazı bugün tam metne çevrildi).

---

## ✅ SIRA 1 — Yorum Tarihi Düzeltmesi (2 dakika, hemen)

**Nerede:** Admin → Yorumlar (veya ürün yorumları) → **Antrasit 35'lik**
(`ahsap-dis-mekan-saksi-antrasit-35x30x100`) ürününün yorumları.

**Sorun:** Bu üründe **ileri tarihli bir yorum kaydı** var (4-5 Ağustos 2026
görünüyor; bugün henüz Haziran). Bu kayıt, ürün şemasındaki `dateModified`'ı
geleceğe taşıyordu. Kod tarafına koruma eklendi ama **verinin de düzelmesi gerek**.

**Yapın:** Tarihi 4-5 Ağustos 2026 görünen yorumu bulun → tarihini yorumun
gerçekten yazıldığı güne çekin (bilmiyorsanız bugünün tarihi).

---

## ✅ SIRA 2 — Kategori Meta Açıklamaları (10 dakika)

**Nerede:** Admin → Kategoriler → her kategorinin **SEO Açıklaması (meta
description)** alanı.

**Neden:** (a) "Ahşap Saksı" kategorisi şu an Dış Mekan kategorisiyle birebir
aynı açıklamayı kullanıyor — Google iki sayfadan hangisini göstereceğine karar
veremiyor (kanibalizasyon). (b) 70'lik kategorisinde "60 cm" yazıyor (hata).
(c) Mevcut metinler 209-210 karakter; Google ~155'te kesiyor.

Aşağıdaki metinleri AYNEN yapıştırın (hepsi ≤155 karakter):

**1. Dış Mekan Ahşap Saksı** (`dis-mekan-ahsap-saksi`):
```
Dış mekan ahşap saksı modelleri ve fiyatları: 35-70 cm boylar, 7 renk, özel ölçü. Bahçe, balkon, teras ve işletmeler için montajlı, dayanıklı saksılar.
```

**2. Ahşap Saksı** (`ahsap-saksi`) — KANİBALİZASYON FİX:
```
Ahşap saksı ve ahşap çiçeklik modelleri: 35-70 cm boylar, 7 renk, özel ölçü üretim. El işçiliği, montajlı gönderim; iç ve dış mekanda yıllarca kullanım.
```

**3. 35'lik Ahşap Saksı** (`35-lik-ahsap-saksi`):
```
35'lik ahşap saksı: 35 cm boy, pervazlı model seçenekleri. Balkon köşesi, pencere önü ve dar alanlar için 7 renk, özel ölçü ve montajlı gönderim.
```

**4. 50'lik Ahşap Saksı** (`50-lik-ahsap-saksi`):
```
50'lik ahşap saksı: 50 cm boyuyla teras, kafe önü ve girişler için ideal denge. 7 renk, özel ölçü ve montajlı gönderim; dayanıklı dış mekan çiçeklik.
```

**5. 60'lık Ahşap Saksı** (`60-lik-ahsap-saksi`):
```
60'lık ahşap saksı: 60 cm boy. Geniş teras, işletme girişi ve vitrin önleri için; 7 renk, kurumsal özel renk ve özel ölçü üretim, montajlı gönderim.
```

**6. 70'lik Ahşap Saksı** (`70-lik-ahsap-saksi`) — "60 cm" HATASI FİX:
```
70'lik ahşap saksı: 70 cm boyuyla serinin en yükseği. Vitrin önü, bodur ağaçlar ve mekan ayırma için; 7 renk, özel ölçü ve montajlı gönderim.
```

> ⚠️ **Kategori SSS'lerine ve kategori başlıklarına (seoTitle) DOKUNMAYIN.**
> Başlıklar zaten doğru ("... Modelleri ve Fiyatları"). SSS tarafında ise koda
> her kategori için zengin hazır içerik eklendi; admin'den SSS girerseniz koddaki
> içeriği ezersiniz. Boy kategorilerine admin'den SSS GİRMEYİN.

---

## ✅ SIRA 3 — 28 Ürün Metni (günde 5-6 ürün → 1 haftada biter)

**Nerede:** Admin → Ürünler → her ürünün SEO alanları.
**Metinler:** [seo-urun-icerikleri.md](seo-urun-icerikleri.md) — her ürün için
5 alan hazır: **Açıklama, SEO Başlığı, SEO Açıklaması, Görsel Alt Metni,
Anahtar Kelimeler**. Doküman bugün güncellendi:
- 6 pervazlı modelin (Bal/Beyaz/Ham/Mavi/Sarı/Turuncu **35'likler**) SEO
  başlığına **"Pervazlı"** eklendi → "pervazlı ahşap saksı" aramasını yakalar.
- 28 ürünün tamamının anahtar kelimelerine **"ahşap çiçeklik"** eklendi
  (rakip analizi: bu eş anlamlı sizde hiç geçmiyordu, rakiplerde yoğun).

**Önerilen sıra** (etkisi en yüksekten):
1. Gün 1: Antrasit 35-50-60-70 (Antrasit 35'lik yorumlu/yıldızlı — en görünür ürün)
2. Gün 2: Bal 35-50-60-70 · 3. Gün: Beyaz · 4. Gün: Ham · 5. Gün: Mavi · 6. Gün: Sarı + Turuncu

> Her günün sonunda "Canlıya Yayınla" → ertesi gün GSC'den o günün ürün
> URL'lerine "Dizine eklenmesini iste".

---

## ✅ SIRA 4 — Blog Yazıları (haftada 1-2 yazı)

**Nerede:** Admin → Blog.
**Metinler:** [seo-blog-icerikleri.md](seo-blog-icerikleri.md) — 6 yazının
TAMAMI artık tam metin (3-6 bugün yazıldı). Her yazıda hazır: slug, SEO
başlığı, SEO açıklaması, anahtar kelimeler, kapak alt metni, gövde.

| Hafta | Yazı | Hedef arama | Not |
|-------|------|-------------|-----|
| Bu hafta | YAZI 1-2'yi mevcut yazıların üzerine ZENGİNLEŞTİRME olarak güncelle | dış mekan ahşap saksı modelleri/seçimi | URL'leri DEĞİŞTİRMEYİN (mevcut slug kalsın) |
| 2. hafta | YAZI 3: Ahşap Saksı Bakımı | "ahşap saksı bakımı" | SERP kanıtlı en kolay kazanç: rakip 2021'den kalma tek blog yazısı |
| 3. hafta | YAZI 4: Balkon İçin Ahşap Saksı | "balkon ahşap saksı" | |
| 4. hafta | YAZI 5: Kafe ve Restoranlar | "kafe saksı", "işletme saksı" | Portfolyoya link veriyor (E-E-A-T) |
| 5. hafta | YAZI 6: Ahşap mı Plastik mi | karşılaştırma aramaları | Tablo içeriyor |

**Her yazı için admin'de:**
1. Başlık + slug + gövdeyi yapıştır (gövde markdown).
2. SEO Başlığı / SEO Açıklaması / Anahtar Kelimeler alanlarını dokümandan doldur.
3. **Kapak görseli yükle** (gerçek ürün/atölye fotoğrafı; stok görsel kullanmayın)
   + dokümandaki kapak alt metnini gir.
4. Yayınla → "Canlıya Yayınla" → GSC'de yazının URL'sine dizin isteği.

---

## ✅ SIRA 5 — Ürün Galerileri (ilk 8-10 ürün)

**Nerede:** Admin → Ürünler → Galeri.
**Neden:** 28 ürünün hepsinde tek görsel var; Google Görseller trafiği ve ürün
zengin sonucundaki çoklu resim şansı kaçıyor. Rehber:
[seo-urun-galeri-rehberi.md](seo-urun-galeri-rehberi.md).

**Yapın:** En çok satan 8-10 ürüne 2-4'er ek görsel: farklı açı, bitkili
kullanım, mekânda (balkon/kafe) çekim, ölçü detayı.

**Galeri alt metni formülü** (her görsele):
```
{Renk} {boy}'lik ahşap dış mekan saksı — {açı/kullanım}: ör. "balkonda bitkili kullanım" / "yan profil" / "ölçü detayı" - İlen Design
```
Örnek: `Antrasit 35'lik ahşap dış mekan saksı — balkonda bitkili kullanım - İlen Design`

---

## ✅ SIRA 6 — Alt Metni Eksik 7 Görsel (5 dakika)

Canlı denetimde şu sayfalarda alt metinsiz görsel bulundu. Admin'den (görsel
yönetimi neredeyse) aşağıdaki önerileri girin — **görselin gerçek içeriğine
göre uyarlayın**, birebir kopyalamak zorunda değilsiniz:

| Sayfa | Adet | Önerilen alt metni |
|-------|------|--------------------|
| Hakkımızda | 4 | "İlen Design atölyesinde ahşap saksı üretimi", "İlen Design el işçiliği ahşap işleme detayı", "Atölyede boyama ve vernik uygulaması", "İlen Design ahşap saksı atölyesi genel görünüm" |
| Çalışmalarımız | 1 | "İlen Design proje uygulaması — işletme önü ahşap saksı yerleşimi" |
| Sıkça Sorulan Sorular | 1 | "İlen Design ahşap saksı — sıkça sorulan sorular" |
| Üretim Sürecimiz | 1 | "İlen Design atölyesinde ahşap saksı üretim aşaması" |
| İletişim | 1 | "İlen Design atölyesi — iletişim ve konum" |

---

## Yayın Sonrası Rutin (her "Canlıya Yayınla"dan sonra)

1. GSC → URL Denetimi → güncellenen sayfa(lar) → **"Dizine eklenmesini iste"**.
2. Haftada bir: GSC → Performans → "dış mekan ahşap saksı" pozisyonu + 11-20.
   sıradaki sorgular (içerik takviyesi adayları).
3. Ayda bir: GSC → Sayfalar → indekslenen sayfa sayısı (hedef: tamamı).

## Bu Listede OLMAYAN (admin dışı) İşler

Google Business Profile, pazaryeri mağazaları, backlink ve marka çalışması —
bunlar admin panel işi değildir; plan ve detaylar
[master rapor](seo-master-rapor-2026-06.md) Bölüm S ve T'dedir.
