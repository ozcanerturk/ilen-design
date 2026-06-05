# İlen Design — Müşteri Yorumu Toplama Rehberi

> **Neden kritik?** Şu an 28 üründen sadece 1'inde yorum var. Google'da ürün
> yıldızları (rich snippet) çıkması ve müşteri güveni için **gerçek yorum**
> gerekir. Site yeni açıldığı için bu normal — ama yorum toplamaya bugün
> başlamak, 2-3 ay sonra büyük fark yaratır.

---

## Önce: Sistem Hazır mı? Evet ✅

Teknik altyapınız yorum için tam hazır:
- **Yorum formu** (ürün sayfasında "Yorum Yaz"): puan + ad + e-posta + telefon
  son 4 hane + yorum, KVKK onayı, reCAPTCHA, spam filtresi.
- **Kalite doğrulaması (yeni eklendi):** "sdafsdfsdf", "aaaa", "asdf@asdf.com"
  gibi anlamsız/sahte girdiler artık hem tarayıcıda hem sunucuda engelleniyor →
  sadece gerçek, anlamlı yorumlar geçer.
- **Admin onayı:** Her yorum size düşer, onaylarsanız yayınlanır.
- **Otomatik schema:** Onaylı yorumlardan AggregateRating (yıldız) üretilir;
  sahte rating yok → Google cezasından korunmuşsunuz.

**Eksik olan tek şey: yorum sayısı.** Bu rehber onu çözer.

---

## Stratejisi: Yorumu Müşterinin Ayağına Götürün

Müşteri kendi başına siteye gelip yorum yazmaz. Yorumu **kolaylaştırmanız** ve
**istemeniz** gerekir. En etkili yollar:

### 1. Teslimat Sonrası WhatsApp Mesajı (EN ETKİLİ)

Ürün teslim edildikten 3-5 gün sonra (müşteri ürünü kullanmaya başlayınca):

> *"Merhaba [İsim], İlen Design'ı tercih ettiğiniz için teşekkürler! 🌿
> Ahşap saksınızdan memnun kaldıysanız, deneyiminizi birkaç cümleyle
> paylaşır mısınız? Hem bize çok yardımcı olur hem diğer müşterilerimize
> yol gösterir. Yorum bırakmak için: [ÜRÜN LİNKİ]"*

**İpucu:** Linke doğrudan o müşterinin aldığı ürünün sayfasını koyun
(örn. `https://www.ilendesign.com/urun/ahsap-dis-mekan-saksi-antrasit-50x30x100`).
Müşteri tek tıkla doğru sayfaya gider, "Yorum Yaz" der.

### 2. Sipariş Teslim Kartı / QR Kod

Ürünle birlikte küçük bir teşekkür kartı gönderin:
> *"Memnun kaldınız mı? Görüşünüzü paylaşın → [QR KOD]"*

QR kodu o ürünün sayfasına yönlendirin. Fiziksel kart, dijital mesajdan daha
çok dönüşür çünkü ürün ellerindeyken hatırlatır.

### 3. Mevcut Memnun Müşterilerden Geçmişe Dönük İsteme

Daha önce sattığınız ve memnun kaldığını bildiğiniz müşterilere ulaşın:
> *"Geçen ay aldığınız ahşap saksıdan memnun kaldıysanız, kısa bir yorum
> bırakmanız bizim için çok değerli olur 🙏 [LİNK]"*

### 4. Yüz Yüze / Telefonla Alınan Görüşleri Yönlendirme

Şu an yaptığınız gibi (müşteri yüz yüze söylüyor, siz panele giriyorsunuz)
yerine, **müşteriye linki verip kendisinin yazmasını** sağlayın. Neden?
- Müşterinin kendi yazdığı yorum **daha özgün ve inandırıcı** görünür
- E-posta/telefon doğrulaması gerçek olur (kalite kontrolünden geçer)
- Sizin için iş yükü azalır

> **Not:** Müşteri yazamıyorsa (yaşlı, teknik bilmiyor) eski yöntemle siz
> girebilirsiniz — sözler gerçek olduğu sürece sorun yok. Ama mümkünse
> müşterinin kendisi yazsın.

---

## Yorum İsterken Altın Kurallar

1. **Zamanlama:** Teslimattan 3-7 gün sonra (kullanmaya başlayınca, heyecan tazeyken).
2. **Kolaylaştır:** Doğrudan ürün linki ver, "siteye gir, ürünü bul" deme.
3. **Kısa iste:** "Birkaç cümle" de; uzun yorum isteme, gözünü korkutma.
4. **Puan verdirme baskısı yapma:** Dürüst yorum iste; sahte 5 yıldız uzun
   vadede zarar verir.
5. **Teşekkür et:** Yorum bırakana küçük bir teşekkür mesajı/indirim hatırlatması.

---

## Hedef ve Zaman Çizelgesi

| Süre | Hedef |
|------|-------|
| İlk 1 ay | Her teslimatta yorum iste → 5-10 yorum |
| 2-3 ay | 15-25 yorum, en az 8-10 farklı üründe |
| Sürekli | Her satışta yorum iste — rutin haline getir |

> **Önemli:** Google'ın ürün yıldızlarını göstermesi için genelde her üründe
> en az birkaç yorum + yorum metni gerekir. Yorumlar biriktiğinde (örn. 10+
> ürün yorumu), schema'ya **bireysel yorum metinlerini** de eklemek (Review
> node) çok değerli olur — o aşamada koddan eklenebilir (şu an erken).

---

## Yorumlar Geldikçe Ne Olur? (Otomatik)

1. Müşteri yorum yazar → kalite kontrolünden geçer → size onaya düşer
2. Onaylarsınız → "Canlıya Yayınla"
3. Sistem otomatik AggregateRating (yıldız) üretir
4. Yeterli yorum birikince Google ürün sonuçlarında yıldız göstermeye başlar
5. Yıldızlı sonuçlar **tıklama oranını ciddi artırır** (rakiplerden öne çıkarsınız)

---

## Sonraki Teknik Adım (yorumlar birikince)

Yorum sayısı arttığında (öneri: 10+ üründe yorum), şu kod işi yapılmalı:
- **Review node'unu schema'ya ekleme:** Bireysel yorum metinlerini (yazan +
  puan + yorum) snapshot + Product schema'ya eklemek. Google'ın yıldız gösterme
  şansını maksimuma çıkarır. Şu an 1 yorum varken erken; yorumlar gelince
  istendiğinde yapılır.
