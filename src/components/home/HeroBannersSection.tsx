import React, { useState, useEffect } from 'react';
import type { HeroBanner } from '../admin/AdminHeroBanners';
import HeroBannerItem from './HeroBannerItem';
import {
  fetchFirestoreHomepageSnapshot,
  fetchPublicHomepageSnapshot,
  preloadHomepageHeroImage,
  readCachedHomepageSnapshot,
} from '../../services/homepageSnapshot';
import { runAfterCriticalPaint, runAfterPageSettled } from '../../utils/runAfterCriticalPaint';

interface HeroBannersSectionProps {
  hasStories?: boolean;
}

const heroBannerSignature = (banners: HeroBanner[] | undefined) =>
  (banners || []).map((banner) => `${banner.id}:${banner.imageUrl || ''}:${banner.title || ''}:${banner.order || 0}`).join('|');

const shouldShowDesktopBannersImmediately = () =>
  typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches;

const HeroBannersSection: React.FC<HeroBannersSectionProps> = ({ hasStories = false }) => {
  const initialSnapshot = React.useMemo(() => readCachedHomepageSnapshot(), []);
  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(() => initialSnapshot?.heroBanners || []);
  const [isLoadingBanners, setIsLoadingBanners] = useState(() => (initialSnapshot?.heroBanners?.length || 0) === 0);
  const [shouldLoadRestBanners, setShouldLoadRestBanners] = useState(shouldShowDesktopBannersImmediately);

  useEffect(() => {
    preloadHomepageHeroImage({ version: 1, heroBanners });

    let isMounted = true;
    const applySnapshotBanners = (snapshot: Awaited<ReturnType<typeof fetchPublicHomepageSnapshot>>) => {
      if (!isMounted || !snapshot?.heroBanners?.length) return false;
      preloadHomepageHeroImage(snapshot);
      setHeroBanners((prev) => heroBannerSignature(prev) === heroBannerSignature(snapshot.heroBanners) ? prev : snapshot.heroBanners);
      setIsLoadingBanners(false);
      return true;
    };

    fetchPublicHomepageSnapshot().then(applySnapshotBanners);

    const cancelRefresh = runAfterPageSettled(() => {
      fetchFirestoreHomepageSnapshot()
        .then((snapshot) => {
          if (applySnapshotBanners(snapshot)) return null;
          return Promise.all([
            import('firebase/firestore/lite'),
            import('../../services/firebaseDbLite'),
            import('../../services/firebaseAppCheck'),
          ]).then(([{ collection, getDocs }, { dbLite }, { ensureAppCheck }]) =>
            ensureAppCheck().then(() => getDocs(collection(dbLite, 'heroBanners')))
          );
        })
        .then((snapshot) => {
          if (!snapshot || !isMounted) return;
          const items: HeroBanner[] = [];
          snapshot.forEach((doc) => {
            items.push({ id: doc.id, ...doc.data() } as HeroBanner);
          });
          const sortedBanners = items.sort((a, b) => (a.order || 0) - (b.order || 0));
          preloadHomepageHeroImage({ version: 1, heroBanners: sortedBanners });
          setHeroBanners(sortedBanners);
        })
        .catch((err) => {
          console.error('Hero bannerlar yuklenirken hata:', err);
        })
        .finally(() => {
          if (isMounted) setIsLoadingBanners(false);
        });
    });

    return () => {
      isMounted = false;
      cancelRefresh();
    };
  }, []);

  useEffect(() => {
    if (shouldShowDesktopBannersImmediately()) {
      setShouldLoadRestBanners(true);
      return;
    }

    return runAfterCriticalPaint(() => setShouldLoadRestBanners(true), 2600);
  }, []);

  const showSkeleton = isLoadingBanners && heroBanners.length === 0;
  const visibleHeroBanners = shouldLoadRestBanners ? heroBanners : heroBanners.slice(0, 1);
  const deferredHeroBanners = shouldLoadRestBanners ? [] : heroBanners.slice(1);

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
    return `${widthClass} ${isLeadBanner ? 'h-[400px] lg:h-[560px]' : 'h-[350px] lg:h-[560px]'}`;
  };

  return (
    <header
      className="pb-4 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full overflow-hidden"
      style={{ paddingTop: hasStories ? 16 : 'calc(var(--app-header-height, 112px) + 12px)' }}
    >
      <div className="flex flex-wrap gap-3">
        {showSkeleton ? (
          [{ id: 'skeleton-1', width: 'full' }].map((banner, idx) => {
            return (
              <div key={`skeleton-${banner.id || idx}`} className={`${getBannerShellClass(banner, idx)} bg-transparent animate-pulse rounded-2xl`}></div>
            );
          })
        ) : visibleHeroBanners.map((banner, idx) => (
          <HeroBannerItem key={banner.id} banner={banner} isFirst={idx === 0 && heroBanners.length > 1} idx={idx} />
        ))}
        {deferredHeroBanners.map((banner, idx) => (
          <div
            key={`deferred-${banner.id}`}
            className={`${getBannerShellClass(banner, idx + 1)} rounded-2xl bg-stone-100 dark:bg-stone-800/50`}
            aria-hidden="true"
          />
        ))}
      </div>
    </header>
  );
};

export default HeroBannersSection;
