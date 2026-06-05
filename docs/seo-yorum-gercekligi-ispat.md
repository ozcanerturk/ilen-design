# Ürün Yorumlarının Gerçekliğini Google'a İspatlama Rehberi

> **Amaç:** İlen Design ürün detay sayfalarındaki yorumların **tamamen gerçek**
> olduğunu, **uydurulmadığını** ve **yorum metni/puanı sonradan tahrif
> edilmediğini** hem Google'a (algoritmik + manuel inceleme) hem de bir denetçiye
> kanıtlanabilir biçimde göstermek. Bu doküman iddiaları **koddaki gerçek
> mekanizmalara** dayandırır; her bölümde ilgili dosya/kural referansı verilir.

İlişkili dokümanlar: [seo-yorum-toplama-rehberi.md](./seo-yorum-toplama-rehberi.md),
[seo-strateji.md](./seo-strateji.md), [security_spec.md](./security_spec.md).

---

## 0. Yönetici Özeti (tek paragraf)

Yorumlar yalnızca iki gerçek kaynaktan girer: (a) gerçek müşterilerin WhatsApp/
e‑posta/yüz yüze paylaştığı, admin tarafından kaynağı belirtilerek elle kaydedilen
yorumlar; (b) site formundan reCAPTCHA + spam/anomali filtresi + IP/e‑posta hash
geçmişi ile gelen, **varsayılan olarak yayınlanmamış** yorumlar. Her ikisi de
Firestore'da denetlenebilir alanlarla (`createdAt`, `source`, `submissionMetadata`,
`ipHash`, `emailHash`, `recaptchaScore`) saklanır. Google'a giden Schema.org
`Review` / `AggregateRating` düğümleri **yalnızca `isPublished === true` onaylı
gerçek yorumlardan**, hiçbir sayı uydurulmadan türetilir. Rating yoksa şemaya
yıldız **hiç yazılmaz** — yani "sahte yıldız" üretme yolu kodda mevcut değildir.

---

## 1. Google Yorum Politikasının Kısa Çerçevesi

Google, ürün rich snippet'lerinde (yıldızlı sonuçlar) şu ilkeleri arar:

1. **Gerçeklik:** Yorumlar gerçek kullanıcılardan gelmeli; site sahibi kendi
   yorumunu yazıp yıldız üretmemeli.
2. **Self-serving review yasağı:** İşletme, kendisi/rakipleri için sahte yorum
   ekleyemez.
3. **Şema ↔ sayfa tutarlılığı:** Structured data'daki yıldız ve yorumlar, sayfada
   kullanıcıya **görünür** olan yorumlarla birebir aynı olmalı.
4. **Manipülasyon yok:** Toplu/üretilmiş, tarihsiz, kaynağı belirsiz rating
   yasak. Tespit edilirse **manuel işlem (penalty)** uygulanır.

Bu doküman, yukarıdaki dört maddenin her birinin **bizim mimaride yapısal olarak
nasıl garanti altına alındığını** gösterir.

---

## 2. Tek Gerçeklik Kaynağı: `productReviews` Koleksiyonu

Tüm yorumlar Firestore'daki `productReviews` koleksiyonunda tek tek doküman
olarak tutulur. Site genelinde gösterilen ve şemaya giren her şey bu koleksiyondan
türetilir — paralel/uydurma bir "yıldız sayısı" deposu **yoktur**.

Bir yorum dokümanının denetlenebilir alanları
([reviewQueries.ts](../src/services/reviewQueries.ts) — `ProductReview`):

