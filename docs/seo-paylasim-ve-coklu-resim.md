# Paylaşım Önizlemesi & Aramada Çoklu Resim — Rehber

> İki sık sorulan konu: (1) ürün paylaşınca resim çıkmaması, (2) Google
> aramasında JYSK gibi birden fazla resim görünmesi.

---

## 1. Paylaş'ta Resim Çıkması (WhatsApp / Facebook / iMessage)

### Durum: Büyük ölçüde DOĞRU çalışıyor

Ürün sayfalarınızın paylaşım (Open Graph) etiketleri doğru kurulu:
- `og:image` → gerçek ürün görseli ✅
- `og:title`, `og:description` ✅
- `twitter:card = summary_large_image` ✅
- `og:image:type` ✅ (yeni eklendi — kazıyıcılar resmi daha güvenilir gösterir)

### "Telefonun Paylaş menüsünde resim yok" — bu NORMAL

Üründeki **Paylaş** butonu telefonun yerel paylaşım menüsünü açar
(`navigator.share`). Bu menü genelde sadece **başlık + link** paylaşır;
kendi önizleme kartında resim göstermez. Bu beklenen davranıştır. Önemli olan:
linki alan kişi WhatsApp/Facebook'ta açınca resim **çıkar** (og:image sayesinde).

### Paylaşımı test etme

Gerçek önizlemeyi şu araçlarla test edin (deploy SONRASI):
- **Facebook:** https://developers.facebook.com/tools/debug/ → ürün URL'sini girin
  → "Scrape Again" (eski önbelleği temizler)
- **WhatsApp:** Bir sohbete ürün linkini yapıştırın, önizleme kartını bekleyin
- **Twitter/X:** https://cards-dev.twitter.com/validator

> İlk paylaşımda resim çıkmazsa, platform henüz sayfayı "kazımamış" olabilir.
> Facebook Debugger'da "Scrape Again" bunu zorlar.

### Hâlâ çıkmıyorsa olası sebepler
1. **Önbellek:** Platform eski (resimsiz) sürümü önbelleğe almış → Debugger'da yenile
2. **WebP uyumu:** Görseller WebP. Facebook/WhatsApp destekler ama bazı eski
   istemciler (özellikle iMessage) WebP'yi OG'de göstermeyebilir. Sorun yaygınsa
   OG için JPG türevi üretmek gerekebilir (kod değişikliği — istenirse yapılır).

---

## 2. Aramada Çoklu Resim (JYSK gibi 3 görsel)

### Durum: Altyapı HAZIR, eksik olan İÇERİK

Google'ın arama sonucunda birden fazla küçük görsel göstermesi **otomatik**
bir karardır — doğrudan kodla zorlanamaz. AMA Google bunu ancak sayfada/schema'da
**birden fazla kaliteli görsel** olduğunda yapar. Sizin durumunuz:

| Sinyal | Durum |
|--------|-------|
| Product schema `image` dizisi (çoklu destekler) | ✅ Hazır |
| Görsel sitemap (`image:image`) | ✅ Hazır |
| Admin'de galeri görseli ekleme alanı | ✅ Var |
| **Ürünlerde galeri görseli** | ❌ **YOK (hepsi tek görsel)** |

**Sorun bu:** Şu an her ürünün **tek** görseli var (`gallery: 0`). JYSK'in
ürünlerinin **3-5 görseli** olduğu için Google çoklu gösterebiliyor. Siz tek
görsel verdiğiniz sürece Google çoklu gösteremez — gösterecek başka görsel yok.

### Çözüm: Her ürüne galeri görseli ekleyin (admin'den)

1. Admin → Ürün Yönetimi → bir ürünü düzenle → **Görsel** sekmesi
2. Ana görselin yanına **2-4 galeri görseli** ekleyin:
   - Farklı açılardan çekim (önden, yandan, yakın detay)
   - Kullanım/ortam fotoğrafı (bahçede, balkonda, kafe önünde)
   - Farklı renk varyantları
3. Kaydet → **Canlıya Yayınla**

Galeri eklenince:
- Product schema `image` dizisi otomatik 3-5 görselli olur
- Sitemap'e tüm görseller eklenir
- Google'ın çoklu görsel gösterme **olasılığı** artar

> **Garanti değil ama olasılığı maksimize eder.** Google'ın çoklu görsel
> göstermesi; görsel kalitesi, sayfa otoritesi ve sorgu tipine de bağlıdır.
> Ama galeri olmadan **hiç** mümkün değil — ilk adım bu.

### Görsel kalite ipuçları (çoklu görsel için)
- Net, iyi ışıklı, ürünü dolduran kareler
- Tutarlı en-boy oranı (kare ya da hep dikey)
- Her görselin admin'de **alt metni** dolu olsun (zaten seoImageAlt var)

---

## Özet Kontrol Listesi

**Kod ile yapıldı:**
- [x] `og:image:type` eklendi (paylaşım önizlemesi güçlendirildi)

**Sizin yapacaklarınız (admin'den):**
- [ ] Her ürüne 2-4 galeri görseli ekle → "Canlıya Yayınla"
- [ ] Deploy sonrası Facebook Debugger ile paylaşım önizlemesini test et
- [ ] (Opsiyonel) Galeriler eklendikten sonra GSC'de ürün URL'lerini yeniden taratıp
      Google'ın görselleri keşfetmesini hızlandır
