# Güvenlik & Maliyet: Kötüye Kullanım / Bot Saldırısı Risk Analizi

> **Soru:** Free planda Cloudflare Worker + R2 + Firestore kullanırken kötü niyetli
> biri limitleri tüketebilir mi, bot saldırısı ile bana borç çıkarabilir mi?
> Mevcut mimari yeterli mi, ne yapmalıyım?
>
> Bu analiz **mevcut koddaki gerçek savunmalara** dayanır (varsayım değil).
> İlişkili: [security_spec.md](./security_spec.md), [worker-code.md](./worker-code.md),
> [seo-yorum-gercekligi-ispat.md](./seo-yorum-gercekligi-ispat.md).

---

## 0. Kısa Cevap

**Free planda "hesabıma borç gelir mi?" sorusunun cevabı: hayır — free plan
tasarım gereği faturalandırmaz, limit dolunca servis durur/yavaşlar, borç
çıkmaz.** Asıl risk **borç değil, geçici hizmet kesintisi** (limit dolarsa site
yorum/iletişim/görsel servisi veremeyebilir). Mevcut mimari bu riske karşı
**büyük ölçüde iyi konumlanmış**: site tamamen statik servis edilir, yazma/yükleme
işlemleri admin-only, formlar reCAPTCHA + rate limit ile korunur. Yine de
kapatılması gereken birkaç gerçek boşluk var (aşağıda Bölüm 5).

> ⚠️ **En önemli uyarı:** Borç riski yalnızca **ücretli plana / "pay-as-you-go"
> faturalamaya geçtiğinizde** doğar (özellikle Firebase **Blaze** planı). Free
> planda kalındığı sürece beklenmedik fatura oluşmaz. Blaze'e geçilirse **bütçe
> alarmı/limit zorunlu** olur (Bölüm 6).

---

## 1. Mimari Neden Doğası Gereği Korumalı?

| Katman | Çalışma şekli | Maliyet/saldırı etkisi |
|---|---|---|
| **Sayfa servisi** | Tamamen statik (SSG). OpenNext `staticAssetsIncrementalCache` ile prerender HTML **ASSETS**'ten servis edilir; per-istek SSR **yok** ([open-next.config.ts](../open-next.config.ts)) | Sayfa trafiği Worker CPU'sunu neredeyse hiç yakmaz; Cloudflare cache emer. DDoS'a en dayanıklı kısım. |
| **Ürün/yorum okuma** | **Tamamen** statik `/homepage-snapshot.json` (ASSETS). Ürün listesi `PREFER_SNAPSHOT_ONLY = true` ([Products.tsx](../src/app/(public)/urunler/Products.tsx)); ürün detay yorumları artık snapshot'a GÖMÜLÜ (canlı Firestore fetch'i kaldırıldı — [ProductDetail.tsx](../src/app/(public)/urun/[slug]/ProductDetail.tsx)); kategori/FAQ/portfolyo/testimonial hepsi snapshot-first | Normal gezinme Firestore'a **HİÇ gitmez** → public read kotası tüketilmez, App Check `unknown origin` yüzeyi kapanır (enforce güvenli). |
| **Görsel servisi (R2 GET)** | Worker GET, `caches.default` + `Cache-Control: immutable` ile cache'lenir ([worker-code.md](../docs/worker-code.md)) | Aynı görsel ikinci kez R2'ye gitmez; R2 Class B / egress baskısı düşük. |
| **Görsel yükleme (R2 PUT)** | **Sadece admin**: Firebase ID token + `payload.admin === true` zorunlu, aksi halde 403 | Anonim kullanıcı R2'ye **yazamaz**; depolama şişirme saldırısı kapalı. |
| **Firestore yazma** | **Sadece admin** (Rules: `allow create/update/delete: if isAdmin()`), [firestore.rules](../firestore.rules) | Anonim doğrudan yazma yok; write kotası saldırıya kapalı. |
| **Deploy tetikleme** | `/api/deploy` Firebase admin token doğrular + admin başına throttle ([deploy/route.ts](../src/app/api/deploy/route.ts)) | Anonim build tetikleyip CI dakikası/deploy yakamaz. |

**Sonuç:** Saldırganın "ucuza maliyet bindirebileceği" tek **anonim** yüzey kalır:
iki public form endpoint'i (`/api/contact`, `/api/reviews`) ve public **R2 GET**
(görsel okuma). Bunların ikisi de korumalı ama tamamen değil (Bölüm 5).

---

## 2. Anonim Saldırı Yüzeyleri ve Mevcut Savunmalar

### 2.1. `/api/reviews` (yorum gönderme)
[reviews/route.ts](../src/app/api/reviews/route.ts):
- **Sıra önemli:** Önce ucuz girdi doğrulaması (boş/format hatası → 400, hiçbir
  dış çağrı yapılmadan). Sonra **reCAPTCHA v3** (`RECAPTCHA_MIN_SCORE = 0.5`).
  Sonra Firestore tabanlı **rate limit**.
