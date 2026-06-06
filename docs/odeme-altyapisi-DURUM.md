# Ödeme Altyapısı — DURUM & DEVAM NOTU

> **Bu dosya kaldığımız yeri hatırlamak içindir.** Ödeme geliştirmesi **bilinçli
> olarak yarıda bırakıldı**; farklı bir konuşmada buradan devam edilecek.
> Teknik mimari/detay: [odeme-altyapisi.md](odeme-altyapisi.md) · Bu dosya: "neredeyiz + sırada ne var".

**Son güncelleme:** 2026-06-06

---

## 1. NEREDEYİZ (özet)

Ödeme altyapısının **iskeleti kuruldu, test edilebilir (mock), feature flag arkasında KAPALI**.
Kod `feature/odeme-altyapisi` branch'inde commit'li ve GitHub'a push'lu. **Canlı siteye HİÇBİR ŞEY yansımadı** (deploy yalnız `main`'e push'ta çalışır; bu branch tetiklemez — Actions geçmişiyle doğrulandı).

- **Branch:** `feature/odeme-altyapisi`
- **Commit:** `1453674` — "feat(odeme): saglayicidan bagimsiz odeme altyapisi (flag arkasinda, mock ile)"
- **Push:** ✅ origin'de (`origin/feature/odeme-altyapisi`)
- **Deploy:** ❌ tetiklenmedi (kasıtlı). `main`'e merge EDİLMEDİ.
- **Doğrulama:** `tsc --noEmit` temiz, eslint temiz.

---

## 2. ALINAN KARARLAR (kullanıcı onaylı)

| Soru | Karar |
|---|---|
| Ödeme sağlayıcısı | **Henüz belirsiz** (iyzico önerildi ama seçilmedi) → mock ile geliştirildi |
| Kapsam | **WhatsApp kalsın + kartla ödeme eklensin** (WhatsApp birincil, kart ek seçenek) |
| İşletme/hesap | **Henüz işletme kaydı yok** → gerçek sağlayıcı/anahtar yok, mock ile ilerlendi |

---

## 3. TAMAMLANANLAR ✅

Sağlayıcıdan bağımsız (adapter pattern) tam iskelet + test akışı:

- [x] Feature flag (client `VITE_PAYMENTS_ENABLED` + server `PAYMENTS_ENABLED`, default KAPALI) — `src/config/payments.ts`
- [x] Sipariş tipleri — `src/types/order.ts`
- [x] Ödeme soyutlaması (`PaymentProvider` arayüzü) + **mock sağlayıcı** — `src/lib/payments/`
- [x] Sipariş mantığı + **sunucuda fiyat doğrulama** (manipülasyon engeli) — `src/lib/orders.ts`
- [x] API: `/api/checkout` + `/api/payment/callback` — `src/app/api/`
- [x] Checkout UI: `/odeme`, `/odeme/mock` (test), `/odeme/sonuc` — `src/app/(public)/odeme/`
- [x] Sepete flag'li "Kartla Öde" butonu — `src/components/cart/CartSidebar.tsx`
- [x] Firestore `orders` kuralı (yalnız sunucu yazar, admin okur, PII korumalı) — `firestore.rules`
- [x] reCAPTCHA util — `src/utils/recaptcha.ts`
- [x] env örnekleri (`.env.example`) + `next.config.mjs` flag köprüsü
- [x] Döküman — `docs/odeme-altyapisi.md`

---

## 4. YAPILMAYANLAR / SIRADAKİ ADIMLAR (öncelik sırasıyla)

> **Buradan devam et.** Üst sıradakiler önce.

1. **[KARAR] Ödeme sağlayıcısı seç** (iyzico / PayTR / Shopier …). Adapter'ı belirler.
2. **[KOD] Gerçek sağlayıcı adapter'ı** yaz — `src/lib/payments/<provider>.ts`:
   - `createPayment` (hosted checkout/iframe başlat, REST `fetch`)
   - `verifyCallback` (**imza/hash doğrula** — kritik güvenlik!)
   - TL→kuruş dönüşümü (iyzico kuruş ister)
   - `src/lib/payments/index.ts` switch'ine ekle + env anahtarları.
3. **[İŞ] İşletme kaydı** (şahıs/limited + vergi no + banka) + sağlayıcı hesabı/onayı.
4. **[KOD/İÇERİK] Yasal sayfalar** (zorunlu): Mesafeli Satış Sözleşmesi, İptal/İade/Teslimat, Ön Bilgilendirme Formu, KVKK. `/odeme` formundaki onay linkleri bunlara işaret etmeli (`/mesafeli-satis-sozlesmesi` vb. route yok — eklenecek).
5. **[KOD] Admin sipariş ekranı** — `orders` koleksiyonunu listele/durum güncelle (kargolandı/iptal).
6. **[KOD] Sipariş onay e-postası** — Resend ile (`/api/contact` deseni hazır).
7. **[KOD] Kargo ücreti modeli** — şu an checkout'ta 0 (ORDER_RULES.shippingFee). Karar verilince işle.
8. **[OPSİYONEL] Stok yönetimi.**
9. **[TEST] Sandbox testleri** (başarılı/başarısız/iptal/iade) → canlı anahtarlar → flag aç → `main`'e merge → küçük gerçek test + iade.

Tam go-live checklist: [odeme-altyapisi.md](odeme-altyapisi.md) "Canlıya alma checklist".

---

## 5. DEVAM ETME TALİMATI (yeni konuşmada)

1. Branch'e geç: `git checkout feature/odeme-altyapisi` (gerekirse `git pull`).
2. Mock akışını test et: `.env.local`/`.dev.vars`'a
   `VITE_PAYMENTS_ENABLED=true`, `PAYMENTS_ENABLED=true`, `PAYMENT_PROVIDER=mock`
   → `npm run next:dev` → sepet → **Kartla Öde** → form → **Ödemeye Geç** → test ödeme → sonuç.
   (Firestore `orders`'da kayıt `status: paid` olmalı.)
3. Sağlayıcı seçilince **Madde 4.2**'den devam et.

---

## 6. DEĞİŞMEZ KISITLAR (unutma)

- **Canlıya asla otomatik yansımaz:** deploy yalnız `main`'e push / admin butonu / elle tetikleme ile çalışır. Bu branch **merge edilene kadar** canlı dokunulmaz.
- **`PAYMENT_PROVIDER=mock` ASLA canlıda açılmaz** (gerçek para almaz, imza doğrulamaz).
- Flag'ler KAPALI kaldığı sürece site eski haliyle (**WhatsApp ile Sipariş**) çalışır; "Kartla Öde" görünmez.
- Fiyat client'tan ALINMAZ (sunucuda snapshot'tan doğrulanır) — bu güvenlik ilkesini koru.

---

## 7. İLGİSİZ AMA AÇIK İŞ (ödeme dışı)

- SEO raporları (`docs/seo-rapor-haziran-2026.md`, `docs/seo-master-strateji-2026.md`) working tree'de **commit'siz** duruyor; `main`'e ayrıca commit'lenebilir (kullanıcıya soruldu, beklemede).
