'use client';

// 'use client': bu component useState/useEffect (slider/autoplay/IO) kullanir ve
// artik page.tsx (server component) tarafindan DOGRUDAN import ediliyor. Client
// component'ler de SSR edilir — Next once server'da HTML uretir (LCP gorseli +
// baslik ham HTML'de) sonra tarayicida hydrate eder. Tam istedigimiz: server-paint
// + post-hydration interaktivite.
import React, { useState, useEffect } from 'react';
import { ChevronLeftIcon as ChevronLeft, ChevronRightIcon as ChevronRight } from '../ui/InlineIcons';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import HeroBannerItem from './HeroBannerItem';
import {
  HeroDeferImagesContext,
  resolveBannerHeightValue,
  type HeroImageLoadingPolicy,
} from './heroTemplateShared';
import { runAfterCriticalPaint } from '../../utils/runAfterCriticalPaint';
import {
  DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS,
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  onHomepageSnapshotCached,
  type HomepageHeroLayout,
  type HomepageHeroSliderSettings,
  preloadHomepageHeroImages,
  snapshotHeroBannersConfirmedEmpty,
  snapshotHeroBannersKnown,
} from '../../services/homepageSnapshot';
import {
  shouldRunAmbientMotion,
  subscribeToMotionPreferenceChange,
} from '../../utils/motionPreferences';

const HERO_AUTOPLAY_MS = 7000;
const HERO_AUTOPLAY_RESUME_DELAY_MS = 20000;
// Seed'li (SSR) acilista snapshot tazeleme fetch'inin geciktirilmesi: LCP/hydration
// penceresinde ~30KB'lik homepage-snapshot.json istegi bant genisligi icin LCP
// gorseliyle yarismasin. Kritik paint sonrasi idle'da calisir.
const HERO_SNAPSHOT_REFRESH_DELAY_MS = 2600;

// Set bazli gorsel yukleme policy'leri (sabit referanslar -> gereksiz re-render yok).
// hiddenViewportMedia = setin CSS ile GIZLI oldugu viewport; ilk banner'in eager
// LCP gorseli o viewport'ta bos <source> ile sifir maliyetli olur.
// page.tsx'teki media-scoped <link rel=preload> degerleriyle ayni esikler (767/768).
const HERO_DESKTOP_SET_POLICY: HeroImageLoadingPolicy = {
  deferPriorityImages: true,
  hiddenViewportMedia: '(max-width: 767px)',
};
const HERO_MOBILE_SET_POLICY: HeroImageLoadingPolicy = {
  deferPriorityImages: true,
  hiddenViewportMedia: '(min-width: 768px)',
};
const HERO_DESKTOP_SET_FIRST_BANNER_POLICY: HeroImageLoadingPolicy = {
  ...HERO_DESKTOP_SET_POLICY,
  deferPriorityImages: false,
};
const HERO_MOBILE_SET_FIRST_BANNER_POLICY: HeroImageLoadingPolicy = {
  ...HERO_MOBILE_SET_POLICY,
  deferPriorityImages: false,
};

const isMobileOnlyBanner = (banner: HeroBanner) => {
  const value = (banner as { showOnlyOnMobile?: unknown }).showOnlyOnMobile;
  return value === true || value === 'true';
};

const isShallowArrayEqual = (current: unknown, next: unknown): boolean => {
  if (current === next) return true;
  if (!Array.isArray(current) || !Array.isArray(next)) return false;
  if (current.length !== next.length) return false;
  for (let index = 0; index < current.length; index += 1) {
    const a = current[index];
    const b = next[index];
    if (a === b) continue;
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const aKeys = Object.keys(a as Record<string, unknown>);
      const bKeys = Object.keys(b as Record<string, unknown>);
      if (aKeys.length !== bKeys.length) return false;
      for (const key of aKeys) {
        if (!Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) {
          return false;
        }
      }
      continue;
    }
    return false;
  }
  return true;
};

const isHeroBannerFieldEqual = (current: unknown, next: unknown): boolean => {
  if (Object.is(current, next)) return true;
  if (Array.isArray(current) || Array.isArray(next)) return isShallowArrayEqual(current, next);
  return false;
};

