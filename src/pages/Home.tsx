import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Product, ProductSystemBadgeKey } from '../types';
import {
  computeHeroReservedHeight,
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  getHomepageSnapshotFreshness,
  onHomepageSnapshotCached,
  readCachedHomepageSnapshot,
  snapshotHeroBannersConfirmedEmpty,
  snapshotHomeProductsKnown,
  type HomepageSnapshot,
} from '../services/homepageSnapshot';
import { useIntersectionLoader } from '../utils/useIntersectionLoader';
import {
  scheduleHomeBackgroundSnapshotRefresh,
  scheduleHomeDealsReveal,
  scheduleHomeDeferredSections,
  scheduleHomeHeroHydration,
} from '../utils/homeOrchestration';
import { useShopInteractionsState, useShopInteractionsApi } from '../contexts/ShopInteractionsContext';

import StoriesSection from '../components/home/StoriesSection';
import Seo from '../components/Seo';
import {
  DEFAULT_OG_IMAGE,
  buildLocalBusinessSchema,
  buildOrganizationSchema,
  buildWebPageSchema,
  buildWebSiteSchema,
  canonicalUrl,
} from '../utils/seo';

const BestSellersSection = React.lazy(() => import('../components/home/BestSellersSection'));
const HeroBannersSection = React.lazy(() => import('../components/home/HeroBannersSection'));
const loadDealsSection = () => import('../components/home/DealsSection');
const DealsSection = React.lazy(loadDealsSection);
const NewArrivalsSection = React.lazy(() => import('../components/home/NewArrivalsSection'));
const TestimonialsSection = React.lazy(() => import('../components/home/TestimonialsSection'));
const FaqsSection = React.lazy(() => import('../components/home/FaqsSection'));

const DeferredHomeSectionFallback = ({ heightClass = 'min-h-[520px]' }: { heightClass?: string }) => (
  <div className={heightClass} aria-hidden="true" />
);

const DeferredDealsSectionFallback = () => (
  <section className="min-h-[438px] overflow-hidden bg-stone-100 pt-1 pb-5 transition-colors duration-300 sm:min-h-[534px] sm:py-5 md:min-h-[638px] md:py-8" aria-hidden="true">
    <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
      <div className="mb-5 min-h-[102px] md:mb-7 md:min-h-[72px]" />
      <div className="h-[268px] w-full sm:h-[364px] md:h-[486px]" />
    </div>
  </section>
);

