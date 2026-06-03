import Link from 'next/link';
import type { ProductFilterCategory, SnapshotProduct } from './productSnapshot';
import {
  buildImageSrcSet,
  getResponsiveImageSourceProps,
  getSmallestImageVariantUrl,
} from '@/src/utils/imageVariants';
import {
  getProductCardMessageIcon,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
  orderProductCardMessagesByIconSequence,
} from '@/src/utils/productCardMessages';
import { getCategoryPath, getProductPath } from '@/src/utils/seo';
import {
  ALL_PRODUCTS_CATEGORY,
  DISCOUNTED_CATEGORY,
} from '@/src/constants/productCategories';

// Server-render edilen STATIK ilk-ekran blogu. PersistentProductsClient'in
// interaktif legacy listesi (Products.tsx) JS inip mount olana kadar gosterilir:
// kullanici BOS SPINNER yerine gercek urunleri (gorsel + isim + fiyat + tiklanabilir
// link) gorur. Mount tamamlaninca StaticFirstRowGate bu blogu gizler, interaktif
// liste devralir.
//
// KRITIK: build-time bundle'a gomulu urun verisinden uretilir (props ile gelir) ->
// cold cache'te 437KB snapshot agdan inene kadar beklenmez; ilk paint'te hazirdir.
//
// CLS: blok, interaktif listenin (Products.tsx) TAM iskeletini taklit eder:
// ust pad, mobil kategori paneli, baslik (kategori adi + 'X urun gosteriliyor'),
// sort menüsü placeholder'i ve AYNI grid sutunlari/gap. Boylece interaktif liste
// devralinca dikey/yatay ZIPLAMA (CLS) olmaz. Kategori sayfasinda da DOGRU urunler
// gosterilir (products prop'u kategoriye gore filtreli gelir) -> "once farkli urun
// sonra degisir" sorunu da biter.

const PRODUCT_GRID_IMAGE_SIZES =
  '(max-width: 639px) calc(50vw - 22px), (max-width: 767px) calc(50vw - 24px), (max-width: 1279px) calc(33vw - 24px), calc(25vw - 28px)';

// SSR ilk-ekran kart sayilari kirilima gore (interaktif listenin "Daha fazla
// goster" ESIGI = PRODUCT_REVEAL_BATCH_SIZES ile BIREBIR ayni olmali):
//   mobil  (2 sutun): 14 kart -> 7 tam satir
//   tablet (3 sutun): 15 kart -> 5 tam satir
//   masaustu (4 sutun): 20 kart -> 5 tam satir
// Boylece interaktif liste mount olunca SADECE bu esige kadar gosterir; SSR ile
// AYNI kart sayisi -> takasta dikey ziplama (CLS) olmaz. Kritik: bu sabitler
// legacy-pages/Products.tsx PRODUCT_REVEAL_BATCH_SIZES ile senkron kalmali.
const REVEAL_BATCH_MOBILE = 14;
const REVEAL_BATCH_TABLET = 15;
const REVEAL_BATCH_DESKTOP = 20;
// SSR'da TUM kirilimlarin en buyugu (masaustu) kadar kart basariz; fazlasi her
// kirilimda CSS (display:none) ile gizlenir. JS gerekmez -> server'da dogru
// sayida kart gorunur. Urun yetmezse (kategori kucuk) eldeki kadar gosterilir.
const SSR_CARD_COUNT = REVEAL_BATCH_DESKTOP;
// Ilk satir kadar kart gorseli yuksek oncelikli yuklenir (LCP). Masaustu ilk
// satir = 4; mobil/tablet de ilk satiri kapsar.
const EAGER_PRIORITY_COUNT = 4;
// Ilk ekran (~ilk 2 satir) eager yuklenir; gerisi lazy (kaydirinca). Interaktif
// listedeki eagerImageCount (columns*2) mantigiyla uyumlu; en buyuk = 4 sutun*2.
const EAGER_IMAGE_COUNT = 8;

// Index'e gore gorunurluk sinifi: SSR 20 kart basar ama her kirilim kendi
// reveal-batch'i kadarini gosterir (fazlasi gizli) -> interaktif listeyle AYNI
// kart sayisi, CLS yok. md = tablet (>=768), xl = masaustu (>=1280).
//   index < 14            : her kirilimda gorunur
//   index 14 (15.)        : tablet+masaustu (mobilde gizli)  -> hidden md:block
//   index 15..19 (16-20.) : sadece masaustu (mobil+tablette gizli) -> hidden xl:block
const cardVisibilityClass = (index: number): string => {
  if (index < REVEAL_BATCH_MOBILE) return '';
  if (index < REVEAL_BATCH_TABLET) return 'hidden md:block';
  return 'hidden xl:block';
};