const areHeroBannersEqual = (current: HeroBanner[], next: HeroBanner[]) => {
  if (current === next) return true;
  if (current.length !== next.length) return false;

  for (let index = 0; index < current.length; index += 1) {
    const banner = current[index];
    const nextBanner = next[index];
    if (!nextBanner) return false;
    if (banner.id !== nextBanner.id) return false;
    if ((banner.order || 0) !== (nextBanner.order || 0)) return false;
    if (isMobileOnlyBanner(banner) !== isMobileOnlyBanner(nextBanner)) return false;

    const currentRecord = banner as unknown as Record<string, unknown>;
    const nextRecord = nextBanner as unknown as Record<string, unknown>;
    const currentKeys = Object.keys(currentRecord);
    const nextKeys = Object.keys(nextRecord);
    if (currentKeys.length !== nextKeys.length) return false;

    for (const key of currentKeys) {
      if (!isHeroBannerFieldEqual(currentRecord[key], nextRecord[key])) return false;
    }
  }
  return true;
};

// Cihaza gore gosterilecek banner seti — SAF fonksiyon (window YOK), bu yuzden
// server ve client-ilk-render birebir ayni sonucu verir (hydration mismatch yok).
// KULLANICI GEREKSINIMI: hicbir cihazda bos hero kalmamali (her zaman >=1 banner).
//   - Mobil: showOnlyOnMobile banner'lar; hic yoksa desktop banner'lara DUS.
//   - Desktop/Tablet: showOnlyOnMobile OLMAYAN banner'lar; hic yoksa mobil-only'ye DUS.
// Hangi setin gercekten gosterilecegi CSS responsive gorunurluk ile belirlenir
// (mobil wrapper flex md:hidden, desktop wrapper hidden md:flex) — JS degil.
const selectDesktopBanners = (banners: HeroBanner[]): HeroBanner[] => {
  const desktop = banners.filter((banner) => !isMobileOnlyBanner(banner));
  if (desktop.length > 0) return desktop;
  return banners.filter(isMobileOnlyBanner);
};

const selectMobileBanners = (banners: HeroBanner[]): HeroBanner[] => {
  const mobileOnly = banners.filter(isMobileOnlyBanner);
  if (mobileOnly.length > 0) return mobileOnly;
  return banners.filter((banner) => !isMobileOnlyBanner(banner));
};

const getBannerShellWidthClass = (banner: Partial<HeroBanner>) => {
  if (banner.width && banner.width !== 'auto') {
    if (banner.width === '1/4') return `w-full md:w-[calc(50%-6px)] lg:w-[calc(25%-9px)]`;
    if (banner.width === '1/3') return `w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333333%-8px)]`;
    if (banner.width === '1/2') return `w-full md:w-[calc(50%-6px)] lg:w-[calc(50%-6px)]`;
    if (banner.width === '2/3') return `w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666667%-6px)]`;
    if (banner.width === '3/4') return `w-full md:w-[calc(50%-6px)] lg:w-[calc(75%-4px)]`;
    if (banner.width === 'full') return `w-full`;
  }
  return 'w-full md:w-[calc(50%-6px)] lg:flex-1 lg:min-w-[300px]';
};

interface HeroBannerSetProps {
  banners: HeroBanner[];
  heroLayout: HomepageHeroLayout;
  heroSliderSettings: HomepageHeroSliderSettings;
  /** Hangi cihaz seti — sadece IntersectionObserver/loglama icin; render'i etkilemez. */
  isPageVisible: boolean;
  allowAmbientMotion: boolean;
  /** Ilk banner'in LCP gorselini eager yapan policy (set'in gizli-viewport media'siyla). */
  firstBannerPolicy: HeroImageLoadingPolicy;
}

