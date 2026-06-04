import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product, ProductSystemBadgeKey } from '../types';
import {
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  getHomepageSnapshotFreshness,
  onHomepageSnapshotCached,
  readCachedHomepageSnapshot,
  snapshotHomeProductsKnown,
  type HomepageSnapshot,
} from '../services/homepageSnapshot';
import { useIntersectionLoader } from '../utils/useIntersectionLoader';
import { runAfterCriticalPaint } from '../utils/runAfterCriticalPaint';
import {
  scheduleHomeBackgroundSnapshotRefresh,
  scheduleHomeDealsReveal,
  scheduleHomeSnapshotFallback,
} from '../utils/homeOrchestration';
import { useShopInteractionsState, useShopInteractionsApi } from '../contexts/ShopInteractionsContext';

import Seo from '../components/Seo';
import { ArrowRight, Flame } from '../components/ui/InlineIcons';
import {
  DEFAULT_OG_IMAGE,
  canonicalUrl,
} from '../utils/seo';
import { areProductCardMessagesEqual } from '../utils/productCardMessages';

const BestSellersSection = React.lazy(() => import('../components/home/BestSellersSection'));
const loadDealsSection = () => import('../components/home/DealsSection');
const DealsSection = React.lazy(loadDealsSection);
const NewArrivalsSection = React.lazy(() => import('../components/home/NewArrivalsSection'));
const TestimonialsSection = React.lazy(() => import('../components/home/TestimonialsSection'));
const FaqsSection = React.lazy(() => import('../components/home/FaqsSection'));

const DeferredHomeSectionFallback = () => (
  <div className="home-product-showcase-section home-product-section-reserve" aria-hidden="true" />
);

const DeferredDealsSectionFallback = () => (
  <section className="home-section home-product-section home-product-showcase-section home-product-section--light home-light-section--muted home-product-section-reserve" aria-hidden="true">
    <div className="home-section-container">
      <div className="home-product-section-header">
        <div className="flex items-center gap-2 md:gap-3">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7A2E1D] text-white md:h-9 md:w-9">
            <Flame className="h-3 w-3 md:h-[17px] md:w-[17px]" />
          </span>
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#7A2E1D] md:text-xs md:tracking-[0.22em]">Sınırlı süre</span>
        </div>
        <div className="home-product-section-title-row">
          <h2 className="home-section-heading home-product-section-heading text-stone-950">
            <span className="md:hidden">Kampanyalar</span>
            <span className="hidden md:inline">Öne Çıkan Fırsatlar</span>
          </h2>
          <span className="home-product-section-see-all">
            Tümünü İncele
            <ArrowRight strokeWidth={2.2} />
          </span>
        </div>
      </div>

      <div className="h-[280px] w-full invisible md:h-[460px] lg:h-[480px]" />
    </div>
  </section>
);

const DeferredTestimonialsSectionFallback = () => (
  <section
    className="home-section home-testimonials-section-reserve home-product-section--muted home-light-section--light"
    aria-hidden="true"
  />
);

const DeferredFaqsSectionFallback = () => (
  <section
    className="home-section home-faq-section-reserve home-product-section home-product-section--light home-light-section--muted"
    aria-hidden="true"
  />
);

const HomeProductsUnavailable = ({ message }: { message: string }) => (
  <section className="home-product-showcase-section home-product-section-reserve flex items-center bg-stone-100 px-3 py-8 transition-colors duration-300 sm:px-5 md:py-10 lg:px-8">
    <div className="mx-auto w-full max-w-7xl xl:px-0">
      <div className="rounded-2xl border border-amber-200 bg-white px-5 py-5 shadow-sm shadow-stone-900/[0.04] md:flex md:items-center md:justify-between md:gap-6 md:px-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c09d2f]">Ürün vitrini</p>
          <h2 className="mt-2 text-lg font-semibold text-stone-950 md:text-xl">Öne çıkan ürünler şu anda gösterilemiyor</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-600">{message}</p>
        </div>
        <Link
          to="/urunler"
          className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#0a261d] px-5 text-xs font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-[#D4AF37] hover:text-stone-950 md:mt-0 md:shrink-0"
        >
          Ürünlere Git
        </Link>
      </div>
    </div>
  </section>
);

