import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LazyMotion, domAnimation } from 'framer-motion';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import HeroBannerItem from './HeroBannerItem';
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
  snapshotHeroBannersKnown,
} from '../../services/homepageSnapshot';

interface HeroBannersSectionProps {
  hasStories?: boolean;
}

const isMobileOnlyBanner = (banner: HeroBanner) => {
  const value = (banner as { showOnlyOnMobile?: unknown }).showOnlyOnMobile;
  return value === true || value === 'true';
};

const areHeroBannersEqual = (current: HeroBanner[], next: HeroBanner[]) =>
  current.length === next.length &&
  current.every((banner, index) => {
    const nextBanner = next[index];
    if (!nextBanner) return false;

    return (
      banner.id === nextBanner?.id &&
      (banner.order || 0) === (nextBanner.order || 0) &&
      isMobileOnlyBanner(banner) === isMobileOnlyBanner(nextBanner) &&
      JSON.stringify(banner) === JSON.stringify(nextBanner)
    );
  });

const HeroBannersSection: React.FC<HeroBannersSectionProps> = ({ hasStories = false }) => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const initialHeroBannersRef = React.useRef<HeroBanner[]>(initialSnapshot?.heroBanners || []);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(() => initialSnapshot?.heroBanners || []);
  const [heroBannersKnown, setHeroBannersKnown] = useState<boolean>(() => snapshotHeroBannersKnown(initialSnapshot));
  const [heroLayout, setHeroLayout] = useState<HomepageHeroLayout>(() => initialSnapshot?.heroLayout || 'flex');
  const [heroSliderSettings, setHeroSliderSettings] = useState<HomepageHeroSliderSettings>(() =>
    initialSnapshot?.heroSliderSettings || DEFAULT_HOMEPAGE_HERO_SLIDER_SETTINGS
  );
  const [currentHeroIndex, setCurrentHeroIndex] = useState(0);
  const [isLoadingBanners, setIsLoadingBanners] = useState(() => !snapshotHeroBannersKnown(initialSnapshot));
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const heroSectionRef = React.useRef<HTMLElement | null>(null);
  const [isHeroInViewport, setIsHeroInViewport] = useState(() => typeof window === 'undefined');
  const [isPageVisible, setIsPageVisible] = useState(() =>
    typeof document === 'undefined' || document.visibilityState === 'visible'
  );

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
      setIsLoadingBanners(false);
      return true;
    };

    const unsubscribeSnapshotCache = onHomepageSnapshotCached((snapshot) => {
      applySnapshotBanners(snapshot);
    });

    fetchPublicHomepageSnapshot()
      .then((snapshot) => {
        if (!applySnapshotBanners(snapshot) && isMounted) {
          setIsLoadingBanners(false);
        }
        return fetchFirestoreHomepageSnapshot(true);
      })
      .then((snapshot) => {
        applySnapshotBanners(snapshot);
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
    const syncViewport = () => setIsMobileViewport(mediaQuery.matches);
    syncViewport();
    mediaQuery.addEventListener('change', syncViewport);

    return () => {
      mediaQuery.removeEventListener('change', syncViewport);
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
  const shouldAnimateHero = isHeroInViewport && isPageVisible;
  const reservedHeroHeight = React.useMemo(() => {
    const computed = computeHeroReservedHeight(heroBanners, isMobileViewport);
    if (computed > 0) return computed;
    // Snapshot net bilmiyorsa konservatif default ile yer ayir; boylece veri
    // gec gelse bile sayfa zıplamasin. heroBannersKnown=true ise zaten
    // yukarida 'return null' tetiklenmis olur.
    if (!heroBannersKnown) return isMobileViewport ? 400 : 560;
    return 0;
  }, [heroBanners, heroBannersKnown, isMobileViewport]);

  useEffect(() => {
    setCurrentHeroIndex(0);
  }, [heroLayout, visibleHeroBanners.length, isMobileViewport]);

  useEffect(() => {
    if (!shouldUseSlider || !shouldAnimateHero || heroSliderSettings.autoplayEnabled === false) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setCurrentHeroIndex((idx) => (idx + 1) % visibleHeroBanners.length);
    }, heroSliderSettings.autoplayMs);

    return () => window.clearInterval(timer);
  }, [heroSliderSettings.autoplayEnabled, heroSliderSettings.autoplayMs, shouldAnimateHero, shouldUseSlider, visibleHeroBanners.length]);

  // Snapshot hero banner durumunu net biliyorsa ve hic banner yoksa: hic render etme.
  // Bilmiyorsa: skeleton + min-height ile yer ayir (Firestore yaniti gelene kadar
  // sayfa zıplamasin diye). Yanit geldiginde ya gercek banner cizilir ya da
  // heroBannersKnown=true olunca üstteki null guard tetiklenir.
  if (heroBannersKnown && visibleHeroBanners.length === 0) return null;

  const getBannerShellClass = (banner: Partial<HeroBanner>, idx: number) => {
    const isFirst = idx === 0;
    const isLeadBanner = idx === 0;
    let widthClass = isFirst ? 'w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666%-6px)]' : 'w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333%-6px)]';
    if (banner.width && banner.width !== 'auto') {
      if (banner.width === '1/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(25%-9px)]`; }
      else if (banner.width === '1/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(33.333333%-8px)]`; }
      else if (banner.width === '1/2') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(50%-6px)]`; }
      else if (banner.width === '2/3') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(66.666667%-6px)]`; }
      else if (banner.width === '3/4') { widthClass = `w-full md:w-[calc(50%-6px)] lg:w-[calc(75%-4px)]`; }
      else if (banner.width === 'full') { widthClass = `w-full`; }
    } else if (!banner.width || banner.width === 'auto') {
      widthClass = 'w-full md:w-[calc(50%-6px)] lg:flex-1 lg:min-w-[300px]';
    }
    return `${widthClass} ${isLeadBanner ? 'h-[400px]' : 'h-[350px]'} md:h-[420px] lg:h-[560px]`;
  };

  const headerStyle: React.CSSProperties = {
    paddingTop: hasStories ? 8 : 'calc(var(--app-header-height, 112px) + 12px)',
  };
  if (reservedHeroHeight > 0) {
    headerStyle.minHeight = `${reservedHeroHeight}px`;
  }

  return (
    <section className="bg-stone-100 border-b-[0.5px] border-stone-200/60 pb-2 transition-colors duration-300">
      <header
        ref={heroSectionRef}
        className="px-4 sm:px-6 lg:px-8 xl:px-0 max-w-7xl mx-auto w-full overflow-hidden"
        style={headerStyle}
      >
      <LazyMotion features={domAnimation}>
      <div className="flex flex-wrap gap-3">
        {showSkeleton ? (
          [{ id: 'skeleton-1', width: 'full' }].map((banner, idx) => {
            const skeletonStyle: React.CSSProperties = reservedHeroHeight > 0
              ? { minHeight: `${reservedHeroHeight}px` }
              : {};
            return (
              <div
                key={`skeleton-${banner.id || idx}`}
                className={`${getBannerShellClass(banner, idx)} bg-transparent animate-pulse rounded-2xl`}
                style={skeletonStyle}
              />
            );
          })
        ) : shouldUseSlider ? (
          <div className="relative w-full overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeHeroIndex * 100}%)` }}
            >
              {visibleHeroBanners.map((banner, idx) => (
                <div key={banner.id} className="w-full shrink-0">
                  <HeroBannerItem
                    banner={{ ...banner, width: 'full' }}
                    isFirst
                    idx={0}
                    isSliderActive={idx === activeHeroIndex && shouldAnimateHero}
                    sliderAnimationKey={`${banner.id}-${activeHeroIndex}`}
                    shouldAnimateMedia={shouldAnimateHero}
                  />
                </div>
              ))}
            </div>
            {heroSliderSettings.showArrows && (
              <>
            <button
              type="button"
              aria-label="Önceki hero"
              onClick={() => setCurrentHeroIndex((idx) => (idx - 1 + visibleHeroBanners.length) % visibleHeroBanners.length)}
              className="absolute left-4 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-md transition-colors hover:border-[#0a261d] hover:bg-[#0a261d] hover:text-[#D4AF37]"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              aria-label="Sonraki hero"
              onClick={() => setCurrentHeroIndex((idx) => (idx + 1) % visibleHeroBanners.length)}
              className="absolute right-4 top-1/2 z-20 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 shadow-md transition-colors hover:border-[#0a261d] hover:bg-[#0a261d] hover:text-[#D4AF37]"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
              </>
            )}
            {heroSliderSettings.showDots && (
            <div className="absolute bottom-5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
              {visibleHeroBanners.map((banner, idx) => (
                <button
                  key={`dot-${banner.id}`}
                  type="button"
                  aria-label={`${idx + 1}. hero`}
                  onClick={() => setCurrentHeroIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${idx === activeHeroIndex ? 'w-9 bg-white' : 'w-2 bg-white/50 hover:bg-white/75'}`}
                />
              ))}
            </div>
            )}
          </div>
        ) : visibleHeroBanners.map((banner, idx) => (
          <HeroBannerItem
            key={banner.id}
            banner={banner}
            isFirst={idx === 0 && visibleHeroBanners.length > 1}
            idx={idx}
            shouldAnimateMedia={shouldAnimateHero}
          />
        ))}
      </div>
      </LazyMotion>
    </header>
    </section>
  );
};

export default HeroBannersSection;