| Alan | Anlamı | Gerçeklik kanıtı olarak rolü |
|---|---|---|
| `authorName`, `comment`, `rating`, `title` | Yorumun kendisi | Görünür içerik = şemaya giren içerik |
| `source` | `whatsapp` / `email` / `instagram` / `in-person` / `site-form` / `other` | Yorumun **nereden** geldiğini kayıt altına alır |
| `createdAt` | Dokümanın sisteme **yazıldığı** ISO zaman damgası | Tahrifat denetimi + `datePublished` |
| `receivedAt` | Yorumun/siparişin **alındığı** tarih (admin girer) | Sipariş–yorum eşlemesi |
| `isPublished` | Yayın durumu (varsayılan site formunda `false`) | Yalnızca onaylı olan dışarı çıkar |
| `verified` | Sipariş/iletişim doğrulandı mı | "Doğrulanmış" rozeti + güven |
| `submissionMetadata` | `authorEmail`, `phoneSuffix`, `orderApproxDate`, `ipHash`, `emailHash`, `userAgent`, `recaptchaScore`, `anomalyFlags`, `submittedAt` | **Spam/sahtecilik denetim izi** |

> **İddia:** "Yorumları biz uydurmuyoruz." → **Kanıt:** Her yorumda `source`
> ve (site formundan gelenlerde) `ipHash`/`emailHash`/`recaptchaScore`/`userAgent`
> bulunur. Bu alanlar bir denetçiye yorumun gerçek bir kullanıcı eyleminden
> doğduğunu, masa başında toplu üretilmediğini gösterir.

---

## 3. Yorumlar Sisteme Nasıl Girer? (İki Meşru Yol)

### 3.1. Admin tarafından elle kayıt (offline gerçek müşteri geri bildirimi)

Gerçek müşteriler ürünleri **WhatsApp, e‑posta, Instagram veya yüz yüze** övüyor.
Admin bu geri bildirimi panelde kaydederken **kaynağı (`source`) ve alındığı
tarihi (`receivedAt`) zorunlu olarak** işaretler
([AdminProductReviews.tsx](../src/components/admin/AdminProductReviews.tsx)).
Kayıt anında `createdAt` otomatik damgalanır.

- Kaynak seçimi (WhatsApp/e‑posta/…) sayesinde her yorumun **gerçek dünya
  kökeni** kayıtlıdır.
- "Alındığı Tarih" alanı, yorumu somut bir siparişe/iletişime bağlar.
- `verified` işareti yalnızca sipariş/iletişim teyit edildiğinde set edilir.

### 3.2. Site formu (otomatik anti-fraud hattı)

Ürün sayfasındaki "Yorum Yaz" formu, doğrudan veritabanına **yazamaz**;
[/api/reviews](../src/app/api/reviews/route.ts) sunucu rotasından geçer ve şu
katmanları sırayla uygular:

1. **reCAPTCHA doğrulaması** (`RECAPTCHA_VERIFY_URL`) — bot/otomasyon elenir,
   `recaptchaScore` saklanır.
2. **IP & e‑posta hash'i** (`ipHash`, `emailHash`) — kişisel veri saklanmadan,
   tek yönlü hash ile aynı kişinin tekrarları izlenir.
3. **Hız sınırı (rate limit)** — aynı `ipHash` + ürün için sık gönderim engellenir.
4. **Spam/anomali filtresi** — şüpheli gönderim **`deletedReviews`** koleksiyonuna
   `rejectedBy: 'auto-filter'`, `reason`, `recaptchaScore` ile loglanıp **403**
   ile reddedilir (sessizce silinmez; iz bırakır).
5. Geçen gönderim `productReviews`'a **`isPublished: false`, `verified: false`,
   `source: 'site-form'`** ve tam `submissionMetadata` ile yazılır.

> **İddia:** "Sahte yorum giremez." → **Kanıt:** Site formundan gelen hiçbir
> yorum **otomatik yayınlanmaz** (`isPublished: false`). Reddedilenler bile
> `deletedReviews`'ta denetim izi olarak durur. Bot/spam reCAPTCHA + anomali
> filtresinde elenir.

---

## 4. Veritabanı Seviyesinde Değişmezlik Güvenceleri (Firestore Rules)

Güven, "söz veriyoruz" değil **uygulanan kurallarla** sağlanır.
[firestore.rules](../firestore.rules) — `match /productReviews/{reviewId}`:

- **Okuma:** Public yalnızca `isPublished == true` olanları görebilir; bekleyen
  yorumlar yalnızca admin'e açıktır.