const HOME_PRODUCT_PRIMITIVE_FIELDS = [
  'id',
  'name',
  'description',
  'price',
  'oldPrice',
  'discount',
  'imageUrl',
  'category',
  'categoryId',
  'categoryName',
  'colorId',
  'colorName',
  'colorHex',
  'isBestSeller',
  'isNewArrival',
  'isFeaturedDeal',
  'isLowStock',
  'isActive',
  'isPriceDropped',
  'seoTitle',
  'seoDescription',
  'seoSlug',
  'seoImageAlt',
  'seoKeywords',
  'seoNoIndex',
  'sku',
  'brand',
  'isAvailable',
  'order',
  'youtubeUrl',
  'youtubePosition',
] as const satisfies readonly (keyof Product)[];

const PRODUCT_SYSTEM_BADGE_KEYS = [
  'discount',
  'priceDropped',
  'newArrival',
  'bestSeller',
  'lowStock',
] as const satisfies readonly ProductSystemBadgeKey[];

const PRODUCT_BADGE_SETTING_FIELDS = [
  'label',
  'shortLabel',
  'bgColor',
  'textColor',
  'borderColor',
  'fontSize',
  'fontWeight',
  'borderRadius',
  'paddingX',
  'paddingY',
  'uppercase',
  'showDot',
  'showIcon',
  'cardPlacement',
  'detailPlacement',
] as const;

const PRODUCT_CUSTOM_BADGE_FIELDS = [
  'id',
  'label',
  'shortLabel',
  'enabled',
  'cardPlacement',
  'detailPlacement',
  'bgColor',
  'textColor',
  'borderColor',
  'fontSize',
  'fontWeight',
  'borderRadius',
  'paddingX',
  'paddingY',
  'uppercase',
  'showDot',
] as const;

const areRecordFieldsEqual = (
  current: Record<string, unknown> | undefined,
  next: Record<string, unknown> | undefined,
  fields: readonly string[]
) => fields.every((field) => Object.is(current?.[field], next?.[field]));

const areProductImageVariantsEqual = (current: Product['imageVariants'], next: Product['imageVariants']) => (
  (current?.length || 0) === (next?.length || 0) &&
  (current || []).every((variant, index) => {
    const nextVariant = next?.[index];
    return !!nextVariant && variant.width === nextVariant.width && variant.url === nextVariant.url;
  })
);

const areStringListsEqual = (current: string[] | undefined, next: string[] | undefined) => (
  (current?.length || 0) === (next?.length || 0) &&
  (current || []).every((value, index) => value === next?.[index])
);

const areCardBadgeVisibilityMapsEqual = (
  current: Product['cardBadgeVisibility'],
  next: Product['cardBadgeVisibility']
) => PRODUCT_SYSTEM_BADGE_KEYS.every((key) => Object.is(current?.[key], next?.[key]));

const areSystemBadgeSettingsEqual = (
  current: Product['systemBadgeSettings'],
  next: Product['systemBadgeSettings']
) => PRODUCT_SYSTEM_BADGE_KEYS.every((key) => (
  areRecordFieldsEqual(current?.[key] as Record<string, unknown> | undefined, next?.[key] as Record<string, unknown> | undefined, PRODUCT_BADGE_SETTING_FIELDS)
));

const areCustomBadgesEqual = (current: Product['customBadges'], next: Product['customBadges']) => (
  (current?.length || 0) === (next?.length || 0) &&
  (current || []).every((badge, index) => (
    areRecordFieldsEqual(
      badge as unknown as Record<string, unknown>,
      next?.[index] as unknown as Record<string, unknown> | undefined,
      PRODUCT_CUSTOM_BADGE_FIELDS
    )
  ))
);

