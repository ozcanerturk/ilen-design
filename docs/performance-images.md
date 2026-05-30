# Görsel Performansı — Durum ve Yapılacaklar

## Özet (2026-05-30)

Canlı denetimde bazı görsellerin **gerçek boyutunun 2-7.4x'i** servis edildiği görüldü
(örn. 188px gösterilen yerde 1386px görsel). Kök sebep araştırıldı: **frontend kodu
doğru ve hazır**; sorun **mevcut eski verinin responsive variant içermemesi.**

## Kök sebep analizi

### Frontend HAZIR ✅
- [imageVariants.ts](../src/utils/imageVariants.ts): `PRODUCT_VARIANTS` (250w/500w/750w),
  `HERO_BANNER_VARIANTS`, `BANNER_VARIANTS` tanımlı. `buildImageSrcSet` + avif/webp source üretir.
- [imageUpload.ts](../src/utils/imageUpload.ts): `uploadResponsiveImageToCloudflareR2` upload
  sırasında her boyutu üretip R2'ye yükler.
- [AdminProducts.tsx](../src/components/admin/AdminProducts.tsx): ürün upload'unda
  `uploadToCloudflareR2(file, { variants: PRODUCT_VARIANTS })` çağırıp `imageVariants` kaydeder.
- [ProductCard.tsx](../src/components/ProductCard.tsx), [heroTemplateShared.tsx](../src/components/home/heroTemplateShared.tsx):
  `product.imageVariants` / `banner.imageVariants` varsa `<picture>` + srcset render eder.

### Veri EKSİK ❌
Snapshot'taki variant durumu (`public/homepage-snapshot.json`):
| Bölüm | Variant'lı |
|---|---|
| heroBanners | 3/3 ✅ |
| portfolioItems | 4/4 ✅ |
| aboutImages | 4/4 ✅ |
| **allProducts** | **0/11 ❌** |
| promoPosters / stories | (boş) |

**11 ürünün hiçbirinde `imageVariants` yok** — bu ürünler variant sistemi eklenmeden
önce yüklenmiş. Variant'lı bölümler (hero/portfolio/about) doğru srcset üretiyor.

### Altyapı kısıtı
image-uploader worker **dinamik resize DESTEKLEMİYOR** (test edildi):
- `?width=400` / `?w=400` → aynı dosya (resize yok)
- `/cdn-cgi/image/width=400/...` → 404 (Cloudflare Image Resizing kapalı)

Yani variant URL'leri **upload anında** üretilmek zorunda; sonradan URL ile resize yok.

## Yapılacaklar (öncelik sırası)

### 1. Eski ürünleri re-upload et (EN KOLAY, kod değişikliği YOK)
Admin panel → Ürünler → her ürünün görselini **yeniden yükle**. Upload otomatik
`PRODUCT_VARIANTS` (250/500/750w) üretir → `imageVariants` dolar → snapshot export →
ProductCard srcset render eder. 11 ürün, manuel ama basit.

### 2. (Alternatif) Toplu variant backfill script
Mevcut ürün `imageUrl`'lerini indirip variant üretip R2'ye yükleyen ve Firestore'da
`imageVariants` güncelleyen bir script (firebase-functions altında). Otomatik ama yazım/test gerekir.

### 3. (Alternatif) Cloudflare Image Resizing aç
Worker'da Image Resizing (`/cdn-cgi/image/`) etkinleştir → URL ile dinamik resize →
tüm görseller (variant'sız dahil) srcset alabilir. Cloudflare plan/maliyet kontrolü gerekir.

## Not
FCP zaten ~300ms (Cloudflare edge), gerçek darboğaz değil. Bu, byte/bant genişliği
optimizasyonu — özellikle mobil kullanıcılar için faydalı, ama acil değil.