- **Yazma (create/update/delete):** **Sadece admin** (ve admin yetkili Cloud
  Function servis hesabı) yapabilir. Anonim/istemci doğrudan yazamaz.
- **Şema kısıtları:** `update` kuralı `request.resource.data.productId ==
  resource.data.productId` zorunlu kılar → bir yorum **başka bir ürüne
  taşınamaz**; rating aralığı (`isValidReviewRating`), kaynak geçerliliği
  (`isValidReviewSource`) ve boyut sınırları kuralda doğrulanır.
- **Aggregate ayrı korunur:** `productReviewAggregates` dokümanı `ratingCount`
  ve `ratingAverage` için sayısal sınırlarla (0–100000, 0–5) kısıtlıdır; keyfi
  değer yazılamaz.

> **Not:** Bu kurallar, yorum metni/puanı üzerinde **istemci tarafı tahrifatı
> yapısal olarak imkânsız** kılar. Değişiklik yalnızca yetkili admin işlemiyle ve
> denetlenebilir alanlar (`createdAt` korunur) üzerinden olur.

---

## 5. AggregateRating Hiçbir Zaman Uydurulmaz

Ürün yıldız ortalaması (`productReviewAggregates`) **elle girilmez**; yalnızca
gerçek, yayınlanmış yorumlardan **hesaplanır**
([reviewQueries.ts](../src/services/reviewQueries.ts) — `recomputeAndStoreAggregate`
→ `computeAggregateFromReviews`):

```text
ratingCount   = yayınlanmış (isPublished=true) yorum sayısı
ratingAverage = bu yorumların puan ortalaması (1 ondalık)
latestReviewAt = en yeni yayınlanmış yorumun tarihi
```

- Yorum sayısı **0** ise aggregate dokümanı **silinir** (sıfır yorumla yıldız
  gösterilmez).
- `latestReviewAt`, yorumların **güncel** olduğunu gösteren tarih sinyalidir.

> **İddia:** "Yıldız ortalaması gerçek." → **Kanıt:** Ortalama, manuel bir alan
> değil; gerçek yorum dokümanlarından **deterministik biçimde** türetilir. Aynı
> yorum kümesi her zaman aynı ortalamayı verir; "elle 4.9 yazma" yolu yoktur.

---

## 6. Schema.org Yapısal Verisi: Sayfa ile Birebir Aynı

Google'a giden JSON‑LD, ürün SSG sayfasında üretilir
([urun/[slug]/page.tsx](../src/app/(public)/urun/[slug]/page.tsx)) ve şemayı
[productSchema.js](../src/utils/productSchema.js) (`buildProductStructuredData`)
oluşturur. Kritik güvenceler:

1. **Şart:** `aggregateRating` yalnızca `ratingCount > 0 && ratingAverage > 0`
   iken bağlanır; yoksa düğüm **hiç üretilmez** (sahte yıldız üretilemez).