const areHomeProductsEqual = (current: Product, next: Product) => (
  HOME_PRODUCT_PRIMITIVE_FIELDS.every((field) => Object.is(current[field], next[field])) &&
  areProductImageVariantsEqual(current.imageVariants, next.imageVariants) &&
  areStringListsEqual(current.gallery, next.gallery) &&
  areCardBadgeVisibilityMapsEqual(current.cardBadgeVisibility, next.cardBadgeVisibility) &&
  areSystemBadgeSettingsEqual(current.systemBadgeSettings, next.systemBadgeSettings) &&
  areCustomBadgesEqual(current.customBadges, next.customBadges) &&
  areProductCardMessagesEqual(current.cardMessages, next.cardMessages)
);

const areHomeProductListsEqual = (current: Product[], next: Product[]) =>
  current.length === next.length &&
  current.every((product, index) => {
    const nextProduct = next[index];
    if (!nextProduct) return false;

    return areHomeProductsEqual(product, nextProduct);
  });

type HomeProductLists = Required<NonNullable<HomepageSnapshot['homeProducts']>>;

type HomeProductsState = HomeProductLists & {
  isLoading: boolean;
  error: string | null;
};

export type HomeProps = {
  skipDealsSection?: boolean;
  skipBestSellersSection?: boolean;
};

const HOME_SEO_TITLE = 'Doğal ve Özgün Tasarımlı Ahşap Saksılar';
const HOME_SEO_DESCRIPTION = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
const HOME_CANONICAL_URL = canonicalUrl('/');

const OPTIMISTIC_HOME_PRODUCTS_MAX_AGE_MS = 5 * 60 * 1000;
const EMPTY_HOME_PRODUCTS_MESSAGE = 'Ana sayfada gösterilecek aktif vitrin ürünü bulunamadı. Ürün ekleyip aktif/fırsat/yeni/popüler alanlarını işaretlediğinizde bu bölüm otomatik güncellenir.';

const getSnapshotHomeProductLists = (snapshot: HomepageSnapshot | null | undefined): HomeProductLists | null => {
  if (!snapshotHomeProductsKnown(snapshot)) return null;

  return {
    deals: snapshot?.homeProducts?.deals || [],
    bestSellers: snapshot?.homeProducts?.bestSellers || [],
    newArrivals: snapshot?.homeProducts?.newArrivals || [],
  };
};

const hasAnyHomeProduct = (products: HomeProductLists) =>
  products.deals.length > 0 || products.bestSellers.length > 0 || products.newArrivals.length > 0;

const canUseSnapshotHomeProductsOptimistically = (snapshot: HomepageSnapshot | null | undefined) => {
  const freshness = getHomepageSnapshotFreshness(snapshot);
  const age = Date.now() - freshness;

  return freshness > 0 && age >= 0 && age <= OPTIMISTIC_HOME_PRODUCTS_MAX_AGE_MS;
};

const getUniqueHomeProductIds = (products: HomeProductLists) => (
  Array.from(new Set([
    ...products.deals,
    ...products.bestSellers,
    ...products.newArrivals,
  ].map((product) => product.id).filter(Boolean)))
);

const isDealProduct = (product: Product) => {
  if (typeof product.isFeaturedDeal === 'boolean') return product.isFeaturedDeal;
  if (product.isPriceDropped) return true;
  if (product.oldPrice && product.oldPrice > product.price) return true;
  if (!product.discount) return false;

  const discountValue = parseInt(product.discount.replace(/[^0-9]/g, ''), 10);
  return !Number.isNaN(discountValue) && discountValue > 0;
};

const filterHomeProductsByActiveDocs = (products: HomeProductLists, activeProducts: Product[]): HomeProductLists => {
  const activeProductsById = new Map(activeProducts.map((product) => [product.id, product]));
  const getActiveProduct = (product: Product) => activeProductsById.get(product.id);

  return {
    deals: products.deals.map(getActiveProduct).filter((product): product is Product => !!product && isDealProduct(product)),
    bestSellers: products.bestSellers.map(getActiveProduct).filter((product): product is Product => !!product?.isBestSeller),
    newArrivals: products.newArrivals.map(getActiveProduct).filter((product): product is Product => !!product?.isNewArrival),
  };
};