- **Rate limit:** IP hash başına saatte 1, günde 5 (`RATE_LIMIT_PER_IP_PER_HOUR=1`,
  `RATE_LIMIT_PER_IP_PER_DAY=5`).
- **Anomali filtresi:** disposable email, profanity, off-topic/rakip anahtar
  kelime, daha önce reddedilmiş IP → şüpheliyse `deletedReviews`'a loglanıp 403.
- **Yazma:** Geçen gönderim `isPublished:false` (otomatik yayınlanmaz).

> **Boşluk:** reCAPTCHA **geçmeden** Firestore'a gidilmez (iyi). Ama reCAPTCHA
> doğrulaması başına **1 Google API çağrısı + sonra Firestore read'leri** olur.
> Saldırgan geçerli reCAPTCHA token üretebiliyorsa (çözüm farmları ucuz) IP
> başına az sayıda Firestore read tetikleyebilir. Hacim sınırlı ama sıfır değil.

### 2.2. `/api/contact` (iletişim formu)
[contact/route.ts](../src/app/api/contact/route.ts):
- **reCAPTCHA v3** asıl savunma + **IP başına in-memory rate limit** (3/pencere).
- E-posta gönderimi **Resend** üzerinden (`RESEND_API_KEY`).

> **Boşluk 1 (önemli):** Rate limit **in-memory `Map`** ve yorum/koddaki nota göre
> **kalıcı/dağıtık DEĞİL**. Cloudflare Worker isolate'leri kısa ömürlü ve
> çoğul olduğundan, farklı isolate'lere düşen istekler aynı sayacı paylaşmaz →
> dağıtık botta rate limit zayıf kalır. Asıl koruma yine reCAPTCHA.
>
> **Boşluk 2 (maliyet):** Her geçerli gönderim **1 Resend e-posta** demektir.
> Resend free planının da aylık limiti var; reCAPTCHA aşılırsa e-posta kotası
> tüketilebilir (servis durur, borç değil).

### 2.3. Public R2 GET (görsel okuma)
[worker-code.md](../docs/worker-code.md):
- `caches.default` ile cache; var olan görseller R2'ye ikinci kez gitmez.

> **Boşluk:** Saldırgan **var olmayan/rastgele** dosya adlarıyla GET atarsa her
> istek cache-miss olup R2'ye gider (`MY_BUCKET.get` → 404). Bu **R2 Class B
> (read) operasyonu** sayılır ve cache'lenmediği için tekrar tekrar vurulabilir.
> Free R2'de aylık Class B limiti var; hacimli botta tüketilebilir (yine borç
> değil, ama servis/limit baskısı).

---

## 3. "Borç gelir mi?" — Plan Bazında Net Cevap

| Servis | Plan | Limit dolunca ne olur? | Beklenmedik borç? |
|---|---|---|---|
| **Cloudflare Workers/Pages (Free)** | Free | Günlük istek/CPU limiti dolunca istekler **429/1027** ile reddedilir | **Hayır** |
| **Cloudflare R2 (Free)** | Free | Aylık Class A/B/storage limiti dolunca işlemler reddedilir | **Hayır** (kart bağlamadıysanız) |
| **Firebase Firestore (Spark/Free)** | Spark | Günlük read/write/delete kotası dolunca işlemler **reddedilir**, ertesi gün sıfırlanır | **Hayır** |
| **Firebase (Blaze)** | Blaze | Kota yerine **kullandıkça öde** → kötüye kullanım **fatura üretir** | **EVET — risk burada** |
| **Resend (Free)** | Free | Aylık e-posta limiti dolunca gönderim durur | **Hayır** |

**Özet:** Şu anki **free/Spark** kurulumda beklenmedik borç riski yok; risk
**hizmet kesintisi**. Borç riski yalnızca **Blaze**'e geçerseniz başlar — o zaman
mutlaka bütçe limiti kurun (Bölüm 6).

---

## 4. Gerçekçi Tehdit Senaryoları

