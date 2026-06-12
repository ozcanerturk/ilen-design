# İlen Design — Kapsamlı SEO Raporu ve Eylem Planı

> Tarih: 11 Haziran 2026 · Hedef: **"dış mekan ahşap saksı"** ve türevi aramalarda
> Google'da rakiplerin üzerine çıkmak.
> Bu rapor, bugün canlı site (www.ilendesign.com) üzerinde yapılan teknik denetim,
> Google arama sonucu (SERP) ve rakip analizine dayanır. Önceki dokümanların
> ([yol haritası](seo-yol-haritasi.md), [teknik denetim](seo-teknik-denetim.md),
> [strateji](seo-strateji.md)) güncel, birleştirilmiş ve önceliklendirilmiş halidir.
>
> **➕ Derinleştirme:** 47 sayfanın tek tek taraması, satır düzeyinde kod hataları
> (çift H1, markdown'lı meta description), kanibalizasyon bulgusu ve rakip şema
> matrisi için: **[Derin SEO Analizi](seo-derin-analiz-2026-06.md)**.

---

## 1. Yönetici Özeti — Tek Sayfada Durum

**Teşhis değişmedi ama netleşti:** Teknik SEO altyapınız rakiplerin neredeyse
tamamından iyi. Sıralamada üste çıkmanızı engelleyen şey kod değil; şu üç şey:

| # | Darboğaz | Kanıt (bugün canlıda doğrulandı) | Çözüm nerede |
|---|----------|----------------------------------|--------------|
| 1 | **İçerik derinliği** | 28 ürünün meta açıklaması hâlâ birebir kopya (sadece ölçü değişiyor, renk bile geçmiyor). Blog 2 yazıda kaldı: 145 ve 176 kelime. Kategori SEO bloğu 6 kategoriden sadece 1'inde var. Ürün galerileri boş (ürün başına 1 görsel). | Hazır metinler [seo-urun-icerikleri.md](seo-urun-icerikleri.md) ve [seo-blog-icerikleri.md](seo-blog-icerikleri.md)'de — **uygulanması bekleniyor** |
| 2 | **Otorite / backlink** | "ilendesign ahşap saksı" aramasında bile site sonuçlarda görünmüyor (ABD lokasyonlu arama; TR'de farklı olabilir ama marka sinyali zayıf). PageSpeed CrUX saha verisi yok = trafik henüz ölçülebilir seviyede değil. | Bölüm 6 (backlink + pazaryeri + marka) |
| 3 | **Yerel/marka sinyalleri** | Google Business Profile kurulduğuna dair işaret yok. Organization şemasında `sameAs` sadece Instagram. #1'deki rakip (uygunahsap.com) Store + GeoCoordinates yerel şemasıyla yayında. | Bölüm 6.2 |

**En kritik mesaj:** Kod tarafında yapılacak işler artık küçük rötuşlar (Bölüm 5).
Sıralamayı hareket ettirecek işlerin **%80'i kod dışı** ve çoğunun metni aylar
önce hazırlanmış, admin panelinden girilmeyi bekliyor. Hazır işleri uygulamadan
yeni iş üretmek sıralamayı değiştirmez.

---

## 2. Bugünkü Canlı Denetim Sonuçları

### 2.1 ✅ Sağlam olanlar (dokunmayın — rakip avantajınız)

| Kontrol | Sonuç |
|---------|-------|
| Googlebot erişimi | 200 ✅ (Googlebot user-agent ile test edildi; Cloudflare engellemiyor) |
| `<title>` | "Dış Mekan Ahşap Saksı Modelleri ve Fiyatları - İlen Design" — hedef kelime başta ✅ |
| Meta description | Benzersiz, anahtar kelimeli ✅ |
| H1 | Tek H1: "Dış Mekan Ahşap Saksı" ✅ |
| Canonical | `https://www.ilendesign.com/...` mutlak, doğru ✅ |
| Kategori SEO bloğu (hedef sayfa) | Canlıda: "Dış Mekan Ahşap Saksı Hakkında" + 4 SSS + FAQPage JSON-LD ✅ |
| Ürün şeması | Product + Offer (fiyat, stok, **iade politikası, kargo detayı**) + Brand + AggregateRating ✅ — rakiplerin çoğunda yok |
| Blog şeması | BlogPosting + Person + Breadcrumb ✅ |
| Yerel şema | LocalBusiness + PostalAddress (/iletisim'de) ✅ |
| Sitemap | 47 URL, görsel sitemap'li, `lastModified` snapshot tarihli ✅ |
| Robots.txt | Doğru; sitemap'e işaret ediyor ✅ |
| SSG/Prerender | İçerik JS'siz HTML'de ✅ |

### 2.2 🔴 Açık sorunlar (önceki denetimden beri çözülmemiş)

1. **`http://ilendesign.com` (www'suz + http) → hâlâ 522.** Bugün tekrar test
   edildi, düzelmemiş. Cloudflare panelinde çözülür (kod değil):
   kök domain kaydı proxied (turuncu bulut) + "Always Use HTTPS" + gerekirse
   Redirect Rule `ilendesign.com/* → https://www.ilendesign.com/$1` (301).
2. **28 ürün açıklaması hâlâ kopya.** Bugün 3 farklı ürün test edildi (antrasit
   35'lik, bal 70'lik, mavi 50'lik) — meta açıklamalar kelimesi kelimesine aynı,
   sadece ölçü rakamı değişiyor. Google bunu "thin/duplicate content" sayar ve
   28 sayfanın TAMAMINI zayıflatır. Metinler hazır: [seo-urun-icerikleri.md](seo-urun-icerikleri.md).
3. **Blog 2 yazıda, 150 kelime civarında.** Google'ın "otorite" sinyali için
   800-1500 kelimelik 8-10 yazı hedefi vardı. Metinler hazır: [seo-blog-icerikleri.md](seo-blog-icerikleri.md).
4. **Kategori SEO bloğu 1/6.** `categorySeoContent.ts` sadece
   `dis-mekan-ahsap-saksi` içeriyor; `ahsap-saksi`, `35/50/60/70-lik-ahsap-saksi`
   kategorileri hâlâ "thin" (Bölüm 5.1).
5. **Ürün galerileri boş (1 görsel/ürün).** Google Görseller trafiği ve zengin
   sonuç şansı kaçıyor. Rehber: [seo-urun-galeri-rehberi.md](seo-urun-galeri-rehberi.md).
6. **Google Search Console doğrulama izi yok.** Ana sayfada
   `google-site-verification` meta'sı yok — DNS ile doğrulanmış olabilir;
   **kurulu değilse her şeyden önce bu yapılmalı** (Bölüm 6.1).

---

## 3. SERP ve Rakip Analizi — "Dış mekan ahşap saksı"

> Not: Arama ABD lokasyonundan yapıldı; Türkiye SERP'i birebir aynı olmayabilir.
> Gerçek TR sıralamanızı **yalnızca Google Search Console** gösterir — kurulumun
> kritik olmasının sebebi bu.

### 3.1 İlk sayfadakiler ve ne ile kazanıyorlar

| Rakip | Tipi | Neyle kazanıyor |
|-------|------|-----------------|
| uygunahsap.com | Üretici (sizin doğrudan rakibiniz) | **Birebir anahtar kelimeli domain**, ana sayfada ~3.000 kelime içerik, Store + GeoCoordinates yerel şeması, title'da "Dış Mekan Ahşap Saksı Fiyatları" |
| ahsapsaksi.net | Üretici | Anahtar kelimeli domain + `/saksi/dis-mekan-ahsap-saksi/` tam eşleşmeli URL (teknik olarak zayıf: sayfa boş title döndürdü — geçilebilir rakip) |
| akakce.com, trendyol.com, hepsiburada, n11 | Pazaryeri/karşılaştırma | Devasa domain otoritesi — onları organikte geçemezsiniz, **içlerinde yer alırsınız** (Bölüm 6.5) |
| mertoglu.com.tr, parksanahsap.com.tr | Üretici | Yıllanmış domain + kurumsal referanslar (belediye/peyzaj işleri) |
| evmodo.com.tr, woodechome.com, kirtkirtahsap.com | Küçük üretici | Ürün sayfası URL'inde tam anahtar kelime + ölçü ("60x40x40 cm" gibi uzun kuyruk) |

### 3.2 Sayılarla içerik açığı

| Metrik | İlen Design | #1 rakip (uygunahsap) |
|--------|-------------|------------------------|
| Hedef sayfa toplam kelime | ~878 | ~2.959 |
| Ürün açıklaması | 28'i aynı | Her modelde farklı (ölçü/kullanım alanı anlatımlı) |
| Yerel şema (Store/Geo) | Sadece /iletisim'de | Ana sayfada |
| Product/FAQ şeması | ✅ Sizde daha iyi | Yok/zayıf |
| İade+kargo şeması | ✅ Sizde var | Yok |

**Sonuç:** Teknik ve şema tarafında rakiplerden **öndesiniz**; kelime derinliği,
yaş/otorite ve yerel sinyalde geridesiniz. İlk ikisi sizin elinizde, üçüncüsü zaman ister.

### 3.3 Rakiplerin açık verdiği yerler (fırsatlar)

- Çoğunda FAQPage, iade/kargo şeması, görsel sitemap **yok** → zengin sonuç
  (rich result) gösteriminde siz öne geçebilirsiniz; SSS'leriniz arama
  sonucunda açılır kutu olarak çıkabilir.
- ahsapsaksi.net teknik olarak kırık (boş title) → içerik + GSC ile geçilebilir.
- Pazaryeri sonuçları jenerik → "özel ölçü", "montajlı gönderim", "el yapımı",
  "kafe/işletme" gibi farklılaştırıcılarınız uzun kuyruk aramalarda
  (örn. "özel ölçü ahşap saksı", "kafe için ahşap saksı") boş alan bırakıyor.

---

## 4. Strateji: Hangi Aramada Nasıl Kazanılır

| Arama tipi | Örnek | Kazanma yolu |
|------------|-------|--------------|
| Ana hedef | "dış mekan ahşap saksı" | Kategori sayfası derinliği (Bölüm 5.1) + backlink + 3-6 ay süreklilik |
| Uzun kuyruk ürün | "70'lik ahşap saksı", "antrasit ahşap saksı" | Benzersiz ürün açıklamaları + ölçülü/renkli başlıklar (zaten URL'lerde var) |
| Bilgi arama | "ahşap saksı bakımı", "saksı ölçüsü nasıl seçilir" | Blog kümesi (Bölüm 6.4) — rakiplerin en zayıf olduğu alan |
| Yerel | "ahşap saksı [şehir]", "İlen Design" | Google Business Profile + yorumlar (Bölüm 6.2) |
| Ticari niş | "kafe saksı", "özel ölçü ahşap saksı", "işletme saksı" | Blog + portfolyo ayrı URL'leri (Bölüm 5.4) |

---

## 5. KOD TARAFINDA YAPILACAKLAR (öncelik sıralı)

Teknik temel hazır olduğundan bunlar "tamamlama" işleri — etkisi içerik
işlerinden küçük ama her biri net tanımlı, hızlı ve kalıcı.

### 5.1 Kalan 5 kategoriye SEO içerik bloğu — EN YÜKSEK ETKİLİ KOD İŞİ
**Dosya:** `src/app/(public)/urunler/[kategori]/categorySeoContent.ts`
Yapı hazır (lead + heading + paragraphs + faqs, FAQPage şemasını otomatik
besliyor); sadece `dis-mekan-ahsap-saksi` dolu. Eklenecekler:
`ahsap-saksi`, `35-lik-ahsap-saksi`, `50-lik-ahsap-saksi`,
`60-lik-ahsap-saksi`, `70-lik-ahsap-saksi`.
Her biri için ~3 paragraf + 3-4 SSS; boy kategorilerinde o boyun kullanım
senaryosuna odaklanın ("35'lik balkon köşesi", "70'lik vitrin/işletme girişi").
Bu, 5 sayfayı "thin" olmaktan çıkarır ve her boy için uzun kuyruk aramaları yakalar.

### 5.2 Kategori sayfalarına ItemList JSON-LD
**Dosya:** kategori `page.tsx` (FAQPage şemasının yanına).
Bugünkü denetimde kategori sayfasında ürün listesi şeması yok (0 ItemList).
Listedeki her ürün için `ListItem → url` içeren bir `ItemList` bloğu, Google'ın
kategori sayfasını "ürün listeleme sayfası" olarak anlamasını güçlendirir ve
ürün sayfalarının keşfini hızlandırır. Düşük efor, standart kazanç.

### 5.3 Organization şemasını zenginleştir
**Dosya:** `src/app/_lib/StructuredData.tsx` (Organization üreten yer).
Bugün canlıda: `sameAs` yalnızca Instagram; `contactPoint` ve `address` yok.
Eklenecek: YouTube kanalı, (açılınca) Google Business profili linki,
`contactPoint` (telefon/WhatsApp) ve `address`. /iletisim'deki LocalBusiness'taki
bilgilerle tutarlı olmalı. Marka bilgi panelini (knowledge panel) besler.

### 5.4 Portfolyo projelerine ayrı URL'ler (orta vade)
Şu an 4 proje tek sayfada (`/calismalarimiz`). Her projeye
`/calismalarimiz/[proje-slug]` verilirse her biri ayrı indekslenir ve
"kafe ahşap saksı", "[semt/iş] ahşap saksı" gibi ticari uzun kuyruk aramaları
yakalar. Daha büyük yapısal iş; içerik işleri bittikten sonra sıraya alın.

### 5.5 Blog şablonuna "İlgili Ürünler" bloğu
Blog yazısı sonuna ilgili kategori/ürün kartları (2-3 link) basan bir bileşen.
Şu an iç link kuralı el ile uygulanıyor; otomatik blok hem kullanıcıyı ürüne
taşır hem otoriteyi blog'dan ürün sayfalarına akıtır. Yeni 8-10 yazı
yayınlanmadan önce eklenirse tüm yazılar otomatik faydalanır.

### 5.6 Bilgi notları (iş çıkmaz, bilinçli kararlar)
- **robots.txt `Disallow: /*?*`** — parametreli URL'leri tarama dışı bırakıyor;
  faceted/utm kirliliğini önlediği için DOĞRU, dokunmayın. Tek yan etkisi:
  `?utm=...` ile paylaşılan linkleri Googlebot taramaz; canonical'lar temiz
  olduğu için sorun değil.
- **SearchAction (Sitelinks Searchbox)** — Google bu özelliği Ekim 2023'te
  emekliye ayırdı; şema zararsız, kalabilir, ama buna daha fazla efor harcamayın.
- **AggregateRating canlıda aktif** — yorumlar GERÇEK olduğu sürece avantaj.
  Sahte/teşvikli yorum Google cezası riskidir; kanıt zinciri kuralları için
  [seo-yorum-gercekligi-ispat.md](seo-yorum-gercekligi-ispat.md).

---

## 6. KOD DIŞI YAPILACAKLAR — Sıralamayı asıl bunlar değiştirir

### 6.1 Google Search Console — KURULU ✅ (güncelleme: 11 Haziran 2026)
GSC DNS doğrulamasıyla kurulu (sayfada meta tag bu yüzden görünmüyor). Görev
artık kurulum değil, **veriyi kullanmak**: sitemap durumu, Sayfalar raporunda
47 URL'nin indeks durumu, Performans'ta hedef kelime pozisyon baseline'ı ve
2. sayfadaki (11-20. sıra) sorgular. Ayrıntılı kontrol listesi:
[master rapor S.1](seo-master-rapor-2026-06.md). Her deploy sonrası güncellenen
URL'lere "Dizine eklenmesini iste".

### 6.2 Google Business Profile — yerel aramaların anahtarı
#1 rakibin ana sayfasında Store + GeoCoordinates şeması var; sizin yerel
varlığınız sadece /iletisim sayfası. İşletme profili + 10-15 gerçek müşteri
yorumu, "ahşap saksı [şehir]" ve "İlen Design" aramalarında harita kutusuna
(local pack) sokar — organik sıralamadan bağımsız, en hızlı görünürlük kazancı.

### 6.3 28 ürün açıklamasını admin'den gir — EN YÜKSEK GETİRİLİ İÇERİK İŞİ
Metinler aylardır hazır ([seo-urun-icerikleri.md](seo-urun-icerikleri.md));
canlıda hâlâ kopya. Her ürün için 5 alan: açıklama, seoTitle, seoDescription,
seoImageAlt, seoKeywords. Günde 5-6 ürün = 1 haftada biter. Bitince GSC'den
ürün sayfaları için yeniden indeksleme isteyin.

### 6.4 Blog kümesini 8-10 yazıya çıkar
Mevcut 2 yazıyı zenginleştir + hazır 4 yeni yazıyı yayınla
([seo-blog-icerikleri.md](seo-blog-icerikleri.md)), ardından strateji
dokümanındaki konu listesinden devam et ("ahşap saksı bakımı", "balkon saksı",
"kafe saksı", "ahşap vs plastik", "saksı ölçüsü", "renk rehberi", "özel ölçü").
Kural: her yazı 800-1500 kelime + sonunda kategori/ürün linki (5.5'teki blok).

### 6.5 Pazaryeri varlığı — rakipleri yenemediğin yerde içlerinde ol
SERP'in yarısı Trendyol/Hepsiburada/n11/Akakçe. Buralarda mağaza açmak:
(a) o sonuçların İÇİNDE görünürsünüz, (b) profil sayfaları sitenize link verir
(backlink), (c) marka aramasını büyütür. Pazaryeri komisyonu, "Google'ın 1.
sayfasında görünme" maliyeti olarak düşünülmeli.

### 6.6 Backlink kampanyası (1-3 ay, süreklilik işi)
- **Hızlı:** Instagram/YouTube bio linkleri, Yandex/Foursquare/yerel dizinler,
  pazaryeri mağaza profilleri.
- **Orta vade:** dekorasyon/bahçe bloglarına ürün gönderip inceleme; bahçe-balkon
  mikro-influencer işbirlikleri; "el yapımı ahşap saksı atölyesi" hikâyesiyle
  yerel basın.
- **Yapmayın:** satın alınmış toplu link/spam dizinler — ceza riski, kalıcı zarar.

### 6.7 Marka sinyalleri
İnsanların "İlen Design" diye araması otorite sinyalidir: ambalaj/fatura/
kartvizitte site adresi, sosyal medyada tutarlı marka adı, müşteriden
"Google'da İlen Design yazıp yorum bırakın" ricası.

---

## 7. 90 Günlük Uygulama Planı

| Dönem | İşler | Sorumlu |
|-------|-------|---------|
| **Hafta 1** | GSC kur + sitemap gönder · Google Business aç · Cloudflare 522 düzelt · İlk 6 ürün açıklaması | Siz |
| **Hafta 2** | Kod: 5 kategori SEO bloğu (5.1) + ItemList (5.2) + Organization (5.3) + deploy · 6 ürün açıklaması daha | Kod: Claude · İçerik: siz |
| **Hafta 3-4** | Kalan 16 ürün açıklaması · 2 mevcut blog yazısını zenginleştir · İlk 8-10 ürüne galeri görseli · GSC'den yeniden indeksleme | Siz |
| **Hafta 5-6** | 4 hazır blog yazısını yayınla · "İlgili ürünler" bloğu (5.5) · Pazaryeri mağaza başvuruları | Karma |
| **Ay 2** | 4 yeni blog yazısı · Backlink kampanyası (dizinler + 2-3 blog/influencer teması) · İlk 10 Google yorumu · GSC ilk veri analizi | Siz |
| **Ay 3** | GSC'de 11-20. sıradaki kelimelere içerik takviyesi · Portfolyo ayrı URL kararı (5.4) · Backlink devam · Aylık içerik ritmi (2 yazı/ay) | Karma |

## 8. Ölçüm — Neyi, Nerede, Hedef

| Metrik | Nerede | 90 gün hedefi |
|--------|--------|----------------|
| "dış mekan ahşap saksı" sırası | GSC → Performans | İlk 2 sayfa (sonra ilk sayfa, 6. ay) |
| İndekslenen sayfa | GSC → Sayfalar | 47/47 |
| Organik tıklama | GSC → Performans | Aydan aya artış |
| Ürün sayfası benzersizliği | Bu rapor 2.2-2 testi | 28/28 benzersiz |
| Blog yazısı | /blog | ≥8 yazı, ≥800 kelime |
| Google Business yorum | Profil | ≥10 gerçek yorum |
| Backlink (dofollow domain) | Ahrefs/Ubersuggest ücretsiz | ≥10 alan adı |
| CrUX saha verisi | PageSpeed Insights | Veri oluşması (trafik artışı göstergesi) |

## 9. Gerçekçi Beklentiler ve Riskler

- **Zamanlama:** Google yeni içeriği 6-12 haftada değerlendirir; anlamlı sıralama
  hareketi 3-6 ay. "Bir gecede 1. sıra" vaat eden her yol (satın alınmış link,
  yapay yorum, keyword stuffing) ceza riskidir ve kalıcı zarar verir.
- **En büyük risk uygulamama riski:** Bu raporda yeni keşif azdır; asıl bulgu,
  hazır işlerin (ürün metinleri, blog, galeri, GSC) aylardır beklemesidir.
  90 günlük plana sadık kalınırsa teknik üstünlük + içerik derinliği birleşir;<>
  uygulanmazsa teknik altyapı tek başına sıralama getirmez.
- **Sürdürülebilirlik:** 3. aydan sonra ritim: ayda 2 blog yazısı, ayda 2-3
  backlink teması, Google Business'ta haftalık fotoğraf/yorum aktivitesi.