function Home({ skipDealsSection = false, skipBestSellersSection = false }: HomeProps) {
  const { addToCart, toggleFavorite } = useShopInteractionsApi();
  const { favorites } = useShopInteractionsState();
  const cachedSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const cachedHomeProducts = getSnapshotHomeProductLists(cachedSnapshot);
  const canUseCachedHomeProducts = !!(
    cachedHomeProducts &&
    hasAnyHomeProduct(cachedHomeProducts) &&
    canUseSnapshotHomeProductsOptimistically(cachedSnapshot)
  );
  const initialHomeProducts = canUseCachedHomeProducts ? cachedHomeProducts : null;
  const [homeProductsState, setHomeProductsState] = useState<HomeProductsState>(() => ({
    deals: initialHomeProducts?.deals || [],
    bestSellers: initialHomeProducts?.bestSellers || [],
    newArrivals: initialHomeProducts?.newArrivals || [],
    isLoading: !initialHomeProducts,
    error: null,
  }));
  const [bestSellersGateRef, shouldLoadBestSellers] = useIntersectionLoader<HTMLDivElement>('800px');
  const [newArrivalsGateRef, shouldLoadNewArrivals] = useIntersectionLoader<HTMLDivElement>('800px');
  const [testimonialsGateRef, shouldLoadTestimonials] = useIntersectionLoader<HTMLDivElement>('900px');
  const [faqsGateRef, shouldLoadFaqs] = useIntersectionLoader<HTMLDivElement>('900px');

  const [shouldPrioritizeDealImages, setShouldPrioritizeDealImages] = useState(false);
  const {
    deals: dealsProducts,
    bestSellers: bestSellerProducts,
    newArrivals: newArrivalProducts,
    isLoading: isHomeProductsLoading,
    error: homeProductsLoadError,
  } = homeProductsState;
  const canLoadBestSellers = shouldLoadBestSellers;
  const canLoadNewArrivals = shouldLoadNewArrivals;
  const hasVisibleHomeProducts = dealsProducts.length > 0 || bestSellerProducts.length > 0 || newArrivalProducts.length > 0;
  const shouldShowHomeProductsUnavailable = !isHomeProductsLoading && !hasVisibleHomeProducts && !!homeProductsLoadError;
  const shouldShowClientHomeProductsUnavailable = !skipDealsSection && shouldShowHomeProductsUnavailable;
  const latestAppliedSnapshotFreshnessRef = React.useRef(
    initialHomeProducts ? getHomepageSnapshotFreshness(cachedSnapshot) : 0
  );
  const homeProductValidationRequestRef = React.useRef(0);

  React.useEffect(() => {
    let isMounted = true;
    const backgroundTaskCleanups = new Set<() => void>();

    const scheduleBackgroundTask = (task: () => void) => {
      const cleanup = scheduleHomeBackgroundSnapshotRefresh(() => {
        backgroundTaskCleanups.delete(cleanup);
        task();
      });
      backgroundTaskCleanups.add(cleanup);
    };

    const scheduleFallbackTask = (task: () => void) => {
      const cleanup = scheduleHomeSnapshotFallback(() => {
        backgroundTaskCleanups.delete(cleanup);
        task();
      });
      backgroundTaskCleanups.add(cleanup);
    };

    const applyHomeProductLists = (
      products: HomeProductLists,
      freshness: number,
      options: { keepExistingError?: boolean } = {}
    ) => {
      if (!isMounted) return;
      if (freshness > 0 && latestAppliedSnapshotFreshnessRef.current > freshness) return;

      latestAppliedSnapshotFreshnessRef.current = Math.max(latestAppliedSnapshotFreshnessRef.current, freshness);

      setHomeProductsState((prev) => {
        const nextDeals = areHomeProductListsEqual(prev.deals, products.deals) ? prev.deals : products.deals;
        const nextBestSellers = areHomeProductListsEqual(prev.bestSellers, products.bestSellers) ? prev.bestSellers : products.bestSellers;
        const nextNewArrivals = areHomeProductListsEqual(prev.newArrivals, products.newArrivals) ? prev.newArrivals : products.newArrivals;
        const nextError = options.keepExistingError
          ? prev.error
          : hasAnyHomeProduct(products) ? null : EMPTY_HOME_PRODUCTS_MESSAGE;

        if (
          nextDeals === prev.deals &&
          nextBestSellers === prev.bestSellers &&
          nextNewArrivals === prev.newArrivals &&
          !prev.isLoading &&
          prev.error === nextError
        ) {
          return prev;
        }

        return {
          deals: nextDeals,
          bestSellers: nextBestSellers,
          newArrivals: nextNewArrivals,
          isLoading: false,
          error: nextError,
        };
      });
    };

    const validateHomeProductLists = async (products: HomeProductLists, freshness: number, requestId: number) => {
      const productIds = getUniqueHomeProductIds(products);

      if (productIds.length === 0) {
        applyHomeProductLists(products, freshness);
        return;
      }

      try {
        const { fetchActiveProductsByIds } = await import('../services/productQueries');
        const activeProducts = await fetchActiveProductsByIds(productIds);
        if (!isMounted || requestId !== homeProductValidationRequestRef.current) return;
        const validated = filterHomeProductsByActiveDocs(products, activeProducts);
        // KRITIK (kullanici bildirimi): 12sn'lik arka plan dogrulamasi gorunen
        // urun vitrinini "urun yok" mesajina DUSURMESIN. fetchActiveProductsByIds
        // gecici bir sebeple (AppCheck/permission, bos donen sorgu, flag uyumsuzlugu)
        // hicbir aktif urun bulamazsa, zaten gosterilen snapshot urunlerini koruyoruz.
        // Dogrulama yalnizca SUREKLI/RAFINE eder: en az 1 urun donduyse uygular.
        if (!hasAnyHomeProduct(validated)) return;
        applyHomeProductLists(validated, freshness);
      } catch (err) {
        console.warn('Ana sayfa snapshot urunleri dogrulanamadi:', err);
      }
    };

    const scheduleHomeProductValidation = (products: HomeProductLists, freshness: number) => {
      if (!hasAnyHomeProduct(products)) return;

      const requestId = ++homeProductValidationRequestRef.current;
      scheduleBackgroundTask(() => {
        void validateHomeProductLists(products, freshness, requestId);
      });
    };

    const applySnapshotProducts = (
      snapshot: HomepageSnapshot | null,
      options: { validateStaleProducts?: boolean } = {}
    ) => {
      if (!isMounted) return false;
      const homeProducts = getSnapshotHomeProductLists(snapshot);
      if (!homeProducts) return false;
      const freshness = getHomepageSnapshotFreshness(snapshot);
      const shouldValidateStaleProducts =
        options.validateStaleProducts !== false &&
        hasAnyHomeProduct(homeProducts) &&
        !canUseSnapshotHomeProductsOptimistically(snapshot);

      applyHomeProductLists(homeProducts, freshness);
      if (shouldValidateStaleProducts) {
        scheduleHomeProductValidation(homeProducts, freshness);
      }
      return true;
    };

    const unsubscribeSnapshotCache = onHomepageSnapshotCached((snapshot) => {
      // Cache listener'i public snapshot bos icerikle cache'lenince
      // 'urun yok' state'ini set etmesin diye, sadece icerik VARSA uygula.
      // Bos icerikli snapshot'lara guvenmek yerine fetchFirestoreNow akisi
      // ile dogrudan urunleri yukluyoruz.
      const homeProducts = getSnapshotHomeProductLists(snapshot);
      if (homeProducts && hasAnyHomeProduct(homeProducts)) {
        applySnapshotProducts(snapshot);
      }
    });

    // NOTE: Otomatik refresh ile Firestore'dan veri cekip uygulanan akis kaldirildi.
    // Inline + /homepage-snapshot.json sadece admin panelindeki "Canliya Yayinla"
    // akisi Cloudflare build calistirdiginda tazelenir.
    // Sayfada visible "stale -> fresh" swap olmasin diye sadece Firestore'a fallback
    // ediliyoruz; o da YALNIZCA public snapshot tamamen bossa (fetchFirestoreNow asagida).
    // Cold cache durumunda Firestore'dan dogrudan (gecikmesiz) cekmek gerekiyor;
    // aksi halde public snapshot bos donerse kullanici 2sn+ "urun yok" mesaji gorur.
    // Snapshot da bos/null donerse productQueries uzerinden urunleri direkt cekiyoruz —
    // bu sayede snapshot dokumani henuz olusmamis (yeni deploy) veya AppCheck/permission
    // hatasi varsa kullanici hala urunleri gorebilir.
    const fetchFirestoreNow = () => {
      fetchFirestoreHomepageSnapshot(true)
        .then((snapshot) => {
          if (!isMounted) return;
          const homeProducts = getSnapshotHomeProductLists(snapshot);
          if (homeProducts && hasAnyHomeProduct(homeProducts)) {
            // Public snapshot bos icerikle deploy edilmis olabilir; freshness
            // guard'i Firestore'un gercek verisini reddetmesin diye burada
            // dogrudan applyHomeProductLists ile maksimum freshness uygulayalim.
            latestAppliedSnapshotFreshnessRef.current = 0;
            applyHomeProductLists(homeProducts, Date.now());
            return;
          }
          // Snapshot da bos — productQueries fallback'i ile direkt urunleri yukle.
          return import('../services/productQueries').then(({ fetchHomeProducts }) =>
            fetchHomeProducts(true)
          ).then((directHomeProducts) => {
            if (!isMounted) return;
            const products: HomeProductLists = {
              deals: directHomeProducts?.deals || [],
              bestSellers: directHomeProducts?.bestSellers || [],
              newArrivals: directHomeProducts?.newArrivals || [],
            };
            latestAppliedSnapshotFreshnessRef.current = 0;
            applyHomeProductLists(products, Date.now());
          });
        })
        .catch((err) => {
          console.warn('Guncel ana sayfa urunleri okunamadi:', err);
          if (isMounted) {
            setHomeProductsState((prev) => ({
              ...prev,
              isLoading: false,
              error: 'Ana sayfa ürünleri şu anda yüklenemedi. Bağlantınızı kontrol edip ürünler sayfasını deneyebilirsiniz.',
            }));
          }
        });
    };

    const runSnapshotRefresh = () => {
      if (!isMounted) return;
      fetchPublicHomepageSnapshot()
        .then((snapshot) => {
          const homeProducts = getSnapshotHomeProductLists(snapshot);
          const publicHasProducts = !!homeProducts && hasAnyHomeProduct(homeProducts);

          if (publicHasProducts) {
            // Public snapshot'ta urun var -> normal akis. Otomatik Firestore refresh'i
            // calistirmiyoruz; tazelik manuel canli yayin akisi ile gelir.
            applySnapshotProducts(snapshot);
            return;
          }

          // Public snapshot bos veya icerik yok — error mesajini hemen
          // gosterme, Firestore'dan dogrudan cekmeyi dene. Public snapshot
          // 'known but empty' state'i set edip 'urun yok' mesajini tetiklemesin
          // diye burada applySnapshotProducts'i atliyoruz.
          scheduleFallbackTask(fetchFirestoreNow);
        })
        .catch((err) => {
          console.error('Ana sayfa snapshot verisi okunurken hata:', err);
          scheduleFallbackTask(fetchFirestoreNow);
        });
    };

    // PERF (LCP): Bu fetch ayni 474KB homepage-snapshot.json'u (HeroBannersSection ile
    // paylasilan publicSnapshotPromise uzerinden) cekiyor. Urunler SSR section'lardan
    // (skipDeals/skipBestSellers) ya da optimistik cache'ten zaten ekranda ise, bu fetch
    // saf tazeleme; LCP penceresinde ag/CPU yarisina girmesin diye kritik paint sonrasina
    // ertele. Aksi halde (cold render, ekranda urun yok) hemen cek.
    const productsAlreadyVisible =
      (skipDealsSection && skipBestSellersSection) || canUseCachedHomeProducts;
    if (productsAlreadyVisible) {
      const cancelDeferredRefresh = runAfterCriticalPaint(runSnapshotRefresh);
      backgroundTaskCleanups.add(cancelDeferredRefresh);
    } else {
      runSnapshotRefresh();
    }

    const orchestrationCleanups: Array<() => void> = [];
    orchestrationCleanups.push(scheduleHomeDealsReveal(() => setShouldPrioritizeDealImages(true)));

    const preloadDealsTimer = window.setTimeout(() => {
      void loadDealsSection();
    }, 120);
    orchestrationCleanups.push(() => window.clearTimeout(preloadDealsTimer));

    return () => {
      isMounted = false;
      backgroundTaskCleanups.forEach((cleanup) => cleanup());
      backgroundTaskCleanups.clear();
      unsubscribeSnapshotCache();
      orchestrationCleanups.forEach((cleanup) => cleanup());
    };
  }, []);

  return (
    <>
      <Seo
        title={HOME_SEO_TITLE}
        description={HOME_SEO_DESCRIPTION}
        canonical={HOME_CANONICAL_URL}
        ogTitle={HOME_SEO_TITLE}
        ogDescription={HOME_SEO_DESCRIPTION}
        ogImage={DEFAULT_OG_IMAGE}
        ogLocale="tr_TR"
        ogSiteName="İlen Design"
        ogUrl={HOME_CANONICAL_URL}
        twitterCard="summary_large_image"
      />

      <div className="home-page-surface transition-colors duration-300">
        {/* PERF: HeroBannersSection artik page.tsx'te SERVER-render ediliyor
            (LCP gorseli + baslik ham HTML'de). Burada tekrar render EDILMEZ
            (cift hero / cift yer-ayirma olmasin). */}

        {!skipDealsSection && (shouldShowClientHomeProductsUnavailable ? (
          <HomeProductsUnavailable
            message={homeProductsLoadError || EMPTY_HOME_PRODUCTS_MESSAGE}
          />
        ) : (
          <React.Suspense fallback={<DeferredDealsSectionFallback />}>
            <DealsSection
              products={dealsProducts}
              isLoading={isHomeProductsLoading}
              addToCart={addToCart}
              favorites={favorites}
              toggleFavorite={toggleFavorite}
              eagerImagesCount={shouldPrioritizeDealImages ? 1 : 0}
            />
          </React.Suspense>
        ))}

        {!shouldShowClientHomeProductsUnavailable && (
          <>
            {!skipBestSellersSection && (
              <div ref={bestSellersGateRef}>
                {canLoadBestSellers ? (
                  <React.Suspense fallback={<DeferredHomeSectionFallback />}>
                    <BestSellersSection
                      products={bestSellerProducts}
                      isLoading={isHomeProductsLoading}
                      addToCart={addToCart}
                      favorites={favorites}
                      toggleFavorite={toggleFavorite}
                    />
                  </React.Suspense>
                ) : (
                  <DeferredHomeSectionFallback />
                )}
              </div>
            )}

            <div ref={newArrivalsGateRef}>
              {canLoadNewArrivals ? (
                <React.Suspense fallback={<DeferredHomeSectionFallback />}>
                  <NewArrivalsSection
                    products={newArrivalProducts}
                    isLoading={isHomeProductsLoading}
                    addToCart={addToCart}
                    favorites={favorites}
                    toggleFavorite={toggleFavorite}
                  />
                </React.Suspense>
              ) : (
                <DeferredHomeSectionFallback />
              )}
            </div>
          </>
        )}

        <div ref={testimonialsGateRef}>
          {shouldLoadTestimonials ? (
            <React.Suspense fallback={<DeferredTestimonialsSectionFallback />}>
              <TestimonialsSection />
            </React.Suspense>
          ) : (
            <DeferredTestimonialsSectionFallback />
          )}
        </div>

        <div ref={faqsGateRef}>
          {shouldLoadFaqs ? (
            <React.Suspense fallback={<DeferredFaqsSectionFallback />}>
              <FaqsSection />
            </React.Suspense>
          ) : (
            <DeferredFaqsSectionFallback />
          )}
        </div>
      </div>
    </>
  );
}

export default Home;
