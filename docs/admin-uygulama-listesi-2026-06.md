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

## ✅ SIRA 2 — Kategori Alanları: SEO Başlığı + SEO Açıklaması + Soru-Cevap

**Nerede:** Admin → Kategoriler → her kategorinin SEO alanları.

**Önce mimariyi anlayın (hangi alan nereyi besler):**
- **SEO Başlığı (seoTitle)** → sekme/arama sonucu başlığı. Sonuna `- İlen Design`
  YAZMAYIN; site şablonu otomatik ekler.
- **SEO Açıklaması (description)** → arama sonucu snippet'i (meta description).
  Kod artık 155 karakterde kesiyor; aşağıdaki metinler tam ölçüsünde.
- **Soru-Cevap (SSS/seoFaqs)** → sayfada görünür akordiyon + Google FAQ şeması.
  ⚠️ **Bu SSS'ler zaten KODDA yayında** (her kategori için 4'er soru). Admin'e
  SSS girerseniz koddakini EZERSİNİZ — bu yüzden ya hiç girmeyin (önerilen),
  ya da aşağıdaki metinleri BİREBİR girin (panelden yönetmek isterseniz).
  Farklı/eksik metin girmek bugünkü zengin içeriği fakirleştirir.

**Düzeltme gerekçeleri:** (a) "Ahşap Saksı" kategorisi Dış Mekan'la birebir aynı
açıklamayı kullanıyordu (kanibalizasyon); (b) 70'likte "60 cm" yazıyordu (hata);
(c) eski metinler 209-210 karakterdi, Google ~155'te keser.

---

### 2.1 Dış Mekan Ahşap Saksı (`dis-mekan-ahsap-saksi`)

**SEO Başlığı:**
```
Dış Mekan Ahşap Saksı Modelleri ve Fiyatları
```
**SEO Açıklaması:**
```
El işçiliği dış mekan ahşap saksı modelleri: 35-70 cm boy, 7 renk, özel ölçü üretim. Yağmura dayanıklı, montajlı teslim. Güncel fiyatlarla inceleyin.
```
**Soru-Cevap (kodda yayında — girerseniz birebir bunları girin):**

S: Dış mekan ahşap saksı yağmur ve güneşe dayanıklı mı?
C: Evet. Tüm dış mekan ahşap saksılarımız membran kaplama, iki kat boya ve bir kat vernik ile korunur. Bu sayede yağmur, nem, güneş ve böceklenmeye karşı uzun ömürlü dayanıklılık sağlar ve dış mekanda yıllarca kullanılabilir.

S: Hangi ölçüde ahşap saksı seçmeliyim?
C: 35'lik saksılar balkon köşeleri ve dar alanlar için, 50'lik saksılar teras ve kafe önleri için, 60'lık saksılar geniş teras ve işletme girişleri için, 70'lik saksılar ise vitrin ve büyük bahçeler için idealdir. Bitkinizin boyutuna ve yerleştireceğiniz alana göre seçim yapabilirsiniz.

S: Özel renk ve ölçüde ahşap saksı üretiyor musunuz?
C: Evet. Standart renk ve ölçülerin dışında, istediğiniz renk ve özel ölçülerde de üretim yapıyoruz. Özel talepleriniz için WhatsApp destek hattımız üzerinden bizimle iletişime geçebilirsiniz.

S: Ahşap saksılar montajlı mı gönderiliyor?
C: Evet, tüm ahşap saksılarımız montajlı şekilde gönderilir. Ürünü teslim aldığınız anda kullanıma hazırdır; ayrıca bir kurulum gerektirmez.

S: Dış mekan ahşap saksı kaç yıl dayanır?
C: Membran kaplama, iki kat boya ve vernikle korunan saksılarımız, basit bakım alışkanlıklarıyla (ayda bir yüzey silme, yılda bir vernik kontrolü) dış mekanda 10 yıl ve üzeri kullanım ömrüne rahatça ulaşır.

S: Dış mekan ahşap saksı fiyatları ne kadar?
C: Fiyatlar saksının boyuna (35-70 cm) ve seçilen renge göre değişir; her modelin güncel fiyatını ürün sayfasında görebilirsiniz. Özel ölçü üretimlerde fiyat, ölçülerinize göre sipariş öncesinde teklif edilir.

S: Kışın ahşap saksıyı içeri almak gerekir mi?
C: Gerekmez; koruma katmanları kış koşullarına uygundur ve saksılar dört mevsim dışarıda kalabilir. Çok sert geçen kışlarda saksıyı saçak altına veya duvar dibine çekmek ömrünü daha da uzatır.

---