// Bir banner setini (mobil veya desktop) slider ya da flex olarak render eder.
// Kendi currentHeroIndex / mountedHeroIndexes / autoplay state'ini tutar.
// KRITIK (hydration): ilk render DETERMINISTIK — currentHeroIndex=0, sadece
// index 0 mount, autoplay/stagger/IO yalnizca mount SONRASI effect'lerde calisir.
// Boylece SSR HTML'i ile client-ilk-render birebir esit olur.
const HeroBannerSet: React.FC<HeroBannerSetProps> = ({
  banners,
  heroLayout,
  heroSliderSettings,
  isPageVisible,
  allowAmbientMotion,
  firstBannerPolicy,
}) => {
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);
  const [mountedHeroIndexes, setMountedHeroIndexes] = useState<Set<number>>(() => new Set([0]));
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
  const [heroAutoplayPauseNonce, setHeroAutoplayPauseNonce] = useState(0);
  const setSectionRef = React.useRef<HTMLDivElement | null>(null);
  const sliderTouchStartXRef = React.useRef<number | null>(null);
  // Ilk render SSR ile esit olmali: server'da viewport bilinmez -> false.
  // Gercek deger mount sonrasi IntersectionObserver effect'inden gelir.
  const [isInViewport, setIsInViewport] = useState(false);

  const shouldUseSlider = heroLayout === 'slider' && banners.length > 1;
  const activeHeroIndex = banners.length > 0 ? Math.min(currentHeroIndex, banners.length - 1) : 0;
  const shouldAnimateHero = isInViewport && isPageVisible && allowAmbientMotion;
  const shouldRunSliderAutoplay = isPageVisible;

  useEffect(() => {
    const section = setSectionRef.current;
    if (typeof window === 'undefined' || !section || !('IntersectionObserver' in window)) {
      setIsInViewport(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setIsInViewport(entry.isIntersecting || entry.intersectionRatio > 0),
      { rootMargin: '220px 0px', threshold: 0.01 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setCurrentHeroIndex(0);
    setMountedHeroIndexes(new Set([0]));
  }, [heroLayout, banners.length]);

  // Staggered mount: ilk banner aninda, digerleri artan gecikmeyle mount edilir.
  useEffect(() => {
    if (banners.length <= 1) return undefined;
    const timers: number[] = [];
    for (let idx = 1; idx < banners.length; idx += 1) {
      const delayMs = Math.min(idx, 5) * 1000;
      const capturedIdx = idx;
      const timerId = window.setTimeout(() => {
        setMountedHeroIndexes((prev) => {
          if (prev.has(capturedIdx)) return prev;
          const next = new Set(prev);
          next.add(capturedIdx);
          return next;
        });
      }, delayMs);
      timers.push(timerId);
    }
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, [banners.length]);

  // Kullanici henuz mount edilmemis bir indexe atlamis olabilir; hemen mount et.
  useEffect(() => {
    setMountedHeroIndexes((prev) => {
      if (prev.has(currentHeroIndex)) return prev;
      const next = new Set(prev);
      next.add(currentHeroIndex);
      return next;
    });
  }, [currentHeroIndex]);

  useEffect(() => {
    if (!shouldUseSlider || !shouldRunSliderAutoplay || isAutoplayPaused) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setCurrentHeroIndex((idx) => (idx + 1) % banners.length);
    }, HERO_AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [shouldRunSliderAutoplay, shouldUseSlider, banners.length, isAutoplayPaused]);

  useEffect(() => {
    if (!isAutoplayPaused) return;
    const resumeTimer = window.setTimeout(() => setIsAutoplayPaused(false), HERO_AUTOPLAY_RESUME_DELAY_MS);
    return () => window.clearTimeout(resumeTimer);
  }, [isAutoplayPaused, heroAutoplayPauseNonce]);

  const pauseHeroAutoplayAfterInteraction = () => {
    setIsAutoplayPaused(true);
    setHeroAutoplayPauseNonce((nonce) => nonce + 1);
  };

  const handleSliderTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    sliderTouchStartXRef.current = event.touches[0]?.clientX ?? null;
  };
  const handleSliderTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const startX = sliderTouchStartXRef.current;
    sliderTouchStartXRef.current = null;
    const endX = event.changedTouches[0]?.clientX;
    if (startX == null || endX == null) return;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) < 48) return;
    pauseHeroAutoplayAfterInteraction();
    setCurrentHeroIndex((idx) =>
      deltaX < 0
        ? (idx + 1) % banners.length
        : (idx - 1 + banners.length) % banners.length
    );
  };

  if (banners.length === 0) return null;

  return (
    <div ref={setSectionRef} className="flex flex-wrap gap-3">
      {shouldUseSlider ? (
        <div className="relative w-full overflow-visible">
          <div
            className="relative w-full touch-pan-y overflow-hidden"
            onTouchStart={handleSliderTouchStart}
            onTouchEnd={handleSliderTouchEnd}
          >
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeHeroIndex * 100}%)` }}
            >
              {banners.map((banner, idx) => {
                // Slider banner wrapper'i, ic HeroBannerItem mount olmadan once de
                // yer ayirmali. Fallback yukseklikler dispatcher heightClass ile ayni
                // (320/520/560) -> zero-shift.
                const bannerHeightStyle: React.CSSProperties = {
                  '--hero-desktop-height': resolveBannerHeightValue(banner.bannerHeight, 560) || '560px',
                } as React.CSSProperties;
                const isActiveSlide = idx === activeHeroIndex;
                return (
                  <div
                    key={banner.id}
                    className="w-full shrink-0 min-h-[320px] md:min-h-[520px] lg:min-h-[var(--hero-desktop-height,560px)]"
                    style={bannerHeightStyle}
                    inert={!isActiveSlide}
                    aria-hidden={isActiveSlide ? undefined : true}
                  >
                    {mountedHeroIndexes.has(idx) ? (
                      idx === 0 ? (
                        <HeroDeferImagesContext.Provider value={firstBannerPolicy}>
                          <HeroBannerItem
                            banner={{ ...banner, width: 'full' }}
                            isFirst={idx === activeHeroIndex}
                            idx={idx}
                            isSliderActive={idx === activeHeroIndex}
                            sliderAnimationKey={`${banner.id}-${activeHeroIndex}`}
                            shouldAnimateMedia={shouldAnimateHero}
                          />
                        </HeroDeferImagesContext.Provider>
                      ) : (
                        <HeroBannerItem
                          banner={{ ...banner, width: 'full' }}
                          isFirst={idx === activeHeroIndex}
                          idx={idx}
                          isSliderActive={idx === activeHeroIndex}
                          sliderAnimationKey={`${banner.id}-${activeHeroIndex}`}
                          shouldAnimateMedia={shouldAnimateHero}
                        />
                      )
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
          {heroSliderSettings.showArrows && (
            <>
              <button
                type="button"
                aria-label="Önceki hero"
                onClick={() => {
                  pauseHeroAutoplayAfterInteraction();
                  setCurrentHeroIndex((idx) => (idx - 1 + banners.length) % banners.length);
                }}
                className="hero-banner-arrow absolute lg:left-6 top-1/2 z-30 hidden lg:flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-md backdrop-blur-md transition-transform"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                aria-label="Sonraki hero"
                onClick={() => {
                  pauseHeroAutoplayAfterInteraction();
                  setCurrentHeroIndex((idx) => (idx + 1) % banners.length);
                }}
                className="hero-banner-arrow absolute lg:right-6 top-1/2 z-30 hidden lg:flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/15 text-white shadow-md backdrop-blur-md transition-transform"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}
          {heroSliderSettings.showDots && (
            <>
              <div
                className="absolute right-3 top-3 z-30 rounded-full bg-black/25 px-2.5 py-1 text-xs font-semibold tabular-nums text-white backdrop-blur-md md:hidden"
                aria-hidden="true"
              >
                {activeHeroIndex + 1}/{banners.length}
              </div>
              <div className="absolute bottom-5 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-2 md:flex">
                {banners.map((banner, idx) => (
                  <button
                    key={`dot-${banner.id}`}
                    type="button"
                    aria-label={`${idx + 1}. hero`}
                    onClick={() => {
                      pauseHeroAutoplayAfterInteraction();
                      setCurrentHeroIndex(idx);
                    }}
                    className={`h-1.5 cursor-pointer rounded-full transition-all hover:opacity-80 ${idx === activeHeroIndex ? 'w-9 bg-white' : 'w-2 bg-white/50 hover:bg-white/75'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        banners.map((banner, idx) => (
          mountedHeroIndexes.has(idx) ? (
            idx === 0 ? (
              <HeroDeferImagesContext.Provider key={banner.id} value={firstBannerPolicy}>
                <HeroBannerItem
                  banner={banner}
                  isFirst={banners.length > 1}
                  idx={idx}
                  shouldAnimateMedia={shouldAnimateHero}
                />
              </HeroDeferImagesContext.Provider>
            ) : (
              <HeroBannerItem
                key={banner.id}
                banner={banner}
                isFirst={false}
                idx={idx}
                shouldAnimateMedia={shouldAnimateHero}
              />
            )
          ) : (
            <div key={banner.id} aria-hidden="true" />
          )
        ))
      )}
    </div>
  );
};