1. **Form spam botu (en olası):** `/api/reviews` veya `/api/contact`'a otomatik
   gönderim. reCAPTCHA + rate limit büyük kısmını eler. Etki: sınırlı Firestore
   read + (contact'ta) Resend kotası baskısı. **Borç yok.**
2. **R2 cache-miss flood:** Rastgele dosya adlarıyla görsel GET. Cache atlanır,
   R2 read limiti baskılanır. Etki: görseller geçici açılmayabilir. **Borç yok.**
3. **L7 DDoS (sayfa flood):** Statik site olduğu için Cloudflare cache emer; en
   dayanıklı senaryo. Worker free istek limiti zorlanabilir → 429.
4. **Admin token sızması (düşük olasılık, yüksek etki):** Admin Firebase
   hesabı/token ele geçerse yazma/yükleme/deploy açılır. Savunma: admin hesabı
   2FA + güçlü parola + token süresi.

---

## 5. Önerilen İyileştirmeler (öncelik sırasıyla)

### 🔴 Yüksek öncelik (ucuz, yüksek etki)
1. **Cloudflare WAF Rate Limiting kuralları** (Dashboard, free planda da temel
   kural mevcut): `/api/contact`, `/api/reviews` path'lerine IP başına ör.
   dakikada N istek sınırı. Bu, **Worker koduna girmeden** isteği keser →
   in-memory rate limit boşluğunu (Bölüm 2.2) kapatır, Firestore/Resend'e hiç
   ulaşmaz.
2. **R2 GET için dosya-adı whitelisting / pattern kontrolü:** Worker GET'te,
   beklenen ad formatına (ör. yalnızca bilinen uzantı + uzunluk/charset)
   uymayan istekleri R2'ye gitmeden 400/404 döndür → "rastgele ad flood"
   maliyetini sıfırla.
3. **Cloudflare "Under Attack Mode" / Bot Fight Mode** (free): saldırı anında
   tek tıkla agresif challenge.

### 🟡 Orta öncelik
4. **`/api/contact` rate limit'ini kalıcılaştır:** Cloudflare **KV** veya
   **Durable Object** ile IP sayacı (in-memory yerine). KV free kotası bu amaç
   için yeterli. Not: Yorum endpoint'i zaten Firestore tabanlı kalıcı limit
   kullanıyor.
5. **Firebase App Check'i Firestore'da ZORUNLU kıl** (Firebase Console → App
   Check → Enforce). Kod zaten `ensureAppCheck()` çağırıyor
   ([firebaseAppCheck.ts](../src/services/firebaseAppCheck.ts)); enforcement
   açılınca App Check token'ı olmayan doğrudan Firestore okuma istekleri reddedilir
   → public read yüzeyi botlara kapanır.
   - **Artık daha güvenli:** Public site tüm okumalarını snapshot'tan yaptığı
     (ürün detay yorum fetch'i de kaldırıldı) için tarayıcı normal gezinmede
     Firestore'a hiç gitmez. Sunucu tarafı okumalar (SSR/build/exporter,
     `/api/reviews`) **service account** kullanır ve App Check'i **bypass eder**;
     yani enforce edilince meşru sunucu trafiği etkilenmez. Yine de **önce App
     Check metriklerinde `unknown origin` oranının düştüğünü teyit edip** sonra
     Enforce'a basın (token üretemeyen ilk-paint istekleri için emniyet payı).
6. **reCAPTCHA skor eşiğini gözden geçir:** `/api/reviews` 0.5 kullanıyor;
   saldırı dönemlerinde 0.7'ye çekmek bot geçişini zorlaştırır (meşru kullanıcı
   etkisini izleyerek).

### 🟢 Düşük öncelik / hijyen
7. **Admin hesabında 2FA** (Firebase Auth) + güçlü parola — admin token tek
   kritik gizli anahtar.
8. **Cloudflare bildirimleri:** Worker istek/hata ani artışında e-posta alarmı.
9. **Secret rotasyonu:** `RESEND_API_KEY`, `RECAPTCHA_V3_SECRET`,
   `FIREBASE_SERVICE_ACCOUNT`, `GITHUB_DISPATCH_TOKEN` periyodik yenileme.

---

## 6. Blaze'e Geçilirse ZORUNLU Adımlar (borç koruması)

Eğer ileride Firestore kotası yetmez ve **Blaze**'e geçilirse:
- **Google Cloud Billing → Budgets & alerts:** aylık bütçe + %50/%90/%100 e-posta
  alarmı kur.
- **Programlı sert durdurma:** Bütçe alarmı Pub/Sub → Cloud Function ile
  faturalamayı otomatik kapatan "kill switch" kur (Google'ın resmi örneği var).
- **App Check enforcement** (Bölüm 5.5) Blaze'de **kritik** olur: kötüye kullanım
  doğrudan faturaya yansıyacağından, botların doğrudan Firestore'a ulaşması
  kesinlikle engellenmeli.
- Cloudflare R2'de de ücretli kullanım açılacaksa Cloudflare **Notifications**
  ile kullanım eşiği uyarısı.

---

## 7. Sonuç

- **Mevcut mimari free planda yeterince güvenli:** beklenmedik **borç riski yok**;
  en kötü senaryo **geçici hizmet kesintisi**.
- Statik servis + admin-only yazma/yükleme/deploy + reCAPTCHA'lı formlar sağlam
  bir temel sunuyor.
- **Hemen yapılması gerekenler (en yüksek getiri):** Cloudflare WAF rate limiting
  (form path'leri), R2 GET dosya-adı doğrulaması, App Check enforcement.
- **Blaze'e geçilmedikçe** bütçe limiti zorunlu değil; geçilirse Bölüm 6 şarttır.

---

_Bu doküman mevcut kod tabanına dayanır. İlgili dosyalar değişirse
(`api/*/route.ts`, `firestore.rules`, `worker-code.md`, `open-next.config.ts`)
güncellenmelidir._
