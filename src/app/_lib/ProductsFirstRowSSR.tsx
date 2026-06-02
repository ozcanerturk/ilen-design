import Link from 'next/link';
import { getAllProducts, type SnapshotProduct } from './productSnapshot';
import {
  buildImageSrcSet,
  getResponsiveImageSourceProps,
  getSmallestImageVariantUrl,
} from '@/src/utils/imageVariants';
import { getProductPath } from '@/src/utils/seo';

// Server-render edilen STATIK ilk-ekran urun kartlari. PersistentProductsClient'in
// dynamic(ssr:false) loading fallback'i olarak kullanilir: interaktif legacy liste
// (Products.tsx) JS inip mount olana kadar kullanici BOS SPINNER yerine gercek
// urunleri (gorsel + isim + fiyat + tiklanabilir link) gorur.
//
// KRITIK: bu blok JS calistirmadan, build-time bundle'a gomulu getAllProducts()
// verisinden uretilir (bkz productSnapshot.ts) -> cold cache'te 437KB snapshot
// agdan inene kadar beklenmez; ilk paint'te kartlar hazirdir.
//
// Layout, ProductCard'in gorsel idiom'unu (aspect 5/6 desktop / square mobile,
// AVIF/WebP <picture>, ayni grid sutunlari ve sizes) birebir taklit eder ki
// interaktif liste ustune mount olunca gorsel ziplama (CLS) olmasin.

// ProductCard ile AYNI sizes degeri (Products.tsx grid'i bunu geciyor).
const PRODUCT_GRID_IMAGE_SIZES =
  '(max-width: 639px) calc(50vw - 22px), (max-width: 767px) calc(50vw - 24px), (max-width: 1279px) calc(33vw - 24px), calc(25vw - 28px)';

// Masaustunde ilk satir = 4 kart. Tabletde 3, mobilde 2 sutun grid oldugu icin
// 4 kart render etmek her kirilimda ilk ekrani (en azindan ilk satiri) doldurur.
// 6'ya cikarmiyoruz: SSR HTML'i hafif kalsin, gerisini interaktif liste yukler.
const FIRST_ROW_COUNT = 4;

// ProductCard'daki prioritizeImage (idx < columns) mantigi: ilk satirin LCP
// adayi gorselleri yuksek oncelikle indirilsin. Masaustu ilk satir = 4.
const EAGER_PRIORITY_COUNT = 4;

const hasPriceDrop = (product: SnapshotProduct) =>
  Boolean(product.oldPrice && product.price && product.oldPrice > product.price);