### 2.2 Ahşap Saksı (`ahsap-saksi`) — KANİBALİZASYON FİX

**SEO Başlığı:**
```
Ahşap Saksı Modelleri ve Fiyatları
```
**SEO Açıklaması:**
```
Ahşap saksı ve çiçeklik modelleri üretici fiyatlarıyla: 4 boy, 7 renk, özel ölçü imkânı. El işçiliği, montajlı gönderim; iç ve dış mekanda yıllarca.
```
**Soru-Cevap (kodda yayında):**

S: Ahşap saksı ile ahşap çiçeklik aynı şey mi?
C: Evet; ahşap çiçeklik, ahşap saksı ürün ailesinin yaygın bir diğer adıdır. Sitemizdeki tüm ahşap saksı modelleri çiçek, bitki ve küçük ağaççıklar için çiçeklik olarak kullanılabilir.

S: Ahşap saksı fiyatları neye göre değişiyor?
C: Fiyatı belirleyen başlıca etkenler saksının boyu (35-70 cm), seçilen renk ve özel ölçü talebidir. Standart modellerin güncel fiyatları ürün sayfalarında yer alır; özel ölçü üretimlerde fiyat, ölçüye göre teklif edilir.

S: Ahşap saksılar iç mekanda kullanılabilir mi?
C: Evet. Saksılarımız dış mekan koşullarına dayanacak şekilde korunduğu için iç mekanda da gönül rahatlığıyla kullanılır; salon, ofis, mağaza ve kafe içlerinde doğal bir dekor öğesi oluşturur.

S: Siparişim ne zaman kargoya verilir?
C: Siparişler montajlı şekilde hazırlanır ve genellikle 1-3 iş günü içinde kargoya teslim edilir. Teslimatta ürün kullanıma hazırdır; kurulum gerektirmez.

S: Ahşap saksı bitki sağlığı için uygun mu?
C: Evet; ahşap doğal bir ısı yalıtkanıdır. Plastik saksılar yaz güneşinde ısınıp kökleri zorlarken, ahşap saksı toprağı serin tutar ve bitkiler toprakla uyumlu bu doğal malzemede genellikle daha sağlıklı gelişir.

S: Ahşap saksı siparişi nasıl veriliyor?
C: Beğendiğiniz modeli sitedeki sepete ekleyerek sipariş talebinizi oluşturursunuz; teslimat, ödeme ve varsa özel ölçü detayları WhatsApp üzerinden hızlıca netleştirilir. Sorularınız için ürün sayfasındaki iletişim seçeneklerini kullanabilirsiniz.

S: Ahşap saksının bakımı zor mu?
C: Hayır; ayda bir nemli bezle silmek çoğu zaman yeterlidir. Yılda bir kez yüzeyi gözden geçirip gerekirse ince bir kat vernik tazelemek, saksının ilk günkü görünümünü yıllarca korur.

---

### 2.3 35'lik Ahşap Saksı (`35-lik-ahsap-saksi`)

**SEO Başlığı:**
```
35'lik Ahşap Saksı Modelleri ve Fiyatları
```
**SEO Açıklaması:**
```
35'lik ahşap saksı modelleri: 35x30x100 ölçü, pervazlı seçenekler, 7 renk. Balkon ve pencere önünün ideal boyu — montajlı teslim, özel ölçü imkânı.
```
**Soru-Cevap (kodda yayında):**

S: Pervazlı ahşap saksı ne demek?
C: Pervazlı modellerde saksı gövdesi, yüzeye uygulanan çerçeve (pervaz) çıtalarıyla detaylandırılır. Düz gövdeye göre daha klasik ve işlenmiş bir görünüm sunar; 35'lik seride pervazlı seçenekler mevcuttur.

S: 35'lik saksıya hangi bitkiler ekilebilir?
C: Mevsimlik çiçekler, sardunya, petunya gibi balkon bitkileri, aromatik bitkiler (biberiye, lavanta, nane) ve bodur süs bitkileri 35'lik boy için idealdir. Daha boylu çalı ve ağaççıklar için 50-70 cm modellere geçmenizi öneririz.

S: Balkonda yağmura ve güneşe dayanır mı?
C: Evet. Membran kaplama, iki kat boya ve vernik koruması sayesinde açık balkonlarda yağmur, nem ve güneşe karşı uzun ömürlüdür; ilk günkü görünümünü yıllarca korur.

S: Birden fazla saksı yan yana kullanılabilir mi?
C: Elbette. 100 cm uzunluğundaki saksılar yan yana dizilerek balkon veya teras kenarı boyunca kesintisiz bir yeşil şerit oluşturur; köşe dönüşlerinde de dik açıyla yerleştirilebilir.