const HomeProductsUnavailable = ({ message }: { message: string }) => (
  <section className="min-h-[438px] bg-stone-100 py-8 transition-colors duration-300 sm:min-h-[534px] md:min-h-[638px] md:py-10">
    <div className="mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 xl:px-0">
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

const DeferredHeroBannersFallback = ({
  hasStories = false,
  reserveSpace = true,
  reservedHeight,
}: {
  hasStories?: boolean;
  reserveSpace?: boolean;
  reservedHeight?: number;
}) => {
  if (!reserveSpace) return null;

  // Gercek HeroBannersSection ile birebir ayni dis kabugu kullan:
  // <section pb-2> > <header style={{ paddingTop, minHeight }}>. Boylece
  // hydration anindaki fallback->gercek gecisinde dis yukseklik degismez.
  const headerStyle: React.CSSProperties = {};
  if (!hasStories) {
    headerStyle.paddingTop = 'calc(var(--app-header-height, 6rem) + 12px)';
  }
  if (reservedHeight && reservedHeight > 0) {
    headerStyle.minHeight = `${reservedHeight}px`;
  }

  // reservedHeight yoksa Tailwind responsive default ile minHeight olarak ayir
  // (height degil — gercek section da minHeight kullaniyor).
  const innerClass = reservedHeight && reservedHeight > 0
    ? ''
    : 'min-h-[240px] sm:min-h-[400px] md:min-h-[520px] lg:min-h-[560px]';

  return (
    <section className="home-hero-section border-b-0 py-1 transition-colors duration-300 sm:py-2" aria-hidden="true">
      <header
        className={`w-full overflow-hidden ${innerClass}`}
        style={headerStyle}
      />
    </section>
  );
};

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
  areCustomBadgesEqual(current.customBadges, next.customBadges)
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

type HeroReserveState = {
  shouldReserve: boolean;
  height: number;
};

const HOME_SEO_TITLE = 'ilen Design | Doğal Dokunuş, Özgün Tasarım';
const HOME_SEO_DESCRIPTION = 'Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz. %100 el işçiliği saksı ve çit modelleri.';
const HOME_STRUCTURED_DATA = [
  buildOrganizationSchema(),
  buildLocalBusinessSchema(),
  buildWebSiteSchema(),
  buildWebPageSchema(HOME_SEO_TITLE, HOME_SEO_DESCRIPTION, '/'),
];
const HOME_CANONICAL_URL = canonicalUrl('/');

const OPTIMISTIC_HOME_PRODUCTS_MAX_AGE_MS = 5 * 60 * 1000;
const FIRESTORE_HOMEPAGE_SNAPSHOT_REFRESH_MIN_AGE_MS = 5 * 60 * 1000;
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

const shouldRefreshHomepageSnapshotFromFirestore = (snapshot: HomepageSnapshot | null | undefined) => {
  if (!snapshot) return true;
  const freshness = getHomepageSnapshotFreshness(snapshot);
  if (freshness <= 0) return true;

  const age = Date.now() - freshness;
  return age < 0 || age > FIRESTORE_HOMEPAGE_SNAPSHOT_REFRESH_MIN_AGE_MS;
};

const isMobileOnlyHeroBanner = (banner: NonNullable<HomepageSnapshot['heroBanners']>[number]) => {
  const value = (banner as { showOnlyOnMobile?: unknown }).showOnlyOnMobile;
  return value === true || value === 'true';
};

const snapshotHasVisibleHeroBanner = (snapshot: HomepageSnapshot | null | undefined) => {
  const heroBanners = snapshot?.heroBanners;
  // Sadece Firestore'dan DOGRULANMIS "hero yok" durumunda yer ayirmayı atla.
  // Public/inline snapshot bos JSON ile deploy edilmis olabilir (heroBannersKnown=true,
  // heroBanners=[], layoutVerifiedAt yok) — bu durumda yer ayirmazsak Firestore'dan
  // gercek banner gelince sayfa ziplar. snapshotHeroBannersConfirmedEmpty layoutVerifiedAt
  // sart kosup yalnizca Firestore'un onayladigi "kesin yok" durumunu yakaliyor.
  if (snapshotHeroBannersConfirmedEmpty(snapshot)) {
    return false;
  }
  if (!heroBanners || heroBanners.length === 0) return true;
  if (typeof window === 'undefined') return true;

  const isMobileViewport = window.matchMedia('(max-width: 767px)').matches;
  return heroBanners.some((banner) => (
    isMobileViewport ? isMobileOnlyHeroBanner(banner) : !isMobileOnlyHeroBanner(banner)
  ));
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

  const Home = React.memo(function Home() {
    const { addToCart, toggleFavorite } = useShopInteractionsApi();
    const { favorites } = useShopInteractionsState();
  const cachedSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const cachedHomeProducts = getSnapshotHomeProductLists(cachedSnapshot);
  const canUseCachedHomeProducts = cachedHomeProducts && canUseSnapshotHomeProductsOptimistically(cachedSnapshot);
  const [homeProductsState, setHomeProductsState] = useState<HomeProductsState>(() => ({
    deals: canUseCachedHomeProducts ? cachedHomeProducts.deals : [],
    bestSellers: canUseCachedHomeProducts ? cachedHomeProducts.bestSellers : [],
    newArrivals: canUseCachedHomeProducts ? cachedHomeProducts.newArrivals : [],
    isLoading: !canUseCachedHomeProducts,
    error: canUseCachedHomeProducts && !hasAnyHomeProduct(cachedHomeProducts) ? EMPTY_HOME_PRODUCTS_MESSAGE : null,
  }));
  const [bestSellersGateRef, shouldLoadBestSellers] = useIntersectionLoader<HTMLDivElement>('650px');
  const [newArrivalsGateRef, shouldLoadNewArrivals] = useIntersectionLoader<HTMLDivElement>('650px');
  const [testimonialsGateRef, shouldLoadTestimonials] = useIntersectionLoader<HTMLDivElement>('900px');
  const [faqsGateRef, shouldLoadFaqs] = useIntersectionLoader<HTMLDivElement>('900px');
  const [shouldLoadDeals, setShouldLoadDeals] = useState(!!canUseCachedHomeProducts);
  const [shouldLoadHeroBanners, setShouldLoadHeroBanners] = useState(false);
  const [heroReserveState, setHeroReserveState] = useState<HeroReserveState>(() => {
    if (typeof window === 'undefined') {
      return {
        shouldReserve: snapshotHasVisibleHeroBanner(cachedSnapshot),
        height: 0,
      };
    }
    const isMobile = window.matchMedia('(max-width: 767px)').matches;
    const isTablet = window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches;
    return {
      shouldReserve: snapshotHasVisibleHeroBanner(cachedSnapshot),
      height: computeHeroReservedHeight(cachedSnapshot?.heroBanners, isMobile, isTablet),
    };
  });

  // Viewport degisiminde reserved height'i yeniden hesapla; aksi halde mobile/desktop
  // gecisinde fallback ile gercek arasi mismatch zıplamaya yol acar.
  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const tabletQuery = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const sync = () => {
      const nextHeight = computeHeroReservedHeight(cachedSnapshot?.heroBanners, mediaQuery.matches, tabletQuery.matches);
      setHeroReserveState((prev) => (
        prev.height === nextHeight ? prev : { ...prev, height: nextHeight }
      ));
    };
    mediaQuery.addEventListener('change', sync);
    tabletQuery.addEventListener('change', sync);
    return () => {
      mediaQuery.removeEventListener('change', sync);
      tabletQuery.removeEventListener('change', sync);
    };
  }, [cachedSnapshot]);
  const [shouldPrioritizeDealImages, setShouldPrioritizeDealImages] = useState(false);
  const [shouldReleaseDeferredSections, setShouldReleaseDeferredSections] = useState(false);
  const {
    deals: dealsProducts,
    bestSellers: bestSellerProducts,
    newArrivals: newArrivalProducts,
    isLoading: isHomeProductsLoading,
    error: homeProductsLoadError,
  } = homeProductsState;
  const { shouldReserve: shouldReserveHeroSpace, height: reservedHeroHeight } = heroReserveState;
  const canLoadBestSellers = shouldReleaseDeferredSections && shouldLoadBestSellers;
  const canLoadNewArrivals = shouldReleaseDeferredSections && shouldLoadNewArrivals;
  const hasVisibleHomeProducts = dealsProducts.length > 0 || bestSellerProducts.length > 0 || newArrivalProducts.length > 0;
  const shouldShowHomeProductsUnavailable = !isHomeProductsLoading && !hasVisibleHomeProducts && !!homeProductsLoadError;
  const ignoreStoriesLoaded = React.useCallback(() => undefined, []);
  const latestAppliedSnapshotFreshnessRef = React.useRef(getHomepageSnapshotFreshness(cachedSnapshot));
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
      setShouldLoadDeals(true);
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
        applyHomeProductLists(filterHomeProductsByActiveDocs(products, activeProducts), freshness);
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
      const isMobile = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
      const isTablet = typeof window !== 'undefined' && window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches;
      setHeroReserveState((prev) => {
        const nextState = {
          shouldReserve: snapshotHasVisibleHeroBanner(snapshot),
          height: computeHeroReservedHeight(snapshot.heroBanners, isMobile, isTablet),
        };
        return prev.shouldReserve === nextState.shouldReserve && prev.height === nextState.height
          ? prev
          : nextState;
      });

      // Cache listener'i public snapshot bos icerikle cache'lenince
      // 'urun yok' state'ini set etmesin diye, sadece icerik VARSA uygula.
      // Bos icerikli snapshot'lara guvenmek yerine fetchFirestoreNow akisi
      // ile dogrudan urunleri yukluyoruz.
      const homeProducts = getSnapshotHomeProductLists(snapshot);
      if (homeProducts && hasAnyHomeProduct(homeProducts)) {
        applySnapshotProducts(snapshot);
      }
    });

    const refreshFirestoreSnapshot = () => {
      fetchFirestoreHomepageSnapshot()
        .then((snapshot) => {
          if (snapshot) {
            applySnapshotProducts(snapshot, { validateStaleProducts: false });
          }
        })
        .catch((err) => {
          console.warn('Guncel ana sayfa snapshot verisi okunamadi:', err);
        });
    };

    const scheduleFirestoreSnapshotRefresh = () => {
      scheduleBackgroundTask(refreshFirestoreSnapshot);
    };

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

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        const homeProducts = getSnapshotHomeProductLists(snapshot);
        const publicHasProducts = !!homeProducts && hasAnyHomeProduct(homeProducts);

        if (publicHasProducts) {
          // Public snapshot'ta urun var → normal akis.
          applySnapshotProducts(snapshot);
          if (shouldRefreshHomepageSnapshotFromFirestore(snapshot)) {
            scheduleFirestoreSnapshotRefresh();
          }
          return;
        }

        // Public snapshot bos veya icerik yok — error mesajini hemen
        // gosterme, Firestore'dan dogrudan cekmeyi dene. Public snapshot
        // 'known but empty' state'i set edip 'urun yok' mesajini tetiklemesin
        // diye burada applySnapshotProducts'i atliyoruz.
        scheduleBackgroundTask(fetchFirestoreNow);
      })
      .catch((err) => {
        console.error('Ana sayfa snapshot verisi okunurken hata:', err);
        scheduleBackgroundTask(fetchFirestoreNow);
      });

    const orchestrationCleanups: Array<() => void> = [];
    orchestrationCleanups.push(scheduleHomeDeferredSections(() => setShouldReleaseDeferredSections(true)));
    orchestrationCleanups.push(scheduleHomeHeroHydration(() => setShouldLoadHeroBanners(true)));
    orchestrationCleanups.push(scheduleHomeDealsReveal(() => {
      setShouldLoadDeals(true);
      setShouldPrioritizeDealImages(true);
    }));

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
        ogSiteName="ilen Design"
        ogUrl={HOME_CANONICAL_URL}
        twitterCard="summary_large_image"
        structuredData={HOME_STRUCTURED_DATA}
      />

      <div className="home-page-surface transition-colors duration-300">
        <div className="pt-[calc(var(--app-header-height,6rem)-1px)]">
          {shouldLoadHeroBanners ? (
            <React.Suspense fallback={<DeferredHeroBannersFallback hasStories reserveSpace={shouldReserveHeroSpace} reservedHeight={reservedHeroHeight} />}>
              <HeroBannersSection hasStories />
            </React.Suspense>
          ) : (
            <DeferredHeroBannersFallback hasStories reserveSpace={shouldReserveHeroSpace} reservedHeight={reservedHeroHeight} />
          )}

          <StoriesSection reserveHeaderSpace={false} onStoriesLoaded={ignoreStoriesLoaded} />
        </div>

        {shouldShowHomeProductsUnavailable ? (
          <HomeProductsUnavailable
            message={homeProductsLoadError || EMPTY_HOME_PRODUCTS_MESSAGE}
          />
        ) : shouldLoadDeals ? (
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
        ) : (
          <DeferredDealsSectionFallback />
        )}

        {!shouldShowHomeProductsUnavailable && (
          <>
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
          {shouldLoadTestimonials && (
            <React.Suspense fallback={null}>
              <TestimonialsSection />
            </React.Suspense>
          )}
        </div>

        <div ref={faqsGateRef}>
          {shouldLoadFaqs && (
            <React.Suspense fallback={null}>
              <FaqsSection />
            </React.Suspense>
          )}
        </div>
      </div>
    </>
  );
});

export default Home;
