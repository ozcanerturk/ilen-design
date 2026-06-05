# İlen Design — Ürün Görsel ve Açıklama Uygulama Rehberi

> **İki büyük fırsat, tek sayfa:**
> 1. **Galeri görselleri** → aramada çoklu resim + zengin ürün sayfası
> 2. **Benzersiz açıklamalar** → duplicate content sorununu çözme
>
> Her ikisi de admin panelinden uygulanır; kod tarafı hazır.

---

## BÖLÜM 1: Galeri Görselleri (Çoklu Resim İçin)

### Durum: 0/28 ürünün galerisi var

Şu an her ürünün **tek** görseli var. Bu yüzden:
- Google aramada **çoklu resim gösteremiyor** (JYSK gibi 3 görsel için birden
  fazla görsel gerekir).
- Ürün sayfaları görsel açısından "zayıf" kalıyor.

### Kod hazır — sadece görsel eklemeniz yeterli

Galeri eklediğiniz anda:
- Product schema `image` dizisi otomatik çoklu görselli olur
- Görsel sitemap'e tüm görseller eklenir
- Çoklu resim gösterme olasılığı artar

### Adım adım

1. Admin → Ürün Yönetimi → bir ürünü düzenle → **Görsel** sekmesi
2. Ana görselin yanına **2-4 galeri görseli** ekleyin
3. Kaydet → **Canlıya Yayınla**

### Her ürün için ideal galeri seti (2-4 görsel)

| Görsel | İçerik | Amaç |
|--------|--------|------|
| 1 (ana) | Ürün, beyaz/sade zeminde, önden | Net ürün gösterimi |
| 2 | Yan/açılı çekim | Derinlik ve form |
| 3 | **Ortam fotoğrafı** (bahçe, balkon, kafe önü) | Kullanım bağlamı — en değerli |
| 4 | Yakın detay (ahşap dokusu, birleşim) | Kalite vurgusu |

### Görsel kalite kuralları

- **Çözünürlük:** En az 1000x1000 px (admin zaten varyant üretir).
- **Işık:** Doğal, net, gölgesiz.
- **En-boy oranı:** Tutarlı tutun (hep kare veya hep dikey) — galeri düzgün görünür.
- **Arka plan:** Ana görselde sade; ortam görselinde gerçek mekân.
- **Alt metni:** Her görsel için admin'de SEO görsel alt metni dolu olsun.

### Öncelik sırası (hepsini birden yapmak zorsa)

1. Önce **en çok satan / en çok aranan** ürünlere galeri ekleyin.
2. Sonra her renk grubundan birer temsilci ürüne.
3. Kalan ürünlere zamanla yayın.

> **Hedef:** En az ilk 8-10 ürüne 3'er görsel. Bu, çoklu resim için kritik kütleyi oluşturur.

---

## BÖLÜM 2: Benzersiz Ürün Açıklamaları (Duplicate Content)

### Durum: 28 ürün de BİREBİR aynı açıklamayı kullanıyor

Google bunu "thin/duplicate content" görüp her ürün sayfasını zayıflatıyor.

### Çözüm hazır: `docs/seo-urun-icerikleri.md`

O dosyada her ürün için benzersiz (ölçü + renge göre ayrışan) metinler hazır.
Admin → Ürün → her ürün için şu alanları doldurun:

- **Açıklama** (description)
- **SEO sekmesi → SEO Başlığı** (seoTitle)
- **SEO sekmesi → SEO Açıklaması** (seoDescription)
- **SEO sekmesi → Görsel Alt Metni** (seoImageAlt)
- **SEO sekmesi → Odak Kelimeler** (seoKeywords — editör notu, Google'a gitmez)

### Uygulama checklist'i (28 ürün)

Günde 5-6 ürün yaparsanız bir haftada biter. Her ürün için:

- [ ] Açıklamayı `seo-urun-icerikleri.md`'den yapıştır
- [ ] SEO sekmesinde başlık + açıklama + alt metni gir
- [ ] (Bonus) 2-4 galeri görseli ekle
- [ ] Kaydet

Hepsi bitince **tek seferde** "Canlıya Yayınla".

---

## BÖLÜM 3: İki İşi Birleştirin (En Verimli Yol)

Her ürünü açarken **hem açıklamayı hem galeriyi** aynı anda yapın — ürünü iki
kez açmaktan kurtulursunuz:

1. Ürünü aç
2. **Temel sekmesi:** Açıklamayı yapıştır
3. **Görsel sekmesi:** 2-4 galeri görseli ekle
4. **SEO sekmesi:** Başlık + açıklama + alt metni gir
5. Kaydet → sonraki ürün
6. Tüm ürünler bitince "Canlıya Yayınla"

> **Sonuç:** Bir haftalık düzenli çalışmayla hem duplicate content sorunu çözülür
> hem çoklu resim altyapısı dolar hem de her ürün sayfası "zengin içerik" haline
> gelir. Bu, teknik altyapınızın hak ettiği içeriği sağlar.

---

## Doğrulama (deploy + yayın sonrası)

- **Çoklu resim:** [Google Rich Results Test](https://search.google.com/test/rich-results)
  → bir ürün URL'si → Product şemasında `image` dizisinin çoklu olduğunu görün.
- **Açıklama:** İki farklı ürün sayfasının meta description'larının farklı
  olduğunu kontrol edin.
- Google'ın yeni görselleri/içeriği keşfetmesi birkaç gün–hafta sürer.