const hasPriceDrop = (product: SnapshotProduct) =>
  Boolean(product.oldPrice && product.price && product.oldPrice > product.price);

// Kategori adindan hedef URL (interaktif Products.tsx handleCategoryChange ile ayni):
//   "Tüm Ürünler" -> /urunler; "İndirimli Ürünler" -> /urunler/indirimli;
//   diger -> /urunler/{slug}.
const categoryHref = (category: string): string => {
  if (category === ALL_PRODUCTS_CATEGORY) return '/urunler';
  if (category === DISCOUNTED_CATEGORY) return '/urunler/indirimli';
  return getCategoryPath(category);
};

function FirstRowProductCard({
  product,
  prioritize,
  eager,
  wrapperClassName = '',
}: {
  product: SnapshotProduct;
  // LCP icin yuksek oncelik (fetchPriority=high) — yalnizca ilk satir.
  prioritize: boolean;
  // Ilk ekran kartlari hemen (loading=eager) yuklenir; altakiler lazy.
  eager: boolean;
  // Kirilima gore gorunurluk (display:none) sinifi. Bos = her zaman gorunur.
  wrapperClassName?: string;
}) {
  const variants = product.imageVariants;
  const fallbackSrc = getSmallestImageVariantUrl(variants) || product.imageUrl || '';
  const webpSrcSet = buildImageSrcSet(variants, 'webp');
  const avifSource = getResponsiveImageSourceProps(variants, PRODUCT_GRID_IMAGE_SIZES, 'avif');
  const webpSource = getResponsiveImageSourceProps(variants, PRODUCT_GRID_IMAGE_SIZES, 'webp');
  const alt = product.seoImageAlt || `${product.name} - İlen Design`;
  const categoryLabel = product.categoryName || product.category || 'Ürün';
  const priceDrop = hasPriceDrop(product);
  // CLS: interaktif ProductCard, urunun gorunur kart mesaji varsa fiyatin uzerine
  // sabit yukseklikte (min-h-[22px] md:min-h-[26px]) bir mesaj satiri ekliyor.
  // SSR bu satiri hic basmazsa, interaktif liste mount olunca mesajli kartlar
  // YUKSELIP altindaki her seyi asagi itiyor (kullanicinin bildirdigi ilk-an CLS).
  // SSR'da AYNI mesaj satirini (ilk gorunur mesaj) basip ziplamayi onleriz.
  const cardMessages = orderProductCardMessagesByIconSequence(
    getVisibleProductCardMessages(product.cardMessages)
  );
  const firstCardMessage = cardMessages.length > 0 ? cardMessages[0] : null;

  return (
    <div className={`h-full${wrapperClassName ? ` ${wrapperClassName}` : ''}`}>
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
                loading={eager ? 'eager' : 'lazy'}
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
            <h3 className="mb-0 line-clamp-2 font-['Inter',sans-serif] text-[13px] font-medium leading-[1.35] tracking-[-0.02em] text-stone-950 md:text-[17px] md:leading-[1.35] lg:min-h-[48px]">
              {product.name}
            </h3>
          </Link>

          <div className="mt-auto pt-0.5 md:pt-1">
            {firstCardMessage && (() => {
              const CardMessageIcon = getProductCardMessageIcon(firstCardMessage.icon);
              return (
                <div className="mb-0 flex min-h-[22px] items-center md:mb-0.5 md:min-h-[26px]">
                  <div
                    className="product-card-message inline-flex max-w-full items-center gap-[3px] text-[10px] font-semibold leading-[1.3] tracking-[0.01em] md:gap-1 md:text-[12px]"
                    style={getProductCardMessageStyle(firstCardMessage)}
                    title={firstCardMessage.text}
                  >
                    {CardMessageIcon && (
                      <span
                        className="product-card-message__icon inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full md:h-[18px] md:w-[18px]"
                        aria-hidden
                      >
                        <CardMessageIcon
                          className="h-[11px] w-[11px] md:h-[12px] md:w-[12px]"
                          strokeWidth={2.75}
                        />
                      </span>
                    )}
                    <span className="min-w-0 truncate">{firstCardMessage.text}</span>
                  </div>
                </div>
              );
            })()}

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

              {/* Sepete-ekle butonu YER TUTUCUSU: interaktif ProductCard'in
                  sag alttaki sepet butonuyla (h-8 w-8 sm:h-9 md:h-10) AYNI boyut.
                  items-end satirinda buton fiyat metninden uzun oldugu icin SSR'da
                  bos birakilirsa interaktif liste mount olunca kart YUKSELIYOR (CLS).
                  Ayni boyutta yer ayirip takasta ziplamayi onleriz. */}
              <span
                className="inline-flex h-8 w-8 shrink-0 rounded-lg bg-[#0A261D] sm:h-9 sm:w-9 md:h-10 md:w-10"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}

interface ProductsFirstRowSSRProps {
  // Bu sayfanin (kategori veya tum urunler) ilk-ekran urunleri. Kategori
  // sayfasinda kategoriye gore filtreli gelir -> dogru urunler gosterilir.
  products: SnapshotProduct[];
  // H1 basligi: 'Tüm Ürünler' veya kategori adi. Interaktif listeyle (Products.tsx
  // activeCategory) AYNI metin -> baslik degisince bile yatay/dikey kayma olmaz.
  heading: string;
  // Toplam urun sayisi ('X ürün gösteriliyor'). Interaktif liste mount olunca
  // ayni sayiyi gosterir; placeholder olarak verilen sayi yaklasik kalsa da
  // baslik yuksekligi sabit oldugu icin CLS yaratmaz.
  totalCount: number;
  // Kategori filtre listesi (snapshot'tan, interaktif liste ile AYNI siralama/
  // sayilar). SSR'da GRI placeholder yerine GERCEK kategori pill'leri gosterilir.
  categories: ProductFilterCategory[];
  // Aktif kategori adi: /urunler'de 'Tüm Ürünler', /urunler/[kategori]'de o
  // kategori. Interaktif liste yalnizca aktif kategorinin pill'inde sayi gosterir
  // (getCategoryDisplayCount) -> SSR'da da ayni davranis.
  activeCategory: string;
}

// Interaktif liste (Products.tsx) mount olana kadar gosterilen statik ilk-ekran.
// Products.tsx kok iskeletiyle (ust pad, mobil kategori paneli, baslik + sort,
// grid sutunlari) AYNI -> devralinca CLS olmaz.
export default function ProductsFirstRowSSR({
  products,
  heading,
  totalCount,
  categories,
  activeCategory,
}: ProductsFirstRowSSRProps) {
  const renderable = products.filter(
    (p) => typeof p.price === 'number' && Boolean(p.imageUrl)
  );
  // SSR'da en fazla SSR_CARD_COUNT (masaustu reveal-batch'i) kadar kart; fazlasi
  // her kirilimda CSS ile gizlenir. Boylece interaktif liste mount olunca ayni
  // sayida kart gosterir -> takasta CLS olmaz.
  const ssrCards = renderable.slice(0, SSR_CARD_COUNT);
  // Toplam (filtrelenebilir) urun, SSR'da gosterilenden fazlaysa interaktif liste
  // "Daha fazla goster" butonu cikarir. Butona yer ayirmak icin SSR'da da
  // placeholder gosteririz (alt bosluk takasta ziplamasin).
  const hasMoreThanSsrShows = renderable.length > SSR_CARD_COUNT;

  // "X ürün gösteriliyor" sayisi: interaktif liste (Products.tsx) reveal-batch'i
  // kadar gosterir (mobil 14 / tablet 15 / masaustu 20). SSR'da kirilima gore
  // dogru sayiyi gosteririz ki takasta "28 -> 20" gibi degisim olmasin. Urun
  // batch'ten azsa hepsi gosterilir (min). Toplam, gosterilenden fazlaysa
  // "/ N toplam" eklenir (Products.tsx shouldShowProductTotal ile ayni mantik).
  const shownMobile = Math.min(totalCount, REVEAL_BATCH_MOBILE);
  const shownTablet = Math.min(totalCount, REVEAL_BATCH_TABLET);
  const shownDesktop = Math.min(totalCount, REVEAL_BATCH_DESKTOP);
  const showTotalMobile = totalCount > shownMobile;
  const showTotalTablet = totalCount > shownTablet;
  const showTotalDesktop = totalCount > shownDesktop;

  return (
    <div
      className="min-h-screen bg-stone-50 pb-3 pt-[calc(var(--app-header-height,6rem)+0.75rem)] sm:pb-5 sm:pt-[calc(var(--app-header-height,6rem)+1.25rem)] lg:pb-6 lg:pt-[calc(var(--app-header-height,6rem)+12px)]"
      aria-label="Ürünler yükleniyor"
    >
      <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
        {/* Mobil kategori paneli (Products.tsx lg:hidden paneliyle AYNI yapi/markup).
            GERCEK kategori pill'leri (link) -> ilk paint'te gri placeholder yerine
            okunabilir kategoriler; interaktif liste mount olunca takasta degisim yok.
            Yalnizca aktif kategori sayisini gosterir (Products.tsx getCategoryDisplayCount). */}
        <div className="mb-3 sm:mb-5 lg:hidden">
          <div className="products-category-panel relative max-w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-white p-2 shadow-sm shadow-stone-900/[0.04]">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[4px] bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-95" />
            <div className="mb-2 flex items-center justify-between gap-3 px-1.5 pt-1">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500 sm:text-[11px] sm:tracking-[0.16em]">
                KATEGORİLER
              </span>
            </div>
            <nav aria-label="Ürün kategorileri" className="max-w-full min-w-0 snap-x overflow-x-auto overscroll-x-contain pb-0.5 [scrollbar-width:none] sm:pb-1 [&::-webkit-scrollbar]:hidden">
              <div className="flex w-max items-center gap-1.5 sm:gap-2">
                {categories.map((category) => {
                  const isActive = category.name === activeCategory;
                  return (
                    <Link
                      key={category.name}
                      href={categoryHref(category.name)}
                      aria-current={isActive ? 'true' : undefined}
                      className={`products-category-option group inline-flex h-9 max-w-[138px] shrink-0 snap-start items-center justify-center gap-1.5 rounded-full border px-2.5 text-[10px] font-medium leading-tight tracking-normal transition-all duration-200 ease-out sm:h-10 sm:max-w-[190px] sm:gap-2 sm:px-3 sm:text-[12px] sm:font-semibold ${
                        isActive
                          ? 'border-black bg-black text-white shadow-md shadow-black/10'
                          : 'border-stone-200 bg-stone-50 text-stone-600 hover:border-[#D4AF37]/45 hover:bg-[#D4AF37]/10 hover:text-black'
                      }`}
                    >
                      <span className="min-w-0 truncate whitespace-nowrap">{category.name}</span>
                      {isActive && (
                        <span className="products-category-count flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[9px] font-bold tracking-normal text-black sm:h-5 sm:w-5 sm:text-[10px]">
                          {category.count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>

        <div className="grid lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[250px_minmax(0,1fr)]">
          {/* lg sol kategori kolonu (Products.tsx aside ile AYNI markup): GERCEK
              kategori listesi (link). Onceden bos placeholder idi; artik masaustu
              ilk paint'te de gercek kategoriler gorunur, mount'ta CLS yok. */}
          <aside className="hidden lg:block lg:self-start">
            <div
              className="sticky transition-[top] duration-300 ease-out"
              style={{ top: 'calc(var(--app-header-height, 6rem) + 0.75rem)' }}
            >
              <div className="products-category-panel relative overflow-hidden rounded-2xl border border-stone-200/80 bg-white shadow-sm shadow-stone-900/[0.04]">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-[4px] bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-95" />
                <div className="products-category-header border-b border-stone-100 bg-gradient-to-b from-white to-stone-50 px-4 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#D4AF37]">Filtrele</span>
                      <h2 className="mt-1 text-sm font-bold uppercase leading-none tracking-[0.14em] text-stone-950">KATEGORİLER</h2>
                    </div>
                  </div>
                </div>
                <nav aria-label="Ürün kategorileri" className="max-h-[calc(100vh-var(--app-header-height,6rem)-4rem)] overflow-y-auto p-2">
                  {categories.map((category) => {
                    const isActive = category.name === activeCategory;
                    return (
                      <Link
                        key={category.name}
                        href={categoryHref(category.name)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`products-category-option group mb-1.5 flex w-full min-w-0 items-center justify-between gap-3 rounded-xl border px-3 py-3 text-left text-[13px] font-semibold tracking-normal transition-all duration-200 ${
                          isActive
                            ? 'border-black bg-black text-white shadow-md shadow-black/12'
                            : 'border-transparent text-stone-600 hover:border-[#D4AF37]/40 hover:bg-[#D4AF37]/10 hover:text-black'
                        }`}
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full transition-colors duration-200 ${isActive ? 'bg-[#D4AF37]' : 'bg-stone-200 group-hover:bg-[#D4AF37]'}`} />
                        <span className="min-w-0 flex-1 truncate">{category.name}</span>
                        {isActive && (
                          <span className="products-category-count flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#D4AF37] text-[11px] font-bold tracking-normal text-black">
                            {category.count}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </nav>
              </div>
            </div>
          </aside>

          <section className="min-w-0">
            {/* Baslik satiri: Products.tsx ile ayni yukseklik/yapida. */}
            <div className="mb-3 sm:mb-5 lg:mb-6">
              <div className="flex w-full items-center justify-between gap-2 sm:items-end sm:gap-4">
                <div className="min-w-0">
                  <h1 className="truncate text-xl font-medium leading-tight text-stone-950 md:text-2xl">
                    {heading}
                  </h1>
                  <div className="mt-1 flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs font-medium text-stone-500 md:text-sm">
                    {/* "X ürün gösteriliyor" sayisi interaktif listeyle (Products.tsx
                        visibleProductCount) BIREBIR ayni olmali; yoksa "28 -> 20"
                        gibi takasta sayi degisir. Interaktif liste reveal-batch'i
                        kadar gosterir (mobil 14 / tablet 15 / masaustu 20), bu
                        yuzden gosterilen sayi kirilima gore degisir; CSS ile dogru
                        olani gosteririz. Toplam farkliysa "/ N toplam" eklenir
                        (Products.tsx shouldShowProductTotal ile ayni). */}
                    <span>
                      <span className="md:hidden">{shownMobile}</span>
                      <span className="hidden md:inline xl:hidden">{shownTablet}</span>
                      <span className="hidden xl:inline">{shownDesktop}</span>
                      {' ürün gösteriliyor'}
                    </span>
                    {/* "/ N toplam": yalnizca o kirilimda gosterilen, toplamdan azsa. */}
                    {showTotalMobile && (
                      <span className="text-stone-400 md:hidden">/ {totalCount} toplam</span>
                    )}
                    {showTotalTablet && (
                      <span className="hidden text-stone-400 md:inline xl:hidden">/ {totalCount} toplam</span>
                    )}
                    {showTotalDesktop && (
                      <span className="hidden text-stone-400 xl:inline">/ {totalCount} toplam</span>
                    )}
                  </div>
                </div>
                {/* Sort menüsü placeholder'i (Products.tsx sort butonuyla ayni boyut). */}
                <div
                  className="h-10 w-[136px] shrink-0 rounded-xl border border-stone-200 bg-white shadow-sm shadow-stone-900/[0.03] min-[380px]:w-36 sm:h-11 sm:w-52 md:w-56"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* Urun gridi: Products.tsx ile AYNI sutun/gap siniflari. Index'e gore
                gorunurluk sinifi her kirilimda dogru sayida kart birakir. */}
            <div className="grid w-full grid-cols-2 items-stretch gap-3 pb-3 sm:gap-4 sm:pb-4 md:grid-cols-3 md:gap-5 md:pb-5 xl:grid-cols-4 xl:gap-6 xl:pb-6">
              {ssrCards.map((product, idx) => (
                <FirstRowProductCard
                  key={product.id}
                  product={product}
                  prioritize={idx < EAGER_PRIORITY_COUNT}
                  eager={idx < EAGER_IMAGE_COUNT}
                  wrapperClassName={cardVisibilityClass(idx)}
                />
              ))}
            </div>

            {/* "Daha fazla goster" buton placeholder'i: interaktif liste mount
                olunca bu buton (app-cta) cikar; SSR'da ayni yukseklikte yer
                ayirip alt boslugun takasta ziplamasini onleriz. */}
            {hasMoreThanSsrShows && (
              <div className="mt-1 flex justify-center pb-4 sm:mt-2 sm:pb-5 lg:pb-6" aria-hidden="true">
                <span className="inline-flex h-11 w-44 items-center justify-center rounded-full bg-stone-100" />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