2. **`review` düğümleri** yalnızca gerçek `aggregateRating` varken ve gerçek
   yorumlar mevcutken yazılır. Her düğüm:
   - `author.name` = gerçek `authorName`
   - `reviewBody` = gerçek `comment`
   - `reviewRating.ratingValue` = gerçek `rating` (1–5'e clamp)
   - `datePublished` = yorumun `createdAt`'i (yorumun **yazıldığı** tarih)
3. **`dateModified`** = en son yayınlanan yorumun tarihi (`latestReviewAt`) —
   yalnızca gerçek rating varken yazılır; yorumların tazeliğini bildirir.
4. **Tutarlılık:** Şemadaki yorumlar ile sayfada
   [ProductReviewsSection.tsx](../src/components/product-detail/ProductReviewsSection.tsx)
   içinde kullanıcıya **görünen** yorumlar **aynı kaynaktan** (`productReviews`,
   `isPublished=true`) gelir. Yani "şemada var ama sayfada yok" durumu oluşmaz —
   Google'ın en sık ceza nedeni budur ve bizde yapısal olarak engellidir.

> **İddia:** "Şema ile sayfa tutarlı, gizli yıldız yok." → **Kanıt:** Hem
> görünür yorumlar hem şema düğümleri tek koleksiyondan ve aynı `isPublished`
> filtresinden geçer. Sayfada gösterilen tarih de (`createdAt`) şemadaki
> `datePublished` ile aynıdır.

---

## 7. Tahrifat Yapmadığımızın (No-Tampering) Kanıtları

1. **`createdAt` korunur:** Yorum düzenlense bile sisteme yazılış damgası
   (`createdAt`) sabittir; görünen tarih ve şema `datePublished` buna dayanır.
2. **Reddedilenler silinmez, loglanır:** Otomatik filtre veya manuel ret,
   `deletedReviews` koleksiyonunda `rejectedAt`/`rejectedBy`/`reason` ile iz
   bırakır. "Beğenmediğimiz yorumu sessizce yok ettik" denemez.
3. **Sadece yetkili yazma:** Firestore Rules, yorum metni/puanı değişikliğini
   yalnızca admin işlemiyle ve şema kısıtları altında bırakır (Bölüm 4).
4. **Hesaplanan ortalama:** Ortalama elle değiştirilemez; yorum kümesinin
   matematiksel sonucudur (Bölüm 5).
5. **Snapshot exporter filtresi:** Statik yayına (snapshot) yalnızca
   `isPublished === true` yorumlar, gerçek alanlarıyla indirgenerek girer
   ([exportHomepageSnapshot.js](../firebase-functions/exportHomepageSnapshot.js)
   — `buildReviewsMap`); onaysız/sahte yorum snapshot'a **asla** giremez.

---

## 8. Bir Denetime/Manuel İncelemeye Karşı Hazırlık (Kanıt Paketi)

Google manuel incelemesi veya üçüncü taraf denetimi gelirse sunulacak kanıtlar:

- [ ] `productReviews` örnek dokümanları: `source`, `createdAt`, `verified`,
      `submissionMetadata` alanlarıyla (gerçek köken izi).
- [ ] `deletedReviews` koleksiyonu: spam/ret kayıtları (filtrenin çalıştığı izi).
- [ ] [firestore.rules](../firestore.rules) `productReviews` bloğu: yazma
      yetkisinin sadece admin'de olduğu.
- [ ] [productSchema.js](../src/utils/productSchema.js): rating yokken şemanın
      yıldız üretmediği kod yolu.
- [ ] Ürün sayfasının canlı JSON‑LD'si ile sayfadaki görünür yorumların
      birebir eşleştiği ekran görüntüleri.
- [ ] (Varsa) WhatsApp/e‑posta yazışma ekran görüntüleri ↔ ilgili `productReviews`
      dokümanı eşleşmesi (offline yorumların gerçek müşteriden geldiği).

### Google Rich Results doğrulaması
- Search Console → **Ürün snippet'leri** raporunda yorum/rating geçerliliği.
- [Rich Results Test](https://search.google.com/test/rich-results) ile ürün
  URL'sinde `Review` + `AggregateRating` düğümlerinin sayfayla tutarlılığı.

---

## 9. Yapılması ve Yapılmaması Gerekenler (Politika Özeti)

**YAP**
- Yorumu yalnızca gerçek müşteri geri bildiriminden, kaynağını işaretleyerek gir.
- Ortalamayı sistemin hesaplamasına bırak (asla elle yazma).
- Reddedilen yorumların `deletedReviews` izini sakla.

**YAPMA**
- Kendi/çalışan/rakip adına yorum üretme (self-serving review).
- Şemaya, sayfada görünmeyen yorum/yıldız ekleme.
- `aggregateRating`'i elle "iyileştirme"; `createdAt`/tarih alanlarını geriye
  dönük değiştirme.

---

_Bu doküman koddaki mevcut mimariyi açıklar. Kod değişirse (özellikle
`productSchema.js`, `route.ts`, `firestore.rules`, `reviewQueries.ts`) bu doküman
da güncellenmelidir._
