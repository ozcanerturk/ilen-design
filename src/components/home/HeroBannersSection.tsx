import React, { useState, useEffect } from 'react';
import { ChevronLeftIcon as ChevronLeft, ChevronRightIcon as ChevronRight } from '../ui/InlineIcons';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import HeroBannerItem from './HeroBannerItem';
import { resolveBannerHeightValue } from './heroTemplateShared';
import {
  DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS,
  computeHeroReservedHeight,
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  onHomepageSnapshotCached,
  type HomepageHeroLayout,
  type HomepageHeroSliderSettings,
  preloadHomepageHeroImages,
  readCachedHomepageSnapshot,
  snapshotHeroBannersConfirmedEmpty,
  snapshotHeroBannersKnown,
} from '../../services/homepageSnapshot';
import {
  shouldRunAmbientMotion,
  subscribeToMotionPreferenceChange,
} from '../../utils/motionPreferences';

const HERO_AUTOPLAY_MS = 7000;
const HERO_AUTOPLAY_RESUME_DELAY_MS = 20000;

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

const HeroBannersSection: React.FC = () => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialHeroBannersRef = React.useRef<HeroBanner[]>(initialSnapshot?.heroBanners || []);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(() => initialSnapshot?.heroBanners || []);
  const [heroBannersKnown, setHeroBannersKnown] = useState<boolean>(() => snapshotHeroBannersKnown(initialSnapshot));
  // "Kesin bos" sadece Firestore onayli snapshot icin gecerli. Inline/public JSON'dan
  // gelen "known empty" durumlarinda yer ayrilmaya devam edilmeli (bk. CLS fix).
  const [heroBannersConfirmedEmpty, setHeroBannersConfirmedEmpty] = useState<boolean>(
    () => snapshotHeroBannersConfirmedEmpty(initialSnapshot)
  );
  const [heroLayout, setHeroLayout] = useState<HomepageHeroLayout>(() => initialSnapshot?.heroLayout || 'flex');
  const [heroSliderSettings, setHeroSliderSettings] = useState<HomepageHeroSliderSettings>(() =>
    initialSnapshot?.heroSliderSettings || DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS
  );
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);
  const [mountedHeroIndexes, setMountedHeroIndexes] = useState<Set<number>>(() => new Set([0]));
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(false);
  const [heroAutoplayPauseNonce, setHeroAutoplayPauseNonce] = useState(0);
  const [isLoadingBanners, setIsLoadingBanners] = useState(() => !snapshotHeroBannersKnown(initialSnapshot));
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [isTabletViewport, setIsTabletViewport] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 768px) and (max-width: 1023px)').matches
      : false
  );
  const heroSectionRef = React.useRef<HTMLElement | null>(null);
  const sliderTouchStartXRef = React.useRef<number | null>(null);
  const [isHeroInViewport, setIsHeroInViewport] = useState(() => typeof window === 'undefined');
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [allowAmbientMotion, setAllowAmbientMotion] = useState(() => shouldRunAmbientMotion());

  useEffect(() => {
    preloadHomepageHeroImages({ version: 1, heroBanners: initialHeroBannersRef.current });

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

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        const didApplyPublicSnapshot = applySnapshotBanners(snapshot);
        if (!didApplyPublicSnapshot && isMounted) {
          setIsLoadingBanners(false);
        }
        // Public snapshot tamamen bossa Firestore fallback'ine git (cold-deploy / permission edge case).
        // Aksi halde Firestore'a otomatik refresh atmiyoruz. Inline/JSON snapshot,
        // admin panelindeki "Canliya Yayinla" akisi Cloudflare build calistirdiginda tazelenir.
        // Eski "18s sonra Firestore'dan tazele" akisi visible stale->fresh swap'e neden oluyordu, kaldirildi.
        // DEV: lokal de Cloudflare deploy yok, public/homepage-snapshot.json bayat kalir
        // — admin'den yeni banner eklendiginde gozukmez. Bu yuzden dev modda her zaman
        // Firestore'dan dogrula. Production'da bu blok devre disi (import.meta.env.DEV=false).
        if (!didApplyPublicSnapshot || (snapshot?.heroBanners?.length || 0) === 0 || import.meta.env.DEV) {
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

    return () => {
      isMounted = false;
      unsubscribeSnapshotCache();
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mediaQuery = window.matchMedia('(max-width: 767px)');
    const tabletQuery = window.matchMedia('(min-width: 768px) and (max-width: 1023px)');
    const syncViewport = () => {
      setIsMobileViewport(mediaQuery.matches);
      setIsTabletViewport(tabletQuery.matches);
    };
    syncViewport();
    mediaQuery.addEventListener('change', syncViewport);
    tabletQuery.addEventListener('change', syncViewport);

    return () => {
      mediaQuery.removeEventListener('change', syncViewport);
      tabletQuery.removeEventListener('change', syncViewport);
    };
  }, []);

  useEffect(() => {
    const section = heroSectionRef.current;
    if (typeof window === 'undefined' || !section || !('IntersectionObserver' in window)) {
      setIsHeroInViewport(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsHeroInViewport(entry.isIntersecting || entry.intersectionRatio > 0),
      { rootMargin: '220px 0px', threshold: 0.01 }
    );
    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;

    const handleVisibilityChange = () => {
      setIsPageVisible(document.visibilityState === 'visible');
    };

    handleVisibilityChange();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => subscribeToMotionPreferenceChange(() => {
    setAllowAmbientMotion(shouldRunAmbientMotion());
  }), []);

  const showSkeleton = isLoadingBanners && heroBanners.length === 0;
  const mobileOnlyHeroBanners = React.useMemo(
    () => heroBanners.filter(isMobileOnlyBanner),
    [heroBanners]
  );
  const desktopHeroBanners = React.useMemo(
    () => heroBanners.filter((banner) => !isMobileOnlyBanner(banner)),
    [heroBanners]
  );
  const visibleHeroBanners = isMobileViewport ? mobileOnlyHeroBanners : desktopHeroBanners;
  const shouldUseSlider = heroLayout === 'slider' && visibleHeroBanners.length > 1;
  const activeHeroIndex = visibleHeroBanners.length > 0 ? Math.min(currentHeroIndex, visibleHeroBanners.length - 1) : 0;
  const shouldAnimateHero = isHeroInViewport && isPageVisible && allowAmbientMotion;
  const shouldRunSliderAutoplay = isPageVisible;
  const reservedHeroHeight = React.useMemo(() => {
    const computed = computeHeroReservedHeight(heroBanners, isMobileViewport, isTabletViewport);
    // computed > 0: snapshot'taki gerçek bannerHeight/mobileHeight değeri.
    // computed = 0: ya banner gelmemiş (cache yok) ya da banner var ama height
    // belirtilmemiş. Bu durumda inline minHeight VERMEMELI — wrapper'a Tailwind
    // responsive min-h class'ı verilir (h-[400px] md:h-[520px] lg:h-[560px]),
    // bu HeroBannerItem'in default heightClass'ı ile birebir aynı. Banner Firestore'dan
    // gelince ya bannerHeight inline uygulanır (CLS yok çünkü Tailwind default
    // ve gerçek bannerHeight değeri birbirine yakın range'de) ya da Tailwind default
    // kalır. fallback>computed mismatch'ini ortadan kaldırır.
    return computed;
  }, [heroBanners, isMobileViewport, isTabletViewport]);
  const useTailwindFallbackHeight = reservedHeroHeight === 0 && !heroBannersKnown;

  useEffect(() => {
    setCurrentHeroIndex(0);
    setMountedHeroIndexes(new Set([0]));
  }, [heroLayout, visibleHeroBanners.length, isMobileViewport]);

  // Staggered mount: ilk banner anında, diğerleri artan gecikmeyle mount edilir.
  // Boylece ilk render LCP'yi tetikleyen tek banner ile sinirli kalir; geri kalan
  // bannerlar agir template'ler yuklemis olsa da kullanici interaktif olduktan sonra
  // arka planda hazirlanir. Slider arrow/dot ile manuel jump yapilirsa effect altinda
  // o index hemen mount setine eklenir (asagidaki effect).
  const visibleHeroCount = visibleHeroBanners.length;
  useEffect(() => {
    if (visibleHeroCount <= 1) return undefined;
    const timers: number[] = [];
    for (let idx = 1; idx < visibleHeroCount; idx += 1) {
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
  }, [visibleHeroCount]);

  // Kullanici slider'da gezerse henuz mount edilmemis bir indexe atlamis olabilir;
  // o durumda hemen mount et ki bos slot gozukmesin.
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
      setCurrentHeroIndex((idx) => (idx + 1) % visibleHeroBanners.length);
    }, HERO_AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [shouldRunSliderAutoplay, shouldUseSlider, visibleHeroBanners.length, isAutoplayPaused]);

  useEffect(() => {
    if (!isAutoplayPaused) return;
    const resumeTimer = window.setTimeout(() => setIsAutoplayPaused(false), HERO_AUTOPLAY_RESUME_DELAY_MS);
    return () => window.clearTimeout(resumeTimer);
  }, [isAutoplayPaused, heroAutoplayPauseNonce]);

  // Sadece Firestore DOGRULANMIS "hero yok" durumunda hic render etme. Inline/public
  // snapshot'tan gelen "known empty" yetersizdir — public JSON bos deploy edilmis
  // olabilir, Firestore'da banner var olabilir; null donersek Firestore yaniti gelince
  // hero birden eklenir ve sayfa ziplar.
  if (heroBannersConfirmedEmpty && visibleHeroBanners.length === 0) return null;

  const pauseHeroAutoplayAfterInteraction = () => {
    setIsAutoplayPaused(true);
    setHeroAutoplayPauseNonce((nonce) => nonce + 1);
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

  const headerStyle: React.CSSProperties = {
    paddingTop: 'calc(var(--app-header-height, 6rem) - 1px)',
  };
  if (reservedHeroHeight > 0) {
    // KRITIK (CLS): header'in padding-top'u var(--app-header-height) kadar; box-sizing
    // border-box oldugundan min-height bu padding'i KAPSAR. reservedHeroHeight banner
    // ICERIK yuksekligidir, bu yuzden min-height = padding + bannerHeight olmali; aksi
    // halde icerik alani app-header-height kadar eksik kalip banner mount olunca hero
    // asagi buyuyordu (olculen ~175-182px). .home-hero-section CSS floor'u ile tutarli.
    headerStyle.minHeight = `calc(var(--app-header-height, 6rem) - 1px + ${reservedHeroHeight}px)`;
  }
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
        ? (idx + 1) % visibleHeroBanners.length
        : (idx - 1 + visibleHeroBanners.length) % visibleHeroBanners.length
    );
  };
  // Snapshot bilinmiyor ve henuz banner yoksa, initial-shell ile birebir ayni
  // yer ayir. Boylelikle initial-shell (320/520/560) -> Tailwind fallback ->
  // hesaplanan reservedHeroHeight gecisleri zero-shift.
  const headerFallbackHeightClass = useTailwindFallbackHeight
    ? 'min-h-[320px] md:min-h-[520px] lg:min-h-[560px]'
    : '';
  return (
    <section className="home-hero-section border-b-0 p-0 transition-colors duration-300">
      <header
        ref={heroSectionRef}
        className={`px-0 w-full overflow-visible ${headerFallbackHeightClass}`}
        style={headerStyle}
      >
      <div className="flex flex-wrap gap-3">
        {showSkeleton ? (
          [{ id: 'skeleton-1', width: 'full' }].map((banner, idx) => {
            // Skeleton'da Tailwind h-class kullanma (gerçek banner geldiğinde
            // h:560 → bannerHeight:420 gibi mismatch'ler shift yaratiyor). Sadece
            // reservedHeroHeight varsa onunla minHeight ver; yoksa parent header
            // zaten min-h responsive class ile yer ayirmis durumda.
            const widthClass = getBannerShellWidthClass(banner);
            const skeletonStyle: React.CSSProperties = reservedHeroHeight > 0
              ? { minHeight: `${reservedHeroHeight}px` }
              : {};
            return (
              <div
                key={`skeleton-${banner.id || idx}`}
                className={`${widthClass} bg-transparent animate-pulse`}
                style={skeletonStyle}
              />
            );
          })
        ) : shouldUseSlider ? (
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
                {visibleHeroBanners.map((banner, idx) => {
                  // Slider banner wrapper'i, ic HeroBannerItem (lazy template) henuz
                  // mount olmadan once de yer ayirmali. Aksi halde dispatcher chunk +
                  // template chunk inerken parent height: 0 -> 560px atlamasi CLS yaratir.
                  // Fallback yukseklikler initial-shell + dispatcher heightClass ile birebir
                  // ayni (320/520/560), zero-shift.
                  const bannerHeightStyle: React.CSSProperties = {
                    '--hero-desktop-height': resolveBannerHeightValue(banner.bannerHeight, 560) || '560px',
                  } as React.CSSProperties;
                  const isActiveSlide = idx === activeHeroIndex;
                  return (
                    <div
                      key={banner.id}
                      className="w-full shrink-0 min-h-[320px] md:min-h-[520px] lg:min-h-[var(--hero-desktop-height,560px)]"
                      style={bannerHeightStyle}
                      // inert: aria-hidden + tabindex=-1 yerine tek atom — Lighthouse'in
                      // 'aria-hidden-focus' uyarisini cozer. Aktif slide'da kaldirilir.
                      inert={!isActiveSlide}
                      aria-hidden={isActiveSlide ? undefined : true}
                    >
                      {mountedHeroIndexes.has(idx) ? (
                        <HeroBannerItem
                          banner={{ ...banner, width: 'full' }}
                          isFirst={idx === activeHeroIndex}
                          idx={idx}
                          isSliderActive={idx === activeHeroIndex}
                          sliderAnimationKey={`${banner.id}-${activeHeroIndex}`}
                          shouldAnimateMedia={shouldAnimateHero}
                        />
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
                setCurrentHeroIndex((idx) => (idx - 1 + visibleHeroBanners.length) % visibleHeroBanners.length);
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
                setCurrentHeroIndex((idx) => (idx + 1) % visibleHeroBanners.length);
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
                  {activeHeroIndex + 1}/{visibleHeroBanners.length}
                </div>
                <div className="absolute bottom-5 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-2 md:flex">
                  {visibleHeroBanners.map((banner, idx) => (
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
        ) : visibleHeroBanners.map((banner, idx) => (
          mountedHeroIndexes.has(idx) ? (
            <HeroBannerItem
              key={banner.id}
              banner={banner}
              isFirst={idx === 0 && visibleHeroBanners.length > 1}
              idx={idx}
              shouldAnimateMedia={shouldAnimateHero}
            />
          ) : (
            <div key={banner.id} aria-hidden="true" />
          )
        ))}
      </div>
    </header>
    </section>
  );
};

export default HeroBannersSection;