export interface HeroBannersSectionProps {
  // Server-render seed'leri (page.tsx build-time snapshot'tan gecirir).
  // KRITIK: bu prop'lar SSR HTML'ini ve client-ilk-render'i BIREBIR esitler
  // (ayni build JSON) -> hydration mismatch yok. Mount sonrasi snapshot effect'i
  // degerleri tazeler (post-hydration serbest).
  initialBanners?: HeroBanner[];
  initialHeroLayout?: HomepageHeroLayout;
  initialHeroSliderSettings?: HomepageHeroSliderSettings;
  initialHeroBannersKnown?: boolean;
}

const HeroBannersSection: React.FC<HeroBannersSectionProps> = ({
  initialBanners,
  initialHeroLayout,
  initialHeroSliderSettings,
  initialHeroBannersKnown,
}) => {
  // KRITIK (#418): initial state RENDER'da localStorage/inline okumaz; SADECE
  // server'in de gordugu prop seed'lerini kullanir. Boylece SSR === client-ilk-render.
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(() => initialBanners ?? []);
  const [heroBannersKnown, setHeroBannersKnown] = useState<boolean>(() => initialHeroBannersKnown === true);
  const [heroBannersConfirmedEmpty, setHeroBannersConfirmedEmpty] = useState<boolean>(false);
  const [heroLayout, setHeroLayout] = useState<HomepageHeroLayout>(() => initialHeroLayout ?? 'flex');
  const [heroSliderSettings, setHeroSliderSettings] = useState<HomepageHeroSliderSettings>(
    () => initialHeroSliderSettings ?? DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS
  );
  const [isLoadingBanners, setIsLoadingBanners] = useState(() => initialHeroBannersKnown !== true);

  // Sayfa gorunurlugu + ambient motion: ilk render SABIT degerlerle (server ile esit),
  // gercek degerler mount effect'lerinde uygulanir.
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [allowAmbientMotion, setAllowAmbientMotion] = useState(true);

  // Mount SONRASI: snapshot'tan banner/layout/slider ayarlarini tazele (post-hydration).
  useEffect(() => {
    let isMounted = true;
    const applySnapshotBanners = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !snapshot) return false;
      setHeroLayout(snapshot.heroLayout || 'flex');
      setHeroSliderSettings(snapshot.heroSliderSettings || DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS);
      const nextHeroBanners = snapshot.heroBanners || [];
      preloadHomepageHeroImages(snapshot);
      setHeroBanners((prev) => areHeroBannersEqual(prev, nextHeroBanners) ? prev : nextHeroBanners);
      if (snapshotHeroBannersKnown(snapshot)) {
        setHeroBannersKnown(true);
      }
      if (snapshotHeroBannersConfirmedEmpty(snapshot)) {
        setHeroBannersConfirmedEmpty(true);
      } else if (nextHeroBanners.length > 0) {
        setHeroBannersConfirmedEmpty(false);
      }
      setIsLoadingBanners(false);
      return true;
    };

    const unsubscribeSnapshotCache = onHomepageSnapshotCached((snapshot) => {
      applySnapshotBanners(snapshot);
    });

    const startSnapshotRefresh = () => {
      fetchPublicHomepageSnapshot()
        .then((snapshot) => {
          const didApplyPublicSnapshot = applySnapshotBanners(snapshot);
          if (!didApplyPublicSnapshot && isMounted) {
            setIsLoadingBanners(false);
          }
          // Public snapshot tamamen bossa Firestore fallback'ine git (cold-deploy edge case).
          // DEV: lokal de Cloudflare deploy yok, public snapshot bayat kalir -> her zaman dogrula.
          if (!didApplyPublicSnapshot || (snapshot?.heroBanners?.length || 0) === 0 || process.env.NODE_ENV !== 'production') {
            return fetchFirestoreHomepageSnapshot(true).then((firestoreSnapshot) => {
              applySnapshotBanners(firestoreSnapshot);
            });
          }
          return undefined;
        })
        .catch((err) => {
          console.error('Hero bannerlar yüklenirken hata:', err);
          if (isMounted) setIsLoadingBanners(false);
        });
    };

    // PERF (mobil LCP): SSR seed'i doluysa tazeleme fetch'i kritik degil; LCP/hydration
    // penceresinde bant genisligini LCP gorseliyle yaristirmamak icin idle'a ertele.
    // Seed yoksa (bos/bozuk snapshot fallback'i) eski davranis: hemen fetch et.
    const hasServerSeed = (initialBanners?.length ?? 0) > 0 && initialHeroBannersKnown === true;
    const cancelDeferredRefresh = hasServerSeed
      ? runAfterCriticalPaint(startSnapshotRefresh, HERO_SNAPSHOT_REFRESH_DELAY_MS)
      : (startSnapshotRefresh(), undefined);

    return () => {
      isMounted = false;
      cancelDeferredRefresh?.();
      unsubscribeSnapshotCache();
    };
    // initialBanners/initialHeroBannersKnown RSC seed'leri — mount sonrasi degismez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleVisibilityChange = () => setIsPageVisible(document.visibilityState === 'visible');
    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    setAllowAmbientMotion(shouldRunAmbientMotion());
    return subscribeToMotionPreferenceChange(() => {
      setAllowAmbientMotion(shouldRunAmbientMotion());
    });
  }, []);

  const desktopBanners = React.useMemo(() => selectDesktopBanners(heroBanners), [heroBanners]);
  const mobileBanners = React.useMemo(() => selectMobileBanners(heroBanners), [heroBanners]);
  const showSkeleton = isLoadingBanners && heroBanners.length === 0;

  // Sadece Firestore DOGRULANMIS "hero yok" durumunda hic render etme. Inline/public
  // snapshot'tan gelen "known empty" yetersizdir.
  if (heroBannersConfirmedEmpty && heroBanners.length === 0) return null;

  const headerStyle: React.CSSProperties = {
    paddingTop: 'calc(var(--app-header-height, 6rem) - 1px)',
  };

  // Snapshot bilinmiyor ve henuz banner yoksa, initial-shell ile birebir ayni
  // yer ayir (320/520/560) — CLS floor. Bilindiyse per-banner Tailwind min-h yeterli.
  const headerFallbackHeightClass = !heroBannersKnown
    ? 'min-h-[320px] md:min-h-[520px] lg:min-h-[560px]'
    : '';

  return (
    <section className="home-hero-section border-b-0 p-0 transition-colors duration-300">
      <header
        className={`px-0 w-full overflow-visible ${headerFallbackHeightClass}`}
        style={headerStyle}
      >
        {showSkeleton ? (
          <div className="flex flex-wrap gap-3">
            <div
              className={`${getBannerShellWidthClass({ width: 'full' })} bg-transparent animate-pulse min-h-[320px] md:min-h-[520px] lg:min-h-[560px]`}
            />
          </div>
        ) : (
          /* KRITIK (capraz-viewport gorsel israfi): mobil + desktop setleri AYNI
             ANDA render edilir, biri CSS ile gizlenir. Tarayici display:none icindeki
             loading=lazy gorseli INDIRMEZ (deneyle dogrulandi), eager olani indirir.
             Her set kendi policy'siyle sarilir: ilk banner'in LCP gorseli EAGER +
             fetchpriority=high (lazy render-delay cezasi yok), gizli viewport'a
             bos <source> (hiddenViewportMedia) verildigi icin yine indirilmez.
             Diger banner'lar defer -> lazy. bkz heroTemplateShared HeroImageLoadingPolicy. */
          <>
            {/* Desktop / Tablet seti: md ve uzeri gorunur (CSS, JS degil). */}
            <div className="hidden md:block">
              <HeroDeferImagesContext.Provider value={HERO_DESKTOP_SET_POLICY}>
                <HeroBannerSet
                  banners={desktopBanners}
                  heroLayout={heroLayout}
                  heroSliderSettings={heroSliderSettings}
                  isPageVisible={isPageVisible}
                  allowAmbientMotion={allowAmbientMotion}
                  firstBannerPolicy={HERO_DESKTOP_SET_FIRST_BANNER_POLICY}
                />
              </HeroDeferImagesContext.Provider>
            </div>
            {/* Mobil seti: md altinda gorunur (CSS, JS degil). */}
            <div className="block md:hidden">
              <HeroDeferImagesContext.Provider value={HERO_MOBILE_SET_POLICY}>
                <HeroBannerSet
                  banners={mobileBanners}
                  heroLayout={heroLayout}
                  heroSliderSettings={heroSliderSettings}
                  isPageVisible={isPageVisible}
                  allowAmbientMotion={allowAmbientMotion}
                  firstBannerPolicy={HERO_MOBILE_SET_FIRST_BANNER_POLICY}
                />
              </HeroDeferImagesContext.Provider>
            </div>
          </>
        )}
      </header>
    </section>
  );
};

export default HeroBannersSection;