S: 35'lik ahşap saksının ölçüleri nedir?
C: 35'lik saksının yüksekliği 35 cm, taban ölçüsü 30x100 cm'dir. Bu form, dar alanlarda geçişi kapatmadan 1 metrelik kesintisiz bir dikim şeridi sunar.

S: 35'lik mi 50'lik mi almalıyım?
C: Pencere önü, dar balkon ve alçak korkuluklu alanlarda 35'lik; teras, kafe önü ve daha boylu bitkiler için 50'lik daha doğru seçimdir. Kararsızsanız alanın fotoğrafıyla WhatsApp üzerinden danışabilirsiniz.

S: 35'lik saksıya yaklaşık kaç bitki ekilir?
C: 100 cm uzunluğundaki dikim alanına, türe göre değişmekle birlikte yaklaşık 5-6 mevsimlik fide (15-20 cm arayla) rahatça yerleşir. Aromatik bitkilerde 3-4 kök daha ferah bir gelişim sağlar.

---

### 2.4 50'lik Ahşap Saksı (`50-lik-ahsap-saksi`)

**SEO Başlığı:**
```
50'lik Ahşap Saksı Modelleri ve Fiyatları
```
**SEO Açıklaması:**
```
50'lik ahşap saksı modelleri: kafe önü ve terasların ideal 50 cm boyu. 7 renk, özel ölçü, 1-3 günde montajlı kargo. Güncel fiyatları sayfada görün.
```
**Soru-Cevap (kodda yayında):**

S: Kafe ve restoran önü için 50'lik boy uygun mu?
C: Evet; 50 cm yükseklik, oturan müşterinin görüşünü kapatmadan alan sınırı oluşturduğu için kafe ve restoran önlerinde en çok tercih edilen boydur. Yan yana dizilerek doğal bir ayırıcı şerit yapılabilir.

S: Bitkiyi doğrudan saksıya mı ekmeliyim?
C: İki yöntem de kullanılabilir: bitkinizi plastik iç kabıyla yerleştirebilir ya da doğrudan toprak doldurarak ekim yapabilirsiniz. Gövde membran kaplamayla neme karşı korunduğu için her iki kullanımda da uzun ömürlüdür.

S: 50'lik saksıya hangi bitkiler uygun?
C: Lavanta, şimşir, taflan gibi orta boy çalılar, süs otları ve yoğun mevsimlik çiçek kombinasyonları 50'lik boyda çok iyi sonuç verir.

S: Özel renk veya ölçü sipariş edebilir miyim?
C: Evet. Standart yedi rengin dışında istediğiniz renkte ve mekânınıza özel ölçüde üretim yapıyoruz; WhatsApp hattımızdan ölçülerinizi iletmeniz yeterli.

S: 50'lik ahşap saksının ölçüleri nedir?
C: 50'lik saksının yüksekliği 50 cm, taban ölçüsü 30x100 cm'dir. Bu denge; göz hizasını kapatmadan belirgin bir yeşil hacim isteyen teras ve işletme önleri için idealdir.

S: İşletme önü için kaç saksı gerekir?
C: Her saksı 100 cm uzunluğundadır; kaplamak istediğiniz cephe uzunluğunu metre cinsinden ölçmeniz yeterli. Örneğin 4 metrelik bir oturma alanı sınırı için 4 saksı kesintisiz bir şerit oluşturur; aralıklı dizilimde daha az adetle de etki sağlanır.

S: Sulama suyu ahşaba zarar verir mi?
C: Hayır; gövde içten membran kaplamayla korunduğu için düzenli sulamada zarar görmez. Toprağı taşırmadan, bitkinin ihtiyacı kadar sulamak hem bitki hem saksı için en doğrusudur.

---

### 2.5 60'lık Ahşap Saksı (`60-lik-ahsap-saksi`)

**SEO Başlığı:**
```
60'lık Ahşap Saksı Modelleri ve Fiyatları
```
**SEO Açıklaması:**
```
60'lık ahşap saksı modelleri: işletme girişi ve vitrinlerin 60 cm boyu. Kurumsal özel renk, toplu sipariş, montajlı teslim — modelleri inceleyin.
```
**Soru-Cevap (kodda yayında):**

S: İşletme girişi için 60'lık mı 70'lik mi seçmeliyim?
C: Giriş kapısının ve cephenin yüksekliğine göre karar verebilirsiniz: standart vitrin ve girişlerde 60'lık dengeli bir vurgu sağlar; yüksek tavanlı, geniş cephelerde 70'lik daha güçlü durur. Kararsızsanız WhatsApp üzerinden cephe fotoğrafınızla bize danışabilirsiniz.