function FirstRowProductCard({
  product,
  prioritize,
}: {
  product: SnapshotProduct;
  prioritize: boolean;
}) {
  const variants = product.imageVariants;
  const fallbackSrc = getSmallestImageVariantUrl(variants) || product.imageUrl || '';
  const webpSrcSet = buildImageSrcSet(variants, 'webp');
  const avifSource = getResponsiveImageSourceProps(variants, PRODUCT_GRID_IMAGE_SIZES, 'avif');
  const webpSource = getResponsiveImageSourceProps(variants, PRODUCT_GRID_IMAGE_SIZES, 'webp');
  const alt = product.seoImageAlt || `${product.name} - İlen Design`;
  const categoryLabel = product.categoryName || product.category || 'Ürün';
  const priceDrop = hasPriceDrop(product);

  return (
    <div className="h-full">
      <article className="product-card group flex h-full flex-col overflow-hidden rounded-[10px] border border-stone-100 bg-white shadow-[0_8px_20px_rgba(28,25,23,0.07)] md:rounded-lg md:border-stone-200 md:shadow-[0_10px_28px_rgba(28,25,23,0.06)]">
        <Link
          href={getProductPath(product)}
          className="relative block aspect-square overflow-hidden bg-[#f4f1eb] md:aspect-[5/6]"
          aria-label={product.name}
        >
          {fallbackSrc ? (
            <picture className="contents">
              {avifSource && <source {...avifSource} />}
              {webpSource && <source {...webpSource} />}
              <img
                src={fallbackSrc}
                {...(webpSrcSet ? { srcSet: webpSrcSet, sizes: PRODUCT_GRID_IMAGE_SIZES } : {})}
                alt={alt}
                width={500}
                height={625}
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
                fetchPriority={prioritize ? 'high' : 'auto'}
                decoding="async"
                referrerPolicy="no-referrer"
              />
            </picture>
          ) : (
            <div className="absolute inset-0 bg-stone-100" aria-hidden="true" />
          )}
        </Link>

        <div className="flex min-h-[88px] flex-1 flex-col px-2.5 pb-2 pt-1.5 md:min-h-[120px] md:px-4 md:pb-3 md:pt-2.5">
          <Link href={getProductPath(product)} className="block min-w-0">
            <p className="product-card-category mb-1 min-w-0 truncate text-[10px] font-normal leading-none tracking-normal text-[#937200] md:mb-2 md:text-[12px] md:font-medium">
              {categoryLabel}
            </p>
            <h3 className="mb-0 line-clamp-2 font-['Inter'] text-[13px] font-medium leading-[1.35] tracking-[-0.02em] text-stone-950 md:text-[17px] md:leading-[1.35] lg:min-h-[48px]">
              {product.name}
            </h3>
          </Link>

          <div className="mt-auto pt-0.5 md:pt-1">
            <div className="flex min-w-0 items-end justify-between gap-1.5 border-t border-stone-100 pt-1 md:gap-2 md:pt-1">
              <div className="min-w-0">
                <div
                  className={`mb-0 min-h-[10px] whitespace-nowrap text-[10px] font-medium leading-none tabular-nums text-stone-500 line-through md:mb-0.5 md:min-h-[12px] md:text-[12px] ${
                    priceDrop ? '' : 'hidden md:block md:invisible'
                  }`}
                  aria-hidden={!priceDrop}
                >
                  {(priceDrop ? product.oldPrice : product.price)?.toLocaleString('tr-TR')} ₺
                </div>
                <div className="whitespace-nowrap text-[16px] font-semibold leading-tight tabular-nums text-stone-950 md:text-[20px]">
                  {product.price?.toLocaleString('tr-TR')} ₺
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

// Interaktif liste mount olana kadar gosterilen statik ilk-ekran gridi.
// Products.tsx grid'iyle AYNI sutun/gap siniflari kullanilir; ust pad de
// Products.tsx kok kapsayicisiyla ayni (header yuksekligi) ki interaktif liste
// devraldiginda dikey ziplama olmasin.
export default function ProductsFirstRowSSR() {
  const products = getAllProducts()
    .filter((p) => typeof p.price === 'number' && Boolean(p.imageUrl))
    .slice(0, FIRST_ROW_COUNT);

  if (products.length === 0) {
    return (
      <div className="min-h-screen pt-[calc(var(--app-header-height,6rem)+2rem)]" aria-hidden="true" />
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pt-[calc(var(--app-header-height,6rem)+12px)]">
      <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
        {/* lg sol kategori kolonunun yerini bos birakir; grid hizalamasi
            interaktif listeyle ayni kalsin diye. */}
        <div className="grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[250px_minmax(0,1fr)]">
          <div className="hidden lg:block" aria-hidden="true" />
          <div
            className="grid w-full grid-cols-2 items-stretch gap-3 pb-3 sm:gap-4 sm:pb-4 md:grid-cols-3 md:gap-5 md:pb-5 xl:grid-cols-4 xl:gap-6 xl:pb-6"
            aria-label="Ürünler yükleniyor"
          >
            {products.map((product, idx) => (
              <FirstRowProductCard
                key={product.id}
                product={product}
                prioritize={idx < EAGER_PRIORITY_COUNT}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
