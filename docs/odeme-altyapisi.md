# Ödeme Altyapısı (feature/odeme-altyapisi)

> Bu branch'te, **canlı siteyi etkilemeden**, sağlayıcıdan bağımsız bir ödeme
> altyapısı kuruldu. Tüm akış **feature flag** arkasında **KAPALI** durur; canlı
> site eski haliyle ("WhatsApp ile Sipariş") çalışmaya devam eder.

## Neden güvenli (canlı etkilenmez)

1. **Ayrı branch:** `feature/odeme-altyapisi`. Deploy yalnızca `main`'e push'ta /
   admin "Canlıya Yayınla" butonunda tetiklenir (`.github/workflows/deploy.yml`),
   bu branch'e push **deploy tetiklemez**.
2. **Feature flag (KAPALI default):**
   - Client UI: `VITE_PAYMENTS_ENABLED=true` değilse sepetteki "Kartla Öde" butonu
     ve `/odeme` akışı **görünmez/çalışmaz**.
   - Server: `PAYMENTS_ENABLED=true` değilse `/api/checkout` ve `/api/payment/callback`
     **404** döner.
   - İkisi bağımsız → kademeli açılış mümkün.
3. **Mock sağlayıcı (gerçek para YOK):** `PAYMENT_PROVIDER=mock` (default) ile uçtan
   uca test edilir; işletme kaydı/gerçek hesap gerekmez.

## Mimari (adapter pattern)

Sağlayıcı (iyzico/PayTR…) **henüz seçilmedi**. Uygulama soyut bir arayüze göre
yazıldı; sağlayıcı seçilince **sadece tek adapter dosyası** yazılır.

```
Sepet (useCart, localStorage)
   │  "Kartla Öde" (flag'li)
   ▼
/odeme  (OdemeClient: teslimat formu + reCAPTCHA)
   │  POST /api/checkout
   ▼
/api/checkout  ── fiyatı SUNUCUDA snapshot'tan doğrula → Firestore 'orders' (pending)
   │            → resolvePaymentProvider(env).createPayment()
   ▼
Sağlayıcı/mock ödeme sayfası  (mock: /odeme/mock)
   │  ödeme sonucu
   ▼
/api/payment/callback ── provider.verifyCallback() (imza doğrula) → 'orders' durumu = paid/failed
   ▼
/odeme/sonuc  (kullanıcıya bilgi)
```

### Dosya haritası
| Katman | Dosya |
|---|---|
| Flag + config | `src/config/payments.ts` |
| Tipler | `src/types/order.ts` |
| Sağlayıcı arayüzü | `src/lib/payments/provider.ts` |
| Mock sağlayıcı | `src/lib/payments/mockProvider.ts` |
| Sağlayıcı seçici | `src/lib/payments/index.ts` |
| Sipariş mantığı (saf) | `src/lib/orders.ts` |
| reCAPTCHA util | `src/utils/recaptcha.ts` |
| Checkout API | `src/app/api/checkout/route.ts` |
| Callback API | `src/app/api/payment/callback/route.ts` |
| Checkout UI | `src/app/(public)/odeme/**` |
| Sepet butonu | `src/components/cart/CartSidebar.tsx` (flag'li) |
| Firestore | `firestore.rules` (`/orders` bloğu) |
| Env | `.env.example` (ODEME ALTYAPISI bölümü) |

## Güvenlik ilkeleri (uygulanmış)

- **Fiyat client'tan ALINMAZ.** `/api/checkout` her kalemin fiyatını ürün
  snapshot'ından yeniden hesaplar (`buildPriceResolver`) → fiyat manipülasyonu engeli.
- **Sipariş yalnız sunucu yazar.** `firestore.rules` → `/orders` create: client `false`,
  read/update: yalnız admin. PII (ad/telefon/eposta/adres) public okunamaz.
- **reCAPTCHA v3** (`action: checkout`) + IP rate limit (`/api/checkout`).
- **Callback imza doğrulaması** `provider.verifyCallback` içinde (mock hariç her
  adapter ZORUNLU uygular).

## Yerelde test (mock ile)

1. `.dev.vars` / `.env.local`'e ekle:
   ```
   VITE_PAYMENTS_ENABLED=true
   PAYMENTS_ENABLED=true
   PAYMENT_PROVIDER=mock
   # RECAPTCHA_V3_SECRET ve FIREBASE_SERVICE_ACCOUNT zaten tanımlı olmalı
   ```
2. `npm run next:dev` → ürün ekle → sepet → **Kartla Öde** → `/odeme` formu doldur
   → **Ödemeye Geç** → `/odeme/mock` → "Başarılı Ödeme (Test)" → `/odeme/sonuc`.
3. Firestore `orders` koleksiyonunda kayıt `status: paid` olmalı.

## Gerçek sağlayıcı eklemek (iyzico/PayTR seçilince)

1. `src/lib/payments/iyzicoProvider.ts` oluştur, `PaymentProvider` arayüzünü uygula:
   - `createPayment`: iyzico Checkout Form başlat (REST, `fetch`), `redirectUrl`/token döndür.
   - `verifyCallback`: iyzico'nun döndüğü hash/imzayı **doğrula**, paid/failed döndür.
   - Tutar TL → **kuruş** dönüşümünü adapter içinde yap (iyzico kuruş ister).
2. `src/lib/payments/index.ts` switch'ine `case 'iyzico': return iyzicoProvider;` ekle.
3. Env: `PAYMENT_PROVIDER=iyzico` + `IYZICO_API_KEY` / `IYZICO_SECRET_KEY` / `IYZICO_BASE_URL`.
4. Başka **hiçbir yer değişmez** (UI/checkout/callback aynı kalır).

## Canlıya alma checklist (sırayla)

- [ ] **İşletme kaydı** (şahıs/limited) + vergi no + banka hesabı.
- [ ] Sağlayıcı hesabı (iyzico/PayTR…) başvuru + onay.
- [ ] **Yasal sayfalar** (yasal zorunluluk): Mesafeli Satış Sözleşmesi, İptal/İade/
      Teslimat Şartları, KVKK/Gizlilik, Ön Bilgilendirme Formu. (`/odeme` formundaki
      onay linkleri bunlara işaret etmeli.)
- [ ] Gerçek sağlayıcı adapter'ı + **sandbox** testleri (başarılı/başarısız/iptal/iade).
- [ ] Sağlayıcı **canlı** anahtarları Cloudflare Worker env'ine (secret).
- [ ] `PAYMENTS_ENABLED=true` + `VITE_PAYMENTS_ENABLED=true` + `PAYMENT_PROVIDER=<gerçek>`.
- [ ] `firestore.rules` deploy (orders bloğu).
- [ ] Branch'i `main`'e merge → deploy.
- [ ] Canlıda küçük tutarlı **gerçek** test siparişi + iade.

## Henüz yapılmadı / sonraki adımlar

- Gerçek sağlayıcı adapter'ı (sağlayıcı seçilince).
- Yasal sayfa içerikleri (`/mesafeli-satis-sozlesmesi` vb. route'lar).
- Admin panelinde sipariş yönetimi ekranı (`orders` listeleme/durum güncelleme).
- Sipariş onay e-postası (Resend — `/api/contact` deseni hazır).
- Stok yönetimi (opsiyonel).
- Kargo ücreti modeli (şu an "bölgeye göre", checkout'ta 0 gösteriliyor).

> **UYARI:** `PAYMENT_PROVIDER=mock` ASLA canlıda açılmamalı (gerçek para almaz,
> imza doğrulamaz). Canlı = yalnızca gerçek sağlayıcı.