S: 60'lık saksının bakımı nasıl yapılır?
C: Düzenli bakım gerektirmez; yüzeyi nemli bir bezle silmeniz yeterlidir. Yıllar içinde yoğun güneş alan yüzeylerde istenirse vernik tazelemesi yapılarak ilk günkü görünüm korunabilir.

S: Hangi bitkiler için uygundur?
C: Boylu çalılar, taflan ve şimşir toplar, süs otları ve küçük ağaççıklar 60'lık boyda sağlıklı gelişir; alt kısma mevsimlik çiçek eklenerek katmanlı bir görünüm de oluşturulabilir.

S: Montaj veya kurulum gerekir mi?
C: Hayır. Tüm saksılarımız atölyemizde monte edilmiş halde paketlenir ve kullanıma hazır teslim edilir.

S: 60'lık saksı ne kadar yer kaplar?
C: Taban ölçüsü 30x100 cm'dir; yani duvar dibine yerleştirildiğinde geçişten yalnızca 30 cm alır. 60 cm yüksekliğiyle vitrin camını kapatmadan cepheye belirgin bir yeşil hacim katar.

S: Toplu sipariş verebilir miyim?
C: Evet; işletmeler, siteler ve peyzaj projeleri için adetli üretim yapıyoruz. Adet, renk ve teslim takvimini WhatsApp üzerinden netleştirip sipariş öncesinde toplu fiyat teklifi sunuyoruz.

S: Kurumsal renkte üretim mümkün mü?
C: Evet. Standart yedi rengin dışında, işletmenizin kurumsal kimliğine uygun özel renk tonunda üretim yapıyoruz; böylece saksılar tabela ve cephe tasarımınızla bütünleşir.

---

### 2.6 70'lik Ahşap Saksı (`70-lik-ahsap-saksi`) — "60 cm" HATASI FİX

**SEO Başlığı:**
```
70'lik Ahşap Saksı Modelleri ve Fiyatları
```
**SEO Açıklaması:**
```
70'lik ahşap saksı: serinin en yüksek boyu. Bodur ağaç, vitrin ve paravan için 70 cm derinlik; 7 renk, özel ölçü, montajlı teslim. Hemen inceleyin.
```
**Soru-Cevap (kodda yayında):**

S: 70'lik saksıya bodur ağaç dikilebilir mi?
C: Evet; 70 cm yükseklik, bodur çam, zeytin, limon gibi saksıda yetişen ağaç türleri ve boylu çalılar için yeterli toprak derinliği sağlar. Bitkinin kök ihtiyacına göre seçim yapmanızı öneririz.

S: Rüzgârda devrilme riski var mı?
C: Saksının 30x100 cm geniş tabanı ve dolduğunda oluşan toprak ağırlığı, rüzgârlı teras ve açık alanlarda dengeli durmasını sağlar. Çok rüzgâr alan noktalarda saksıları yan yana dizmek stabiliteyi daha da artırır.

S: Mekan ayırıcı (paravan) olarak kullanılabilir mi?
C: Evet; 70'lik saksılar boylu bitkilerle birlikte kafe, restoran ve teraslarda doğal bir paravan oluşturur. 100 cm uzunluğundaki modüller yan yana eklenerek istenen uzunlukta yeşil bir sınır kurulabilir.

S: Teslimat nasıl yapılıyor?
C: Siparişiniz montajlı olarak paketlenir ve 1-3 iş günü içinde kargoya verilir; teslim aldığınızda ek kurulum gerektirmeden bitkilendirmeye hazırdır.

S: 70'lik saksıda hangi meyve ağaçları yetişir?
C: Bodur limon, bodur portakal ve zeytin gibi saksı kültürüne uygun türler 70 cm toprak derinliğinde sağlıklı gelişir. Meyve ağaçlarında delikli iç kap veya dipte drenaj katmanı kullanmanızı öneririz.

S: 70'lik saksı balkon için çok mu büyük?
C: Geniş teras ve büyük balkonlarda rahatça kullanılır; derinliği 1,5 metrenin altındaki balkonlar içinse 35'lik veya 50'lik boylar daha dengeli durur. Alanınızın ölçüsünü paylaşırsanız doğru boyu birlikte seçebiliriz.

S: Saksı toprak veya bitki ile birlikte mi geliyor?
C: Hayır; ürün, montajlı ahşap saksı gövdesi olarak teslim edilir — toprak ve bitki dahil değildir. Bu sayede kargo güvenli olur ve bitki seçimini mekânınıza göre siz yaparsınız.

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
